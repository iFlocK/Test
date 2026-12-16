// Bewegung: kleine Federn (requestAnimationFrame), Pointer-Gesten mit Geschwindigkeitsverlauf, Schwung-Projektion,
// weicher Rand (Rubber-Banding) und ein wiederverwendbares Panel (Sheet / Seitenleiste). Kein Framework.
// Es werden nur transform und opacity bewegt. Bei "Bewegung reduzieren" gibt es keine Federn und keine Slides, nur kurzes Überblenden.

export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Endpunkt aus der Loslass-Geschwindigkeit (px/s): (v/1000) * d / (1 - d), d ≈ 0.998
export const project = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);
// Weicher Rand: je weiter über die Grenze gezogen wird, desto zäher. dim = Bezugsgröße, c = 0.55
export const rubber = (x, dim, c = 0.55) => (1 - 1 / ((Math.max(x, 0) * c) / Math.max(dim, 1) + 1)) * dim;
export const rubberSigned = (x, dim) => (x < 0 ? -rubber(-x, dim) : rubber(x, dim));

// Feder: Standard kritisch gedämpft (damping 1, response ≈ 0.35 s). Mit onUpdate/onDone.
// Rückgabe: { to(ziel, geschwindigkeit?), stop(), value, velocity, running }
export function spring({ from, to, velocity = 0, response = 0.36, damping = 1, onUpdate, onDone, precision = 0.05 }) {
  let x = from, v = velocity, target = to, raf = 0, last = 0, running = false;
  const w = (2 * Math.PI) / response; // Eigenkreisfrequenz
  const k = w * w, c = 2 * damping * w;
  const ctl = {
    get value() { return x; },
    get velocity() { return v; },
    get running() { return running; },
    to(t, vel) { target = t; if (vel !== undefined) v = vel; start(); return ctl; },
    stop() { cancelAnimationFrame(raf); running = false; },
  };
  function step(now) {
    let dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / n;
    for (let i = 0; i < n; i++) { v += (k * (target - x) - c * v) * h; x += v * h; }
    if (Math.abs(target - x) < precision && Math.abs(v) < precision * 12) { x = target; v = 0; running = false; onUpdate?.(x); onDone?.(); return; }
    onUpdate?.(x);
    raf = requestAnimationFrame(step);
  }
  function start() {
    if (reduced()) { cancelAnimationFrame(raf); x = target; v = 0; running = false; onUpdate?.(x); onDone?.(); return; }
    if (running) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(step);
  }
  if (to !== undefined && to !== from) start(); else if (to === from) onDone?.();
  return ctl;
}

// Pointer-Geste: Richtung wird erst nach ~10 px festgelegt (Hysterese), danach folgt der Inhalt 1:1 dem Finger.
// axis: "x" | "y" | "both". Verliert die Geste (z. B. vertikales Scrollen), wird sie abgebrochen und der Browser scrollt.
// Der Verlauf der letzten Positionen liefert die Geschwindigkeit beim Loslassen (px/s).
export function gesture(el, { axis = "both", threshold = 10, dir, ignore, onStart, onMove, onEnd, onCancel, mouse = true } = {}) {
  let id = null, sx = 0, sy = 0, locked = false, hist = [], origin = null, lastEv = null;
  const velocity = () => {
    const now = hist.length ? hist[hist.length - 1].t : 0;
    const old = hist.find((p) => now - p.t <= 100) || hist[0];
    const last = hist[hist.length - 1];
    if (!old || !last || last.t === old.t) return { vx: 0, vy: 0 };
    const dt = (last.t - old.t) / 1000;
    return { vx: (last.x - old.x) / dt, vy: (last.y - old.y) / dt };
  };
  const down = (e) => {
    if (id !== null || (e.pointerType === "mouse" && (!mouse || e.button !== 0))) return;
    if (ignore && ignore(e)) return;
    id = e.pointerId; sx = e.clientX; sy = e.clientY; locked = false; origin = e.target;
    hist = [{ x: sx, y: sy, t: e.timeStamp }];
    // Bewegung und Loslassen auf window beobachten: gilt auch, wenn der Zeiger den Bereich verlässt, bevor die Geste einrastet
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  const move = (e) => {
    if (e.pointerId !== id) return;
    hist.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (hist.length > 24) hist.shift();
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!locked) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
      const horizontal = Math.abs(dx) > Math.abs(dy);
      const ok = axis === "both" || (axis === "x" && horizontal) || (axis === "y" && !horizontal);
      if (!ok || (dir && !dir(dx, dy))) { id = null; window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); return; } // Verlierer: Browser darf scrollen
      locked = true;
      try { el.setPointerCapture(id); } catch { /* ignore */ }
      el.classList.add("gesturing");
      onStart?.({ x: sx, y: sy, target: origin, event: e });
    }
    e.preventDefault?.();
    lastEv = e;
    onMove?.({ dx, dy, x: e.clientX, y: e.clientY, sx, sy, ...velocity(), event: e });
  };
  const up = (e) => {
    if (e.pointerId !== id) return;
    const was = locked, dx = e.clientX - sx, dy = e.clientY - sy;
    id = null; locked = false;
    window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
    try { el.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    el.classList.remove("gesturing");
    if (!was) return;
    if (e.type === "pointercancel") { onCancel?.(); return; }
    // das auf die Geste folgende Klick-Ereignis (Loslassen über einem Link) unterdrücken
    const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, true), 60);
    onEnd?.({ dx, dy, x: e.clientX, y: e.clientY, ...velocity(), event: e });
  };
  el.addEventListener("pointerdown", down);
  return { destroy() { el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); } };
}

// Panel (Bottom-Sheet von unten, Seitenleiste von rechts): Federn, 1:1-Ziehen, Schwung, weicher Rand, jederzeit wieder greifbar.
// pos = Abstand von der Offenposition in px (0 = offen, size = zu). onProgress(p): 0 = zu, 1 = offen.
export function panel(el, { axis = "x", size, onProgress, onClosed, dragTarget = el, ignore, snapFlick = 500 } = {}) {
  const dimension = () => size?.() || (axis === "x" ? el.offsetWidth : el.offsetHeight) || 1;
  let pos = dimension(), closed = false, sp = null, g = null;
  const set = (v) => {
    pos = v;
    el.style.transform = reduced() ? "none" : axis === "x" ? `translate3d(${v}px,0,0)` : `translate3d(0,${v}px,0)`;
    onProgress?.(clamp(1 - v / dimension(), 0, 1));
  };
  const moving = (on) => { if (on) el.dataset.moving = "1"; else delete el.dataset.moving; };
  const fade = (to, done) => { // Bewegung reduzieren: nur kurz überblenden
    el.style.transition = "opacity .2s ease"; el.style.opacity = String(to);
    onProgress?.(to);
    setTimeout(() => { el.style.transition = ""; done?.(); }, 210);
  };
  let lastRun = null, gestured = false;
  const run = (target, vel = 0, damping = 1, then) => {
    lastRun = { target, damping, then };
    sp?.stop(); moving(true);
    sp = spring({ from: pos, to: target, velocity: vel, response: 0.4, damping, onUpdate: set, onDone: () => { moving(false); then?.(); } });
  };
  const api = {
    get progress() { return clamp(1 - pos / dimension(), 0, 1); },
    get closed() { return closed; },
    open() {
      closed = false;
      if (reduced()) { el.style.transform = "none"; el.style.opacity = "0"; void el.offsetWidth; fade(1); pos = 0; return; }
      set(dimension()); run(0);
    },
    close(then) {
      if (closed) return; closed = true;
      const done = () => { onClosed?.(); then?.(); };
      if (reduced()) { fade(0, done); return; }
      run(dimension(), sp?.velocity || 0, 1, done);
    },
    destroy() { sp?.stop(); g?.destroy(); },
  };
  g = gesture(dragTarget, {
    axis, ignore,
    dir: (dx, dy) => (axis === "x" ? dx > 0 || pos > 0 : dy > 0 || pos > 0), // nur in Schließrichtung (oder wenn schon unterwegs)
    onStart: () => { gestured = true; sp?.stop(); moving(true); closed = false; },
    onMove: ({ dx, dy }) => {
      const d = axis === "x" ? dx : dy;
      const v = base + d;
      set(v < 0 ? -rubber(-v, dimension() * 0.25) : v); // über die Offenposition hinaus: zäh
    },
    onEnd: ({ vx, vy }) => {
      const vel = axis === "x" ? vx : vy;
      const end = pos + project(vel);
      const close = end > dimension() * 0.5 || vel > snapFlick * 2;
      if (reduced()) { if (close) { closed = true; onClosed?.(); } else set(0); moving(false); return; }
      if (close) { closed = true; run(dimension(), vel, Math.abs(vel) > snapFlick ? 0.85 : 1, () => onClosed?.()); }
      else run(0, vel, Math.abs(vel) > snapFlick ? 0.8 : 1);
    },
    onCancel: () => run(0),
  });
  let base = 0;
  // Ausgangspunkt der Geste = aktueller sichtbarer Wert (auch mitten in einer Animation)
  // Berührung hält eine laufende Bewegung sofort an (auch beim Schließen); ohne Ziehen läuft sie danach weiter
  dragTarget.addEventListener("pointerdown", (e) => {
    base = pos; gestured = false;
    if (!(sp?.running) || !lastRun || (ignore && ignore(e))) return;
    const held = lastRun; sp.stop();
    const release = () => {
      window.removeEventListener("pointerup", release); window.removeEventListener("pointercancel", release);
      if (!gestured) run(held.target, 0, held.damping, held.then);
    };
    window.addEventListener("pointerup", release); window.addEventListener("pointercancel", release);
  }, true);
  return api;
}

// Berührungs-Hervorhebung: auf iOS-Safari löst :active nur aus, wenn irgendein touchstart-Listener existiert.
export function initPress() {
  document.addEventListener("touchstart", () => {}, { passive: true });
}

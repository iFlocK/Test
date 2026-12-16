// Eingrenzungs-Assistent: generischer Renderer für die Entscheidungsbäume aus /triage-data.js.
// Alle Texte kommen als Textknoten ins DOM (kein innerHTML).
import { h, clear } from "/common.js";
import { icon } from "/icons.js";
import { spring, gesture, reduced, project, rubberSigned } from "/motion.js";

let cached = null;
export async function loadTree() {
  if (!cached) cached = (await import("/triage-data.js")).default;
  return cached;
}

export function findSub(tree, subId) {
  const cat = String(subId || "").split(".")[0];
  const sub = tree.categories[cat]?.subs.find((s) => s.id === subId);
  return sub ? { cat, sub } : null;
}

const SHORT = (label) => label.length <= 12;

// opts: { sub, picker, mount, onFinish(triage), onSolved({tip}), onBack(), onSkip() }
export function createWizard({ sub, picker, mount, onFinish, onSolved, onBack, onSkip }) {
  const stack = [sub.start]; // angezeigte Knoten
  const trail = [];          // Antworten; im Anzeigezustand gilt trail.length === stack.length - 1

  const node = () => sub.nodes[stack[stack.length - 1]];

  // Mindestzahl der Bildschirme bis zum Ende (für den Fortschrittsbalken)
  const memo = {};
  function left(id) {
    if (id in memo) return memo[id];
    const n = sub.nodes[id];
    let r = 0;
    if (n.type === "q") r = 1 + Math.min(...n.options.map(([, nx]) => left(nx)), left(n.skip));
    else if (n.type === "tip" || n.type === "photo") r = 1 + left(n.next);
    return (memo[id] = r);
  }
  let dir = "fwd";
  let lastPct = 0, screenEl = null, curX = 0, enterSp = null, exitSp = null;
  mount.style.touchAction = "pan-y";

  // Neuer Bildschirm: vorwärts von rechts, zurück von links (gleicher Weg hinein und hinaus); Feder, jederzeit unterbrechbar
  function enter(el) {
    screenEl = el; curX = 0;
    enterSp?.stop(); exitSp?.stop();
    if (reduced()) { el.style.opacity = "0"; void el.offsetWidth; el.style.transition = "opacity .2s ease"; el.style.opacity = "1"; return; }
    const d = dir === "back" ? -36 : 36;
    el.dataset.moving = "1";
    const apply = (v) => { curX = v; el.style.transform = `translate3d(${v}px,0,0)`; el.style.opacity = String(1 - Math.min(1, Math.abs(v) / Math.abs(d)) * 0.85); };
    apply(d);
    enterSp = spring({ from: d, to: 0, response: 0.38, onUpdate: apply, onDone: () => { delete el.dataset.moving; el.style.transform = ""; el.style.opacity = ""; curX = 0; } });
  }

  // Wisch nach rechts = eine Frage zurück: folgt dem Finger 1:1, Schwung entscheidet, sonst federt der Bildschirm zurück
  let base = 0;
  mount.addEventListener("pointerdown", () => { base = curX; }, true);
  gesture(mount, {
    axis: "x",
    ignore: (e) => e.pointerType === "mouse" || !!e.target.closest("input,textarea,select,.picker"),
    dir: (dx) => dx > 0 || curX > 0,
    onStart: () => { enterSp?.stop(); exitSp?.stop(); if (screenEl) screenEl.dataset.moving = "1"; },
    onMove: ({ dx }) => {
      if (!screenEl) return;
      const x = base + dx;
      curX = x < 0 ? rubberSigned(x, 80) : x;
      screenEl.style.transform = `translate3d(${curX}px,0,0)`;
      screenEl.style.opacity = String(1 - Math.min(1, curX / mount.clientWidth) * 0.5);
    },
    onEnd: ({ vx }) => {
      if (!screenEl) return;
      const el = screenEl, W = Math.max(mount.clientWidth, 1);
      const commit = curX + project(vx) > W * 0.4;
      if (reduced()) { if (commit) back(); else { el.style.transform = ""; el.style.opacity = ""; curX = 0; delete el.dataset.moving; } return; }
      const apply = (v) => { curX = v; el.style.transform = `translate3d(${v}px,0,0)`; el.style.opacity = String(1 - Math.min(1, Math.max(v, 0) / W) * 0.5); };
      exitSp = spring({ from: curX, to: commit ? W : 0, velocity: vx, response: 0.36, damping: Math.abs(vx) > 500 && !commit ? 0.8 : 1, onUpdate: apply,
        onDone: () => { if (commit) back(); else { delete el.dataset.moving; el.style.transform = ""; el.style.opacity = ""; curX = 0; } } });
    },
    onCancel: () => { if (screenEl) { screenEl.style.transform = ""; screenEl.style.opacity = ""; curX = 0; } },
  });

  function top() {
    const done = stack.length - 1;
    const total = done + left(stack[stack.length - 1]) + 1; // +1: Formular am Ende
    const pct = Math.round((done / total) * 100);
    const bar = h("div", { class: "progress", role: "progressbar", "aria-label": "Fortschritt", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pct },
      h("span", { class: "fill" }));
    // Balken wächst per Feder (nur transform: scaleX)
    const fill = bar.firstChild, target = Math.max(pct, 6) / 100;
    fill.style.transform = `scaleX(${reduced() ? target : lastPct || target})`;
    if (!reduced() && lastPct && lastPct !== target) spring({ from: lastPct, to: target, response: 0.45, onUpdate: (v) => { fill.style.transform = `scaleX(${v})`; } });
    lastPct = target;
    return h("div", { class: "wiz-top" },
      h("button", { class: "back", type: "button", onclick: back }, icon("chevL"), "Zurück"), bar);
  }

  function nav() {
    return h("div", { class: "wiz-nav" },
      h("button", { class: "linkbtn", type: "button", onclick: () => onSkip() }, icon("pen"), "Ich schreibe es lieber selbst"));
  }

  function back() {
    if (stack.length === 1) return onBack();
    stack.pop();
    trail.pop();
    dir = "back";
    show();
  }

  function go(nextId) {
    const n = sub.nodes[nextId];
    if (n.type === "end") return finish(n);
    stack.push(nextId);
    dir = "fwd";
    show();
  }

  function finish(end) {
    const triage = {
      sub: sub.id,
      steps: trail.filter((e) => e.type !== "tip").map((e) => ({ key: e.key, a: e.a })),
      tips: trail.filter((e) => e.type === "tip").map((e) => ({ title: e.title, result: "half_nicht" })),
      guess: end.guess,
      urgent: !!end.urgent,
    };
    onFinish(triage);
  }

  // vom Ticket-Formular aus eine Station zurück
  function undoLast() {
    trail.pop();
    dir = "back";
    show();
  }

  const opt = (label, fn, cls = "") => h("button", { type: "button", class: "opt " + cls, onclick: fn }, label);

  function show() {
    const n = node();
    clear(mount);
    window.scrollTo(0, 0);
    const step = h("div", { class: "wiz-step" }, `Schritt ${stack.length}`);
    let body = [];
    if (n.type === "q") {
      const pair = n.options.length === 2 && n.options.every(([l]) => SHORT(l));
      const answer = (a, next) => () => { trail.push({ type: "q", key: n.key, a }); go(next); };
      body = [step, h("h1", { class: "wiz-q" }, n.text), ...(n.hint ? [h("p", { class: "hint wiz-hint" }, n.hint)] : []),
        h("div", { class: "opts" + (pair ? " two" : "") }, n.options.map(([label, next]) => opt(label, answer(label, next)))),
        h("div", { class: "opts" }, opt("Weiß ich nicht", answer("Weiß ich nicht", n.skip), "skip")), nav()];
    } else if (n.type === "tip") {
      body = [step, h("p", { class: "tip-label" }, icon("bulb"), "Das kannst du ausprobieren"),
        h("div", { class: "tip-card" }, h("h1", { class: "wiz-q" }, n.title), h("ol", null, n.steps.map((s) => h("li", null, s)))),
        h("div", { class: "opts" },
          opt([icon("check"), "Hat geholfen"], () => onSolved({ tip: n.title }), "good"),
          opt("Hat nicht geholfen", () => { trail.push({ type: "tip", title: n.title }); go(n.next); }, "plain")), nav()];
    } else if (n.type === "photo") {
      const cont = () => {
        const c = picker.count;
        trail.push({ type: "photo", key: "Fehlermeldung als Foto", a: c ? `Foto angehängt (${c})` : "Keine Fehlermeldung / kein Foto" });
        go(n.next);
      };
      body = [step, h("h1", { class: "wiz-q" }, "Foto"), h("p", { class: "wiz-text" }, n.text), picker.el,
        h("div", { class: "opts" }, h("button", { type: "button", class: "btn primary huge", onclick: cont }, "Weiter")), nav()];
    }
    const screen = h("div", { class: "screen " + dir }, body);
    mount.append(top(), screen);
    enter(screen);
    mount.querySelector("h1")?.setAttribute("tabindex", "-1");
  }

  return { show, undoLast, trail: () => trail.slice() };
}

// Gemeinsame Hilfsfunktionen für Mama-Ansicht und Admin-Ansicht.
// Wichtig: Nutzereingaben kommen nur über textContent/Textknoten ins DOM (kein innerHTML).

import { icon } from "/icons.js";

export const $ = (sel, root = document) => root.querySelector(sel);

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "for") el.setAttribute("for", v);
    else if (k === "text") el.textContent = v;
    else if (k in el && !["list", "form", "style"].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  const add = (kid) => {
    if (kid == null || kid === false) return;
    if (Array.isArray(kid)) return kid.forEach(add);
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  };
  kids.forEach(add);
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

// ---------------------------------------------------------------- API
let authHandler = null;
export const setAuthHandler = (fn) => { authHandler = fn; };

export async function api(path, opts = {}) {
  const { method = "GET", body, raw, headers } = opts;
  let res;
  try {
    res = await fetch("/api" + path, {
      method,
      credentials: "same-origin",
      headers: { ...(body && !raw ? { "Content-Type": "application/json" } : {}), ...headers },
      body: raw ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    const e = new Error("Keine Verbindung zum Internet. Bitte prüfe dein WLAN und versuche es noch einmal.");
    e.offline = true;
    throw e;
  }
  let data = null;
  try {
    data = await res.json();
  } catch { /* leer */ }
  if (res.status === 401 && authHandler && !opts._retry && !path.startsWith("/session") && path !== "/me") {
    if (await authHandler()) return api(path, { ...opts, _retry: true });
  }
  if (!res.ok) {
    const e = new Error(data?.error || "Da ist etwas schiefgelaufen. Bitte versuche es noch einmal.");
    e.status = res.status;
    throw e;
  }
  return data;
}

// ---------------------------------------------------------------- Datum
const tz = "Europe/Berlin";
const fmtTime = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: tz });
const fmtDay = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: tz });
const fmtFull = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: tz });
const dayKey = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d);

export function fmtWhen(iso) {
  const d = new Date(iso);
  const today = dayKey(new Date());
  const k = dayKey(d);
  if (k === today) return "heute, " + fmtTime.format(d);
  if (k === dayKey(new Date(Date.now() - 864e5))) return "gestern, " + fmtTime.format(d);
  return fmtDay.format(d) + ", " + fmtTime.format(d);
}
export const fmtFullDate = (iso) => fmtFull.format(new Date(iso));

// ---------------------------------------------------------------- Texte
export const CATEGORIES = {
  iphone: { label: "iPhone", icon: "📱", ico: "phone" },
  windows: { label: "Windows-PC", icon: "💻", ico: "monitor" },
  wlan: { label: "WLAN / Internet", icon: "📶", ico: "wifi" },
  drucker: { label: "Drucker", icon: "🖨️", ico: "printer" },
  outlook: { label: "Outlook / E-Mail", icon: "✉️", ico: "mail" },
  office: { label: "Word / Excel / Office", icon: "📄", ico: "file" },
  fernhilfe: { label: "Fernhilfe (TeamViewer)", icon: "🖥️", ico: "remote" },
  sonstiges: { label: "Sonstiges", icon: "❓", ico: "help" },
};

// ---------------------------------------------------------------- Toast
export function toast(msg, isError = false, action = null) {
  let host = $(".toast-host");
  if (!host) {
    host = h("div", { class: "toast-host", "aria-live": "polite", role: "status" });
    document.body.append(host);
  }
  const t = h("div", { class: "toast" + (isError ? " err" : "") }, h("span", null, msg),
    action ? h("button", { type: "button", class: "toast-action", onclick: () => { t.remove(); action.onClick(); } }, action.label) : null);
  host.append(t);
  setTimeout(() => t.remove(), isError ? 6000 : action ? 6500 : 3200);
}

// ---------------------------------------------------------------- Bilder
const MAX_SIDE = 1600;

export async function shrinkImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("Das ist kein Bild.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Dieses Bild kann nicht gelesen werden. Bitte wähle ein anderes (JPEG oder PNG)."));
      i.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const hgt = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = hgt;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // transparente PNGs auf weiß
    ctx.fillRect(0, 0, w, hgt);
    ctx.drawImage(img, 0, 0, w, hgt);
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.8));
    if (!blob) throw new Error("Das Bild konnte nicht verkleinert werden.");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function uploadBlob(blob) {
  const res = await api("/images", { method: "POST", body: blob, raw: true, headers: { "Content-Type": "image/jpeg" } });
  return res.id;
}

// Bildauswahl mit Vorschau. Gibt { el, addFiles, uploadAll, count, reset } zurück.
export function imagePicker({ label = "Foto hinzufügen", max = 8, className = "btn line photo-btn", pasteTarget } = {}) {
  const items = []; // { blob, url, id, node }
  const grid = h("div", { class: "thumbs" });
  const input = h("input", { type: "file", accept: "image/*", multiple: true, class: "visually-hidden", id: "pick-" + Math.random().toString(36).slice(2) });
  const btn = h("label", { class: className, for: input.id, role: "button", tabindex: "0" }, icon("camera"), label);
  btn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
  const note = h("div", { class: "hint", hidden: true });
  const el = h("div", { class: "picker" }, btn, input, note, grid);

  const render = () => {
    clear(grid);
    items.forEach((it, i) => {
      const node = h("div", { class: "thumb" + (it.busy ? " busy" : "") },
        h("button", { type: "button", class: "zoom", "aria-label": `Foto ${i + 1} ansehen`, onclick: () => openLightbox(items.map((x) => x.url), i) },
          h("img", { src: it.url, alt: `Foto ${i + 1}` })),
        h("button", { type: "button", class: "rm", "aria-label": `Foto ${i + 1} entfernen`, onclick: () => { URL.revokeObjectURL(it.url); items.splice(i, 1); render(); } }, "×")
      );
      grid.append(node);
    });
  };

  async function addFiles(files) {
    const list = [...files].filter((f) => f.type.startsWith("image/") || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
    if (!list.length) return;
    note.hidden = true;
    for (const f of list) {
      if (items.length >= max) { toast(`Höchstens ${max} Fotos auf einmal.`, true); break; }
      try {
        const blob = await shrinkImage(f);
        items.push({ blob, url: URL.createObjectURL(blob), id: null });
        render();
      } catch (e) {
        note.textContent = e.message;
        note.hidden = false;
      }
    }
  }
  input.addEventListener("change", async () => { await addFiles(input.files); input.value = ""; });

  const onPaste = (e) => {
    const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith("image/"));
    if (files.length) { e.preventDefault(); addFiles(files); toast("Bild eingefügt"); }
  };
  (pasteTarget || document).addEventListener("paste", onPaste);

  return {
    el,
    addFiles,
    get count() { return items.length; },
    async uploadAll() {
      const ids = [];
      for (const it of items) {
        if (!it.id) { it.busy = true; render(); it.id = await uploadBlob(it.blob); it.busy = false; render(); }
        ids.push(it.id);
      }
      return ids;
    },
    reset() { items.forEach((i) => URL.revokeObjectURL(i.url)); items.length = 0; note.hidden = true; render(); },
    destroy() { (pasteTarget || document).removeEventListener("paste", onPaste); },
  };
}

export function thumbsFor(ids) {
  if (!ids?.length) return null;
  const urls = ids.map((id) => `/api/images/${id}`);
  return h("div", { class: "thumbs" }, ids.map((id, i) =>
    h("div", { class: "thumb" },
      h("button", { type: "button", class: "zoom", "aria-label": `Foto ${i + 1} vergrößern`, onclick: () => openLightbox(urls, i) },
        h("img", { src: urls[i], alt: `Foto ${i + 1}`, loading: "lazy" })))
  ));
}

export function openLightbox(urls, start = 0) {
  let i = start;
  const img = h("img", { alt: "Foto in Großansicht" });
  const prev = h("button", { class: "prev", "aria-label": "Voriges Foto", onclick: (e) => { e.stopPropagation(); go(-1); } }, "‹");
  const next = h("button", { class: "next", "aria-label": "Nächstes Foto", onclick: (e) => { e.stopPropagation(); go(1); } }, "›");
  const close = h("button", { class: "close", "aria-label": "Schließen", onclick: (e) => { e.stopPropagation(); done(); } }, "×");
  const box = h("div", { class: "lightbox", role: "dialog", "aria-modal": "true", "aria-label": "Foto", onclick: done }, img, close, urls.length > 1 ? [prev, next] : null);
  function go(d) { i = (i + d + urls.length) % urls.length; img.src = urls[i]; }
  function done() { box.remove(); document.removeEventListener("keydown", key); }
  function key(e) { if (e.key === "Escape") done(); else if (e.key === "ArrowLeft" && urls.length > 1) go(-1); else if (e.key === "ArrowRight" && urls.length > 1) go(1); }
  document.addEventListener("keydown", key);
  img.src = urls[i];
  document.body.append(box);
  close.focus();
}

// ---------------------------------------------------------------- Dienste
export async function registerSW() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch (e) {
    console.warn("Service Worker:", e);
    return null;
  }
}

// ruft fn regelmäßig auf, solange die Seite sichtbar ist; sofort beim Zurückkehren
export function poll(fn, ms) {
  let timer = null;
  const tick = async () => { if (!document.hidden) { try { await fn(); } catch { /* still */ } } };
  const start = () => { stop(); timer = setInterval(tick, ms); };
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  const vis = () => { if (!document.hidden) tick(); };
  document.addEventListener("visibilitychange", vis);
  window.addEventListener("focus", vis);
  start();
  return () => { stop(); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", vis); };
}

export function watchOnline() {
  const bar = h("div", { class: "offline-bar", hidden: true, role: "alert" }, "Keine Internetverbindung");
  document.body.prepend(bar);
  const upd = () => { bar.hidden = navigator.onLine; };
  window.addEventListener("online", upd);
  window.addEventListener("offline", upd);
  upd();
}

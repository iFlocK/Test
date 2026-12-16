import { $, h, clear, api, toast, fmtWhen, fmtFullDate, CATEGORIES, imagePicker, thumbsFor, registerSW, poll, watchOnline } from "/common.js";
import { icon } from "/icons.js";
import { spring, panel, gesture, reduced, initPress } from "/motion.js";
initPress();

const app = $("#app");
const STATUS = { neu: "Neu", in_arbeit: "In Arbeit", wartet: "Wartet auf Rückmeldung", erledigt: "Erledigt" };
const COLS = ["neu", "in_arbeit", "wartet", "erledigt"];
const PRIO = { niedrig: "Niedrig", normal: "Normal", hoch: "Hoch", dringend: "Dringend" };
const PRIO_RANK = { dringend: 3, hoch: 2, normal: 1, niedrig: 0 };
const FRAUD_SUBS = new Set(["sonstiges.verdacht", "windows.meldung", "outlook.verdacht", "outlook.anhang", "office.lizenz", "fernhilfe.fremder"]); // Betrugs-/Phishing-Unterkategorien
const DONE_STEP = 5;
const FILTER_KEY = "mh_admin_filters2";

let cfg = { adminName: "", userName: "" };
let stop = null;
let picker = null;
let tickets = [];
let board = null; // { root, bodies, heads, tabs, drawn, ... } solange die Übersicht aktiv ist
let drawerCtl = null;
let doneShown = DONE_STEP;
let activeCol = 0;
let filters = { category: "", sub: "", priority: "", q: "", sort: "updated" };
try { const f = JSON.parse(localStorage.getItem(FILTER_KEY) || "{}"); for (const k of Object.keys(filters)) if (typeof f[k] === "string") filters[k] = f[k]; } catch { /* */ }
const saveFilters = () => { try { localStorage.setItem(FILTER_KEY, JSON.stringify(filters)); } catch { /* */ } };

const badge = (s) => h("span", { class: "badge s-" + s }, STATUS[s] || s);
const catIcon = (c) => icon((CATEGORIES[c] || CATEGORIES.sonstiges).ico);
const catLabel = (c) => CATEGORIES[c]?.label || c;
const catSub = (t) => (t.subLabel ? `${catLabel(t.category)} › ${t.subLabel}` : catLabel(t.category));
const isFraud = (t) => FRAUD_SUBS.has(t.sub) && PRIO_RANK[t.priority] >= 2;

function ageText(iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "gerade eben";
  if (min < 60) return `vor ${min} Min.`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `vor ${hr} Std.`;
  const d = Math.round(hr / 24);
  if (d < 14) return `vor ${d} ${d === 1 ? "Tag" : "Tagen"}`;
  return fmtFullDate(iso).slice(0, 10);
}

function cleanup() {
  if (stop) { stop(); stop = null; }
  if (picker) { picker.destroy(); picker = null; }
  if (drawerCtl) { drawerCtl.destroy(); drawerCtl = null; }
  closeMenu();
}

// ------------------------------------------------------------ Login
function loginView(msg) {
  cleanup(); board = null;
  clear(app);
  const pw = h("input", { class: "field", type: "password", autocomplete: "current-password", required: true, id: "pw", "aria-label": "Passwort" });
  const err = h("div", { class: "error-box", role: "alert", hidden: !msg }, msg || "");
  const btn = h("button", { class: "btn primary", type: "submit" }, "Anmelden");
  app.append(h("div", { class: "login card" }, h("div", { class: "logo", "aria-hidden": "true" }, icon("gear")), h("h1", null, "Tickets – Verwaltung"),
    h("form", { onsubmit: async (e) => {
      e.preventDefault(); err.hidden = true; btn.disabled = true;
      try { cfg = await api("/session", { method: "POST", body: { password: pw.value } }); route(); } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; pw.select(); }
    } }, h("label", { for: "pw" }, "Passwort"), pw, err, btn)));
  pw.focus();
}

function header(extra) {
  return h("header", { class: "top" },
    h("h1", null, h("a", { href: "#/", class: "title-link" }, icon("message"), "Tickets")),
    h("nav", null, extra, h("a", { class: "btn small line", href: "#/settings" }, icon("gear"), "Einstellungen")));
}
const backBtn = () => h("a", { class: "btn small line", href: "#/" }, icon("chevL"), "Übersicht");

// ------------------------------------------------------------ Filter & Sortierung
function applyFilters(list) {
  const q = filters.q.trim().toLowerCase().replace(/^#/, "");
  const out = list.filter((t) => {
    if (filters.category && t.category !== filters.category) return false;
    if (filters.sub && t.sub !== filters.sub) return false;
    if (filters.priority && t.priority !== filters.priority) return false;
    if (q && !(String(t.id) === q || t.searchText.toLowerCase().includes(q) || catLabel(t.category).toLowerCase().includes(q))) return false;
    return true;
  });
  const by = {
    updated: (a, b) => (a.updatedAt < b.updatedAt ? 1 : -1),
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
    priority: (a, b) => PRIO_RANK[b.priority] - PRIO_RANK[a.priority] || (a.updatedAt < b.updatedAt ? 1 : -1),
  }[filters.sort] || (() => 0);
  return out.sort(by);
}

// ------------------------------------------------------------ Verschieben-Menü (Tastatur und Touch)
let menuEl = null;
let menuCleanup = null;
function closeMenu(restoreFocus = false) {
  if (!menuEl) return;
  const el = menuEl, trigger = el._trigger;
  menuEl = null;
  if (menuCleanup) { menuCleanup(); menuCleanup = null; }
  if (el._ctl) { if (el._ctl.closed) el._finish(); else el._ctl.close(el._finish); } else el.remove();
  if (trigger) { trigger.setAttribute("aria-expanded", "false"); if (restoreFocus) trigger.focus(); }
}
function openMenu(trigger, t) {
  closeMenu();
  const items = COLS.filter((s) => s !== t.status).map((s) =>
    h("button", { type: "button", role: "menuitem", class: "menu-item s-" + s, onclick: () => { closeMenu(true); moveTicket(t.id, s); } }, h("span", { class: "dot" }), STATUS[s]));
  const el = h("div", { class: "menu", role: "menu", "aria-label": "Verschieben nach …" }, h("div", { class: "menu-title", "aria-hidden": "true" }, "Verschieben nach …"), items);
  el._trigger = trigger;
  document.body.append(el);
  menuEl = el;
  trigger.setAttribute("aria-expanded", "true");
  const r = trigger.getBoundingClientRect();
  if (window.innerWidth >= 900) {
    // Popover entsteht am auslösenden Element (transform-origin am Auslöser)
    const top = Math.min(r.bottom + 6, window.innerHeight - el.offsetHeight - 8), left = Math.max(8, Math.min(r.right - el.offsetWidth, window.innerWidth - el.offsetWidth - 8));
    el.style.top = top + "px"; el.style.left = left + "px";
    el.style.transformOrigin = `${r.left + r.width / 2 - left}px ${r.top + r.height / 2 - top}px`;
  } else {
    // Bottom-Sheet: kommt von unten, geht nach unten; folgt dem Finger, Schwung, weicher Rand, jederzeit wieder greifbar
    el.classList.add("sheet");
    el.prepend(h("div", { class: "grabber", "aria-hidden": "true" }));
    const scrim = h("div", { class: "sheet-scrim", onclick: () => closeMenu(true) });
    document.body.insertBefore(scrim, el);
    const bg = board?.root;
    el._finish = () => { el.remove(); scrim.remove(); if (bg) { bg.style.transform = ""; bg.style.opacity = ""; } };
    el._ctl = panel(el, {
      axis: "y",
      onProgress: (p) => { scrim.style.opacity = String(p); if (bg && !reduced()) { bg.style.transformOrigin = "50% 0"; bg.style.transform = `scale(${1 - 0.04 * p})`; bg.style.opacity = String(1 - 0.15 * p); } },
      onClosed: () => closeMenu(true),
    });
    el._ctl.open();
  }
  const onDown = (e) => { if (!el.contains(e.target) && e.target !== trigger && !trigger.contains(e.target) && !e.target.closest?.(".sheet-scrim")) closeMenu(); };
  const onKey = (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMenu(true); return; }
    const btns = [...el.querySelectorAll("button")];
    const i = btns.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
    else if (e.key === "Tab") closeMenu();
  };
  document.addEventListener("pointerdown", onDown, true);
  document.addEventListener("keydown", onKey, true);
  menuCleanup = () => { document.removeEventListener("pointerdown", onDown, true); document.removeEventListener("keydown", onKey, true); };
  items[0].focus({ preventScroll: true });
}

// Statuswechsel über dieselbe API wie bisher (PATCH /tickets/:id). Optimistisch, bei Fehler zurückgesetzt.
async function moveTicket(id, status, undoable = true) {
  const t = tickets.find((x) => String(x.id) === String(id));
  if (!t || t.status === status) return;
  const from = t.status;
  const prev = { status: t.status, updatedAt: t.updatedAt };
  t.status = status; t.updatedAt = new Date().toISOString();
  if (status === "erledigt") doneShown = Math.max(doneShown, DONE_STEP);
  drawBoard();
  try {
    const r = (await api("/tickets/" + t.id, { method: "PATCH", body: { status } })).ticket;
    Object.assign(t, { status: r.status, updatedAt: r.updatedAt, priority: r.priority });
    // Kleine Aktion: Rückgängig statt Bestätigungsdialog
    toast(`#${t.id} nach „${STATUS[status]}“ verschoben`, false, undoable ? { label: "Rückgängig", onClick: () => moveTicket(t.id, from, false) } : null);
    drawBoard();
    drawerCtl?.refreshIf(t.id);
  } catch (e) {
    Object.assign(t, prev);
    toast(e.message, true);
    drawBoard();
  }
}

// ------------------------------------------------------------ Karten ziehen (Maus/Stift, Pointer Events)
// Die Karte folgt dem Zeiger 1:1 (Griff-Versatz bleibt), beim Loslassen fliegt sie per Feder (X und Y getrennt, mit Schwung) in die Zielspalte.
function attachCardDrag(card, t) {
  let ghost = null, r0 = null, over = null;
  card.addEventListener("dragstart", (e) => e.preventDefault()); // Link-Ziehen des Browsers aus, wir ziehen per Pointer Events
  const colAt = (x, y) => document.elementFromPoint(x, y)?.closest?.(".col") || null;
  const setOver = (c) => { if (over === c) return; over?.classList.remove("over"); over = c; over?.classList.add("over"); };
  const finish = () => { ghost?.remove(); ghost = null; card.classList.remove("ghost-hold"); document.querySelectorAll(".kcard.ghost-hold").forEach((k) => k.classList.remove("ghost-hold")); board?.root.classList.remove("dragging"); setOver(null); };
  gesture(card, {
    axis: "both",
    ignore: (e) => e.pointerType === "touch" || !!e.target.closest(".kc-more"),
    onStart: () => {
      closeMenu();
      r0 = card.getBoundingClientRect();
      ghost = card.cloneNode(true);
      ghost.removeAttribute("data-id");
      ghost.classList.add("dragging");
      Object.assign(ghost.style, { position: "fixed", left: r0.left + "px", top: r0.top + "px", width: r0.width + "px", margin: "0" });
      ghost.setAttribute("aria-hidden", "true");
      document.body.append(ghost);
      card.classList.add("ghost-hold");
      board?.root.classList.add("dragging");
    },
    onMove: ({ dx, dy, x, y }) => {
      ghost.style.transform = `translate3d(${dx}px,${dy}px,0)`;
      const c = colAt(x, y);
      setOver(c && c.dataset.status !== t.status ? c : null);
    },
    onEnd: ({ dx, dy, vx, vy, x, y }) => {
      const c = colAt(x, y);
      const status = c && c.dataset.status !== t.status ? c.dataset.status : null;
      let to = { x: 0, y: 0 }; // zurück an den Ausgangsplatz
      const g = ghost;
      let landed = null;
      if (status) {
        moveTicket(t.id, status); // optimistisch: Board ist sofort neu gezeichnet
        landed = board?.root.querySelector(`.kcard[data-id="${CSS.escape(String(t.id))}"]`);
        if (landed) { landed.classList.add("ghost-hold"); const r = landed.getBoundingClientRect(); to = { x: r.left - r0.left, y: r.top - r0.top }; }
      }
      const cur = { x: dx, y: dy };
      let xDone = false, yDone = false;
      g.dataset.moving = "1";
      const place = () => { g.style.transform = `translate3d(${cur.x}px,${cur.y}px,0)`; };
      const end = () => { if (!(xDone && yDone)) return; landed?.classList.remove("ghost-hold"); finish(); };
      // X und Y als unabhängige Federn, mit der Loslass-Geschwindigkeit gestartet
      spring({ from: dx, to: to.x, velocity: vx, response: 0.34, damping: 0.85, onUpdate: (v) => { cur.x = v; place(); }, onDone: () => { xDone = true; end(); } });
      spring({ from: dy, to: to.y, velocity: vy, response: 0.34, damping: 0.85, onUpdate: (v) => { cur.y = v; place(); }, onDone: () => { yDone = true; end(); } });
    },
    onCancel: () => finish(),
  });
}

// ------------------------------------------------------------ Board (Kanban)
function cardEl(t) {
  const fraud = isFraud(t);
  const chips = [];
  if (fraud) chips.push(h("span", { class: "chip fraud" }, icon("shield"), "Betrugsverdacht"));
  if (t.priority === "dringend") chips.push(h("span", { class: "chip p-dringend" }, icon("alert"), "Dringend"));
  else if (t.priority === "hoch") chips.push(h("span", { class: "chip p-hoch" }, icon("alert"), "Hoch"));
  else if (t.priority === "niedrig") chips.push(h("span", { class: "chip p-niedrig" }, "Niedrig"));
  if (t.unread) chips.push(h("span", { class: "chip unread-chip" }, icon("message"), "Neue Antwort von Mama"));
  const more = h("button", { type: "button", class: "btn icon-only ghost kc-more", "aria-label": "Verschieben nach …", "aria-haspopup": "menu", "aria-expanded": "false", title: "Verschieben nach …",
    onclick: (e) => { e.stopPropagation(); menuEl && menuEl._trigger === e.currentTarget ? closeMenu() : openMenu(e.currentTarget, t); } }, icon("dots"));
  const card = h("article", { class: "kcard" + (t.unread ? " unread" : "") + (fraud ? " fraud" : "") + (t.priority === "dringend" ? " urgent" : t.priority === "hoch" ? " high" : ""), "data-id": String(t.id), "data-status": t.status },
    h("div", { class: "kc-top" }, h("span", { class: "kc-num" }, "#" + t.id), h("span", { class: "kc-cat" }, catIcon(t.category), catLabel(t.category)), more),
    h("a", { class: "kc-title", href: `#/t/${t.id}` }, t.title),
    t.subLabel ? h("div", { class: "kc-sub" }, t.subLabel) : null,
    chips.length ? h("div", { class: "kc-chips" }, chips) : null,
    h("div", { class: "kc-foot", title: `Zuletzt aktualisiert ${fmtFullDate(t.updatedAt)} · gemeldet ${fmtFullDate(t.createdAt)}` }, icon("clock"), `Aktualisiert ${ageText(t.updatedAt)}`));
  card.querySelector(".kc-title").setAttribute("draggable", "false");
  attachCardDrag(card, t);
  return card;
}

// Tab-Wechsel: Feder auf scrollLeft (kritisch gedämpft), sofort unterbrechbar durch Berührung
let colSpring = null;
function scrollToCol(track, i) {
  colSpring?.stop();
  track.style.scrollSnapType = "none";
  const restore = () => { track.style.scrollSnapType = ""; colSpring = null; };
  colSpring = spring({ from: track.scrollLeft, to: track.children[i].offsetLeft - track.children[0].offsetLeft, response: 0.4, onUpdate: (v) => { track.scrollLeft = v; }, onDone: restore });
  if (!track._grab) { track._grab = true; track.addEventListener("pointerdown", () => { colSpring?.stop(); restore(); }, { passive: true }); track.addEventListener("wheel", () => { colSpring?.stop(); restore(); }, { passive: true }); }
}

function drawBoard() {
  if (!board) return;
  const list = applyFilters(tickets);
  COLS.forEach((s, i) => {
    const items = list.filter((t) => t.status === s);
    board.counts[i].textContent = String(items.length);
    board.tabCounts[i].textContent = String(items.length);
    const body = board.bodies[i];
    clear(body);
    let shown = items;
    if (s === "erledigt") shown = items.slice(0, doneShown);
    if (!shown.length) body.append(h("div", { class: "col-empty" }, tickets.length && !items.length && list.length !== tickets.length ? "Keine Treffer" : s === "erledigt" ? "Noch nichts erledigt" : "Hier ist nichts offen"));
    shown.forEach((t) => body.append(cardEl(t)));
    if (s === "erledigt" && items.length > shown.length) {
      body.append(h("button", { type: "button", class: "btn small line more-btn", onclick: () => { doneShown += 10; drawBoard(); } }, `Mehr anzeigen (${items.length - shown.length} weitere)`));
    }
  });
  const nothing = !tickets.length;
  board.empty.hidden = !nothing;
  board.filterBadge.textContent = String(Object.entries(filters).filter(([k, v]) => v && k !== "sort").length || "");
  board.filterBadge.hidden = !board.filterBadge.textContent;
}

function buildBoard() {
  const sel = (key, label, opts, extra) => h("label", null, label, h("select", { class: "field", onchange: (e) => { filters[key] = e.target.value; extra?.(); saveFilters(); drawBoard(); } },
    opts.map(([v, t]) => h("option", { value: v, selected: filters[key] === v }, t))));
  const search = h("input", { class: "field", type: "search", placeholder: "Nummer, Titel oder Text …", value: filters.q, "aria-label": "Suche", oninput: (e) => { filters.q = e.target.value; saveFilters(); drawBoard(); } });
  const subSelect = h("select", { class: "field", "aria-label": "Unterkategorie", onchange: (e) => { filters.sub = e.target.value; saveFilters(); drawBoard(); } });
  const fillSub = () => {
    const seen = new Map();
    for (const t of tickets) if (t.sub && (!filters.category || t.category === filters.category)) seen.set(t.sub, `${catLabel(t.category)} › ${t.subLabel}`);
    if (filters.sub && !seen.has(filters.sub)) filters.sub = "";
    clear(subSelect);
    subSelect.append(h("option", { value: "" }, "Alle"), ...[...seen].sort((a, b) => a[1].localeCompare(b[1], "de")).map(([v, l]) => h("option", { value: v, selected: filters.sub === v }, l)));
  };
  const filterBadge = h("span", { class: "fbadge", hidden: true });
  const filterPanel = h("div", { class: "filter-panel", id: "filter-panel" },
    sel("category", "Gerät / Kategorie", [["", "Alle"], ...Object.entries(CATEGORIES).map(([k, c]) => [k, c.label])], () => { filters.sub = ""; fillSub(); }),
    h("label", null, "Unterkategorie", subSelect),
    sel("priority", "Priorität", [["", "Alle"], ...Object.entries(PRIO)]),
    sel("sort", "Sortierung", [["updated", "Zuletzt aktualisiert"], ["newest", "Neueste zuerst"], ["oldest", "Älteste zuerst"], ["priority", "Priorität"]]),
    h("button", { class: "btn small line", type: "button", onclick: () => { filters = { category: "", sub: "", priority: "", q: "", sort: "updated" }; saveFilters(); buildView(); } }, "Zurücksetzen"));
  const toggle = h("button", { class: "btn small line filter-toggle", type: "button", "aria-expanded": "false", "aria-controls": "filter-panel",
    onclick: () => { const open = !toolbar.classList.contains("open"); toolbar.classList.toggle("open", open); toggle.setAttribute("aria-expanded", String(open)); } }, icon("sliders"), "Filter", filterBadge);
  const toolbar = h("section", { class: "toolbar", "aria-label": "Suche und Filter" },
    h("div", { class: "search-row" }, h("label", { class: "search" }, h("span", { class: "visually-hidden" }, "Suche"), icon("search"), search), toggle), filterPanel);

  const heads = [], counts = [], tabCounts = [], bodies = [], cols = [], tabs = [];
  const tabBar = h("div", { class: "tabs", role: "tablist", "aria-label": "Spalten" });
  const track = h("div", { class: "board", role: "presentation" });
  COLS.forEach((s, i) => {
    const count = h("span", { class: "count" }, "0");
    const tc = h("span", { class: "count" }, "0");
    const tab = h("button", { type: "button", role: "tab", class: "tab s-" + s, id: "tab-" + s, "aria-selected": String(i === activeCol), "aria-controls": "col-" + s,
      onclick: () => { activeCol = i; scrollToCol(track, i); markTab(i); } }, STATUS[s], tc);
    tabs.push(tab); tabCounts.push(tc); tabBar.append(tab);
    const body = h("div", { class: "col-body" });
    const col = h("section", { class: "col s-" + s, id: "col-" + s, "data-status": s, "aria-labelledby": "colh-" + s, role: "tabpanel" },
      h("h2", { class: "col-head", id: "colh-" + s }, h("span", { class: "dot" }), STATUS[s], count), body);
    heads.push(col); counts.push(count); bodies.push(body); cols.push(col); track.append(col);
  });
  const markTab = (i) => {
    tabs.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    tabs[i].scrollIntoView({ block: "nearest", inline: "center", behavior: "auto" });
  };
  let raf = 0;
  track.addEventListener("scroll", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { if (track.clientWidth && window.innerWidth < 900) { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== activeCol) { activeCol = i; markTab(i); } } });
  }, { passive: true });
  tabBar.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = (activeCol + (e.key === "ArrowRight" ? 1 : COLS.length - 1)) % COLS.length;
    tabs[i].click(); tabs[i].focus();
  });
  const empty = h("div", { class: "card empty-state", hidden: true }, h("p", { class: "big" }, "Noch keine Meldungen – alles in Ordnung 🙂"), h("p", null, "Sobald Mama etwas meldet, erscheint es hier."));
  const root = h("div", { class: "board-area" }, toolbar, empty, tabBar, track);
  fillSub();
  board = { root, bodies, counts, tabCounts, cols, tabs, empty, filterBadge, fillSub, track, markTab };
  return root;
}

function buildView() {
  clear(app);
  closeMenu();
  app.append(header(), buildBoard(), h("div", { id: "drawer-host" }));
  drawBoard();
  board.markTab(activeCol);
  requestAnimationFrame(() => { if (window.innerWidth < 900) board.track.scrollTo({ left: activeCol * board.track.clientWidth, behavior: "auto" }); });
}

let ticketSig = "";
async function loadTickets() {
  const next = (await api("/tickets")).tickets;
  const sig = JSON.stringify(next.map((t) => [t.id, t.status, t.priority, t.updatedAt, t.unread, t.title]));
  if (sig === ticketSig && tickets.length === next.length) return;
  if (board?.root.classList.contains("dragging") || menuEl) return; // nicht mitten in einer Aktion neu zeichnen
  ticketSig = sig;
  tickets = next;
  if (board) { board.fillSub(); drawBoard(); }
}

async function boardView(ticketId) {
  if (!board || !document.body.contains(board.root)) {
    cleanup();
    ticketSig = "";
    buildView();
    await loadTickets();
    stop = poll(loadTickets, 30000);
  } else {
    await loadTickets().catch(() => {}); // beim Wechsel zwischen Übersicht und Detail aktuell halten
  }
  if (ticketId) { if (!drawerCtl) drawerCtl = makeDrawer(); await drawerCtl.open(ticketId); }
  else if (drawerCtl) { drawerCtl.destroy(); drawerCtl = null; }
}

// ------------------------------------------------------------ Detail (Seitenleiste / Vollbild)
function makeDrawer() {
  const host = $("#drawer-host");
  const wide = window.innerWidth >= 900;
  const scrim = h("div", { class: "scrim" + (wide ? " parallel" : ""), onclick: () => { location.hash = "#/"; } });
  const el = h("aside", { class: "drawer", role: "dialog", "aria-modal": "false", "aria-label": "Ticketdetails", tabindex: "-1" });
  host.append(scrim, el);
  document.body.classList.add("drawer-open");
  const bg = board?.root;
  let gone = false;
  const ctl = panel(el, {
    axis: "x",
    // Wisch nach rechts schließt (Touch/Stift von überall außer Eingabefeldern; Maus nur über „Schließen“)
    ignore: (e) => e.pointerType === "mouse" || !!e.target.closest("textarea,input,select,dialog,.lightbox"),
    onProgress: (p) => {
      scrim.style.opacity = wide ? "1" : String(p);
      if (bg && !wide && !reduced()) { bg.style.transformOrigin = "50% 0"; bg.style.transform = `scale(${1 - 0.04 * p})`; bg.style.opacity = String(1 - 0.2 * p); }
    },
    onClosed: () => { if (!gone) location.hash = "#/"; },
  });
  ctl.open();
  let cur = null; // { id, destroy(), refresh() }
  const lastFocus = document.activeElement;
  const onKey = (e) => {
    if (e.key !== "Escape" || menuEl || $(".lightbox") || el.querySelector("dialog[open]")) return;
    location.hash = "#/";
  };
  document.addEventListener("keydown", onKey);
  const cleanup = () => {
    scrim.remove(); el.remove(); ctl.destroy();
    if (bg) { bg.style.transform = ""; bg.style.opacity = ""; }
    const card = lastFocus && document.body.contains(lastFocus) ? lastFocus : null;
    card?.focus?.({ preventScroll: true });
  };
  return {
    async open(id) {
      if (cur && String(cur.id) === String(id)) return;
      cur?.destroy();
      clear(el);
      cur = await renderDetail(el, id);
      if (cur) el.focus({ preventScroll: true });
    },
    refreshIf(id) { if (cur && String(cur.id) === String(id)) cur.refresh(); },
    destroy() {
      gone = true;
      cur?.destroy();
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("drawer-open");
      if (ctl.closed) cleanup(); else ctl.close(cleanup);
    },
  };
}

async function renderDetail(panel, id) {
  panel.append(h("div", { class: "drawer-load" }, h("div", { class: "spinner", role: "status", "aria-label": "Wird geladen" })));
  let t;
  try { t = (await api("/tickets/" + id)).ticket; } catch (e) {
    if (e.status === 404) { toast("Ticket nicht gefunden.", true); location.hash = "#/"; return null; }
    clear(panel);
    panel.append(h("div", { class: "drawer-load" }, h("div", { class: "error-box", role: "alert" }, e.message), h("p"), h("button", { class: "btn", onclick: () => { location.hash = "#/"; } }, "Schließen")));
    return null;
  }
  clear(panel);
  let pollStop = null;
  const me = () => cfg.userName || "Mama";

  const statusSel = h("select", { class: "field", "aria-label": "Status", onchange: async (e) => change({ status: e.target.value }) },
    Object.entries(STATUS).map(([v, l]) => h("option", { value: v }, l)));
  const prioSel = h("select", { class: "field", "aria-label": "Priorität", onchange: async (e) => change({ priority: e.target.value }) },
    Object.entries(PRIO).map(([v, l]) => h("option", { value: v }, l)));
  const thread = h("div", { class: "thread" });
  const first = h("div", { class: "card firstmsg" });
  const triageBox = h("section", { class: "card triage", "aria-label": "Eingrenzung", hidden: true });
  const title = h("h2", { class: "d-title" });
  const meta = h("div", { class: "meta" });

  function syncList() {
    const x = tickets.find((k) => String(k.id) === String(t.id));
    if (x) { Object.assign(x, { status: t.status, priority: t.priority, updatedAt: t.updatedAt, unread: false }); drawBoard(); }
  }
  async function change(patch) {
    try { t = (await api("/tickets/" + t.id, { method: "PATCH", body: patch })).ticket; draw(true); syncList(); toast("Gespeichert"); } catch (e) { toast(e.message, true); draw(true); }
  }

  const closeText = h("textarea", { class: "field", maxLength: 4000, placeholder: "Optional: kurze Abschlussnachricht an Mama …", "aria-label": "Abschlusskommentar" });
  const dlg = h("dialog", { "aria-labelledby": "dlg-t" }, h("h3", { id: "dlg-t" }, "Als erledigt markieren"),
    h("p", { class: "muted" }, "Mama bekommt eine E-Mail, dass die Meldung erledigt ist."), closeText,
    h("div", { class: "actions" },
      h("button", { class: "btn line", type: "button", onclick: () => dlg.close() }, "Abbrechen"),
      h("button", { class: "btn primary", type: "button", onclick: async () => {
        try {
          t = (await api(`/tickets/${t.id}/comments`, { method: "POST", body: { text: closeText.value.trim(), status: "erledigt" } })).ticket;
          closeText.value = ""; dlg.close(); draw(true); syncList(); toast("Als erledigt markiert");
        } catch (e) { toast(e.message, true); }
      } }, "Erledigt")));

  const doneBtn = h("button", { class: "btn ok", type: "button", onclick: () => { dlg.showModal(); closeText.focus(); } }, icon("check"), "Als erledigt markieren");
  const reopenBtn = h("button", { class: "btn", type: "button", onclick: () => change({ status: "neu" }) }, icon("undo"), "Wieder öffnen");
  const delBtn = h("button", { class: "btn danger small", type: "button", onclick: async () => {
    if (!confirm(`Ticket #${t.id} samt Bildern endgültig löschen?`)) return;
    try { await api("/tickets/" + t.id, { method: "DELETE" }); tickets = tickets.filter((k) => k.id !== t.id); toast("Gelöscht."); location.hash = "#/"; drawBoard(); } catch (e) { toast(e.message, true); }
  } }, icon("trash"), "Löschen");

  picker = imagePicker({ label: "Bild anhängen", className: "btn small line" });
  const reply = h("textarea", { class: "field", maxLength: 4000, placeholder: "Antwort an Mama … (Strg+Enter zum Senden; Bilder per Strg+V einfügen)", "aria-label": "Antwort" });
  const after = h("select", { class: "field", "aria-label": "Status nach dem Senden" },
    h("option", { value: "" }, "Status beibehalten"), h("option", { value: "in_arbeit" }, "→ In Arbeit"), h("option", { value: "wartet" }, "→ Wartet auf Rückmeldung"), h("option", { value: "erledigt" }, "→ Erledigt"));
  const send = h("button", { class: "btn primary", type: "button" }, icon("send"), "Senden");
  const err = h("div", { class: "error-box", role: "alert", hidden: true });
  async function doSend() {
    err.hidden = true;
    if (!reply.value.trim() && !picker.count) { err.textContent = "Bitte Text eingeben oder ein Bild anhängen."; err.hidden = false; return; }
    send.disabled = true;
    try {
      const images = await picker.uploadAll();
      t = (await api(`/tickets/${t.id}/comments`, { method: "POST", body: { text: reply.value.trim(), images, status: after.value || undefined } })).ticket;
      reply.value = ""; after.value = ""; picker.reset(); draw(true); syncList(); toast("Gesendet");
    } catch (e) { err.textContent = e.message; err.hidden = false; } finally { send.disabled = false; }
  }
  send.addEventListener("click", doSend);
  reply.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") doSend(); });
  const compose = h("section", { class: "compose card" }, h("h3", null, "Antworten"), reply, picker.el, err,
    h("div", { class: "row2" }, h("label", { class: "muted" }, "Danach: "), after, h("span", { class: "spacer" }), send));

  const close = h("a", { class: "btn icon-only line", href: "#/", "aria-label": "Schließen", title: "Schließen" }, icon("close"));
  const headEl = h("div", { class: "drawer-head" }, h("div", { class: "grow" }, title, meta), close);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => panel.style.setProperty("--head-h", headEl.offsetHeight + "px")) : null;
  ro?.observe(headEl);
  panel.append(
    headEl,
    h("div", { class: "drawer-body" },
      h("div", { class: "card controls" },
        h("div", { class: "ctl-grid" }, h("label", null, "Status", statusSel), h("label", null, "Priorität", prioSel)),
        h("div", { class: "ctl-actions" }, doneBtn, reopenBtn, delBtn)),
      triageBox, first, thread, compose),
    dlg);

  function drawTriage() {
    const g = t.triage;
    triageBox.hidden = !g;
    clear(triageBox);
    if (!g) return;
    triageBox.append(
      h("h3", null, icon("search"), "Eingrenzung", g.urgent ? h("span", { class: "chip p-dringend" }, icon("alert"), "dringend") : null),
      h("p", { class: "tri-summary" }, g.summary),
      h("ul", { class: "tri-list" },
        h("li", null, h("strong", null, "Unterkategorie: "), `${catLabel(t.category)} › ${g.subLabel}`),
        g.steps.map((s) => h("li", null, h("strong", null, s.key + ": "), s.a)),
        g.tips.map((x) => h("li", null, h("strong", null, `Tipp „${x.title}“: `), "probiert, half nicht"))),
      ...(g.guess ? [h("p", { class: "tri-guess" }, h("strong", null, "Vermutung: "), g.guess)] : []));
  }
  let sig = "";
  function draw(force) {
    title.textContent = `#${t.id} · ${t.title}`;
    meta.textContent = `${catSub(t)} · gemeldet ${fmtFullDate(t.createdAt)}`;
    drawTriage();
    statusSel.value = t.status; prioSel.value = t.priority;
    doneBtn.hidden = t.status === "erledigt"; reopenBtn.hidden = t.status !== "erledigt";
    const s = t.updatedAt + t.timeline.length + t.status + t.priority;
    if (s === sig && !force) return;
    sig = s;
    clear(first);
    first.append(h("div", { class: "muted" }, `${me()} schreibt:`), h("div", { class: "text" }, t.description), ...(t.images?.length ? [thumbsFor(t.images)] : []));
    clear(thread);
    for (const e of t.timeline) {
      if (e.type === "comment") {
        const mine = e.author === "admin";
        thread.append(h("div", { class: "bubble " + (mine ? "me" : "other") }, h("div", { class: "who" }, mine ? "Du" : me()),
          e.text ? h("div", { class: "text" }, e.text) : null, thumbsFor(e.images), h("div", { class: "time" }, fmtWhen(e.at))));
      } else {
        const by = e.by === "user" ? me() : e.by === "auto" ? "automatisch" : "Du";
        let txt = "";
        if (e.kind === "status") txt = `Status: ${STATUS[e.from]} → ${STATUS[e.to]} (${by})`;
        else if (e.kind === "priority") txt = `Priorität: ${PRIO[e.from]} → ${PRIO[e.to]}`;
        else if (e.kind === "reopen") txt = `${me()} hat wieder geschrieben – Ticket wieder geöffnet`;
        thread.append(h("div", { class: "event" }, txt, " · ", fmtWhen(e.at)));
      }
    }
  }
  draw(true);
  syncList();
  const refresh = async () => { const n = (await api("/tickets/" + t.id)).ticket; if (n.updatedAt !== t.updatedAt || n.status !== t.status) { t = n; draw(false); } };
  pollStop = poll(refresh, 20000);
  return { id: t.id, refresh, destroy() { pollStop?.(); ro?.disconnect(); picker?.destroy(); picker = null; } };
}

// ------------------------------------------------------------ Einstellungen
function b64ToU8(b64) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function settingsView() {
  cleanup();
  clear(app);
  app.append(header(backBtn()), h("div", { class: "spinner", role: "status" }));
  const data = await api("/settings");
  const s = data.settings;
  clear(app);
  const f = (name, label, type = "text", ph = "") => h("label", null, label, h("input", { class: "field", name, type, placeholder: ph, value: s[name] || "", autocomplete: "off" }));
  const c = (name, label) => h("label", { class: "check" }, h("input", { type: "checkbox", name, checked: s[name] !== false }), label);
  const form = h("form", { class: "settings-grid card", onsubmit: async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = Object.fromEntries(["adminEmail", "userEmail", "userName", "adminName"].map((k) => [k, String(fd.get(k) || "")]));
    for (const k of ["notifyAdminEmail", "notifyAdminPush", "notifyUserEmail"]) body[k] = fd.get(k) === "on";
    try { const r = await api("/settings", { method: "PUT", body }); cfg.userName = r.settings.userName; cfg.adminName = r.settings.adminName; toast("Gespeichert"); } catch (ex) { toast(ex.message, true); }
  } },
    h("h3", null, "E-Mail & Namen"),
    f("adminEmail", "Deine E-Mail-Adresse (Admin)", "email", "du@example.de"),
    f("userEmail", "E-Mail-Adresse von Mama", "email", "mama@example.de"),
    f("userName", "Wie heißt Mama in den Texten?", "text", "Mama"),
    f("adminName", "Dein Name für Mama", "text", "z. B. Dein Sohn Max"),
    c("notifyAdminEmail", "Mich per E-Mail benachrichtigen (neues Ticket, Antwort von Mama)"),
    c("notifyAdminPush", "Mich per Push-Nachricht benachrichtigen"),
    c("notifyUserEmail", "Mama per E-Mail benachrichtigen (deine Antwort, Ticket erledigt)"),
    h("div", null, h("button", { class: "btn primary", type: "submit" }, "Speichern")));

  const mailState = h("p", null, "E-Mail-Versand: ", data.status.emailConfigured ? h("span", { class: "pill-ok" }, "bereit (Resend)") : h("span", { class: "pill-no" }, "noch nicht eingerichtet (RESEND_API_KEY fehlt)"), ` · Absender: ${data.status.mailFrom}`);
  const testBtn = (target, label) => h("button", { class: "btn small line", type: "button", onclick: async () => {
    try { const r = await api("/notify-test", { method: "POST", body: { target } }); toast(r.ok ? "Test-Mail verschickt" : "Nicht verschickt: " + r.error, !r.ok); } catch (e) { toast(e.message, true); }
  } }, label);

  // Push
  const pushMsg = h("p", { class: "muted" });
  const pushBtn = h("button", { class: "btn primary", type: "button" }, "Push-Nachrichten auf diesem Gerät aktivieren");
  const pushTest = h("button", { class: "btn small", type: "button", onclick: async () => {
    try { const r = await api("/push/test", { method: "POST" }); toast(r.sent ? `Test an ${r.sent} Gerät(e) gesendet` : "Kein Gerät angemeldet oder Push nicht eingerichtet.", !r.sent); } catch (e) { toast(e.message, true); }
  } }, "Test-Push senden");
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  async function pushState() {
    pushBtn.hidden = false; pushTest.hidden = true;
    if (!data.status.pushConfigured) { pushMsg.textContent = "Push ist auf dem Server noch nicht eingerichtet (VAPID-Schlüssel fehlen)."; pushBtn.hidden = true; return; }
    if (isIos && !standalone) { pushMsg.textContent = "Auf dem iPhone geht Push nur, wenn du diese Seite zum Home-Bildschirm hinzufügst und von dort öffnest (iOS 16.4 oder neuer). Anleitung unten."; pushBtn.hidden = true; return; }
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) { pushMsg.textContent = "Dieser Browser unterstützt keine Push-Nachrichten."; pushBtn.hidden = true; return; }
    if (Notification.permission === "denied") { pushMsg.textContent = "Benachrichtigungen sind für diese Seite blockiert. Bitte in den Browser- bzw. iOS-Einstellungen erlauben."; pushBtn.hidden = true; return; }
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) { pushMsg.textContent = "Dieses Gerät erhält Push-Nachrichten."; pushBtn.textContent = "Push auf diesem Gerät ausschalten"; pushBtn.dataset.on = "1"; pushTest.hidden = false; }
    else { pushMsg.textContent = "Dieses Gerät erhält noch keine Push-Nachrichten."; pushBtn.textContent = "Push-Nachrichten auf diesem Gerät aktivieren"; delete pushBtn.dataset.on; }
  }
  pushBtn.addEventListener("click", async () => {
    pushBtn.disabled = true;
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        await api("/push/unsubscribe", { method: "POST", body: { endpoint: existing.endpoint } });
        await existing.unsubscribe();
      } else {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") throw new Error("Ohne Erlaubnis gibt es keine Push-Nachrichten.");
        const { publicKey } = await api("/push/key");
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(publicKey) });
        await api("/push/subscribe", { method: "POST", body: sub.toJSON() });
        toast("Push aktiviert");
      }
    } catch (e) { toast(e.message, true); }
    pushBtn.disabled = false;
    pushState();
  });
  pushState().catch(() => {});

  const copy = async (txt) => { try { await navigator.clipboard.writeText(txt); toast("Kopiert"); } catch { toast("Kopieren nicht möglich – bitte markieren.", true); } };
  const access = h("section", { class: "card settings-grid" }, h("h3", null, "Zugang für Mama"),
    h("p", { class: "muted" }, "Der Link meldet sie automatisch an. Alternativ gibt sie die Zahl (PIN) ein."),
    h("div", { class: "kv" }, h("strong", null, "Link"), h("code", null, data.access.link || "(USER_TOKEN fehlt)"), h("button", { class: "btn small", type: "button", onclick: () => copy(data.access.link) }, "Kopieren")),
    h("div", { class: "kv" }, h("strong", null, "PIN"), h("code", null, data.access.pin || "(USER_PIN fehlt)"), h("button", { class: "btn small", type: "button", onclick: () => copy(data.access.pin) }, "Kopieren")),
    h("p", { class: "muted" }, "Geändert werden Link und PIN in Netlify unter Umgebungsvariablen (USER_TOKEN, USER_PIN)."));

  app.append(header(backBtn()),
    h("div", { class: "settings-grid settings-page" },
      form,
      h("section", { class: "card settings-grid" }, h("h3", null, "Benachrichtigungen testen"), mailState,
        h("div", { class: "row2" }, testBtn("admin", "Test-Mail an mich"), testBtn("user", "Test-Mail an Mama"))),
      h("section", { class: "card settings-grid" }, h("h3", null, "Push-Nachrichten"), pushMsg, h("div", null, pushBtn, " ", pushTest),
        h("p", null, h("a", { href: "/hilfe.html#admin" }, "Anleitung: App installieren & Push aktivieren (iPhone / Windows)"))),
      access,
      h("section", { class: "card settings-grid" }, h("h3", null, "Selbst gelöst (Statistik)"),
        h("p", { class: "muted" }, "Wie oft Mama ein Problem mit den Tipps des Assistenten selbst gelöst hat. Dafür entsteht kein Ticket und es gibt keine Benachrichtigung."),
        h("p", null, h("strong", null, String(data.stats?.solvedTotal || 0)), " selbst gelöst"),
        data.stats?.bySub?.length ? h("ul", null, data.stats.bySub.map((x) => h("li", null, `${x.label}: ${x.count}`))) : null),
      h("section", { class: "card" }, h("button", { class: "btn line", type: "button", onclick: async () => { await api("/logout", { method: "POST" }); loginView(); } }, "Abmelden"))));
}

// ------------------------------------------------------------ Routing
async function route() {
  const hash = location.hash || "#/";
  try {
    if (hash === "#/settings") { board = null; window.scrollTo(0, 0); return await settingsView(); }
    const m = /^#\/t\/(\d+)$/.exec(hash);
    if (m) return await boardView(m[1]);
    return await boardView(null);
  } catch (e) {
    if (e.status === 401) return loginView(cfg.role ? "Bitte melde dich neu an." : "");
    clear(app);
    app.append(header(), h("div", { class: "error-box", role: "alert" }, e.message), h("p"), h("button", { class: "btn primary", onclick: route }, "Noch einmal versuchen"));
  }
}

async function boot() {
  watchOnline();
  registerSW();
  window.addEventListener("hashchange", () => { if (cfg.role) route(); });
  try { cfg = await api("/me"); } catch (e) { if (e.status === 401) return loginView(); return app.replaceChildren(h("div", { class: "error-box" }, e.message)); }
  if (cfg.role !== "admin") { await api("/logout", { method: "POST" }).catch(() => {}); return loginView("Dieser Bereich ist nur für den Admin."); }
  route();
}
boot();

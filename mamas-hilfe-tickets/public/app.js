import { $, h, clear, api, setAuthHandler, toast, fmtWhen, CATEGORIES, imagePicker, thumbsFor, registerSW, poll, watchOnline } from "/common.js";
import { icon } from "/icons.js";
import { initPress } from "/motion.js";
initPress();
import { loadTree, findSub, createWizard } from "/triage.js";

const app = $("#app");
const TOKEN_KEY = "mh_token";
const STATUS = {
  neu: { label: "Gesendet – wird bald angeschaut" },
  in_arbeit: { label: "Wird bearbeitet" },
  wartet: { label: "Du bist dran – bitte antworte" },
  erledigt: { label: "Erledigt" },
};
let me = { userName: "", adminName: "" };
let stopPoll = null;
let activePicker = null;
let authed = false;

// ------------------------------------------------------------ Anmeldung
function readTokenFromUrl() {
  const u = new URL(location.href);
  const t = u.searchParams.get("t");
  if (t) { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* privat */ } }
  return t;
}

async function startSession() {
  try {
    me = await api("/me");
    return true;
  } catch { /* weiter */ }
  let token = null;
  try { token = localStorage.getItem(TOKEN_KEY); } catch { /* */ }
  if (!token) return false;
  try {
    const r = await api("/session", { method: "POST", body: { token } });
    me = r;
    return true;
  } catch (e) {
    if (e.status === 401) { try { localStorage.removeItem(TOKEN_KEY); } catch { /* */ } return false; }
    throw e;
  }
}

function useManifestWithToken() {
  let token = null;
  try { token = localStorage.getItem(TOKEN_KEY); } catch { /* */ }
  if (token) $("#manifest").href = "/api/manifest?t=" + encodeURIComponent(token);
}

function loginView(message) {
  stopAll();
  clear(app);
  const input = h("input", { class: "big pin-input", type: "text", inputMode: "numeric", pattern: "[0-9]*", autocomplete: "one-time-code", maxLength: 10, "aria-label": "Deine Zahl", placeholder: "••••••" });
  const err = h("div", { class: "error-box", role: "alert", hidden: !message }, message || "");
  const btn = h("button", { class: "btn primary huge", type: "submit" }, "Weiter");
  const form = h("form", { class: "login-card", onsubmit: async (e) => {
    e.preventDefault();
    err.hidden = true;
    const pin = input.value.replace(/\D/g, "");
    if (pin.length < 4) { err.textContent = "Bitte gib die ganze Zahl ein."; err.hidden = false; return; }
    btn.disabled = true;
    try {
      const r = await api("/session", { method: "POST", body: { pin } });
      if (r.token) { try { localStorage.setItem(TOKEN_KEY, r.token); } catch { /* */ } }
      me = r;
      authed = true;
      useManifestWithToken();
      route();
    } catch (ex) {
      err.textContent = ex.message; err.hidden = false; btn.disabled = false; input.select();
    }
  } },
    h("div", { class: "logo", "aria-hidden": "true" }, icon("message")),
    h("h1", { class: "large-title" }, "Willkommen!"),
    h("p", { class: "hello" }, "Bitte gib deine Zahl ein. Sie steht auf dem Zettel, den du bekommen hast."),
    h("label", { for: "pin" }, h("span", { class: "visually-hidden" }, "Deine Zahl")),
    input, err, h("div", { class: "hint" }, "Du brauchst die Zahl nur einmal pro Gerät."), btn,
    h("p", { class: "page-foot" }, h("a", { href: "/hilfe.html" }, "Hilfe: App aufs Handy oder den PC legen"))
  );
  input.id = "pin";
  app.append(form);
  setTimeout(() => input.focus(), 50);
}

// ------------------------------------------------------------ Hilfsfunktionen
function stopAll() {
  if (stopPoll) { stopPoll(); stopPoll = null; }
  if (activePicker) { activePicker.destroy(); activePicker = null; }
}

function errorView(e, retry) {
  clear(app);
  app.append(h("div", { class: "empty-state" }, h("p", { class: "big" }, "Das hat leider nicht geklappt"),
    h("div", { class: "error-box", role: "alert" }, e.message), h("p"), h("button", { class: "btn primary huge", onclick: retry }, "Noch einmal versuchen")));
}

const greeting = () => (me.userName ? `Hallo ${me.userName}!` : "Hallo!");
const adminName = () => me.adminName || "Dein IT-Support";

function badge(status) {
  const s = STATUS[status] || STATUS.neu;
  return h("span", { class: "badge s-" + status }, s.label);
}

// ------------------------------------------------------------ Startseite
const catRow = (key, c, href) => h("a", { class: "list-row tile-link", href },
  h("span", { class: "ico-tile" }, icon(c.ico)), h("span", { class: "lbl" }, c.label), icon("chevR", "chev"));

async function homeView() {
  stopAll();
  const list = h("ul", { class: "ticket-list" });
  const listWrap = h("div", null, h("div", { class: "skeleton-list", role: "status", "aria-label": "Wird geladen" }, h("div", { class: "skeleton" }), h("div", { class: "skeleton" })));
  clear(app);
  app.append(
    h("h1", { class: "large-title" }, "Meine Hilfe"),
    h("p", { class: "hello" }, greeting()),
    h("a", { class: "cta", href: "#new" }, icon("plus"), "Problem melden"),
    h("h2", { class: "section" }, "Was ist betroffen?"),
    h("div", { class: "list" }, Object.entries(CATEGORIES).map(([key, c]) => catRow(key, c, `#new/${key}`))),
    h("h2", { class: "section" }, "Meine Meldungen"),
    listWrap,
    h("p", { class: "page-foot" }, h("a", { href: "/hilfe.html" }, icon("phone"), "Hilfe: App installieren"))
  );
  let last = "";
  const load = async () => {
    const { tickets } = await api("/tickets");
    tickets.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
    const sig = JSON.stringify(tickets.map((t) => [t.id, t.status, t.updatedAt, t.unread]));
    if (sig === last) return;
    last = sig;
    clear(list);
    if (!tickets.length) {
      clear(listWrap);
      listWrap.append(h("div", { class: "card empty-state" }, h("p", { class: "big" }, "Noch keine Meldungen – alles in Ordnung 🙂"), h("p", null, "Wenn etwas nicht funktioniert, tippe oben auf „Problem melden“.")));
      return;
    }
    for (const t of tickets) {
      const cat = CATEGORIES[t.category] || CATEGORIES.sonstiges;
      list.append(h("li", null, h("a", { class: "ticket-card" + (t.unread ? " unread" : ""), href: `#ticket=${t.id}` },
        h("span", { class: "ico-tile" }, icon(cat.ico)),
        h("span", { class: "body" }, h("span", { class: "t-title" }, t.title),
          h("span", { class: "t-meta" }, badge(t.status), t.unread ? h("span", { class: "new-pill" }, "Neue Antwort") : null, h("span", null, "Zuletzt: " + fmtWhen(t.updatedAt)))),
        icon("chevR", "chev"))));
    }
    clear(listWrap);
    listWrap.append(list);
  };
  try { await load(); } catch (e) { return errorView(e, homeView); }
  stopPoll = poll(load, 30000);
}

const navbar = (backEl, title) => h("div", { class: "navbar" }, backEl, title ? h("div", { class: "title" }, title) : null);
const backLink = (href) => h("a", { class: "back", href }, icon("chevL"), "Zurück");

// ------------------------------------------------------------ Neues Problem: Kategorie -> Unterkategorie -> Fragen
function categoryView() {
  stopAll();
  clear(app);
  app.append(
    navbar(backLink("#")),
    h("h1", { class: "page-title" }, "Was ist betroffen?"),
    h("div", { class: "list" }, Object.entries(CATEGORIES).map(([key, c]) => catRow(key, c, `#new/${key}`))),
    h("div", { class: "wiz-nav" }, h("a", { class: "linkbtn", href: "#write" }, icon("pen"), "Ich schreibe es lieber selbst")));
}

async function subView(cat) {
  stopAll();
  const c = CATEGORIES[cat];
  if (!c) { location.hash = "#new"; return; }
  const tree = await loadTree();
  const subs = tree.categories[cat]?.subs || [];
  clear(app);
  app.append(
    navbar(backLink("#new")),
    h("h1", { class: "page-title" }, c.label),
    h("h2", { class: "section first" }, "Was passt am besten?"),
    h("div", { class: "list" }, subs.map((s) => h("a", { class: "list-row sub-link", href: `#new/${s.id}` },
      h("span", { class: "ico-tile" }, icon(c.ico)), h("span", { class: "lbl" }, s.label), icon("chevR", "chev")))),
    h("div", { class: "wiz-nav" }, h("a", { class: "linkbtn", href: `#write/${cat}` }, icon("pen"), "Ich schreibe es lieber selbst")));
}

async function wizardView(subId) {
  stopAll();
  const tree = await loadTree();
  const found = findSub(tree, subId);
  if (!found) { location.hash = "#new"; return; }
  const { cat, sub } = found;
  const picker = imagePicker({ label: "Foto hinzufügen" });
  activePicker = picker;
  const mount = h("div");
  clear(app);
  app.append(mount);
  const wiz = createWizard({
    sub, picker, mount,
    onBack: () => { location.hash = `#new/${cat}`; },
    onSkip: () => { location.hash = `#write/${cat}`; },
    onSolved: async ({ tip }) => {
      api("/triage/solved", { method: "POST", body: { sub: sub.id, tip } }).catch(() => {}); // stille Statistik
      clear(app);
      stopAll();
      app.append(h("div", { class: "card success" }, h("div", { class: "check", "aria-hidden": "true" }, icon("check")), h("h1", { class: "page-title" }, "Prima, das freut mich!"),
        h("p", null, "Schön, dass es geklappt hat. Du musst nichts weiter tun."), h("p", { class: "muted" }, "Wenn das Problem wiederkommt, melde dich einfach noch einmal."),
        h("a", { class: "btn primary huge", href: "#" }, "Zur Startseite")));
    },
    onFinish: (triage) => {
      ticketForm({ category: cat, sub, triage, picker, onBack: () => { clear(app); app.append(mount); wiz.undoLast(); } });
    },
  });
  wiz.show();
}

// Formular zum Absenden. Ohne triage = freies Schreiben (mit Kachelauswahl), mit triage = vorausgefüllt nach dem Assistenten.
function ticketForm({ category: presetCat = "", sub = null, triage = null, picker = null, onBack, backHref = "#new" }) {
  clear(app);
  let category = presetCat;
  picker = picker || imagePicker({ label: "Foto oder Bildschirmfoto hinzufügen" });
  if (activePicker !== picker) { activePicker?.destroy(); }
  activePicker = picker;
  const c = CATEGORIES[presetCat];
  const err = h("div", { class: "error-box", role: "alert", hidden: true });
  const text = h("textarea", { class: "big", id: "desc", maxLength: 4000,
    placeholder: triage ? "Hier kannst du noch etwas dazuschreiben …" : "Zum Beispiel: Mein Handy findet das WLAN nicht mehr.", "aria-describedby": "desc-hint desc-err" });
  const descErr = h("p", { class: "field-error", id: "desc-err", role: "alert", hidden: true }, icon("alert"), "Bitte schreibe kurz, was nicht funktioniert.");
  // Prüfung direkt am Feld: erst nach dem Verlassen des Feldes, danach beim Tippen
  let touched = false;
  const checkDesc = () => { const bad = text.value.trim().length < 3; descErr.hidden = !(touched && bad); text.setAttribute("aria-invalid", String(touched && bad)); return !bad; };
  text.addEventListener("blur", () => { touched = text.value.length > 0; checkDesc(); });
  text.addEventListener("input", () => { if (touched) checkDesc(); });
  if (triage) { text.value = `${c.label}: ${sub.label}.\n\n`; }
  const send = h("button", { class: "btn primary huge", type: "submit" }, icon("send"), "Abschicken");
  const tiles = h("div", { class: "tiles list", role: "radiogroup", "aria-label": "Wo ist das Problem?" },
    Object.entries(CATEGORIES).map(([key, cc]) => h("label", { class: "tile" },
      h("input", { type: "radio", name: "cat", value: key, checked: key === presetCat, onchange: () => { category = key; syncPw(); } }),
      h("span", { class: "face" }, h("span", { class: "ico-tile" }, icon(cc.ico)), cc.label))));

  const pwNote = h("div", { class: "info-box", id: "pw-note", role: "note", hidden: true }, icon("shield"), " Bitte schreibe hier niemals dein Passwort hin. Wir fragen dich nie danach.");
  const syncPw = () => { pwNote.hidden = !(["outlook", "office", "fernhilfe"].includes(category) || ["sonstiges.konto", "sonstiges.email"].includes(sub?.id)); };
  const recap = triage ? h("details", { class: "recap" }, h("summary", null, "Das habe ich mir gemerkt"),
    h("ul", null, [h("li", null, `${c.label}: ${sub.label}`), ...triage.steps.map((s) => h("li", null, `${s.key}: ${s.a}`)), ...triage.tips.map((t) => h("li", null, `Tipp „${t.title}“: hat nicht geholfen`))])) : null;

  const form = h("form", { novalidate: true, onsubmit: async (e) => {
    e.preventDefault();
    err.hidden = true;
    const desc = text.value.trim();
    if (!category) { err.textContent = "Bitte tippe oben auf eine Kachel: Wo ist das Problem?"; err.hidden = false; err.scrollIntoView({ block: "center" }); return; }
    touched = true; if (!checkDesc()) { text.focus(); descErr.scrollIntoView({ block: "center" }); return; }
    send.disabled = true; send.textContent = "Wird gesendet …";
    try {
      const images = await picker.uploadAll();
      const body = { category, description: desc, images };
      if (triage) body.triage = triage;
      const { ticket } = await api("/tickets", { method: "POST", body });
      toast("Gesendet. Danke!");
      sessionStorage.setItem("mh_sent", ticket.id);
      location.hash = `#ticket=${ticket.id}`;
    } catch (ex) {
      err.textContent = ex.message; err.hidden = false; send.disabled = false; clear(send); send.append(icon("send"), "Abschicken");
    }
  } },
    triage
      ? [h("div", { class: "chosen" }, h("span", { class: "ico-tile" }, icon(c.ico)), `${c.label}: ${sub.label}`), recap]
      : h("fieldset", null, h("legend", null, "1. Wo ist das Problem?"), tiles),
    h("fieldset", null, h("legend", null, h("label", { for: "desc" }, triage ? "Möchtest du noch etwas dazuschreiben?" : "2. Was ist passiert?")), text,
      h("div", { class: "hint", id: "desc-hint" }, triage ? "Du kannst den Text unten ergänzen oder einfach gleich abschicken." : "Schreib einfach in eigenen Worten. Du kannst auch das Mikrofon auf der Tastatur benutzen und sprechen."), descErr, pwNote),
    h("fieldset", null, h("legend", null, triage ? "Fotos (wenn du magst)" : "3. Foto (wenn du magst)"), picker.el,
      h("div", { class: "hint" }, "Zum Beispiel ein Foto vom Bildschirm oder von einer Fehlermeldung.")),
    err, send
  );
  syncPw();
  app.append(
    navbar(onBack ? h("button", { class: "back", type: "button", onclick: onBack }, icon("chevL"), "Zurück") : backLink(backHref)),
    h("h1", { class: "page-title" }, triage ? "Fast fertig" : "Neues Problem"),
    form
  );
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------ Meldung ansehen
async function ticketView(id) {
  stopAll();
  clear(app);
  app.append(h("div", { class: "skeleton-list", role: "status", "aria-label": "Wird geladen" }, h("div", { class: "skeleton" }), h("div", { class: "skeleton" })));
  let ticket;
  try { ticket = (await api("/tickets/" + encodeURIComponent(id))).ticket; } catch (e) {
    if (e.status === 404) { location.hash = "#"; return; }
    return errorView(e, () => ticketView(id));
  }
  clear(app);
  const cat = CATEGORIES[ticket.category] || CATEGORIES.sonstiges;
  const head = navbar(backLink("#"));
  const title = h("div", { class: "ticket-head" }, h("h1", { class: "ticket-title" }, ticket.title), h("p", null, h("span", { id: "st" })));
  const thread = h("div", { class: "thread", "aria-live": "polite" });
  const composerHost = h("div");
  app.append(head, title, thread, composerHost);

  const picker = imagePicker({ label: "Foto anhängen", className: "btn line" });
  activePicker = picker;
  const text = h("textarea", { class: "big", maxLength: 4000, "aria-label": "Deine Nachricht", placeholder: "Deine Antwort …" });
  const err = h("div", { class: "error-box", role: "alert", hidden: true });
  const send = h("button", { class: "btn primary", type: "submit" }, "Senden");
  const doneBtn = h("button", { class: "btn ok", type: "button", onclick: async () => {
    if (!confirm("Hat sich das Problem erledigt?")) return;
    try { await api("/tickets/" + ticket.id, { method: "PATCH", body: { status: "erledigt" } }); toast("Prima! Danke für die Rückmeldung."); await refresh(true); } catch (e) { toast(e.message, true); }
  } }, icon("check"), "Hat sich erledigt");
  const doneBanner = h("div", { class: "done-banner", hidden: true }, icon("checkCircle"), h("span", null, "Diese Meldung ist erledigt. Ist das Problem wieder da? Schreib einfach unten – dann machen wir sie wieder auf."));
  const composer = h("form", { class: "composer", novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); err.hidden = true;
    if (!text.value.trim() && !picker.count) { err.textContent = "Bitte schreibe etwas oder füge ein Foto hinzu."; err.hidden = false; return; }
    send.disabled = true; send.textContent = "Wird gesendet …";
    try {
      const images = await picker.uploadAll();
      await api(`/tickets/${ticket.id}/comments`, { method: "POST", body: { text: text.value.trim(), images } });
      text.value = ""; picker.reset();
      toast("Gesendet");
      await refresh(true);
    } catch (ex) { err.textContent = ex.message; err.hidden = false; } finally { send.disabled = false; send.textContent = "Senden"; }
  } }, doneBanner, text, picker.el, err, h("div", { class: "row" }, send, doneBtn));
  composerHost.append(composer);

  let lastSig = "";
  const draw = (t, forceScroll) => {
    $("#st").replaceChildren(badge(t.status));
    doneBtn.hidden = t.status === "erledigt";
    doneBanner.hidden = t.status !== "erledigt";
    const sig = t.updatedAt + t.status + t.timeline.length;
    if (sig === lastSig && !forceScroll) return;
    const nearBottom = window.innerHeight + window.scrollY > document.body.scrollHeight - 160;
    lastSig = sig;
    clear(thread);
    thread.append(h("div", { class: "bubble me" }, h("div", { class: "who" }, "Du"), h("div", { class: "text" }, t.description), thumbsFor(t.images), h("div", { class: "time" }, fmtWhen(t.createdAt))));
    for (const e of t.timeline) {
      if (e.type === "comment") {
        const mine = e.author === "user";
        thread.append(h("div", { class: "bubble " + (mine ? "me" : "other") },
          h("div", { class: "who" }, mine ? "Du" : adminName()),
          e.text ? h("div", { class: "text" }, e.text) : null, thumbsFor(e.images), h("div", { class: "time" }, fmtWhen(e.at))));
      } else if (e.kind === "status") {
        const s = STATUS[e.to];
        thread.append(h("div", { class: "event" }, e.to === "erledigt" ? (e.by === "user" ? "Du hast das Problem als erledigt markiert" : "Erledigt") : `Neuer Stand: ${s.label}`, " · ", fmtWhen(e.at)));
      } else if (e.kind === "reopen") {
        thread.append(h("div", { class: "event" }, "Die Meldung ist wieder offen · ", fmtWhen(e.at)));
      }
    }
    if (forceScroll || nearBottom) setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: forceScroll ? "smooth" : "auto" }), 30);
  };
  async function refresh(force) {
    const r = await api("/tickets/" + encodeURIComponent(ticket.id));
    ticket = r.ticket;
    draw(ticket, force);
  }
  draw(ticket, false);
  if (sessionStorage.getItem("mh_sent") === String(ticket.id)) {
    sessionStorage.removeItem("mh_sent");
    thread.before(h("div", { class: "done-banner", role: "status" }, icon("checkCircle"), h("span", null, "Danke! Deine Meldung ist angekommen. Du bekommst hier Bescheid, sobald es etwas Neues gibt.")));
  }
  stopPoll = poll(() => refresh(false), 20000);
}

// ------------------------------------------------------------ Routing
async function route() {
  const hash = location.hash || "#";
  window.scrollTo(0, 0);
  try {
    if (hash === "#new") return categoryView();
    let m2 = /^#new\/([a-z]+)$/.exec(hash);
    if (m2) return await subView(m2[1]);
    m2 = /^#new\/([a-z]+\.[a-z0-9-]+)$/.exec(hash);
    if (m2) return await wizardView(m2[1]);
    m2 = /^#write(?:\/([a-z]+))?$/.exec(hash);
    if (m2) return ticketForm({ category: CATEGORIES[m2[1]] ? m2[1] : "", backHref: m2[1] ? `#new/${m2[1]}` : "#new" });
    const m = /^#ticket=(\d+)$/.exec(hash);
    if (m) return await ticketView(m[1]);
    return await homeView();
  } catch (e) {
    if (e.status === 401) return loginView("Bitte melde dich neu an.");
    errorView(e, route);
  }
}

async function boot() {
  watchOnline();
  readTokenFromUrl();
  useManifestWithToken();
  registerSW();
  window.addEventListener("hashchange", () => { if (authed) route(); });
  setAuthHandler(async () => {
    let token = null;
    try { token = localStorage.getItem(TOKEN_KEY); } catch { /* */ }
    if (!token) return false;
    try { await api("/session", { method: "POST", body: { token } }); return true; } catch { return false; }
  });
  let ok = false;
  try { ok = await startSession(); } catch (e) { return errorView(e, boot); }
  if (!ok) return loginView();
  authed = true;
  route();
}
boot();

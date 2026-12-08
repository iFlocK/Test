import { $, h, clear, api, toast, fmtWhen, fmtFullDate, CATEGORIES, imagePicker, thumbsFor, registerSW, poll, watchOnline } from "/common.js";

const app = $("#app");
const STATUS = { neu: "Neu", in_arbeit: "In Arbeit", wartet: "Wartet auf Rückmeldung", erledigt: "Erledigt" };
const COUNTER_LABEL = { neu: "Offen (neu)", in_arbeit: "In Arbeit", wartet: "Wartet auf Rückmeldung", erledigt: "Erledigt" };
const PRIO = { niedrig: "Niedrig", normal: "Normal", hoch: "Hoch", dringend: "Dringend" };
const PRIO_RANK = { dringend: 3, hoch: 2, normal: 1, niedrig: 0 };
const FILTER_KEY = "mh_admin_filters";

let cfg = { adminName: "", userName: "" };
let stop = null;
let picker = null;
let tickets = [];
let filters = { status: "aktiv", category: "", sub: "", priority: "", q: "", sort: "updated" };
try { Object.assign(filters, JSON.parse(localStorage.getItem(FILTER_KEY) || "{}")); } catch { /* */ }
const saveFilters = () => { try { localStorage.setItem(FILTER_KEY, JSON.stringify(filters)); } catch { /* */ } };

const badge = (s) => h("span", { class: "badge s-" + s }, STATUS[s] || s);
const prio = (p) => h("span", { class: "prio p-" + p }, PRIO[p] || p);
const catLabel = (c) => { const x = CATEGORIES[c]; return x ? `${x.icon} ${x.label}` : c; };
const catSub = (t) => (t.subLabel ? `${catLabel(t.category)} › ${t.subLabel}` : catLabel(t.category));

function cleanup() {
  if (stop) { stop(); stop = null; }
  if (picker) { picker.destroy(); picker = null; }
}

// ------------------------------------------------------------ Login
function loginView(msg) {
  cleanup();
  clear(app);
  const pw = h("input", { class: "field", type: "password", autocomplete: "current-password", required: true, id: "pw", "aria-label": "Passwort" });
  const err = h("div", { class: "error-box", role: "alert", hidden: !msg }, msg || "");
  const btn = h("button", { class: "btn primary", type: "submit" }, "Anmelden");
  app.append(h("div", { class: "login card" }, h("h1", null, "Tickets – Verwaltung"),
    h("form", { onsubmit: async (e) => {
      e.preventDefault(); err.hidden = true; btn.disabled = true;
      try { cfg = await api("/session", { method: "POST", body: { password: pw.value } }); route(); } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; pw.select(); }
    } }, h("label", { for: "pw" }, "Passwort"), pw, err, btn)));
  pw.focus();
}

function header(extra) {
  return h("header", { class: "top" },
    h("h1", null, h("a", { href: "#/", class: "title-link" }, "🎫 Tickets")),
    h("nav", null, extra, h("a", { class: "btn small", href: "#/settings" }, "⚙️ Einstellungen")));
}

// ------------------------------------------------------------ Liste
function applyFilters(list) {
  const q = filters.q.trim().toLowerCase().replace(/^#/, "");
  let out = list.filter((t) => {
    if (filters.status === "aktiv" && t.status === "erledigt") return false;
    if (filters.status && filters.status !== "aktiv" && filters.status !== "alle" && t.status !== filters.status) return false;
    if (filters.category && t.category !== filters.category) return false;
    if (filters.sub && t.sub !== filters.sub) return false;
    if (filters.priority && t.priority !== filters.priority) return false;
    if (q && !(String(t.id) === q || t.searchText.toLowerCase().includes(q) || (CATEGORIES[t.category]?.label || "").toLowerCase().includes(q))) return false;
    return true;
  });
  const by = {
    updated: (a, b) => (a.updatedAt < b.updatedAt ? 1 : -1),
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
    priority: (a, b) => PRIO_RANK[b.priority] - PRIO_RANK[a.priority] || (a.updatedAt < b.updatedAt ? 1 : -1),
  }[filters.sort] || ((a, b) => 0);
  return out.sort(by);
}

async function listView() {
  cleanup();
  clear(app);
  const counters = h("section", { class: "counters", "aria-label": "Übersicht" });
  const rows = h("div", { class: "rows", role: "list" });
  const sel = (key, label, opts) => h("label", null, label, h("select", { class: "field", onchange: (e) => { filters[key] = e.target.value; saveFilters(); drawRows(); drawCounters(); } },
    opts.map(([v, t]) => h("option", { value: v, selected: filters[key] === v }, t))));
  const search = h("input", { class: "field", type: "search", placeholder: "Nummer, Titel oder Text …", value: filters.q, "aria-label": "Suche", oninput: (e) => { filters.q = e.target.value; saveFilters(); drawRows(); } });
  const subSelect = h("select", { class: "field", "aria-label": "Unterkategorie", onchange: (e) => { filters.sub = e.target.value; saveFilters(); drawRows(); } });
  const fillSub = () => {
    const seen = new Map();
    for (const t of tickets) if (t.sub && (!filters.category || t.category === filters.category)) seen.set(t.sub, `${CATEGORIES[t.category]?.label || t.category} › ${t.subLabel}`);
    if (filters.sub && !seen.has(filters.sub)) filters.sub = "";
    clear(subSelect);
    subSelect.append(h("option", { value: "" }, "Alle"), ...[...seen].sort((a, b) => a[1].localeCompare(b[1], "de")).map(([v, l]) => h("option", { value: v, selected: filters.sub === v }, l)));
  };
  const filterBar = h("section", { class: "filters", "aria-label": "Filter" },
    h("label", { class: "search" }, "Suche", search),
    sel("status", "Status", [["aktiv", "Aktive (ohne erledigt)"], ["alle", "Alle"], ...Object.entries(STATUS)]),
    h("label", null, "Gerät / Kategorie", h("select", { class: "field", onchange: (e) => { filters.category = e.target.value; filters.sub = ""; saveFilters(); fillSub(); drawRows(); drawCounters(); } },
      [["", "Alle"], ...Object.entries(CATEGORIES).map(([k, c]) => [k, c.label])].map(([v, t]) => h("option", { value: v, selected: filters.category === v }, t)))),
    h("label", null, "Unterkategorie", subSelect),
    sel("priority", "Priorität", [["", "Alle"], ...Object.entries(PRIO)]),
    sel("sort", "Sortierung", [["updated", "Zuletzt aktualisiert"], ["newest", "Neueste zuerst"], ["oldest", "Älteste zuerst"], ["priority", "Priorität"]]),
    h("button", { class: "btn small", type: "button", onclick: () => { filters = { status: "aktiv", category: "", sub: "", priority: "", q: "", sort: "updated" }; saveFilters(); listView(); } }, "Zurücksetzen"));
  app.append(header(), counters, filterBar,
    h("div", { class: "table-head", "aria-hidden": "true" }, h("span", null, "Nr."), h("span", null, "Meldung"), h("span", null, "Gerät"), h("span", null, "Status"), h("span", null, "Priorität"), h("span", null, "Aktualisiert")),
    rows);

  const drawCounters = () => {
    clear(counters);
    for (const s of ["neu", "in_arbeit", "wartet", "erledigt"]) {
      const n = tickets.filter((t) => t.status === s).length;
      counters.append(h("button", { type: "button", class: `counter s-${s}` + (filters.status === s ? " active" : ""), "aria-pressed": String(filters.status === s),
        onclick: () => { filters.status = filters.status === s ? "aktiv" : s; saveFilters(); listView(); } },
        h("div", { class: "n" }, String(n)), h("div", { class: "l" }, COUNTER_LABEL[s])));
    }
  };
  const drawRows = () => {
    const list = applyFilters(tickets);
    clear(rows);
    if (!list.length) { rows.append(h("div", { class: "empty card" }, tickets.length ? "Keine Meldungen passen zu den Filtern." : "Noch keine Meldungen. Sobald etwas eingeht, erscheint es hier. 🎉")); return; }
    for (const t of list) {
      rows.append(h("a", { class: "row" + (t.unread ? " unread" : ""), role: "listitem", href: `#/t/${t.id}` },
        h("span", { class: "num" }, "#" + t.id),
        h("span", { class: "t" }, h("span", { class: "ttl" }, t.unread ? h("span", { class: "dot", title: "Ungelesen" }) : null, t.title), h("span", { class: "snip" }, (t.lastAuthor === "admin" ? "Du: " : "") + t.snippet)),
        h("span", { class: "cat" }, catLabel(t.category), t.subLabel ? h("span", { class: "subl" }, t.subLabel) : null),
        h("span", { class: "st" }, badge(t.status)),
        h("span", { class: "pr" }, prio(t.priority)),
        h("span", { class: "upd" }, fmtWhen(t.updatedAt))));
    }
  };
  const load = async () => { tickets = (await api("/tickets")).tickets; fillSub(); drawCounters(); drawRows(); };
  await load();
  stop = poll(load, 30000);
}

// ------------------------------------------------------------ Detail
async function detailView(id) {
  cleanup();
  clear(app);
  app.append(header(), h("div", { class: "spinner", role: "status", "aria-label": "Wird geladen" }));
  let t;
  try { t = (await api("/tickets/" + id)).ticket; } catch (e) { if (e.status === 404) { toast("Ticket nicht gefunden.", true); location.hash = "#/"; return; } throw e; }
  clear(app);

  const statusSel = h("select", { class: "field", "aria-label": "Status", onchange: async (e) => change({ status: e.target.value }) },
    Object.entries(STATUS).map(([v, l]) => h("option", { value: v }, l)));
  const prioSel = h("select", { class: "field", "aria-label": "Priorität", onchange: async (e) => change({ priority: e.target.value }) },
    Object.entries(PRIO).map(([v, l]) => h("option", { value: v }, l)));
  const thread = h("div", { class: "thread" });
  const first = h("div", { class: "card firstmsg" });
  const triageBox = h("section", { class: "card triage", "aria-label": "Eingrenzung", hidden: true });
  const title = h("h2");
  const meta = h("div", { class: "meta" });

  async function change(patch) {
    try { t = (await api("/tickets/" + t.id, { method: "PATCH", body: patch })).ticket; draw(true); toast("Gespeichert ✅"); } catch (e) { toast(e.message, true); draw(true); }
  }

  // Abschluss-Dialog
  const closeText = h("textarea", { class: "field", maxLength: 4000, placeholder: "Optional: kurze Abschlussnachricht an Mama …", "aria-label": "Abschlusskommentar" });
  const dlg = h("dialog", { "aria-labelledby": "dlg-t" }, h("h3", { id: "dlg-t" }, "Als erledigt markieren"),
    h("p", { class: "muted" }, "Mama bekommt eine E-Mail, dass die Meldung erledigt ist."), closeText,
    h("div", { class: "actions" },
      h("button", { class: "btn", type: "button", onclick: () => dlg.close() }, "Abbrechen"),
      h("button", { class: "btn primary", type: "button", onclick: async () => {
        try {
          t = (await api(`/tickets/${t.id}/comments`, { method: "POST", body: { text: closeText.value.trim(), status: "erledigt" } })).ticket;
          closeText.value = ""; dlg.close(); draw(true); toast("Als erledigt markiert ✅");
        } catch (e) { toast(e.message, true); }
      } }, "Erledigt ✅")));

  const doneBtn = h("button", { class: "btn ok", type: "button", onclick: () => { dlg.showModal(); closeText.focus(); } }, "✅ Als erledigt markieren");
  const reopenBtn = h("button", { class: "btn", type: "button", onclick: () => change({ status: "neu" }) }, "↩︎ Wieder öffnen");
  const delBtn = h("button", { class: "btn danger small", type: "button", onclick: async () => {
    if (!confirm(`Ticket #${t.id} samt Bildern endgültig löschen?`)) return;
    try { await api("/tickets/" + t.id, { method: "DELETE" }); toast("Gelöscht."); location.hash = "#/"; } catch (e) { toast(e.message, true); }
  } }, "🗑 Löschen");

  picker = imagePicker({ label: "📷 Bild anhängen", className: "btn small" });
  const reply = h("textarea", { class: "field", maxLength: 4000, placeholder: "Antwort an Mama … (Strg+Enter zum Senden; Bilder per Strg+V einfügen)", "aria-label": "Antwort" });
  const after = h("select", { class: "field", "aria-label": "Status nach dem Senden", style: undefined },
    h("option", { value: "" }, "Status beibehalten"), h("option", { value: "in_arbeit" }, "→ In Arbeit"), h("option", { value: "wartet" }, "→ Wartet auf Rückmeldung"), h("option", { value: "erledigt" }, "→ Erledigt"));
  const send = h("button", { class: "btn primary", type: "button" }, "Senden");
  const err = h("div", { class: "error-box", role: "alert", hidden: true });
  async function doSend() {
    err.hidden = true;
    if (!reply.value.trim() && !picker.count) { err.textContent = "Bitte Text eingeben oder ein Bild anhängen."; err.hidden = false; return; }
    send.disabled = true; send.textContent = "Sende …";
    try {
      const images = await picker.uploadAll();
      t = (await api(`/tickets/${t.id}/comments`, { method: "POST", body: { text: reply.value.trim(), images, status: after.value || undefined } })).ticket;
      reply.value = ""; after.value = ""; picker.reset(); draw(true); toast("Gesendet ✅");
    } catch (e) { err.textContent = e.message; err.hidden = false; } finally { send.disabled = false; send.textContent = "Senden"; }
  }
  send.addEventListener("click", doSend);
  reply.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") doSend(); });
  const compose = h("section", { class: "compose card" }, h("h3", null, "Antworten"), reply, picker.el, err,
    h("div", { class: "row2" }, h("label", { class: "muted" }, "Danach: "), after, h("span", { class: "spacer" }), send));

  app.append(
    header(h("a", { class: "btn small", href: "#/" }, "← Übersicht")),
    h("div", { class: "detail" },
      h("div", null, title, meta, triageBox, first, thread, compose),
      h("aside", null, h("div", { class: "card" },
        h("label", null, "Status", statusSel), h("label", null, "Priorität", prioSel),
        doneBtn, reopenBtn, h("hr"), delBtn))),
    dlg);

  function drawTriage() {
    const g = t.triage;
    triageBox.hidden = !g;
    clear(triageBox);
    if (!g) return;
    triageBox.append(
      h("h3", null, "🔎 Eingrenzung", g.urgent ? h("span", { class: "badge s-wartet urgent" }, "dringend") : null),
      h("p", { class: "tri-summary" }, g.summary),
      h("ul", { class: "tri-list" },
        h("li", null, h("strong", null, "Unterkategorie: "), `${CATEGORIES[t.category]?.label || t.category} › ${g.subLabel}`),
        g.steps.map((s) => h("li", null, h("strong", null, s.key + ": "), s.a)),
        g.tips.map((x) => h("li", null, h("strong", null, `Tipp „${x.title}“: `), "probiert, half nicht"))),
      g.guess ? h("p", { class: "tri-guess" }, h("strong", null, "Vermutung: "), g.guess) : null);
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
    first.append(h("div", { class: "muted" }, `${me()} schreibt:`), h("div", { class: "text" }, t.description), thumbsFor(t.images));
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
  const me = () => cfg.userName || "Mama";
  draw(true);
  stop = poll(async () => { const n = (await api("/tickets/" + t.id)).ticket; if (n.updatedAt !== t.updatedAt) { t = n; draw(false); } }, 20000);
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
  app.append(header(h("a", { class: "btn small", href: "#/" }, "← Übersicht")), h("div", { class: "spinner", role: "status" }));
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
    try { const r = await api("/settings", { method: "PUT", body }); cfg.userName = r.settings.userName; cfg.adminName = r.settings.adminName; toast("Gespeichert ✅"); } catch (ex) { toast(ex.message, true); }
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
  const testBtn = (target, label) => h("button", { class: "btn small", type: "button", onclick: async () => {
    try { const r = await api("/notify-test", { method: "POST", body: { target } }); toast(r.ok ? "Test-Mail verschickt ✅" : "Nicht verschickt: " + r.error, !r.ok); } catch (e) { toast(e.message, true); }
  } }, label);

  // Push
  const pushMsg = h("p", { class: "muted" });
  const pushBtn = h("button", { class: "btn primary", type: "button" }, "🔔 Push-Nachrichten auf diesem Gerät aktivieren");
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
    if (sub) { pushMsg.textContent = "✅ Dieses Gerät erhält Push-Nachrichten."; pushBtn.textContent = "Push auf diesem Gerät ausschalten"; pushBtn.dataset.on = "1"; pushTest.hidden = false; }
    else { pushMsg.textContent = "Dieses Gerät erhält noch keine Push-Nachrichten."; pushBtn.textContent = "🔔 Push-Nachrichten auf diesem Gerät aktivieren"; delete pushBtn.dataset.on; }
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
        toast("Push aktiviert ✅");
      }
    } catch (e) { toast(e.message, true); }
    pushBtn.disabled = false;
    pushState();
  });
  pushState().catch(() => {});

  const copy = async (txt) => { try { await navigator.clipboard.writeText(txt); toast("Kopiert ✅"); } catch { toast("Kopieren nicht möglich – bitte markieren.", true); } };
  const access = h("section", { class: "card settings-grid" }, h("h3", null, "Zugang für Mama"),
    h("p", { class: "muted" }, "Der Link meldet sie automatisch an. Alternativ gibt sie die Zahl (PIN) ein."),
    h("div", { class: "kv" }, h("strong", null, "Link"), h("code", null, data.access.link || "(USER_TOKEN fehlt)"), h("button", { class: "btn small", type: "button", onclick: () => copy(data.access.link) }, "Kopieren")),
    h("div", { class: "kv" }, h("strong", null, "PIN"), h("code", null, data.access.pin || "(USER_PIN fehlt)"), h("button", { class: "btn small", type: "button", onclick: () => copy(data.access.pin) }, "Kopieren")),
    h("p", { class: "muted" }, "Geändert werden Link und PIN in Netlify unter Umgebungsvariablen (USER_TOKEN, USER_PIN)."));

  app.append(header(h("a", { class: "btn small", href: "#/" }, "← Übersicht")),
    h("div", { class: "settings-grid" },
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
      h("section", { class: "card" }, h("button", { class: "btn", type: "button", onclick: async () => { await api("/logout", { method: "POST" }); loginView(); } }, "Abmelden"))));
}

// ------------------------------------------------------------ Routing
async function route() {
  const hash = location.hash || "#/";
  window.scrollTo(0, 0);
  try {
    if (hash === "#/settings") return await settingsView();
    const m = /^#\/t\/(\d+)$/.exec(hash);
    if (m) return await detailView(m[1]);
    return await listView();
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

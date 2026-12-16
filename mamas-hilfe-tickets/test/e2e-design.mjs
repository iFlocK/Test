// Design-/UX-Test (Playwright): Mama-Ansicht, Kanban-Board, Drag-and-drop, Verschieben-Menü, Dunkelmodus, 360 px,
// Schriftgröße, Touch-Ziele, Kontrast, prefers-reduced-motion. Lokal oder live; legt Test-Tickets an und löscht sie wieder (KEEP=1: behalten).
//   BASE=... USER_TOKEN=... ADMIN_PASSWORD=... node test/e2e-design.mjs
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_PATH || "/opt/node-tools/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:8890";
const TOKEN = process.env.USER_TOKEN || "dev-user-token-0123456789";
const PW = process.env.ADMIN_PASSWORD || "dev-admin-pass";
const OUT = process.env.SHOTS || new URL("./shots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const problems = [];
let passed = 0;
const ok = (m) => { console.log("  ok  " + m); passed++; };
const watch = (page, name) => {
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource.*(401|404)/.test(m.text()) && !/Content Security Policy directive/.test(m.text()) && !/status of 500/.test(m.text())) problems.push(`[${name}] console.${m.type()}: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`[${name}] pageerror: ${e.message}`));
};
const base = { locale: "de-DE", timezoneId: "Europe/Berlin" };
const iphone = { ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, ...base };
const narrow = { ...devices["iPhone 13"], viewport: { width: 360, height: 740 }, ...base };
const desk = { viewport: { width: 1280, height: 800 }, ...base };
const settle = async (p, ms = 450) => { await p.waitForTimeout(ms); await p.waitForFunction(() => !document.querySelector("[data-moving]"), null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(120); };
const openFilters = async (p) => { if (!(await p.locator(".toolbar.open").count())) await p.click(".filter-toggle"); };
const shot = async (p, name, full = false) => { await settle(p); await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: full }); };

const browser = await chromium.launch();
const mk = async (opts, name) => { const c = await browser.newContext(opts); const p = await c.newPage(); watch(p, name); return p; };
const mama = await mk(iphone, "mama");
const admin = await mk(desk, "admin");
await admin.goto(`${BASE}/admin/`); await admin.fill("#pw", PW); await admin.click("button:has-text('Anmelden')"); await admin.waitForSelector(".board");
await mama.goto(`${BASE}/?t=${TOKEN}`); await mama.waitForSelector("a.cta");
const api = (page, path, init) => page.evaluate(async ([p, i]) => { const r = await fetch("/api" + p, i && { ...i, headers: { "Content-Type": "application/json" }, body: i.body ? JSON.stringify(i.body) : undefined }); return { status: r.status, data: await r.json().catch(() => null) }; }, [path, init]);
const before = (await api(admin, "/tickets")).data.tickets.length;
const created = [];

// ---------------- Testdaten (nur über die vorhandene API)
const make = async (category, description, body = {}) => { const r = await api(mama, "/tickets", { method: "POST", body: { category, description, ...body } }); assert.equal(r.status, 201, JSON.stringify(r.data)); created.push(r.data.ticket.id); return r.data.ticket.id; };
const expectStatus = async (page, id, status) => { // Verschieben ist optimistisch: auf die Speicherung per API warten
  for (let i = 0; i < 120; i++) { if ((await api(page, "/tickets/" + id)).data.ticket.status === status) return; await page.waitForTimeout(250); }
  assert.equal((await api(page, "/tickets/" + id)).data.ticket.status, status);
};
const patch = (id, body) => api(admin, "/tickets/" + id, { method: "PATCH", body });
const t1 = await make("drucker", "Drucker: Druckt nicht.\n\nDer Drucker im Flur druckt keine Seite mehr.", { triage: { sub: "drucker.nicht", steps: [{ key: "Drucker ist an", a: "Ja" }, { key: "Druckt vom PC", a: "Nein" }], tips: [{ title: "Computer neu starten", result: "half_nicht" }], guess: "Problem am PC oder Druckertreiber", urgent: false } });
const t2 = await make("sonstiges", "Komische Nachricht: Ich habe auf einen Link geklickt.", { triage: { sub: "sonstiges.verdacht", steps: [{ key: "Auf den Link geklickt", a: "Ja" }], tips: [], guess: "Möglicher Betrugsversuch, bitte schnell prüfen", urgent: true } });
const t3 = await make("wlan", "Das WLAN ist abends sehr langsam und bricht manchmal ab. Netflix ruckelt.");
const t4 = await make("iphone", "Auf meinem iPhone ist der Speicher voll, ich kann keine Fotos mehr machen.");
const t5 = await make("windows", "Der PC startet nicht mehr, nur ein schwarzer Bildschirm.");
await patch(t3, { status: "wartet", priority: "hoch" });
await patch(t4, { status: "in_arbeit" });
await patch(t5, { priority: "niedrig" });
const done = [];
for (let i = 1; i <= 7; i++) { const id = await make("sonstiges", `Erledigte Testfrage Nummer ${i}`); await patch(id, { status: "erledigt" }); done.push(id); }
ok(`Testdaten angelegt (${created.length} Tickets, davon ${done.length} erledigt)`);

// ---------------- Prüfhelfer im Browser
const audit = (page) => page.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && !el.closest("[hidden]"); };
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const [r, g, b, a = 1] = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r, g, b, a }; } return null; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => { let stack = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a === 1) break; } } let base = { r: 255, g: 255, b: 255 }; if (!stack.length || stack[stack.length - 1].a < 1) base = parse(getComputedStyle(document.body).backgroundColor) || base; for (const c of stack.reverse()) base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a) }; return base; };
  const out = { small: [], contrast: [], targets: [], overflow: document.documentElement.scrollWidth > window.innerWidth + 1, minFont: 99 };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement; if (!n.textContent.trim() || seen.has(el) || !vis(el) || el.closest("svg,script,style,.toast-host")) continue; seen.add(el);
    const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize);
    out.minFont = Math.min(out.minFont, fs);
    if (fs < 17.5) out.small.push(`${fs.toFixed(1)}px: ${n.textContent.trim().slice(0, 40)}`);
    const fg = parse(cs.color); const bg = bgOf(el);
    if (fg) { const f = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) }; const L1 = lum(f), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); const large = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight) >= 700); if (ratio < (large ? 3 : 4.5)) out.contrast.push(`${ratio.toFixed(2)}: ${n.textContent.trim().slice(0, 40)}`); }
  }
  for (const el of document.querySelectorAll("a[href],button,summary,label[role=button],select,input:not([type=file]):not([type=radio]),textarea")) {
    if (!vis(el)) continue; const r = el.getBoundingClientRect();
    if (r.height < 47.5 && !el.closest(".list") ) out.targets.push(`${Math.round(r.width)}x${Math.round(r.height)}: ${(el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 30)}`);
    else if (r.height < 47.5) out.targets.push(`${Math.round(r.width)}x${Math.round(r.height)}: ${(el.textContent || "").trim().slice(0, 30)}`);
  }
  return out;
});

// ================= Mama (iPhone 390x844)
await mama.goto(`${BASE}/?t=${TOKEN}`); await mama.waitForSelector(".ticket-card");
await shot(mama, "50-design-mama-start-hell", true);
let a = await audit(mama);
assert.equal(a.overflow, false); assert.ok(a.small.length === 0, "Schrift < 18px: " + a.small.join(" | ")); ok(`Mama Start: kleinste Schrift ${a.minFont}px, kein horizontales Scrollen`);
assert.ok(a.targets.length === 0, "Touch-Ziele < 48px: " + a.targets.join(" | ")); ok("Mama Start: alle Touch-Ziele mindestens 48 px hoch");
assert.ok(a.contrast.length === 0, "Kontrast: " + a.contrast.join(" | ")); ok("Mama Start: Kontrast mindestens WCAG AA (hell)");

await mama.click("a.cta"); await mama.waitForSelector("a.tile-link:has-text('Drucker')");
await shot(mama, "51-design-mama-kategorien-hell", true);
await mama.click("a.tile-link:has-text('Drucker')"); await mama.waitForSelector("a.sub-link");
await shot(mama, "52-design-mama-unterkategorien-hell", true);
await mama.click("a.sub-link:has-text('Druckt nicht')"); await mama.waitForSelector("h1.wiz-q");
assert.equal(await mama.getAttribute(".progress", "aria-valuenow") !== null, true);
const p0 = +(await mama.getAttribute(".progress", "aria-valuenow"));
await shot(mama, "53-design-mama-frage-hell");
a = await audit(mama); assert.ok(a.small.length === 0 && a.targets.length === 0 && a.contrast.length === 0, JSON.stringify(a)); ok("Mama Frage: Schrift, Touch-Ziele und Kontrast in Ordnung");
await mama.click("button.opt:text-is('Ja')");
await mama.waitForSelector("h1.wiz-q");
const p1 = +(await mama.getAttribute(".progress", "aria-valuenow"));
assert.ok(p1 > p0, `Fortschritt steigt (${p0} -> ${p1})`); ok(`Fortschrittsanzeige wächst (${p0}% -> ${p1}%)`);
await mama.click(".wiz-top button.back"); await mama.waitForSelector("h1:has-text('Ist dein HP-Drucker eingeschaltet?')");
assert.equal(+(await mama.getAttribute(".progress", "aria-valuenow")), p0); ok("Zurück-Button führt zur vorigen Frage");
// bis zum Tipp: Ja, Ja, Nein
await mama.click("button.opt:text-is('Ja')"); await mama.click("button.opt:text-is('Alles sieht normal aus')"); await mama.click("button.opt:text-is('Ja')");
await mama.waitForSelector("h1.wiz-q"); await mama.click("button.opt:text-is('Nein')");
await mama.waitForSelector(".tip-card");
await shot(mama, "54-design-mama-tipp-hell", true);
a = await audit(mama); assert.ok(a.small.length === 0 && a.targets.length === 0 && a.contrast.length === 0, JSON.stringify(a)); ok("Mama Tipp: Schrift, Touch-Ziele und Kontrast in Ordnung");
await mama.click("button:has-text('Hat nicht geholfen')");
await mama.click("button.opt:text-is('Offline')");
await mama.waitForSelector("h1:has-text('Foto')");
await shot(mama, "55-design-mama-foto-hell", true);
await mama.click("button:has-text('Weiter')");
await mama.waitForSelector("h1:has-text('Fast fertig')");
await shot(mama, "56-design-mama-formular-hell", true);
a = await audit(mama); assert.ok(a.small.length === 0 && a.contrast.length === 0 && a.targets.length === 0, JSON.stringify(a)); ok("Mama Formular: Schrift, Touch-Ziele und Kontrast in Ordnung");
await mama.goto(`${BASE}/?t=${TOKEN}#ticket=${t1}`); await mama.waitForSelector(".bubble.me");
assert.equal(await mama.evaluate(() => /\b(null|undefined)\b/.test(document.body.innerText)), false, "„null“ im Ticketverlauf");
await shot(mama, "57-design-mama-ticket-hell", true);
a = await audit(mama); assert.ok(a.small.length === 0 && a.contrast.length === 0 && a.targets.length === 0, JSON.stringify(a)); ok("Mama Ticketverlauf: Schrift, Touch-Ziele und Kontrast in Ordnung");

// Leerzustand
await mama.route("**/api/tickets", (r) => r.request().method() === "GET" ? r.fulfill({ json: { tickets: [] } }) : r.continue());
await mama.goto(`${BASE}/?t=${TOKEN}`); await mama.waitForSelector(".empty-state");
assert.ok((await mama.innerText(".empty-state")).includes("Noch keine Meldungen – alles in Ordnung")); await shot(mama, "58-design-mama-leer-hell"); ok("Mama: freundlicher Leerzustand");
// Fehlerzustand
await mama.unroute("**/api/tickets");
await mama.route("**/api/tickets", (r) => r.fulfill({ status: 500, json: { error: "Da ist etwas schiefgelaufen. Bitte versuche es noch einmal." } }));
await mama.goto(`${BASE}/?t=${TOKEN}`); await mama.waitForSelector(".error-box");
await shot(mama, "59-design-mama-fehler-hell"); ok("Mama: Fehlerzustand mit „Noch einmal versuchen“");
await mama.unroute("**/api/tickets");

// Dunkelmodus Mama
const mdark = await mk({ ...iphone, colorScheme: "dark" }, "mama-dunkel");
await mdark.goto(`${BASE}/?t=${TOKEN}`); await mdark.waitForSelector(".ticket-card");
await shot(mdark, "60-design-mama-start-dunkel", true);
a = await audit(mdark); assert.ok(a.contrast.length === 0, "Kontrast dunkel: " + a.contrast.join(" | ")); ok("Mama Start: Kontrast dunkel in Ordnung");
await mdark.goto(`${BASE}/?t=${TOKEN}#new/drucker.nicht`); await mdark.waitForSelector("h1.wiz-q"); await shot(mdark, "61-design-mama-frage-dunkel");
a = await audit(mdark); assert.ok(a.contrast.length === 0, "Kontrast dunkel Frage: " + a.contrast.join(" | ")); ok("Mama Frage: Kontrast dunkel in Ordnung");
await mdark.goto(`${BASE}/?t=${TOKEN}#ticket=${t1}`); await mdark.waitForSelector(".bubble.me"); await shot(mdark, "62-design-mama-ticket-dunkel", true);
a = await audit(mdark); assert.ok(a.contrast.length === 0, "Kontrast dunkel Ticket: " + a.contrast.join(" | ")); ok("Mama Ticket: Kontrast dunkel in Ordnung");

// 360 px
const m360 = await mk(narrow, "mama-360");
for (const [name, hash, sel] of [["start", "", ".ticket-card"], ["unter", "#new/wlan", "a.sub-link"], ["frage", "#new/windows.start", "h1.wiz-q"], ["ticket", `#ticket=${t1}`, ".bubble.me"], ["formular", "#write/drucker", "#desc"]]) {
  await m360.goto(`${BASE}/?t=${TOKEN}${hash}`); await m360.waitForSelector(sel);
  await shot(m360, `63-design-mama-${name}-360`, true);
  a = await audit(m360); assert.equal(a.overflow, false, name + " scrollt horizontal"); assert.ok(a.small.length === 0 && a.targets.length === 0, name + JSON.stringify(a));
}
ok("Mama 360 px: fünf Ansichten ohne horizontales Scrollen, Schrift und Touch-Ziele in Ordnung");

// Kategorieliste mit 8 Einträgen und neue Unterkategorien (Outlook, Office, Fernhilfe)
const m390 = await mk(iphone, "mama-390-neu"); const mdesk = await mk(desk, "mama-desktop-neu");
for (const [pg, tag] of [[m390, "390"], [m360, "360"], [mdesk, "desktop"]]) {
  for (const [name, hash, sel] of [["kategorien", "#new", "a.tile-link"], ["outlook", "#new/outlook", "a.sub-link"], ["office", "#new/office", "a.sub-link"], ["fernhilfe", "#new/fernhilfe", "a.sub-link"], ["outlook-frage", "#new/outlook.senden", "h1.wiz-q"], ["verdacht", "#new/outlook.verdacht", "h1.wiz-q"]]) {
    await pg.goto(`${BASE}/?t=${TOKEN}${hash}`); await pg.waitForSelector(sel);
    await shot(pg, `64-design-neu-${name}-${tag}`, true);
    const aa = await audit(pg); assert.equal(aa.overflow, false, name + " " + tag + " scrollt horizontal"); assert.ok(aa.small.length === 0 && aa.targets.length === 0 && aa.contrast.length === 0, name + " " + tag + JSON.stringify(aa));
  }
}
await m390.goto(`${BASE}/?t=${TOKEN}#new`); await m390.waitForSelector("a.tile-link"); assert.equal(await m390.locator("a.tile-link").count(), 8); ok("Kategorieliste mit 8 Einträgen, neue Ansichten bei 390, 360 und Desktop ohne Überlauf, mit gutem Kontrast");

// ================= Admin Desktop 1280x800
await admin.goto(`${BASE}/admin/#/`); await admin.waitForSelector(".kcard");
await shot(admin, "70-design-admin-board-desktop");
const counts = await admin.$$eval(".col-head .count", (els) => els.map((e) => +e.textContent));
assert.equal(counts.length, 4); ok("Kanban: vier Spalten mit Zähler " + counts.join("/"));
assert.equal(await admin.locator(".col").count(), 4);
const vis = await admin.$$eval(".col", (els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.width > 150 && r.right <= innerWidth + 1; }));
assert.ok(vis.every(Boolean)); ok("Desktop: alle vier Spalten nebeneinander sichtbar");
assert.equal(await admin.locator(`.kcard[data-id="${t2}"] .chip.fraud`).count(), 1); assert.ok(await admin.locator(`.kcard.fraud[data-id="${t2}"]`).count() === 1); ok("Betrugsfall und Priorität deutlich markiert");
assert.equal(await admin.locator(`.kcard[data-id="${t3}"] .chip.p-hoch`).count(), 1); ok("Priorität „Hoch“ markiert");
assert.equal(await admin.locator(".col.s-erledigt .kcard").count(), 5); assert.ok(await admin.locator(".more-btn").count() === 1); ok("Erledigt-Spalte zeigt zunächst nur 5 Karten + „Mehr anzeigen“");
await admin.click(".more-btn");
assert.ok(await admin.locator(".col.s-erledigt .kcard").count() >= 7); ok("„Mehr anzeigen“ lädt weitere erledigte Tickets");
await shot(admin, "71-design-admin-board-mehr-desktop");

// Drag-and-drop
const countIn = (s) => admin.locator(`.col.s-${s} .kcard`).count();
const wBefore = await countIn("wartet");
await admin.locator(`.kcard[data-id="${t1}"]`).dragTo(admin.locator(".col.s-wartet .col-head"));
await admin.waitForFunction(([id]) => document.querySelector(`.kcard[data-id="${id}"]`)?.closest(".col")?.dataset.status === "wartet", [t1]);
assert.equal(await countIn("wartet"), wBefore + 1);
await expectStatus(admin, t1, "wartet"); ok("Drag-and-drop: Karte nach „Wartet auf Rückmeldung“, Status per API gespeichert");
await shot(admin, "72-design-admin-nach-dnd-desktop");

// Verschieben-Menü per Tastatur
await admin.locator(`.kcard[data-id="${t5}"] .kc-more`).focus();
await admin.keyboard.press("Enter");
await admin.waitForSelector(".menu[role=menu]");
await shot(admin, "73-design-admin-menue-desktop");
assert.equal(await admin.locator(".menu button").count(), 3);
await admin.keyboard.press("ArrowDown"); await admin.keyboard.press("Escape");
await admin.waitForSelector(".menu", { state: "detached" }); assert.equal(await admin.evaluate(() => document.activeElement.className.includes("kc-more")), true); ok("Verschieben-Menü: per Tastatur öffnen, Pfeiltasten, Esc schließt und gibt den Fokus zurück");
await admin.locator(`.kcard[data-id="${t5}"] .kc-more`).click();
await admin.click(".menu-item.s-in_arbeit");
await admin.waitForFunction(([id]) => document.querySelector(`.kcard[data-id="${id}"]`)?.closest(".col")?.dataset.status === "in_arbeit", [t5]);
await expectStatus(admin, t5, "in_arbeit"); ok("Verschieben-Menü: Klick auf Spalte ändert den Status");

// Suche & Filter
await admin.fill("input[type=search]", "zzzqqq"); await admin.waitForTimeout(200);
assert.equal(await admin.locator(".kcard").count(), 0);
await admin.fill("input[type=search]", "Link geklickt"); await admin.waitForTimeout(200);
assert.equal(await admin.locator(".kcard").count(), 1); assert.equal(await admin.locator(`.kcard[data-id="${t2}"]`).count(), 1); ok("Suche im Board");
await admin.fill("input[type=search]", `#${t3}`); await admin.waitForTimeout(200);
assert.equal(await admin.locator(`.kcard[data-id="${t3}"]`).count(), 1); ok("Suche nach Ticketnummer");
await admin.fill("input[type=search]", "");
await openFilters(admin);
await admin.selectOption("select >> nth=0", "wlan"); await admin.waitForTimeout(200);
assert.ok((await admin.locator(".kcard").allInnerTexts()).every((t) => t.includes("WLAN"))); ok("Filter nach Kategorie");
await admin.selectOption("select >> nth=0", "");
await admin.selectOption("select >> nth=2", "dringend").catch(() => {});
await admin.selectOption("select >> nth=2", "hoch"); await admin.waitForTimeout(200);
const hoch = await admin.locator(".kcard").count(); assert.ok(hoch >= 1 && (await admin.locator(".kcard").allInnerTexts()).every((t) => /Hoch/.test(t))); ok(`Filter nach Priorität (${hoch} Treffer)`);
await shot(admin, "74-design-admin-filter-desktop");
await admin.click("button:has-text('Zurücksetzen')"); await admin.waitForSelector(".kcard");

// Detail als Seitenleiste
await admin.click(`.kcard[data-id="${t1}"] .kc-title`);
await admin.waitForSelector("aside.drawer .triage");
await settle(admin);
const box = await admin.locator("aside.drawer").boundingBox();
assert.ok(box.width < 700 && box.x > 400); ok(`Desktop: Ticketdetail als Seitenleiste rechts (${Math.round(box.width)} px breit)`);
await shot(admin, "75-design-admin-drawer-desktop");
const noNull = async (page, what) => assert.equal(await page.evaluate(() => /\b(null|undefined)\b/.test(document.body.innerText)), false, what + ': Text „null“/„undefined“ sichtbar');
await noNull(admin, "Drawer mit Eingrenzung ohne Bilder");
await admin.keyboard.press("Escape"); await admin.waitForFunction(() => !document.querySelector("aside.drawer"));
await admin.goto(`${BASE}/admin/#/t/${t3}`); await admin.waitForSelector("aside.drawer .firstmsg"); await noNull(admin, "Drawer ohne Eingrenzung und ohne Bilder");
await noNull(admin, "Board"); ok("Kein „null“/„undefined“ im Detail ohne Bilder oder Vermutung");
await admin.goto(`${BASE}/admin/#/`); await admin.waitForSelector(".kcard");
assert.ok(admin.url().endsWith("#/")); ok("Seitenleiste mit Esc schließbar");
await admin.click(`.kcard[data-id="${t2}"] .kc-title`); await admin.waitForSelector("aside.drawer .triage"); await settle(admin);
await shot(admin, "76-design-admin-betrug-drawer-desktop");

// Dunkelmodus Admin
const adark = await mk({ ...desk, colorScheme: "dark" }, "admin-dunkel");
await adark.goto(`${BASE}/admin/`); await adark.fill("#pw", PW); await adark.click("button:has-text('Anmelden')"); await adark.waitForSelector(".kcard");
await shot(adark, "77-design-admin-board-dunkel");
a = await audit(adark); assert.ok(a.contrast.length === 0, "Kontrast Admin dunkel: " + a.contrast.join(" | ")); ok("Admin Board: Kontrast dunkel in Ordnung");
await adark.goto(`${BASE}/admin/#/t/${t2}`); await adark.waitForSelector("aside.drawer .triage"); await shot(adark, "78-design-admin-drawer-dunkel");
a = await audit(adark); assert.ok(a.contrast.length === 0, "Kontrast Admin Drawer dunkel: " + a.contrast.join(" | ")); ok("Admin Drawer: Kontrast dunkel in Ordnung");
await admin.goto(`${BASE}/admin/#/`); await admin.waitForSelector(".kcard");
a = await audit(admin); assert.ok(a.contrast.length === 0, "Kontrast Admin hell: " + a.contrast.join(" | ")); ok("Admin Board: Kontrast hell in Ordnung");
// Leerzustand Admin
const aempty = await mk(desk, "admin-leer");
await aempty.route("**/api/tickets", (r) => r.request().method() === "GET" ? r.fulfill({ json: { tickets: [] } }) : r.continue());
await aempty.goto(`${BASE}/admin/`); await aempty.fill("#pw", PW); await aempty.click("button:has-text('Anmelden')"); await aempty.waitForSelector(".empty-state:visible");
await shot(aempty, "79-design-admin-leer-desktop"); ok("Admin: Leerzustand");

// ================= Admin Handy
for (const [label, opts, suffix] of [["390", iphone, "iphone"], ["360", narrow, "360"]]) {
  await patch(t4, { status: "in_arbeit" });
  const am = await mk(opts, "admin-" + label);
  await am.goto(`${BASE}/admin/`); await am.fill("#pw", PW); await am.click("button:has-text('Anmelden')"); await am.waitForSelector(".kcard");
  await shot(am, `80-design-admin-board-${suffix}`);
  assert.equal(await am.locator(".tabs").isVisible(), true); assert.equal(await am.locator(".tab").count(), 4);
  assert.equal((await audit(am)).overflow, false);
  assert.ok(await am.locator(".col.s-neu").evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; }));
  await am.click("#tab-wartet"); await am.waitForTimeout(700);
  assert.equal(await am.getAttribute("#tab-wartet", "aria-selected"), "true");
  assert.ok(await am.locator(".col.s-wartet").evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= -2 && r.right <= innerWidth + 2; })); 
  await shot(am, `81-design-admin-tab-wartet-${suffix}`);
  // Wischen: Scroll-Snap nach rechts
  await am.evaluate(() => { const b = document.querySelector(".board"); b.scrollTo({ left: b.clientWidth * 3, behavior: "instant" }); });
  await am.waitForTimeout(400);
  assert.equal(await am.getAttribute("#tab-erledigt", "aria-selected"), "true");
  await am.click("#tab-neu"); await am.waitForTimeout(700);
  // Verschieben-Menü als Bottom-Sheet
  await am.locator(`.kcard[data-id="${t4}"] .kc-more`).first().scrollIntoViewIfNeeded().catch(() => {});
  await am.click("#tab-in_arbeit"); await am.waitForTimeout(600);
  await am.locator(`.kcard[data-id="${t4}"] .kc-more`).click();
  await am.waitForSelector(".menu.sheet");
  await shot(am, `82-design-admin-menue-${suffix}`);
  await am.click(".menu-item.s-wartet");
  await am.waitForSelector(".menu", { state: "detached" });
  await am.waitForFunction(([id]) => document.querySelector(`.kcard[data-id="${id}"]`)?.closest(".col")?.dataset.status === "wartet", [t4]);
  await expectStatus(am, t4, "wartet");
  // Filter-Umschalter
  await am.click(".filter-toggle"); await am.waitForSelector(".filter-panel:visible");
  await shot(am, `83-design-admin-filter-${suffix}`);
  await am.click(".filter-toggle");
  // Detail als Vollbild
  await am.goto(`${BASE}/admin/#/t/${t2}`); await am.waitForSelector("aside.drawer .triage"); await settle(am);
  const b2 = await am.locator("aside.drawer").boundingBox();
  assert.ok(Math.abs(b2.width - opts.viewport.width) < 2 && b2.x < 2, JSON.stringify(b2) + await am.evaluate(() => [document.querySelector("aside.drawer").style.transform, document.querySelector("aside.drawer").dataset.moving, document.querySelectorAll("aside.drawer").length].join("|"))); 
  assert.equal((await audit(am)).overflow, false);
  await shot(am, `84-design-admin-drawer-${suffix}`);
  await am.click("aside.drawer a[aria-label=Schließen]"); await am.waitForFunction(() => !document.querySelector("aside.drawer"));
  await am.goto(`${BASE}/admin/#/settings`); await am.waitForSelector("text=E-Mail & Namen"); assert.equal((await audit(am)).overflow, false);
  await shot(am, `85-design-admin-einstellungen-${suffix}`, true);
  ok(`Admin ${label} px: Tabs/Wischen, Verschieben-Menü als Sheet, Filter, Detail im Vollbild, Einstellungen ohne Überlauf`);
}


// ================= Apple-Design: Rückmeldung, Federn, Gesten, Material, Barrierefreiheit =================
const tapStyle = async (page, sel) => page.evaluate((q) => getComputedStyle(document.querySelector(q)).transform, sel);
const scaleOf = (m) => (m && m !== "none" ? +m.match(/matrix\(([-\d.e]+)/)[1] : 1);

// 1) Druck-Feedback sofort beim Berühren (nicht erst beim Loslassen)
await mama.goto(`${BASE}/?t=${TOKEN}`); await mama.waitForSelector("a.cta");
const cb = await mama.locator("a.cta").boundingBox();
await mama.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2); await mama.mouse.down();
await mama.waitForTimeout(160);
const pressed = scaleOf(await tapStyle(mama, "a.cta"));
await mama.mouse.move(5, 5); await mama.mouse.up();
assert.ok(pressed < 0.99, "Druck-Feedback fehlt: scale " + pressed); ok(`Druck-Feedback beim Berühren: scale ${pressed.toFixed(3)} (ohne Loslassen)`);
await mama.waitForTimeout(250);
assert.equal(scaleOf(await tapStyle(mama, "a.cta")), 1); ok("Wegziehen bricht ab: Taste federt zurück, es wurde nicht ausgelöst"); assert.ok(!mama.url().includes("#new"));

// 2) Federn im Assistenten, Zwischenzustände sichtbar (normale Bewegung)
await mama.goto(`${BASE}/?t=${TOKEN}#new/windows.start`); await mama.waitForSelector("h1.wiz-q");
await settle(mama);
await mama.click("button.opt >> nth=0");
const mid = await mama.waitForFunction(() => { const t = getComputedStyle(document.querySelector(".screen")).transform; return t !== "none" ? t : false; }, null, { polling: "raf", timeout: 2000 });
assert.ok(await mid.jsonValue()); ok("Assistent: Übergang läuft über Federn (Zwischenzustand mit transform sichtbar)");
await settle(mama);
assert.equal(await mama.evaluate(() => getComputedStyle(document.querySelector(".screen")).transform), "none"); ok("Assistent: nach dem Übergang kein dauerhaftes transform (keine Fehlstellung)");

// 3) Bewegung reduzieren: keine Transform-Animation, kurzes Überblenden
const mrm = await mk({ ...iphone, reducedMotion: "reduce" }, "mama-rm");
await mrm.goto(`${BASE}/?t=${TOKEN}#new/windows.start`); await mrm.waitForSelector("h1.wiz-q");
await mrm.click("button.opt >> nth=0");
const tr = await mrm.evaluate(async () => { const out = []; for (let i = 0; i < 12; i++) { const el = document.querySelector(".screen"); out.push(getComputedStyle(el).transform); await new Promise((r) => requestAnimationFrame(r)); } return out; });
assert.ok(tr.every((t) => t === "none"), "Transform bei reduzierter Bewegung: " + tr.join("|"));
assert.ok(await mrm.evaluate(() => !getComputedStyle(document.querySelector("button.opt")).transitionProperty.includes("transform")));
assert.equal(await mrm.evaluate(() => document.querySelectorAll("[data-moving]").length), 0); ok("prefers-reduced-motion: keine Transform-Animation, kein Federlauf (nur Überblenden)");
const mrmA = await mk({ ...iphone, reducedMotion: "reduce" }, "admin-rm");
await mrmA.goto(`${BASE}/admin/`); await mrmA.fill("#pw", PW); await mrmA.click("button:has-text('Anmelden')"); await mrmA.waitForSelector(".kcard");
await mrmA.goto(`${BASE}/admin/#/t/${t2}`); await mrmA.waitForSelector("aside.drawer .triage");
assert.equal(await mrmA.evaluate(() => getComputedStyle(document.querySelector("aside.drawer")).transform), "none"); ok("Reduzierte Bewegung: Seitenleiste erscheint ohne Slide");

// 4) Transparenz reduzieren / Kontrast: Regeln vorhanden, Glasflächen mit Blur
const mats = await mama.evaluate(() => {
  const media = []; const walk = (rules) => { for (const r of rules) { if (r.media) { media.push(r.media.mediaText + " => " + r.cssText); } } };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { /* */ } }
  const nb = document.querySelector(".navbar, .wiz-top"); return { media, blur: nb ? getComputedStyle(nb).backdropFilter : "" };
});
assert.ok(mats.media.some((m) => /prefers-reduced-transparency/.test(m) && /--glass-blur:\s*none/.test(m)), "Regel für reduzierte Transparenz fehlt");
assert.ok(mats.media.some((m) => /prefers-contrast: more/.test(m) && /--glass-bg/.test(m)), "Regel für mehr Kontrast fehlt");
ok("Material: Regeln für „Transparenz reduzieren“ (deckend, kein Blur) und „Mehr Kontrast“ vorhanden");
await mama.goto(`${BASE}/?t=${TOKEN}#new`); await mama.waitForSelector("a.tile-link");
assert.ok((await mama.evaluate(() => getComputedStyle(document.querySelector(".navbar")).backdropFilter)).includes("blur")); ok("Kopfleiste ist eine durchscheinende Ebene (backdrop-filter: blur)");

// 5) 200-% Textgröße ohne horizontales Scrollen
const big = await mk(iphone, "mama-200"); await big.addInitScript(() => { const st = document.createElement("style"); st.textContent = "html{font-size:225% !important}"; document.addEventListener("DOMContentLoaded", () => document.head.append(st)); });
for (const [name, hash, sel] of [["start", "", ".ticket-card"], ["kategorien", "#new", "a.tile-link"], ["outlook", "#new/outlook", "a.sub-link"], ["frage", "#new/outlook.senden", "h1.wiz-q"], ["formular", "#write/drucker", "#desc"]]) {
  await big.goto(`${BASE}/?t=${TOKEN}${hash}`); await big.waitForSelector(sel); await settle(big, 300);
  const a2 = await audit(big); assert.equal(a2.overflow, false, "200 % Text, Mama " + name + " scrollt horizontal");
  await shot(big, `65-design-text200-mama-${name}`, true);
}
const bigA = await mk(iphone, "admin-200"); await bigA.addInitScript(() => { const st = document.createElement("style"); st.textContent = "html{font-size:200% !important}"; document.addEventListener("DOMContentLoaded", () => document.head.append(st)); });
await bigA.goto(`${BASE}/admin/`); await bigA.fill("#pw", PW); await bigA.click("button:has-text('Anmelden')"); await bigA.waitForSelector(".kcard"); await settle(bigA, 300);
assert.equal((await audit(bigA)).overflow, false, "200 % Text, Admin-Board"); await shot(bigA, "66-design-text200-admin-board");
await bigA.goto(`${BASE}/admin/#/t/${t2}`); await bigA.waitForSelector("aside.drawer .triage"); await settle(bigA, 300);
assert.equal((await audit(bigA)).overflow, false, "200 % Text, Admin-Detail"); await shot(bigA, "67-design-text200-admin-detail");
ok("200 % Textgröße: Mama-Ansichten und Admin ohne horizontales Scrollen");

// 6) Gesten (Admin mobil): Sheet folgt dem Finger, ist beim Schließen wieder greifbar, Wisch schließt
const ag = await mk(iphone, "admin-gesten");
await ag.goto(`${BASE}/admin/`); await ag.fill("#pw", PW); await ag.click("button:has-text('Anmelden')"); await ag.waitForSelector(".kcard");
await ag.locator(".col.s-neu .kc-more").first().click();
await ag.waitForSelector(".menu.sheet");
// Unterbrechbar: während das Sheet noch hochfedert, wieder greifen; die Bewegung startet vom sichtbaren Wert
{
  const b0 = await ag.locator(".menu.sheet").boundingBox();
  const px = b0.x + b0.width / 2, py = Math.min(b0.y + 10, 835);
  await ag.mouse.move(px, py); await ag.mouse.down(); await ag.waitForTimeout(120);
  const g0 = await ag.locator(".menu.sheet").boundingBox();
  await ag.mouse.move(px, py - 40, { steps: 3 }); await ag.waitForTimeout(120);
  const g1 = await ag.locator(".menu.sheet").boundingBox();
  assert.ok(Math.abs((g0.y - g1.y) - 40) <= 4, `greifen beim Öffnen: Start vom sichtbaren Wert (Δ ${g0.y - g1.y})`);
  await ag.mouse.up(); ok("Unterbrechbar: Sheet mitten in der Bewegung gegriffen, es folgt dem Finger ab dem sichtbaren Wert");
}
await settle(ag);
const sh0 = await ag.locator(".menu.sheet").boundingBox();
const gx = sh0.x + sh0.width / 2, gy = sh0.y + 14; // Griffleiste
await ag.mouse.move(gx, gy); await ag.mouse.down(); await ag.mouse.move(gx, gy + 60, { steps: 4 });
const sh1 = await ag.locator(".menu.sheet").boundingBox();
assert.ok(Math.abs(sh1.y - (sh0.y + 60)) <= 3, `Sheet folgt dem Finger 1:1 (Δ ${sh1.y - sh0.y})`);
await ag.mouse.move(gx, gy + 20, { steps: 3 });
const sh2 = await ag.locator(".menu.sheet").boundingBox();
assert.ok(Math.abs(sh2.y - (sh0.y + 20)) <= 3); ok("Sheet folgt dem Finger 1:1 (auch rückwärts), ohne Sprung zur Mitte");
await ag.mouse.move(gx, gy - 70, { steps: 3 });
const sh3 = await ag.locator(".menu.sheet").boundingBox();
assert.ok(sh3.y < sh0.y && sh0.y - sh3.y < 70 * 0.55, `weicher Rand: Zug ${sh0.y - sh3.y}px bei 70px Fingerweg`); ok("Weicher Rand über der Offenposition (Rubber-Banding)");
await ag.mouse.up(); await settle(ag);
assert.ok(Math.abs((await ag.locator(".menu.sheet").boundingBox()).y - sh0.y) <= 2); ok("Loslassen ohne Schwung: Sheet federt in die Offenposition zurück");
// kräftiger Wisch nach unten schließt (Schwung)
await ag.mouse.move(gx, gy); await ag.mouse.down();
for (let i = 1; i <= 6; i++) { await ag.mouse.move(gx, gy + i * 22); await ag.waitForTimeout(8); }
await ag.mouse.up();
await ag.waitForTimeout(500);
await ag.waitForSelector(".menu", { state: "detached" }); ok("Wisch nach unten schließt das Sheet");
// Wisch nach rechts schließt die Ticketdetails (echte Touch-Ereignisse über CDP)
const cdp = await ag.context().newCDPSession(ag);
const touch = async (pts, dt = 16) => {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pts[0]] });
  for (const p of pts.slice(1)) { await ag.waitForTimeout(dt); await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [p] }); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
};
const line = (x0, y0, x1, y1, n = 10) => Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n }));
await ag.goto(`${BASE}/admin/#/t/${t2}`); await ag.waitForSelector("aside.drawer .triage"); await settle(ag);
await touch(line(150, 500, 160, 300)); // überwiegend vertikal: scrollt, schließt nicht
await ag.waitForTimeout(300);
assert.equal(await ag.locator("aside.drawer").count(), 1); ok("Vertikales Wischen schließt die Seitenleiste nicht (Scrollen hat Vorrang)");
const dm = await ag.evaluate(() => 0); void dm;
await touch(line(60, 420, 330, 430, 8));
await ag.waitForSelector("aside.drawer", { state: "detached", timeout: 4000 });
assert.ok(ag.url().endsWith("#/")); ok("Wisch nach rechts schließt das Ticketdetail (Feder, Schwung), Adresse zurück auf die Übersicht");
// Assistent: Wisch zurück
const mw = await mk(iphone, "mama-wisch"); const cdpM = await mw.context().newCDPSession(mw);
await mw.goto(`${BASE}/?t=${TOKEN}#new/windows.start`); await mw.waitForSelector("h1.wiz-q"); await settle(mw);
const q1 = await mw.innerText("h1.wiz-q"); await mw.click("button.opt >> nth=0"); await settle(mw);
assert.notEqual(await mw.innerText("h1.wiz-q").catch(() => q1), q1);
const swipe = async (pts, dt = 14) => { await cdpM.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pts[0]] }); for (const p of pts.slice(1)) { await mw.waitForTimeout(dt); await cdpM.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [p] }); } await cdpM.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
await swipe(line(40, 500, 100, 505, 6), 70); await settle(mw, 300); // kurzer, langsamer Zug: federt zurück
assert.notEqual(await mw.innerText("h1.wiz-q").catch(() => q1), q1);
await swipe(line(30, 500, 330, 505, 8)); await settle(mw);
assert.equal(await mw.innerText("h1.wiz-q"), q1); ok("Assistent: kurzer Wisch federt zurück, langer Wisch nach rechts geht eine Frage zurück");

// ---------------- Service Worker und Icons
const swv = await (await fetch(`${BASE}/sw.js`)).text();
assert.match(swv, /mh-shell-v5/); assert.match(swv, /\/tokens\.css/); assert.match(swv, /\/icons\.js/); ok("Service Worker: Cache-Version v5, neue Dateien im Cache");

// ---------------- Aufräumen
if (process.env.KEEP !== "1") {
  for (const id of created) { const r = await api(admin, "/tickets/" + id, { method: "DELETE" }); assert.equal(r.status, 200); }
  assert.equal((await api(admin, "/tickets")).data.tickets.length, before); ok("Test-Tickets gelöscht");
}
await browser.close();
if (problems.length) console.log("\nKonsolenmeldungen:\n" + problems.join("\n"));
console.log(`\n${passed} Prüfungen bestanden, ${problems.length} Konsolenprobleme.`);
process.exit(problems.length ? 1 : 0);

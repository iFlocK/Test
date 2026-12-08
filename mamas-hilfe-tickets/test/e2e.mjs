// Ende-zu-Ende-Test mit Playwright/Chromium (lokal oder live) inkl. Screenshots.
//   BASE=http://localhost:8890 USER_TOKEN=... USER_PIN=... ADMIN_PASSWORD=... IMG_DIR=... node test/e2e.mjs
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_PATH || "/opt/node-tools/node_modules/playwright");

const BASE = process.env.BASE || "http://localhost:8890";
const TOKEN = process.env.USER_TOKEN || "dev-user-token-0123456789";
const PIN = process.env.USER_PIN || "246810";
const PW = process.env.ADMIN_PASSWORD || "dev-admin-pass";
const IMG = process.env.IMG_DIR || "/tmp/claude-0/s/092791118739/scratchpad/img";
const OUT = process.env.SHOTS || new URL("./shots/", import.meta.url).pathname;
const SEED = process.env.SEED === "1";
mkdirSync(OUT, { recursive: true });

const problems = [];
let passed = 0;
const ok = (m) => { console.log("  ok  " + m); passed++; };
const watch = (page, name) => {
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource.*(401|404)/.test(m.text())) problems.push(`[${name}] console.${m.type()}: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`[${name}] pageerror: ${e.message}`));
};

const browser = await chromium.launch();
const iphone = { ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, locale: "de-DE", timezoneId: "Europe/Berlin" };
const desk = { viewport: { width: 1280, height: 800 }, locale: "de-DE", timezoneId: "Europe/Berlin" };
const shot = (page, name, full = false) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });

// Optional: Beispieltickets für aussagekräftige Screenshots
async function seed() {
  const jar = {};
  const call = async (j, method, path, body) => {
    const r = await fetch(BASE + "/api" + path, { method, headers: { "Content-Type": "application/json", ...(j.c ? { cookie: j.c } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.getSetCookie?.() || []; if (sc[0]) j.c = sc[0].split(";")[0];
    return r.json();
  };
  const ujar = {}, ajar = {};
  await call(ujar, "POST", "/session", { pin: PIN }); await call(ajar, "POST", "/session", { password: PW });
  const mk = async (category, description, status, priority) => {
    const { ticket } = await call(ujar, "POST", "/tickets", { category, description });
    if (status !== "neu" || priority !== "normal") await call(ajar, "PATCH", "/tickets/" + ticket.id, { status, priority });
    return ticket.id;
  };
  await mk("drucker", "Der Drucker druckt nur noch leere Seiten.", "in_arbeit", "normal");
  await mk("wlan", "Das WLAN ist abends ganz langsam, Netflix ruckelt.", "wartet", "hoch");
  await mk("windows", "Der PC startet nicht mehr, nur ein schwarzer Bildschirm.", "neu", "dringend");
  await mk("iphone", "Ich habe keinen Speicherplatz mehr auf dem iPhone.", "erledigt", "niedrig");
  await mk("sonstiges", "Wie lösche ich alte E-Mails?", "neu", "normal");
}
if (SEED) await seed();

// ------------------------------------------------------------- Mama (iPhone)
const mctx = await browser.newContext(iphone);
const mama = await mctx.newPage();
watch(mama, "mama");
await mama.goto(`${BASE}/?t=${TOKEN}`);
await mama.waitForSelector("text=Neues Problem melden");
ok("Mama: persönlicher Link meldet ohne Passwort an");
assert.equal(await mama.evaluate(() => localStorage.getItem("mh_token")), TOKEN); ok("Mama: Token im localStorage gespeichert");
await shot(mama, "01-mama-start-iphone");

await mama.click("text=Neues Problem melden");
await mama.waitForSelector("a.tile-link >> text=Drucker");
await shot(mama, "02a-mama-kategorie-iphone", true);
await mama.click("text=Ich schreibe es lieber selbst");
await mama.waitForSelector("legend:has-text('Wo ist das Problem?')");
await shot(mama, "02-mama-neu-leer-iphone", true);
// Pflichtfeld-Hinweis
await mama.click("text=Abschicken");
await mama.waitForSelector("text=Bitte tippe oben auf eine Kachel");
ok("Mama: freundlicher Hinweis, wenn nichts ausgewählt");
await mama.click("label.tile:has-text('iPhone')");
await mama.fill("#desc", "Mein iPhone zeigt oben kein WLAN mehr an. Seit heute Morgen geht gar nichts.");
await mama.setInputFiles("input[type=file]", [`${IMG}/screenshot.png`, `${IMG}/foto.jpg`]);
await mama.waitForSelector(".picker .thumb >> nth=1");
ok("Mama: zwei Bilder mit Vorschau");
await shot(mama, "03-mama-neu-ausgefuellt-iphone", true);
await mama.click("text=Abschicken");
await mama.waitForSelector(".bubble.me");
await mama.waitForSelector("text=Deine Meldung ist angekommen");
const sizes = await mama.evaluate(async () => Promise.all([...document.querySelectorAll(".bubble img")].map(async (i) => (await (await fetch(i.src)).blob()).size)));
assert.ok(sizes.length === 2 && sizes.every((n) => n > 1000 && n < 1_500_000), "Bilder verkleinert: " + sizes.join(","));
ok(`Mama: Ticket gesendet, Bilder clientseitig verkleinert (Original 40 KB PNG 2800x1800 und 4000x3000 JPEG -> ${sizes.map((n) => Math.round(n / 1024) + " KB").join(", ")})`);
const ticketUrl = mama.url();
const tid = /ticket=(\d+)/.exec(ticketUrl)[1];
// Bildgröße prüfen
const dims = await mama.evaluate(async () => {
  const imgs = [...document.querySelectorAll(".bubble img")];
  return Promise.all(imgs.map((i) => new Promise((r) => { const f = () => r([i.naturalWidth, i.naturalHeight]); i.complete ? f() : (i.onload = f); })));
});
assert.ok(dims.length === 2 && dims.every(([w, h]) => Math.max(w, h) <= 1600 && w > 0), "Maße: " + JSON.stringify(dims));
ok("Mama: gespeicherte Bilder höchstens 1600 px: " + JSON.stringify(dims));
await shot(mama, "04-mama-ticket-iphone", true);
// Lightbox
await mama.click(".bubble .thumb .zoom >> nth=0");
await mama.waitForSelector(".lightbox img");
await shot(mama, "05-mama-lightbox-iphone");
await mama.keyboard.press("Escape");
assert.equal(await mama.locator(".lightbox").count(), 0); ok("Mama: Klick auf Bild = Vollansicht, Esc schließt");

// ------------------------------------------------------------- Admin (Desktop)
const actx = await browser.newContext({ ...desk, permissions: [] });
const admin = await actx.newPage();
watch(admin, "admin");
await admin.goto(`${BASE}/admin/`);
await admin.waitForSelector("text=Anmelden");
await shot(admin, "10-admin-login-desktop");
await admin.fill("#pw", "falsches-passwort");
await admin.click("button:has-text('Anmelden')");
await admin.waitForSelector("text=stimmt leider nicht");
ok("Admin: falsches Passwort wird abgelehnt");
await admin.fill("#pw", PW);
await admin.click("button:has-text('Anmelden')");
await admin.waitForSelector(".counters");
ok("Admin: Anmeldung mit Passwort");
await admin.waitForSelector(`.row:has-text("#${tid}")`);
await shot(admin, "11-admin-uebersicht-desktop");
// Filter & Suche
const total = await admin.locator(".row").count();
await admin.fill("input[type=search]", "WLAN");
await admin.waitForTimeout(150);
const found = await admin.locator(".row").count();
assert.ok(found >= 1 && found <= total); ok(`Admin: Suche filtert (${total} -> ${found})`);
await admin.fill("input[type=search]", "");
await admin.selectOption("select >> nth=0", "alle").catch(() => {});
await admin.click(`.row:has-text("#${tid}")`);
await admin.waitForSelector("text=Antworten");
await shot(admin, "12-admin-ticket-desktop", true);
assert.equal(await admin.locator(".firstmsg .thumb").count(), 2); ok("Admin: sieht Ticket mit beiden Bildern");

// Antwort mit eingefügtem Bild (Zwischenablage simulieren)
await admin.fill("textarea[aria-label=Antwort]", "Hallo! Bitte schau mal, ob oben der Flugmodus (Flugzeug) an ist.");
await admin.evaluate(async () => {
  const c = document.createElement("canvas"); c.width = 1200; c.height = 800; const x = c.getContext("2d");
  x.fillStyle = "#4a90d9"; x.fillRect(0, 0, 1200, 800); x.fillStyle = "#fff"; x.font = "80px sans-serif"; x.fillText("Einstellungen > Flugmodus", 100, 400);
  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  const dt = new DataTransfer(); dt.items.add(new File([blob], "clip.png", { type: "image/png" }));
  const ev = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true });
  document.querySelector("textarea[aria-label=Antwort]").dispatchEvent(ev);
});
await admin.waitForSelector(".compose .thumb");
ok("Admin: Bild aus Zwischenablage eingefügt (Vorschau)");
await admin.selectOption("select[aria-label='Status nach dem Senden']", "wartet");
await admin.click(".compose >> text=Senden");
await admin.waitForSelector(".bubble.me:has-text('Flugmodus')");
await admin.waitForFunction(() => document.querySelector("select[aria-label=Status]").value === "wartet");
ok("Admin: Antwort mit Bild gesendet, Status 'Wartet auf Rückmeldung'");
await admin.selectOption("select[aria-label='Priorität']", "hoch");
await admin.waitForSelector(".event:has-text('Priorität')");
ok("Admin: Priorität gesetzt, Timeline-Eintrag");
await shot(admin, "13-admin-ticket-verlauf-desktop", true);

// ------------------------------------------------------------- Mama sieht Antwort
await mama.reload();
await mama.waitForSelector(".bubble.other:has-text('Flugmodus')");
await mama.waitForSelector("text=Du bist dran");
assert.equal(await mama.locator("text=Hoch").count(), 0); ok("Mama: sieht Antwort des Admins + verständlichen Status (ohne Priorität)");
await shot(mama, "06-mama-antwort-iphone", true);
await mama.fill("textarea[aria-label='Deine Nachricht']", "Ja, der Flugmodus war an! Jetzt geht es wieder. Danke!");
await mama.click(".composer >> text=Senden");
await mama.waitForSelector(".bubble.me:has-text('Flugmodus war an')");
ok("Mama: antwortet im Verlauf");
await mama.waitForSelector(".badge:has-text('Wird bearbeitet')");
ok("Mama: Status wechselt automatisch auf 'Wird bearbeitet'");
await mama.click("text=Zurück");
await mama.waitForSelector(".ticket-card");
await shot(mama, "07-mama-liste-iphone", true);

// ------------------------------------------------------------- Admin schließt
await admin.reload();
await admin.waitForSelector(".bubble.other:has-text('Flugmodus war an')");
await admin.click("aside >> text=Als erledigt markieren");
await admin.waitForSelector("dialog[open]");
await admin.fill("dialog textarea", "Prima, freut mich! Melde dich einfach, wenn wieder etwas ist.");
await shot(admin, "14-admin-erledigt-dialog-desktop");
await admin.click("dialog >> text=Erledigt ✅");
await admin.waitForFunction(() => document.querySelector("select[aria-label=Status]").value === "erledigt");
ok("Admin: Ticket mit Abschlusskommentar erledigt");
await admin.waitForSelector("aside >> text=Wieder öffnen");
await mama.goto(ticketUrl);
await mama.reload();
await mama.waitForSelector(".badge:has-text('Erledigt')");
await mama.waitForSelector(".bubble.other:has-text('Prima, freut mich')");
ok("Mama: sieht 'Erledigt ✅' und den Abschlusskommentar");
await shot(mama, "08-mama-erledigt-iphone", true);
await admin.click("aside >> text=Wieder öffnen");
await admin.waitForFunction(() => document.querySelector("select[aria-label=Status]").value === "neu");
ok("Admin: Ticket wieder geöffnet");
await admin.click("aside >> text=Als erledigt markieren");
await admin.click("dialog >> text=Erledigt ✅");
await admin.waitForFunction(() => document.querySelector("select[aria-label=Status]").value === "erledigt");

// Hilfe-Seite
await mama.goto(`${BASE}/hilfe.html`);
await shot(mama, "09-hilfe-iphone", true);

// ------------------------------------------------------------- Admin Einstellungen / Mobil
await admin.goto(`${BASE}/admin/#/settings`);
await admin.waitForSelector("text=E-Mail & Namen");
await shot(admin, "15-admin-einstellungen-desktop", true);
await admin.goto(`${BASE}/admin/#/`);
await admin.waitForSelector(".counters");
await shot(admin, "16-admin-uebersicht-dunkel-desktop");

const amctx = await browser.newContext(iphone);
const am = await amctx.newPage();
watch(am, "admin-mobil");
await am.goto(`${BASE}/admin/`);
await am.fill("#pw", PW);
await am.click("button:has-text('Anmelden')");
await am.waitForSelector(".counters");
await shot(am, "20-admin-uebersicht-iphone", true);
await am.goto(`${BASE}/admin/#/t/${tid}`);
await am.waitForSelector("text=Antworten");
await shot(am, "21-admin-ticket-iphone", true);
await am.goto(`${BASE}/admin/#/settings`);
await am.waitForSelector("text=E-Mail & Namen");
await shot(am, "22-admin-einstellungen-iphone", true);
ok("Admin mobil: Übersicht, Ticket, Einstellungen erreichbar");

// ------------------------------------------------------------- Mama per PIN (frischer Browser)
const pctx = await browser.newContext(iphone);
const pm = await pctx.newPage();
watch(pm, "mama-pin");
await pm.goto(`${BASE}/`);
await pm.waitForSelector("text=Bitte gib deine Zahl ein");
await shot(pm, "00-mama-pin-iphone");
await pm.fill("#pin", "999999");
await pm.click("text=Weiter");
await pm.waitForSelector("text=stimmt leider nicht");
await pm.fill("#pin", PIN);
await pm.click("text=Weiter");
await pm.waitForSelector("text=Neues Problem melden");
assert.ok(await pm.evaluate(() => localStorage.getItem("mh_token")));
ok("Mama: Anmeldung per PIN (falsche PIN abgelehnt) und Token gespeichert");
// Offline-/Service-Worker-Check
await pm.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true));
const man = await pm.evaluate(() => fetch(document.querySelector("#manifest").href).then((r) => r.json()));
assert.ok(man.start_url.includes("t=")); ok("Manifest enthält persönlichen Link als start_url");

// Aufräumen (Test-Ticket löschen), wenn nicht SEED
if (!SEED && process.env.KEEP !== "1") {
  const r = await admin.evaluate(async (id) => (await fetch("/api/tickets/" + id, { method: "DELETE" })).status, tid);
  assert.equal(r, 200); ok("Test-Ticket gelöscht");
}
await browser.close();
if (problems.length) { console.log("\nKonsolenmeldungen:\n" + problems.join("\n")); }
console.log(`\n${passed} Prüfungen bestanden, ${problems.length} Konsolenprobleme.`);
process.exit(problems.length ? 2 : 0);

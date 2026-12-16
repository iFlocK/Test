// E2E-Test des Eingrenzungs-Assistenten (Playwright, iPhone- und Desktop-Größe), lokal oder live.
//   BASE=... USER_TOKEN=... USER_PIN=... ADMIN_PASSWORD=... node test/e2e-assistent.mjs
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_PATH || "/opt/node-tools/node_modules/playwright");

const BASE = process.env.BASE || "http://localhost:8890";
const TOKEN = process.env.USER_TOKEN || "dev-user-token-0123456789";
const PW = process.env.ADMIN_PASSWORD || "dev-admin-pass";
const IMG = process.env.IMG_DIR || "/tmp/claude-0/s/092791118739/scratchpad/img";
const OUT = process.env.SHOTS || new URL("./shots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const problems = [];
let passed = 0;
const ok = (m) => { console.log("  ok  " + m); passed++; };
const watch = (page, name) => {
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource.*(401|404)/.test(m.text()) && !/Content Security Policy directive/.test(m.text())) problems.push(`[${name}] console.${m.type()}: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`[${name}] pageerror: ${e.message}`));
};
const iphone = { ...devices["iPhone 13"], viewport: { width: 390, height: 844 }, locale: "de-DE", timezoneId: "Europe/Berlin" };
const desk = { viewport: { width: 1280, height: 800 }, locale: "de-DE", timezoneId: "Europe/Berlin" };
const shot = (page, name, full = false) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });

const browser = await chromium.launch();
const mctx = await browser.newContext(iphone);
const mama = await mctx.newPage(); watch(mama, "mama");
const actx = await browser.newContext(desk);
const admin = await actx.newPage(); watch(admin, "admin");
let dialogs = 0; admin.on("dialog", (d) => { dialogs++; d.dismiss(); });
const created = [];

await admin.goto(`${BASE}/admin/`); await admin.fill("#pw", PW); await admin.click("button:has-text('Anmelden')"); await admin.waitForSelector(".board");
const adminApi = (path, init) => admin.evaluate(async ([p, i]) => { const r = await fetch("/api" + p, i); return { status: r.status, data: await r.json().catch(() => null) }; }, [path, init]);
const before = (await adminApi("/tickets")).data.tickets.length;
const statsBefore = (await adminApi("/settings")).data.stats.solvedTotal;

const startWizard = async (cat, sub) => {
  await mama.goto(`${BASE}/?t=${TOKEN}#`);
  await mama.waitForSelector("a.cta");
  await mama.click("a.cta");
  await mama.click(`a.tile-link:has-text("${cat}")`);
  await mama.click(`a.sub-link:has-text("${sub}")`);
};
const openFilters = async (p) => { if (!(await p.locator(".toolbar.open").count())) await p.click(".filter-toggle"); };
const opt = (label) => mama.click(`button.opt:text-is("${label}")`);

// ---------------- Pfad A: Drucker, Druckt nicht, Tipp hilft nicht, Ticket
await mama.goto(`${BASE}/?t=${TOKEN}`);
await mama.waitForSelector("a.cta");
await mama.click("a.cta");
await mama.click(`a.tile-link:has-text("Drucker")`);
await mama.waitForSelector("a.sub-link:has-text('Papierstau')");
assert.equal(await mama.locator("a.sub-link").count(), 5); ok("Drucker: 5 Unterkategorien als große Kacheln");
await shot(mama, "30-assistent-unterkategorien-iphone", true);
await mama.click(`a.sub-link:has-text("Druckt nicht")`);
await mama.waitForSelector("h1:has-text('Ist dein HP-Drucker eingeschaltet?')");
await shot(mama, "31-assistent-frage-iphone", true);
assert.ok(await mama.locator("button.opt:text-is('Weiß ich nicht')").count() === 1); ok("Frage mit großen Buttons und „Weiß ich nicht“");
await opt("Ja");
await mama.waitForSelector("h1:has-text('Touchdisplay')");
await mama.click(".wiz-top button.back");
await mama.waitForSelector("h1:has-text('Ist dein HP-Drucker eingeschaltet?')"); ok("Zurück-Button führt eine Frage zurück");
await opt("Ja");
await opt("Alles sieht normal aus");
await mama.waitForSelector("h1:has-text('vom iPhone aus drucken')");
await opt("Ja");   // druckt vom iPhone
await mama.waitForSelector("h1:has-text('vom Windows-PC aus drucken')");
await opt("Nein");
await mama.waitForSelector("h1:has-text('Computer neu starten')");
await shot(mama, "32-assistent-tipp-iphone", true);
await mama.click("button:has-text('Hat nicht geholfen')");
await mama.waitForSelector("h1:has-text('Drucker & Scanner')");
await opt("Offline");
await mama.waitForSelector("h1:has-text('Foto')");
await mama.setInputFiles("input[type=file]", [`${IMG}/screenshot.png`]);
await mama.waitForSelector(".picker .thumb");
await shot(mama, "33-assistent-foto-iphone", true);
await mama.click("button:has-text('Weiter')");
await mama.waitForSelector("h1:has-text('Fast fertig')");
const pre = await mama.inputValue("#desc");
assert.ok(pre.startsWith("Drucker: Druckt nicht.")); ok("Ticket-Formular ist vorausgefüllt: „" + pre.trim() + "“");
assert.equal(await mama.locator(".picker .thumb").count(), 1); ok("Foto aus dem Assistenten ist im Formular noch da");
await mama.fill("#desc", pre + "Der Drucker steht im Flur. Seit gestern Abend geht nichts mehr.");
await mama.click("summary:has-text('Das habe ich mir gemerkt')");
await shot(mama, "34-assistent-ticket-formular-iphone", true);
await mama.click("button:has-text('Abschicken')");
await mama.waitForSelector("text=Deine Meldung ist angekommen");
const tidA = /ticket=(\d+)/.exec(mama.url())[1]; created.push(tidA);
ok("Pfad A: Ticket #" + tidA + " entstanden");

// Admin sieht Eingrenzung
await admin.goto(`${BASE}/admin/#/t/${tidA}`);
await admin.waitForSelector(".triage");
const tri = await admin.innerText(".triage");
for (const part of ["Eingrenzung", "Drucker, Druckt nicht.", "Drucker ist an: Ja", "Druckt vom Handy: Ja", "Druckt vom PC: Nein", "Computer neu starten", "Fehlermeldung als Foto: Foto angehängt (1)", "Vermutung: Handy druckt, PC nicht"]) assert.ok(tri.includes(part), "Eingrenzung enthält: " + part + "\n" + tri);
ok("Admin: Block „Eingrenzung“ mit lesbarer Zusammenfassung");
await shot(admin, "35-admin-eingrenzung-desktop", true);
await admin.goto(`${BASE}/admin/#/`);
await admin.waitForSelector(`.kcard:has-text("#${tidA}")`);
assert.ok((await admin.innerText(`.kcard:has-text("#${tidA}")`)).includes("Druckt nicht")); ok("Admin-Liste zeigt die Unterkategorie");
await openFilters(admin);
await admin.selectOption("select[aria-label=Unterkategorie]", { label: "Drucker › Druckt nicht" });
await admin.waitForTimeout(150);
const rows = await admin.locator(".kcard").count();
assert.ok(rows >= 1 && (await admin.locator(".kcard").allInnerTexts()).every((t) => t.includes("Druckt nicht"))); ok(`Admin: Filter nach Unterkategorie (${rows} Treffer)`);
await shot(admin, "36-admin-liste-unterkategorie-desktop");
await admin.fill("input[type=search]", "Druckt vom PC");
await admin.waitForTimeout(150);
assert.ok((await admin.locator(".kcard").count()) >= 1); ok("Admin: Suche findet Text aus der Eingrenzung");
await admin.fill("input[type=search]", "");
await admin.selectOption("select[aria-label=Unterkategorie]", "");

// ---------------- Pfad B: Tipp hat geholfen -> kein Ticket
await startWizard("Drucker", "Druckt nicht");
await opt("Nein");
await mama.waitForSelector("h1:has-text('Drucker einschalten')");
await mama.click("button:has-text('Hat geholfen')");
await mama.waitForSelector("text=Prima, das freut mich");
await shot(mama, "37-assistent-geholfen-iphone", true);
await mama.waitForTimeout(500);
assert.equal((await adminApi("/tickets")).data.tickets.length, before + 1); ok("Pfad B: „Hat geholfen“ beendet freundlich, es entsteht kein Ticket");
assert.equal((await adminApi("/settings")).data.stats.solvedTotal, statsBefore + 1); ok("Pfad B: stille Statistik „selbst gelöst“ +1");
await admin.goto(`${BASE}/admin/#/settings`);
await admin.waitForSelector("text=Selbst gelöst");
assert.ok((await admin.innerText("body")).includes("Drucker › Druckt nicht")); ok("Admin: Statistik in den Einstellungen sichtbar");
await shot(admin, "38-admin-statistik-desktop", true);

// ---------------- Pfad C: Weiß ich nicht, selbst schreiben, Überspringen
await startWizard("iPhone", "Akku");
await opt("Weiß ich nicht");   // älter als 3 Jahre?
await mama.waitForSelector("h1:has-text('warm oder heiß')");
ok("„Weiß ich nicht“ führt weiter");
await mama.click("text=Ich schreibe es lieber selbst");
await mama.waitForSelector("legend:has-text('Wo ist das Problem?')");
assert.ok(await mama.locator("input[value=iphone]").isChecked()); ok("„Ich schreibe es lieber selbst“: Kategorie bleibt vorgewählt");
await mama.fill("#desc", "Mein Akku ist ständig leer.");
await mama.click("button:has-text('Abschicken')");
await mama.waitForSelector("text=Deine Meldung ist angekommen");
const tidC = /ticket=(\d+)/.exec(mama.url())[1]; created.push(tidC);
const c = (await adminApi("/tickets/" + tidC)).data.ticket; assert.equal(c.triage, undefined); ok("Ticket ohne Eingrenzung (selbst geschrieben) funktioniert, #" + tidC);

// Betrugs-Pfad mit dringender Eingrenzung (Windows-PC-Warnung)
await startWizard("Sonstiges", "Komische Nachricht");
await opt("Per E-Mail");
await mama.waitForSelector("h1:has-text('geklickt')");
await shot(mama, "39-assistent-warnhinweis-iphone", true);
await opt("Ja");
await mama.waitForSelector("h1:has-text('Foto')");
await mama.click("button:has-text('Weiter')");
await mama.waitForSelector("h1:has-text('Fast fertig')");
await mama.click("button:has-text('Abschicken')");
await mama.waitForSelector("text=Deine Meldung ist angekommen");
const tidD = /ticket=(\d+)/.exec(mama.url())[1]; created.push(tidD);
const d = (await adminApi("/tickets/" + tidD)).data.ticket; assert.equal(d.priority, "hoch"); assert.ok(d.triage.urgent); ok("Betrugsverdacht mit Eingabe: Ticket automatisch mit Priorität „Hoch“, #" + tidD);


// ---------------- Outlook: Kann keine Mails senden, Tipp hilft nicht, Foto, Ticket (Windows-PC)
await mama.goto(`${BASE}/?t=${TOKEN}`); await mama.waitForSelector("a.cta"); await mama.click("a.cta");
await shot(mama, "43-assistent-kategorien-sechs-iphone", true);
await mama.click(`a.tile-link:has-text("Outlook")`);
await mama.waitForSelector("a.sub-link:has-text('Kalender')");
assert.equal(await mama.locator("a.sub-link").count(), 11); ok("Outlook: 11 Unterkategorien");
await shot(mama, "44-assistent-outlook-unterkategorien-iphone", true);
await mama.click(`a.sub-link:has-text("Kann keine Mails senden")`);
await mama.waitForSelector("h1:has-text('An welchem Gerät')");
await shot(mama, "45-assistent-outlook-geraet-iphone", true);
assert.equal(await mama.locator("button.opt").count(), 3); ok("Geräte-Frage kennt nur Windows-PC (Outlook-App) und iPhone (Mail-App) plus „Weiß ich nicht“");
assert.equal(await mama.locator("button.opt:has-text('Outlook-App auf dem iPhone')").count(), 0);
await opt("Windows-PC (Outlook-App)");
await opt("Ja");
await opt("Sie bleibt im Ordner „Postausgang“ hängen");
await mama.waitForSelector("h1:has-text('Mail erneut senden')");
await mama.click("button:has-text('Hat nicht geholfen')");
await opt("Nein");   // große Anhänge
await mama.waitForSelector("h1:has-text('Foto')");
await mama.setInputFiles("input[type=file]", [`${IMG}/screenshot.png`]);
await mama.waitForSelector(".picker .thumb");
await mama.click("button:has-text('Weiter')");
await mama.waitForSelector("h1:has-text('Fast fertig')");
assert.ok(await mama.locator("#pw-note").isVisible()); ok("Ticketformular zeigt Hinweis „niemals Passwort hinschreiben“ bei Outlook");
await shot(mama, "46-assistent-outlook-ticket-iphone", true);
await mama.click("button:has-text('Abschicken')");
await mama.waitForSelector("text=Deine Meldung ist angekommen");
const tidO = /ticket=(\d+)/.exec(mama.url())[1]; created.push(tidO);
await admin.goto(`${BASE}/admin/#/t/${tidO}`); await admin.waitForSelector(".triage");
const triO = await admin.innerText(".triage");
for (const part of ["Outlook / E-Mail, Kann keine Mails senden", "Windows-PC (Outlook-App)", "Mail erneut senden", "Fehlermeldung als Foto"]) assert.ok(triO.includes(part), "fehlt: " + part + "\n" + triO);
ok("Outlook-Pfad: Admin sieht Eingrenzung, Ticket #" + tidO);
await shot(admin, "47-admin-outlook-eingrenzung-desktop", true);

// iPhone-Pfad (Mail-App von Apple): Tipp zeigt iPhone-Wege, keine Outlook-iPhone-App
await startWizard("Outlook", "Kann keine Mails empfangen");
await opt("iPhone (Mail-App von Apple)");
await opt("Ja");
await opt("Ja");
await mama.waitForSelector("h1:has-text('Outlook aktualisieren')");
const tipTxt = await mama.innerText("#app");
assert.ok(tipTxt.includes("Am iPhone: Ziehe die Mail-Liste") && !tipTxt.includes("Outlook-App auf dem iPhone")); ok("Outlook iPhone: Tipp nennt nur die Mail-App von Apple");

// Betrugspfad Outlook: Link geklickt -> Priorität Hoch, Betrugsverdacht
await startWizard("Outlook", "Verdächtige Mail");
await mama.waitForSelector("h1:has-text('komisch')");
await shot(mama, "48-assistent-outlook-verdacht-iphone", true);
await opt("Ich soll auf einen Link klicken");
await opt("Ja");
await mama.waitForSelector("h1:has-text('Foto')");
await mama.click("button:has-text('Weiter')");
await mama.waitForSelector("h1:has-text('Fast fertig')");
await mama.click("button:has-text('Abschicken')");
await mama.waitForSelector("text=Deine Meldung ist angekommen");
const tidV = /ticket=(\d+)/.exec(mama.url())[1]; created.push(tidV);
const v = (await adminApi("/tickets/" + tidV)).data.ticket; assert.equal(v.priority, "hoch"); assert.ok(v.triage.urgent); assert.equal(v.triage.sub, "outlook.verdacht");
await admin.goto(`${BASE}/admin/#/`); await admin.waitForSelector(`.kcard[data-id="${tidV}"]`);
assert.ok((await admin.innerText(`.kcard[data-id="${tidV}"]`)).includes("Betrugsverdacht")); ok("Outlook-Betrugspfad: Priorität Hoch, Kanban-Karte „Betrugsverdacht“, #" + tidV);
await shot(admin, "49-admin-board-betrug-desktop");

// Fernhilfe: Fremder hat Zugriff -> Priorität Dringend
await startWizard("Fernhilfe", "Jemand Fremdes");
await opt("Ich habe jemand Fremdem ID oder Passwort gesagt");
await opt("Ja, gerade eben noch");
await mama.waitForSelector("h1:has-text('Fast fertig')");
await mama.click("button:has-text('Abschicken')");
await mama.waitForSelector("text=Deine Meldung ist angekommen");
const tidF = /ticket=(\d+)/.exec(mama.url())[1]; created.push(tidF);
const fh = (await adminApi("/tickets/" + tidF)).data.ticket; assert.equal(fh.priority, "dringend"); ok("Fernhilfe-Betrugspfad: Priorität Dringend, #" + tidF);

// Fernhilfe „Bitte helfen“: kein Passwortfeld, Hinweis zum PC anlassen
await startWizard("Fernhilfe", "Bitte per Fernzugriff helfen");
await mama.waitForSelector("h1:has-text('Wobei')");
assert.ok((await mama.innerText("#app")).includes("NIEMALS")); 
await opt("Etwas am PC funktioniert nicht"); await opt("Ja");
await mama.waitForSelector("h1:has-text('Wann passt es')");
assert.ok((await mama.innerText("#app")).includes("Lass den PC bitte an")); assert.equal(await mama.locator("input[type=password]").count(), 0); ok("Fernhilfe: Sicherheitshinweis, PC-anlassen-Hinweis, kein Passwortfeld");

// Office: Datei gesperrt
await startWizard("Word", "Datei lässt sich nicht öffnen");
await opt("Word");
await mama.waitForSelector("h1:has-text('Was geht nicht')");
await opt("Meldung „Datei ist gesperrt“");
await mama.waitForSelector("h1:has-text('Datei ist gesperrt')"); ok("Office: „Datei ist gesperrt“ führt zum Tipp (ohne Löschschritte)");

// ---------------- HTML-Einschleusung in der Eingrenzung
const xss = await mama.evaluate(async () => {
  const r = await fetch("/api/tickets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category: "drucker", description: "XSS-Test", triage: { sub: "drucker.nicht", steps: [{ key: "<img src=x onerror=alert(1)>", a: "<script>alert(2)</script>" }], tips: [], guess: "<b onmouseover=alert(3)>x</b>" } }) });
  return (await r.json()).ticket.id;
});
created.push(xss);
await admin.goto(`${BASE}/admin/#/t/${xss}`);
await admin.waitForSelector(".triage");
assert.equal(await admin.locator(".triage img, .triage script, .triage b").count(), 0);
assert.ok((await admin.innerText(".triage")).includes("<img src=x onerror=alert(1)>")); assert.equal(dialogs, 0);
ok("HTML in der Eingrenzung wird als Text angezeigt (kein Element, kein Skript)");

// ---------------- Desktop-Ansicht für Mama
const dctx = await browser.newContext(desk);
const dm = await dctx.newPage(); watch(dm, "mama-desktop");
await dm.goto(`${BASE}/?t=${TOKEN}#new/windows.start`);
await dm.waitForSelector("h1.wiz-q");
await shot(dm, "40-assistent-frage-desktop");
await dm.goto(`${BASE}/?t=${TOKEN}#new/wlan`);
await dm.waitForSelector("a.sub-link");
await shot(dm, "41-assistent-unterkategorien-desktop");
await dm.goto(`${BASE}/?t=${TOKEN}#new`);
await dm.waitForSelector("a.tile-link");
await shot(dm, "42-assistent-kategorien-desktop");
ok("Desktop-Ansicht des Assistenten");

// ---------------- Aufräumen
if (process.env.KEEP !== "1") {
  for (const id of created) { const r = await adminApi("/tickets/" + id, { method: "DELETE" }); assert.equal(r.status, 200); }
  assert.equal((await adminApi("/tickets")).data.tickets.length, before); ok("Test-Tickets gelöscht");
}
await browser.close();
if (problems.length) console.log("\nKonsolenmeldungen:\n" + problems.join("\n"));
console.log(`\n${passed} Prüfungen bestanden, ${problems.length} Konsolenprobleme.`);
process.exit(problems.length ? 2 : 0);

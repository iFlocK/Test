// API-Test gegen einen laufenden Server (lokal oder live):
//   BASE=http://localhost:8890 USER_PIN=... ADMIN_PASSWORD=... node test/api.test.mjs
// Legt ein Test-Ticket an und löscht es am Ende wieder.
import assert from "node:assert/strict";

const BASE = process.env.BASE || "http://localhost:8890";
const PIN = process.env.USER_PIN || "246810";
const PW = process.env.ADMIN_PASSWORD || "dev-admin-pass";
let passed = 0;
const ok = (name) => console.log("  ok  " + name) || passed++;

async function call(jar, method, path, body, headers = {}) {
  const res = await fetch(BASE + "/api" + path, {
    method,
    headers: { ...(body && !(body instanceof Uint8Array) ? { "Content-Type": "application/json" } : {}), ...(jar.cookie ? { cookie: jar.cookie } : {}), ...headers },
    body: body instanceof Uint8Array ? body : body ? JSON.stringify(body) : undefined,
  });
  const sc = res.headers.getSetCookie?.() || [];
  for (const c of sc) {
    const kv = c.split(";")[0];
    jar.cookie = kv.endsWith("=") ? "" : kv;
  }
  const ct = res.headers.get("content-type") || "";
  const data = ct.includes("json") ? await res.json() : null;
  return { status: res.status, data, res };
}

// kleines gültiges JPEG (1x1)
const jpeg = Uint8Array.from(Buffer.from("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=", "base64"));

const anon = {}, user = {}, admin = {};
let r;

r = await call(anon, "GET", "/tickets"); assert.equal(r.status, 401); ok("ohne Anmeldung kein Zugriff auf Tickets");
r = await call(anon, "GET", "/images/aaaaaaaaaaaaaaaaaaaa"); assert.equal(r.status, 401); ok("ohne Anmeldung kein Zugriff auf Bilder");
r = await call(anon, "GET", "/settings"); assert.equal(r.status, 401); ok("ohne Anmeldung keine Einstellungen");

r = await call(user, "POST", "/session", { pin: PIN }); assert.equal(r.status, 200); assert.equal(r.data.role, "user"); assert.ok(r.data.token); ok("PIN-Anmeldung der Mutter");
const token = r.data.token;
const viaToken = {}; r = await call(viaToken, "POST", "/session", { token }); assert.equal(r.status, 200); ok("Anmeldung per Link-Token");
r = await call({}, "GET", "/tickets", null, { Authorization: "Bearer " + token }); assert.equal(r.status, 200); ok("Bearer-Token funktioniert");
r = await call(user, "GET", "/settings"); assert.equal(r.status, 403); ok("Mutter darf keine Einstellungen lesen");
r = await call(user, "PUT", "/settings", {}); assert.equal(r.status, 403); ok("Mutter darf keine Einstellungen ändern");
r = await call(user, "POST", "/push/subscribe", {}); assert.equal(r.status, 403); ok("Mutter darf kein Push abonnieren");
r = await call(user, "PATCH", "/tickets/1", { priority: "hoch" }); assert.ok([403, 404].includes(r.status)); ok("Mutter darf keine Priorität setzen");

r = await call(admin, "POST", "/session", { password: "falsch" }); assert.equal(r.status, 401); ok("falsches Admin-Passwort abgelehnt");
r = await call(admin, "POST", "/session", { password: PW }); assert.equal(r.status, 200); assert.equal(r.data.role, "admin"); ok("Admin-Anmeldung");

r = await call(user, "POST", "/images", jpeg, { "Content-Type": "image/jpeg" }); assert.equal(r.status, 201); const img1 = r.data.id; ok("Bild hochladen");
r = await call(user, "POST", "/images", Uint8Array.from(Buffer.from("<script>alert(1)</script>")), { "Content-Type": "image/jpeg" }); assert.equal(r.status, 415); ok("Nicht-Bild abgelehnt");
r = await call(user, "POST", "/images", new Uint8Array(5 * 1024 * 1024).fill(0xff), { "Content-Type": "image/jpeg" }); assert.ok([413, 415].includes(r.status)); ok("zu großes Bild abgelehnt");
r = await call(admin, "GET", "/images/" + img1); assert.equal(r.status, 200); assert.equal(r.res.headers.get("content-type"), "image/jpeg"); ok("Admin kann Bild laden");

r = await call(user, "POST", "/tickets", { category: "nope", description: "hallo" }); assert.equal(r.status, 400); ok("ungültige Kategorie abgelehnt");
r = await call(user, "POST", "/tickets", { category: "iphone", description: "x".repeat(4001) }); assert.equal(r.status, 400); ok("zu langer Text abgelehnt");
r = await call(user, "POST", "/tickets", { category: "iphone", description: "Test", images: ["0".repeat(20)] }); assert.equal(r.status, 400); ok("unbekanntes Bild abgelehnt");
r = await call(user, "POST", "/tickets", { category: "iphone", description: "Mein <b>iPhone</b> zeigt kein Netz mehr an.\nSeit heute morgen.", images: [img1] });
assert.equal(r.status, 201); const id = r.data.ticket.id; assert.equal(r.data.ticket.status, "neu"); ok("Ticket #" + id + " anlegen");

r = await call(admin, "GET", "/tickets"); assert.ok(r.data.tickets.find((t) => t.id === id && t.unread && t.priority === "normal")); ok("Admin sieht Ticket (ungelesen)");
r = await call(admin, "GET", "/tickets/" + id); assert.equal(r.data.ticket.images[0], img1); ok("Admin öffnet Ticket mit Bild");
r = await call(admin, "GET", "/tickets"); assert.ok(!r.data.tickets.find((t) => t.id === id).unread); ok("Ticket nach Öffnen gelesen");

r = await call(admin, "POST", `/tickets/${id}/comments`, { text: "Hast du den Flugmodus an?", images: [img1], status: "wartet" }); assert.equal(r.status, 201);
assert.equal(r.data.ticket.status, "wartet"); ok("Admin antwortet, Status 'wartet'");
r = await call(admin, "PATCH", `/tickets/${id}`, { priority: "hoch" }); assert.equal(r.data.ticket.priority, "hoch"); ok("Priorität gesetzt");
r = await call(admin, "PATCH", `/tickets/${id}`, { priority: "mega" }); assert.equal(r.status, 400); ok("ungültige Priorität abgelehnt");

r = await call(user, "GET", "/tickets"); const s = r.data.tickets.find((t) => t.id === id); assert.ok(s.unread); assert.equal(s.priority, undefined); ok("Mutter sieht Antwort als neu, ohne Priorität");
r = await call(user, "GET", "/tickets/" + id); assert.equal(r.data.ticket.priority, undefined); assert.ok(!r.data.ticket.timeline.some((e) => e.kind === "priority")); ok("Priorität für Mutter unsichtbar");
r = await call(user, "POST", `/tickets/${id}/comments`, { text: "Nein, aus.", images: [] }); assert.equal(r.data.ticket.status, "in_arbeit"); ok("Antwort der Mutter setzt Status automatisch auf 'in Arbeit'");

r = await call(admin, "POST", `/tickets/${id}/comments`, { text: "Super, dann ist es erledigt.", status: "erledigt" }); assert.equal(r.data.ticket.status, "erledigt"); ok("Admin schließt Ticket mit Kommentar");
r = await call(user, "POST", `/tickets/${id}/comments`, { text: "Doch wieder da." }); assert.equal(r.data.ticket.status, "neu"); assert.ok(r.data.ticket.timeline.some((e) => e.kind === "reopen")); ok("Antwort auf erledigtes Ticket öffnet es wieder");
r = await call(user, "PATCH", `/tickets/${id}`, { status: "erledigt" }); assert.equal(r.data.ticket.status, "erledigt"); ok("Mutter markiert selbst als erledigt");
r = await call(user, "PATCH", `/tickets/${id}`, { status: "in_arbeit" }); assert.equal(r.status, 403); ok("Mutter darf nur 'erledigt' setzen");
r = await call(admin, "PATCH", `/tickets/${id}`, { status: "neu" }); assert.equal(r.data.ticket.status, "neu"); ok("Admin öffnet Ticket wieder");

r = await call(admin, "PUT", "/settings", { adminEmail: "kaputt", userEmail: "" }); assert.equal(r.status, 400); ok("ungültige E-Mail abgelehnt");
if (BASE.includes("localhost")) { // nur lokal: echte Einstellungen nicht überschreiben
r = await call(admin, "PUT", "/settings", { adminEmail: "admin@example.org", userEmail: "mama@example.org", userName: "Mama", adminName: "Dein Support" }); assert.equal(r.status, 200); ok("Einstellungen speichern");
r = await call(admin, "POST", "/notify-test", { target: "admin" }); assert.equal(r.status, 200); ok("Test-Mail ohne Key: sauber 'übersprungen' = " + JSON.stringify(r.data));

}
r = await call(user, "DELETE", `/tickets/${id}`); assert.equal(r.status, 403); ok("Mutter darf nicht löschen");
r = await call(admin, "DELETE", `/tickets/${id}`); assert.equal(r.status, 200); ok("Admin löscht Test-Ticket");
r = await call(admin, "GET", `/tickets/${id}`); assert.equal(r.status, 404); ok("gelöscht = 404");

// ---- Eingrenzungs-Assistent (Triage)
{
  const tri = { sub: "drucker.nicht", steps: [{ key: "Drucker ist an", a: "Ja" }, { key: "Druckt vom Handy", a: "Ja" }, { key: "Druckt vom PC", a: "Nein" }], tips: [{ title: "Computer neu starten", result: "half_nicht" }], guess: "Handy druckt, PC nicht: Problem am PC", urgent: false };
  const created = [];
  const mk = async (category, triage, extra = {}) => call(user, "POST", "/tickets", { category, description: "Drucker: Druckt nicht.\n\nGeht seit gestern nicht.", ...(triage === undefined ? {} : { triage }), ...extra });
  r = await call(admin, "GET", "/settings"); const solvedBefore = r.data.stats.solvedTotal;

  r = await mk("drucker", tri); assert.equal(r.status, 201); const tid = r.data.ticket.id; created.push(tid);
  assert.equal(r.data.ticket.triage, undefined); ok("Triage-Ticket angelegt, Mama bekommt die Eingrenzung nicht zurück");
  r = await call(admin, "GET", "/tickets/" + tid); const g = r.data.ticket.triage;
  assert.equal(g.sub, "drucker.nicht"); assert.equal(g.subLabel, "Druckt nicht");
  assert.ok(g.summary.startsWith("Drucker, Druckt nicht. Drucker ist an: Ja. Druckt vom Handy: Ja. Druckt vom PC: Nein."), g.summary);
  assert.ok(g.summary.includes("Vermutung: Handy druckt, PC nicht: Problem am PC")); assert.equal(r.data.ticket.priority, "normal");
  ok("Admin sieht lesbare Zusammenfassung: " + g.summary.slice(0, 90) + "…");
  r = await call(admin, "GET", "/tickets"); const li = r.data.tickets.find((t) => t.id === tid);
  assert.equal(li.sub, "drucker.nicht"); assert.equal(li.subLabel, "Druckt nicht"); assert.ok(li.searchText.includes("Druckt nicht")); ok("Admin-Liste enthält Unterkategorie (Filter/Suche)");
  r = await call(user, "GET", "/tickets/" + tid); assert.equal(r.data.ticket.triage, undefined); ok("Mama-Ansicht des Tickets ohne interne Eingrenzung");

  for (const [name, bodyTri, cat] of [
    ["unbekannte Unterkategorie", { ...tri, sub: "drucker.gibtsnicht" }, "drucker"],
    ["Unterkategorie einer anderen Kategorie", { ...tri }, "iphone"],
    ["steps kein Array", { ...tri, steps: "x" }, "drucker"],
    ["zu viele Antworten (13)", { ...tri, steps: Array.from({ length: 13 }, () => ({ key: "a", a: "b" })) }, "drucker"],
    ["zu lange Antwort", { ...tri, steps: [{ key: "a", a: "x".repeat(81) }] }, "drucker"],
    ["zu lange Frage", { ...tri, steps: [{ key: "k".repeat(101), a: "b" }] }, "drucker"],
    ["Zahl statt Text", { ...tri, steps: [{ key: 5, a: "b" }] }, "drucker"],
    ["leerer Text", { ...tri, steps: [{ key: "  ", a: "b" }] }, "drucker"],
    ["zu viele Tipps", { ...tri, tips: Array.from({ length: 9 }, () => ({ title: "t" })) }, "drucker"],
    ["zu lange Vermutung", { ...tri, guess: "g".repeat(241) }, "drucker"],
    ["urgent als Text", { ...tri, urgent: "ja" }, "drucker"],
    ["triage als Text", "hallo", "drucker"],
    ["triage als Array", [], "drucker"],
  ]) { r = await mk(cat, bodyTri); assert.equal(r.status, 400, name + " -> " + r.status); }
  ok("ungültige Eingrenzungsdaten werden abgelehnt (13 Fälle: Typ, Länge, Anzahl, falsche Kategorie)");

  r = await mk("sonstiges", { sub: "sonstiges.verdacht", steps: [{ key: "Geklickt", a: "Ja" }], tips: [], guess: "Betrug", urgent: true }); assert.equal(r.status, 201); created.push(r.data.ticket.id);
  r = await call(admin, "GET", "/tickets/" + r.data.ticket.id); assert.equal(r.data.ticket.priority, "hoch"); ok("dringende Eingrenzung setzt Priorität 'Hoch'");

  // neue Kategorien: Outlook, Office, Fernhilfe
  for (const [cat, sub] of [["outlook", "outlook.senden"], ["office", "office.datei"], ["fernhilfe", "fernhilfe.bitte"]]) {
    r = await mk(cat, { sub, steps: [{ key: "Test", a: "Ja" }], tips: [], guess: "Test", urgent: false }); assert.equal(r.status, 201, cat); created.push(r.data.ticket.id);
    const g2 = (await call(admin, "GET", "/tickets/" + r.data.ticket.id)).data.ticket; assert.equal(g2.category, cat); assert.ok(g2.triage.subLabel);
  }
  r = await mk("outlook", { sub: "drucker.nicht", steps: [], tips: [], guess: "x", urgent: false }); assert.equal(r.status, 400); ok("Kategorien Outlook, Office, Fernhilfe: Tickets mit Eingrenzung, falsche Kategorie/Unterkategorie abgelehnt");
  r = await mk("outlook", { sub: "outlook.verdacht", steps: [{ key: "Geklickt", a: "Ja" }], tips: [], guess: "Betrug", urgent: true }); assert.equal(r.status, 201); created.push(r.data.ticket.id);
  assert.equal((await call(admin, "GET", "/tickets/" + r.data.ticket.id)).data.ticket.priority, "hoch"); ok("Outlook-Betrugspfad: Priorität 'Hoch'");
  r = await mk("fernhilfe", { sub: "fernhilfe.fremder", steps: [{ key: "Was", a: "Ja" }], tips: [], guess: "Betrug", urgent: true }); assert.equal(r.status, 201); created.push(r.data.ticket.id);
  assert.equal((await call(admin, "GET", "/tickets/" + r.data.ticket.id)).data.ticket.priority, "dringend"); ok("Fernhilfe-Betrugspfad: Priorität 'Dringend'");

  r = await mk("drucker", { ...tri, steps: [{ key: "Test", a: "<img src=x onerror=alert(1)>" }] }); assert.equal(r.status, 201); created.push(r.data.ticket.id);
  r = await call(admin, "GET", "/tickets/" + r.data.ticket.id); assert.equal(r.data.ticket.triage.steps[0].a, "<img src=x onerror=alert(1)>"); ok("HTML in Eingrenzung bleibt Text (Anzeige per textContent, siehe E2E-Test)");

  r = await mk("wlan", undefined); assert.equal(r.status, 201); created.push(r.data.ticket.id);
  r = await call(admin, "GET", "/tickets"); const old = r.data.tickets.find((t) => t.id === r.data.tickets.at(-1).id && !t.sub) || r.data.tickets.find((t) => created.includes(t.id) && !t.sub);
  assert.ok(old && old.sub === null); r = await call(admin, "GET", "/tickets/" + old.id); assert.equal(r.status, 200); assert.equal(r.data.ticket.triage, undefined); ok("Ticket ohne Eingrenzung funktioniert weiter");

  r = await call(anon, "POST", "/triage/solved", { sub: "drucker.nicht" }); assert.equal(r.status, 401);
  r = await call(admin, "POST", "/triage/solved", { sub: "drucker.nicht" }); assert.equal(r.status, 403);
  r = await call(user, "POST", "/triage/solved", { sub: "kaputt" }); assert.equal(r.status, 400);
  r = await call(user, "POST", "/triage/solved", { sub: "drucker.nicht", tip: "Neustart" }); assert.equal(r.status, 200);
  r = await call(admin, "GET", "/settings"); assert.equal(r.data.stats.solvedTotal, solvedBefore + 1); assert.ok(r.data.stats.bySub.find((x) => x.sub === "drucker.nicht" && x.label === "Drucker › Druckt nicht"));
  r = await call(admin, "GET", "/tickets"); assert.ok(!r.data.tickets.some((t) => !created.includes(t.id) && t.id > created[0]), "kein Ticket durch 'selbst gelöst'");
  ok("'Selbst gelöst' zählt still (nur Mama darf, kein Ticket, Statistik für Admin)");
  for (const id of created) { r = await call(admin, "DELETE", "/tickets/" + id); assert.equal(r.status, 200); }
  ok("Triage-Test-Tickets gelöscht");
}

// Rate-Limit: 5 falsche PINs, dann gesperrt (nur lokal ausführen)
if (process.env.TEST_RATELIMIT !== "0") {
  let last;
  for (let i = 0; i < 7; i++) last = await call({}, "POST", "/session", { pin: "000" + i + "11" });
  assert.equal(last.status, 429); ok("PIN-Brute-Force wird nach wenigen Versuchen gesperrt (429)");
  r = await call({}, "POST", "/session", { pin: PIN }); assert.equal(r.status, 429); ok("auch die richtige PIN ist dann kurz gesperrt");
}
console.log(`\n${passed} Prüfungen bestanden.`);

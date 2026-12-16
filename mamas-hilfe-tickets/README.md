# Meine Hilfe – kleines Ticket-System

Mama meldet IT-Probleme (iPhone, Windows-PC, WLAN, Drucker, Outlook / E-Mail, Word / Excel / Office, Fernhilfe, Sonstiges) mit Text und Fotos. Der Admin sieht alle Meldungen, antwortet, setzt Status und Priorität und schließt sie ab. Alle Texte sind deutsch. Die App ist eine PWA (aufs iPhone und den Windows-PC installierbar).

Live: https://mamas-hilfe-tickets.netlify.app (Mama) · https://mamas-hilfe-tickets.netlify.app/admin/ (Admin) · /hilfe.html (Installationsanleitung)

## Aufbau

```
public/                 statisches Frontend (Vanilla JS, ohne Build-Schritt)
  index.html, app.js    Ansicht für Mama
  admin/                Verwaltung (index.html, admin.js, manifest)
  triage.js             Assistent (generischer Renderer der Entscheidungsbäume)
  triage-data.js        die Entscheidungsbäume (reine Daten, siehe unten)
  tokens.css, base.css  Design-Tokens (Farben, Abstände, Radien, Schatten, Schriftgrößen) und Komponenten (Button, Karte, Plakette, Listenzeile)
  icons.js              eigene Linien-Icons (SVG per createElementNS)
  user.css, admin.css   Mama-Ansicht („Klar & modern“) und Kanban-Board
  common.js             API, Bild-Verkleinerung, Vorschau, Lightbox
  sw.js                 Service Worker (App-Hülle offline, Push)
  hilfe.html            Anleitung "App installieren"
netlify/functions/api.mts   gesamte API unter /api/*
netlify/lib/triage.mts      Prüfung/Zusammenfassung der Eingrenzung, Statistik "selbst gelöst"
netlify/lib/                Sicherheit (JWT/Cookies), Blobs-Zugriff, Rate-Limit, E-Mail + Push
tools/                  make-icons.mjs (Icons), dev-server.mjs (lokaler Test ohne Netlify-CLI)
test/                   api.test.mjs, triage.test.mjs (Baum-Prüfung), e2e.mjs, e2e-assistent.mjs, e2e-design.mjs (Playwright + Screenshots)
```

Daten liegen in Netlify Blobs (Stores `tickets`, `images`, `settings`, `push`, `ratelimit`). Bilder werden nur über die API mit gültiger Sitzung ausgeliefert.

## Anmeldung

- **Mama:** persönlicher Link `https://…/?t=<USER_TOKEN>` (wird beim ersten Öffnen im localStorage gespeichert) oder die Zahl `USER_PIN`. Kein Passwort.
  Auf dem iPhone hat die installierte App einen eigenen Speicher; deshalb steckt der Token auch in der `start_url` des Manifests (`/api/manifest?t=…`). Klappt das nicht, fragt die App einmal nach der PIN.
- **Admin:** `/admin/` mit `ADMIN_PASSWORD`. Sitzung als signiertes HttpOnly-Cookie (JWT, 30 Tage).
- Falsche Eingaben: 5 Fehlversuche pro IP und 40 insgesamt in 15 Minuten, danach kurze Sperre.

## Umgebungsvariablen (Netlify → Project configuration → Environment variables)

| Variable | Pflicht | Zweck |
|---|---|---|
| `ADMIN_PASSWORD` | ja | Passwort des Admins |
| `SESSION_SECRET` | ja | Signatur der Sitzungs-Cookies (mind. 24 Zeichen, zufällig) |
| `USER_TOKEN` | ja | geheimer Link-Token für Mama |
| `USER_PIN` | ja | Zahl (4–10 Ziffern) als Alternative zum Link |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | für Push | Schlüsselpaar: `node -e "console.log(require('web-push').generateVAPIDKeys())"` |
| `VAPID_SUBJECT` | nein | `mailto:…` oder https-URL (Standard: Adresse der Seite) |
| `RESEND_API_KEY` | für E-Mail | API-Key von https://resend.com |
| `MAIL_FROM` | für E-Mail | Absender, z. B. `Meine Hilfe <hilfe@deine-domain.de>` (Domain bei Resend verifizieren; ohne eigene Domain nur `onboarding@resend.dev`, das nur an die eigene Resend-Adresse zustellt) |
| `ADMIN_EMAIL`, `USER_EMAIL` | nein | Vorgabe für die E-Mail-Adressen; im Admin unter ⚙️ Einstellungen überschreibbar |

Nach Änderungen an Variablen neu deployen. Ohne `RESEND_API_KEY` bzw. VAPID-Schlüssel wird nur ins Function-Log geschrieben (kein Fehler für die Nutzerin).

## Benachrichtigungen

- E-Mail an den Admin: neues Ticket, neue Antwort von Mama, von Mama als erledigt markiert.
- Push an den Admin (Web-Push/VAPID): dieselben Ereignisse. Aktivieren unter ⚙️ Einstellungen. Auf dem iPhone nur in der zum Home-Bildschirm hinzugefügten App (iOS 16.4+).
- E-Mail an Mama: Antwort des Admins, Ticket erledigt (mit Link, der sie direkt anmeldet).

## Bedienung

Mama: „Neues Problem melden“ → Kachel wählen → beschreiben → Fotos (Kamera/Mediathek; am PC Strg+V) → Abschicken. In „Meine Meldungen“ sieht sie Status und Verlauf und kann antworten. Antwortet sie auf ein erledigtes Ticket, wird es automatisch wieder geöffnet.

Admin: Kanban-Board mit den Spalten Neu, In Arbeit, Wartet auf Rückmeldung, Erledigt (Zähler im Kopf; Erledigt zeigt zuerst 5 Karten, „Mehr anzeigen“). Karten verschieben per Drag-and-drop oder über das Menü „Verschieben nach …“ (Tastatur/Touch); beides ruft dasselbe `PATCH /api/tickets/:id` auf. Auf dem Handy sind die Spalten wischbare Tabs. Filter (Kategorie, Unterkategorie, Priorität), Suche, Sortierung. Das Ticket öffnet rechts als Seitenleiste (Desktop ab 900 px) bzw. im Vollbild (Handy); Adresse `#/t/<Nr>` bleibt gleich. „Betrugsverdacht“ wird erkannt an den Unterkategorien `sonstiges.verdacht` und `windows.meldung` mit Priorität Hoch oder Dringend. Im Ticket: Status/Priorität ändern, antworten (mit Bildern), „Als erledigt markieren“ (optional mit Abschlusskommentar), wieder öffnen, löschen.

## Eingrenzungs-Assistent

Mama wählt Gerät (Kategorie), dann eine Unterkategorie (z. B. Drucker › „Druckt nicht“), beantwortet 2 bis 5 einfache Fragen (je ein Bildschirm, immer mit „Zurück“ und „Weiß ich nicht“) und bekommt ggf. einen Tipp. „Hat geholfen“ beendet den Ablauf ohne Ticket (nur ein stiller Zähler „selbst gelöst“, sichtbar in den Admin-Einstellungen). „Hat nicht geholfen“ führt zum Ticket mit vorausgefüllter Beschreibung; Mama kann ergänzen und Bilder anhängen. „Ich schreibe es lieber selbst“ überspringt den Assistenten jederzeit.

Kategorien und Geräte (Stand Mamas Ausstattung: iPhone 14 Pro Max mit Apple-Mail-App, Windows-11-PC mit Outlook-App und Microsoft Office, TeamViewer, HP-Drucker 4120e):
- **Outlook / E-Mail** (`outlook`): 11 Unterkategorien (empfangen, senden/Postausgang, Passwort/Anmeldung, Start/Absturz, Anhang, Postfach voll, Mails weg/Spam, verdächtige Mail, Kalender/Kontakte, Signatur/Aussehen/Wie geht das, Anderes). Die Geräte-Frage kennt nur „Windows-PC (Outlook-App)“ und „iPhone (Mail-App von Apple)“; Browser (outlook.com/office.com) dient als Gegentest. `sonstiges.email` bleibt für alte Tickets und verweist auf Outlook.
- **Word / Excel / Office** (`office`): Start/Absturz, Datei öffnen/speichern/gesperrt, Dokument weg/falsche Version, Anmeldung/Lizenz (mit Betrugspfad „falscher Microsoft-Support“), Drucken, Wie geht das, Anderes. Keine Schritte zum Reparieren/Neuinstallieren/Löschen.
- **Fernhilfe (TeamViewer)** (`fernhilfe`): „Bitte per Fernzugriff helfen“ (PC anlassen, Internet prüfen, Zeitwunsch; der Zugriff ist unbeaufsichtigt eingerichtet, es werden keine ID/Passwörter abgefragt), „Jemand Fremdes will auf meinen Computer“ (Betrugspfad, Priorität Dringend), „TeamViewer funktioniert nicht“, Anderes.
- **Drucker** ist auf den HP 4120e abgestimmt (Touchdisplay, WLAN-Symbol, iPhone-Druck per Teilen-Menü/AirPrint oder HP Smart, Windows 11 › Drucker & Scanner, Instant-Ink-Hinweis). Keine Reset-/Treiber-Deinstallationsschritte.
- Betrugspfade (`urgent`): `outlook.verdacht`, `outlook.anhang` (Anhang von Fremdem geöffnet), `office.lizenz`, `fernhilfe.fremder`, `sonstiges.verdacht`, `windows.meldung`. Priorität Hoch (Fernhilfe: Dringend), Benachrichtigung „DRINGEND“, Kanban-Kennzeichnung „Betrugsverdacht“.
- Das Ticketformular zeigt bei Outlook, Office, Fernhilfe und Konto-/E-Mail-Themen den Hinweis, nie ein Passwort in die Meldung zu schreiben.

Das Ticket speichert `triage` strukturiert: `{sub, steps:[{key,a}], tips:[{title,result}], guess, urgent}`. Der Admin sieht oben im Ticket den Block „Eingrenzung“ (Lesetext, Liste, Vermutung); Unterkategorie in Liste, Filter und Suche. Alte Tickets ohne `triage` funktionieren unverändert. Die API prüft Typen und Längen und verwirft unbekannte Unterkategorien; Anzeige immer als Text (kein HTML).

**Format von `public/triage-data.js`** (ES-Modul, wird von Browser und Server importiert):

```js
export default { version: 1, categories: { drucker: { subs: [
  { id: "drucker.nicht", label: "Druckt nicht", icon: "🖨️", start: "a",
    nodes: {
      a:  { type: "q", key: "Drucker ist an", text: "Ist der Drucker eingeschaltet?",
            hint: "optional", options: [["Ja","b"],["Nein","t1"]], skip: "b" },
      t1: { type: "tip", title: "Einschalten", steps: ["Schritt 1", "Schritt 2"], next: "p" },
      p:  { type: "photo", text: "Gibt es eine Meldung? Mach ein Foto.", next: "e" },
      e:  { type: "end", guess: "Vermutung für den Admin", urgent: false } } } ] } } };
```

Knotentypen: `q` (Frage, 2 bis 4 Antworten, „Weiß ich nicht“ kommt automatisch und springt zu `skip`), `tip` (nummerierte Schritte, „Hat geholfen“ beendet, sonst weiter zu `next`), `photo` (Foto-/Screenshot-Schritt), `end` (Ziel: Ticketformular; `urgent: true` setzt Priorität „Hoch“). Unterkategorie-IDs: `<kategorie>.<name>`. Der Baum lässt sich ohne Code ändern; `node test/triage.test.mjs` prüft Verweise, Zyklen, unerreichbare Knoten und 2 bis 5 Fragen je Pfad. Nach Änderungen die Cache-Version in `public/sw.js` erhöhen.

API: `POST /api/triage/solved` (nur Mama, `{sub}`) zählt „selbst gelöst“.

## Design

Alle Farben, Abstände, Radien, Schatten und Schriftgrößen stehen als CSS-Variablen in `public/tokens.css` (Hell und Dunkel per `prefers-color-scheme`). Mama-Ansicht: Systemschrift, Text nie unter 18 px, Touch-Ziele mindestens 48 px, Übergänge mit `prefers-reduced-motion`-Rücksicht, Safe-Area-Abstände. `node test/e2e-design.mjs` prüft u. a. Schriftgröße, Touch-Ziele, Kontrast (WCAG AA), Dunkelmodus, 360 px, Drag-and-drop und das Verschieben-Menü. Icons neu erzeugen: `PLAYWRIGHT_PATH=<pfad> node tools/make-icons.mjs`.

## Lokal testen (ohne Netlify-CLI)

```
npm install
node tools/dev-server.mjs                      # http://localhost:8888, Testwerte für Passwort/PIN/Token
BASE=http://localhost:8888 node test/api.test.mjs
BASE=http://localhost:8888 node test/e2e.mjs   # Playwright, Screenshots nach test/shots/
node test/triage.test.mjs; node test/e2e-assistent.mjs; node test/e2e-design.mjs
```

Die Test-Skripte lesen `USER_TOKEN`, `USER_PIN`, `ADMIN_PASSWORD` aus der Umgebung. Der Entwicklungsserver ersetzt nur lokal die Netlify-CLI (Blobs-Server + Function in einem Prozess).

## Deployment

Netlify-Projekt `mamas-hilfe-tickets`; Veröffentlichen aus diesem Ordner (`netlify deploy --prod` bzw. Netlify-MCP `deploy-site`). `netlify.toml` setzt Node 22 und die Sicherheits-Header (CSP, HSTS, …).

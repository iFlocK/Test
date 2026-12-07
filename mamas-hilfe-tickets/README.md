# Meine Hilfe – kleines Ticket-System

Mama meldet IT-Probleme (iPhone, Windows-PC, WLAN, Drucker, Sonstiges) mit Text und Fotos. Der Admin sieht alle Meldungen, antwortet, setzt Status und Priorität und schließt sie ab. Alle Texte sind deutsch. Die App ist eine PWA (aufs iPhone und den Windows-PC installierbar).

Live: https://mamas-hilfe-tickets.netlify.app (Mama) · https://mamas-hilfe-tickets.netlify.app/admin/ (Admin) · /hilfe.html (Installationsanleitung)

## Aufbau

```
public/                 statisches Frontend (Vanilla JS, ohne Build-Schritt)
  index.html, app.js    Ansicht für Mama
  admin/                Verwaltung (index.html, admin.js, manifest)
  common.js             API, Bild-Verkleinerung, Vorschau, Lightbox
  sw.js                 Service Worker (App-Hülle offline, Push)
  hilfe.html            Anleitung "App installieren"
netlify/functions/api.mts   gesamte API unter /api/*
netlify/lib/                Sicherheit (JWT/Cookies), Blobs-Zugriff, Rate-Limit, E-Mail + Push
tools/                  make-icons.mjs (Icons), dev-server.mjs (lokaler Test ohne Netlify-CLI)
test/                   api.test.mjs (API-Tests), e2e.mjs (Playwright + Screenshots)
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

Admin: Übersicht mit Zählern (anklickbar), Filter (Status, Gerät, Priorität), Suche, Sortierung. Im Ticket: Status/Priorität ändern, antworten (mit Bildern), „Als erledigt markieren“ (optional mit Abschlusskommentar), wieder öffnen, löschen.

## Lokal testen (ohne Netlify-CLI)

```
npm install
node tools/dev-server.mjs                      # http://localhost:8888, Testwerte für Passwort/PIN/Token
BASE=http://localhost:8888 node test/api.test.mjs
BASE=http://localhost:8888 node test/e2e.mjs   # Playwright, Screenshots nach test/shots/
```

Die Test-Skripte lesen `USER_TOKEN`, `USER_PIN`, `ADMIN_PASSWORD` aus der Umgebung. Der Entwicklungsserver ersetzt nur lokal die Netlify-CLI (Blobs-Server + Function in einem Prozess).

## Deployment

Netlify-Projekt `mamas-hilfe-tickets`; Veröffentlichen aus diesem Ordner (`netlify deploy --prod` bzw. Netlify-MCP `deploy-site`). `netlify.toml` setzt Node 22 und die Sicherheits-Header (CSP, HSTS, …).

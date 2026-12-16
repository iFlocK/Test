// Entscheidungsbäume für den Eingrenzungs-Assistenten (Datei wird vom Browser UND von der Function gelesen).
// Format: siehe README, Abschnitt "Eingrenzungs-Assistent".
//   categories.<kategorie>.subs[]  Unterkategorien: { id: "<kategorie>.<name>", label, icon, start, nodes }
//   nodes.<id>  { type: "q",     key, text, hint?, options: [[Beschriftung, nächsterKnoten], ...], skip }
//               { type: "tip",   title, steps: [...], next }   (Hat geholfen = Ende ohne Ticket, Hat nicht geholfen = next)
//               { type: "photo", text, next }                  (Fehlermeldung als Foto anhängen)
//               { type: "end",   guess, urgent? }              (Ende: Ticket mit Vermutung anlegen)
// „Weiß ich nicht“ wird automatisch ergänzt und führt zu `skip`.
export default {
 "version": 1,
 "categories": {
  "drucker": {
   "subs": [
    {
     "id": "drucker.nicht",
     "label": "Druckt nicht",
     "icon": "🖨️",
     "start": "an",
     "nodes": {
      "an": {
       "type": "q",
       "key": "Drucker ist an",
       "text": "Ist dein HP-Drucker eingeschaltet?",
       "options": [
        [
         "Ja",
         "disp"
        ],
        [
         "Nein",
         "t_strom"
        ]
       ],
       "skip": "disp",
       "hint": "Das Touchdisplay vorne am HP-Drucker ist hell, wenn er an ist."
      },
      "t_strom": {
       "type": "tip",
       "title": "Drucker einschalten",
       "steps": [
        "Schau, ob der Stecker in der Steckdose steckt und hinten im Drucker.",
        "Drücke den Ein/Aus-Knopf am HP-Drucker.",
        "Warte eine Minute, bis das Display hell ist."
       ],
       "next": "disp"
      },
      "disp": {
       "type": "q",
       "key": "Display-Meldung",
       "text": "Was zeigt das Touchdisplay deines HP-Druckers?",
       "options": [
        [
         "Eine Meldung oder Fehlermeldung",
         "ph_disp"
        ],
        [
         "Das WLAN-Symbol blinkt oder fehlt",
         "t_wlan"
        ],
        [
         "Alles sieht normal aus",
         "handy"
        ],
        [
         "Das Display bleibt dunkel",
         "e_strom"
        ]
       ],
       "skip": "handy",
       "hint": "Das WLAN-Symbol ist meist ein kleines Funk-Zeichen oben im Display. Wenn du es nicht findest, wähle „Alles sieht normal aus“."
      },
      "ph_disp": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Display mit der Meldung, so dass man den Text lesen kann.",
       "next": "e_disp"
      },
      "e_disp": {
       "type": "end",
       "guess": "HP-Drucker zeigt eine Display-Meldung: Meldung lesen (Foto), zum Beispiel Patrone, Papier oder Gerätefehler, evtl. Hinweis zu Instant Ink"
      },
      "t_wlan": {
       "type": "tip",
       "title": "WLAN des Druckers prüfen",
       "steps": [
        "Prüfe am iPhone unter Einstellungen › WLAN, dass es im selben WLAN ist wie dein Drucker.",
        "Schalte den Drucker mit dem Ein/Aus-Knopf aus, warte 10 Sekunden und schalte ihn wieder ein.",
        "Warte danach zwei Minuten, bis das WLAN-Symbol ruhig leuchtet.",
        "Gab es einen Stromausfall oder wurde der Router neu gestartet? Dann warte fünf Minuten, bis alles wieder verbunden ist.",
        "Ändere nichts in den Einstellungen des Druckers und setze nichts zurück."
       ],
       "next": "handy"
      },
      "handy": {
       "type": "q",
       "key": "Druckt vom Handy",
       "text": "Kannst du vom iPhone aus drucken (Teilen-Menü › Drucken oder HP Smart-App)?",
       "options": [
        [
         "Ja",
         "pc1"
        ],
        [
         "Nein",
         "pc2"
        ]
       ],
       "skip": "pc2",
       "hint": "Wenn du es noch nie probiert hast, tippe auf „Weiß ich nicht“."
      },
      "pc1": {
       "type": "q",
       "key": "Druckt vom PC",
       "text": "Kannst du vom Windows-PC aus drucken?",
       "options": [
        [
         "Ja",
         "e_kurz"
        ],
        [
         "Nein",
         "t_pc"
        ]
       ],
       "skip": "t_pc"
      },
      "t_pc": {
       "type": "tip",
       "title": "Computer neu starten",
       "steps": [
        "Speichere deine Arbeit.",
        "Starte den Computer neu: Start-Knopf, dann Ein/Aus, dann „Neu starten“.",
        "Öffne danach Start › Einstellungen › Bluetooth & Geräte › Drucker & Scanner. Dort sollte dein HP-Drucker stehen.",
        "Versuche noch einmal zu drucken.",
        "Entferne oder installiere dabei nichts, das machen wir bei Bedarf gemeinsam."
       ],
       "next": "off"
      },
      "off": {
       "type": "q",
       "key": "Druckerstatus am PC",
       "text": "Was steht bei deinem HP-Drucker in der Liste „Drucker & Scanner“?",
       "options": [
        [
         "Offline",
         "ph_pc"
        ],
        [
         "Fehler",
         "ph_pc"
        ],
        [
         "Der Drucker steht nicht in der Liste",
         "ph_pc"
        ],
        [
         "Nichts davon",
         "ph_pc"
        ]
       ],
       "skip": "ph_pc",
       "hint": "Klicke den Drucker einmal an, dann steht oft ein Hinweis darunter."
      },
      "ph_pc": {
       "type": "photo",
       "text": "Kommt am Computer eine Fehlermeldung beim Drucken, oder steht „Offline“ oder „Fehler“ da? Dann mach bitte ein Foto oder Bildschirmfoto davon.",
       "next": "e_pc"
      },
      "e_pc": {
       "type": "end",
       "guess": "Handy druckt, PC nicht: Problem am PC (Druckerverbindung offline, falscher Drucker ausgewählt, Treiber oder hängender Druckauftrag)"
      },
      "e_kurz": {
       "type": "end",
       "guess": "Druckt vom iPhone und vom PC: vermutlich war es nur ein einzelnes Dokument oder ein kurzes Problem"
      },
      "pc2": {
       "type": "q",
       "key": "Druckt vom PC",
       "text": "Kannst du vom Windows-PC aus drucken?",
       "options": [
        [
         "Ja",
         "t_handywlan"
        ],
        [
         "Nein",
         "t_neustart"
        ]
       ],
       "skip": "t_neustart"
      },
      "t_handywlan": {
       "type": "tip",
       "title": "iPhone mit dem WLAN verbinden",
       "steps": [
        "Prüfe, ob der Flugmodus aus ist.",
        "Prüfe unter Einstellungen › WLAN, dass das iPhone im selben WLAN ist wie der Drucker.",
        "Schalte das WLAN am iPhone aus und wieder an.",
        "Versuche es mit dem Teilen-Menü (Viereck mit Pfeil) › Drucken, oder öffne die HP Smart-App."
       ],
       "next": "airp"
      },
      "airp": {
       "type": "q",
       "key": "Drucker auf dem iPhone sichtbar",
       "text": "Findet das iPhone deinen HP-Drucker beim Drucken (Teilen-Menü › Drucken › Drucker)?",
       "options": [
        [
         "Ja",
         "e_handy2"
        ],
        [
         "Nein",
         "e_handy"
        ]
       ],
       "skip": "e_handy"
      },
      "e_handy": {
       "type": "end",
       "guess": "PC druckt, Handy nicht: iPhone findet den HP-Drucker nicht (WLAN oder AirPrint/HP Smart am iPhone)"
      },
      "e_handy2": {
       "type": "end",
       "guess": "PC druckt, Handy nicht: iPhone findet den Drucker, druckt aber nicht (Dokument, App oder Druckauftrag am iPhone)"
      },
      "t_neustart": {
       "type": "tip",
       "title": "Drucker aus- und wieder anschalten",
       "steps": [
        "Schalte den HP-Drucker mit dem Ein/Aus-Knopf aus.",
        "Ziehe den Stecker und warte 10 Sekunden.",
        "Stecker wieder hinein, Drucker einschalten.",
        "Warte zwei Minuten und drucke dann noch einmal."
       ],
       "next": "papier"
      },
      "papier": {
       "type": "q",
       "key": "Papier eingelegt",
       "text": "Ist Papier im Papierfach und liegt es gerade?",
       "options": [
        [
         "Ja",
         "ph_err"
        ],
        [
         "Nein",
         "t_papier"
        ]
       ],
       "skip": "ph_err"
      },
      "t_papier": {
       "type": "tip",
       "title": "Papier einlegen",
       "steps": [
        "Lege einige Blätter glatt in das Papierfach.",
        "Schiebe die Führungen sanft an das Papier.",
        "Drucke noch einmal."
       ],
       "next": "ph_err"
      },
      "ph_err": {
       "type": "photo",
       "text": "Zeigt der Drucker eine Meldung im Display? Dann mach bitte ein Foto davon.",
       "next": "e_ganz"
      },
      "e_ganz": {
       "type": "end",
       "guess": "Weder iPhone noch PC können drucken, Neustart half nicht: Problem am Drucker (Tinte/Patrone, Papier, WLAN oder Gerätefehler)"
      },
      "e_strom": {
       "type": "end",
       "guess": "HP-Drucker bleibt dunkel: Strom, Netzteil oder Gerät defekt"
      }
     }
    },
    {
     "id": "drucker.schlecht",
     "label": "Druckt schlecht oder streifig",
     "icon": "🌫️",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Druckbild",
       "text": "Wie sieht der Ausdruck aus?",
       "options": [
        [
         "Streifen oder Linien",
         "tinte"
        ],
        [
         "Blass oder zu hell",
         "tinte"
        ],
        [
         "Leere Seite",
         "tinte"
        ],
        [
         "Verschmiert oder Flecken",
         "tinte"
        ]
       ],
       "skip": "tinte"
      },
      "tinte": {
       "type": "q",
       "key": "Tinte fast leer",
       "text": "Zeigt dein HP-Drucker eine Meldung zu Tinte oder Patrone (zum Beispiel leer, falsch oder ein Instant-Ink-Hinweis)?",
       "options": [
        [
         "Ja",
         "ph_t"
        ],
        [
         "Nein",
         "t_test"
        ]
       ],
       "skip": "t_test",
       "hint": "Die Meldung erscheint auf dem Touchdisplay, manchmal auch in der HP Smart-App auf dem iPhone."
      },
      "ph_t": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Display mit der Meldung, so dass man den Text lesen kann.",
       "next": "e_tinte"
      },
      "t_test": {
       "type": "tip",
       "title": "Drucker aus- und anschalten, Testseite",
       "steps": [
        "Schalte den Drucker aus und wieder an.",
        "Drucke eine einfache Seite (zum Beispiel aus Word).",
        "Schau, ob es immer noch schlecht aussieht."
       ],
       "next": "wann"
      },
      "wann": {
       "type": "q",
       "key": "Papier trocken und frisch",
       "text": "Ist das Papier normal (nicht feucht, nicht uralt)?",
       "options": [
        [
         "Ja",
         "ph_s"
        ],
        [
         "Nein",
         "t_papier2"
        ]
       ],
       "skip": "ph_s"
      },
      "t_papier2": {
       "type": "tip",
       "title": "Anderes Papier probieren",
       "steps": [
        "Nimm ein frisches Blatt aus einer neuen Packung.",
        "Drucke noch einmal."
       ],
       "next": "ph_s"
      },
      "ph_s": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom schlechten Ausdruck.",
       "next": "e_kopf"
      },
      "e_tinte": {
       "type": "end",
       "guess": "Tinte ist (fast) leer oder Patrone wird gemeldet: neue Patrone nötig oder Instant-Ink-Hinweis prüfen"
      },
      "e_kopf": {
       "type": "end",
       "guess": "Druckkopf verschmutzt oder Tinte eingetrocknet: Reinigung oder neue Patrone nötig (nicht von Mama im Menü)"
      }
     }
    },
    {
     "id": "drucker.stau",
     "label": "Papierstau",
     "icon": "📄",
     "start": "sicht",
     "nodes": {
      "sicht": {
       "type": "q",
       "key": "Papier sichtbar",
       "text": "Kannst du das eingeklemmte Papier im HP-Drucker sehen?",
       "options": [
        [
         "Ja",
         "t_stau"
        ],
        [
         "Nein",
         "s_seit"
        ]
       ],
       "skip": "s_seit"
      },
      "t_stau": {
       "type": "tip",
       "title": "Papier vorsichtig herausziehen",
       "steps": [
        "Schalte den Drucker aus und ziehe den Stecker.",
        "Öffne die Klappen und das Papierfach.",
        "Ziehe das Papier langsam und gleichmäßig heraus, nicht ruckeln.",
        "Achte auf kleine Papierfetzen im Drucker.",
        "Stecker wieder hinein und Drucker einschalten."
       ],
       "next": "wieder"
      },
      "wieder": {
       "type": "q",
       "key": "Meldung Papierstau noch da",
       "text": "Kommt die Meldung „Papierstau“ immer noch?",
       "options": [
        [
         "Ja",
         "ph_stau"
        ],
        [
         "Nein",
         "e_ok"
        ]
       ],
       "skip": "ph_stau"
      },
      "ph_stau": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Drucker mit geöffneter Klappe.",
       "next": "e_rest"
      },
      "e_rest": {
       "type": "end",
       "guess": "Papierstau bleibt gemeldet: Papierfetzen im Gerät oder Sensor/Rollen defekt"
      },
      "e_ok": {
       "type": "end",
       "guess": "Papierstau beseitigt, Meldung weg: bitte beobachten, ob es wieder passiert"
      },
      "s_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "s_aend"
        ],
        [
         "Seit ein paar Tagen",
         "s_aend"
        ],
        [
         "Schon länger",
         "s_aend"
        ]
       ],
       "skip": "s_aend"
      },
      "s_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "ph_innen"
        ],
        [
         "Ja, ein Stromausfall",
         "ph_innen"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "ph_innen"
        ],
        [
         "Nein, nichts",
         "ph_innen"
        ]
       ],
       "skip": "ph_innen",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "ph_innen": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Drucker mit geöffneter Klappe.",
       "next": "e_innen"
      },
      "e_innen": {
       "type": "end",
       "guess": "Papier steckt tief im Drucker und ist nicht sichtbar: evtl. Service nötig"
      }
     }
    },
    {
     "id": "drucker.scan",
     "label": "Scannt oder kopiert nicht",
     "icon": "📠",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Was geht nicht",
       "text": "Was geht nicht?",
       "options": [
        [
         "Kopieren am Drucker",
         "druckt"
        ],
        [
         "Scannen zum Computer oder iPhone",
         "druckt"
        ],
        [
         "Beides",
         "druckt"
        ]
       ],
       "skip": "druckt"
      },
      "druckt": {
       "type": "q",
       "key": "Drucken geht",
       "text": "Druckt dein HP-Drucker normal?",
       "options": [
        [
         "Ja",
         "t_glas"
        ],
        [
         "Nein",
         "e_gen"
        ]
       ],
       "skip": "t_glas"
      },
      "t_glas": {
       "type": "tip",
       "title": "Vorlage richtig auflegen",
       "steps": [
        "Öffne den Scannerdeckel und lege das Blatt mit der Schrift nach unten auf das Glas.",
        "Schließe den Deckel.",
        "Drücke am Display auf Kopieren, oder starte das Scannen noch einmal (am iPhone in der HP Smart-App, am PC über Start, falls HP Smart dort installiert ist)."
       ],
       "next": "t_neu"
      },
      "t_neu": {
       "type": "tip",
       "title": "Alles neu starten",
       "steps": [
        "Schalte den Drucker aus und wieder an.",
        "Starte den Computer neu.",
        "Versuche das Scannen oder Kopieren noch einmal."
       ],
       "next": "ph_sc"
      },
      "ph_sc": {
       "type": "photo",
       "text": "Kommt eine Fehlermeldung? Dann mach bitte ein Foto davon.",
       "next": "e_sc"
      },
      "e_sc": {
       "type": "end",
       "guess": "Drucken geht, Scannen/Kopieren nicht: Verbindung oder Scan-Programm am PC bzw. HP Smart am iPhone, oder Scanner-Glas verschmutzt"
      },
      "e_gen": {
       "type": "end",
       "guess": "Drucker ist generell gestört (druckt auch nicht): siehe „Druckt nicht“"
      }
     }
    },
    {
     "id": "drucker.anderes",
     "label": "Anderes",
     "icon": "➕",
     "start": "a_seit",
     "nodes": {
      "a_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "a_aend"
        ],
        [
         "Seit ein paar Tagen",
         "a_aend"
        ],
        [
         "Schon länger",
         "a_aend"
        ]
       ],
       "skip": "a_aend"
      },
      "a_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "a_ph"
        ],
        [
         "Ja, ein Stromausfall",
         "a_ph"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "a_ph"
        ],
        [
         "Nein, nichts",
         "a_ph"
        ]
       ],
       "skip": "a_ph",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "a_ph": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "a_e"
      },
      "a_e": {
       "type": "end",
       "guess": "Anderes Problem (Drucker): Eingrenzung unklar, bitte die Beschreibung lesen"
      }
     }
    }
   ]
  },
  "wlan": {
   "subs": [
    {
     "id": "wlan.keins",
     "label": "Gar kein Internet",
     "icon": "🚫",
     "start": "geraete",
     "nodes": {
      "geraete": {
       "type": "q",
       "key": "Betroffene Geräte",
       "text": "Haben ALLE Geräte kein Internet?",
       "options": [
        [
         "Ja, alle (Handy, PC, Fernseher)",
         "lampen"
        ],
        [
         "Nein, nur ein Gerät",
         "welches"
        ]
       ],
       "skip": "lampen"
      },
      "welches": {
       "type": "q",
       "key": "Betroffenes Gerät",
       "text": "Welches Gerät hat kein Internet?",
       "options": [
        [
         "iPhone oder Handy",
         "t_einzel"
        ],
        [
         "Windows-PC oder Laptop",
         "t_einzel"
        ],
        [
         "Fernseher oder anderes Gerät",
         "t_einzel"
        ]
       ],
       "skip": "t_einzel"
      },
      "t_einzel": {
       "type": "tip",
       "title": "WLAN am Gerät neu starten",
       "steps": [
        "Schalte am betroffenen Gerät das WLAN aus und wieder an.",
        "Prüfe, ob der Flugmodus aus ist.",
        "Starte das Gerät neu."
       ],
       "next": "ph_ein"
      },
      "ph_ein": {
       "type": "photo",
       "text": "Kommt eine Meldung am Gerät? Dann mach bitte ein Foto davon.",
       "next": "e_ein"
      },
      "e_ein": {
       "type": "end",
       "guess": "Nur ein Gerät hat kein Internet, die anderen gehen: Problem am Gerät oder dessen WLAN-Einstellung"
      },
      "lampen": {
       "type": "q",
       "key": "Lämpchen am Router",
       "text": "Wie leuchten die Lämpchen am Router?",
       "options": [
        [
         "Grün, blau oder weiß, ruhig",
         "mobil"
        ],
        [
         "Rot, orange oder wildes Blinken",
         "t_rot"
        ],
        [
         "Alles dunkel",
         "t_rstrom"
        ]
       ],
       "skip": "mobil",
       "hint": "Der Router ist die Box, an der das Internetkabel steckt."
      },
      "mobil": {
       "type": "q",
       "key": "Mobilfunk geht",
       "text": "Schalte am Handy das WLAN aus. Geht das Internet dann (über Mobilfunk)?",
       "options": [
        [
         "Ja",
         "t_router"
        ],
        [
         "Nein",
         "ph_mob"
        ]
       ],
       "skip": "t_router"
      },
      "t_router": {
       "type": "tip",
       "title": "Router neu starten",
       "steps": [
        "Ziehe den Stromstecker vom Router.",
        "Warte 30 Sekunden.",
        "Stecker wieder hinein.",
        "Warte etwa 5 Minuten, bis die Lämpchen ruhig leuchten.",
        "Teste dann das Internet."
       ],
       "next": "r_seit"
      },
      "ph_mob": {
       "type": "photo",
       "text": "Siehst du eine Meldung oben am Handy oder in den Einstellungen? Dann mach bitte ein Foto.",
       "next": "e_mob"
      },
      "e_mob": {
       "type": "end",
       "guess": "Auch Mobilfunk geht nicht: Störung beim Anbieter oder Problem am Handy (SIM)"
      },
      "t_rot": {
       "type": "tip",
       "title": "Router neu starten",
       "steps": [
        "Ziehe den Stromstecker vom Router.",
        "Warte 30 Sekunden.",
        "Stecker wieder hinein.",
        "Warte etwa 5 Minuten."
       ],
       "next": "ph_lamp"
      },
      "ph_lamp": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Router, so dass man die Lämpchen sieht.",
       "next": "e_rot"
      },
      "e_rot": {
       "type": "end",
       "guess": "Router zeigt Fehler (rot/orange): Störung beim Internetanbieter oder Kabelproblem"
      },
      "t_rstrom": {
       "type": "tip",
       "title": "Strom des Routers prüfen",
       "steps": [
        "Steckt das Netzteil fest in der Steckdose und im Router?",
        "Falls eine Steckdosenleiste benutzt wird: Schalter an?",
        "Probiere eine andere Steckdose."
       ],
       "next": "ph_rs"
      },
      "ph_rs": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Router und seinem Kabel.",
       "next": "e_rs"
      },
      "e_rs": {
       "type": "end",
       "guess": "Router bleibt dunkel: Strom, Netzteil oder Router defekt"
      },
      "r_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "r_aend"
        ],
        [
         "Seit ein paar Tagen",
         "r_aend"
        ],
        [
         "Schon länger",
         "r_aend"
        ]
       ],
       "skip": "r_aend"
      },
      "r_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "ph_r"
        ],
        [
         "Ja, ein Stromausfall",
         "ph_r"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "ph_r"
        ],
        [
         "Nein, nichts",
         "ph_r"
        ]
       ],
       "skip": "ph_r",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "ph_r": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "e_r"
      },
      "e_r": {
       "type": "end",
       "guess": "Alle Geräte ohne Internet, Router-Neustart half nicht: Störung beim Internetanbieter oder Router/Anschluss"
      }
     }
    },
    {
     "id": "wlan.langsam",
     "label": "Internet ist langsam",
     "icon": "🐢",
     "start": "wo",
     "nodes": {
      "wo": {
       "type": "q",
       "key": "Wo langsam",
       "text": "Wo ist es langsam?",
       "options": [
        [
         "Überall in der Wohnung",
         "alle"
        ],
        [
         "Nur in einem Zimmer, weit weg vom Router",
         "stand"
        ]
       ],
       "skip": "alle"
      },
      "stand": {
       "type": "q",
       "key": "Router-Standort",
       "text": "Steht der Router in einer Ecke, im Schrank oder hinter Möbeln?",
       "options": [
        [
         "Ja",
         "e_reich"
        ],
        [
         "Nein",
         "e_reich"
        ]
       ],
       "skip": "e_reich"
      },
      "e_reich": {
       "type": "end",
       "guess": "Langsam nur in entfernten Zimmern: WLAN-Reichweite, evtl. WLAN-Verstärker nötig"
      },
      "alle": {
       "type": "q",
       "key": "Alle Geräte langsam",
       "text": "Ist es bei allen Geräten langsam (Handy, PC, Fernseher)?",
       "options": [
        [
         "Ja, bei allen",
         "gross"
        ],
        [
         "Nein, nur bei einem",
         "e_ein"
        ]
       ],
       "skip": "gross"
      },
      "e_ein": {
       "type": "end",
       "guess": "Nur ein Gerät ist langsam: Problem am Gerät (Speicher, Update, Programme im Hintergrund)"
      },
      "gross": {
       "type": "q",
       "key": "Großer Download läuft",
       "text": "Läuft gerade etwas Großes, zum Beispiel ein Film, ein Download oder ein Update?",
       "options": [
        [
         "Ja",
         "e_last"
        ],
        [
         "Nein",
         "t_router"
        ]
       ],
       "skip": "t_router"
      },
      "e_last": {
       "type": "end",
       "guess": "Langsam, weil gerade viel Daten laufen (Film, Download, Update): beobachten, ob es danach wieder normal ist"
      },
      "t_router": {
       "type": "tip",
       "title": "Router neu starten",
       "steps": [
        "Ziehe den Stromstecker vom Router.",
        "Warte 30 Sekunden.",
        "Stecker wieder hinein.",
        "Warte etwa 5 Minuten und teste noch einmal."
       ],
       "next": "l_seit"
      },
      "l_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "l_aend"
        ],
        [
         "Seit ein paar Tagen",
         "l_aend"
        ],
        [
         "Schon länger",
         "l_aend"
        ]
       ],
       "skip": "l_aend"
      },
      "l_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "e_l"
        ],
        [
         "Ja, ein Stromausfall",
         "e_l"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "e_l"
        ],
        [
         "Nein, nichts",
         "e_l"
        ]
       ],
       "skip": "e_l",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "e_l": {
       "type": "end",
       "guess": "Internet überall langsam, Neustart half nicht: Anschluss/Anbieter-Störung oder Router zu alt"
      }
     }
    },
    {
     "id": "wlan.einzel",
     "label": "Nur ein Gerät betroffen",
     "icon": "☝️",
     "start": "welches",
     "nodes": {
      "welches": {
       "type": "q",
       "key": "Betroffenes Gerät",
       "text": "Welches Gerät hat das Problem?",
       "options": [
        [
         "iPhone oder Handy",
         "andere"
        ],
        [
         "Windows-PC oder Laptop",
         "andere"
        ],
        [
         "Fernseher oder anderes Gerät",
         "andere"
        ]
       ],
       "skip": "andere"
      },
      "andere": {
       "type": "q",
       "key": "Andere Geräte gehen",
       "text": "Geht das Internet bei den anderen Geräten?",
       "options": [
        [
         "Ja",
         "t_geraet"
        ],
        [
         "Nein",
         "e_alle"
        ]
       ],
       "skip": "t_geraet"
      },
      "e_alle": {
       "type": "end",
       "guess": "Doch mehrere Geräte betroffen: siehe „Gar kein Internet“, vermutlich Router oder Anbieter"
      },
      "t_geraet": {
       "type": "tip",
       "title": "WLAN am Gerät erneuern",
       "steps": [
        "Schalte das WLAN am Gerät aus und nach 10 Sekunden wieder an.",
        "Prüfe, dass der Flugmodus aus ist.",
        "Starte das Gerät neu."
       ],
       "next": "t_pw"
      },
      "t_pw": {
       "type": "q",
       "key": "Richtiges WLAN gewählt",
       "text": "Ist das Gerät mit dem richtigen WLAN verbunden (dein Heimnetz)?",
       "options": [
        [
         "Ja",
         "ph_e"
        ],
        [
         "Nein",
         "t_netz"
        ]
       ],
       "skip": "ph_e"
      },
      "t_netz": {
       "type": "tip",
       "title": "Richtiges WLAN wählen",
       "steps": [
        "Öffne die WLAN-Einstellungen am Gerät.",
        "Tippe auf den Namen deines WLANs (steht auf dem Router).",
        "Gib bei Bedarf das Passwort ein (steht ebenfalls auf dem Router)."
       ],
       "next": "ph_e"
      },
      "ph_e": {
       "type": "photo",
       "text": "Kommt eine Meldung am Gerät? Dann mach bitte ein Foto davon.",
       "next": "e_g"
      },
      "e_g": {
       "type": "end",
       "guess": "Nur dieses Gerät hat Probleme, andere gehen: Problem am Gerät oder an dessen WLAN-Einstellungen"
      }
     }
    },
    {
     "id": "wlan.passwort",
     "label": "Passwort oder Anmeldung",
     "icon": "🔑",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Passwort-Problem",
       "text": "Was passiert genau?",
       "options": [
        [
         "Das Gerät fragt nach dem WLAN-Passwort",
         "t_auf"
        ],
        [
         "Es heißt, das Passwort sei falsch",
         "t_auf"
        ],
        [
         "Ich habe das Passwort vergessen",
         "t_auf"
        ]
       ],
       "skip": "t_auf"
      },
      "t_auf": {
       "type": "tip",
       "title": "Passwort vom Router ablesen",
       "steps": [
        "Drehe den Router um oder schau auf seine Rückseite.",
        "Dort klebt ein Aufkleber mit dem WLAN-Namen und dem Passwort (oft „WLAN-Schlüssel“ oder „Passwort“).",
        "Gib das Passwort genau so ein, mit Groß- und Kleinschreibung."
       ],
       "next": "geaendert"
      },
      "geaendert": {
       "type": "q",
       "key": "Passwort selbst geändert",
       "text": "Hast du das Passwort früher einmal selbst geändert?",
       "options": [
        [
         "Ja",
         "ph_pw"
        ],
        [
         "Nein",
         "ph_pw"
        ]
       ],
       "skip": "ph_pw"
      },
      "ph_pw": {
       "type": "photo",
       "text": "Kommt eine Meldung? Dann mach bitte ein Foto davon.",
       "next": "e_pw"
      },
      "e_pw": {
       "type": "end",
       "guess": "WLAN-Passwort wird nicht akzeptiert, Aufkleber-Passwort half nicht: Passwort wurde geändert oder Tippfehler"
      }
     }
    },
    {
     "id": "wlan.abbrueche",
     "label": "Verbindung bricht immer ab",
     "icon": "📉",
     "start": "wann",
     "nodes": {
      "wann": {
       "type": "q",
       "key": "Wann bricht es ab",
       "text": "Wann bricht die Verbindung ab?",
       "options": [
        [
         "Immer wieder, den ganzen Tag",
         "alle"
        ],
        [
         "Eher abends",
         "alle"
        ],
        [
         "Nur in bestimmten Zimmern",
         "stand"
        ]
       ],
       "skip": "alle"
      },
      "stand": {
       "type": "q",
       "key": "Router-Standort",
       "text": "Steht der Router in einer Ecke, im Schrank oder hinter Möbeln?",
       "options": [
        [
         "Ja",
         "e_reich"
        ],
        [
         "Nein",
         "e_reich"
        ]
       ],
       "skip": "e_reich"
      },
      "e_reich": {
       "type": "end",
       "guess": "Abbrüche nur in bestimmten Zimmern: WLAN-Reichweite, evtl. Verstärker nötig"
      },
      "alle": {
       "type": "q",
       "key": "Bei allen Geräten",
       "text": "Passiert es bei allen Geräten?",
       "options": [
        [
         "Ja, bei allen",
         "t_router"
        ],
        [
         "Nein, nur bei einem",
         "e_ein"
        ]
       ],
       "skip": "t_router"
      },
      "e_ein": {
       "type": "end",
       "guess": "Abbrüche nur bei einem Gerät: Problem am Gerät (Update, Energiesparen, Alter)"
      },
      "t_router": {
       "type": "tip",
       "title": "Router neu starten",
       "steps": [
        "Ziehe den Stromstecker vom Router.",
        "Warte 30 Sekunden.",
        "Stecker wieder hinein.",
        "Warte etwa 5 Minuten."
       ],
       "next": "ab_seit"
      },
      "ab_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "ab_aend"
        ],
        [
         "Seit ein paar Tagen",
         "ab_aend"
        ],
        [
         "Schon länger",
         "ab_aend"
        ]
       ],
       "skip": "ab_aend"
      },
      "ab_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "e_ab"
        ],
        [
         "Ja, ein Stromausfall",
         "e_ab"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "e_ab"
        ],
        [
         "Nein, nichts",
         "e_ab"
        ]
       ],
       "skip": "e_ab",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "e_ab": {
       "type": "end",
       "guess": "Verbindung bricht bei allen Geräten ab, Neustart half nicht: Router oder Anbieter-Störung"
      }
     }
    },
    {
     "id": "wlan.anderes",
     "label": "Anderes",
     "icon": "➕",
     "start": "a_seit",
     "nodes": {
      "a_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "a_aend"
        ],
        [
         "Seit ein paar Tagen",
         "a_aend"
        ],
        [
         "Schon länger",
         "a_aend"
        ]
       ],
       "skip": "a_aend"
      },
      "a_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "a_ph"
        ],
        [
         "Ja, ein Stromausfall",
         "a_ph"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "a_ph"
        ],
        [
         "Nein, nichts",
         "a_ph"
        ]
       ],
       "skip": "a_ph",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "a_ph": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "a_e"
      },
      "a_e": {
       "type": "end",
       "guess": "Anderes Problem (WLAN/Internet): Eingrenzung unklar, bitte die Beschreibung lesen"
      }
     }
    }
   ]
  },
  "iphone": {
   "subs": [
    {
     "id": "iphone.akku",
     "label": "Akku ist schnell leer",
     "icon": "🔋",
     "start": "alt",
     "nodes": {
      "alt": {
       "type": "q",
       "key": "iPhone älter als 3 Jahre",
       "text": "Ist das iPhone älter als 3 Jahre?",
       "options": [
        [
         "Ja",
         "heiss_a"
        ],
        [
         "Nein",
         "heiss_b"
        ]
       ],
       "skip": "heiss_b"
      },
      "heiss_a": {
       "type": "q",
       "key": "iPhone wird warm",
       "text": "Wird das iPhone warm oder heiß?",
       "options": [
        [
         "Ja",
         "e_heiss"
        ],
        [
         "Nein",
         "t_spar_a"
        ]
       ],
       "skip": "t_spar_a"
      },
      "heiss_b": {
       "type": "q",
       "key": "iPhone wird warm",
       "text": "Wird das iPhone warm oder heiß?",
       "options": [
        [
         "Ja",
         "e_heiss"
        ],
        [
         "Nein",
         "t_spar_b"
        ]
       ],
       "skip": "t_spar_b"
      },
      "t_spar_a": {
       "type": "tip",
       "title": "Stromsparmodus einschalten",
       "steps": [
        "Öffne Einstellungen, dann Batterie.",
        "Schalte den Stromsparmodus ein.",
        "Stelle die Helligkeit etwas dunkler (Wischen von rechts oben, Sonnen-Regler)."
       ],
       "next": "e_alt"
      },
      "t_spar_b": {
       "type": "tip",
       "title": "Stromsparmodus einschalten",
       "steps": [
        "Öffne Einstellungen, dann Batterie.",
        "Schalte den Stromsparmodus ein.",
        "Stelle die Helligkeit etwas dunkler (Wischen von rechts oben, Sonnen-Regler)."
       ],
       "next": "e_app"
      },
      "e_heiss": {
       "type": "end",
       "guess": "Akku schnell leer und iPhone wird heiß: App im Hintergrund, defekter Akku oder Hülle staut Wärme"
      },
      "e_alt": {
       "type": "end",
       "guess": "Akku schnell leer bei älterem iPhone: Akku verschlissen, Akkuzustand prüfen (Einstellungen, Batterie)"
      },
      "e_app": {
       "type": "end",
       "guess": "Akku schnell leer bei jüngerem iPhone: Stromfresser-App oder Einstellung (Standort, Hintergrundaktualisierung)"
      }
     }
    },
    {
     "id": "iphone.speicher",
     "label": "Speicher ist voll",
     "icon": "💾",
     "start": "meldung",
     "nodes": {
      "meldung": {
       "type": "q",
       "key": "Meldung Speicher voll",
       "text": "Was zeigt das iPhone an?",
       "options": [
        [
         "Die Meldung „Speicher voll“",
         "fotos"
        ],
        [
         "Fotos lassen sich nicht mehr speichern",
         "fotos"
        ],
        [
         "Apps lassen sich nicht laden",
         "fotos"
        ]
       ],
       "skip": "fotos"
      },
      "fotos": {
       "type": "q",
       "key": "Sehr viele Fotos",
       "text": "Hast du sehr viele Fotos oder Videos auf dem iPhone (mehrere Tausend)?",
       "options": [
        [
         "Ja",
         "e_fotos"
        ],
        [
         "Nein",
         "icloud"
        ]
       ],
       "skip": "icloud"
      },
      "icloud": {
       "type": "q",
       "key": "Sicherung eingerichtet",
       "text": "Werden deine Fotos schon in der Cloud oder auf dem Computer gesichert?",
       "options": [
        [
         "Ja",
         "t_speicher"
        ],
        [
         "Nein",
         "t_speicher"
        ]
       ],
       "skip": "t_speicher"
      },
      "t_speicher": {
       "type": "tip",
       "title": "Nachsehen, was Platz braucht",
       "steps": [
        "Öffne Einstellungen, dann Allgemein, dann iPhone-Speicher.",
        "Warte kurz, bis die Liste erscheint.",
        "Schau, was ganz oben steht, und merke dir die Namen der drei größten Einträge."
       ],
       "next": "ph_sp"
      },
      "ph_sp": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von der Liste unter „iPhone-Speicher“.",
       "next": "e_apps"
      },
      "e_fotos": {
       "type": "end",
       "guess": "Speicher voll durch viele Fotos/Videos: Sicherung (iCloud oder PC) und Aufräumen nötig"
      },
      "e_apps": {
       "type": "end",
       "guess": "Speicher voll durch Apps oder Nachrichten-Anhänge (zum Beispiel WhatsApp): Liste „iPhone-Speicher“ ansehen"
      }
     }
    },
    {
     "id": "iphone.app",
     "label": "App stürzt ab oder geht nicht",
     "icon": "📲",
     "start": "wie",
     "nodes": {
      "wie": {
       "type": "q",
       "key": "Wie viele Apps",
       "text": "Betrifft es eine App oder mehrere?",
       "options": [
        [
         "Nur eine App",
         "t_app"
        ],
        [
         "Mehrere Apps",
         "t_neu"
        ]
       ],
       "skip": "t_app"
      },
      "t_app": {
       "type": "tip",
       "title": "App ganz schließen und neu öffnen",
       "steps": [
        "Wische vom unteren Rand nach oben und halte kurz.",
        "Wische die App nach oben weg.",
        "Öffne die App danach neu."
       ],
       "next": "update"
      },
      "update": {
       "type": "q",
       "key": "App-Update offen",
       "text": "Gibt es ein Update für die App?",
       "options": [
        [
         "Ja",
         "t_upd"
        ],
        [
         "Nein",
         "ph_ap"
        ]
       ],
       "skip": "ph_ap",
       "hint": "Im App Store: oben rechts auf dein Bild tippen, dann siehst du offene Updates."
      },
      "t_upd": {
       "type": "tip",
       "title": "App aktualisieren",
       "steps": [
        "Öffne den App Store.",
        "Tippe oben rechts auf dein Bild.",
        "Ziehe die Seite nach unten und tippe bei der App auf „Aktualisieren“."
       ],
       "next": "ph_ap"
      },
      "ph_ap": {
       "type": "photo",
       "text": "Kommt eine Fehlermeldung? Dann mach bitte ein Foto davon.",
       "next": "e_app"
      },
      "e_app": {
       "type": "end",
       "guess": "Eine App stürzt ab: App-Fehler, Update fehlt oder Neuinstallation nötig"
      },
      "t_neu": {
       "type": "tip",
       "title": "iPhone neu starten",
       "steps": [
        "Halte die Seitentaste und eine Lautstärketaste gedrückt, bis ein Schieberegler erscheint.",
        "Schiebe zum Ausschalten, warte 30 Sekunden.",
        "Halte die Seitentaste, bis der Apfel erscheint."
       ],
       "next": "m_seit"
      },
      "m_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "m_aend"
        ],
        [
         "Seit ein paar Tagen",
         "m_aend"
        ],
        [
         "Schon länger",
         "m_aend"
        ]
       ],
       "skip": "m_aend"
      },
      "m_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "ph_m"
        ],
        [
         "Ja, ein Stromausfall",
         "ph_m"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "ph_m"
        ],
        [
         "Nein, nichts",
         "ph_m"
        ]
       ],
       "skip": "ph_m",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "ph_m": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "e_m"
      },
      "e_m": {
       "type": "end",
       "guess": "Mehrere Apps stürzen ab, Neustart half nicht: System/Update oder Speicher voll"
      }
     }
    },
    {
     "id": "iphone.ton",
     "label": "Ton oder Anrufe",
     "icon": "🔔",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Ton-Problem",
       "text": "Was genau geht nicht?",
       "options": [
        [
         "Ich höre den Anderen nicht",
         "laut"
        ],
        [
         "Der Andere hört mich nicht",
         "mikro"
        ],
        [
         "Es klingelt nicht",
         "stumm"
        ],
        [
         "Gar kein Ton (Musik, Videos)",
         "laut"
        ]
       ],
       "skip": "laut"
      },
      "laut": {
       "type": "q",
       "key": "Stumm-Schalter",
       "text": "Ist der kleine Schalter links am Rand sichtbar orange?",
       "options": [
        [
         "Ja",
         "t_schalter"
        ],
        [
         "Nein",
         "bt"
        ]
       ],
       "skip": "bt",
       "hint": "Oben links an der Seite des iPhones gibt es einen kleinen Schalter."
      },
      "t_schalter": {
       "type": "tip",
       "title": "Schalter umlegen",
       "steps": [
        "Schiebe den kleinen Schalter links, so dass kein Orange mehr zu sehen ist.",
        "Drücke die Lauter-Taste und probiere es noch einmal."
       ],
       "next": "bt"
      },
      "bt": {
       "type": "q",
       "key": "Bluetooth-Gerät verbunden",
       "text": "Ist ein Kopfhörer oder Lautsprecher über Bluetooth verbunden?",
       "options": [
        [
         "Ja",
         "t_bt"
        ],
        [
         "Nein",
         "t_laut"
        ]
       ],
       "skip": "t_laut"
      },
      "t_bt": {
       "type": "tip",
       "title": "Bluetooth ausschalten",
       "steps": [
        "Wische von rechts oben nach unten (Kontrollzentrum).",
        "Tippe auf das Bluetooth-Zeichen, so dass es grau wird.",
        "Probiere es noch einmal."
       ],
       "next": "e_ton"
      },
      "t_laut": {
       "type": "tip",
       "title": "Lautstärke prüfen",
       "steps": [
        "Drücke die Lauter-Taste mehrmals.",
        "Prüfe bei einem Anruf, ob der Lautsprecher-Knopf hilft.",
        "Starte das iPhone neu."
       ],
       "next": "e_ton"
      },
      "e_ton": {
       "type": "end",
       "guess": "Ton fehlt am iPhone: Stumm-Schalter, Bluetooth-Verbindung oder Lautsprecher verschmutzt/defekt"
      },
      "mikro": {
       "type": "q",
       "key": "Mikrofon verdeckt",
       "text": "Ist eine Hülle oder Folie vor den kleinen Öffnungen unten am iPhone?",
       "options": [
        [
         "Ja",
         "t_hülle"
        ],
        [
         "Nein",
         "t_mik"
        ]
       ],
       "skip": "t_mik"
      },
      "t_hülle": {
       "type": "tip",
       "title": "Hülle abnehmen",
       "steps": [
        "Nimm die Hülle ab.",
        "Probiere einen Anruf noch einmal."
       ],
       "next": "e_mik"
      },
      "t_mik": {
       "type": "tip",
       "title": "Mikrofon testen",
       "steps": [
        "Öffne die Sprachmemos oder schicke eine Sprachnachricht.",
        "Sprich laut und höre dir die Aufnahme an."
       ],
       "next": "e_mik"
      },
      "e_mik": {
       "type": "end",
       "guess": "Andere hören mich nicht: Mikrofon verdeckt oder defekt, oder Anruf-App-Berechtigung"
      },
      "stumm": {
       "type": "q",
       "key": "Nicht stören",
       "text": "Ist oben auf dem Bildschirm ein Mond-Zeichen zu sehen?",
       "options": [
        [
         "Ja",
         "t_ns"
        ],
        [
         "Nein",
         "t_k"
        ]
       ],
       "skip": "t_k"
      },
      "t_ns": {
       "type": "tip",
       "title": "Nicht stören ausschalten",
       "steps": [
        "Wische von rechts oben nach unten.",
        "Tippe auf den Mond („Nicht stören“ oder „Fokus“), so dass er aus ist."
       ],
       "next": "e_k"
      },
      "t_k": {
       "type": "tip",
       "title": "Klingelton prüfen",
       "steps": [
        "Öffne Einstellungen, dann Töne & Haptik.",
        "Stelle den Regler bei „Klingelton und Hinweiston“ lauter.",
        "Tippe auf Klingelton und wähle einen Ton aus."
       ],
       "next": "e_k"
      },
      "e_k": {
       "type": "end",
       "guess": "iPhone klingelt nicht: Nicht stören/Fokus, Stumm-Schalter oder Klingeltonlautstärke"
      }
     }
    },
    {
     "id": "iphone.display",
     "label": "Bildschirm oder Touch",
     "icon": "📱",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Bildschirm-Problem",
       "text": "Was ist mit dem Bildschirm?",
       "options": [
        [
         "Bleibt schwarz",
         "laden"
        ],
        [
         "Reagiert nicht auf Tippen",
         "nass"
        ],
        [
         "Riss, Flecken oder Streifen",
         "tippen"
        ],
        [
         "Zu dunkel oder zu hell",
         "umgebung"
        ]
       ],
       "skip": "nass"
      },
      "laden": {
       "type": "q",
       "key": "Zeigt Ladezeichen",
       "text": "Kommt beim Anstecken des Ladekabels ein Zeichen oder ein Ton?",
       "options": [
        [
         "Ja",
         "t_warten"
        ],
        [
         "Nein",
         "t_hart"
        ]
       ],
       "skip": "t_hart"
      },
      "t_warten": {
       "type": "tip",
       "title": "Eine Weile laden",
       "steps": [
        "Lasse das iPhone 15 Minuten am Kabel.",
        "Drücke dann die Seitentaste."
       ],
       "next": "e_schwarz"
      },
      "t_hart": {
       "type": "tip",
       "title": "Neustart erzwingen",
       "steps": [
        "Drücke kurz die Lauter-Taste, dann die Leiser-Taste.",
        "Halte danach die Seitentaste lange gedrückt, bis der Apfel erscheint (etwa 10 Sekunden)."
       ],
       "next": "e_schwarz"
      },
      "e_schwarz": {
       "type": "end",
       "guess": "iPhone-Bildschirm bleibt schwarz: Akku leer, Absturz oder Hardwaredefekt"
      },
      "nass": {
       "type": "q",
       "key": "Bildschirm sauber und trocken",
       "text": "Sind Bildschirm und Finger sauber und trocken, ohne Folie mit Blasen?",
       "options": [
        [
         "Ja",
         "t_neu"
        ],
        [
         "Nein",
         "t_putz"
        ]
       ],
       "skip": "t_neu"
      },
      "t_putz": {
       "type": "tip",
       "title": "Bildschirm säubern",
       "steps": [
        "Wische den Bildschirm mit einem weichen, leicht feuchten Tuch ab.",
        "Trockne Finger und Bildschirm.",
        "Entferne Folien mit Blasen oder Rissen."
       ],
       "next": "e_touch"
      },
      "t_neu": {
       "type": "tip",
       "title": "iPhone neu starten",
       "steps": [
        "Halte die Seitentaste und eine Lautstärketaste gedrückt, bis ein Schieberegler erscheint.",
        "Schalte aus, warte 30 Sekunden und schalte wieder ein."
       ],
       "next": "e_touch"
      },
      "e_touch": {
       "type": "end",
       "guess": "Touch reagiert nicht: Schmutz/Folie, Softwarefehler oder Hardwaredefekt"
      },
      "tippen": {
       "type": "q",
       "key": "Touch geht noch",
       "text": "Reagiert der Bildschirm noch auf Tippen?",
       "options": [
        [
         "Ja",
         "ph_riss"
        ],
        [
         "Nein",
         "ph_riss"
        ]
       ],
       "skip": "ph_riss"
      },
      "umgebung": {
       "type": "q",
       "key": "Wo zu dunkel",
       "text": "Wann ist der Bildschirm zu dunkel oder zu hell?",
       "options": [
        [
         "Draußen in der Sonne",
         "t_hell"
        ],
        [
         "Auch drinnen",
         "t_hell"
        ]
       ],
       "skip": "t_hell"
      },
      "ph_riss": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Bildschirm.",
       "next": "e_riss"
      },
      "e_riss": {
       "type": "end",
       "guess": "Sichtbarer Schaden am Bildschirm: Reparatur nötig"
      },
      "t_hell": {
       "type": "tip",
       "title": "Helligkeit einstellen",
       "steps": [
        "Öffne Einstellungen, dann Anzeige & Helligkeit.",
        "Schiebe den Regler und schalte „Automatisch“ an."
       ],
       "next": "e_hell"
      },
      "e_hell": {
       "type": "end",
       "guess": "Helligkeit unpassend: Einstellung (Automatik, Sonnenlicht) oder Sensor"
      }
     }
    },
    {
     "id": "iphone.nachrichten",
     "label": "Nachrichten oder WhatsApp",
     "icon": "💬",
     "start": "welche",
     "nodes": {
      "welche": {
       "type": "q",
       "key": "Welche App",
       "text": "Welche Nachrichten-App ist es?",
       "options": [
        [
         "WhatsApp",
         "richtung"
        ],
        [
         "Nachrichten (SMS/iMessage)",
         "richtung"
        ],
        [
         "Eine andere App",
         "richtung"
        ]
       ],
       "skip": "richtung"
      },
      "richtung": {
       "type": "q",
       "key": "Senden oder Empfangen",
       "text": "Was geht nicht?",
       "options": [
        [
         "Ich bekomme keine Nachrichten",
         "net"
        ],
        [
         "Ich kann keine senden",
         "net"
        ],
        [
         "Bilder oder Videos gehen nicht",
         "net"
        ]
       ],
       "skip": "net"
      },
      "net": {
       "type": "q",
       "key": "Internet am Handy",
       "text": "Kannst du auf dem Handy eine Webseite öffnen?",
       "options": [
        [
         "Ja",
         "t_app"
        ],
        [
         "Nein",
         "t_flug"
        ]
       ],
       "skip": "t_app"
      },
      "t_app": {
       "type": "tip",
       "title": "App neu öffnen, iPhone neu starten",
       "steps": [
        "Wische die App nach oben weg und öffne sie neu.",
        "Starte das iPhone neu: Seitentaste und Lautstärketaste gedrückt halten, ausschalten, wieder einschalten."
       ],
       "next": "ph_n"
      },
      "t_flug": {
       "type": "tip",
       "title": "Flugmodus und WLAN prüfen",
       "steps": [
        "Wische von rechts oben nach unten.",
        "Das Flugzeug muss grau sein.",
        "Schalte WLAN oder Mobile Daten ein."
       ],
       "next": "e_net"
      },
      "ph_n": {
       "type": "photo",
       "text": "Kommt eine Meldung in der App? Dann mach bitte ein Foto davon.",
       "next": "e_n"
      },
      "e_n": {
       "type": "end",
       "guess": "Nachrichten-App funktioniert nicht trotz Internet: App-Problem, Benachrichtigungen oder Speicher"
      },
      "e_net": {
       "type": "end",
       "guess": "Kein Internet am iPhone: erst die Internetverbindung prüfen (siehe WLAN)"
      }
     }
    },
    {
     "id": "iphone.laden",
     "label": "Lädt nicht",
     "icon": "🔌",
     "start": "zeichen",
     "nodes": {
      "zeichen": {
       "type": "q",
       "key": "Ladezeichen",
       "text": "Kommt beim Anstecken ein Blitz-Zeichen oder ein Ton?",
       "options": [
        [
         "Ja",
         "kabel"
        ],
        [
         "Nein",
         "kabel"
        ]
       ],
       "skip": "kabel"
      },
      "kabel": {
       "type": "q",
       "key": "Anderes Kabel probiert",
       "text": "Hast du schon ein anderes Kabel oder eine andere Steckdose probiert?",
       "options": [
        [
         "Ja",
         "ph_l"
        ],
        [
         "Nein",
         "t_kabel"
        ]
       ],
       "skip": "t_kabel"
      },
      "t_kabel": {
       "type": "tip",
       "title": "Anderes Kabel und andere Steckdose",
       "steps": [
        "Nimm ein anderes Ladekabel (am besten das Original).",
        "Probiere eine andere Steckdose.",
        "Lade 15 Minuten und schau, ob das Zeichen erscheint."
       ],
       "next": "ph_l"
      },
      "ph_l": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Ladekabel und vom Anschluss unten am iPhone.",
       "next": "e_l"
      },
      "e_l": {
       "type": "end",
       "guess": "iPhone lädt nicht: Kabel/Netzteil defekt oder Anschluss verschmutzt"
      }
     }
    },
    {
     "id": "iphone.anderes",
     "label": "Anderes",
     "icon": "➕",
     "start": "a_seit",
     "nodes": {
      "a_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "a_aend"
        ],
        [
         "Seit ein paar Tagen",
         "a_aend"
        ],
        [
         "Schon länger",
         "a_aend"
        ]
       ],
       "skip": "a_aend"
      },
      "a_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "a_ph"
        ],
        [
         "Ja, ein Stromausfall",
         "a_ph"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "a_ph"
        ],
        [
         "Nein, nichts",
         "a_ph"
        ]
       ],
       "skip": "a_ph",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "a_ph": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "a_e"
      },
      "a_e": {
       "type": "end",
       "guess": "Anderes Problem (iPhone): Eingrenzung unklar, bitte die Beschreibung lesen"
      }
     }
    }
   ]
  },
  "windows": {
   "subs": [
    {
     "id": "windows.start",
     "label": "Startet nicht",
     "icon": "⏻",
     "start": "licht",
     "nodes": {
      "licht": {
       "type": "q",
       "key": "Lämpchen oder Lüfter",
       "text": "Leuchtet ein Lämpchen oder hörst du den Lüfter?",
       "options": [
        [
         "Ja",
         "schirm"
        ],
        [
         "Nein",
         "t_strom"
        ]
       ],
       "skip": "schirm"
      },
      "t_strom": {
       "type": "tip",
       "title": "Strom prüfen",
       "steps": [
        "Steckt der Stecker fest in der Steckdose und im Computer? Prüfe auch die Steckdosenleiste.",
        "Beim Laptop: Schließe das Ladekabel an und warte 30 Minuten.",
        "Halte den Einschalt-Knopf 5 Sekunden gedrückt, lasse los und drücke ihn dann noch einmal normal."
       ],
       "next": "schirm"
      },
      "schirm": {
       "type": "q",
       "key": "Was auf dem Bildschirm",
       "text": "Was siehst du auf dem Bildschirm?",
       "options": [
        [
         "Schwarz, gar nichts",
         "t_mon"
        ],
        [
         "Windows startet, bleibt aber hängen",
         "t_wait"
        ],
        [
         "Blaue Seite mit Text oder Fehlermeldung",
         "ph_blau"
        ],
        [
         "Das Anmelde-Fenster (Passwort)",
         "t_login"
        ]
       ],
       "skip": "t_mon"
      },
      "t_mon": {
       "type": "tip",
       "title": "Bildschirm und Kabel prüfen",
       "steps": [
        "Ist der Bildschirm eingeschaltet?",
        "Steckt das Bildschirm-Kabel hinten fest, an beiden Enden?",
        "Beim Laptop: Stelle die Helligkeit mit der Sonnen-Taste höher."
       ],
       "next": "ph_s"
      },
      "ph_s": {
       "type": "photo",
       "text": "Siehst du irgendeine Meldung oder ein Lämpchen? Dann mach bitte ein Foto davon.",
       "next": "e_s"
      },
      "e_s": {
       "type": "end",
       "guess": "Kein Bild: Bildschirm/Kabel, Grafik oder PC startet nicht richtig"
      },
      "t_wait": {
       "type": "tip",
       "title": "Geduld und neu starten",
       "steps": [
        "Warte bis zu 10 Minuten, manchmal läuft ein Update.",
        "Halte danach den Einschalt-Knopf 10 Sekunden gedrückt.",
        "Schalte den Computer nach einer Minute wieder ein."
       ],
       "next": "ph_h"
      },
      "ph_h": {
       "type": "photo",
       "text": "Steht etwas auf dem Bildschirm? Dann mach bitte ein Foto davon.",
       "next": "e_h"
      },
      "e_h": {
       "type": "end",
       "guess": "Windows hängt beim Start: hängendes Update oder Festplatten-/Systemfehler"
      },
      "ph_blau": {
       "type": "photo",
       "text": "Mach bitte ein Foto von der blauen Seite, am besten gut lesbar.",
       "next": "e_blau"
      },
      "e_blau": {
       "type": "end",
       "guess": "Blauer Bildschirm: Windows-Absturz (Fehlercode auf dem Foto beachten)"
      },
      "t_login": {
       "type": "tip",
       "title": "Anmeldung prüfen",
       "steps": [
        "Ist die Feststelltaste an (Lämpchen an der Taste mit dem Pfeil nach oben)?",
        "Tippe das Passwort in Ruhe, mit dem Auge-Symbol kannst du es ansehen.",
        "Unten rechts siehst du die Tastatur-Sprache, sie sollte DEU sein."
       ],
       "next": "e_login"
      },
      "e_login": {
       "type": "end",
       "guess": "PC startet bis zur Anmeldung, Passwort wird nicht akzeptiert: Tippfehler/Feststelltaste oder Passwort geändert"
      }
     }
    },
    {
     "id": "windows.langsam",
     "label": "Ist sehr langsam",
     "icon": "🐢",
     "start": "dauer",
     "nodes": {
      "dauer": {
       "type": "q",
       "key": "Seit wann langsam",
       "text": "Ist der Computer schon immer so langsam oder erst seit kurzem?",
       "options": [
        [
         "Erst seit kurzem",
         "installiert"
        ],
        [
         "Schon lange",
         "alter"
        ]
       ],
       "skip": "installiert"
      },
      "alter": {
       "type": "q",
       "key": "Alter des PCs",
       "text": "Wie alt ist der Computer ungefähr?",
       "options": [
        [
         "Unter 5 Jahre",
         "installiert"
        ],
        [
         "5 bis 10 Jahre",
         "e_alt"
        ],
        [
         "Älter als 10 Jahre",
         "e_alt"
        ]
       ],
       "skip": "installiert"
      },
      "e_alt": {
       "type": "end",
       "guess": "Langsam, weil der Computer schon alt ist: evtl. Aufräumen oder Austausch nötig"
      },
      "installiert": {
       "type": "q",
       "key": "Vorher etwas installiert",
       "text": "Wurde kurz davor etwas installiert oder ein Update gemacht?",
       "options": [
        [
         "Ja, ein Programm",
         "t_neu"
        ],
        [
         "Ja, ein Windows-Update",
         "t_neu"
        ],
        [
         "Nein, nichts",
         "t_neu"
        ]
       ],
       "skip": "t_neu"
      },
      "t_neu": {
       "type": "tip",
       "title": "Richtig neu starten",
       "steps": [
        "Speichere deine Arbeit.",
        "Klicke auf Start, dann Ein/Aus, dann „Neu starten“ (nicht „Herunterfahren“).",
        "Warte, bis alles wieder offen ist, und teste noch einmal."
       ],
       "next": "was"
      },
      "was": {
       "type": "q",
       "key": "Was langsam",
       "text": "Was ist langsam?",
       "options": [
        [
         "Alles am Computer",
         "e_alles"
        ],
        [
         "Nur das Internet",
         "e_net"
        ]
       ],
       "skip": "e_alles"
      },
      "e_alles": {
       "type": "end",
       "guess": "Der ganze PC ist langsam, Neustart half nicht: zu viele Programme, Speicher voll oder Festplatte alt"
      },
      "e_net": {
       "type": "end",
       "guess": "Nur das Internet ist langsam: siehe Kategorie WLAN/Internet, evtl. Browser voll"
      }
     }
    },
    {
     "id": "windows.programm",
     "label": "Ein Programm geht nicht",
     "icon": "🧩",
     "start": "wie",
     "nodes": {
      "wie": {
       "type": "q",
       "key": "Wie viele Programme",
       "text": "Geht es nur bei einem Programm nicht oder bei mehreren?",
       "options": [
        [
         "Nur bei einem",
         "frueher"
        ],
        [
         "Bei mehreren",
         "m_seit"
        ]
       ],
       "skip": "frueher"
      },
      "m_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "m_aend"
        ],
        [
         "Seit ein paar Tagen",
         "m_aend"
        ],
        [
         "Schon länger",
         "m_aend"
        ]
       ],
       "skip": "m_aend"
      },
      "m_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "t_neu"
        ],
        [
         "Ja, ein Stromausfall",
         "t_neu"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "t_neu"
        ],
        [
         "Nein, nichts",
         "t_neu"
        ]
       ],
       "skip": "t_neu",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "frueher": {
       "type": "q",
       "key": "Ging früher",
       "text": "Ging das Programm früher einmal?",
       "options": [
        [
         "Ja",
         "t_prog"
        ],
        [
         "Nein",
         "t_prog"
        ]
       ],
       "skip": "t_prog"
      },
      "t_prog": {
       "type": "tip",
       "title": "Programm schließen und neu öffnen",
       "steps": [
        "Schließe das Programm über das X oben rechts.",
        "Reagiert es nicht: Drücke gleichzeitig Strg, Alt und Entf, wähle den Task-Manager, klicke das Programm an und dann „Task beenden“.",
        "Öffne das Programm danach neu."
       ],
       "next": "ph_p"
      },
      "ph_p": {
       "type": "photo",
       "text": "Kommt eine Fehlermeldung? Dann mach bitte ein Foto oder Bildschirmfoto davon.",
       "next": "e_p"
      },
      "e_p": {
       "type": "end",
       "guess": "Ein Programm funktioniert nicht: Programmfehler, Update fehlt oder Neuinstallation nötig"
      },
      "t_neu": {
       "type": "tip",
       "title": "Computer neu starten",
       "steps": [
        "Speichere deine Arbeit.",
        "Klicke auf Start, dann Ein/Aus, dann „Neu starten“."
       ],
       "next": "ph_m"
      },
      "ph_m": {
       "type": "photo",
       "text": "Kommt eine Fehlermeldung? Dann mach bitte ein Foto oder Bildschirmfoto davon.",
       "next": "e_m"
      },
      "e_m": {
       "type": "end",
       "guess": "Mehrere Programme gehen nicht, Neustart half nicht: Windows-Problem, Speicher voll oder Update"
      }
     }
    },
    {
     "id": "windows.bildton",
     "label": "Bildschirm oder Ton",
     "icon": "🔊",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Bild oder Ton",
       "text": "Was ist das Problem?",
       "options": [
        [
         "Bildschirm ist schwarz",
         "kabel"
        ],
        [
         "Bild flackert oder ist verzerrt",
         "kabel"
        ],
        [
         "Kein Ton",
         "t_ton"
        ],
        [
         "Mikrofon oder Kamera geht nicht",
         "t_mik"
        ]
       ],
       "skip": "kabel"
      },
      "kabel": {
       "type": "q",
       "key": "Kabel fest",
       "text": "Steckt das Bildschirm-Kabel hinten fest?",
       "options": [
        [
         "Ja",
         "ph_b"
        ],
        [
         "Nein",
         "t_mon"
        ]
       ],
       "skip": "t_mon"
      },
      "t_mon": {
       "type": "tip",
       "title": "Bildschirm und Kabel prüfen",
       "steps": [
        "Ist der Bildschirm eingeschaltet?",
        "Stecke das Bildschirm-Kabel an beiden Enden fest.",
        "Beim Laptop: Stelle die Helligkeit mit der Sonnen-Taste höher."
       ],
       "next": "ph_b"
      },
      "ph_b": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Bildschirm.",
       "next": "e_b"
      },
      "e_b": {
       "type": "end",
       "guess": "Bildproblem: Kabel/Bildschirm defekt, Einstellung oder Grafik"
      },
      "t_ton": {
       "type": "tip",
       "title": "Lautstärke prüfen",
       "steps": [
        "Klicke unten rechts auf das Lautsprecher-Zeichen: es darf nicht durchgestrichen sein.",
        "Stelle die Lautstärke höher.",
        "Ziehe Kopfhörer ab und probiere es noch einmal."
       ],
       "next": "kopf"
      },
      "kopf": {
       "type": "q",
       "key": "Kopfhörer oder Lautsprecher",
       "text": "Hast du Lautsprecher oder Kopfhörer angeschlossen?",
       "options": [
        [
         "Ja",
         "e_ton"
        ],
        [
         "Nein",
         "e_ton"
        ]
       ],
       "skip": "e_ton"
      },
      "e_ton": {
       "type": "end",
       "guess": "Kein Ton am PC: Lautstärke/Ausgabegerät falsch eingestellt oder Lautsprecher defekt"
      },
      "t_mik": {
       "type": "tip",
       "title": "Mikrofon und Kamera freigeben",
       "steps": [
        "Klicke auf Start, dann Einstellungen, dann Datenschutz.",
        "Prüfe, dass Mikrofon und Kamera erlaubt sind.",
        "Starte das Programm neu."
       ],
       "next": "kopf2"
      },
      "kopf2": {
       "type": "q",
       "key": "Headset angeschlossen",
       "text": "Benutzt du ein Headset, eine Webcam oder das eingebaute Gerät?",
       "options": [
        [
         "Eingebaut (Laptop)",
         "e_mik"
        ],
        [
         "Extra Gerät (USB/Kabel)",
         "e_mik"
        ]
       ],
       "skip": "e_mik"
      },
      "e_mik": {
       "type": "end",
       "guess": "Mikrofon/Kamera geht nicht: Berechtigung in Windows oder Anschluss/Gerät defekt"
      }
     }
    },
    {
     "id": "windows.usb",
     "label": "Maus, Tastatur oder USB-Gerät",
     "icon": "🖱️",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Welches Gerät",
       "text": "Was geht nicht?",
       "options": [
        [
         "Maus",
         "t_usb"
        ],
        [
         "Tastatur",
         "t_usb"
        ],
        [
         "USB-Stick oder Festplatte",
         "t_usb"
        ],
        [
         "Etwas anderes am Kabel",
         "t_usb"
        ]
       ],
       "skip": "t_usb"
      },
      "t_usb": {
       "type": "tip",
       "title": "Anderen Anschluss probieren",
       "steps": [
        "Ziehe den Stecker heraus und warte 10 Sekunden.",
        "Stecke ihn in einen anderen USB-Anschluss.",
        "Bei kabelloser Maus oder Tastatur: Batterien prüfen und den kleinen Schalter unten einschalten."
       ],
       "next": "anderer"
      },
      "anderer": {
       "type": "q",
       "key": "Geht an anderem Gerät",
       "text": "Funktioniert das Gerät an einem anderen Computer?",
       "options": [
        [
         "Ja",
         "e_pc"
        ],
        [
         "Nein",
         "e_geraet"
        ]
       ],
       "skip": "e_pc",
       "hint": "Wenn du keinen anderen Computer hast, tippe auf „Weiß ich nicht“."
      },
      "e_pc": {
       "type": "end",
       "guess": "Gerät geht am anderen Computer, hier nicht: Anschluss oder Treiber am PC"
      },
      "e_geraet": {
       "type": "end",
       "guess": "Gerät geht auch am anderen Computer nicht: Gerät oder Kabel defekt"
      }
     }
    },
    {
     "id": "windows.anmeldung",
     "label": "Anmeldung oder Passwort",
     "icon": "🔑",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Anmelde-Problem",
       "text": "Was passiert genau?",
       "options": [
        [
         "Passwort oder PIN wird nicht akzeptiert",
         "t_klein"
        ],
        [
         "Ich habe das Passwort vergessen",
         "t_klein"
        ],
        [
         "Es fragt nach einem Microsoft-Konto",
         "t_klein"
        ]
       ],
       "skip": "t_klein"
      },
      "t_klein": {
       "type": "tip",
       "title": "Tastatur prüfen",
       "steps": [
        "Ist die Feststelltaste an (Lämpchen an der Taste mit dem Pfeil nach oben)?",
        "Tippe das Passwort in Ruhe. Mit dem Auge-Symbol kannst du es ansehen.",
        "Unten rechts siehst du die Tastatur-Sprache, sie sollte DEU sein."
       ],
       "next": "p_seit"
      },
      "p_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "p_aend"
        ],
        [
         "Seit ein paar Tagen",
         "p_aend"
        ],
        [
         "Schon länger",
         "p_aend"
        ]
       ],
       "skip": "p_aend"
      },
      "p_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "ph_pw"
        ],
        [
         "Ja, ein Stromausfall",
         "ph_pw"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "ph_pw"
        ],
        [
         "Nein, nichts",
         "ph_pw"
        ]
       ],
       "skip": "ph_pw",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "ph_pw": {
       "type": "photo",
       "text": "Kommt eine Meldung? Dann mach bitte ein Foto davon.",
       "next": "e_pw"
      },
      "e_pw": {
       "type": "end",
       "guess": "Anmeldung am PC klappt nicht: Passwort/PIN vergessen oder geändert, evtl. Zurücksetzen nötig"
      }
     }
    },
    {
     "id": "windows.meldung",
     "label": "Meldung oder Update",
     "icon": "⚠️",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Was zu sehen",
       "text": "Was siehst du auf dem Bildschirm?",
       "options": [
        [
         "Ein Windows-Update läuft oder hängt",
         "t_upd"
        ],
        [
         "Eine Warnung mit Telefonnummer oder „Virus gefunden“",
         "kontakt"
        ],
        [
         "Eine andere Meldung",
         "neu"
        ]
       ],
       "skip": "neu"
      },
      "neu": {
       "type": "q",
       "key": "Meldung neu",
       "text": "Kommt die Meldung zum ersten Mal?",
       "options": [
        [
         "Ja, zum ersten Mal",
         "ph_m"
        ],
        [
         "Nein, schon öfter",
         "ph_m"
        ]
       ],
       "skip": "ph_m"
      },
      "t_upd": {
       "type": "tip",
       "title": "Geduld beim Update",
       "steps": [
        "Schalte den Computer nicht aus, solange „Updates werden installiert“ steht.",
        "Warte bis zu 30 Minuten.",
        "Danach startet der Computer meist von selbst neu."
       ],
       "next": "dauer"
      },
      "dauer": {
       "type": "q",
       "key": "Dauer des Updates",
       "text": "Wie lange läuft das Update schon?",
       "options": [
        [
         "Weniger als 30 Minuten",
         "ph_u"
        ],
        [
         "Länger als eine Stunde",
         "ph_u"
        ]
       ],
       "skip": "ph_u"
      },
      "ph_u": {
       "type": "photo",
       "text": "Steht etwas Besonderes auf dem Bildschirm? Dann mach bitte ein Foto davon.",
       "next": "e_u"
      },
      "e_u": {
       "type": "end",
       "guess": "Windows-Update hängt oder dauert sehr lange"
      },
      "kontakt": {
       "type": "q",
       "key": "Angerufen oder eingegeben",
       "text": "Hast du dort angerufen oder etwas eingegeben (Name, Passwort, Kontodaten)?",
       "options": [
        [
         "Ja",
         "ph_scam_ja"
        ],
        [
         "Nein",
         "ph_scam"
        ]
       ],
       "skip": "ph_scam",
       "hint": "WICHTIG: Rufe keine Nummer an, die dort steht, und gib keine Daten ein. Das sind meist Betrüger."
      },
      "ph_scam": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von der Warnung.",
       "next": "e_scam"
      },
      "e_scam": {
       "type": "end",
       "guess": "VERDACHT AUF BETRUG (Fake-Warnung am PC): nichts angerufen oder eingegeben, bitte zeitnah prüfen"
      },
      "ph_scam_ja": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von der Warnung.",
       "next": "e_scam_ja"
      },
      "e_scam_ja": {
       "type": "end",
       "guess": "DRINGEND: Verdacht auf Betrug (Fake-Warnung am PC), Mama hat angerufen oder Daten eingegeben: sofort Passwörter ändern, Bank informieren, PC prüfen",
       "urgent": true
      },
      "ph_m": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von der Meldung.",
       "next": "e_m"
      },
      "e_m": {
       "type": "end",
       "guess": "Meldung am PC: Inhalt auf dem Foto prüfen"
      }
     }
    },
    {
     "id": "windows.anderes",
     "label": "Anderes",
     "icon": "➕",
     "start": "a_seit",
     "nodes": {
      "a_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "a_aend"
        ],
        [
         "Seit ein paar Tagen",
         "a_aend"
        ],
        [
         "Schon länger",
         "a_aend"
        ]
       ],
       "skip": "a_aend"
      },
      "a_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "a_ph"
        ],
        [
         "Ja, ein Stromausfall",
         "a_ph"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "a_ph"
        ],
        [
         "Nein, nichts",
         "a_ph"
        ]
       ],
       "skip": "a_ph",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "a_ph": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "a_e"
      },
      "a_e": {
       "type": "end",
       "guess": "Anderes Problem (Windows-PC): Eingrenzung unklar, bitte die Beschreibung lesen"
      }
     }
    }
   ]
  },
  "sonstiges": {
   "subs": [
    {
     "id": "sonstiges.email",
     "label": "E-Mail (anderes Programm, nicht Outlook)",
     "icon": "✉️",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "E-Mail-Problem",
       "text": "Was geht nicht?",
       "options": [
        [
         "E-Mails abrufen",
         "net"
        ],
        [
         "E-Mails senden",
         "net"
        ],
        [
         "Das Passwort wird nicht akzeptiert",
         "t_pw"
        ],
        [
         "Komische E-Mails bekommen",
         "scam"
        ]
       ],
       "skip": "net",
       "hint": "Du benutzt Outlook? Dann gehe bitte zurück und wähle oben „Outlook / E-Mail“. Hier geht es um andere E-Mail-Programme."
      },
      "net": {
       "type": "q",
       "key": "Internet geht",
       "text": "Kannst du eine Webseite öffnen?",
       "options": [
        [
         "Ja",
         "voll"
        ],
        [
         "Nein",
         "e_net"
        ]
       ],
       "skip": "voll"
      },
      "e_net": {
       "type": "end",
       "guess": "E-Mail geht nicht, weil das Internet fehlt: erst die Internetverbindung prüfen (siehe WLAN)"
      },
      "voll": {
       "type": "q",
       "key": "Postfach voll",
       "text": "Kommt eine Meldung wie „Postfach voll“?",
       "options": [
        [
         "Ja",
         "e_voll"
        ],
        [
         "Nein",
         "ph_m"
        ]
       ],
       "skip": "ph_m"
      },
      "e_voll": {
       "type": "end",
       "guess": "E-Mail-Postfach ist voll: Aufräumen oder mehr Speicher nötig"
      },
      "ph_m": {
       "type": "photo",
       "text": "Mach bitte ein Foto der Meldung oder der Einstellungen.",
       "next": "e_m"
      },
      "e_m": {
       "type": "end",
       "guess": "E-Mail-Konto funktioniert nicht trotz Internet: Zugangsdaten, App oder Anbieter-Störung"
      },
      "t_pw": {
       "type": "tip",
       "title": "Passwort prüfen",
       "steps": [
        "Ist die Feststelltaste an?",
        "Tippe das Passwort in Ruhe, mit dem Auge-Symbol kannst du es ansehen.",
        "Probiere die Anmeldung auf der Webseite deines E-Mail-Anbieters."
       ],
       "next": "pw_seit"
      },
      "pw_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "pw_aend"
        ],
        [
         "Seit ein paar Tagen",
         "pw_aend"
        ],
        [
         "Schon länger",
         "pw_aend"
        ]
       ],
       "skip": "pw_aend"
      },
      "pw_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "ph_pw"
        ],
        [
         "Ja, ein Stromausfall",
         "ph_pw"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "ph_pw"
        ],
        [
         "Nein, nichts",
         "ph_pw"
        ]
       ],
       "skip": "ph_pw",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "ph_pw": {
       "type": "photo",
       "text": "Kommt eine Meldung? Dann mach bitte ein Foto davon.",
       "next": "e_pw"
      },
      "e_pw": {
       "type": "end",
       "guess": "E-Mail-Passwort wird nicht akzeptiert: Passwort geändert/vergessen, evtl. Zurücksetzen nötig"
      },
      "scam": {
       "type": "q",
       "key": "Auf Link geklickt",
       "text": "Hast du auf einen Link geklickt oder etwas eingegeben?",
       "options": [
        [
         "Ja",
         "ph_sj"
        ],
        [
         "Nein",
         "ph_s"
        ]
       ],
       "skip": "ph_s",
       "hint": "WICHTIG: Klicke auf keinen Link und rufe keine Nummer zurück."
      },
      "ph_s": {
       "type": "photo",
       "text": "Mach bitte ein Bildschirmfoto der E-Mail.",
       "next": "e_s"
      },
      "e_s": {
       "type": "end",
       "guess": "VERDACHT AUF PHISHING-E-Mail: nichts angeklickt, bitte prüfen"
      },
      "ph_sj": {
       "type": "photo",
       "text": "Mach bitte ein Bildschirmfoto der E-Mail.",
       "next": "e_sj"
      },
      "e_sj": {
       "type": "end",
       "guess": "DRINGEND: Phishing-E-Mail, Mama hat geklickt oder Daten eingegeben: sofort Passwörter ändern, Bank informieren",
       "urgent": true
      }
     }
    },
    {
     "id": "sonstiges.konto",
     "label": "Konto oder Passwort vergessen",
     "icon": "🔐",
     "start": "welches",
     "nodes": {
      "welches": {
       "type": "q",
       "key": "Welches Konto",
       "text": "Um welches Konto geht es?",
       "options": [
        [
         "Apple-Konto (Apple-ID)",
         "t_vergessen"
        ],
        [
         "Microsoft- oder Windows-Konto",
         "t_vergessen"
        ],
        [
         "E-Mail-Konto",
         "t_vergessen"
        ],
        [
         "Etwas anderes (Shop, Bank, …)",
         "t_vergessen"
        ]
       ],
       "skip": "t_vergessen"
      },
      "t_vergessen": {
       "type": "tip",
       "title": "„Passwort vergessen“ benutzen",
       "steps": [
        "Tippe oder klicke auf der Anmeldeseite auf „Passwort vergessen“.",
        "Folge den Anweisungen auf dem Bildschirm.",
        "Meist kommt ein Code per E-Mail oder SMS, den du eingibst."
       ],
       "next": "code"
      },
      "code": {
       "type": "q",
       "key": "Code kommt an",
       "text": "Kommt der Code an?",
       "options": [
        [
         "Ja",
         "ph_k"
        ],
        [
         "Nein",
         "e_code"
        ]
       ],
       "skip": "ph_k"
      },
      "e_code": {
       "type": "end",
       "guess": "Passwort-Zurücksetzen scheitert, Code kommt nicht an: E-Mail-Adresse/Telefonnummer des Kontos prüfen"
      },
      "ph_k": {
       "type": "photo",
       "text": "Kommt eine Meldung? Dann mach bitte ein Foto davon.",
       "next": "e_k"
      },
      "e_k": {
       "type": "end",
       "guess": "Konto-Zugang geht nicht: Passwort vergessen, Zurücksetzen klappt nicht"
      }
     }
    },
    {
     "id": "sonstiges.fernseher",
     "label": "Fernseher oder Streaming",
     "icon": "📺",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "TV-Problem",
       "text": "Was ist das Problem?",
       "options": [
        [
         "Kein Bild",
         "t_tv"
        ],
        [
         "Kein Ton",
         "t_ton"
        ],
        [
         "Netflix, Mediathek oder App geht nicht",
         "net"
        ],
        [
         "Fernbedienung geht nicht",
         "t_bat"
        ]
       ],
       "skip": "t_tv"
      },
      "t_tv": {
       "type": "tip",
       "title": "Fernseher prüfen",
       "steps": [
        "Ist der Fernseher an (Lämpchen)?",
        "Wähle mit der Taste „Quelle“ oder „Input“ den richtigen Eingang.",
        "Schalte den Fernseher aus, ziehe den Stecker für 30 Sekunden und stecke ihn wieder ein."
       ],
       "next": "weitere"
      },
      "t_ton": {
       "type": "tip",
       "title": "Ton prüfen",
       "steps": [
        "Drücke auf der Fernbedienung die Lauter-Taste.",
        "Prüfe, ob „Stumm“ aus ist.",
        "Ist eine Soundbar angeschlossen? Schalte sie an."
       ],
       "next": "weitere"
      },
      "net": {
       "type": "q",
       "key": "Internet am TV",
       "text": "Geht das Internet bei anderen Geräten (Handy)?",
       "options": [
        [
         "Ja",
         "t_tvnet"
        ],
        [
         "Nein",
         "e_net"
        ]
       ],
       "skip": "t_tvnet"
      },
      "t_tvnet": {
       "type": "tip",
       "title": "Fernseher neu starten",
       "steps": [
        "Ziehe den Stecker des Fernsehers für 30 Sekunden.",
        "Stecke ihn wieder ein und starte die App neu."
       ],
       "next": "weitere"
      },
      "e_net": {
       "type": "end",
       "guess": "Kein Internet im Haus: erst die Internetverbindung prüfen (siehe WLAN)"
      },
      "t_bat": {
       "type": "tip",
       "title": "Batterien tauschen",
       "steps": [
        "Öffne das Fach hinten an der Fernbedienung.",
        "Tausche beide Batterien gegen neue.",
        "Richte die Fernbedienung direkt auf den Fernseher."
       ],
       "next": "weitere"
      },
      "weitere": {
       "type": "q",
       "key": "Fernseher Alter",
       "text": "Ist der Fernseher älter als 8 Jahre?",
       "options": [
        [
         "Ja",
         "ph_t"
        ],
        [
         "Nein",
         "ph_t"
        ]
       ],
       "skip": "ph_t"
      },
      "ph_t": {
       "type": "photo",
       "text": "Siehst du eine Meldung auf dem Fernseher? Dann mach bitte ein Foto davon.",
       "next": "e_t"
      },
      "e_t": {
       "type": "end",
       "guess": "Fernseher oder Streaming macht Probleme, Neustart half nicht: Einstellung, Eingang oder Gerät/Anschluss"
      }
     }
    },
    {
     "id": "sonstiges.frage",
     "label": "Ich habe eine Frage: Wie geht das?",
     "icon": "🙋",
     "start": "um",
     "nodes": {
      "um": {
       "type": "q",
       "key": "Worum geht die Frage",
       "text": "Um was geht es?",
       "options": [
        [
         "Um das iPhone",
         "wie"
        ],
        [
         "Um den Windows-PC",
         "wie"
        ],
        [
         "Um etwas anderes",
         "wie"
        ]
       ],
       "skip": "wie"
      },
      "wie": {
       "type": "q",
       "key": "Art der Frage",
       "text": "Möchtest du etwas erklärt bekommen oder soll jemand es für dich machen?",
       "options": [
        [
         "Bitte erklärt es mir",
         "ph_f"
        ],
        [
         "Bitte macht es für mich",
         "ph_f"
        ],
        [
         "Ich weiß nicht",
         "ph_f"
        ]
       ],
       "skip": "ph_f"
      },
      "ph_f": {
       "type": "photo",
       "text": "Wenn du magst: Mach ein Foto oder Bildschirmfoto von dem, wo du nicht weiterkommst.",
       "next": "e_f"
      },
      "e_f": {
       "type": "end",
       "guess": "Anwenderfrage (Wie geht das?), keine Störung: Erklärung oder Fernhilfe"
      }
     }
    },
    {
     "id": "sonstiges.neu",
     "label": "Neues Gerät einrichten",
     "icon": "🎁",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Neues Gerät",
       "text": "Was für ein Gerät ist es?",
       "options": [
        [
         "Handy oder Tablet",
         "da"
        ],
        [
         "Computer oder Laptop",
         "da"
        ],
        [
         "Drucker",
         "da"
        ],
        [
         "Fernseher oder Anderes",
         "da"
        ]
       ],
       "skip": "da"
      },
      "da": {
       "type": "q",
       "key": "Gerät ausgepackt",
       "text": "Ist das Gerät schon ausgepackt und angesteckt?",
       "options": [
        [
         "Ja",
         "wlan"
        ],
        [
         "Nein",
         "wlan"
        ]
       ],
       "skip": "wlan"
      },
      "wlan": {
       "type": "q",
       "key": "WLAN-Passwort zur Hand",
       "text": "Hast du den Zettel mit dem WLAN-Passwort zur Hand?",
       "options": [
        [
         "Ja",
         "ph_n"
        ],
        [
         "Nein",
         "ph_n"
        ]
       ],
       "skip": "ph_n"
      },
      "ph_n": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Gerät und der Verpackung, damit man den Namen lesen kann.",
       "next": "e_n"
      },
      "e_n": {
       "type": "end",
       "guess": "Neues Gerät soll eingerichtet werden: Termin oder Fernhilfe nötig"
      }
     }
    },
    {
     "id": "sonstiges.verdacht",
     "label": "Komische Nachricht oder Betrugsverdacht",
     "icon": "🚨",
     "start": "art",
     "nodes": {
      "art": {
       "type": "q",
       "key": "Art der Nachricht",
       "text": "Wie kam die komische Nachricht an?",
       "options": [
        [
         "Per E-Mail",
         "geklickt"
        ],
        [
         "Per SMS oder WhatsApp",
         "geklickt"
        ],
        [
         "Als Anruf",
         "geklickt"
        ],
        [
         "Als Meldung am Bildschirm",
         "geklickt"
        ]
       ],
       "skip": "geklickt"
      },
      "geklickt": {
       "type": "q",
       "key": "Geklickt oder eingegeben",
       "text": "Hast du auf einen Link geklickt, zurückgerufen oder etwas eingegeben (Passwort, Kontodaten, Code)?",
       "options": [
        [
         "Ja",
         "ph_j"
        ],
        [
         "Nein",
         "ph_n"
        ]
       ],
       "skip": "ph_j",
       "hint": "WICHTIG: Klicke auf keinen Link, rufe nicht zurück und gib keine Daten weiter."
      },
      "ph_n": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto der Nachricht.",
       "next": "e_n"
      },
      "e_n": {
       "type": "end",
       "guess": "VERDACHT AUF BETRUG: nichts angeklickt oder weitergegeben, Nachricht bitte prüfen"
      },
      "ph_j": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto der Nachricht.",
       "next": "e_j"
      },
      "e_j": {
       "type": "end",
       "guess": "DRINGEND: Verdacht auf Betrug, Mama hat geklickt, zurückgerufen oder Daten eingegeben (oder unsicher): sofort Passwörter ändern, Bank informieren",
       "urgent": true
      }
     }
    },
    {
     "id": "sonstiges.anderes",
     "label": "Anderes",
     "icon": "➕",
     "start": "a_seit",
     "nodes": {
      "a_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "a_aend"
        ],
        [
         "Seit ein paar Tagen",
         "a_aend"
        ],
        [
         "Schon länger",
         "a_aend"
        ]
       ],
       "skip": "a_aend"
      },
      "a_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "a_ph"
        ],
        [
         "Ja, ein Stromausfall",
         "a_ph"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "a_ph"
        ],
        [
         "Nein, nichts",
         "a_ph"
        ]
       ],
       "skip": "a_ph",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "a_ph": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "a_e"
      },
      "a_e": {
       "type": "end",
       "guess": "Anderes Problem (Sonstiges): Eingrenzung unklar, bitte die Beschreibung lesen"
      }
     }
    }
   ]
  },
  "outlook": {
   "subs": [
    {
     "id": "outlook.empfang",
     "label": "Kann keine Mails empfangen",
     "icon": "📥",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "net"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "net"
        ]
       ],
       "skip": "net",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "net": {
       "type": "q",
       "key": "Internet geht",
       "text": "Kannst du am selben Gerät eine Webseite öffnen (zum Beispiel eine Nachrichtenseite)?",
       "options": [
        [
         "Ja",
         "other"
        ],
        [
         "Nein",
         "e_net"
        ]
       ],
       "skip": "other"
      },
      "e_net": {
       "type": "end",
       "guess": "Outlook kann keine Mails holen, weil das Internet fehlt: erst die Internetverbindung prüfen (siehe WLAN / Internet)"
      },
      "other": {
       "type": "q",
       "key": "Mails auf anderem Gerät",
       "text": "Kommen neue Mails auf einem anderen Gerät oder im Browser (outlook.com) an?",
       "options": [
        [
         "Ja",
         "t_sync"
        ],
        [
         "Nein",
         "voll"
        ]
       ],
       "skip": "voll",
       "hint": "Zum Beispiel: Auf dem iPhone kommen Mails an, am PC nicht (oder umgekehrt)."
      },
      "t_sync": {
       "type": "tip",
       "title": "Outlook aktualisieren und neu starten",
       "steps": [
        "Am Windows-PC: Klicke oben auf „Senden/Empfangen“ in der Outlook-App.",
        "Am iPhone: Ziehe die Mail-Liste mit dem Finger nach unten und lasse los.",
        "Schließe Outlook ganz (Windows: oben rechts das X) und öffne es neu (Startmenü, „Outlook“ eintippen).",
        "Schau auch in den Ordner „Junk-E-Mail“ (Spam) nach den fehlenden Mails."
       ],
       "next": "chg"
      },
      "chg": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "ph_a"
        ],
        [
         "Ja, neues Gerät oder neues Passwort",
         "ph_a"
        ],
        [
         "Nein, nichts",
         "ph_a"
        ]
       ],
       "skip": "ph_a",
       "hint": "Zum Beispiel ein Windows-Update, ein iPhone-Update, ein neues Gerät oder ein geändertes Passwort."
      },
      "ph_a": {
       "type": "photo",
       "text": "Kommt eine Fehlermeldung? Dann mach bitte ein Foto oder Bildschirmfoto davon.",
       "next": "e_dev"
      },
      "e_dev": {
       "type": "end",
       "guess": "Mails kommen auf einem Gerät an, auf diesem nicht: Synchronisierung oder Konto-Einstellung in Outlook auf diesem Gerät prüfen"
      },
      "voll": {
       "type": "q",
       "key": "Postfach voll",
       "text": "Kommt eine Meldung wie „Postfach voll“ oder „Speicherplatz“?",
       "options": [
        [
         "Ja",
         "e_voll"
        ],
        [
         "Nein",
         "ph_k"
        ]
       ],
       "skip": "ph_k"
      },
      "e_voll": {
       "type": "end",
       "guess": "Kein Mailempfang auf keinem Gerät, Meldung Postfach voll: Speicher erweitern oder Postfach aufräumen (siehe „Postfach voll“)"
      },
      "ph_k": {
       "type": "photo",
       "text": "Kommt eine Meldung oder Anmeldeaufforderung? Dann mach bitte ein Foto oder Bildschirmfoto davon.",
       "next": "e_k"
      },
      "e_k": {
       "type": "end",
       "guess": "Keine neuen Mails auf keinem Gerät, kein volles Postfach: Konto-Problem beim Anbieter (Anmeldung, Sperre oder Störung)"
      }
     }
    },
    {
     "id": "outlook.senden",
     "label": "Kann keine Mails senden (bleibt im Postausgang)",
     "icon": "📤",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "net"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "net"
        ]
       ],
       "skip": "net",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "net": {
       "type": "q",
       "key": "Internet geht",
       "text": "Kannst du am selben Gerät eine Webseite öffnen (zum Beispiel eine Nachrichtenseite)?",
       "options": [
        [
         "Ja",
         "post"
        ],
        [
         "Nein",
         "e_net"
        ]
       ],
       "skip": "post"
      },
      "e_net": {
       "type": "end",
       "guess": "Outlook kann nicht senden, weil das Internet fehlt: erst die Internetverbindung prüfen (siehe WLAN / Internet)"
      },
      "post": {
       "type": "q",
       "key": "Postausgang",
       "text": "Was passiert mit der Mail?",
       "options": [
        [
         "Sie bleibt im Ordner „Postausgang“ hängen",
         "t_post"
        ],
        [
         "Es kommt eine Fehlermeldung",
         "ph_err"
        ],
        [
         "Sie geht weg, kommt aber nicht an",
         "adr"
        ]
       ],
       "skip": "t_post",
       "hint": "Der Ordner „Postausgang“ steht links in der Liste der Ordner (am iPhone: Ordner-Übersicht)."
      },
      "t_post": {
       "type": "tip",
       "title": "Mail erneut senden",
       "steps": [
        "Am Windows-PC: Klicke oben auf „Senden/Empfangen“. Prüfe unter „Senden/Empfangen“, dass „Offline arbeiten“ nicht dunkel hinterlegt ist.",
        "Am iPhone: Öffne den Postausgang und tippe die Mail an, dann auf „Senden“.",
        "Schließe Outlook ganz und öffne es neu, dann warte eine Minute."
       ],
       "next": "gross"
      },
      "gross": {
       "type": "q",
       "key": "Großer Anhang",
       "text": "Hängen viele oder große Fotos oder Dateien an der Mail?",
       "options": [
        [
         "Ja",
         "t_gross"
        ],
        [
         "Nein",
         "ph_p"
        ]
       ],
       "skip": "ph_p"
      },
      "t_gross": {
       "type": "tip",
       "title": "Weniger auf einmal senden",
       "steps": [
        "Schicke nur 2 bis 3 Fotos pro Mail.",
        "Oder schicke die Fotos nacheinander in mehreren Mails.",
        "Lösche die hängende Mail nicht, sondern lass sie im Postausgang liegen, bis wir es zusammen angesehen haben."
       ],
       "next": "ph_p"
      },
      "ph_p": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung? Dann mach bitte ein Foto oder Bildschirmfoto davon.",
       "next": "e_post"
      },
      "e_post": {
       "type": "end",
       "guess": "Mail bleibt im Postausgang hängen, Neustart half nicht: Größe des Anhangs, Absender-Einstellung oder Konto-Problem beim Anbieter"
      },
      "ph_err": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto der Fehlermeldung.",
       "next": "e_err"
      },
      "e_err": {
       "type": "end",
       "guess": "Beim Senden kommt eine Fehlermeldung: Meldung lesen (Foto), vermutlich Konto-Anmeldung oder Postfach voll"
      },
      "adr": {
       "type": "q",
       "key": "Adresse geprüft",
       "text": "Hast du die Adresse des Empfängers genau geprüft (Tippfehler)?",
       "options": [
        [
         "Ja",
         "ph_z"
        ],
        [
         "Nein",
         "t_adr"
        ]
       ],
       "skip": "t_adr"
      },
      "t_adr": {
       "type": "tip",
       "title": "Adresse und Ordner „Gesendet“ prüfen",
       "steps": [
        "Schau die Adresse genau an: ein Buchstabe oder Punkt zu viel oder zu wenig genügt, damit sie nicht ankommt.",
        "Öffne den Ordner „Gesendet“ und prüfe, ob die Mail dort steht.",
        "Schau im Posteingang, ob eine Antwort wie „nicht zustellbar“ gekommen ist.",
        "Frage den Empfänger auf anderem Weg (Telefon), ob er auch im Spam-Ordner nachgeschaut hat."
       ],
       "next": "ph_z"
      },
      "ph_z": {
       "type": "photo",
       "text": "Wenn eine Meldung wie „nicht zustellbar“ da ist, mach bitte ein Foto davon.",
       "next": "e_z"
      },
      "e_z": {
       "type": "end",
       "guess": "Mail wird gesendet, kommt aber nicht an: Empfänger-Adresse, Spam beim Empfänger oder abgelehnte Zustellung"
      }
     }
    },
    {
     "id": "outlook.anmeldung",
     "label": "Passwort wird immer wieder abgefragt oder Anmeldung klappt nicht",
     "icon": "🔑",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "kam"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "kam"
        ]
       ],
       "skip": "kam",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "kam": {
       "type": "q",
       "key": "Wann angefangen",
       "text": "Wie fing das an?",
       "options": [
        [
         "Plötzlich, ohne dass ich etwas getan habe",
         "t_pw1"
        ],
        [
         "Nachdem das Passwort geändert wurde",
         "t_pw2"
        ],
        [
         "Nach einem Update oder einem neuen Gerät",
         "t_pw1"
        ]
       ],
       "skip": "t_pw1",
       "hint": "Schreibe dein Passwort bitte nie in die Meldung."
      },
      "t_pw1": {
       "type": "tip",
       "title": "Passwort in Ruhe prüfen",
       "steps": [
        "Schau, ob die Feststelltaste (Großbuchstaben) an ist.",
        "Tippe das Passwort in Ruhe ein. Mit dem Auge-Symbol kannst du es dir ansehen.",
        "Starte Outlook neu (Windows: oben rechts das X, dann im Startmenü „Outlook“ eintippen). Am iPhone: Mail-App nach oben wegwischen und neu öffnen.",
        "Schreibe das Passwort nie in die Meldung an uns."
       ],
       "next": "web"
      },
      "t_pw2": {
       "type": "tip",
       "title": "Neues Passwort in Outlook eintragen",
       "steps": [
        "Am Windows-PC: Wenn Outlook nach dem Passwort fragt, gib das neue Passwort ein und setze ein Häkchen bei „Merken“.",
        "Am iPhone (Mail-App von Apple): Öffne Einstellungen › Mail › Accounts, tippe dein Konto an und gib das neue Passwort ein.",
        "Das neue Passwort muss auf jedem Gerät einmal neu eingegeben werden.",
        "Schreibe das Passwort nie in die Meldung an uns."
       ],
       "next": "web"
      },
      "web": {
       "type": "q",
       "key": "Browser geht",
       "text": "Klappt die Anmeldung im Browser (Webseite outlook.com oder office.com)?",
       "options": [
        [
         "Ja",
         "ph_w"
        ],
        [
         "Nein",
         "ph_n"
        ]
       ],
       "skip": "ph_n",
       "hint": "Das ist ein Gegentest: Wenn es im Browser geht, ist dein Passwort in Ordnung."
      },
      "ph_w": {
       "type": "photo",
       "text": "Fragt Outlook nach der Anmeldung? Dann mach bitte ein Foto oder Bildschirmfoto davon (ohne Passwort sichtbar).",
       "next": "e_w"
      },
      "e_w": {
       "type": "end",
       "guess": "Anmeldung klappt im Browser, aber nicht im Programm/in der App: Konto in Outlook neu verbinden oder Programm reparieren"
      },
      "ph_n": {
       "type": "photo",
       "text": "Kommt eine Meldung? Dann mach bitte ein Foto oder Bildschirmfoto davon (ohne Passwort sichtbar).",
       "next": "e_n"
      },
      "e_n": {
       "type": "end",
       "guess": "Anmeldung klappt auch im Browser nicht: Passwort falsch/vergessen, Konto gesperrt oder Zusatz-Bestätigung nötig"
      }
     }
    },
    {
     "id": "outlook.start",
     "label": "Outlook startet nicht oder stürzt ab",
     "icon": "💥",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "wann"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "wann"
        ]
       ],
       "skip": "wann",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "wann": {
       "type": "q",
       "key": "Was passiert",
       "text": "Was passiert genau?",
       "options": [
        [
         "Beim Anklicken passiert nichts",
         "t_warte"
        ],
        [
         "Es öffnet sich und schließt gleich wieder",
         "t_neu"
        ],
        [
         "Es hängt, nichts reagiert mehr",
         "t_hang"
        ],
        [
         "Eine Fehlermeldung kommt",
         "ph_f"
        ]
       ],
       "skip": "t_neu"
      },
      "t_warte": {
       "type": "tip",
       "title": "Kurz warten und noch einmal öffnen",
       "steps": [
        "Warte eine Minute. Outlook braucht manchmal lange.",
        "Klicke nur einmal auf das Symbol, nicht mehrmals.",
        "Windows: Schau in der Leiste unten, ob schon ein Outlook-Fenster da ist.",
        "iPhone: Wische die App nach oben weg und öffne sie neu."
       ],
       "next": "andere"
      },
      "t_neu": {
       "type": "tip",
       "title": "Neu starten",
       "steps": [
        "Windows 11: Klicke auf das Startmenü, dann auf den Ein/Aus-Knopf und „Neu starten“.",
        "iPhone 14 Pro Max: Halte die Seitentaste und eine Lautstärketaste gleichzeitig, wische den Regler zum Ausschalten, warte 30 Sekunden und halte die Seitentaste, bis das Apple-Zeichen erscheint.",
        "Öffne Outlook danach noch einmal."
       ],
       "next": "andere"
      },
      "t_hang": {
       "type": "tip",
       "title": "Geduld und sauberer Neustart",
       "steps": [
        "Warte 2 Minuten und klicke nicht wild herum.",
        "Windows 11: Startmenü, Ein/Aus-Knopf, „Neu starten“ (Computer nicht einfach ausstecken).",
        "iPhone: App nach oben wegwischen und neu öffnen. Wenn es hilft, das iPhone aus- und wieder einschalten.",
        "Prüfe unter Windows: Startmenü › Einstellungen › Windows Update. Am iPhone: Einstellungen › Allgemein › Softwareupdate."
       ],
       "next": "andere"
      },
      "andere": {
       "type": "q",
       "key": "Browser geht",
       "text": "Geht Outlook im Browser (Webseite outlook.com oder office.com)?",
       "options": [
        [
         "Ja",
         "chg"
        ],
        [
         "Nein",
         "chg"
        ]
       ],
       "skip": "chg",
       "hint": "Das ist ein Gegentest, damit wir wissen, ob es am Programm oder am Konto liegt."
      },
      "chg": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "ph_a"
        ],
        [
         "Ja, neues Gerät oder neues Passwort",
         "ph_a"
        ],
        [
         "Nein, nichts",
         "ph_a"
        ]
       ],
       "skip": "ph_a",
       "hint": "Zum Beispiel ein Windows-Update, ein iPhone-Update, ein neues Gerät oder ein geändertes Passwort."
      },
      "ph_a": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von allem, was Outlook anzeigt.",
       "next": "e_a"
      },
      "e_a": {
       "type": "end",
       "guess": "Outlook startet nicht oder stürzt ab, Neustart half nicht: Programm/App reparieren oder neu installieren, Update fehlt oder Konto-Datei defekt"
      },
      "ph_f": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto der Fehlermeldung.",
       "next": "e_f"
      },
      "e_f": {
       "type": "end",
       "guess": "Outlook zeigt beim Start eine Fehlermeldung: Meldung lesen (Foto), Ursache je nach Text"
      }
     }
    },
    {
     "id": "outlook.anhang",
     "label": "Anhang lässt sich nicht öffnen oder senden",
     "icon": "📎",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "was"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "was"
        ]
       ],
       "skip": "was",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "was": {
       "type": "q",
       "key": "Anhang-Problem",
       "text": "Was geht nicht?",
       "options": [
        [
         "Ich kann einen Anhang nicht öffnen",
         "oeffnen"
        ],
        [
         "Ich kann keinen Anhang anfügen oder senden",
         "senden"
        ]
       ],
       "skip": "oeffnen"
      },
      "oeffnen": {
       "type": "q",
       "key": "Anhang öffnen",
       "text": "Was passiert beim Öffnen?",
       "options": [
        [
         "Nichts passiert",
         "t_speichern"
        ],
        [
         "Eine Meldung kommt",
         "ph_m"
        ],
        [
         "Die Mail ist von jemand Fremdem",
         "fremd"
        ]
       ],
       "skip": "t_speichern",
       "hint": "WICHTIG: Öffne keine Anhänge von Fremden."
      },
      "t_speichern": {
       "type": "tip",
       "title": "Anhang speichern und dann öffnen",
       "steps": [
        "Am Windows-PC: Klicke den Anhang mit der rechten Maustaste an, wähle „Speichern unter“ und speichere ihn im Ordner „Downloads“. Öffne ihn dort mit Doppelklick.",
        "Am iPhone: Tippe den Anhang an und halte den Finger darauf, dann „Sichern“ oder „In Dateien sichern“. Öffne ihn danach in der App „Dateien“.",
        "Warte kurz, große Dateien brauchen etwas Zeit."
       ],
       "next": "typ"
      },
      "typ": {
       "type": "q",
       "key": "Dateiart",
       "text": "Was für eine Datei ist es?",
       "options": [
        [
         "Foto oder Bild",
         "ph_t"
        ],
        [
         "PDF",
         "ph_t"
        ],
        [
         "Word, Excel oder PowerPoint",
         "ph_t"
        ],
        [
         "Etwas anderes",
         "ph_t"
        ]
       ],
       "skip": "ph_t"
      },
      "ph_t": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto davon, was du siehst (Name der Datei mit Endung, z. B. „.pdf“).",
       "next": "e_t"
      },
      "e_t": {
       "type": "end",
       "guess": "Anhang lässt sich auch nach Speichern nicht öffnen: passendes Programm fehlt, Datei defekt oder Absender muss sie neu schicken"
      },
      "ph_m": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto der Meldung.",
       "next": "e_m"
      },
      "e_m": {
       "type": "end",
       "guess": "Beim Öffnen des Anhangs kommt eine Meldung: Meldung lesen (Foto), oft Schutzfunktion von Windows/Outlook"
      },
      "fremd": {
       "type": "q",
       "key": "Schon geöffnet",
       "text": "Hast du den Anhang schon geöffnet oder etwas darin angeklickt?",
       "options": [
        [
         "Ja",
         "ph_fj"
        ],
        [
         "Nein",
         "ph_fn"
        ]
       ],
       "skip": "ph_fj",
       "hint": "WICHTIG: Klicke nichts weiter an und gib nichts ein."
      },
      "ph_fn": {
       "type": "photo",
       "text": "Mach bitte ein Bildschirmfoto der Mail.",
       "next": "e_fn"
      },
      "e_fn": {
       "type": "end",
       "guess": "VERDACHT AUF BETRUG: Anhang von Fremdem nicht geöffnet, Mail bitte prüfen"
      },
      "ph_fj": {
       "type": "photo",
       "text": "Mach bitte ein Bildschirmfoto der Mail.",
       "next": "e_fj"
      },
      "e_fj": {
       "type": "end",
       "guess": "DRINGEND: Anhang von Fremdem geöffnet oder unsicher: sofort prüfen (Schadsoftware möglich), Passwörter ändern, Bank informieren",
       "urgent": true
      },
      "senden": {
       "type": "q",
       "key": "Anhängen",
       "text": "Was passiert beim Anfügen oder Senden?",
       "options": [
        [
         "Meldung: Datei ist zu groß",
         "t_gross"
        ],
        [
         "Ich finde den Knopf zum Anhängen nicht",
         "t_knopf"
        ],
        [
         "Etwas anderes",
         "ph_s"
        ]
       ],
       "skip": "ph_s"
      },
      "t_gross": {
       "type": "tip",
       "title": "Weniger oder kleinere Dateien",
       "steps": [
        "Schicke nur wenige Fotos pro Mail (2 bis 3).",
        "Schicke die Fotos nacheinander in mehreren Mails.",
        "Lösche nichts vom Original."
       ],
       "next": "ph_s"
      },
      "t_knopf": {
       "type": "tip",
       "title": "Knopf zum Anhängen finden",
       "steps": [
        "Windows (Outlook-App): Beim Schreiben oben auf „Einfügen“, dann „Datei anfügen“.",
        "iPhone (Mail-App von Apple): Tippe in den Text der Mail, dann auf den Pfeil über der Tastatur und „Foto oder Dokument hinzufügen“."
       ],
       "next": "ph_s"
      },
      "ph_s": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von dem, was du siehst.",
       "next": "e_s"
      },
      "e_s": {
       "type": "end",
       "guess": "Anhang lässt sich nicht anfügen oder senden: Dateigröße oder Bedienung, Anleitung oder Fernhilfe nötig"
      }
     }
    },
    {
     "id": "outlook.voll",
     "label": "Postfach voll",
     "icon": "🗄️",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "meld"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "meld"
        ]
       ],
       "skip": "meld",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "meld": {
       "type": "q",
       "key": "Was zu sehen ist",
       "text": "Was siehst du?",
       "options": [
        [
         "Meldung „Postfach voll“ oder „Speicher fast voll“",
         "t_nur"
        ],
        [
         "Neue Mails kommen nicht mehr an",
         "t_nur"
        ],
        [
         "Es wird langsamer, ich weiß nicht warum",
         "t_nur"
        ]
       ],
       "skip": "t_nur"
      },
      "t_nur": {
       "type": "tip",
       "title": "Nur nachschauen, nichts löschen",
       "steps": [
        "Öffne deine Mails im Browser (outlook.com oder office.com) und schau, ob dort eine Meldung zum Speicher steht.",
        "Lösche bitte nichts, bevor wir es zusammen angesehen haben.",
        "Schreibe uns, wenn du die Meldung gelesen hast (Foto der Meldung genügt)."
       ],
       "next": "seit"
      },
      "seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann kommt die Meldung?",
       "options": [
        [
         "Heute zum ersten Mal",
         "anh"
        ],
        [
         "Schon länger, ich habe sie weggeklickt",
         "anh"
        ]
       ],
       "skip": "anh"
      },
      "anh": {
       "type": "q",
       "key": "Viele Anhänge",
       "text": "Hast du viele Mails mit großen Anhängen (Fotos, Videos)?",
       "options": [
        [
         "Ja",
         "ph_v"
        ],
        [
         "Nein",
         "ph_v"
        ]
       ],
       "skip": "ph_v"
      },
      "ph_v": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto der Meldung.",
       "next": "e_v"
      },
      "e_v": {
       "type": "end",
       "guess": "Postfach ist voll oder fast voll: Speicher erweitern oder gemeinsam aufräumen (Mama soll nichts selbst löschen)"
      }
     }
    },
    {
     "id": "outlook.weg",
     "label": "Mails sind weg, falsch einsortiert oder im Spam",
     "icon": "🔎",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "was"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "was"
        ]
       ],
       "skip": "was",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "was": {
       "type": "q",
       "key": "Mail-Problem",
       "text": "Was ist passiert?",
       "options": [
        [
         "Eine Mail fehlt",
         "t_suche"
        ],
        [
         "Gute Mails landen im Spam",
         "t_spam"
        ],
        [
         "Viele Mails oder ein ganzer Ordner sind weg",
         "viele"
        ]
       ],
       "skip": "t_suche"
      },
      "t_suche": {
       "type": "tip",
       "title": "Suchen und in Ordnern nachsehen",
       "steps": [
        "Tippe oben ins Suchfeld den Namen des Absenders oder ein Wort aus der Mail.",
        "Schau im Ordner „Junk-E-Mail“ (Spam) nach.",
        "Schau im Ordner „Gelöschte Elemente“ nach. Nur ansehen, nichts endgültig löschen.",
        "Wenn du die Mail findest: Ziehe sie zurück in den Posteingang."
       ],
       "next": "gef"
      },
      "gef": {
       "type": "q",
       "key": "Mail gefunden",
       "text": "Hast du die Mail gefunden?",
       "options": [
        [
         "Ja",
         "e_gef"
        ],
        [
         "Nein",
         "web"
        ]
       ],
       "skip": "web"
      },
      "e_gef": {
       "type": "end",
       "guess": "Mail war im Spam oder bei „Gelöschte Elemente“ oder falsch einsortiert: Regel/Filter oder Absender freigeben"
      },
      "web": {
       "type": "q",
       "key": "Im Browser",
       "text": "Fehlt die Mail auch im Browser (outlook.com oder office.com)?",
       "options": [
        [
         "Ja",
         "ph_b"
        ],
        [
         "Nein",
         "ph_p"
        ]
       ],
       "skip": "ph_b"
      },
      "ph_b": {
       "type": "photo",
       "text": "Mach bitte ein Bildschirmfoto vom Postfach im Browser.",
       "next": "e_b"
      },
      "e_b": {
       "type": "end",
       "guess": "Mail fehlt überall: kam evtl. nie an, wurde gelöscht oder von einer Regel verschoben"
      },
      "ph_p": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von Outlook auf diesem Gerät.",
       "next": "e_p"
      },
      "e_p": {
       "type": "end",
       "guess": "Mail ist im Browser da, im Programm/in der App nicht: Synchronisierung auf diesem Gerät prüfen"
      },
      "t_spam": {
       "type": "tip",
       "title": "Mail aus dem Spam retten",
       "steps": [
        "Öffne den Ordner „Junk-E-Mail“ (Spam).",
        "Tippe oder klicke die gute Mail an und wähle „Kein Junk“ oder „Nicht Spam“.",
        "Dann landet sie wieder im Posteingang."
       ],
       "next": "viele_abs"
      },
      "viele_abs": {
       "type": "q",
       "key": "Viele Absender",
       "text": "Passiert das bei vielen verschiedenen Absendern?",
       "options": [
        [
         "Ja",
         "ph_s"
        ],
        [
         "Nein",
         "ph_s"
        ]
       ],
       "skip": "ph_s"
      },
      "ph_s": {
       "type": "photo",
       "text": "Mach bitte ein Bildschirmfoto vom Spam-Ordner.",
       "next": "e_s"
      },
      "e_s": {
       "type": "end",
       "guess": "Gute Mails landen im Spam: Absender freigeben, Spam-Filter oder Regel anpassen"
      },
      "viele": {
       "type": "q",
       "key": "Papierkorb",
       "text": "Siehst du die Mails im Ordner „Gelöschte Elemente“?",
       "options": [
        [
         "Ja",
         "ph_g"
        ],
        [
         "Nein",
         "ph_g"
        ]
       ],
       "skip": "ph_g",
       "hint": "Nur ansehen. Bitte nichts endgültig löschen."
      },
      "ph_g": {
       "type": "photo",
       "text": "Mach bitte ein Bildschirmfoto der Ordnerliste links.",
       "next": "e_g"
      },
      "e_g": {
       "type": "end",
       "guess": "Viele Mails oder ein Ordner fehlen: Wiederherstellung prüfen (Gelöschte Elemente / Wiederherstellung im Browser), Mama soll nichts weiter löschen"
      }
     }
    },
    {
     "id": "outlook.verdacht",
     "label": "Verdächtige Mail erhalten oder darauf geklickt",
     "icon": "🚨",
     "start": "art",
     "nodes": {
      "art": {
       "type": "q",
       "key": "Auffälligkeit",
       "text": "Was ist an der Mail komisch?",
       "options": [
        [
         "Ich soll auf einen Link klicken",
         "geklickt"
        ],
        [
         "Es hängt eine Datei an",
         "geklickt"
        ],
        [
         "Sie will mein Passwort, Kontodaten oder einen Code",
         "geklickt"
        ],
        [
         "Angeblich von Bank, Post, Paketdienst oder Microsoft",
         "geklickt"
        ]
       ],
       "skip": "geklickt",
       "hint": "WICHTIG: Klicke auf keinen Link, öffne keinen Anhang und antworte nicht."
      },
      "geklickt": {
       "type": "q",
       "key": "Geklickt oder eingegeben",
       "text": "Hast du auf einen Link geklickt, einen Anhang geöffnet, geantwortet oder etwas eingegeben (Passwort, Kontodaten, Code)?",
       "options": [
        [
         "Ja",
         "ph_j"
        ],
        [
         "Nein",
         "bek"
        ]
       ],
       "skip": "ph_j",
       "hint": "Sei ehrlich, es ist nicht schlimm. Je schneller wir es wissen, desto besser können wir helfen."
      },
      "bek": {
       "type": "q",
       "key": "Absender bekannt",
       "text": "Kennst du den Absender?",
       "options": [
        [
         "Ja, aber die Mail wirkt komisch",
         "ph_n"
        ],
        [
         "Nein, völlig fremd",
         "ph_n"
        ]
       ],
       "skip": "ph_n"
      },
      "ph_n": {
       "type": "photo",
       "text": "Mach bitte ein Bildschirmfoto der Mail (nicht weiterleiten).",
       "next": "e_n"
      },
      "e_n": {
       "type": "end",
       "guess": "VERDACHT AUF BETRUG: Mail bitte prüfen, nichts angeklickt oder weitergegeben, nicht antworten"
      },
      "ph_j": {
       "type": "photo",
       "text": "Mach bitte ein Bildschirmfoto der Mail (nicht weiterleiten).",
       "next": "e_j"
      },
      "e_j": {
       "type": "end",
       "guess": "DRINGEND: Betrugsverdacht, Mama hat geklickt, geantwortet, Anhang geöffnet oder Daten eingegeben (oder ist unsicher): sofort Passwörter ändern, Bank informieren",
       "urgent": true
      }
     }
    },
    {
     "id": "outlook.kalender",
     "label": "Kalender, Termine oder Kontakte",
     "icon": "📅",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "was"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "was"
        ]
       ],
       "skip": "was",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "was": {
       "type": "q",
       "key": "Kalender-Problem",
       "text": "Was geht nicht?",
       "options": [
        [
         "Ein Termin fehlt",
         "gerat"
        ],
        [
         "Die Erinnerung kommt nicht",
         "t_erin"
        ],
        [
         "Ein Kontakt fehlt",
         "gerat"
        ],
        [
         "Termin anlegen oder ändern geht nicht",
         "ph_a"
        ]
       ],
       "skip": "gerat"
      },
      "gerat": {
       "type": "q",
       "key": "Anderes Gerät",
       "text": "Siehst du den Termin oder Kontakt auf einem anderen Gerät oder im Browser?",
       "options": [
        [
         "Ja",
         "t_sync"
        ],
        [
         "Nein",
         "ph_f"
        ]
       ],
       "skip": "ph_f"
      },
      "t_sync": {
       "type": "tip",
       "title": "Aktualisieren",
       "steps": [
        "Windows: Klicke in der Outlook-App oben auf „Senden/Empfangen“.",
        "iPhone: Öffne die App „Kalender“, tippe unten auf „Kalender“ und ziehe die Liste nach unten. Prüfe unter Einstellungen › Kalender › Accounts, dass dein Konto dort steht.",
        "Schließe die App ganz und öffne sie neu."
       ],
       "next": "ph_s"
      },
      "ph_s": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto des Kalenders oder der Kontakte.",
       "next": "e_s"
      },
      "e_s": {
       "type": "end",
       "guess": "Termin/Kontakt ist auf einem Gerät da, auf diesem nicht: Synchronisierung auf diesem Gerät prüfen"
      },
      "ph_f": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von dem, was du siehst.",
       "next": "e_f"
      },
      "e_f": {
       "type": "end",
       "guess": "Termin oder Kontakt fehlt überall: wurde nie gespeichert, gelöscht oder liegt in einem anderen Konto"
      },
      "t_erin": {
       "type": "tip",
       "title": "Mitteilungen prüfen",
       "steps": [
        "iPhone 14 Pro Max: Öffne Einstellungen › Mitteilungen › Mail (bzw. Kalender) und schalte „Mitteilungen erlauben“ ein.",
        "Prüfe, dass der Lautlos-Schalter (links am iPhone) nicht auf orange steht und „Nicht stören“ aus ist.",
        "Windows 11: Klicke rechts unten auf das Datum, schau, ob „Nicht stören“ aus ist."
       ],
       "next": "ton"
      },
      "ton": {
       "type": "q",
       "key": "Andere Töne kommen an",
       "text": "Kommen andere Töne und Meldungen (zum Beispiel WhatsApp) an?",
       "options": [
        [
         "Ja",
         "ph_e"
        ],
        [
         "Nein",
         "ph_e"
        ]
       ],
       "skip": "ph_e"
      },
      "ph_e": {
       "type": "photo",
       "text": "Wenn du magst: Mach ein Foto oder Bildschirmfoto der Einstellungen.",
       "next": "e_e"
      },
      "e_e": {
       "type": "end",
       "guess": "Erinnerungen kommen nicht an: Mitteilungs-Einstellung oder Nicht-stören/Lautlos prüfen, evtl. Outlook-Einstellung"
      },
      "ph_a": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von dem, wo du nicht weiterkommst.",
       "next": "e_a"
      },
      "e_a": {
       "type": "end",
       "guess": "Termin anlegen oder ändern geht nicht: Bedienung oder Berechtigung (Kalender nur lesbar), Anleitung nötig"
      }
     }
    },
    {
     "id": "outlook.hilfe",
     "label": "Signatur, Aussehen oder „Wie geht das?“",
     "icon": "🙋",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "was"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "was"
        ]
       ],
       "skip": "was",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "was": {
       "type": "q",
       "key": "Thema",
       "text": "Worum geht es?",
       "options": [
        [
         "Signatur (Text unter meinen Mails)",
         "wie"
        ],
        [
         "Aussehen (Schrift größer, Farben)",
         "t_gross"
        ],
        [
         "Eine Frage: Wie mache ich …?",
         "wie"
        ]
       ],
       "skip": "wie"
      },
      "t_gross": {
       "type": "tip",
       "title": "Schrift größer machen",
       "steps": [
        "Windows 11: Halte die Strg-Taste gedrückt und drehe am Mausrad nach vorne, oder tippe auf „+“, bis die Schrift groß genug ist.",
        "Browser: Strg-Taste gedrückt halten und auf „+“ tippen.",
        "iPhone 14 Pro Max: Einstellungen › Anzeige & Helligkeit › Textgröße, den Regler nach rechts schieben."
       ],
       "next": "wie"
      },
      "wie": {
       "type": "q",
       "key": "Erklären oder erledigen",
       "text": "Möchtest du es erklärt bekommen oder soll es jemand für dich machen?",
       "options": [
        [
         "Bitte erklärt es mir",
         "ph_f"
        ],
        [
         "Bitte macht es für mich",
         "ph_f"
        ]
       ],
       "skip": "ph_f"
      },
      "ph_f": {
       "type": "photo",
       "text": "Wenn du magst: Mach ein Foto oder Bildschirmfoto von dem, wo du nicht weiterkommst.",
       "next": "e_f"
      },
      "e_f": {
       "type": "end",
       "guess": "Anwenderfrage zu Outlook (Signatur, Aussehen oder Bedienung), keine Störung: Erklärung oder Fernhilfe"
      }
     }
    },
    {
     "id": "outlook.anderes",
     "label": "Anderes",
     "icon": "➕",
     "start": "o_which",
     "nodes": {
      "o_which": {
       "type": "q",
       "key": "Gerät",
       "text": "An welchem Gerät hast du das Problem?",
       "options": [
        [
         "Windows-PC (Outlook-App)",
         "seit"
        ],
        [
         "iPhone (Mail-App von Apple)",
         "seit"
        ]
       ],
       "skip": "seit",
       "hint": "Windows-PC: das Programm „Outlook“ mit dem blauen „O“-Symbol. iPhone: die Mail-App von Apple, ein blauer Umschlag auf weißem Grund. Betrifft es beides, wähle das Gerät, an dem es gerade passiert."
      },
      "seit": {
       "type": "q",
       "key": "Anderes Problem",
       "text": "Wie zeigt sich das Problem?",
       "options": [
        [
         "Es geht nicht mehr, wie es soll",
         "a_seit"
        ],
        [
         "Es sieht anders aus als früher",
         "a_seit"
        ]
       ],
       "skip": "a_seit"
      },
      "a_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "a_aend"
        ],
        [
         "Seit ein paar Tagen",
         "a_aend"
        ],
        [
         "Schon länger",
         "a_aend"
        ]
       ],
       "skip": "a_aend"
      },
      "a_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "a_ph"
        ],
        [
         "Ja, ein Stromausfall",
         "a_ph"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "a_ph"
        ],
        [
         "Nein, nichts",
         "a_ph"
        ]
       ],
       "skip": "a_ph",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "a_ph": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "a_e"
      },
      "a_e": {
       "type": "end",
       "guess": "Anderes Outlook-Problem: Eingrenzung unklar, bitte die Beschreibung lesen"
      }
     }
    }
   ]
  },
  "office": {
   "subs": [
    {
     "id": "office.start",
     "label": "Programm startet nicht oder stürzt ab",
     "icon": "💥",
     "start": "prog",
     "nodes": {
      "prog": {
       "type": "q",
       "key": "Programm",
       "text": "In welchem Programm passiert es?",
       "options": [
        [
         "Word",
         "was"
        ],
        [
         "Excel",
         "was"
        ],
        [
         "PowerPoint",
         "was"
        ],
        [
         "OneNote oder anderes Office-Programm",
         "was"
        ]
       ],
       "skip": "was",
       "hint": "Word ist das blaue „W“, Excel das grüne „X“, PowerPoint das orange „P“."
      },
      "was": {
       "type": "q",
       "key": "Was passiert",
       "text": "Was passiert genau?",
       "options": [
        [
         "Beim Anklicken passiert nichts",
         "alle"
        ],
        [
         "Es öffnet sich und schließt gleich wieder",
         "alle"
        ],
        [
         "Es hängt, nichts reagiert mehr",
         "alle"
        ],
        [
         "Eine Fehlermeldung kommt",
         "ph_f"
        ]
       ],
       "skip": "alle"
      },
      "alle": {
       "type": "q",
       "key": "Nur ein Programm",
       "text": "Passiert es nur in diesem Programm oder in allen Office-Programmen?",
       "options": [
        [
         "Nur in diesem Programm",
         "t_neu"
        ],
        [
         "In allen Office-Programmen",
         "t_neu"
        ]
       ],
       "skip": "t_neu"
      },
      "t_neu": {
       "type": "tip",
       "title": "Programm und PC neu starten",
       "steps": [
        "Warte eine Minute, dann klicke nur einmal auf das Symbol.",
        "Speichere offene Arbeit anderer Programme und starte den PC neu: Startmenü, Ein/Aus-Knopf, „Neu starten“.",
        "Prüfe unter Start › Einstellungen › Windows Update, ob ein Update bereitsteht, und lass es laufen.",
        "Repariere oder installiere nichts selbst, das machen wir bei Bedarf gemeinsam."
       ],
       "next": "chg"
      },
      "chg": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Windows-Update",
         "ph_a"
        ],
        [
         "Ja, etwas installiert oder neu eingerichtet",
         "ph_a"
        ],
        [
         "Nein, nichts",
         "ph_a"
        ]
       ],
       "skip": "ph_a"
      },
      "ph_a": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von allem, was du siehst.",
       "next": "e_a"
      },
      "e_a": {
       "type": "end",
       "guess": "Office-Programm startet nicht oder stürzt ab, Neustart half nicht: Programm-Installation, Update oder Konto/Lizenz prüfen (Fernhilfe)"
      },
      "ph_f": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto der Fehlermeldung.",
       "next": "e_f"
      },
      "e_f": {
       "type": "end",
       "guess": "Office-Programm zeigt beim Start eine Fehlermeldung: Meldung lesen (Foto), Ursache je nach Text"
      }
     }
    },
    {
     "id": "office.datei",
     "label": "Datei lässt sich nicht öffnen oder speichern",
     "icon": "📁",
     "start": "prog",
     "nodes": {
      "prog": {
       "type": "q",
       "key": "Programm",
       "text": "In welchem Programm passiert es?",
       "options": [
        [
         "Word",
         "was"
        ],
        [
         "Excel",
         "was"
        ],
        [
         "PowerPoint",
         "was"
        ],
        [
         "OneNote oder anderes Office-Programm",
         "was"
        ]
       ],
       "skip": "was",
       "hint": "Word ist das blaue „W“, Excel das grüne „X“, PowerPoint das orange „P“."
      },
      "was": {
       "type": "q",
       "key": "Datei-Problem",
       "text": "Was geht nicht?",
       "options": [
        [
         "Datei lässt sich nicht öffnen",
         "jede"
        ],
        [
         "Datei lässt sich nicht speichern",
         "jede"
        ],
        [
         "Meldung „Datei ist gesperrt“",
         "t_gesperrt"
        ],
        [
         "Änderungen wurden nicht gespeichert",
         "t_nicht"
        ]
       ],
       "skip": "jede"
      },
      "jede": {
       "type": "q",
       "key": "Nur diese Datei",
       "text": "Geht es bei anderen Dateien normal?",
       "options": [
        [
         "Ja, nur diese Datei macht Probleme",
         "t_datei"
        ],
        [
         "Nein, keine Datei geht",
         "t_alle"
        ]
       ],
       "skip": "t_datei"
      },
      "t_datei": {
       "type": "tip",
       "title": "Datei an anderer Stelle speichern",
       "steps": [
        "Öffne die Datei, wenn möglich, und wähle Datei › Speichern unter. Gib einen neuen Namen und den Ordner „Dokumente“ an.",
        "Prüfe, ob die Datei vielleicht noch in einem anderen Fenster geöffnet ist, und schließe die doppelten Fenster.",
        "Lösche die Datei nicht und schiebe sie nicht in den Papierkorb."
       ],
       "next": "ph_d"
      },
      "t_alle": {
       "type": "tip",
       "title": "Programm schließen und PC neu starten",
       "steps": [
        "Schließe alle Office-Fenster.",
        "Starte den PC neu: Startmenü, Ein/Aus-Knopf, „Neu starten“.",
        "Versuche es mit einer Datei, die sonst funktioniert."
       ],
       "next": "ph_d"
      },
      "t_gesperrt": {
       "type": "tip",
       "title": "Datei ist gesperrt",
       "steps": [
        "Das heißt: die Datei ist noch irgendwo geöffnet, zum Beispiel in einem anderen Fenster oder auf einem anderen Gerät.",
        "Schließe alle Office-Fenster und versuche es noch einmal.",
        "Wenn es weiter nicht geht: Speichere über Datei › Speichern unter eine Kopie mit neuem Namen.",
        "Lösche nichts."
       ],
       "next": "ph_d"
      },
      "t_nicht": {
       "type": "tip",
       "title": "Arbeit sichern",
       "steps": [
        "Schließe das Programm noch nicht, wenn es noch offen ist.",
        "Wähle Datei › Speichern unter und speichere unter neuem Namen im Ordner „Dokumente“.",
        "Wenn das Programm schon zu ist: Öffne es neu, links erscheint oft ein Bereich „Dokumentwiederherstellung“. Wähle dort die neueste Datei.",
        "Lösche nichts."
       ],
       "next": "ph_d"
      },
      "ph_d": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto der Meldung oder des Fensters, in dem du nicht weiterkommst.",
       "next": "e_d"
      },
      "e_d": {
       "type": "end",
       "guess": "Datei lässt sich nicht öffnen/speichern oder ist gesperrt: Dateiort, Rechte oder Schutzfunktion prüfen, Datei nicht löschen"
      }
     }
    },
    {
     "id": "office.weg",
     "label": "Dokument ist weg oder falsche Version",
     "icon": "🔍",
     "start": "prog",
     "nodes": {
      "prog": {
       "type": "q",
       "key": "Programm",
       "text": "In welchem Programm passiert es?",
       "options": [
        [
         "Word",
         "was"
        ],
        [
         "Excel",
         "was"
        ],
        [
         "PowerPoint",
         "was"
        ],
        [
         "OneNote oder anderes Office-Programm",
         "was"
        ]
       ],
       "skip": "was",
       "hint": "Word ist das blaue „W“, Excel das grüne „X“, PowerPoint das orange „P“."
      },
      "was": {
       "type": "q",
       "key": "Dokument-Problem",
       "text": "Was ist passiert?",
       "options": [
        [
         "Ich finde das Dokument nicht mehr",
         "t_suche"
        ],
        [
         "Ich sehe eine alte Version",
         "t_alt"
        ],
        [
         "Nach einem Absturz fehlt meine Arbeit",
         "t_nicht"
        ]
       ],
       "skip": "t_suche"
      },
      "t_suche": {
       "type": "tip",
       "title": "Dokument suchen",
       "steps": [
        "Öffne das Programm und klicke auf Datei › Öffnen. Schau unter „Zuletzt verwendet“ nach.",
        "Tippe im Startmenü einen Teil des Dateinamens ein.",
        "Schau in den Ordnern „Dokumente“, „Downloads“ und „Desktop“, und falls vorhanden in „OneDrive“.",
        "Lösche nichts und verschiebe nichts, nur nachschauen."
       ],
       "next": "gef"
      },
      "t_alt": {
       "type": "tip",
       "title": "Auf neuere Version prüfen",
       "steps": [
        "Schau, ob es die Datei mehrfach gibt, zum Beispiel mit „Kopie“ im Namen oder in OneDrive.",
        "Datei › Öffnen › „Zuletzt verwendet“ zeigt oft das Änderungsdatum.",
        "Wenn die Datei in OneDrive liegt: Warte kurz, bis das Wolken-Symbol unten rechts fertig synchronisiert hat.",
        "Überschreibe und lösche nichts."
       ],
       "next": "gef"
      },
      "t_nicht": {
       "type": "tip",
       "title": "Wiederherstellung ansehen",
       "steps": [
        "Öffne das Programm neu. Links erscheint manchmal „Dokumentwiederherstellung“. Wähle die neueste Datei und speichere sie unter neuem Namen.",
        "Wenn nichts erscheint: Datei › Öffnen › „Zuletzt verwendet“ ansehen.",
        "Lösche nichts."
       ],
       "next": "gef"
      },
      "gef": {
       "type": "q",
       "key": "Dokument gefunden",
       "text": "Hast du das Dokument gefunden?",
       "options": [
        [
         "Ja",
         "e_gef"
        ],
        [
         "Nein",
         "alle"
        ]
       ],
       "skip": "alle"
      },
      "e_gef": {
       "type": "end",
       "guess": "Dokument wieder da: war nur woanders gespeichert oder in Wiederherstellung"
      },
      "alle": {
       "type": "q",
       "key": "Nur ein Programm",
       "text": "Passiert es nur in diesem Programm oder in allen Office-Programmen?",
       "options": [
        [
         "Nur in diesem Programm",
         "ph_w"
        ],
        [
         "In allen Office-Programmen",
         "ph_w"
        ]
       ],
       "skip": "ph_w"
      },
      "ph_w": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto der Ordner, in denen du gesucht hast.",
       "next": "e_w"
      },
      "e_w": {
       "type": "end",
       "guess": "Dokument bleibt verschwunden oder alt: Suche im Papierkorb, OneDrive-Versionen oder Sicherung nötig (gemeinsam, nichts selbst löschen)"
      }
     }
    },
    {
     "id": "office.lizenz",
     "label": "Anmeldung oder Lizenz-Hinweis",
     "icon": "🔑",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Hinweis",
       "text": "Was für einen Hinweis siehst du?",
       "options": [
        [
         "Es fragt nach Konto oder Anmeldung",
         "pop"
        ],
        [
         "„Produkt nicht aktiviert“ oder gelbe oder rote Leiste",
         "pop"
        ],
        [
         "Ein Fenster mit Telefonnummer oder Warnung",
         "pop"
        ]
       ],
       "skip": "pop"
      },
      "pop": {
       "type": "q",
       "key": "Anruf oder Pop-up",
       "text": "Wurdest du angerufen oder kam der Hinweis über eine Mail oder eine Internetseite mit Telefonnummer?",
       "options": [
        [
         "Ja",
         "ph_j"
        ],
        [
         "Nein, nur im Programm",
         "alle"
        ]
       ],
       "skip": "alle",
       "hint": "WICHTIG: Microsoft ruft nie an. Rufe keine Nummer an, die in einem Fenster steht."
      },
      "ph_j": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto des Hinweises (nicht anrufen, nichts anklicken).",
       "next": "e_j"
      },
      "e_j": {
       "type": "end",
       "guess": "DRINGEND: Verdacht auf Betrug (falscher Microsoft-Support): Hinweis mit Telefonnummer oder Anruf. Nichts anklicken, keine Daten nennen, Computer prüfen",
       "urgent": true
      },
      "alle": {
       "type": "q",
       "key": "Nur ein Programm",
       "text": "Passiert es nur in diesem Programm oder in allen Office-Programmen?",
       "options": [
        [
         "Nur in diesem Programm",
         "t_hin"
        ],
        [
         "In allen Office-Programmen",
         "t_hin"
        ]
       ],
       "skip": "t_hin"
      },
      "t_hin": {
       "type": "tip",
       "title": "Hinweis nur ansehen",
       "steps": [
        "Gib nichts ein, was du nicht kennst. Konto-Fenster sind in Ordnung, wenn du das Konto kennst.",
        "Schließe das Programm und öffne es neu.",
        "Starte den PC neu: Startmenü, Ein/Aus-Knopf, „Neu starten“.",
        "Schreibe dein Passwort bitte nie in die Meldung an uns."
       ],
       "next": "ph_h"
      },
      "ph_h": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto des Hinweises (ohne Passwort sichtbar).",
       "next": "e_h"
      },
      "e_h": {
       "type": "end",
       "guess": "Office zeigt Anmelde- oder Lizenz-Hinweis: Konto neu anmelden oder Lizenz prüfen (Fernhilfe)"
      }
     }
    },
    {
     "id": "office.drucken",
     "label": "Drucken aus Word oder Excel klappt nicht",
     "icon": "🖨️",
     "start": "prog",
     "nodes": {
      "prog": {
       "type": "q",
       "key": "Programm",
       "text": "In welchem Programm passiert es?",
       "options": [
        [
         "Word",
         "geht"
        ],
        [
         "Excel",
         "geht"
        ],
        [
         "PowerPoint",
         "geht"
        ],
        [
         "OneNote oder anderes Office-Programm",
         "geht"
        ]
       ],
       "skip": "geht",
       "hint": "Word ist das blaue „W“, Excel das grüne „X“, PowerPoint das orange „P“."
      },
      "geht": {
       "type": "q",
       "key": "Druckt sonst",
       "text": "Druckt dein HP-Drucker aus anderen Programmen (zum Beispiel Foto oder Internetseite)?",
       "options": [
        [
         "Ja",
         "t_wahl"
        ],
        [
         "Nein",
         "e_dr"
        ]
       ],
       "skip": "t_wahl"
      },
      "e_dr": {
       "type": "end",
       "guess": "Drucken geht auch sonst nicht: Problem liegt beim Drucker, bitte Weg „Drucker › Druckt nicht“ nutzen"
      },
      "t_wahl": {
       "type": "tip",
       "title": "Richtigen Drucker auswählen",
       "steps": [
        "Klicke in Word oder Excel auf Datei › Drucken.",
        "Prüfe oben, dass dein HP-Drucker ausgewählt ist und nicht „Microsoft Print to PDF“ oder „An OneNote senden“.",
        "Prüfe, dass der Drucker eingeschaltet ist und das WLAN-Symbol ruhig leuchtet.",
        "Klicke dann auf „Drucken“."
       ],
       "next": "alle"
      },
      "alle": {
       "type": "q",
       "key": "Nur ein Programm",
       "text": "Passiert es nur in diesem Programm oder in allen Office-Programmen?",
       "options": [
        [
         "Nur in diesem Programm",
         "ph_d"
        ],
        [
         "In allen Office-Programmen",
         "ph_d"
        ]
       ],
       "skip": "ph_d"
      },
      "ph_d": {
       "type": "photo",
       "text": "Kommt eine Fehlermeldung, oder steht beim Drucker „Offline“? Dann mach bitte ein Foto oder Bildschirmfoto davon.",
       "next": "e_d"
      },
      "e_d": {
       "type": "end",
       "guess": "Drucken aus Office klappt nicht: falscher Drucker ausgewählt oder Drucker offline (siehe Drucker-Weg)"
      }
     }
    },
    {
     "id": "office.hilfe",
     "label": "Wie geht das? (Formatieren, Tabelle, Seitenzahlen)",
     "icon": "🙋",
     "start": "prog",
     "nodes": {
      "prog": {
       "type": "q",
       "key": "Programm",
       "text": "In welchem Programm passiert es?",
       "options": [
        [
         "Word",
         "was"
        ],
        [
         "Excel",
         "was"
        ],
        [
         "PowerPoint",
         "was"
        ],
        [
         "OneNote oder anderes Office-Programm",
         "was"
        ]
       ],
       "skip": "was",
       "hint": "Word ist das blaue „W“, Excel das grüne „X“, PowerPoint das orange „P“."
      },
      "was": {
       "type": "q",
       "key": "Thema",
       "text": "Wobei brauchst du Hilfe?",
       "options": [
        [
         "Seitenzahlen einfügen",
         "t_sz"
        ],
        [
         "Tabelle einfügen",
         "t_tab"
        ],
        [
         "Schrift oder Aussehen ändern",
         "t_fmt"
        ],
        [
         "Etwas anderes",
         "wie"
        ]
       ],
       "skip": "wie"
      },
      "t_sz": {
       "type": "tip",
       "title": "Seitenzahlen in Word",
       "steps": [
        "Klicke oben auf „Einfügen“.",
        "Klicke auf „Seitenzahl“.",
        "Wähle „Seitenende“ und eine Vorlage aus."
       ],
       "next": "wie"
      },
      "t_tab": {
       "type": "tip",
       "title": "Tabelle in Word",
       "steps": [
        "Klicke oben auf „Einfügen“.",
        "Klicke auf „Tabelle“.",
        "Ziehe mit der Maus über so viele Kästchen, wie Spalten und Zeilen nötig sind."
       ],
       "next": "wie"
      },
      "t_fmt": {
       "type": "tip",
       "title": "Schrift ändern",
       "steps": [
        "Markiere mit der Maus den Text, den du ändern möchtest.",
        "Klicke oben auf „Start“.",
        "Dort stellst du Schriftart, Größe, Fett und Farbe ein."
       ],
       "next": "wie"
      },
      "wie": {
       "type": "q",
       "key": "Erklären oder erledigen",
       "text": "Möchtest du es erklärt bekommen oder soll es jemand für dich machen?",
       "options": [
        [
         "Bitte erklärt es mir",
         "ph_f"
        ],
        [
         "Bitte macht es für mich",
         "ph_f"
        ]
       ],
       "skip": "ph_f"
      },
      "ph_f": {
       "type": "photo",
       "text": "Wenn du magst: Mach ein Bildschirmfoto von dem, wo du nicht weiterkommst.",
       "next": "e_f"
      },
      "e_f": {
       "type": "end",
       "guess": "Anwenderfrage zu Word, Excel oder PowerPoint, keine Störung: Erklärung oder Fernhilfe"
      }
     }
    },
    {
     "id": "office.anderes",
     "label": "Anderes",
     "icon": "➕",
     "start": "prog",
     "nodes": {
      "prog": {
       "type": "q",
       "key": "Programm",
       "text": "In welchem Programm passiert es?",
       "options": [
        [
         "Word",
         "seit"
        ],
        [
         "Excel",
         "seit"
        ],
        [
         "PowerPoint",
         "seit"
        ],
        [
         "OneNote oder anderes Office-Programm",
         "seit"
        ]
       ],
       "skip": "seit",
       "hint": "Word ist das blaue „W“, Excel das grüne „X“, PowerPoint das orange „P“."
      },
      "seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "aend"
        ],
        [
         "Seit ein paar Tagen",
         "aend"
        ],
        [
         "Schon länger",
         "aend"
        ]
       ],
       "skip": "aend"
      },
      "aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "a_ph"
        ],
        [
         "Ja, ein Stromausfall",
         "a_ph"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "a_ph"
        ],
        [
         "Nein, nichts",
         "a_ph"
        ]
       ],
       "skip": "a_ph",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "a_ph": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "a_e"
      },
      "a_e": {
       "type": "end",
       "guess": "Anderes Office-Problem: Eingrenzung unklar, bitte die Beschreibung lesen"
      }
     }
    }
   ]
  },
  "fernhilfe": {
   "subs": [
    {
     "id": "fernhilfe.bitte",
     "label": "Bitte per Fernzugriff helfen",
     "icon": "🖥️",
     "start": "wobei",
     "nodes": {
      "wobei": {
       "type": "q",
       "key": "Wobei Hilfe",
       "text": "Wobei möchtest du Hilfe?",
       "options": [
        [
         "Etwas am PC funktioniert nicht",
         "net"
        ],
        [
         "Ich möchte etwas erklärt bekommen",
         "net"
        ],
        [
         "Etwas einrichten oder installieren",
         "net"
        ]
       ],
       "skip": "net",
       "hint": "WICHTIG: Gib ID, Passwort oder Zugriff NIEMALS an Fremde, auch nicht, wenn jemand anruft und sich als Microsoft oder Support ausgibt. Dein Sohn oder deine Tochter braucht von dir nichts davon."
      },
      "net": {
       "type": "q",
       "key": "Internet geht",
       "text": "Geht das Internet am PC (öffnet sich zum Beispiel eine Nachrichtenseite)?",
       "options": [
        [
         "Ja",
         "wann"
        ],
        [
         "Nein",
         "e_net"
        ]
       ],
       "skip": "wann"
      },
      "e_net": {
       "type": "end",
       "guess": "Mama bittet um Fernhilfe, aber das Internet am PC geht nicht: erst die Internetverbindung prüfen (siehe WLAN / Internet)"
      },
      "wann": {
       "type": "q",
       "key": "Wann passt es",
       "text": "Wann passt es dir?",
       "options": [
        [
         "Jetzt gleich",
         "e_ok"
        ],
        [
         "Heute Abend",
         "e_ok"
        ],
        [
         "Egal, wann",
         "e_ok"
        ]
       ],
       "skip": "e_ok",
       "hint": "Lass den PC bitte an. Ich melde mich und schaue per Fernzugriff nach. Schalte ihn nicht aus (der Bildschirm darf dunkel sein). Du musst keine Nummer und kein Passwort nennen."
      },
      "e_ok": {
       "type": "end",
       "guess": "Mama bittet um Hilfe per Fernzugriff (TeamViewer, unbeaufsichtigter Zugriff): PC bleibt an, Zeitwunsch siehe Antworten, bitte melden"
      }
     }
    },
    {
     "id": "fernhilfe.fremder",
     "label": "Jemand Fremdes will auf meinen Computer",
     "icon": "🚨",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Was ist passiert",
       "text": "Was ist passiert?",
       "options": [
        [
         "Jemand Fremdes hat mich angerufen und wollte Zugriff",
         "noch_a"
        ],
        [
         "Ich habe jemand Fremdem ID oder Passwort gesagt",
         "noch_a"
        ],
        [
         "Jemand hat sich schon auf meinen Computer geschaltet",
         "noch_a"
        ],
        [
         "Ich bin unsicher",
         "noch_b"
        ]
       ],
       "skip": "noch_b",
       "hint": "Bleib ruhig, es ist nicht deine Schuld. Jetzt: ZUERST TeamViewer schließen, DANN den PC vom Internet trennen (WLAN am PC ausschalten oder den Router ausstecken), DANN deinen Sohn oder deine Tochter anrufen."
      },
      "noch_a": {
       "type": "q",
       "key": "Noch verbunden",
       "text": "Läuft die Verbindung noch, oder ist der Anrufer noch dran?",
       "options": [
        [
         "Ja, gerade eben noch",
         "e_j"
        ],
        [
         "Nein, es ist vorbei",
         "e_j"
        ]
       ],
       "skip": "e_j",
       "hint": "Egal, wie die Antwort ist: Jetzt zuerst TeamViewer schließen und das Internet trennen."
      },
      "noch_b": {
       "type": "q",
       "key": "Etwas getan",
       "text": "Hast du etwas angeklickt, installiert oder genannt (ID, Passwort, Zugangsdaten)?",
       "options": [
        [
         "Ja",
         "e_j"
        ],
        [
         "Nein",
         "ph_u"
        ]
       ],
       "skip": "e_j"
      },
      "e_j": {
       "type": "end",
       "guess": "DRINGEND: Betrugsverdacht Fernzugriff: Mama hat Fremden Zugriff gegeben oder Daten genannt. TeamViewer schließen, PC vom Internet trennen, Admin anrufen, Passwörter ändern, Bank informieren",
       "urgent": true
      },
      "ph_u": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von dem, was du siehst.",
       "next": "e_u"
      },
      "e_u": {
       "type": "end",
       "guess": "VERDACHT AUF BETRUG bei Fernzugriff: Mama ist unsicher, bitte anrufen und prüfen"
      }
     }
    },
    {
     "id": "fernhilfe.tvgeht",
     "label": "TeamViewer funktioniert nicht",
     "icon": "🔧",
     "start": "was",
     "nodes": {
      "was": {
       "type": "q",
       "key": "Was siehst du",
       "text": "Was siehst du bei TeamViewer (Symbol unten rechts neben der Uhr oder Fenster)?",
       "options": [
        [
         "Eine Fehlermeldung",
         "net"
        ],
        [
         "Das Symbol fehlt",
         "net"
        ],
        [
         "Das Symbol ist rot oder grau",
         "net"
        ],
        [
         "Ich sehe nichts Auffälliges, der Zugriff klappt nicht",
         "net"
        ]
       ],
       "skip": "net",
       "hint": "Das Symbol ist ein blauer Kreis mit zwei Pfeilen. Es sitzt unten rechts neben der Uhr, manchmal hinter dem kleinen Pfeil nach oben."
      },
      "net": {
       "type": "q",
       "key": "Internet geht",
       "text": "Geht das Internet am PC?",
       "options": [
        [
         "Ja",
         "t_neu"
        ],
        [
         "Nein",
         "e_net"
        ]
       ],
       "skip": "t_neu"
      },
      "e_net": {
       "type": "end",
       "guess": "TeamViewer geht nicht, weil das Internet fehlt: erst die Internetverbindung prüfen (siehe WLAN / Internet)"
      },
      "t_neu": {
       "type": "tip",
       "title": "PC neu starten",
       "steps": [
        "Speichere offene Arbeit.",
        "Starte den PC neu: Startmenü, Ein/Aus-Knopf, „Neu starten“.",
        "Warte zwei Minuten, bis der PC ganz hochgefahren ist, und lass ihn dann an.",
        "Installiere oder lösche nichts."
       ],
       "next": "ph_t"
      },
      "ph_t": {
       "type": "photo",
       "text": "Mach bitte ein Foto oder Bildschirmfoto von dem, was TeamViewer anzeigt.",
       "next": "e_t"
      },
      "e_t": {
       "type": "end",
       "guess": "TeamViewer ist nicht erreichbar: Programm, Dienst oder Konto-Zuordnung prüfen (Admin, evtl. TeamViewer neu einrichten)"
      }
     }
    },
    {
     "id": "fernhilfe.anderes",
     "label": "Anderes",
     "icon": "➕",
     "start": "a_seit",
     "nodes": {
      "a_seit": {
       "type": "q",
       "key": "Seit wann",
       "text": "Seit wann ist das so?",
       "options": [
        [
         "Seit heute",
         "a_aend"
        ],
        [
         "Seit ein paar Tagen",
         "a_aend"
        ],
        [
         "Schon länger",
         "a_aend"
        ]
       ],
       "skip": "a_aend"
      },
      "a_aend": {
       "type": "q",
       "key": "Vorher etwas geändert",
       "text": "Wurde kurz davor etwas verändert?",
       "options": [
        [
         "Ja, ein Update",
         "a_ph"
        ],
        [
         "Ja, ein Stromausfall",
         "a_ph"
        ],
        [
         "Ja, neues Gerät oder Umzug",
         "a_ph"
        ],
        [
         "Nein, nichts",
         "a_ph"
        ]
       ],
       "skip": "a_ph",
       "hint": "Zum Beispiel ein Update, ein Stromausfall, ein neues Gerät oder ein Umzug."
      },
      "a_ph": {
       "type": "photo",
       "text": "Siehst du eine Fehlermeldung oder etwas Auffälliges? Dann mach bitte ein Foto oder ein Bildschirmfoto davon.",
       "next": "a_e"
      },
      "a_e": {
       "type": "end",
       "guess": "Anderes Problem (Fernhilfe): Eingrenzung unklar, bitte die Beschreibung lesen"
      }
     }
    }
   ]
  }
 }
};

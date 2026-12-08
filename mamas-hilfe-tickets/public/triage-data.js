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
       "text": "Ist der Drucker eingeschaltet?",
       "options": [
        [
         "Ja",
         "handy"
        ],
        [
         "Nein",
         "t_strom"
        ]
       ],
       "skip": "handy",
       "hint": "Leuchtet ein Lämpchen oder ein Display?"
      },
      "t_strom": {
       "type": "tip",
       "title": "Drucker einschalten",
       "steps": [
        "Schau, ob der Stecker in der Steckdose steckt und hinten im Drucker.",
        "Drücke den Einschalt-Knopf am Drucker.",
        "Warte eine Minute."
       ],
       "next": "handy"
      },
      "handy": {
       "type": "q",
       "key": "Druckt vom Handy",
       "text": "Kannst du vom Handy aus drucken?",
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
       "text": "Kannst du vom Computer aus drucken?",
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
        "Versuche danach noch einmal zu drucken."
       ],
       "next": "ph_pc"
      },
      "ph_pc": {
       "type": "photo",
       "text": "Kommt am Computer eine Fehlermeldung beim Drucken? Dann mach bitte ein Foto davon.",
       "next": "e_pc"
      },
      "e_pc": {
       "type": "end",
       "guess": "Handy druckt, PC nicht: Problem am PC (Druckertreiber, falscher Drucker ausgewählt oder Druckauftrag hängt)"
      },
      "e_kurz": {
       "type": "end",
       "guess": "Druckt vom Handy und vom PC: vermutlich war es nur ein einzelnes Dokument oder ein kurzes Problem"
      },
      "pc2": {
       "type": "q",
       "key": "Druckt vom PC",
       "text": "Kannst du vom Computer aus drucken?",
       "options": [
        [
         "Ja",
         "t_handywlan"
        ],
        [
         "Nein",
         "lampe"
        ]
       ],
       "skip": "lampe"
      },
      "t_handywlan": {
       "type": "tip",
       "title": "Handy mit dem WLAN verbinden",
       "steps": [
        "Prüfe, ob der Flugmodus aus ist.",
        "Prüfe, ob das Handy im selben WLAN ist wie der Drucker (Einstellungen, WLAN).",
        "Schalte das WLAN am Handy aus und wieder an."
       ],
       "next": "e_handy"
      },
      "e_handy": {
       "type": "end",
       "guess": "PC druckt, Handy nicht: Handy findet den Drucker nicht (WLAN oder Druckfunktion am Handy)"
      },
      "lampe": {
       "type": "q",
       "key": "Lämpchen am Drucker",
       "text": "Wie leuchten die Lämpchen am Drucker?",
       "options": [
        [
         "Grün oder ruhig",
         "t_neustart"
        ],
        [
         "Rot, orange oder blinkend",
         "ph_lamp"
        ],
        [
         "Gar keins, alles dunkel",
         "e_strom"
        ]
       ],
       "skip": "t_neustart"
      },
      "t_neustart": {
       "type": "tip",
       "title": "Drucker aus- und wieder anschalten",
       "steps": [
        "Schalte den Drucker aus.",
        "Ziehe den Stecker und warte 10 Sekunden.",
        "Stecker wieder hinein, Drucker einschalten.",
        "Warte eine Minute und drucke dann noch einmal."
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
       "guess": "Weder Handy noch PC können drucken, Neustart half nicht: Problem am Drucker (Tinte/Toner, Papier oder Gerätefehler)"
      },
      "ph_lamp": {
       "type": "photo",
       "text": "Mach bitte ein Foto vom Drucker, so dass man die Lämpchen sieht.",
       "next": "e_lamp"
      },
      "e_lamp": {
       "type": "end",
       "guess": "Fehleranzeige am Drucker (rot/orange/blinkend): Tinte/Toner leer, Papierstau oder Gerätefehler"
      },
      "e_strom": {
       "type": "end",
       "guess": "Drucker bleibt dunkel: Strom, Netzteil oder Gerät defekt"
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
       "key": "Tinte/Toner fast leer",
       "text": "Ist die Tinte oder der Toner fast leer?",
       "options": [
        [
         "Ja",
         "e_tinte"
        ],
        [
         "Nein",
         "t_test"
        ]
       ],
       "skip": "t_test",
       "hint": "Oft zeigt der Drucker dazu eine Meldung oder ein Lämpchen."
      },
      "t_test": {
       "type": "tip",
       "title": "Drucker aus- und anschalten, Testseite",
       "steps": [
        "Schalte den Drucker aus und wieder an.",
        "Drucke eine einfache Seite (zum Beispiel aus einem Textprogramm).",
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
       "guess": "Tinte oder Toner ist (fast) leer: neue Patrone nötig"
      },
      "e_kopf": {
       "type": "end",
       "guess": "Druckkopf verschmutzt oder Düsen eingetrocknet: Reinigung oder neue Patrone nötig"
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
       "text": "Kannst du das eingeklemmte Papier sehen?",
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
         "Scannen zum Computer",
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
       "text": "Druckt der Drucker normal?",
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
        "Lege das Blatt mit der Schrift nach unten auf das Glas.",
        "Schließe den Deckel.",
        "Drücke am Drucker auf Kopieren oder starte das Scannen noch einmal."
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
       "guess": "Drucken geht, Scannen/Kopieren nicht: Verbindung oder Scan-Programm am PC, oder Scanner/Glas verschmutzt"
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
     "label": "E-Mail",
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
       "skip": "net"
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
  }
 }
};

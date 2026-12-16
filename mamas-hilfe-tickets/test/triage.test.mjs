// Prüft die Entscheidungsbäume (public/triage-data.js): Verweise, Endknoten, Zyklen, Fragenanzahl pro Pfad.
//   node test/triage.test.mjs
import assert from "node:assert/strict";
import TREE from "../public/triage-data.js";

const CATS = ["iphone", "windows", "wlan", "drucker", "outlook", "office", "fernhilfe", "sonstiges"];
let subs = 0, nodesTotal = 0, qTotal = 0, minQ = 99, maxQ = 0, paths = 0, maxScreens = 0;
const ids = new Set();
const problems = [];
const bad = (m) => problems.push(m);

assert.deepEqual(Object.keys(TREE.categories).sort(), [...CATS].sort());
for (const [cat, { subs: list }] of Object.entries(TREE.categories)) {
  assert.ok(list.length >= 4, `${cat}: mindestens 4 Unterkategorien`);
  for (const sub of list) {
    subs++;
    const tag = sub.id;
    if (!new RegExp(`^${cat}\\.[a-z0-9-]+$`).test(sub.id)) bad(`${tag}: ungültige ID`);
    if (ids.has(sub.id)) bad(`${tag}: doppelt`);
    ids.add(sub.id);
    if (!sub.label || sub.label.length > 70) bad(`${tag}: Beschriftung fehlt/zu lang`);
    if (!sub.icon) bad(`${tag}: Symbol fehlt`);
    const N = sub.nodes;
    if (!N[sub.start]) bad(`${tag}: Startknoten fehlt`);
    const check = (id, from) => { if (!N[id]) bad(`${tag}: ${from} verweist auf unbekannten Knoten "${id}"`); };
    for (const [nid, n] of Object.entries(N)) {
      nodesTotal++;
      if (n.type === "q") {
        qTotal++;
        if (!n.key || n.key.length > 100) bad(`${tag}.${nid}: key`);
        if (!n.text) bad(`${tag}.${nid}: text`);
        if (!Array.isArray(n.options) || n.options.length < 2 || n.options.length > 4) bad(`${tag}.${nid}: 2 bis 4 Optionen erwartet`);
        for (const [label, next] of n.options) { if (!label || label.length > 60) bad(`${tag}.${nid}: Optionstext`); check(next, nid); }
        check(n.skip, nid + ".skip");
        const labels = n.options.map((o) => o[0]);
        if (new Set(labels).size !== labels.length) bad(`${tag}.${nid}: doppelte Optionen`);
      } else if (n.type === "tip") {
        if (!n.title || n.title.length > 100) bad(`${tag}.${nid}: title`);
        if (!n.steps?.length || n.steps.length > 6) bad(`${tag}.${nid}: steps`);
        check(n.next, nid);
      } else if (n.type === "photo") { if (!n.text) bad(`${tag}.${nid}: text`); check(n.next, nid); }
      else if (n.type === "end") { if (!n.guess || n.guess.length > 240) bad(`${tag}.${nid}: guess`); }
      else bad(`${tag}.${nid}: unbekannter Typ ${n.type}`);
    }
    // alle Pfade durchlaufen
    const walk = (id, qs, screens, seen) => {
      const n = N[id];
      if (!n) return;
      if (seen.has(id)) return bad(`${tag}: Zyklus bei ${id}`);
      const s2 = new Set(seen).add(id);
      if (n.type === "end") { paths++; minQ = Math.min(minQ, qs); maxQ = Math.max(maxQ, qs); maxScreens = Math.max(maxScreens, screens);
        if (qs < 2 || qs > 5) bad(`${tag}: Pfad endet in ${id} mit ${qs} Fragen (erwartet 2 bis 5)`); return; }
      if (n.type === "q") { const nexts = new Set([...n.options.map((o) => o[1]), n.skip]); nexts.forEach((x) => walk(x, qs + 1, screens + 1, s2)); }
      else if (n.type === "tip") { walk(n.next, qs, screens + 1, s2); }   // Tipp half nicht -> weiter
      else walk(n.next, qs, screens + 1, s2);
    };
    walk(sub.start, 0, 0, new Set());
    // unerreichbare Knoten
    const reach = new Set();
    const mark = (id) => { if (reach.has(id) || !N[id]) return; reach.add(id); const n = N[id]; if (n.type === "q") { n.options.forEach((o) => mark(o[1])); mark(n.skip); } else if (n.next) mark(n.next); };
    mark(sub.start);
    for (const nid of Object.keys(N)) if (!reach.has(nid)) bad(`${tag}: Knoten "${nid}" ist nicht erreichbar`);
  }
}
if (problems.length) { console.log(problems.join("\n")); console.log(`\n${problems.length} Probleme`); process.exit(1); }
console.log(`OK: ${subs} Unterkategorien, ${nodesTotal} Knoten, ${qTotal} Fragen, ${paths} Pfade; Fragen je Pfad ${minQ} bis ${maxQ}, längster Pfad ${maxScreens} Bildschirme`);

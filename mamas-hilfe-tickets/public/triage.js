// Eingrenzungs-Assistent: generischer Renderer für die Entscheidungsbäume aus /triage-data.js.
// Alle Texte kommen als Textknoten ins DOM (kein innerHTML).
import { h, clear } from "/common.js";

let cached = null;
export async function loadTree() {
  if (!cached) cached = (await import("/triage-data.js")).default;
  return cached;
}

export function findSub(tree, subId) {
  const cat = String(subId || "").split(".")[0];
  const sub = tree.categories[cat]?.subs.find((s) => s.id === subId);
  return sub ? { cat, sub } : null;
}

const SHORT = (label) => label.length <= 12;

// opts: { sub, picker, mount, onFinish(triage), onSolved({tip}), onBack(), onSkip() }
export function createWizard({ sub, picker, mount, onFinish, onSolved, onBack, onSkip }) {
  const stack = [sub.start]; // angezeigte Knoten
  const trail = [];          // Antworten; im Anzeigezustand gilt trail.length === stack.length - 1

  const node = () => sub.nodes[stack[stack.length - 1]];

  function nav() {
    return h("div", { class: "wiz-nav" },
      h("button", { class: "btn back", type: "button", onclick: back }, "← Zurück"),
      h("button", { class: "linkbtn", type: "button", onclick: () => onSkip() }, "Ich schreibe es lieber selbst"));
  }

  function back() {
    if (stack.length === 1) return onBack();
    stack.pop();
    trail.pop();
    show();
  }

  function go(nextId) {
    const n = sub.nodes[nextId];
    if (n.type === "end") return finish(n);
    stack.push(nextId);
    show();
  }

  function finish(end) {
    const triage = {
      sub: sub.id,
      steps: trail.filter((e) => e.type !== "tip").map((e) => ({ key: e.key, a: e.a })),
      tips: trail.filter((e) => e.type === "tip").map((e) => ({ title: e.title, result: "half_nicht" })),
      guess: end.guess,
      urgent: !!end.urgent,
    };
    onFinish(triage);
  }

  // vom Ticket-Formular aus eine Station zurück
  function undoLast() {
    trail.pop();
    show();
  }

  const opt = (label, fn, cls = "") => h("button", { type: "button", class: "opt " + cls, onclick: fn }, label);

  function show() {
    const n = node();
    clear(mount);
    window.scrollTo(0, 0);
    const step = h("div", { class: "wiz-step" }, `Schritt ${stack.length}`);
    if (n.type === "q") {
      const pair = n.options.length === 2 && n.options.every(([l]) => SHORT(l));
      const answer = (a, next) => () => { trail.push({ type: "q", key: n.key, a }); go(next); };
      mount.append(step, h("h1", { class: "wiz-q" }, n.text), ...(n.hint ? [h("p", { class: "hint wiz-hint" }, n.hint)] : []),
        h("div", { class: "opts" + (pair ? " two" : "") }, n.options.map(([label, next]) => opt(label, answer(label, next)))),
        h("div", { class: "opts" }, opt("Weiß ich nicht", answer("Weiß ich nicht", n.skip), "skip")), nav());
    } else if (n.type === "tip") {
      mount.append(step, h("p", { class: "tip-label" }, "💡 Das kannst du ausprobieren"),
        h("div", { class: "tip-card" }, h("h1", { class: "wiz-q" }, n.title), h("ol", null, n.steps.map((s) => h("li", null, s)))),
        h("div", { class: "opts" },
          opt("✅ Hat geholfen", () => onSolved({ tip: n.title }), "good"),
          opt("Hat nicht geholfen", () => { trail.push({ type: "tip", title: n.title }); go(n.next); })), nav());
    } else if (n.type === "photo") {
      const cont = () => {
        const c = picker.count;
        trail.push({ type: "photo", key: "Fehlermeldung als Foto", a: c ? `Foto angehängt (${c})` : "Keine Fehlermeldung / kein Foto" });
        go(n.next);
      };
      mount.append(step, h("h1", { class: "wiz-q" }, "📷 Foto"), h("p", { class: "wiz-text" }, n.text), picker.el,
        h("div", { class: "opts" }, opt("Weiter", cont)), nav());
    }
  }

  return { show, undoLast, trail: () => trail.slice() };
}

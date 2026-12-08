// Eingrenzungs-Assistent: generischer Renderer für die Entscheidungsbäume aus /triage-data.js.
// Alle Texte kommen als Textknoten ins DOM (kein innerHTML).
import { h, clear } from "/common.js";
import { icon } from "/icons.js";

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

  // Mindestzahl der Bildschirme bis zum Ende (für den Fortschrittsbalken)
  const memo = {};
  function left(id) {
    if (id in memo) return memo[id];
    const n = sub.nodes[id];
    let r = 0;
    if (n.type === "q") r = 1 + Math.min(...n.options.map(([, nx]) => left(nx)), left(n.skip));
    else if (n.type === "tip" || n.type === "photo") r = 1 + left(n.next);
    return (memo[id] = r);
  }
  let dir = "fwd";

  function top() {
    const done = stack.length - 1;
    const total = done + left(stack[stack.length - 1]) + 1; // +1: Formular am Ende
    const pct = Math.round((done / total) * 100);
    const bar = h("div", { class: "progress", role: "progressbar", "aria-label": "Fortschritt", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pct },
      h("span", { class: "fill" }));
    bar.firstChild.style.width = Math.max(pct, 6) + "%";
    return h("div", { class: "wiz-top" },
      h("button", { class: "back", type: "button", onclick: back }, icon("chevL"), "Zurück"), bar);
  }

  function nav() {
    return h("div", { class: "wiz-nav" },
      h("button", { class: "linkbtn", type: "button", onclick: () => onSkip() }, icon("pen"), "Ich schreibe es lieber selbst"));
  }

  function back() {
    if (stack.length === 1) return onBack();
    stack.pop();
    trail.pop();
    dir = "back";
    show();
  }

  function go(nextId) {
    const n = sub.nodes[nextId];
    if (n.type === "end") return finish(n);
    stack.push(nextId);
    dir = "fwd";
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
    dir = "back";
    show();
  }

  const opt = (label, fn, cls = "") => h("button", { type: "button", class: "opt " + cls, onclick: fn }, label);

  function show() {
    const n = node();
    clear(mount);
    window.scrollTo(0, 0);
    const step = h("div", { class: "wiz-step" }, `Schritt ${stack.length}`);
    let body = [];
    if (n.type === "q") {
      const pair = n.options.length === 2 && n.options.every(([l]) => SHORT(l));
      const answer = (a, next) => () => { trail.push({ type: "q", key: n.key, a }); go(next); };
      body = [step, h("h1", { class: "wiz-q" }, n.text), ...(n.hint ? [h("p", { class: "hint wiz-hint" }, n.hint)] : []),
        h("div", { class: "opts" + (pair ? " two" : "") }, n.options.map(([label, next]) => opt(label, answer(label, next)))),
        h("div", { class: "opts" }, opt("Weiß ich nicht", answer("Weiß ich nicht", n.skip), "skip")), nav()];
    } else if (n.type === "tip") {
      body = [step, h("p", { class: "tip-label" }, icon("bulb"), "Das kannst du ausprobieren"),
        h("div", { class: "tip-card" }, h("h1", { class: "wiz-q" }, n.title), h("ol", null, n.steps.map((s) => h("li", null, s)))),
        h("div", { class: "opts" },
          opt([icon("check"), "Hat geholfen"], () => onSolved({ tip: n.title }), "good"),
          opt("Hat nicht geholfen", () => { trail.push({ type: "tip", title: n.title }); go(n.next); }, "plain")), nav()];
    } else if (n.type === "photo") {
      const cont = () => {
        const c = picker.count;
        trail.push({ type: "photo", key: "Fehlermeldung als Foto", a: c ? `Foto angehängt (${c})` : "Keine Fehlermeldung / kein Foto" });
        go(n.next);
      };
      body = [step, h("h1", { class: "wiz-q" }, "Foto"), h("p", { class: "wiz-text" }, n.text), picker.el,
        h("div", { class: "opts" }, h("button", { type: "button", class: "btn primary huge", onclick: cont }, "Weiter")), nav()];
    }
    mount.append(top(), h("div", { class: "screen " + dir }, body));
    mount.querySelector("h1")?.setAttribute("tabindex", "-1");
  }

  return { show, undoLast, trail: () => trail.slice() };
}

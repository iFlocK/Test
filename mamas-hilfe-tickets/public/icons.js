// Eigene Linien-Icons (24x24, Strichstärke 2). Werden per createElementNS gebaut: kein innerHTML, keine Fremddienste.
const NS = "http://www.w3.org/2000/svg";
const dot = (cx, cy, r = 1.1) => ({ c: [cx, cy, r] });
const P = {
  phone: [{ r: [7, 2.5, 10, 19, 2.5] }, "M11 18.5h2"],
  monitor: [{ r: [2.5, 4, 19, 13, 2] }, "M8 21h8M12 17v4"],
  wifi: ["M2.5 9.2a14.5 14.5 0 0 1 19 0", "M5.6 12.6a10 10 0 0 1 12.8 0", "M8.8 16a5.2 5.2 0 0 1 6.4 0", dot(12, 19.4)],
  printer: ["M7 9V3.5h10V9", { r: [3, 9, 18, 8.5, 2] }, "M7 14h10v6.5H7z"],
  help: [{ c: [12, 12, 9.5] }, "M9.6 9.4a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1.1.9-1.1 1.8", dot(12, 17)],
  plus: ["M12 5v14M5 12h14"],
  chevR: ["M9 5.5l6.5 6.5L9 18.5"],
  chevL: ["M15 5.5L8.5 12 15 18.5"],
  chevD: ["M5.5 9l6.5 6.5L18.5 9"],
  arrowL: ["M19 12H5M11 6l-6 6 6 6"],
  camera: ["M4 8h3l1.8-2.8h6.4L17 8h3a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z", { c: [12, 13.3, 3.4] }],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  checkCircle: [{ c: [12, 12, 9.5] }, "M8 12.3l3 3 5-6"],
  send: ["M21 3L10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"],
  search: [{ c: [11, 11, 6.5] }, "M20 20l-4.2-4.2"],
  sliders: ["M4 7h9M17 7h3M4 17h3M11 17h9", { c: [15, 7, 2] }, { c: [9, 17, 2] }],
  clock: [{ c: [12, 12, 9.5] }, "M12 7v5.2l3.3 2"],
  alert: ["M12 3.5l9.5 16.5h-19z", "M12 10v4.5", dot(12, 17.3)],
  shield: ["M12 3l7.5 2.8v5.7c0 4.6-3.2 7.6-7.5 9.5-4.3-1.9-7.5-4.9-7.5-9.5V5.8z", "M12 8.5v4", dot(12, 15.6)],
  bell: ["M6 9.5a6 6 0 0 1 12 0c0 4.8 1.8 6 1.8 6.5H4.2c0-.5 1.8-1.7 1.8-6.5z", "M10 19.5a2 2 0 0 0 4 0"],
  dots: [dot(12, 5.5, 1.6), dot(12, 12, 1.6), dot(12, 18.5, 1.6)],
  close: ["M6 6l12 12M18 6L6 18"],
  undo: ["M9 14L4 9l5-5", "M4 9h10.5a5.5 5.5 0 0 1 0 11H11"],
  trash: ["M4 7h16M9.5 7V4h5v3", "M6 7l.9 13h10.2L18 7M10 11v5.5M14 11v5.5"],
  bulb: ["M9 18h6M10 21h4", "M12 3a6 6 0 0 0-3.6 10.8c.8.7 1.1 1.4 1.1 2.2h5c0-.8.3-1.5 1.1-2.2A6 6 0 0 0 12 3z"],
  pen: ["M4 20h4.2L19.5 8.7l-4.2-4.2L4 15.8z", "M13.3 6.5l4.2 4.2"],
  image: [{ r: [3, 4, 18, 16, 2.5] }, { c: [9, 9.8, 1.6] }, "M21 16l-5-5-9.5 9"],
  file: ["M6 3h8l4 4v14H6z", "M14 3v4h4", "M9 12h6M9 16h6"],
  remote: [{ r: [2.5, 4, 19, 12, 2] }, "M8 20h8M12 16v4", "M9.5 8.2l4 1.6-1.7.8-.8 1.7z"],
  mail: [{ r: [3, 5, 18, 14, 2.5] }, "M3.5 7.5L12 13l8.5-5.5"],
  home: ["M4 11l8-7 8 7", "M6 9.5V20h12V9.5"],
  gear: [{ c: [12, 12, 3] }, "M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"],
  message: ["M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"],
  logout: ["M9 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H9", "M15 8l4 4-4 4M19 12H9"],
};

export function icon(name, cls = "") {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icon" + (cls ? " " + cls : ""));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  for (const s of P[name] || P.help) {
    let el;
    if (typeof s === "string") { el = document.createElementNS(NS, "path"); el.setAttribute("d", s); }
    else if (s.c) {
      el = document.createElementNS(NS, "circle");
      el.setAttribute("cx", s.c[0]); el.setAttribute("cy", s.c[1]); el.setAttribute("r", s.c[2]);
      if (s.c[2] < 2) el.setAttribute("class", "solid"); // Punkte gefüllt
    } else {
      el = document.createElementNS(NS, "rect");
      ["x", "y", "width", "height", "rx"].forEach((k, i) => el.setAttribute(k, s.r[i]));
    }
    svg.append(el);
  }
  return svg;
}

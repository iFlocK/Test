// Erzeugt die PNG-Icons aus den SVG-Vorlagen (Chromium via Playwright).
// Aufruf: NODE_PATH=<pfad zu node_modules mit playwright> node tools/make-icons.mjs
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const dir = new URL("../public/icons/", import.meta.url).pathname;

const sets = [
  { svg: "icon.svg", prefix: "", bg: "#0a5cff" },
  { svg: "admin-icon.svg", prefix: "admin-", bg: "#0b1220" },
];
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(svgMarkup, size, file, transparent = true) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svgMarkup.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: dir + file, omitBackground: transparent, clip: { x: 0, y: 0, width: size, height: size } });
}
for (const s of sets) {
  const svg = readFileSync(dir + s.svg, "utf8");
  await render(svg, 192, `${s.prefix}icon-192.png`);
  await render(svg, 512, `${s.prefix}icon-512.png`);
  // Vollflächig (ohne Rundung) für iOS und maskable: Inhalt mit Sicherheitsrand
  const inner = svg.replace(/<rect[^>]*\/>/, "").replace(/^<svg[^>]*>/, "").replace("</svg>", "");
  const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${s.bg}"/><g transform="translate(256 256) scale(.78) translate(-256 -256)">${inner}</g></svg>`;
  await render(full, 512, `${s.prefix}maskable-512.png`, false);
  const apple = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${s.bg}"/><g transform="translate(256 256) scale(.9) translate(-256 -256)">${inner}</g></svg>`;
  await render(apple, 180, `${s.prefix}apple-touch-icon.png`, false);
}
await browser.close();
console.log("Icons erzeugt.");

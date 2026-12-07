// Lokaler Entwicklungsserver ohne Netlify-CLI: liefert public/ aus, ruft die Function auf
// und nutzt den lokalen Blobs-Server (Dateien in .dev-data/). Nur für Tests.
// Start: DEV_ADMIN_PASSWORD=... node tools/dev-server.mjs  (Standardwerte siehe unten)
import http from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BlobsServer } from "@netlify/blobs/server";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT || 8888);
const BLOBS_PORT = PORT + 100;
const dataDir = process.env.DEV_DATA_DIR || join(root, ".dev-data");
await mkdir(dataDir, { recursive: true });

const defaults = {
  ADMIN_PASSWORD: "dev-admin-pass",
  SESSION_SECRET: "dev-session-secret-dev-session-secret",
  USER_TOKEN: "dev-user-token-0123456789",
  USER_PIN: "246810",
};
for (const [k, v] of Object.entries(defaults)) process.env[k] ??= v;
globalThis.Netlify = { env: { get: (k) => process.env[k] } };

const blobToken = "dev-blobs-token";
const blobs = new BlobsServer({ directory: dataDir, port: BLOBS_PORT, token: blobToken });
await blobs.start();
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(
  JSON.stringify({ edgeURL: `http://localhost:${BLOBS_PORT}`, uncachedEdgeURL: `http://localhost:${BLOBS_PORT}`, token: blobToken, siteID: "dev-site" })
).toString("base64");

const { default: api } = await import("../netlify/functions/api.mts");

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".json": "application/json",
};
const pending = new Set();
// Content-Security-Policy aus netlify.toml übernehmen, damit Verstöße schon lokal auffallen
const csp = /Content-Security-Policy = "([^"]+)"/.exec(readFileSync(join(root, "netlify.toml"), "utf8"))?.[1];

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname.startsWith("/api/")) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const headers = { ...req.headers };
      // Der Entwicklungsserver läuft über http: Secure-Cookies von Chromium auf localhost werden dennoch akzeptiert.
      const request = new Request(url, { method: req.method, headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : body });
      const ctx = { ip: req.socket.remoteAddress, waitUntil: (p) => { pending.add(p); p.finally(() => pending.delete(p)); }, params: {}, site: {}, requestId: "dev" };
      const r = await api(request, ctx);
      const out = {};
      r.headers.forEach((v, k) => (out[k] = v));
      const setCookie = r.headers.getSetCookie?.();
      if (setCookie?.length) out["set-cookie"] = setCookie;
      res.writeHead(r.status, out);
      if (r.body) {
        for await (const c of r.body) res.write(c);
      }
      return res.end();
    }
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = join(root, "public", p);
    if (!file.startsWith(join(root, "public"))) throw new Error("x");
    let data;
    try {
      data = await readFile(file);
    } catch {
      res.writeHead(404); return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream", "Cache-Control": "no-cache", ...(csp ? { "Content-Security-Policy": csp } : {}) });
    res.end(data);
  } catch (e) {
    console.error(e);
    res.writeHead(500); res.end("dev error");
  }
});
server.listen(PORT, () => console.log(`Dev-Server: http://localhost:${PORT}  (Admin-Passwort: ${process.env.ADMIN_PASSWORD}, PIN: ${process.env.USER_PIN})`));

import { createHash, createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import { env } from "./env.mts";

export const COOKIE = "mh_session";

export class HttpError extends Error {
  status: number;
  extra: any;
  constructor(status: number, message: string, extra?: any) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64url");

export function safeEqual(a: string, b: string): boolean {
  // Vergleich ueber Hashes: konstante Laufzeit, auch bei unterschiedlicher Laenge
  const ha = createHash("sha256").update(String(a)).digest();
  const hb = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(ha, hb) && a.length === b.length;
}

function secret(): string {
  const s = env("SESSION_SECRET");
  if (s.length < 24) throw new HttpError(500, "Der Server ist noch nicht eingerichtet (SESSION_SECRET fehlt).");
  return s;
}

export function signJwt(payload: Record<string, unknown>, ttlSeconds: number): string {
  const header = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const body = b64u(JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds }));
  const sig = createHmac("sha256", secret()).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}

export function verifyJwt(token: string): Record<string, any> | null {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const expected = createHmac("sha256", secret()).update(`${parts[0]}.${parts[1]}`).digest("base64url");
  if (!safeEqual(expected, parts[2])) return null;
  try {
    const p = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (typeof p.exp !== "number" || p.exp < Date.now() / 1000) return null;
    return p;
  } catch {
    return null;
  }
}

export function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (header || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function sessionCookie(value: string, maxAgeSeconds: number): string {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export type Role = "admin" | "user" | null;

export function getRole(req: Request): Role {
  const cookie = parseCookies(req.headers.get("cookie"))[COOKIE];
  if (cookie) {
    const p = verifyJwt(cookie);
    if (p && (p.role === "admin" || p.role === "user")) return p.role;
  }
  const auth = req.headers.get("authorization") || "";
  const m = /^Bearer (.+)$/.exec(auth);
  const userToken = env("USER_TOKEN");
  if (m && userToken && safeEqual(m[1], userToken)) return "user";
  return null;
}

export function randomId(bytes = 10): string {
  return randomBytes(bytes).toString("hex");
}

export const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Cache-Control": "no-store",
};

import type { Config, Context } from "@netlify/functions";
import { env } from "../lib/env.mts";
import {
  HttpError, SECURITY_HEADERS, COOKIE, getRole, safeEqual, signJwt, sessionCookie, randomId, type Role,
} from "../lib/security.mts";
import {
  CATEGORIES, STATUSES, PRIORITIES, LIMITS, getTicket, saveTicket, deleteTicket, listTickets, nextNumber,
  imagesStore, settingsStore, pushStore, getSettings, DEFAULT_SETTINGS,
} from "../lib/store.mts";
import { assertNotLimited, registerFailure, clearFailures } from "../lib/ratelimit.mts";
import { validateTriage, bumpSolved, readStats, findSub as findSubId } from "../lib/triage.mts";
import { notify, sendMail, sendPushToAdmin, pushConfigured, subKey } from "../lib/notify.mts";

const ADMIN_TTL = 60 * 60 * 24 * 30;
const USER_TTL = 60 * 60 * 24 * 90;

function json(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...SECURITY_HEADERS, ...extra },
  });
}

function requireRole(role: Role, ...allowed: Exclude<Role, null>[]): Exclude<Role, null> {
  if (!role) throw new HttpError(401, "Bitte melde dich an.");
  if (!allowed.includes(role)) throw new HttpError(403, "Dafür fehlt die Berechtigung.");
  return role;
}

async function readJson(req: Request): Promise<any> {
  const text = await req.text();
  if (text.length > LIMITS.json) throw new HttpError(413, "Die Eingabe ist zu groß.");
  try {
    const v = text ? JSON.parse(text) : {};
    if (v === null || typeof v !== "object" || Array.isArray(v)) throw 0;
    return v;
  } catch {
    throw new HttpError(400, "Die Eingabe konnte nicht gelesen werden.");
  }
}

function cleanText(v: unknown, max = LIMITS.text, field = "Text"): string {
  if (v == null) return "";
  if (typeof v !== "string") throw new HttpError(400, `${field} ist ungültig.`);
  const t = v.replace(/\r\n/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim();
  if (t.length > max) throw new HttpError(400, `${field} ist zu lang (höchstens ${max} Zeichen).`);
  return t;
}

async function cleanImageIds(v: unknown): Promise<string[]> {
  if (v == null) return [];
  if (!Array.isArray(v)) throw new HttpError(400, "Bilder sind ungültig.");
  if (v.length > LIMITS.images) throw new HttpError(400, `Höchstens ${LIMITS.images} Bilder auf einmal.`);
  const ids = [...new Set(v.map(String))];
  for (const id of ids) {
    if (!/^[a-f0-9]{20}$/.test(id)) throw new HttpError(400, "Ein Bild ist ungültig.");
    if (!(await imagesStore().getMetadata(`i/${id}`))) throw new HttpError(400, "Ein Bild wurde nicht gefunden. Bitte noch einmal hinzufügen.");
  }
  return ids;
}

const now = () => new Date().toISOString();

function summarize(t: any, role: Exclude<Role, null>) {
  const tl: any[] = t.timeline || [];
  const lastMsg = [...tl].reverse().find((e) => e.type === "comment");
  const base: any = {
    id: t.id, number: t.id, title: t.title, category: t.category, status: t.status,
    createdAt: t.createdAt, updatedAt: t.updatedAt,
    commentCount: tl.filter((e) => e.type === "comment").length,
    imageCount: (t.images?.length || 0) + tl.reduce((n, e) => n + (e.images?.length || 0), 0),
    lastAuthor: lastMsg ? lastMsg.author : "user",
    snippet: (lastMsg?.text || t.description || "").slice(0, 140),
    firstImage: t.images?.[0] || null,
    sub: t.triage?.sub || null,
    subLabel: t.triage?.subLabel || null,
  };
  if (role === "admin") {
    base.priority = t.priority;
    base.unread = !!t.unreadByAdmin;
    base.searchText = [t.title, t.description, ...tl.filter((e) => e.type === "comment").map((e) => e.text)].concat(t.triage ? [t.triage.subLabel, t.triage.summary] : []).join(" \n ").slice(0, 2500);
  } else {
    base.unread = !!t.unreadByUser;
  }
  return base;
}

function viewTicket(t: any, role: Exclude<Role, null>) {
  const out: any = { ...t };
  delete out.unreadByAdmin;
  delete out.unreadByUser;
  out.unread = role === "admin" ? !!t.unreadByAdmin : !!t.unreadByUser;
  if (role === "user") {
    delete out.priority;
    delete out.triage;
    out.timeline = (t.timeline || []).filter((e: any) => !(e.type === "event" && e.kind === "priority"));
  }
  return out;
}

function addEvent(t: any, ev: any) {
  t.timeline.push({ id: randomId(5), type: "event", at: now(), ...ev });
}

function setStatus(t: any, to: string, by: "admin" | "user" | "auto", note?: string) {
  if (t.status === to) return;
  addEvent(t, { kind: "status", from: t.status, to, by, note });
  t.status = to;
}

// ------------------------------------------------------------------ Sitzung

async function handleSession(req: Request, ctx: Context) {
  const body = await readJson(req);
  const ip = ctx.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  await assertNotLimited(ip);
  const userToken = env("USER_TOKEN");
  const userPin = env("USER_PIN");
  const adminPw = env("ADMIN_PASSWORD");
  if (!adminPw || !env("SESSION_SECRET")) throw new HttpError(500, "Der Server ist noch nicht eingerichtet.");

  let role: "admin" | "user" | null = null;
  let respondToken: string | undefined;
  if (typeof body.password === "string") {
    if (safeEqual(body.password, adminPw)) role = "admin";
  } else if (typeof body.token === "string") {
    if (userToken && safeEqual(body.token, userToken)) role = "user";
  } else if (typeof body.pin === "string") {
    const pin = body.pin.replace(/\s+/g, "");
    if (userPin && /^\d{4,10}$/.test(pin) && safeEqual(pin, userPin)) {
      role = "user";
      respondToken = userToken;
    }
  }
  if (!role) {
    await registerFailure(ip);
    const what = typeof body.password === "string" ? "Das Passwort" : typeof body.token === "string" ? "Der Link" : "Die Zahl";
    throw new HttpError(401, `${what} stimmt leider nicht.`);
  }
  await clearFailures(ip);
  const ttl = role === "admin" ? ADMIN_TTL : USER_TTL;
  const s = await getSettings(env);
  return json(
    { role, token: respondToken, userName: s.userName, adminName: s.adminName },
    200,
    { "Set-Cookie": sessionCookie(signJwt({ role }, ttl), ttl) }
  );
}

// ------------------------------------------------------------------ Tickets

async function createTicket(req: Request, origin: string, ctx: Context) {
  const body = await readJson(req);
  const category = String(body.category || "");
  if (!CATEGORIES[category]) throw new HttpError(400, "Bitte wähle aus, wo das Problem ist.");
  const description = cleanText(body.description, LIMITS.text, "Die Beschreibung");
  if (description.length < 3) throw new HttpError(400, "Bitte beschreibe kurz, was nicht funktioniert.");
  const images = await cleanImageIds(body.images);
  const triage = body.triage == null ? null : validateTriage(category, body.triage);
  const number = await nextNumber();
  const firstLine = description.split("\n")[0];
  const title = firstLine.length > 70 ? firstLine.slice(0, 69).trimEnd() + "…" : firstLine;
  const t = {
    id: String(number), title, category, description, images,
    status: "neu", priority: triage?.urgent ? (triage.sub.startsWith("fernhilfe.") ? "dringend" : "hoch") : "normal",
    ...(triage ? { triage } : {}),
    createdAt: now(), updatedAt: now(),
    unreadByAdmin: true, unreadByUser: false, timeline: [] as any[],
  };
  await saveTicket(t);
  ctx.waitUntil(notify(origin, { kind: "new-ticket", ticket: t }));
  return json({ ticket: viewTicket(t, "user") }, 201);
}

async function addComment(req: Request, id: string, role: Exclude<Role, null>, origin: string, ctx: Context) {
  const t = await getTicket(id);
  if (!t) throw new HttpError(404, "Meldung nicht gefunden.");
  const body = await readJson(req);
  const text = cleanText(body.text, LIMITS.text, "Die Nachricht");
  const images = await cleanImageIds(body.images);
  const wantsStatus = role === "admin" && body.status != null && body.status !== "";
  if (wantsStatus && !STATUSES.includes(body.status)) throw new HttpError(400, "Ungültiger Status.");
  if (!text && !images.length && !wantsStatus) throw new HttpError(400, "Bitte schreibe etwas oder füge ein Bild hinzu.");

  if (text || images.length) {
    t.timeline.push({ id: randomId(5), type: "comment", author: role, text, images, at: now() });
  }
  let reply: "none" | "reply" | "closed" = "none";
  if (role === "user") {
    if (t.status === "erledigt") {
      addEvent(t, { kind: "reopen", by: "user" });
      t.status = "neu";
    } else if (t.status === "wartet") {
      setStatus(t, "in_arbeit", "auto");
    }
    t.unreadByAdmin = true;
  } else {
    const prev = t.status;
    if (wantsStatus) setStatus(t, body.status, "admin");
    else if (t.status === "neu") setStatus(t, "in_arbeit", "auto");
    t.unreadByUser = true;
    reply = t.status === "erledigt" && prev !== "erledigt" ? "closed" : "reply";
  }
  t.updatedAt = now();
  await saveTicket(t);
  if (role === "user" && (text || images.length)) ctx.waitUntil(notify(origin, { kind: "user-reply", ticket: t, text }));
  if (role === "admin" && (text || images.length || reply === "closed")) {
    ctx.waitUntil(notify(origin, reply === "closed" ? { kind: "admin-closed", ticket: t, text } : { kind: "admin-reply", ticket: t, text }));
  }
  return json({ ticket: viewTicket(t, role) }, 201);
}

async function patchTicket(req: Request, id: string, role: Exclude<Role, null>, origin: string, ctx: Context) {
  const t = await getTicket(id);
  if (!t) throw new HttpError(404, "Meldung nicht gefunden.");
  const body = await readJson(req);
  let closedByAdmin = false;
  let resolvedByUser = false;
  if (role === "user") {
    if (body.status !== "erledigt" || Object.keys(body).length !== 1) throw new HttpError(403, "Das ist nicht erlaubt.");
    if (t.status !== "erledigt") {
      setStatus(t, "erledigt", "user");
      t.unreadByAdmin = true;
      resolvedByUser = true;
    }
  } else {
    if (body.status != null) {
      if (!STATUSES.includes(body.status)) throw new HttpError(400, "Ungültiger Status.");
      if (body.status !== t.status) {
        setStatus(t, body.status, "admin");
        t.unreadByUser = true;
        closedByAdmin = body.status === "erledigt";
      }
    }
    if (body.priority != null) {
      if (!PRIORITIES.includes(body.priority)) throw new HttpError(400, "Ungültige Priorität.");
      if (body.priority !== t.priority) {
        addEvent(t, { kind: "priority", from: t.priority, to: body.priority, by: "admin" });
        t.priority = body.priority;
      }
    }
  }
  t.updatedAt = now();
  await saveTicket(t);
  if (resolvedByUser) ctx.waitUntil(notify(origin, { kind: "user-resolved", ticket: t }));
  if (closedByAdmin) ctx.waitUntil(notify(origin, { kind: "admin-closed", ticket: t, text: "" }));
  return json({ ticket: viewTicket(t, role) });
}

async function getTicketRoute(id: string, role: Exclude<Role, null>) {
  const t = await getTicket(id);
  if (!t) throw new HttpError(404, "Meldung nicht gefunden.");
  const flag = role === "admin" ? "unreadByAdmin" : "unreadByUser";
  const view = viewTicket(t, role);
  if (t[flag]) {
    // Frisch nachladen, damit eine gleichzeitige Änderung (z. B. Statuswechsel) nicht überschrieben wird.
    const fresh = await getTicket(id);
    if (fresh && fresh[flag]) { fresh[flag] = false; await saveTicket(fresh); }
  }
  return json({ ticket: view });
}

async function removeTicket(id: string) {
  const t = await getTicket(id);
  if (!t) throw new HttpError(404, "Meldung nicht gefunden.");
  const ids = [...(t.images || []), ...t.timeline.flatMap((e: any) => e.images || [])];
  await Promise.all(ids.map((i: string) => imagesStore().delete(`i/${i}`)));
  await deleteTicket(id);
  return json({ ok: true });
}

// ------------------------------------------------------------------ Bilder

function sniff(buf: Uint8Array): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return "image/webp";
  return null;
}

async function uploadImage(req: Request, role: Exclude<Role, null>) {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > LIMITS.imageBytes) throw new HttpError(413, "Das Bild ist zu groß.");
  const buf = new Uint8Array(await req.arrayBuffer());
  if (buf.length > LIMITS.imageBytes) throw new HttpError(413, "Das Bild ist zu groß.");
  const type = sniff(buf);
  if (!type) throw new HttpError(415, "Dieses Bildformat wird nicht unterstützt (erlaubt: JPEG, PNG, WebP).");
  const id = randomId(10);
  await imagesStore().set(`i/${id}`, buf, { metadata: { type, by: role, at: now(), size: buf.length } });
  return json({ id }, 201);
}

async function serveImage(id: string) {
  if (!/^[a-f0-9]{20}$/.test(id)) throw new HttpError(404, "Nicht gefunden.");
  const entry = await imagesStore().getWithMetadata(`i/${id}`, { type: "stream" });
  if (!entry) throw new HttpError(404, "Bild nicht gefunden.");
  return new Response(entry.data as ReadableStream, {
    headers: {
      "Content-Type": String((entry.metadata as any)?.type || "application/octet-stream"),
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}

// ------------------------------------------------------------------ Einstellungen & Push

const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,200}\.[^\s@<>"]{2,24}$/;

async function settingsView(origin: string) {
  const s = await getSettings(env);
  const token = env("USER_TOKEN");
  return {
    settings: s,
    status: { emailConfigured: !!env("RESEND_API_KEY"), pushConfigured: pushConfigured(), mailFrom: env("MAIL_FROM") || "Meine Hilfe <onboarding@resend.dev>" },
    access: { link: token ? `${origin}/?t=${encodeURIComponent(token)}` : "", pin: env("USER_PIN") },
    stats: await readStats(),
  };
}

async function putSettings(req: Request, origin: string) {
  const b = await readJson(req);
  const next: any = { ...DEFAULT_SETTINGS };
  for (const k of ["adminEmail", "userEmail"] as const) {
    const v = cleanText(b[k], 200, "Die E-Mail-Adresse");
    if (v && !EMAIL_RE.test(v)) throw new HttpError(400, "Die E-Mail-Adresse sieht nicht richtig aus.");
    next[k] = v;
  }
  for (const k of ["userName", "adminName"] as const) next[k] = cleanText(b[k], 40, "Der Name");
  for (const k of ["notifyAdminEmail", "notifyAdminPush", "notifyUserEmail"] as const) next[k] = b[k] !== false;
  await settingsStore().setJSON("main", next);
  return json(await settingsView(origin));
}

async function subscribePush(req: Request) {
  const b = await readJson(req);
  const ep = String(b.endpoint || "");
  if (!/^https:\/\/[^\s]{10,1000}$/.test(ep) || !b.keys?.p256dh || !b.keys?.auth) throw new HttpError(400, "Ungültiges Abo.");
  const store = pushStore();
  const { blobs } = await store.list();
  const key = subKey(ep);
  if (blobs.length >= 10 && !blobs.some((x) => x.key === key)) throw new HttpError(400, "Zu viele Geräte angemeldet.");
  await store.setJSON(key, {
    sub: { endpoint: ep, keys: { p256dh: String(b.keys.p256dh), auth: String(b.keys.auth) } },
    ua: (req.headers.get("user-agent") || "").slice(0, 160),
    at: now(),
  });
  return json({ ok: true });
}

// ------------------------------------------------------------------ Router

export default async (req: Request, ctx: Context): Promise<Response> => {
  try {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/api/, "").replace(/\/+$/, "") || "/";
    const seg = path.split("/").filter(Boolean);
    const method = req.method.toUpperCase();
    const origin = url.origin;

    if (method !== "GET" && method !== "HEAD") {
      const o = req.headers.get("origin");
      if (o && o !== origin) throw new HttpError(403, "Anfrage nicht erlaubt.");
    }
    const role = getRole(req);
    const ctxSafe: Context = ctx;

    if (path === "/manifest" && method === "GET") {
      const t = url.searchParams.get("t") || "";
      const ok = env("USER_TOKEN") && safeEqual(t, env("USER_TOKEN"));
      return new Response(
        JSON.stringify({
          id: "/", name: "Meine Hilfe", short_name: "Hilfe", description: "Probleme mit Handy und Computer melden",
          lang: "de", start_url: ok ? `/?t=${encodeURIComponent(t)}` : "/", scope: "/", display: "standalone",
          background_color: "#f4f5f7", theme_color: "#0a5cff", orientation: "portrait-primary",
          icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
            { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        }),
        { headers: { "Content-Type": "application/manifest+json; charset=utf-8", ...SECURITY_HEADERS } }
      );
    }
    if (path === "/session" && method === "POST") return await handleSession(req, ctxSafe);
    if (path === "/logout" && method === "POST") {
      return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
    }
    if (path === "/me" && method === "GET") {
      if (!role) throw new HttpError(401, "Bitte melde dich an.");
      const s = await getSettings(env);
      return json({ role, userName: s.userName, adminName: s.adminName });
    }

    if (seg[0] === "tickets") {
      const r = requireRole(role, "user", "admin");
      if (seg.length === 1 && method === "GET") {
        const all = await listTickets();
        return json({ tickets: all.map((t) => summarize(t, r)) });
      }
      if (seg.length === 1 && method === "POST") {
        requireRole(role, "user");
        return await createTicket(req, origin, ctxSafe);
      }
      const id = seg[1];
      if (seg.length === 2 && method === "GET") return await getTicketRoute(id, r);
      if (seg.length === 2 && method === "PATCH") return await patchTicket(req, id, r, origin, ctxSafe);
      if (seg.length === 2 && method === "DELETE") {
        requireRole(role, "admin");
        return await removeTicket(id);
      }
      if (seg.length === 3 && seg[2] === "comments" && method === "POST") return await addComment(req, id, r, origin, ctxSafe);
    }

    if (path === "/triage/solved" && method === "POST") {
      requireRole(role, "user");
      const b = await readJson(req);
      const subId = typeof b.sub === "string" ? b.sub : "";
      if (!findSubId(subId)) throw new HttpError(400, "Unbekannte Unterkategorie.");
      await bumpSolved(subId);
      return json({ ok: true });
    }

    if (seg[0] === "images") {
      const r = requireRole(role, "user", "admin");
      if (seg.length === 1 && method === "POST") return await uploadImage(req, r);
      if (seg.length === 2 && method === "GET") return await serveImage(seg[1]);
    }

    if (seg[0] === "settings") {
      requireRole(role, "admin");
      if (method === "GET") return json(await settingsView(origin));
      if (method === "PUT") return await putSettings(req, origin);
    }

    if (seg[0] === "push") {
      requireRole(role, "admin");
      if (path === "/push/key" && method === "GET") return json({ publicKey: env("VAPID_PUBLIC_KEY"), configured: pushConfigured() });
      if (path === "/push/subscribe" && method === "POST") return await subscribePush(req);
      if (path === "/push/unsubscribe" && method === "POST") {
        const b = await readJson(req);
        if (typeof b.endpoint === "string") await pushStore().delete(subKey(b.endpoint));
        return json({ ok: true });
      }
      if (path === "/push/test" && method === "POST") {
        const res = await sendPushToAdmin(origin, { title: "Test", body: "Benachrichtigungen funktionieren. ✅", url: "/admin/", tag: "test" });
        return json(res);
      }
    }

    if (path === "/notify-test" && method === "POST") {
      requireRole(role, "admin");
      const b = await readJson(req);
      const s = await getSettings(env);
      const to = b.target === "user" ? s.userEmail : s.adminEmail;
      const res = await sendMail({ to, subject: "Test-E-Mail von Meine Hilfe", text: "Wenn du diese Nachricht liest, funktioniert der E-Mail-Versand. ✅", link: { url: origin, label: "App öffnen" } });
      return json(res);
    }

    throw new HttpError(404, "Nicht gefunden.");
  } catch (e: any) {
    if (e instanceof HttpError) {
      const extra: Record<string, string> = e.extra?.retryAfter ? { "Retry-After": String(e.extra.retryAfter) } : {};
      return json({ error: e.message }, e.status, extra);
    }
    console.error("[api:fehler]", e?.stack || e);
    return json({ error: "Da ist etwas schiefgelaufen. Bitte versuche es gleich noch einmal." }, 500);
  }
};

export const config: Config = { path: "/api/*" };

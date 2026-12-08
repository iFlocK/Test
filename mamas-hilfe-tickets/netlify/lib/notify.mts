import webpush from "web-push";
import { createHash } from "node:crypto";
import { env } from "./env.mts";
import { pushStore, getSettings, CATEGORIES } from "./store.mts";

const esc = (s: string) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

const clip = (s: string, n = 300) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export type MailResult = { ok: boolean; skipped?: boolean; error?: string };

export async function sendMail(opts: { to: string; subject: string; text: string; link?: { url: string; label: string } }): Promise<MailResult> {
  const key = env("RESEND_API_KEY");
  if (!opts.to) {
    console.log(`[mail:uebersprungen] keine Empfaengeradresse hinterlegt – "${opts.subject}"`);
    return { ok: false, skipped: true, error: "Keine E-Mail-Adresse hinterlegt." };
  }
  if (!key) {
    console.log(`[mail:uebersprungen] RESEND_API_KEY fehlt – "${opts.subject}" an ${opts.to}`);
    return { ok: false, skipped: true, error: "RESEND_API_KEY ist nicht gesetzt." };
  }
  const from = env("MAIL_FROM") || "Meine Hilfe <onboarding@resend.dev>";
  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:1.5;color:#111">` +
    esc(opts.text).replace(/\n/g, "<br>") +
    (opts.link
      ? `<p style="margin:24px 0"><a href="${esc(opts.link.url)}" style="background:#0a4fd6;color:#fff;padding:14px 22px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block">${esc(opts.link.label)}</a></p>`
      : "") +
    `</div>`;
  const text = opts.text + (opts.link ? `\n\n${opts.link.label}: ${opts.link.url}` : "");
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [opts.to], subject: opts.subject, text, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(`[mail:fehler] ${res.status} ${body.slice(0, 300)}`);
      return { ok: false, error: `E-Mail-Anbieter meldet Fehler ${res.status}: ${body.slice(0, 200)}` };
    }
    return { ok: true };
  } catch (e: any) {
    console.error("[mail:fehler]", e?.message);
    return { ok: false, error: String(e?.message || e) };
  }
}

export function pushConfigured(): boolean {
  return !!(env("VAPID_PUBLIC_KEY") && env("VAPID_PRIVATE_KEY"));
}

export async function sendPushToAdmin(origin: string, p: { title: string; body: string; url: string; tag?: string }): Promise<{ sent: number; removed: number; skipped?: boolean }> {
  if (!pushConfigured()) {
    console.log(`[push:uebersprungen] VAPID-Schluessel fehlen – "${p.title}"`);
    return { sent: 0, removed: 0, skipped: true };
  }
  webpush.setVapidDetails(env("VAPID_SUBJECT") || origin, env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));
  const store = pushStore();
  const { blobs } = await store.list();
  let sent = 0;
  let removed = 0;
  const payload = JSON.stringify({ title: p.title, body: clip(p.body, 160), url: p.url, tag: p.tag });
  await Promise.all(
    blobs.map(async (b) => {
      const rec = (await store.get(b.key, { type: "json" })) as any;
      if (!rec?.sub) return;
      try {
        await webpush.sendNotification(rec.sub, payload, { TTL: 60 * 60 * 24, timeout: 8000 });
        sent++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) {
          await store.delete(b.key);
          removed++;
        } else {
          console.error("[push:fehler]", e?.statusCode, String(e?.body || e?.message).slice(0, 200));
        }
      }
    })
  );
  return { sent, removed };
}

export const subKey = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex").slice(0, 32);

// ---- Ereignisse --------------------------------------------------------

type Ev =
  | { kind: "new-ticket"; ticket: any }
  | { kind: "user-reply"; ticket: any; text: string }
  | { kind: "user-resolved"; ticket: any }
  | { kind: "admin-reply"; ticket: any; text: string }
  | { kind: "admin-closed"; ticket: any; text: string };

export async function notify(origin: string, ev: Ev): Promise<void> {
  try {
    const s = await getSettings(env);
    const t = ev.ticket;
    const num = `#${t.id}`;
    const cat = CATEGORIES[t.category] || t.category;
    const who = s.userName || "Mama";
    const adminLink = `${origin}/admin/#/t/${t.id}`;
    const userToken = env("USER_TOKEN");
    const userLink = `${origin}/${userToken ? "?t=" + encodeURIComponent(userToken) : ""}#ticket=${t.id}`;
    const adminName = s.adminName || "Dein IT-Support";

    if (ev.kind === "new-ticket" || ev.kind === "user-reply" || ev.kind === "user-resolved") {
      const title =
        ev.kind === "new-ticket" ? `${t.triage?.urgent ? "DRINGEND – " : ""}Neues Ticket ${num}: ${cat}${t.triage?.subLabel ? " › " + t.triage.subLabel : ""}` : ev.kind === "user-reply" ? `Neue Antwort zu ${num}` : `${num} wurde als erledigt markiert`;
      const body =
        ev.kind === "new-ticket" ? t.description : ev.kind === "user-reply" ? ev.text || "(nur Bilder)" : `${who} hat das Problem selbst als erledigt markiert.`;
      const jobs: Promise<unknown>[] = [];
      if (s.notifyAdminEmail) {
        jobs.push(
          sendMail({
            to: s.adminEmail,
            subject: `${title} – ${clip(t.title, 60)}`,
            text: `${title}\n\n${clip(body, 1200)}${t.triage?.summary ? `\n\nEingrenzung: ${t.triage.summary}` : ""}`,
            link: { url: adminLink, label: "Ticket öffnen" },
          })
        );
      }
      if (s.notifyAdminPush) jobs.push(sendPushToAdmin(origin, { title, body, url: `/admin/#/t/${t.id}`, tag: `ticket-${t.id}` }));
      await Promise.allSettled(jobs);
      return;
    }

    if (s.notifyUserEmail) {
      const closed = ev.kind === "admin-closed";
      await sendMail({
        to: s.userEmail,
        subject: closed ? `Erledigt: ${clip(t.title, 60)}` : `Antwort zu deiner Meldung: ${clip(t.title, 60)}`,
        text: closed
          ? `Hallo ${who},\n\ndeine Meldung "${clip(t.title, 80)}" ist erledigt. ✅\n${ev.text ? `\n${adminName} schreibt:\n"${clip(ev.text, 1200)}"\n` : ""}\nWenn etwas nicht klappt, kannst du einfach noch einmal schreiben.`
          : `Hallo ${who},\n\n${adminName} hat dir geantwortet:\n\n"${clip(ev.text || "(Bild)", 1200)}"\n\nTippe auf den Knopf, um die Antwort zu lesen und zu antworten.`,
        link: { url: userLink, label: closed ? "Meldung ansehen" : "Antwort lesen" },
      });
    }
  } catch (e: any) {
    console.error("[notify:fehler]", e?.message);
  }
}

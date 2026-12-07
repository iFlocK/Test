import { createHash } from "node:crypto";
import { limitStore } from "./store.mts";
import { HttpError } from "./security.mts";

// Brute-Force-Schutz light: pro IP 5 Fehlversuche / 15 Minuten, insgesamt 40 Fehlversuche / 15 Minuten.
const WINDOW = 15 * 60 * 1000;
const PER_IP = 5;
const GLOBAL = 40;

const ipKey = (ip: string) => "ip/" + createHash("sha256").update(ip || "unknown").digest("hex").slice(0, 24);

async function recent(key: string): Promise<number[]> {
  const now = Date.now();
  const rec = (await limitStore().get(key, { type: "json" })) as { fails: number[] } | null;
  return (rec?.fails || []).filter((t) => now - t < WINDOW);
}

export async function assertNotLimited(ip: string): Promise<void> {
  const [mine, all] = await Promise.all([recent(ipKey(ip)), recent("global")]);
  if (mine.length >= PER_IP || all.length >= GLOBAL) {
    const oldest = Math.min(...(mine.length >= PER_IP ? mine : all));
    const wait = Math.max(30, Math.ceil((oldest + WINDOW - Date.now()) / 1000));
    throw new HttpError(429, `Zu viele falsche Eingaben. Bitte warte ${Math.ceil(wait / 60)} Minute(n) und versuche es dann noch einmal.`, { retryAfter: wait });
  }
}

export async function registerFailure(ip: string): Promise<void> {
  const now = Date.now();
  for (const key of [ipKey(ip), "global"]) {
    const fails = await recent(key);
    fails.push(now);
    await limitStore().setJSON(key, { fails });
  }
}

export async function clearFailures(ip: string): Promise<void> {
  await limitStore().delete(ipKey(ip));
}

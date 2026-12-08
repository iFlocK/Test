import TREE from "../../public/triage-data.js";
import { HttpError } from "./security.mts";
import { CATEGORIES, settingsStore } from "./store.mts";

// Entscheidungsbäume (dieselbe Datei wie im Browser) – hier nur zum Prüfen von Unterkategorien und für Beschriftungen.
const tree = TREE as any;

export function findSub(subId: string): { cat: string; label: string } | null {
  const cat = String(subId || "").split(".")[0];
  const sub = tree.categories?.[cat]?.subs?.find((s: any) => s.id === subId);
  return sub ? { cat, label: sub.label } : null;
}

export function subLabelById(subId: string): string {
  return findSub(subId)?.label || subId;
}

const clean = (v: unknown, max: number, field: string, required = true): string => {
  if (typeof v !== "string") {
    if (!required && v == null) return "";
    throw new HttpError(400, `Eingrenzung: ${field} ist ungültig.`);
  }
  const t = v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (required && !t) throw new HttpError(400, `Eingrenzung: ${field} fehlt.`);
  if (t.length > max) throw new HttpError(400, `Eingrenzung: ${field} ist zu lang.`);
  return t;
};

export type Triage = {
  sub: string;
  subLabel: string;
  steps: { key: string; a: string }[];
  tips: { title: string; result: "half_nicht" }[];
  guess: string;
  urgent: boolean;
  summary: string;
};

export function buildSummary(category: string, t: Pick<Triage, "subLabel" | "steps" | "tips" | "guess">): string {
  const parts = [`${CATEGORIES[category] || category}, ${t.subLabel}.`];
  for (const s of t.steps) parts.push(`${s.key}: ${s.a}.`);
  for (const tip of t.tips) parts.push(`Tipp „${tip.title}“ probiert: half nicht.`);
  if (t.guess) parts.push(`Vermutung: ${t.guess}${/[.!?]$/.test(t.guess) ? "" : "."}`);
  return parts.join(" ").slice(0, 2000);
}

// Prüft die vom Browser gesendeten Eingrenzungsdaten (Typen, Längen, Anzahl) und baut die lesbare Zusammenfassung.
export function validateTriage(category: string, raw: any): Triage {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new HttpError(400, "Eingrenzung ist ungültig.");
  const subId = clean(raw.sub, 60, "Unterkategorie");
  const found = findSub(subId);
  if (!found || found.cat !== category) throw new HttpError(400, "Eingrenzung: Unterkategorie passt nicht zur Kategorie.");
  if (!Array.isArray(raw.steps) || raw.steps.length > 12) throw new HttpError(400, "Eingrenzung: zu viele Antworten.");
  if (raw.tips != null && (!Array.isArray(raw.tips) || raw.tips.length > 8)) throw new HttpError(400, "Eingrenzung: zu viele Tipps.");
  const steps = raw.steps.map((s: any) => {
    if (s === null || typeof s !== "object") throw new HttpError(400, "Eingrenzung: Antwort ist ungültig.");
    return { key: clean(s.key, 100, "Frage"), a: clean(s.a, 80, "Antwort") };
  });
  const tips = (raw.tips || []).map((t: any) => {
    if (t === null || typeof t !== "object") throw new HttpError(400, "Eingrenzung: Tipp ist ungültig.");
    return { title: clean(t.title, 100, "Tipp"), result: "half_nicht" as const };
  });
  const guess = clean(raw.guess, 240, "Vermutung", false);
  if (raw.urgent != null && typeof raw.urgent !== "boolean") throw new HttpError(400, "Eingrenzung: Dringlichkeit ist ungültig.");
  const t = { sub: subId, subLabel: found.label, steps, tips, guess, urgent: raw.urgent === true };
  return { ...t, summary: buildSummary(category, t) };
}

// Stille Statistik "selbst gelöst" (kein Ticket, keine Benachrichtigung)
export async function bumpSolved(subId: string): Promise<void> {
  const store = settingsStore();
  for (let i = 0; i < 6; i++) {
    const cur = await store.getWithMetadata("stats", { type: "json" });
    const data: any = (cur?.data as any) || { solved: { total: 0, subs: {} } };
    data.solved.total = (data.solved.total || 0) + 1;
    data.solved.subs[subId] = (data.solved.subs[subId] || 0) + 1;
    data.updatedAt = new Date().toISOString();
    const res = await store.setJSON("stats", data, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (res.modified) return;
  }
}

export async function readStats(): Promise<{ solvedTotal: number; bySub: { sub: string; label: string; count: number }[] }> {
  const data: any = (await settingsStore().get("stats", { type: "json" })) || { solved: { total: 0, subs: {} } };
  const bySub = Object.entries(data.solved.subs || {})
    .map(([sub, count]) => ({ sub, label: findSub(sub) ? `${CATEGORIES[findSub(sub)!.cat]} › ${subLabelById(sub)}` : sub, count: Number(count) }))
    .sort((a, b) => b.count - a.count);
  return { solvedTotal: data.solved.total || 0, bySub };
}

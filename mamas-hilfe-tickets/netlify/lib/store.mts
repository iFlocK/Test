import { getStore } from "@netlify/blobs";
import { HttpError } from "./security.mts";

// Alle Stores mit starker Konsistenz: Aenderungen sollen sofort sichtbar sein.
const S = (name: string) => getStore({ name, consistency: "strong" });
export const ticketsStore = () => S("tickets");
export const imagesStore = () => S("images");
export const settingsStore = () => S("settings");
export const pushStore = () => S("push");
export const limitStore = () => S("ratelimit");

export const CATEGORIES: Record<string, string> = {
  iphone: "iPhone",
  windows: "Windows-PC",
  wlan: "WLAN / Internet",
  drucker: "Drucker",
  outlook: "Outlook / E-Mail",
  office: "Word / Excel / Office",
  fernhilfe: "Fernhilfe (TeamViewer)",
  sonstiges: "Sonstiges",
};
export const STATUSES = ["neu", "in_arbeit", "wartet", "erledigt"];
export const PRIORITIES = ["niedrig", "normal", "hoch", "dringend"];

export const LIMITS = {
  text: 4000,
  images: 8,
  imageBytes: 4 * 1024 * 1024,
  json: 200 * 1024,
};

const tkey = (id: string) => `t/${id}`;

export async function getTicket(id: string): Promise<any | null> {
  if (!/^\d{1,9}$/.test(id)) return null;
  return await ticketsStore().get(tkey(id), { type: "json" });
}

export async function saveTicket(t: any): Promise<void> {
  await ticketsStore().setJSON(tkey(String(t.id)), t);
}

// Setzt ein Kennzeichen zurück, ohne gleichzeitige Änderungen zu überschreiben (nur bei unverändertem Stand speichern).
export async function clearTicketFlag(id: string, flag: string): Promise<void> {
  if (!/^\d{1,9}$/.test(id)) return;
  const store = ticketsStore();
  for (let i = 0; i < 5; i++) {
    const cur = await store.getWithMetadata(tkey(id), { type: "json" });
    const t: any = cur?.data;
    if (!t || !t[flag]) return;
    t[flag] = false;
    const res = await store.setJSON(tkey(id), t, { onlyIfMatch: cur!.etag });
    if (res.modified) return;
  }
}

export async function deleteTicket(id: string): Promise<void> {
  await ticketsStore().delete(tkey(id));
}

export async function listTickets(): Promise<any[]> {
  const store = ticketsStore();
  const { blobs } = await store.list({ prefix: "t/" });
  const all = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
  return all.filter(Boolean);
}

export async function nextNumber(): Promise<number> {
  const store = ticketsStore();
  for (let i = 0; i < 8; i++) {
    const cur = await store.getWithMetadata("meta/counter", { type: "json" });
    const n = ((cur?.data as any)?.n || 0) + 1;
    const res = await store.setJSON("meta/counter", { n }, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (res.modified) return n;
  }
  throw new HttpError(503, "Bitte noch einmal versuchen.");
}

export type Settings = {
  adminEmail: string;
  userEmail: string;
  userName: string;
  adminName: string;
  notifyAdminEmail: boolean;
  notifyAdminPush: boolean;
  notifyUserEmail: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  adminEmail: "",
  userEmail: "",
  userName: "",
  adminName: "",
  notifyAdminEmail: true,
  notifyAdminPush: true,
  notifyUserEmail: true,
};

export async function getSettings(envFn: (k: string) => string): Promise<Settings> {
  const stored = ((await settingsStore().get("main", { type: "json" })) as Partial<Settings>) || {};
  const s = { ...DEFAULT_SETTINGS, ...stored };
  if (!s.adminEmail) s.adminEmail = envFn("ADMIN_EMAIL");
  if (!s.userEmail) s.userEmail = envFn("USER_EMAIL");
  return s;
}

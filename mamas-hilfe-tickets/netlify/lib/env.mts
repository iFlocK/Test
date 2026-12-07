// Umgebungsvariablen lesen (Netlify-Laufzeit oder lokaler Entwicklungsserver).
export function env(name: string): string {
  const n = (globalThis as any).Netlify;
  const v = n?.env?.get ? n.env.get(name) : process.env[name];
  return typeof v === "string" ? v.trim() : "";
}

import { noShows } from "./kpi";

export type AttRow = { companyId: string | null; companyName: string; companyNo: string; eventId: string; title: string; art: string; date: string; registered: number; attended: number };
export type Sums = { registered: number; attended: number; noShows: number; pct: number | null };

export const quote = (ns: number, reg: number): number | null => (reg > 0 ? Math.round((ns / reg) * 1000) / 10 : null);

export function sums(rows: { registered: number; attended: number }[]): Sums {
  const registered = rows.reduce((s, r) => s + (r.registered || 0), 0);
  const attended = rows.reduce((s, r) => s + (r.attended || 0), 0);
  const ns = rows.reduce((s, r) => s + noShows(r.registered, r.attended), 0);
  return { registered, attended, noShows: ns, pct: quote(ns, registered) };
}

/** One row per company, summed over all activities; sorted by no-shows desc (ranking). */
export function byCompany(rows: AttRow[]) {
  const m = new Map<string, AttRow[]>();
  rows.forEach((r) => { const k = r.companyId ?? `—${r.companyName}`; m.set(k, [...(m.get(k) ?? []), r]); });
  return [...m.values()].map((g) => ({ companyId: g[0]!.companyId, companyName: g[0]!.companyName, companyNo: g[0]!.companyNo, activities: new Set(g.map((r) => r.eventId)).size, ...sums(g) }))
    .sort((a, b) => b.noShows - a.noShows || a.companyName.localeCompare(b.companyName));
}

/** One row per offer (grouped by title), counting distinct runs. */
export function byOffer(rows: AttRow[]) {
  const m = new Map<string, AttRow[]>();
  rows.forEach((r) => { const k = r.title.trim().toLowerCase(); m.set(k, [...(m.get(k) ?? []), r]); });
  return [...m.values()].map((g) => ({ title: g[0]!.title, art: [...new Set(g.map((r) => r.art))].join(", "), runs: new Set(g.map((r) => r.eventId)).size, ...sums(g) }))
    .sort((a, b) => b.noShows - a.noShows || a.title.localeCompare(b.title));
}

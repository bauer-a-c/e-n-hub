// Pure logic for "Eingabestatus": traffic light + timely-entry quota.
export type Light = "green" | "yellow" | "red";
export type Entry = { created_at: string | null; activity_date: string | null };
const DAY = 864e5;
const dayStart = (d: string | Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return +x; };

export function daysSince(iso: string | null | undefined, now: Date = new Date()): number | null {
  if (!iso) return null;
  return Math.max(0, Math.round((dayStart(now) - dayStart(iso)) / DAY));
}
/** green ≤ 7 days, yellow ≤ 14 days, red otherwise or no entry */
export function lightFor(days: number | null): Light {
  if (days === null) return "red";
  return days <= 7 ? "green" : days <= 14 ? "yellow" : "red";
}
export function agoLabel(days: number | null): string {
  if (days === null) return "Noch kein Eintrag";
  if (days === 0) return "Heute";
  if (days === 1) return "Gestern";
  return `vor ${days} Tagen`;
}
export function lastEntry(entries: Entry[]): string | null {
  let last: string | null = null;
  for (const e of entries) if (e.created_at && (!last || e.created_at > last)) last = e.created_at;
  return last;
}
/** Share of entries recorded within 7 days after the activity date. */
export function timelyQuota(entries: Entry[]): { timely: number; total: number; pct: number | null } {
  const valid = entries.filter((e) => e.created_at && e.activity_date);
  const timely = valid.filter((e) => (dayStart(e.created_at!) - dayStart(e.activity_date!)) / DAY <= 7).length;
  return { timely, total: valid.length, pct: valid.length ? Math.round((timely / valid.length) * 100) : null };
}
export const LIGHT_CLASS: Record<Light, string> = { green: "bg-status-green", yellow: "bg-status-yellow", red: "bg-status-red" };

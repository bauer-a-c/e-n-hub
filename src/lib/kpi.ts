// Pure KPI calculations. Kept free of I/O so they can be unit tested.
export const DEFAULT_KPI_TARGET = 100;

export type Visit = { id: string; company_id: string; visit_date: string; intent: string | null; topics: string[] | null; partner_org_id: string | null };
export type EventRow = { id: string; kind: string; title: string; date_from: string; run_no: number | null; event_mode: string | null; reached_estimate: number | null; satisfaction: number | null; partner_org_id: string | null };
export type Attendance = { event_id: string; company_id: string | null; registered: number; attended: number };
export type Project = { kind: string; funding: number | null; report_date: string; partner_org_id: string | null };
export type Company = { id: string; org_type: string; size: string };

export function progressPercent(value: number, target: number | null | undefined): number {
  const t = target && target > 0 ? target : DEFAULT_KPI_TARGET;
  return Math.round((value / t) * 1000) / 10;
}

export function noShows(registered: number, attended: number): number {
  return Math.max(0, (registered || 0) - (attended || 0));
}

export function quarterOf(date: string): string {
  const d = new Date(date);
  return `${d.getFullYear()} Q${Math.floor(d.getMonth() / 3) + 1}`;
}

export type Filter = { from?: string | undefined; to?: string | undefined; org?: string | undefined };
/** Partner orgs of a row: multi-select list, falling back to the legacy single column. */
export function partnersOf(r: { partner_org_ids?: string[] | null; partner_org_id?: string | null }): string[] {
  return r.partner_org_ids?.length ? r.partner_org_ids : r.partner_org_id ? [r.partner_org_id] : [];
}
// A row with several partners matches each partner's filter, but is still one row in totals (no double counting).
export function inFilter(date: string, org: string | null | string[], f: Filter): boolean {
  if (f.from && date < f.from) return false;
  if (f.to && date > f.to) return false;
  if (f.org && !(Array.isArray(org) ? org.includes(f.org) : org === f.org)) return false;
  return true;
}

function countBy<T>(rows: T[], key: (r: T) => string, inc: (r: T) => number = () => 1) {
  const m = new Map<string, number>();
  rows.forEach((r) => m.set(key(r), (m.get(key(r)) ?? 0) + inc(r)));
  return m;
}

export function isCompleteVisit(v: Visit) {
  return !!(v.company_id && v.visit_date && v.intent && v.topics && v.topics.length > 0);
}

export function pkpi1(visits: Visit[], companies: Company[]) {
  const ok = visits.filter(isCompleteVisit);
  const type = new Map(companies.map((c) => [c.id, c.org_type]));
  const byQ = new Map<string, { quarter: string; Unternehmen: number; Institution: number }>();
  ok.forEach((v) => {
    const q = quarterOf(v.visit_date);
    const e = byQ.get(q) ?? { quarter: q, Unternehmen: 0, Institution: 0 };
    if (type.get(v.company_id) === "Institution") e.Institution++; else e.Unternehmen++;
    byQ.set(q, e);
  });
  return { value: ok.length, series: [...byQ.values()].sort((a, b) => a.quarter.localeCompare(b.quarter)) };
}

export function pkpi2(visits: Visit[], events: EventRow[], attendance: Attendance[]) {
  const evIds = new Set(events.map((e) => e.id));
  const evDate = new Map(events.map((e) => [e.id, e.date_from]));
  const contacts = new Map<string, Set<string>>();
  const add = (c: string, k: string) => { if (!contacts.has(c)) contacts.set(c, new Set()); contacts.get(c)!.add(k); };
  visits.forEach((v) => add(v.company_id, `visit|${v.visit_date}`)); // same company + date + kind counts once
  attendance.forEach((a) => { if (a.company_id && a.attended > 0 && evIds.has(a.event_id)) add(a.company_id, `event|${a.event_id}|${evDate.get(a.event_id)}`); });
  let one = 0, twoThree = 0, more = 0;
  contacts.forEach((s) => { const n = s.size; if (n === 1) one++; else if (n <= 3) twoThree++; else more++; });
  return { value: twoThree + more, series: [
    { name: "1 Kontakt", value: one }, { name: "2–3 Kontakte", value: twoThree }, { name: "4+ Kontakte", value: more },
  ] };
}

export function pkpi3(events: EventRow[], attendance: Attendance[]) {
  const ev = events.filter((e) => e.kind === "veranstaltung");
  const att = countBy(attendance, (a) => a.event_id, (a) => a.attended || 0);
  const byQ = new Map<string, { quarter: string; aktiv: number; passiv: number }>();
  let reached = 0;
  ev.forEach((e) => {
    const q = quarterOf(e.date_from);
    const r = byQ.get(q) ?? { quarter: q, aktiv: 0, passiv: 0 };
    if (e.event_mode === "passiv") { r.passiv++; reached += e.reached_estimate ?? 0; } else { r.aktiv++; reached += att.get(e.id) ?? 0; }
    byQ.set(q, r);
  });
  return { value: ev.length, reached, series: [...byQ.values()].sort((a, b) => a.quarter.localeCompare(b.quarter)) };
}

export function pkpi4(events: EventRow[], attendance: Attendance[]) {
  const ws = events.filter((e) => e.kind === "workshop");
  const att = countBy(attendance, (a) => a.event_id, (a) => a.attended || 0);
  const runs = new Set(ws.map((w) => `${w.title.trim().toLowerCase()}|${w.run_no ?? ""}`));
  const byQ = new Map<string, { quarter: string; Workshops: number; Teilnehmende: number }>();
  ws.forEach((w) => {
    const q = quarterOf(w.date_from);
    const r = byQ.get(q) ?? { quarter: q, Workshops: 0, Teilnehmende: 0 };
    r.Workshops++; r.Teilnehmende += att.get(w.id) ?? 0; byQ.set(q, r);
  });
  const sats = ws.map((w) => w.satisfaction).filter((s): s is number => s != null);
  const satisfaction = sats.length ? Math.round((sats.reduce((a, b) => a + Number(b), 0) / sats.length) * 10) / 10 : null;
  const participants = ws.reduce((s, w) => s + (att.get(w.id) ?? 0), 0);
  return { value: runs.size, participants, satisfaction, series: [...byQ.values()].sort((a, b) => a.quarter.localeCompare(b.quarter)) };
}

export function pkpi5(projects: Project[]) {
  const by = countBy(projects, (p) => p.kind);
  const funding = projects.reduce((s, p) => s + Number(p.funding ?? 0), 0);
  return { value: projects.length, funding, series: [...by.entries()].map(([name, value]) => ({ name, value })) };
}

export function pkpi6(visits: Visit[]) {
  const m = new Map<string, number>();
  visits.forEach((v) => (v.topics ?? []).forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
  const series = [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  return { value: series.reduce((s, x) => s + x.value, 0), series };
}

export type NoShowPart = { registered: number; attended: number; noShows: number; pct: number | null };
/** No-show quote over workshops and active events (rows with attendance). */
export function noShowStats(events: Pick<EventRow, "id" | "kind">[], attendance: Attendance[]) {
  const kind = new Map(events.map((e) => [e.id, e.kind]));
  const mk = (): NoShowPart => ({ registered: 0, attended: 0, noShows: 0, pct: null });
  const r = { total: mk(), workshop: mk(), veranstaltung: mk() };
  attendance.forEach((a) => {
    const k = kind.get(a.event_id); if (!k) return;
    for (const p of [r.total, k === "workshop" ? r.workshop : r.veranstaltung]) {
      p.registered += a.registered || 0; p.attended += a.attended || 0; p.noShows += noShows(a.registered, a.attended);
    }
  });
  for (const p of Object.values(r)) p.pct = p.registered > 0 ? Math.round((p.noShows / p.registered) * 1000) / 10 : null;
  return r;
}

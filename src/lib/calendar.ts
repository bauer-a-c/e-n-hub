import ICAL from "ical.js";

export type CalendarEvent = { id: string; title: string; start: string; end: string; allDay: boolean; location: string; description: string };

/** Expands an iCal feed (incl. recurrences, exceptions, Outlook time zones) into occurrences in [from, to), sorted by start. */
export function upcomingEvents(ics: string, from: Date, to: Date, limit = 8): CalendarEvent[] {
  const root = new ICAL.Component(ICAL.parse(ics));
  for (const tz of root.getAllSubcomponents("vtimezone")) ICAL.TimezoneService.register(tz);
  const vevents = root.getAllSubcomponents("vevent");
  const masters = new Map<string, InstanceType<typeof ICAL.Event>>();
  const exceptions: InstanceType<typeof ICAL.Event>[] = [];
  for (const v of vevents) {
    const e = new ICAL.Event(v);
    if (e.isRecurrenceException()) exceptions.push(e); else masters.set(e.uid, e);
  }
  for (const ex of exceptions) masters.get(ex.uid)?.relateException(ex);
  const out: CalendarEvent[] = [];
  const push = (e: InstanceType<typeof ICAL.Event>, s: InstanceType<typeof ICAL.Time>, en: InstanceType<typeof ICAL.Time>) => {
    const start = s.toJSDate(); const end = en.toJSDate();
    if (end <= from || start >= to) return;
    out.push({ id: `${e.uid}-${start.toISOString()}`, title: e.summary || "(ohne Titel)", start: start.toISOString(), end: end.toISOString(), allDay: s.isDate, location: e.location || "", description: e.description || "" });
  };
  for (const e of masters.values()) {
    if (!e.isRecurring()) { push(e, e.startDate, e.endDate); continue; }
    const it = e.iterator(); let next; let guard = 0;
    while ((next = it.next()) && guard++ < 5000) {
      if (next.toJSDate() >= to) break;
      const d = e.getOccurrenceDetails(next);
      push(d.item, d.startDate, d.endDate);
    }
  }
  for (const ex of exceptions) if (!masters.has(ex.uid)) push(ex, ex.startDate, ex.endDate);
  return out.sort((a, b) => a.start.localeCompare(b.start)).slice(0, limit);
}

export function isCalendarUrl(url: string) {
  try { const u = new URL(url.trim().replace(/^webcal:/i, "https:")); return u.protocol === "https:"; } catch { return false; }
}

import { describe, expect, it } from "vitest";
import { isCalendarUrl, upcomingEvents } from "@/lib/calendar";

const ICS = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VTIMEZONE
TZID:W. Europe Standard Time
BEGIN:STANDARD
DTSTART:16010101T030000
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
RRULE:FREQ=YEARLY;INTERVAL=1;BYDAY=-1SU;BYMONTH=10
END:STANDARD
BEGIN:DAYLIGHT
DTSTART:16010101T020000
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
RRULE:FREQ=YEARLY;INTERVAL=1;BYDAY=-1SU;BYMONTH=3
END:DAYLIGHT
END:VTIMEZONE
BEGIN:VEVENT
UID:rec
SUMMARY:Jour fixe
RRULE:FREQ=WEEKLY;BYDAY=TU
EXDATE;TZID=W. Europe Standard Time:20261215T090000
DTSTART;TZID=W. Europe Standard Time:20261201T090000
DTEND;TZID=W. Europe Standard Time:20261201T100000
LOCATION:Heilbronn
END:VEVENT
BEGIN:VEVENT
UID:once
SUMMARY:Workshop
DTSTART:20261210T130000Z
DTEND:20261210T150000Z
END:VEVENT
END:VCALENDAR`;

describe("upcomingEvents", () => {
  it("expands recurrences, skips excluded dates and converts Outlook time zones", () => {
    const ev = upcomingEvents(ICS, new Date("2026-12-08T00:00:00Z"), new Date("2026-12-31T00:00:00Z"));
    expect(ev.map((e) => [e.title, e.start])).toEqual([
      ["Jour fixe", "2026-12-08T08:00:00.000Z"],
      ["Workshop", "2026-12-10T13:00:00.000Z"],
      ["Jour fixe", "2026-12-22T08:00:00.000Z"],
      ["Jour fixe", "2026-12-29T08:00:00.000Z"],
    ]);
    expect(ev[0]!.location).toBe("Heilbronn");
  });
  it("accepts only https/webcal addresses", () => {
    expect(isCalendarUrl("webcal://x.de/a.ics")).toBe(true);
    expect(isCalendarUrl("http://x.de/a.ics")).toBe(false);
  });
});

describe("groupByDay", () => {
  it("places multi-day events on every Berlin day and sorts by start", async () => {
    const { groupByDay } = await import("@/lib/calendar");
    const m = groupByDay([
      { id: "b", title: "B", start: "2026-12-02T09:00:00Z", end: "2026-12-02T10:00:00Z", allDay: false, location: "", description: "" },
      { id: "a", title: "A", start: "2026-12-01T23:30:00Z", end: "2026-12-03T23:00:00Z", allDay: false, location: "", description: "" },
      { id: "c", title: "C", start: "2026-12-04T23:00:00Z", end: "2026-12-05T23:00:00Z", allDay: true, location: "", description: "" },
    ]);
    expect(m.get("2026-12-01")).toBeUndefined();
    expect(m.get("2026-12-02")?.map((e) => e.id)).toEqual(["a", "b"]);
    expect(m.get("2026-12-03")?.map((e) => e.id)).toEqual(["a"]);
    expect(m.get("2026-12-04")).toBeUndefined();
    expect(m.get("2026-12-05")?.map((e) => e.id)).toEqual(["c"]);
    expect(m.get("2026-12-06")).toBeUndefined();
  });
});

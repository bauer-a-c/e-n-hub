import { describe, it, expect } from "vitest";
import { progressPercent, DEFAULT_KPI_TARGET, noShows, pkpi2 } from "@/lib/kpi";

describe("KPI rules", () => {
  it("default target is 100", () => expect(DEFAULT_KPI_TARGET).toBe(100));
  it("progress is share of target (missing target falls back to 100)", () => {
    expect(progressPercent(40, 100)).toBe(40);
    expect(progressPercent(40, null)).toBe(40);
    expect(progressPercent(30, 60)).toBe(50);
  });
  it("no-shows = registered minus attended", () => expect(noShows(10, 7)).toBe(3));
  it("repeat interaction: same company, same date visit counts once", () => {
    const v = (d: string) => ({ id: d, company_id: "c1", visit_date: d, intent: "x", topics: ["a"], partner_org_id: null });
    expect(pkpi2([v("2026-01-01"), v("2026-01-01")], [], []).value).toBe(0);
    expect(pkpi2([v("2026-01-01"), v("2026-02-01")], [], []).value).toBe(1);
  });
});

import { inFilter as _inF, partnersOf as _po, pkpi5 as _p5 } from "@/lib/kpi";
describe("mehrere Partner", () => {
  it("Eintrag mit zwei Partnern zählt bei jedem Partner, im Gesamtergebnis aber nur einmal", () => {
    const p = { kind: "Skizze", funding: 0, report_date: "2026-01-01", partner_org_id: "A", partner_org_ids: ["A", "B"] };
    expect(_inF(p.report_date, _po(p), { org: "A" })).toBe(true);
    expect(_inF(p.report_date, _po(p), { org: "B" })).toBe(true);
    expect(_inF(p.report_date, _po(p), { org: "C" })).toBe(false);
    expect(_p5([p].filter((x) => _inF(x.report_date, _po(x), {}))).value).toBe(1);
  });
});

import { noShowStats } from "@/lib/kpi";
describe("noShowStats", () => {
  it("splits workshops and events and ignores unknown events", () => {
    const ev = [{ id: "w", kind: "workshop" }, { id: "v", kind: "veranstaltung" }];
    const s = noShowStats(ev, [
      { event_id: "w", company_id: null, registered: 10, attended: 8 },
      { event_id: "v", company_id: null, registered: 10, attended: 5 },
      { event_id: "x", company_id: null, registered: 50, attended: 0 },
    ]);
    expect(s.workshop.pct).toBe(20); expect(s.veranstaltung.pct).toBe(50); expect(s.total.pct).toBe(35);
  });
  it("returns null without registrations", () => expect(noShowStats([], []).total.pct).toBeNull());
});

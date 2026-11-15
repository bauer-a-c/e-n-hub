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

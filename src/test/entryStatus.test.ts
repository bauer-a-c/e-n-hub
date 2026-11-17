import { describe, expect, it } from "vitest";
import { daysSince, lightFor, timelyQuota } from "@/lib/entryStatus";
describe("Eingabestatus", () => {
  it("Ampel: grün bis 7, gelb bis 14, danach rot", () => {
    expect(lightFor(7)).toBe("green"); expect(lightFor(8)).toBe("yellow");
    expect(lightFor(14)).toBe("yellow"); expect(lightFor(15)).toBe("red"); expect(lightFor(null)).toBe("red");
  });
  it("Tage seit letztem Eintrag", () => {
    expect(daysSince("2026-11-05T10:00:00", new Date("2026-11-17T09:00:00"))).toBe(12);
  });
  it("Quote: Erfassung innerhalb 7 Tagen nach Aktivität", () => {
    const q = timelyQuota([
      { activity_date: "2026-11-01", created_at: "2026-11-08T12:00:00" },
      { activity_date: "2026-11-01", created_at: "2026-11-09T12:00:00" },
    ]);
    expect(q).toEqual({ timely: 1, total: 2, pct: 50 });
  });
});

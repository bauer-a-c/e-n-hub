import { describe, it, expect } from "vitest";
import { sums, byCompany, byOffer, type AttRow } from "@/lib/attendanceStats";
const r = (c: string, e: string, title: string, reg: number, att: number): AttRow => ({ companyId: c, companyName: c, companyNo: "", eventId: e, title, art: "Workshop", date: "2026-01-01", registered: reg, attended: att });
const rows = [r("A", "e1", "KI", 10, 8), r("A", "e2", "KI", 5, 5), r("B", "e1", "KI", 4, 0), r("B", "e3", "CAD", 2, 3)];
describe("Teilnahmen-Auswertung", () => {
  it("Quote = No-Shows / angemeldet", () => expect(sums(rows)).toEqual({ registered: 21, attended: 16, noShows: 6, pct: 28.6 }));
  it("je Firma: Rangliste nach No-Shows, Aktivitäten gezählt", () => {
    const c = byCompany(rows);
    expect(c.map((x) => [x.companyName, x.noShows, x.activities])).toEqual([["B", 4, 2], ["A", 2, 2]]);
  });
  it("je Angebot: Durchführungen nach Titel", () => {
    expect(byOffer(rows).map((x) => [x.title, x.runs, x.noShows])).toEqual([["KI", 2, 6], ["CAD", 1, 0]]);
  });
});

import { describe, expect, it } from "vitest";
import { billingTotal, initialBilling, parseAmount, sectionTotal } from "@/lib/billing";

describe("Veranstaltungsabrechnung", () => {
  it("liest deutsche Beträge", () => {
    expect(parseAmount("1.234,50")).toBe(1234.5);
    expect(parseAmount("12.5")).toBe(12.5);
    expect(parseAmount("")).toBe(0);
  });
  it("summiert Blöcke und Gesamtbetrag wie die Vorlage", () => {
    const b = initialBilling({ title: "WS", date_from: "2026-12-08", responsible_initials: ["LST"] }, "WFG");
    b.sections[1]!.rows[0]!.cost = "200";
    b.sections[3]!.rows[0]!.cost = "38,50";
    expect(sectionTotal(b.sections[3]!)).toBe(38.5);
    expect(billingTotal(b)).toBe(238.5);
  });
  it("öffnet jeden Kostenblock mit genau einer leeren Zeile", () => {
    const b = initialBilling({ title: "WS", date_from: "2026-12-08" }, "WFG");
    expect(b.sections.map((s) => s.title)).toEqual([
      "Teilnahmegebühren",
      "Veranstaltungsort",
      "Öffentlichkeitsarbeit",
      "Bewirtung",
      "Sonstiges",
    ]);
    for (const s of b.sections) {
      expect(s.rows).toHaveLength(1);
      expect(s.rows[0]!.label).toBe("");
      expect(s.rows[0]!.cost).toBe("");
      expect(s.rows[0]!.receipt).toBe("");
    }
  });
  it("füllt Name, Ort und Kürzel aus der Veranstaltung vor", () => {
    const b = initialBilling({ title: "Auftakt", date_from: "2026-12-08", location: "74072", responsible_initials: ["LST", "LEW"] }, "WFG");
    expect(b.event_name).toBe("Auftakt");
    expect(b.venue).toBe("74072");
    expect(b.initials).toBe("LST, LEW");
    expect(b.cost_center).toBe("6612 -223");
  });
});

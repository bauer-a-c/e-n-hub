import { describe, expect, it } from "vitest";
import { auditSnapshot, auditTarget, changedAuditFields, groupAuditDays, type AuditEntry } from "@/lib/auditFieldLabels";

const entry = (patch: Partial<AuditEntry> = {}): AuditEntry => ({ id: 1, table_name: "events", row_id: "event-1", action: "UPDATE", changed_by: "user-1", changed_at: "2026-11-24T07:43:00Z", old_data: {}, new_data: {}, ...patch });
describe("Änderungsprotokoll", () => {
  it("zeigt mehrere geänderte Felder, nicht die Werte", () => {
    expect(changedAuditFields(entry({ old_data: { title: "Alt", format: "Online" }, new_data: { title: "Neu", format: "Präsenz" } }))).toEqual(["Durchführungsform", "Titel"]);
  });
  it("blendet technische Auditänderungen aus", () => {
    expect(changedAuditFields(entry({ old_data: { id: "1", updated_at: "alt", updated_by: "a", created_by_initials: "AB" }, new_data: { id: "2", updated_at: "neu", updated_by: "b", created_by_initials: "CD" } }))).toEqual([]);
  });
  it("erkennt Löschen eines Feldinhalts und unveränderte Arrays", () => {
    expect(changedAuditFields(entry({ old_data: { notes: "Text", topics: ["A", "B"] }, new_data: { notes: null, topics: ["A", "B"] } }))).toEqual(["Bemerkungen"]);
  });
  it("zeigt bei Anlegen und Löschen keine Änderungsfeldliste", () => {
    for (const action of ["INSERT", "DELETE"]) expect(changedAuditFields(entry({ action, old_data: { title: "Alt" }, new_data: { title: "Neu" } }))).toEqual([]);
  });
  it("fasst beide Partnerspalten als ein Feld zusammen", () => {
    expect(changedAuditFields(entry({ old_data: { partner_org_id: "a", partner_org_ids: ["a"] }, new_data: { partner_org_id: "b", partner_org_ids: ["b"] } }))).toEqual(["Verantwortliche Partner"]);
  });
  it("öffnet standardmäßig nur den jüngsten Kalendertag", () => {
    const groups = groupAuditDays([entry({ id: 2, changed_at: "2026-11-22T10:00:00Z" }), entry(), entry({ id: 3, changed_at: "2026-11-23T10:00:00Z" })]);
    expect(groups.map(({ day, defaultOpen }) => ({ day, defaultOpen }))).toEqual([{ day: "2026-11-24", defaultOpen: true }, { day: "2026-11-23", defaultOpen: false }, { day: "2026-11-22", defaultOpen: false }]);
  });
  it("gruppiert nach Berliner Tagen, nicht UTC", () => {
    const groups = groupAuditDays([entry({ changed_at: "2026-11-23T23:30:00Z" }), entry({ id: 2, changed_at: "2026-11-24T07:43:00Z" })]);
    expect(groups).toHaveLength(1); expect(groups[0]?.day).toBe("2026-11-24"); expect(groups[0]?.entries.map((row) => row.id)).toEqual([2, 1]);
  });
  it("verweist bei Teilnahmen auf den zugehörigen Workshop", () => {
    expect(auditTarget(entry({ table_name: "attendance", new_data: { event_id: "workshop-1" } }))).toEqual({ table: "events", id: "workshop-1" });
  });
  it("zeigt für gelöschte Einträge den alten Stand", () => {
    expect(auditSnapshot(entry({ action: "DELETE", old_data: { title: "Letzter Stand" }, new_data: null }))).toEqual({ title: "Letzter Stand" });
  });
});
import { describe, expect, it } from "vitest";
import { missingWorkshopAgreements } from "@/lib/coopWarning";

const companies = [
  { id: "missing", name: "Ohne Vereinbarung", coop_agreement: false },
  { id: "unknown", name: "Keine Angabe", coop_agreement: null },
  { id: "signed", name: "Mit Vereinbarung", coop_agreement: true },
];
const attendance = companies.map((company) => ({ company_id: company.id, attended: 1 }));

describe("Workshop cooperation warnings", () => {
  it("warns for participating companies with no agreement, including unspecified agreements", () => {
    expect(missingWorkshopAgreements({ kind: "workshop", attendance }, companies).map((c) => c.id)).toEqual(["missing", "unknown"]);
  });
  it("does not warn for registered companies when nobody attended", () => {
    expect(missingWorkshopAgreements({ kind: "workshop", attendance: [{ company_id: "missing", attended: 0 }] }, companies)).toEqual([]);
  });
  it("does not warn for events other than workshops", () => {
    expect(missingWorkshopAgreements({ kind: "event", attendance }, companies)).toEqual([]);
  });
  it("removes the warning once the agreement is recorded", () => {
    expect(missingWorkshopAgreements({ kind: "workshop", attendance }, companies.map((c) => ({ ...c, coop_agreement: true })))).toEqual([]);
  });
  it("ignores archived workshops", () => {
    expect(missingWorkshopAgreements({ kind: "workshop", archived_at: "2026-11-23", attendance }, companies)).toEqual([]);
  });
  it("ignores rows without a company and lists each company only once", () => {
    expect(missingWorkshopAgreements({ kind: "workshop", attendance: [{ company_id: null, attended: 2 }, { company_id: "missing", attended: 1 }, { company_id: "missing", attended: 3 }] }, companies).map((c) => c.id)).toEqual(["missing"]);
  });
});
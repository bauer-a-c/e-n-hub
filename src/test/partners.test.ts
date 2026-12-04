import { describe, it, expect } from "vitest";
import { filterPartnerGroups, groupPartnersByOrganization, sortMembersByLastName, validatePartner, isValidUrl, type Partner } from "@/lib/partners";
const ok = { first_name: "Anna", last_name: "Muster", initials: "AM", org_id: "o1", responsibility: "Workshops", hub_role: "Koordination" };
describe("partners", () => {
  it("valid partner", () => expect(validatePartner(ok)).toEqual([]));
  it("requires Kürzel", () => expect(validatePartner({ ...ok, initials: "" })).toContain("Kürzel wählen."));
  it("requires Organisation", () => expect(validatePartner({ ...ok, org_id: "" })).toContain("Organisation wählen."));
  it("url check", () => { expect(isValidUrl("abc")).toBe(false); expect(isValidUrl("https://wfg.de")).toBe(true); });
});

describe("partner contact fields", () => {
  it("accepts a valid phone number and e-mail", () => {
    expect(validatePartner({ ...ok, phone: "+49 821 123456", email: "Anna.Muster@WFG.de" })).toEqual([]);
  });
  it("leaves both fields optional", () => {
    expect(validatePartner({ ...ok, phone: "   ", email: "" })).toEqual([]);
  });
  it("rejects an e-mail without domain", () => {
    expect(validatePartner({ ...ok, email: "anna.muster@" })).toContain("E-Mail-Adresse ungültig (z. B. name@organisation.de).");
  });
  it("rejects a phone number without enough digits", () => {
    expect(validatePartner({ ...ok, phone: "abc" })).toContain("Telefonnummer ungültig (nur Ziffern, optional +, Leerzeichen oder Bindestrich).");
  });
});

describe("dashboard partner grouping", () => {
  const orgs = [{ id: "o1", name: "Wirtschaftsförderung" }, { id: "o2", name: "Bildungswerk" }];
  const items: Partner[] = [
    { ...ok, id: "z", first_name: "Anna", last_name: "Zimmer", org_id: "o1" },
    { ...ok, id: "b", first_name: "Zoe", last_name: "Bauer", org_id: "o1" },
    { ...ok, id: "a", first_name: "Max", last_name: "Muster", org_id: "o2" },
  ];
  it("sorts advisory members across organizations by last name without mutating input", () => {
    expect(sortMembersByLastName(items).map((p) => p.id)).toEqual(["b", "a", "z"]);
    expect(items.map((p) => p.id)).toEqual(["z", "b", "a"]);
  });
  it("creates alphabetically ordered sections per organization", () => {
    expect(groupPartnersByOrganization(items, orgs).map((group) => [group.name, group.partners.map((p) => p.id)])).toEqual([
      ["Bildungswerk", ["a"]], ["Wirtschaftsförderung", ["b", "z"]],
    ]);
  });
  it("orders people by last name instead of first name", () => {
    expect(groupPartnersByOrganization(items, orgs).find((group) => group.id === "o1")?.partners.map((p) => p.last_name)).toEqual(["Bauer", "Zimmer"]);
    expect(items.map((p) => p.id)).toEqual(["z", "b", "a"]);
  });
  it("uses first name as a tie breaker and keeps missing organizations visible", () => {
    const partners = [{ ...items[0], ...ok, id: "2", first_name: "Zoe", org_id: "missing" }, { ...ok, id: "1", first_name: "Anna", org_id: "missing" }];
    expect(groupPartnersByOrganization(partners, orgs).map((group) => [group.name, group.partners.map((p) => p.id)])).toEqual([["Ohne Organisation", ["1", "2"]]]);
  });
});

describe("dashboard partner organization filter", () => {
  const groups = [{ id: "o1", name: "Bildungswerk", partners: [] }, { id: "o2", name: "Wirtschaftsförderung", partners: [] }];
  it("keeps every section when no organization is selected", () => {
    expect(filterPartnerGroups(groups, null).map((group) => group.id)).toEqual(["o1", "o2"]);
  });
  it("shows only the selected organization", () => {
    expect(filterPartnerGroups(groups, "o2").map((group) => group.id)).toEqual(["o2"]);
  });
  it("does not mutate the original sections", () => {
    filterPartnerGroups(groups, "o1");
    expect(groups.map((group) => group.id)).toEqual(["o1", "o2"]);
  });
});

import { addNetwork, validateAdvisory, sortAdvisoryMembers } from "@/lib/partners";
describe("Projektbeirat", () => {
  const m = { organization: "IHK", function: "Vorsitz", industry: "28 – Maschinenbau", member_since: "2026-01-01", networks: [] };
  it("valid with only required fields", () => expect(validateAdvisory(m)).toEqual([]));
  it("requires Organisation, Funktion, Branche, Mitgliedschaft seit", () => expect(validateAdvisory({ networks: [] })).toEqual(["Organisation angeben.", "Funktion angeben.", "Branche wählen.", "Mitgliedschaft seit angeben."]));
  it("adds networks without blanks or duplicates", () => { expect(addNetwork(["A"], " b ")).toEqual(["A", "b"]); expect(addNetwork(["A"], "a")).toEqual(["A"]); expect(addNetwork(["A"], " ")).toEqual(["A"]); });
  it("sorts by Organisation", () => expect(sortAdvisoryMembers([{ ...m, id: "2", organization: "Zoll" }, { ...m, id: "1", organization: "Amt" }]).map((x) => x.id)).toEqual(["1", "2"]));
});

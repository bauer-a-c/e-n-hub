import { describe, it, expect } from "vitest";
import { validatePartner, isValidUrl } from "@/lib/partners";
const ok = { first_name: "Anna", last_name: "Muster", initials: "AM", org_id: "o1", responsibility: "Workshops", hub_role: "Koordination" };
describe("partners", () => {
  it("valid partner", () => expect(validatePartner(ok)).toEqual([]));
  it("requires Kürzel", () => expect(validatePartner({ ...ok, initials: "" })).toContain("Kürzel wählen."));
  it("requires Organisation", () => expect(validatePartner({ ...ok, org_id: "" })).toContain("Organisation wählen."));
  it("url check", () => { expect(isValidUrl("abc")).toBe(false); expect(isValidUrl("https://wfg.de")).toBe(true); });
});

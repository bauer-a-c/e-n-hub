import { describe, it, expect } from "vitest";
import { validatePartner, isValidUrl } from "@/lib/partners";
const ok = { name: "WFG", logo: "data:x", description: "d", role: "r", links: [] };
describe("partners", () => {
  it("valid partner", () => expect(validatePartner(ok)).toEqual([]));
  it("requires logo", () => expect(validatePartner({ ...ok, logo: "" })).toContain("Logo hochladen."));
  it("max 500 chars", () => expect(validatePartner({ ...ok, description: "a".repeat(501) }).length).toBe(1));
  it("rejects bad url", () => { expect(isValidUrl("abc")).toBe(false); expect(isValidUrl("https://wfg.de")).toBe(true); expect(validatePartner({ ...ok, links: [{ label: "x", url: "x" }] }).length).toBe(1); });
});

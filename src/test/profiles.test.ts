import { describe, it, expect } from "vitest";
import { validateProfile } from "@/lib/profiles";
const ok = { category: "Netzwerk", name: "X", description: "kurz", partner_ids: ["a"], rhythm: "jährlich", format: "hybrid" };
describe("validateProfile", () => {
  it("akzeptiert vollständigen Steckbrief", () => expect(validateProfile(ok)).toEqual([]));
  it("lehnt Beschreibung über 300 Zeichen ab", () => expect(validateProfile({ ...ok, description: "a".repeat(301) }).length).toBe(1));
  it("akzeptiert genau 300 Zeichen", () => expect(validateProfile({ ...ok, description: "a".repeat(300) })).toEqual([]));
  it("verlangt mindestens einen Partner", () => expect(validateProfile({ ...ok, partner_ids: [] }).length).toBe(1));
  it("lehnt unbekannte Kategorie und Form ab", () => expect(validateProfile({ ...ok, category: "Sonstiges", format: "online" }).length).toBe(2));
});

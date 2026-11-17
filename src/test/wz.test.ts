import { describe, it, expect } from "vitest";
import { WZ_DIVISIONS, WZ_SECTIONS, wzSection } from "@/lib/wz";
describe("WZ 2025", () => {
  it("hat Abschnitte A bis V", () => { expect(Object.keys(WZ_SECTIONS)[0]).toBe("A"); expect(Object.keys(WZ_SECTIONS).at(-1)).toBe("V"); });
  it("nur zweistellige Abteilungen", () => { expect(WZ_DIVISIONS.every((d) => /^\d{2}$/.test(d.code))).toBe(true); });
  it("leitet Abschnitt ab", () => { expect(wzSection("28 – Maschinenbau")).toMatch(/^C – /); expect(wzSection("01 – x")).toMatch(/^A – /); expect(wzSection("")).toBe(""); });
});

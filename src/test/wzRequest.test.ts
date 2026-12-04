import { describe, it, expect } from "vitest";
import { isWzRequest, toWzRequest, wzRequestText, matchesWz } from "@/lib/wzRequest";
describe("WZ-Antrag", () => {
  it("kennzeichnet Freitextwunsch als beantragt", () => {
    const v = toWzRequest("  Raumfahrt ");
    expect(isWzRequest(v)).toBe(true);
    expect(wzRequestText(v)).toBe("Raumfahrt");
  });
  it("leerer Wunsch ergibt keinen Wert", () => { expect(toWzRequest("  ")).toBe(""); });
  it("offizieller WZ ist kein Antrag", () => { expect(isWzRequest("28 – Maschinenbau")).toBe(false); });
  it("sucht nach Code und Bezeichnung", () => {
    expect(matchesWz("28 – Maschinenbau", "28")).toBe(true);
    expect(matchesWz("28 – Maschinenbau", "maschinen")).toBe(true);
    expect(matchesWz("28 – Maschinenbau", "Hochbau")).toBe(false);
  });
});

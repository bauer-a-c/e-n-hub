import { describe, expect, it } from "vitest";
import { WZ_DIVISIONS, wzSection } from "@/lib/wz";
import { visibleWz, setWzVisibility } from "@/lib/wzVisibility";
import { validateRows } from "@/lib/companyImport";

describe("WZ visibility", () => {
  it("keeps the complete official list visible by default", () => {
    expect(visibleWz()).toEqual(WZ_DIVISIONS);
  });
  it("hides and restores an individual code without changing the official list", () => {
    const settings = setWzVisibility({}, ["28"], false);
    expect(visibleWz(settings).some((d) => d.code === "28")).toBe(false);
    expect(WZ_DIVISIONS.find((d) => d.code === "28")?.title).toBe("Maschinenbau");
    expect(visibleWz(setWzVisibility(settings, ["28"], true))).toEqual(WZ_DIVISIONS);
  });
  it("hides and restores a whole section and leaves other sections unchanged", () => {
    const codes = WZ_DIVISIONS.filter((d) => d.section === "F").map((d) => d.code);
    expect(codes).toEqual(["41", "42", "43"]);
    const hidden = setWzVisibility({ hidden_codes: ["01"] }, codes, false);
    expect(visibleWz(hidden).filter((d) => d.section === "F")).toEqual([]);
    expect(visibleWz(hidden).some((d) => d.code === "28")).toBe(true);
    expect(setWzVisibility(hidden, codes, true)).toEqual({ hidden_codes: ["01"] });
  });
  it("keeps historical codes readable and section assignments intact", () => {
    setWzVisibility({}, ["28"], false);
    expect(wzSection("28 – Maschinenbau")).toBe("C – VERARBEITENDES GEWERBE");
  });
  it("allows hiding every code without falling back to defaults", () => {
    expect(visibleWz(setWzVisibility({}, WZ_DIVISIONS.map((d) => d.code), false))).toEqual([]);
  });
  it("rejects hidden codes during import while accepting visible codes", () => {
    const options = visibleWz({ hidden_codes: ["42"] }).map((d) => `${d.code} – ${d.title}`);
    const rows = validateRows([
      ["Name", "Postleitzahl", "Ort", "Wirtschaftszweig", "Organisationstyp", "Größe"],
      ["Firma A", "86150", "Augsburg", "42", "Unternehmen", "klein"],
      ["Firma B", "86150", "Augsburg", "41", "Unternehmen", "klein"],
    ], { industry: options, org_type: ["Unternehmen"], size: ["klein"] }, []);
    expect(rows[0]?.errors).toContain("Wirtschaftszweig „42“ nicht in Auswahlliste");
    expect(rows[1]?.errors).toEqual([]);
    expect(rows[1]?.data.industry).toBe("41 – Hochbau");
  });
});
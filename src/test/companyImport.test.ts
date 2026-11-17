import { describe, it, expect } from "vitest";
import { validateRows, parseDate } from "@/lib/companyImport";
const opts = { industry: ["Automotive"], org_type: ["Unternehmen"], size: ["KMU"] };
const head = ["Name*", "Postleitzahl*", "Ort*", "Website", "Branche*", "Organisationstyp*", "Größe*", "Kooperationsvereinbarung", "Kooperationsdatum", "Kooperationslink"];
describe("company import", () => {
  it("flags missing required fields", () => {
    const r = validateRows([head, ["Foo", "",  "Ulm", "", "Automotive", "Unternehmen", "KMU"]], opts, []);
    expect(r[0]!.errors).toContain("Postleitzahl fehlt");
  });
  it("matches options case-insensitively and rejects unknown", () => {
    const r = validateRows([head, ["Foo", "Ulm",  "Ulm", "", "automotive", "Unternehmen", "Riesig"]], opts, []);
    expect(r[0]!.data.industry).toBe("Automotive");
    expect(r[0]!.errors).toContain("Größe „Riesig“ nicht in Auswahlliste");
  });
  it("requires Ort and accepts WZ code", () => {
    const r = validateRows([head, ["Foo", "89073", "", "", "28", "Unternehmen", "KMU"]], { ...opts, industry: ["28 – Maschinenbau"] }, []);
    expect(r[0]!.errors).toContain("Ort fehlt");
    expect(r[0]!.data.industry).toBe("28 – Maschinenbau");
  });
  it("detects duplicates against existing and within file", () => {
    const r = validateRows([head, ["Bosch GmbH", "Ulm",  "Ulm", "", "Automotive", "Unternehmen", "KMU"], ["Bosch", "Ulm",  "Ulm", "", "Automotive", "Unternehmen", "KMU"]], opts, [{ name: "Robert Bosch", company_no: "UN-0001" }]);
    expect(r[0]!.dupes).toEqual(["Robert Bosch (UN-0001)"]);
    expect(r[1]!.dupes).toContain("Zeile 2: Bosch GmbH");
  });
  it("parses German dates and ja", () => {
    expect(parseDate("3.2.2026")).toBe("2026-02-03");
    const r = validateRows([head, ["Foo", "Ulm",  "Ulm", "", "Automotive", "Unternehmen", "KMU", "ja", "01.01.2026"]], opts, []);
    expect(r[0]!.data.coop_agreement).toBe(true); expect(r[0]!.errors).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { createNewsletterText, newsletterTextDetails, newsletterTextPeriod, orderedNewsletterTextItems } from "@/lib/newsletterExport";
import { emptyNewsletter } from "@/lib/newsletter";
const item = { ...emptyNewsletter, title: "Workshop", category: "Information", start_date: "2026-11-09", start_time: "11:00:00", end_time: "12:00:00", location: "Online", teaser_text: "Weiterbildung fördern.", target_url: "https://example.org", graphic_status: "JA", graphic_path_or_note: "" };
describe("Newsletter text export", () => {
  it("formats the supplied single-day example", () => expect(newsletterTextDetails(item)).toBe("09. November 2026 | 11 bis 12 Uhr | Online"));
  it("keeps minutes and removes zero minutes", () => expect(newsletterTextDetails({ ...item, start_date: "2026-11-26", start_time: "10:30:00", location: "Digital" })).toBe("26. November 2026 | 10:30 bis 12 Uhr | Digital"));
  it("formats same-month ranges as in the screenshot", () => expect(newsletterTextDetails({ ...item, start_date: "2027-01-01", end_date: "2027-01-05", start_time: "08:00", end_time: "09:30", location: "Online via Zoom" })).toBe("1.–5. Januar 2027 | 8 bis 9:30 Uhr | Online via Zoom"));
  it("includes additional info without empty separators", () => expect(newsletterTextDetails({ ...item, start_date: "2026-12-11", start_time: null, end_time: null, location: "Heilbronn", additional_info: "1 Präsenztag" })).toBe("11. Dezember 2026 | Heilbronn | 1 Präsenztag"));
  it("handles dates crossing months and years", () => expect(newsletterTextPeriod("2026-12-30", "2027-01-02")).toBe("30. Dezember 2026–02. Januar 2027"));
  it("omits missing dates", () => expect(newsletterTextDetails({ ...item, start_date: null, start_time: null, end_time: null })).toBe("Online"));
  it("sorts by start date then time with undated entries last without mutation", () => {
    const source = [{ ...item, title: "Zeitlos", start_date: null }, { ...item, title: "Später", start_time: "14:00" }, { ...item, title: "Früher" }];
    expect(orderedNewsletterTextItems(source).map((x) => x.title)).toEqual(["Früher", "Später", "Zeitlos"]);
    expect(source.map((x) => x.title)).toEqual(["Zeitlos", "Später", "Früher"]);
  });
  it("groups categories and orders each category chronologically", () => {
    const { text } = createNewsletterText([{ ...item, category: "Wissensaufbau", title: "Wissen" }, { ...item, category: "Netzwerk", title: "Netzwerken" }, { ...item, title: "Später", start_date: "2026-12-01" }, { ...item, title: "Früher" }], { name: "Ausgabe" });
    expect(text.indexOf("INFORMATION")).toBeLessThan(text.indexOf("NETZWERK"));
    expect(text.indexOf("NETZWERK")).toBeLessThan(text.indexOf("WISSENSAUFBAU"));
    expect(text.indexOf("Früher")).toBeLessThan(text.indexOf("Später"));
  });
  it("retains teaser and links including an optional empty graphic path", () => {
    const { text, filename } = createNewsletterText([item], { name: "Sonderausgabe KI" }, new Date(2026, 11, 4));
    expect(text).toContain("Weiterbildung fördern."); expect(text).toContain("Ziellink: https://example.org"); expect(text).toContain("Grafik: Ja\nPfad: \n");
    expect(filename).toBe("2026.12.04_Newsletter_Sonderausgabe KI.txt");
  });
  it("exports empty issues without inventing contributions", () => expect(createNewsletterText([], { name: "Leer" }).text).toBe(""));
});

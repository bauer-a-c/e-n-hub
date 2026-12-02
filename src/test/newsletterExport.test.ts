import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { createNewsletterWorkbook } from "@/lib/newsletterExport";
import { emptyNewsletter, type NewsletterSnapshot } from "@/lib/newsletter";

describe("Newsletter template export", () => {
  it("exports every input in its original column and preserves the two header rows", async () => {
    const template = new ExcelJS.Workbook(); const ws = template.addWorksheet("Newsletter");
    ws.getCell("A1").value = "Interne Informationen"; ws.mergeCells("A1:C1"); ws.getColumn(5).width = 66.71;
    template.addWorksheet("Drop-Down Daten");
    const bytes = await template.xlsx.writeBuffer();
    const item = { ...emptyNewsletter, status: "In Bearbeitung", title: "Workshop", category: "Wissensaufbau", comments: "Kommentar", start_date: "2026-12-01", end_date: "2026-12-03", start_time: "09:00:00", end_time: "11:00:00", location: "Heilbronn", additional_info: "2 Tage", teaser_text: "Ein kurzer Teaser", target_url: "https://example.org", graphic_status: "JA", graphic_path_or_note: "SharePoint Grafik", responsible_person: "Projektpartner" } as NewsletterSnapshot;
    const { workbook } = await createNewsletterWorkbook([item], { name: "Sonderausgabe KI" }, bytes as ArrayBuffer);
    const result = workbook.getWorksheet("Newsletter");
    expect(result?.getCell("A3").value).toBe("In Bearbeitung"); expect(result?.getCell("B3").value).toBe("Projektpartner"); expect(result?.getCell("C3").value).toBe("Kommentar"); expect(result?.getCell("D3").value).toBe("Wissensaufbau"); expect(result?.getCell("E3").value).toBe("Workshop");
    expect(result?.getCell("F3").value).toEqual(new Date("2026-12-01T00:00:00Z")); expect(result?.getCell("G3").value).toEqual(new Date("2026-12-03T00:00:00Z")); expect(result?.getCell("H3").value).toBe(9/24); expect(result?.getCell("I3").value).toBe(11/24);
    expect(result?.getCell("J3").value).toBe("Heilbronn"); expect(result?.getCell("K3").value).toBe("2 Tage"); expect(result?.getCell("L3").value).toBe("Ein kurzer Teaser"); expect(result?.getCell("M3").value).toMatchObject({ result: 3 });
    expect(result?.getCell("N3").value).toMatchObject({ hyperlink: "https://example.org" }); expect(result?.getCell("O3").value).toBe("JA"); expect(result?.getCell("P3").value).toBe("SharePoint Grafik"); expect(result?.getCell("Q3").value).toMatchObject({ result: "01.12.2026–03.12.2026 | 09:00 bis 11:00 Uhr | Heilbronn | 2 Tage" });
  });
  it("exports an empty freely named issue", async () => {
    const template = new ExcelJS.Workbook(); template.addWorksheet("Newsletter");
    const bytes = await template.xlsx.writeBuffer();
    const { workbook, filename } = await createNewsletterWorkbook([], { name: "Sonderausgabe KI" }, bytes as ArrayBuffer);
    expect(filename).toContain("Sonderausgabe KI");
    expect(workbook.getWorksheet("Newsletter")?.getCell("A5").value).toContain("0 Beiträge");
  });
});
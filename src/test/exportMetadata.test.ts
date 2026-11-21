import { describe, expect, it } from "vitest";
import { exportMetadata, periodFilters } from "@/lib/exportMetadata";
import { createExcelWorkbook } from "@/lib/export";

const now = new Date(2026, 10, 21, 14, 38);
describe("Excel-Exportregeln", () => {
  it("setzt JJJJ.MM.TT und Unterstriche vor Reiter und Beschreibung", () => {
    expect(exportMetadata({ section: "Aktivitäten", description: "Gesamtübersicht" }, now).filename).toBe("2026.11.21_Aktivitäten_Gesamtübersicht.xlsx");
  });
  it("übernimmt kombinierte Partner- und Zeitraumfilter mit Gedankenstrich", () => {
    const filters = periodFilters({ org: "org-wfg", from: "2026-01-01", to: "2026-06-30" }, [{ id: "org-wfg", code: "WFG" }]);
    expect(exportMetadata({ section: "Unternehmensbesuche", description: "Liste", filters }, now).filename).toBe("2026.11.21_Unternehmensbesuche_Liste (WFG, 01.01.2026–30.06.2026).xlsx");
  });
  it("unterscheidet einseitige Zeiträume", () => {
    expect(periodFilters({ from: "2026-01-01" })[1]?.value).toBe("ab 01.01.2026");
    expect(periodFilters({ to: "2026-06-30" })[1]?.value).toBe("bis 30.06.2026");
  });
  it("schließt Alle-Auswahl und leere Filter aus", () => {
    expect(exportMetadata({ section: "Unternehmen", description: "Stammdatenliste", filters: [{ label: "WZ", value: "__all" }, { label: "Suche", value: "" }] }, now).filename).toBe("2026.11.21_Unternehmen_Stammdatenliste.xlsx");
  });
  it("schreibt Exportzeitpunkt und vollständigen Filterkontext in jedes Blatt ohne Datenverlust", async () => {
    const filters = periodFilters({ org: "org-wfg", from: "2026-01-01", to: "2026-06-30" }, [{ id: "org-wfg", code: "WFG" }]);
    const meta = exportMetadata({ section: "Aktivitäten", description: "Gesamtübersicht", filters }, now);
    const wb = await createExcelWorkbook([{ name: "Aktivitäten", rows: [{ Datum: "01.02.2026", Unternehmen: "Testfirma", Angemeldet: 24 }] }, { name: "Details", rows: [{ NoShows: 11 }] }], meta.notice);
    const bytes = await wb.xlsx.writeBuffer();
    const ExcelJS = (await import("exceljs")).default;
    const loaded = new ExcelJS.Workbook();
    await loaded.xlsx.load(bytes);
    for (const sheet of loaded.worksheets) {
      expect(sheet.getCell("A1").value).toContain("21.11.2026 um 14:38");
      expect(sheet.getCell("A1").value).toContain("Partner: WFG; Zeitraum: 01.01.2026–30.06.2026");
    }
    expect(loaded.getWorksheet("Aktivitäten")?.getCell("A3").value).toBe("Datum");
    expect(loaded.getWorksheet("Aktivitäten")?.getCell("C4").value).toBe(24);
    expect(loaded.getWorksheet("Details")?.getCell("A4").value).toBe(11);
  });
  it("bewahrt auch Angaben, die erst in späteren Zeilen vorkommen", async () => {
    const wb = await createExcelWorkbook([{ name: "KPIs", rows: [{ KPI: "PKPI1" }, { KPI: "PKPI3", Zusatz: "Erreichte Personen: 100" }] }], "Kontext");
    expect(wb.getWorksheet("KPIs")?.getCell("B5").value).toBe("Erreichte Personen: 100");
  });
});

import template from "@/assets/newsletter-template.asset.json";
import { download } from "@/lib/export";
import { exportMetadata } from "@/lib/exportMetadata";
import { newsletterIssueTitle, newsletterPeriod, wordCount, type NewsletterSnapshot, type NewsletterIssue } from "@/lib/newsletter";

const excelDate = (s: string | null) => s ? new Date(`${s}T00:00:00Z`) : null;
const excelTime = (s: string | null) => { if (!s) return null; const [h, m, sec] = s.split(":").map(Number); return ((h ?? 0) * 3600 + (m ?? 0) * 60 + (sec ?? 0)) / 86400; };
export async function createNewsletterWorkbook(items: NewsletterSnapshot[], issue: Pick<NewsletterIssue, "period_from" | "period_to">, templateBytes: ArrayBuffer, now = new Date()) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(templateBytes);
  const ws = wb.getWorksheet("Newsletter");
  if (!ws) throw new Error("Die Newsletter-Vorlage konnte nicht geladen werden.");
  // ExcelJS cannot round-trip the template's extended conditional-formatting rules.
  ws.removeConditionalFormatting(() => false);
  const styles = Array.from({ length: 17 }, (_, i) => structuredClone(ws.getCell(3, i + 1).style));
  const title = newsletterIssueTitle(issue);
  const meta = exportMetadata({ section: "Newsletter", description: title, filters: [{ label: "Zeitraum", value: newsletterPeriod(issue.period_from, issue.period_to) }], scope: `${items.length} ausgewählte Beiträge dieser Ausgabe` }, now);
  // Keep the original two header rows, merged cells, fonts, fills and column widths.
  if (ws.rowCount > 2) ws.spliceRows(3, ws.rowCount - 2);
  items.forEach((item, index) => {
    const r = index + 3;
    const values = [item.status, item.responsible_person, item.comments, item.category, item.title, excelDate(item.start_date), excelDate(item.end_date), excelTime(item.start_time), excelTime(item.end_time), item.location, item.additional_info, item.teaser_text, null, item.target_url, item.graphic_status, item.graphic_path_or_note, null];
    const row = ws.getRow(r); row.values = values; row.height = 128.25;
    for (let c = 1; c <= 17; c++) { row.getCell(c).style = structuredClone(styles[c - 1] ?? {}); row.getCell(c).alignment = { ...row.getCell(c).alignment, wrapText: true, vertical: "top" }; }
    for (const c of [6, 7]) row.getCell(c).numFmt = "dd.mm.yyyy";
    for (const c of [8, 9]) row.getCell(c).numFmt = "hh:mm";
    const normalized = `TRIM(SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(L${r},CHAR(10)," "),CHAR(13)," "),CHAR(9)," "))`;
    row.getCell(13).value = { formula: `IF(${normalized}="","",LEN(${normalized})-LEN(SUBSTITUTE(${normalized}," ",""))+1)`, result: wordCount(item.teaser_text) || "" };
    const timeText = [item.start_time?.slice(0, 5), item.end_time?.slice(0, 5)].filter(Boolean).join(" bis ");
    const parts = [newsletterPeriod(item.start_date, item.end_date), timeText ? `${timeText} Uhr` : "", item.location, item.additional_info].filter((v) => v && v !== "–");
    row.getCell(17).value = { formula: `IF(F${r}="","",TEXT(F${r},"dd.mm.yyyy"))&IF(G${r}="","","–"&TEXT(G${r},"dd.mm.yyyy"))&IF(H${r}="",""," | "&TEXT(H${r},"hh:mm")&IF(I${r}="",""," bis "&TEXT(I${r},"hh:mm"))&" Uhr")&IF(J${r}="",""," | "&J${r})&IF(K${r}="",""," | "&K${r})`, result: parts.join(" | ") };
    if (item.target_url) row.getCell(14).value = { text: item.target_url, hyperlink: item.target_url };
  });
  const noticeRow = items.length + 5; ws.mergeCells(noticeRow, 1, noticeRow, 17); ws.getCell(noticeRow, 1).value = meta.notice; ws.getRow(noticeRow).height = 35;
  const dd = wb.getWorksheet("Drop-Down Daten");
  if (dd) { dd.getCell("A12").value = meta.notice; dd.mergeCells("A12:D13"); dd.getCell("A12").alignment = { wrapText: true }; }
  ws.views = [{ state: "frozen", ySplit: 2 }];
  wb.calcProperties.fullCalcOnLoad = true;
  return { workbook: wb, filename: meta.filename };
}
export async function exportNewsletter(items: NewsletterSnapshot[], issue: NewsletterIssue) {
  const response = await fetch(template.url);
  if (!response.ok) throw new Error("Die Excel-Vorlage ist momentan nicht verfügbar. Bitte erneut exportieren.");
  const { workbook, filename } = await createNewsletterWorkbook(items, issue, await response.arrayBuffer());
  const bytes = await workbook.xlsx.writeBuffer();
  download(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), filename);
}
// Excel, image and PDF export helpers (browser only).
import { exportMetadata, type ExportSpec } from "./exportMetadata";
export { periodFilters, type ExportSpec } from "./exportMetadata";
export type ExcelSheet = { name: string; rows: Record<string, unknown>[]; images?: { title: string; dataUrl: string }[] };
export async function exportExcel(spec: ExportSpec, sheets: ExcelSheet[]) {
  const meta = exportMetadata(spec);
  const wb = await createExcelWorkbook(sheets, meta.notice);
  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), meta.filename);
}

export async function createExcelWorkbook(sheets: ExcelSheet[], notice: string) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.name.slice(0, 31));
    const cols = [...new Set(s.rows.flatMap((r) => Object.keys(r)))];
    ws.columns = cols.map((c) => ({ header: c, key: c, width: Math.max(12, c.length + 2) }));
    ws.spliceRows(1, 0, [notice], []);
    ws.getRow(1).alignment = { wrapText: true, vertical: "top" };
    ws.getRow(1).height = 60;
    if (cols.length > 1) ws.mergeCells(1, 1, 1, cols.length);
    ws.getRow(3).font = { bold: true };
    s.rows.forEach((r) => ws.addRow(r));
    ws.views = [{ state: "frozen", ySplit: 3 }];
    let row = s.rows.length + 5;
    for (const img of s.images ?? []) {
      ws.getCell(`A${row}`).value = img.title;
      const id = wb.addImage({ base64: img.dataUrl, extension: "png" });
      const sz = await imageSize(img.dataUrl); const w = 560; const h = Math.round((sz.height / sz.width) * w);
      ws.addImage(id, { tl: { col: 0, row }, ext: { width: w, height: h } });
      row += Math.ceil(h / 20) + 3;
    }
  }
  return wb;
}

export function download(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function elementToImage(el: HTMLElement): Promise<string | null> {
  const { toPng } = await import("html-to-image");
  try {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    return await toPng(el, { pixelRatio: 2, backgroundColor: getComputedStyle(document.body).backgroundColor, filter: (n) => !(n instanceof HTMLElement && (n.classList.contains("no-print") || n.classList.contains("recharts-tooltip-wrapper"))) });
  } catch { return null; }
}

export function imageSize(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((r) => { const i = new Image(); i.onload = () => r({ width: i.naturalWidth, height: i.naturalHeight }); i.onerror = () => r({ width: 1120, height: 800 }); i.src = dataUrl; });
}

export async function createGraphicPdf(dataUrl: string, size: { width: number; height: number }, title: string) {
  const { jsPDF } = await import("jspdf");
  // The shared capture is 2× resolution; preserve its aspect ratio on one page.
  const width = size.width * 0.375;
  const height = size.height * 0.375;
  const pdf = new jsPDF({ orientation: width > height ? "landscape" : "portrait", unit: "pt", format: [width, height], compress: true });
  pdf.setProperties({ title, creator: "Trafo-Hub" });
  pdf.addImage(dataUrl, "PNG", 0, 0, width, height);
  return pdf;
}

export async function elementToPdf(el: HTMLElement, title: string): Promise<Blob> {
  const dataUrl = await elementToImage(el);
  if (!dataUrl) throw new Error("Die Grafik konnte nicht exportiert werden.");
  const pdf = await createGraphicPdf(dataUrl, await imageSize(dataUrl), title);
  return pdf.output("blob");
}

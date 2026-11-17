// Excel and image export helpers (browser only).
export async function exportExcel(filename: string, sheets: { name: string; rows: Record<string, unknown>[]; images?: { title: string; dataUrl: string }[] }[]) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.name.slice(0, 31));
    const cols = s.rows.length ? Object.keys(s.rows[0]!) : [];
    ws.columns = cols.map((c) => ({ header: c, key: c, width: Math.max(12, c.length + 2) }));
    s.rows.forEach((r) => ws.addRow(r));
    ws.getRow(1).font = { bold: true };
    let row = s.rows.length + 3;
    for (const img of s.images ?? []) {
      ws.getCell(`A${row}`).value = img.title;
      const id = wb.addImage({ base64: img.dataUrl, extension: "png" });
      const sz = await imageSize(img.dataUrl); const w = 560; const h = Math.round((sz.height / sz.width) * w);
      ws.addImage(id, { tl: { col: 0, row }, ext: { width: w, height: h } });
      row += Math.ceil(h / 20) + 3;
    }
  }
  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), filename);
}

export function download(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function elementToImage(el: HTMLElement): Promise<string | null> {
  const { toPng } = await import("html-to-image");
  try {
    return await toPng(el, { pixelRatio: 2, backgroundColor: "#ffffff", filter: (n) => !(n instanceof HTMLElement && n.classList.contains("no-print")) });
  } catch { return null; }
}

export function imageSize(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((r) => { const i = new Image(); i.onload = () => r({ width: i.naturalWidth, height: i.naturalHeight }); i.onerror = () => r({ width: 1120, height: 800 }); i.src = dataUrl; });
}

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
      ws.addImage(id, { tl: { col: 0, row }, ext: { width: 560, height: 280 } });
      row += 17;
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

export async function elementToImage(el: HTMLElement, type: "png" | "jpeg" = "png"): Promise<string | null> {
  const svg = el.querySelector("svg.recharts-surface") as SVGSVGElement | null;
  if (!svg) return null;
  const { width, height } = svg.getBoundingClientRect();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width)); clone.setAttribute("height", String(height));
  // inline computed colors so CSS variables survive serialization
  const src = svg.querySelectorAll("*"); const dst = clone.querySelectorAll("*");
  src.forEach((n, i) => { const cs = getComputedStyle(n as Element); const d = dst[i] as SVGElement;
    d.setAttribute("fill", cs.fill); d.setAttribute("stroke", cs.stroke); d.style.fontFamily = "Arial"; });
  const data = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(data);
  await new Promise((r, j) => { img.onload = r; img.onerror = j; });
  const c = document.createElement("canvas"); c.width = width * 2; c.height = height * 2;
  const ctx = c.getContext("2d")!; ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
  return c.toDataURL(`image/${type}`);
}

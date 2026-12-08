import type { jsPDF as JsPDF } from "jspdf";
import { MANUAL, MANUAL_SUBTITLE, MANUAL_TITLE } from "./manual";

const RED: [number, number, number] = [189, 29, 29];

export function buildManualPdf(JsPDFCtor: typeof JsPDF): JsPDF {
  const doc = new JsPDFCtor({ unit: "mm", format: "a4" });
  const W = 210, M = 18, bottom = 280;
  let y = 24;
  const ensure = (h: number) => { if (y + h > bottom) { doc.addPage(); y = 20; } };
  doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor(...RED);
  doc.text(MANUAL_TITLE, M, y); y += 8;
  doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(90);
  doc.text(`${MANUAL_SUBTITLE} · Stand ${new Date().toLocaleDateString("de-DE")}`, M, y); y += 10;
  for (const s of MANUAL) {
    ensure(16);
    doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...RED);
    doc.text(s.title, M, y); y += 6;
    if (s.intro) {
      doc.setFont("helvetica", "italic"); doc.setFontSize(10); doc.setTextColor(70);
      const l = doc.splitTextToSize(s.intro, W - 2 * M); ensure(l.length * 4.5); doc.text(l, M, y); y += l.length * 4.5 + 1;
    }
    for (const [k, v] of s.items) {
      const lines = doc.splitTextToSize(v, W - 2 * M - 48);
      ensure(lines.length * 4.5 + 2);
      doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(30);
      doc.text(doc.splitTextToSize(k, 45), M, y);
      doc.setFont("helvetica", "normal"); doc.text(lines, M + 48, y);
      y += Math.max(lines.length, doc.splitTextToSize(k, 45).length) * 4.5 + 2;
    }
    for (const g of s.guides ?? []) {
      ensure(12);
      doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(...RED);
      doc.text(`So geht's: ${g.title}`, M, y + 2); y += 7;
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(30);
      g.steps.forEach((st, i) => {
        const l = doc.splitTextToSize(st, W - 2 * M - 8);
        ensure(l.length * 4.5 + 1);
        doc.text(`${i + 1}.`, M + 2, y); doc.text(l, M + 8, y); y += l.length * 4.5 + 1;
      });
      y += 2;
    }
    y += 4;
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(124);
    doc.text("TRANSFORMOTIVE – Wandel, der bewegt.", M, 290);
    doc.text(`Seite ${i} von ${n}`, W - M, 290, { align: "right" });
  }
  return doc;
}

export async function downloadManualPdf() {
  const { jsPDF } = await import("jspdf");
  buildManualPdf(jsPDF).save("Trafo-Hub_Handbuch.pdf");
}

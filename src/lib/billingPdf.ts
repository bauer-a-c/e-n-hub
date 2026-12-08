import { billingTotal, fmtEuro, parseAmount, sectionTotal, type Billing } from "@/lib/billing";

/** Builds an A4 PDF following the template sheet „Abrechnung“ and downloads it. */
export async function downloadBillingPdf(b: Billing) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const red: [number, number, number] = [189, 29, 29];
  const L = 15, W = 180; let y = 15;
  const page = () => { if (y > 270) { doc.addPage(); y = 15; } };
  doc.setTextColor(...red); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text("TRANSFORMOTIVE", L, y); doc.setFont("helvetica", "normal"); doc.text("transformotive.de", L + W, y, { align: "right" });
  y += 10; doc.setFontSize(15); doc.setFont("helvetica", "bold"); doc.text("Abrechnung Veranstaltung TRANSFORMOTIVE", L, y);
  doc.setTextColor(0, 0, 0); y += 9; doc.setFontSize(9);
  const head: [string, string][] = [["Name der Veranstaltung", b.event_name], ["Veranstaltungsart", b.event_type], ["Kostenstelle", b.cost_center], ["Arbeitgeber", b.employer], ["Datum", b.date], ["Uhrzeit", b.time], ["Veranstaltungsort", b.venue], ["Interne Zuständigkeit (Kürzel)", b.initials]];
  for (const [k, v] of head) {
    doc.setFont("helvetica", "normal"); const lines = doc.splitTextToSize(v || "", 110) as string[];
    doc.text(lines.length ? lines : [""], L, y); doc.setTextColor(110, 110, 110); doc.text(k, L + 115, y); doc.setTextColor(0, 0, 0);
    y += Math.max(1, lines.length) * 4; doc.setDrawColor(200); doc.line(L, y - 2.5, L + 110, y - 2.5); y += 2.5;
  }
  const cols = [L, L + 85, L + 130, L + 160];
  for (const s of b.sections) {
    y += 4; page();
    doc.setFillColor(...red); doc.rect(L, y - 4, W, 6, "F"); doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold");
    doc.text(s.title, cols[0]! + 1, y); doc.text("Auftragspositions-Nr.", cols[1]!, y); doc.text("Kosten", cols[2]! + 25, y, { align: "right" }); doc.text("Beleg", cols[3]!, y);
    doc.setTextColor(0, 0, 0); doc.setFont("helvetica", "normal"); y += 6;
    for (const r of s.rows) {
      page(); const label = r.firma !== undefined ? `${r.label}${r.firma ? ` – ${r.firma}` : ""}` : r.label;
      doc.text(doc.splitTextToSize(label, 82)[0] ?? "", cols[0]! + 1, y); doc.text(r.position || "-", cols[1]!, y);
      if (r.cost.trim()) doc.text(fmtEuro(parseAmount(r.cost)), cols[2]! + 25, y, { align: "right" }); doc.text(r.receipt || "", cols[3]!, y);
      doc.setDrawColor(220); doc.line(L, y + 1.5, L + W, y + 1.5); y += 5.5;
    }
    doc.setFont("helvetica", "bold"); doc.text("Ergebnis", cols[0]! + 1, y); doc.text(fmtEuro(sectionTotal(s)), cols[2]! + 25, y, { align: "right" }); doc.setFont("helvetica", "normal"); y += 3;
  }
  y += 6; page(); doc.setFillColor(240, 240, 240); doc.rect(L, y - 5, W, 8, "F"); doc.setFontSize(11); doc.setFont("helvetica", "bold");
  doc.text("Gesamtbetrag", L + 1, y); doc.text(fmtEuro(billingTotal(b)), cols[2]! + 25, y, { align: "right" }); doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  y += 12; if (y > 250) { doc.addPage(); y = 20; }
  doc.text(`Reisekostenabrechnung wird eingereicht durch (Kürzel): ${b.travel_initials || ""}`, L, y); y += 8;
  doc.rect(L, y - 3.2, 3.5, 3.5); if (b.lists_attached) doc.text("x", L + 0.8, y - 0.3); doc.text("Teilnehmerliste(n) intern / extern beigefügt", L + 6, y);
  y += 20; doc.setDrawColor(0); doc.line(L, y, L + 80, y); y += 4; doc.text("Datum / Unterschrift verantwortliche Person", L, y);
  const safe = (b.event_name || "Veranstaltung").replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 60);
  doc.save(`${new Date().toISOString().slice(0, 10).replace(/-/g, "")}_Abrechnung_${safe}.pdf`);
}

import { useRef } from "react";
import { useKpi } from "@/lib/useKpi";
import type { Filter } from "@/lib/kpi";
import { Bars, Donut, KpiCard, Lines } from "@/components/hub/KpiCharts";
import { elementToImage, exportExcel, periodFilters, type ExportSpec } from "@/lib/export";
import { RegionalKpiLabel } from "@/components/hub/RegionalKpiLabel";

const eur = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const BAR_RKPI = new Set(["RKPI4", "RKPI6"]);

export function useKpiBoard(filter: Filter, opts: { regional?: boolean; charts?: boolean; editRegional?: boolean } = {}) {
  const k = useKpi(filter);
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const reg = (code: string) => (el: HTMLDivElement | null) => { refs.current[code] = el; };
  if (k.loading) return { node: <p className="text-muted-foreground">Lädt …</p>, exportXlsx: async () => {}, rows: [] as any[] };
  const t = (c: string) => k.target(c);
  const name = (c: string) => k.targets.find((x) => x.code === c)?.name ?? c;
  const label = (c: string) => k.targets.find((x) => x.code === c)?.data_label ?? null;
  const ch = opts.charts !== false;
  const latestRow = (code: string) => k.raw.regional.filter((r) => r.code === code).at(-1);
  const latest = (code: string) => Number(latestRow(code)?.value ?? 0);
  const rows = [
    { KPI: "PKPI1", Name: name("PKPI1"), Wert: k.p1.value, Ziel: t("PKPI1") },
    { KPI: "PKPI2", Name: name("PKPI2"), Wert: k.p2.value, Ziel: t("PKPI2") },
    { KPI: "PKPI3", Name: name("PKPI3"), Wert: k.p3.value, Ziel: t("PKPI3"), Zusatz: `Erreichte Personen: ${k.p3.reached}` },
    { KPI: "PKPI4", Name: name("PKPI4"), Wert: k.p4.value, Ziel: t("PKPI4"), Zusatz: `Teilnehmende: ${k.p4.participants}; Zufriedenheit: ${k.p4.satisfaction != null ? `${k.p4.satisfaction} ★` : "–"}` },
    { KPI: "PKPI5", Name: name("PKPI5"), Wert: k.p5.value, Ziel: t("PKPI5"), Zusatz: `Fördersumme: ${eur(k.p5.funding)}` },
    { KPI: "PKPI6", Name: name("PKPI6"), Wert: k.p6.value, Ziel: t("PKPI6"), Zusatz: k.p6.series.slice(0, 5).map((s) => `${s.name} (${s.value})`).join(", ") },
    ...(opts.regional ? ["RKPI1", "RKPI2", "RKPI3", "RKPI4", "RKPI5", "RKPI6"].map((c) => ({ KPI: c, Name: name(c), Wert: latest(c), Ziel: t(c), Daten: label(c) ?? "" })) : []),
  ];
  const node = (
    <div className="grid gap-6 lg:grid-cols-2">
      <KpiCard code="PKPI1" title={name("PKPI1")} value={k.p1.value} target={t("PKPI1")} chartRef={reg("PKPI1")}>{ch && <Bars data={k.p1.series} keys={["Unternehmen", "Institution"]} stacked />}</KpiCard>
      <KpiCard code="PKPI2" title={name("PKPI2")} value={k.p2.value} target={t("PKPI2")} extra="Unternehmen mit mindestens zwei Kontakten" chartRef={reg("PKPI2")}>{ch && <Donut data={k.p2.series} />}</KpiCard>
      <KpiCard code="PKPI3" title={name("PKPI3")} value={k.p3.value} target={t("PKPI3")} extra={`Erreichte Personen: ${k.p3.reached}`} chartRef={reg("PKPI3")}>{ch && <Bars data={k.p3.series} keys={["aktiv", "passiv"]} stacked />}</KpiCard>
      <KpiCard code="PKPI4" title={name("PKPI4")} value={k.p4.value} target={t("PKPI4")} extra={`Teilnehmende: ${k.p4.participants} · Zufriedenheit: ${k.p4.satisfaction != null ? `${k.p4.satisfaction} ★` : "–"}`} chartRef={reg("PKPI4")}>{ch && <Bars data={k.p4.series} keys={["Workshops", "Teilnehmende"]} />}</KpiCard>
      <KpiCard code="PKPI5" title={name("PKPI5")} value={k.p5.value} target={t("PKPI5")} extra={`Fördersumme: ${eur(k.p5.funding)}`} chartRef={reg("PKPI5")}>{ch && <Bars data={k.p5.series} keys={["value"]} x="name" />}</KpiCard>
      <KpiCard code="PKPI6" title={name("PKPI6")} value={k.p6.value} target={t("PKPI6")} extra="Nennungen, anonymisiert" chartRef={reg("PKPI6")}>{ch && <Bars data={k.p6.series} keys={["value"]} x="name" horizontal />}</KpiCard>
      {opts.regional && ["RKPI1", "RKPI2", "RKPI3", "RKPI4", "RKPI5", "RKPI6"].map((c) => {
        const data = k.raw.regional.filter((r) => r.code === c).map((r) => ({ year: r.year, value: Number(r.value), name: String(r.year) }));
        const last = latestRow(c);
        const dataLabel = label(c)?.trim() || "Wert";
        return <KpiCard key={c} code={c} title={name(c)} value={latest(c)} target={t(c)} headerActions={opts.editRegional ? <RegionalKpiLabel code={c} label={label(c)} /> : null} extra={<><div className="break-words">{label(c)}</div><div>{last ? `Stand ${last.year}${last.source ? ` · Quelle: ${last.source}` : ""}` : "Noch keine Werte gepflegt"}</div></>} chartRef={reg(c)}>
          {ch && (BAR_RKPI.has(c) ? <Bars data={data} keys={["value"]} x="name" valueName={dataLabel} /> : <Lines data={data} valueName={dataLabel} />)}</KpiCard>;
      })}
    </div>
  );
  async function exportXlsx(spec: ExportSpec = { section: "KPI-Verwaltung", description: "Kennzahlen mit Grafiken", filters: periodFilters(filter) }) {
    const results = await Promise.all(rows.map(async (r) => { const el = refs.current[r.KPI]; const u = el ? await elementToImage(el) : null; return u ? { title: `${r.KPI} ${r.Name}`, dataUrl: u } : null; }));
    const images = results.filter((x): x is { title: string; dataUrl: string } => !!x);
    await exportExcel(spec, [{ name: "KPIs", rows, images }]);
  }
  return { node, exportXlsx, rows };
}

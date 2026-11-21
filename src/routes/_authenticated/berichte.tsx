import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { periodFilters } from "@/lib/export";
import { useSetting } from "@/lib/hub";
import { useKpiBoard } from "@/components/hub/KpiBoard";
import { PageHeader } from "@/components/hub/PageHeader";
import { Field, OptionSelect } from "@/components/hub/Fields";
import { Logo } from "@/components/hub/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/berichte")({
  head: () => ({ meta: [{ title: "Berichte – Trafo-Hub" }, { name: "description", content: "Berichte mit automatisch eingefügten KPI-Zahlen und Grafiken." }, { property: "og:title", content: "Berichte – Trafo-Hub" }, { property: "og:description", content: "Berichte erstellen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

const TYPES = ["Fortschrittsdialog", "Sachbericht", "Zwischennachweis"];
const DEFAULT_SECTIONS = ["Zusammenfassung", "Unternehmenskontakte", "Veranstaltungen und Workshops", "Projekte und Skizzen", "Ausblick"];

function Page() {
  const year = new Date().getFullYear();
  const [type, setType] = useState(TYPES[0]); const [period, setPeriod] = useState("Kalenderjahr");
  const [y, setY] = useState(String(year)); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const { data: tpl } = useSetting<{ sections?: string[] }>("report_template");
  const sections = tpl?.sections?.length ? tpl.sections : DEFAULT_SECTIONS;
  const [texts, setTexts] = useState<Record<string, string>>({});
  const filter = useMemo(() => period === "Kalenderjahr" ? { from: `${y}-01-01`, to: `${y}-12-31` } : { from: from || undefined, to: to || undefined }, [period, y, from, to]);
  const board = useKpiBoard(filter, { regional: true });
  const label = period === "Kalenderjahr" ? `Kalenderjahr ${y}` : `${from || "…"} bis ${to || "…"}`;
  return (
    <>
      <PageHeader title="Berichte" subtitle="Zahlen und Grafiken kommen direkt aus der KPI-Verwaltung." actions={<>
        <Button variant="outline" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Als PDF</Button>
        <Button variant="outline" onClick={async () => { await board.exportXlsx({ section: "Berichte", description: `${type}${period === "Kalenderjahr" ? ` Kalenderjahr ${y}` : ""}`, filters: periodFilters(filter), scope: "KPI-Kennzahlen mit Grafiken für den gewählten Berichtszeitraum (ohne Berichtstexte)" }); }}><Download className="mr-2 h-4 w-4" />Excel</Button></>} />
      <div className="no-print mb-6 grid grid-cols-4 gap-4 rounded-sm bg-muted p-4">
        <Field label="Berichtsart"><OptionSelect value={type} onChange={setType} options={TYPES} /></Field>
        <Field label="Berichtszeitraum"><OptionSelect value={period} onChange={setPeriod} options={["Kalenderjahr", "Förderjahr", "Eigener Zeitraum"]} /></Field>
        {period === "Kalenderjahr" ? <Field label="Jahr"><Input type="number" value={y} onChange={(e) => setY(e.target.value)} /></Field> : <>
          <Field label="Von"><Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="Bis"><Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></Field></>}
      </div>
      <article className="space-y-8">
        <header className="flex items-center justify-between border-b pb-4"><div><h2 className="text-3xl">{type}</h2><p className="text-muted-foreground">{label}</p></div><Logo className="h-12" /></header>
        {sections.map((s) => (
          <section key={s}><h3 className="mb-2 text-xl">{s}</h3>
            <Textarea className="no-print min-h-24" value={texts[s] ?? ""} onChange={(e) => setTexts({ ...texts, [s]: e.target.value })} placeholder="Ergänzende Angaben …" />
            <p className="hidden whitespace-pre-wrap print:block">{texts[s]}</p></section>))}
        <section><h3 className="mb-4 text-xl">Kennzahlen</h3>{board.node}</section>
      </article>
      <p className="no-print mt-6 text-xs text-muted-foreground">„Als PDF“ öffnet den Druckdialog – dort „Als PDF speichern“ wählen.</p>
    </>
  );
}

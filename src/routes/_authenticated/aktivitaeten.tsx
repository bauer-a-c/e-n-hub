import { createFileRoute, Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { fmtDate, useOrgs } from "@/lib/hub";
import { useAllData } from "@/lib/useKpi";
import { exportExcel } from "@/lib/export";
import { PageHeader, Empty } from "@/components/hub/PageHeader";
import { FilterBar } from "@/components/hub/FilterBar";
import { OptionSelect } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inFilter, type Filter } from "@/lib/kpi";

export const Route = createFileRoute("/_authenticated/aktivitaeten")({
  head: () => ({ meta: [{ title: "Aktivitäten – Trafo-Hub" }, { name: "description", content: "Übersicht aller erfassten Aktivitäten mit Filtern und Excel-Export." }, { property: "og:title", content: "Aktivitäten – Trafo-Hub" }, { property: "og:description", content: "Alle Aktivitäten im Überblick." }] }),
  component: Page,
});

function Page() {
  const { data } = useAllData(); const orgs = useOrgs();
  const [f, setF] = useState<Filter>({}); const [kind, setKind] = useState("__all"); const [ini, setIni] = useState("__all"); const [open, setOpen] = useState<any | null>(null);
  const all = useMemo(() => {
    if (!data) return [];
    const cn = (id?: string | null) => data.companies.find((c) => c.id === id)?.name ?? "";
    return [
      ...data.visits.map((v) => ({ id: v.id, date: v.visit_date, art: "Unternehmensbesuch", titel: cn(v.company_id), detail: `${v.intent} · ${v.topics.join(", ")}`, org: v.partner_org_id, kuerzel: v.created_by_initials, am: v.created_at, companyId: v.company_id as string | null, raw: v as any })),
      ...data.events.map((e) => ({ id: e.id, date: e.date_from, art: e.kind === "workshop" ? "Workshop" : `Veranstaltung (${e.event_mode})`, titel: e.title, detail: [e.topic, e.format, e.run_no ? `Durchlauf ${e.run_no}` : ""].filter(Boolean).join(" · "), org: e.partner_org_id, kuerzel: e.created_by_initials, am: e.created_at, companyId: (e as any).organizer_company_id as string | null, raw: e as any })),
      ...data.projects.map((p) => ({ id: p.id, date: p.report_date, art: "Projekt/Skizze", titel: p.title, detail: p.kind, org: p.partner_org_id, kuerzel: p.created_by_initials, am: p.created_at, companyId: null as string | null, raw: p as any })),
    ].sort((a, b) => b.date.localeCompare(a.date));
  }, [data]);
  const kinds = [...new Set(all.map((a) => a.art))]; const inis = [...new Set(all.map((a) => a.kuerzel).filter(Boolean))] as string[];
  const rows = all.filter((a) => inFilter(a.date, a.org, f) && (kind === "__all" || a.art === kind) && (ini === "__all" || a.kuerzel === ini));
  const code = (id: string | null) => orgs.find((o) => o.id === id)?.code ?? "";
  return (
    <>
      <PageHeader title="Aktivitäten" subtitle="Reine Leseübersicht aller Einträge." actions={<Button variant="outline" onClick={() => exportExcel("Aktivitaeten.xlsx", [{ name: "Aktivitäten", rows: rows.map((r) => ({ Datum: fmtDate(r.date), Art: r.art, Titel: r.titel, Details: r.detail, Partner: code(r.org), Kürzel: r.kuerzel, "Eingetragen am": fmtDate(r.am) })) }])}><Download className="mr-2 h-4 w-4" />Excel</Button>} />
      <FilterBar value={f} onChange={setF} />
      <div className="no-print mb-4 flex gap-3">
        <div className="w-60"><OptionSelect value={kind} onChange={setKind} options={[{ value: "__all", label: "Alle Arten" }, ...kinds.map((k) => ({ value: k, label: k }))]} /></div>
        <div className="w-44"><OptionSelect value={ini} onChange={setIni} options={[{ value: "__all", label: "Alle Kürzel" }, ...inis.map((k) => ({ value: k, label: k }))]} /></div>
      </div>
      {rows.length === 0 ? <Empty>Keine Aktivitäten im gewählten Zeitraum.</Empty> : (
        <Table><TableHeader><TableRow><TableHead>Datum</TableHead><TableHead>Art</TableHead><TableHead>Aktivität</TableHead><TableHead>Firma</TableHead><TableHead>Details</TableHead><TableHead>Partner</TableHead><TableHead>Kürzel</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((r) => <TableRow key={r.id}><TableCell>{fmtDate(r.date)}</TableCell><TableCell><Badge variant="outline">{r.art}</Badge></TableCell><TableCell><button className="text-left font-medium text-primary hover:underline" onClick={() => setOpen(r)}>{r.art === "Unternehmensbesuch" ? `Besuch: ${r.titel}` : r.titel}</button></TableCell><TableCell>{r.companyId ? <Link to="/firmen/$id" params={{ id: r.companyId }} className="text-primary hover:underline">{data?.companies.find((c) => c.id === r.companyId)?.name}</Link> : "–"}</TableCell><TableCell className="max-w-sm text-xs text-muted-foreground">{r.detail}</TableCell><TableCell>{code(r.org)}</TableCell><TableCell>{r.kuerzel}</TableCell></TableRow>)}</TableBody></Table>)}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto"><DialogHeader><DialogTitle>{open?.art}: {open?.titel}</DialogTitle></DialogHeader>
          {open && <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">{Object.entries(open.raw).filter(([k, v]) => !/(^id$|_id$|^archived|^updated|attendance|_org$)/.test(k) && v !== null && v !== "" && !(Array.isArray(v) && !v.length)).map(([k, v]) => (
            <><dt key={k + "k"} className="text-muted-foreground">{LABELS[k] ?? k}</dt><dd key={k + "v"}>{Array.isArray(v) ? v.join(", ") : /date|_at$/.test(k) ? fmtDate(String(v)) : String(v)}</dd></>))}
            <dt className="text-muted-foreground">Partner</dt><dd>{code(open.org)}</dd></dl>}
        </DialogContent></Dialog>
    </>
  );
}

const LABELS: Record<string, string> = { kind: "Art", title: "Titel", date_from: "Datum von", date_to: "Datum bis", visit_date: "Datum", report_date: "Meldung", format: "Durchführungsform", topic: "Thema", topics: "Themen", location: "Ort", run_no: "Durchlauf", feedback_link: "Link zur Umfrage", satisfaction: "Zufriedenheit", event_mode: "Veranstaltungsart", districts: "Landkreise", reached_estimate: "Erreichte Personen", intent: "Absicht", notes: "Notizen", description: "Beschreibung", funding: "Fördermittel (€)", company_text: "Unternehmen", created_by_initials: "Kürzel", created_at: "Eingetragen am" };

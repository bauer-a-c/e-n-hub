import { CoopWarning } from "@/components/hub/CoopWarning";
import { activityEndDate, latestFirst } from "@/lib/sorting";
import { missingWorkshopAgreements } from "@/lib/coopWarning";
import { TitleSearch } from "@/components/hub/TitleSearch";
import { matchesTitle } from "@/lib/titleSearch";
import { useExtraColumns } from "@/components/hub/ExtraColumns";
import { AttendanceCompanies } from "@/components/hub/AttendanceCompanies";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AttendanceTab, emptyAttFilter, type AttFilter } from "@/components/hub/AttendanceTab";
import { ActivityDetail } from "@/components/hub/ActivityDetail";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { fmtDate, lastChange, useOrgs, useCompanies } from "@/lib/hub";
import { useAllData } from "@/lib/useKpi";
import { exportExcel, periodFilters } from "@/lib/export";
import { PageHeader, Empty } from "@/components/hub/PageHeader";
import { FilterBar } from "@/components/hub/FilterBar";
import { OptionSelect } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inFilter, partnersOf, type Filter } from "@/lib/kpi";

export const Route = createFileRoute("/_authenticated/aktivitaeten")({
  head: () => ({ meta: [{ title: "Aktivitäten – Trafo-Hub" }, { name: "description", content: "Übersicht aller erfassten Aktivitäten mit Filtern und Excel-Export." }, { property: "og:title", content: "Aktivitäten – Trafo-Hub" }, { property: "og:description", content: "Alle Aktivitäten im Überblick." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { data } = useAllData(); const orgs = useOrgs(); const { data: companies = [] } = useCompanies();
  const [f, setF] = useState<Filter>({}); const [kind, setKind] = useState("__all"); const [ini, setIni] = useState("__all"); const [open, setOpen] = useState<any | null>(null);
  const [titleQuery, setTitleQuery] = useState("");
  const [tab, setTab] = useState<"list" | "att">("list"); const [af, setAf] = useState<AttFilter>(emptyAttFilter);
  const all = useMemo(() => {
    if (!data) return [];
    const cn = (id?: string | null) => data.companies.find((c) => c.id === id)?.name ?? "";
    return latestFirst([
      ...data.visits.map((v) => ({ id: v.id, date: v.visit_date, art: "Unternehmensbesuch", titel: cn(v.company_id), detail: `${v.intent} · ${v.topics.join(", ")}`, org: partnersOf(v as any), kuerzel: v.created_by_initials, am: v.created_at, companyId: v.company_id as string | null, att: null as any[] | null, raw: v as any })),
      ...data.events.map((e) => ({ id: e.id, date: e.date_from, art: e.kind === "workshop" ? "Workshop" : `Veranstaltung (${e.event_mode})`, titel: e.title, detail: [e.topic, e.format, e.run_no ? `Durchlauf ${e.run_no}` : ""].filter(Boolean).join(" · "), org: partnersOf(e as any), kuerzel: e.created_by_initials, am: e.created_at, companyId: (e as any).organizer_company_id as string | null, companyIds: ((e as any).organizer_company_ids?.length ? (e as any).organizer_company_ids : [(e as any).organizer_company_id]) as (string | null)[], att: data.attendance.filter((a) => a.event_id === e.id), raw: { ...e, attendance: data.attendance.filter((a) => a.event_id === e.id) } as any })),
      ...data.projects.map((p) => ({ id: p.id, date: p.report_date, art: "Projekt/Skizze", titel: p.title, detail: p.kind, org: partnersOf(p as any), kuerzel: p.created_by_initials, am: p.created_at, companyId: null as string | null, att: null as any[] | null, raw: p as any })),
    ], (a) => activityEndDate(a.raw), (a) => a.titel);
  }, [data]);
  const kinds = [...new Set(all.map((a) => a.art))]; const inis = [...new Set(all.map((a) => a.kuerzel).filter(Boolean))] as string[];
  const candidates = all.filter((a) => inFilter(a.date, a.org, f) && (kind === "__all" || a.art === kind) && (ini === "__all" || a.kuerzel === ini));
  const rows = candidates.filter((a) => matchesTitle(a.titel, titleQuery));
  const code = (ids: string[]) => ids.map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", ");
  const xc = useExtraColumns(rows, ['created_by_initials'], (x: any) => x.raw);
  return (
    <>
      <PageHeader title="Aktivitäten" subtitle="Reine Leseübersicht aller Einträge." actions={tab === "att" ? undefined : <Button variant="outline" onClick={() => exportExcel({ section: "Aktivitäten", description: "Gesamtübersicht", filters: [...periodFilters(f, orgs), { label: "Art", value: kind }, { label: "Eingetragen von", value: ini }, { label: "Titel", value: titleQuery }] }, [{ name: "Aktivitäten", rows: rows.map((r) => ({ Datum: fmtDate(r.date), Art: r.art, Titel: r.titel, Details: r.detail, Partner: code(r.org), Kürzel: r.kuerzel, "Eingetragen am": fmtDate(r.am), "Letzte Änderung": lastChange(r.raw), ...xc.exportRow(r) })) }])}><Download className="mr-2 h-4 w-4" />Excel</Button>} />
      <div className="no-print mb-4 flex gap-1 border-b">{([["list", "Aktivitäten"], ["att", "Teilnahmen"]] as const).map(([v, l]) => <button key={v} onClick={() => setTab(v)} className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === v ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{l}</button>)}</div>
      <FilterBar value={f} onChange={setF} />
      {tab === "att" ? <AttendanceTab data={data} f={f} af={af} setAf={setAf} onOpen={(e) => setOpen({ art: e.kind === "workshop" ? "Workshop" : "Veranstaltung", titel: e.title, raw: { ...e, attendance: data?.attendance.filter((a) => a.event_id === e.id) } })} /> : <>
      <div className="no-print mb-4 flex flex-wrap items-end gap-3">
        <TitleSearch value={titleQuery} onChange={setTitleQuery} titles={candidates.map((a) => a.titel)} />
        <div className="w-60"><OptionSelect value={kind} onChange={setKind} options={[{ value: "__all", label: "Alle Arten" }, ...kinds.map((k) => ({ value: k, label: k }))]} /></div>
        <div className="w-44"><OptionSelect value={ini} onChange={setIni} options={[{ value: "__all", label: "Alle Kürzel" }, ...inis.map((k) => ({ value: k, label: k }))]} /></div>
      </div>
      <div className="mb-3 flex justify-end">{xc.controls}</div>
      {rows.length === 0 ? <Empty>Keine Aktivitäten für die gewählten Filter.</Empty> : (
        <Table><TableHeader><TableRow><TableHead>Datum</TableHead><TableHead>Art</TableHead><TableHead>Aktivität</TableHead><TableHead>Unternehmen</TableHead><TableHead>Details</TableHead><TableHead>Partner</TableHead><TableHead>Kürzel</TableHead><TableHead>Letzte Änderung</TableHead>{xc.heads}</TableRow></TableHeader>
          <TableBody>{rows.map((r) => <TableRow key={r.id}><TableCell>{fmtDate(r.date)}</TableCell><TableCell><Badge variant="outline">{r.art}</Badge></TableCell><TableCell><button className="text-left font-medium text-primary hover:underline" onClick={() => setOpen(r)}>{r.art === "Unternehmensbesuch" ? `Besuch: ${r.titel}` : r.titel}</button>{r.art === "Workshop" && <CoopWarning companies={missingWorkshopAgreements(r.raw, companies)} />}</TableCell><TableCell>{r.att ? <AttendanceCompanies attendance={r.att} companies={data?.companies ?? []} fallbackIds={(r as any).companyIds ?? [r.companyId]} /> : r.companyId ? <Link to="/firmen/$id" params={{ id: r.companyId }} className="text-primary hover:underline">{data?.companies.find((c) => c.id === r.companyId)?.name}</Link> : "–"}</TableCell><TableCell className="max-w-sm text-xs text-muted-foreground">{r.detail}</TableCell><TableCell>{code(r.org)}</TableCell><TableCell>{r.kuerzel}</TableCell><TableCell className="whitespace-nowrap text-xs">{lastChange(r.raw)}</TableCell>{xc.cells(r)}</TableRow>)}</TableBody></Table>)}
      </>}
      <ActivityDetail title={open ? `${open.art}: ${open.titel}` : ""} raw={open?.raw ?? null} onClose={() => setOpen(null)} />
    </>
  );
}


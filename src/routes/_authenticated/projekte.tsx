import { ProjectDialog } from "@/components/hub/ProjectDialog";
import { TitleSearch } from "@/components/hub/TitleSearch";
import { activityEndDate, latestFirst } from "@/lib/sorting";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { matchesTitle } from "@/lib/titleSearch";
import { initialActivityPartners } from "@/lib/activityPartners";
import { initialActivityInitials } from "@/lib/activityInitials";
import { useExtraColumns } from "@/components/hub/ExtraColumns";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Download, AlertTriangle, Info } from "lucide-react";
import { exportExcel } from "@/lib/export";
import { ActivityDetail } from "@/components/hub/ActivityDetail";
import { useCompanies } from "@/lib/hub";
import { supabase } from "@/integrations/supabase/client";
import { partnersOf } from "@/lib/kpi";
import { canEdit, lastChange, fmtDate, isAdmin, useMe, useOrgs } from "@/lib/hub";
import { PageHeader, Empty } from "@/components/hub/PageHeader";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/projekte")({
  head: () => ({ meta: [{ title: "Projekte & Skizzen – Trafo-Hub" }, { name: "description", content: "Angestoßene Projekte und Projektskizzen." }, { property: "og:title", content: "Projekte & Skizzen – Trafo-Hub" }, { property: "og:description", content: "Projekte und Skizzen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
const eur = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Page() {
  const { data: me } = useMe(); const orgs = useOrgs(); const qc = useQueryClient();
  const { data: allRows = [] } = useQuery({ queryKey: ["projects"], queryFn: async () => (await supabase.from("projects").select("*").is("archived_at", null).order("report_date", { ascending: false })).data ?? [] });
  const { data: companies = [] } = useCompanies();
  const { data: acts = [] } = useQuery({ queryKey: ["trigger-acts"], queryFn: async () => {
    const [v, e, a] = await Promise.all([supabase.from("visits").select("*").is("archived_at", null), supabase.from("events").select("*").is("archived_at", null), supabase.from("attendance").select("*").is("archived_at", null)]);
    return [...(v.data ?? []).map((x: any) => ({ type: "visit", id: x.id, date: x.visit_date, raw: x })), ...(e.data ?? []).map((x: any) => ({ type: "event", id: x.id, date: x.date_from, raw: { ...x, attendance: (a.data ?? []).filter((t: any) => t.event_id === x.id) } }))].sort((p, q) => q.date.localeCompare(p.date));
  } });
  const actLabel = (a: any) => a.type === "visit" ? `Besuch: ${companies.find((c) => c.id === a.raw.company_id)?.name ?? "Unternehmen"}` : `${a.raw.kind === "workshop" ? "Workshop" : "Veranstaltung"}: ${a.raw.title}`;
  const actOf = (r: any) => acts.find((a) => a.id === r.trigger_activity_id && a.type === r.trigger_activity_type);
  const [open, setOpen] = useState<any | null>(null); const [pview, setPview] = useState<any | null>(null);
  const [f, setF] = useState<any | null>(null);
  async function archive(id: string) { const { error } = await supabase.from("projects").update({ archived_at: new Date().toISOString() }).eq("id", id); if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["projects"] }); }
  const [titleQuery, setTitleQuery] = useState("");
  const rows = latestFirst(allRows.filter((r) => matchesTitle(r.title, titleQuery)), activityEndDate, (r) => r.title);
  const xc = useExtraColumns(rows, ['report_date','title','kind','funding','created_by_initials']);
  return (
    <>
      <PageHeader title="Projekte & Skizzen" subtitle="Gezählt wird die Initiierung, nicht die Bewilligung." actions={<div className="flex gap-2"><Button variant="outline" onClick={() => exportExcel({ section: "Projekte & Skizzen", description: "Liste", filters: [{ label: "Titel", value: titleQuery }] }, [{ name: "Projekte & Skizzen", rows: rows.map((r: any) => { const a = actOf(r); return { Meldung: fmtDate(r.report_date), Titel: r.title, Art: r.kind, "Fördermittel (€)": Number(r.funding ?? 0), Partner: partnersOf(r).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", "), "Auslösende Aktivität": a ? `${actLabel(a)} (${fmtDate(a.date)})` : ((r as any).trigger_activity_text ? `${(r as any).trigger_activity_text} (nicht verknüpft)` : ""), "Beteiligte Unternehmen": r.company_text ?? "", Kurzbeschreibung: r.description ?? "", "Angelegt durch": r.created_by_initials ?? "", "Letzte Änderung": lastChange(r), ...xc.exportRow(r) }; }) }])}><Download className="mr-2 h-4 w-4" />Excel</Button><Button onClick={() => setF({ report_date: new Date().toISOString().slice(0, 10), partner_org_ids: initialActivityPartners(me?.profile?.org_id), responsible_initials: initialActivityInitials(me?.profile?.initials) })}><Plus className="mr-2 h-4 w-4" />Neuer Eintrag</Button></div>} />
      <div className="no-print mb-4 flex flex-wrap items-end justify-between gap-3"><TitleSearch value={titleQuery} onChange={setTitleQuery} titles={allRows.map((r) => r.title)} />{xc.controls}</div>
      {rows.length === 0 ? <Empty>Keine Projekte oder Skizzen für die gewählte Suche.</Empty> : (
        <Table><TableHeader><TableRow><TableHead>Meldung</TableHead><TableHead>Titel</TableHead><TableHead>Art</TableHead><TableHead className="text-right">Fördermittel</TableHead><TableHead>Partner</TableHead><TableHead>Auslösende Aktivität</TableHead><TableHead>Kürzel</TableHead><TableHead>Letzte Änderung</TableHead><TableHead />{xc.heads}</TableRow></TableHeader>
          <TableBody>{rows.map((r) => <TableRow key={r.id}><TableCell>{fmtDate(r.report_date)}</TableCell><TableCell><button className="text-left font-medium text-primary hover:underline" onClick={() => setPview(r)}>{r.title}</button></TableCell><TableCell><div className="flex items-center gap-1">{r.kind}{r.update_note?.trim() && <Popover><PopoverTrigger asChild><Button size="icon" variant="ghost" className="h-7 w-7 shrink-0 text-primary" aria-label={`Update zu ${r.title} anzeigen`} title="Update anzeigen"><Info className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="w-80 max-w-[calc(100vw-2rem)]"><h3 className="mb-2 font-medium">Update</h3><p className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words text-sm">{r.update_note}</p></PopoverContent></Popover>}</div></TableCell><TableCell className="text-right">{eur(Number(r.funding ?? 0))}</TableCell>
            <TableCell>{partnersOf(r).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", ")}</TableCell><TableCell>{(() => { const a = actOf(r); return a ? <button className="text-left text-primary hover:underline" onClick={() => setOpen(a)}>{actLabel(a)}</button> : (r as any).trigger_activity_text ? <span className="inline-flex items-center gap-1" title="Nicht verknüpft – Aktivität bitte nachtragen"><AlertTriangle className="h-4 w-4 text-status-yellow" />{(r as any).trigger_activity_text}</span> : "–"; })()}</TableCell><TableCell>{r.created_by_initials}</TableCell><TableCell className="whitespace-nowrap text-xs">{lastChange(r)}</TableCell>
            <TableCell className="whitespace-nowrap text-right">{canEdit(me, r) && <Button size="sm" variant="ghost" onClick={() => setF({ ...r, partner_org_ids: partnersOf(r as any), company_ids: (r as any).company_ids ?? [] })}>Bearbeiten / Update</Button>}{isAdmin(me?.role) && canEdit(me, r) && <Button size="sm" variant="ghost" onClick={() => archive(r.id)}>Archivieren</Button>}</TableCell>{xc.cells(r)}</TableRow>)}</TableBody></Table>)}
      <ProjectDialog project={f} onClose={() => setF(null)} />
      <ActivityDetail title={open ? actLabel(open) : ""} raw={open?.raw ?? null} onClose={() => setOpen(null)} />
      <ActivityDetail title={pview ? `Projekt: ${pview.title}` : ""} raw={pview} onClose={() => setPview(null)} />
    </>
  );
}

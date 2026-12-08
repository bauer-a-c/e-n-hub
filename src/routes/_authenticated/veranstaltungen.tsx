import { EventDialog } from "@/components/hub/EventDialog";
export { EventDialog, isUrl } from "@/components/hub/EventDialog";
import { CoopWarning } from "@/components/hub/CoopWarning";
import { activityEndDate, latestFirst } from "@/lib/sorting";
import { missingWorkshopAgreements } from "@/lib/coopWarning";
import { TitleSearch } from "@/components/hub/TitleSearch";
import { matchesTitle } from "@/lib/titleSearch";
import { initialActivityPartners } from "@/lib/activityPartners";
import { initialActivityInitials } from "@/lib/activityInitials";
import { useExtraColumns } from "@/components/hub/ExtraColumns";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AttendancePopup } from "@/components/hub/AttendancePopup";
import { BillingDialog } from "@/components/hub/BillingDialog";
import { ActivityDetail } from "@/components/hub/ActivityDetail";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Download } from "lucide-react";
import { exportExcel } from "@/lib/export";
import { supabase } from "@/integrations/supabase/client";
import { partnersOf } from "@/lib/kpi";
import { canEdit, lastChange, fmtDate, isAdmin, useCompanies, useMe, useOrgs } from "@/lib/hub";
import { PageHeader, Empty } from "@/components/hub/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/veranstaltungen")({
  head: () => ({ meta: [{ title: "Workshops & Veranstaltungen – Trafo-Hub" }, { name: "description", content: "Workshops und Veranstaltungen mit Teilnahme-Tabelle erfassen." }, { property: "og:title", content: "Workshops & Veranstaltungen – Trafo-Hub" }, { property: "og:description", content: "Workshops und Veranstaltungen erfassen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});


function Page() {
  const { data: me } = useMe(); const orgs = useOrgs(); const qc = useQueryClient();
  const { data: allRows = [] } = useQuery({ queryKey: ["events"], queryFn: async () => (await supabase.from("events").select("*, attendance(*)").is("archived_at", null).order("date_from", { ascending: false })).data ?? [] });
  const [edit, setEdit] = useState<any | null>(null); const [view, setView] = useState<any | null>(null); const [tn, setTn] = useState<any | null>(null); const [bill, setBill] = useState<any | null>(null); const { data: companies = [] } = useCompanies();
  async function archive(id: string) { const { error } = await supabase.from("events").update({ archived_at: new Date().toISOString() }).eq("id", id); if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["events"] }); }
  const [titleQuery, setTitleQuery] = useState("");
  const events = latestFirst(allRows.filter((r) => matchesTitle(r.title, titleQuery)), activityEndDate, (r) => r.title);
  const xc = useExtraColumns(events, ['date_from','kind','run_no','event_mode','title','reached_estimate','signature_list_url','created_by_initials']);
  return (
    <>
      <PageHeader title="Workshops & Veranstaltungen" subtitle="Erfasst wird nach der Aktivität. Es werden keine Personen erfasst, nur Zahlen je Unternehmen." actions={<div className="flex gap-2"><Button variant="outline" onClick={() => exportExcel({ section: "Workshops & Veranstaltungen", description: "Liste", filters: [{ label: "Titel", value: titleQuery }] }, [{ name: "Veranstaltungen", rows: events.map((e: any) => ({ Datum: fmtDate(e.date_from), Art: e.kind === "workshop" ? `Workshop${e.run_no ? ` · DL ${e.run_no}` : ""}` : `Veranstaltung · ${e.event_mode}`, Titel: e.title, Partner: partnersOf(e).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", "), Teilnehmende: e.event_mode === "passiv" ? (e.reached_estimate ?? 0) : (e.attendance ?? []).reduce((s: number, a: any) => s + a.attended, 0), Kürzel: e.created_by_initials ?? "", "Letzte Änderung": lastChange(e), ...xc.exportRow(e) })) }])}><Download className="mr-2 h-4 w-4" />Excel</Button><Button onClick={() => setEdit({ partner_org_ids: initialActivityPartners(me?.profile?.org_id), responsible_initials: initialActivityInitials(me?.profile?.initials) })}><Plus className="mr-2 h-4 w-4" />Neuer Eintrag</Button></div>} />
      <div className="no-print mb-4 flex flex-wrap items-end justify-between gap-3"><TitleSearch value={titleQuery} onChange={setTitleQuery} titles={allRows.map((r) => r.title)} />{xc.controls}</div>
      {events.length === 0 ? <Empty>Keine Workshops oder Veranstaltungen für die gewählte Suche.</Empty> : (
        <Table><TableHeader><TableRow><TableHead>Datum</TableHead><TableHead>Art</TableHead><TableHead>Titel</TableHead><TableHead>Partner</TableHead><TableHead className="text-right">Teilnehmende</TableHead><TableHead>Kürzel</TableHead><TableHead>Letzte Änderung</TableHead><TableHead />{xc.heads}</TableRow></TableHeader>
          <TableBody>{events.map((e: any) => {
            const att = (e.attendance ?? []).reduce((s: number, a: any) => s + a.attended, 0);
            return <TableRow key={e.id}><TableCell>{fmtDate(e.date_from)}</TableCell>
              <TableCell><Badge variant="outline">{e.kind === "workshop" ? `Workshop${e.run_no ? ` · DL ${e.run_no}` : ""}` : `Veranstaltung · ${e.event_mode}`}</Badge></TableCell>
              <TableCell><button className="text-left font-medium text-primary hover:underline" onClick={() => setView(e)}>{e.title}</button><CoopWarning companies={missingWorkshopAgreements(e, companies)} /></TableCell><TableCell>{partnersOf(e).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", ")}</TableCell>
              <TableCell className="text-right">{e.event_mode === "passiv" ? `~${e.reached_estimate ?? 0}` : <div className="flex flex-col items-end"><button className="font-medium text-primary hover:underline" onClick={() => setTn(e)}>{att}</button>{e.signature_list_url && <a href={e.signature_list_url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">{e.kind === "workshop" ? "Unterschriftenliste" : "Teilnehmerliste (abgehakt)"} ↗</a>}</div>}</TableCell><TableCell>{e.created_by_initials}</TableCell><TableCell className="whitespace-nowrap text-xs">{lastChange(e)}</TableCell>
              <TableCell className="whitespace-nowrap text-right">{canEdit(me, e) && <Button size="sm" variant="ghost" onClick={() => setEdit(e)}>Bearbeiten</Button>}<Button size="sm" variant="ghost" onClick={() => setBill(e)}>Abrechnung</Button>{isAdmin(me?.role) && canEdit(me, e) && <Button size="sm" variant="ghost" onClick={() => archive(e.id)}>Archivieren</Button>}</TableCell>{xc.cells(e)}</TableRow>;
          })}</TableBody></Table>)}
      <ActivityDetail title={view?.title} raw={view} onClose={() => setView(null)} />
      <AttendancePopup ev={tn} onClose={() => setTn(null)} />
      <BillingDialog ev={bill} onClose={() => setBill(null)} />
      <EventDialog ev={edit} onClose={() => setEdit(null)} />
    </>
  );
}


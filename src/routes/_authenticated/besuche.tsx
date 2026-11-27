import { VisitDialog } from "@/components/hub/VisitDialog";
import { TitleSearch } from "@/components/hub/TitleSearch";
import { activityEndDate, latestFirst } from "@/lib/sorting";
import { matchesTitle } from "@/lib/titleSearch";
import { initialActivityPartners } from "@/lib/activityPartners";
import { initialActivityInitials } from "@/lib/activityInitials";
import { useExtraColumns } from "@/components/hub/ExtraColumns";
import { createFileRoute, Link } from "@tanstack/react-router";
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

export const Route = createFileRoute("/_authenticated/besuche")({
  head: () => ({ meta: [{ title: "Unternehmensbesuche – Trafo-Hub" }, { name: "description", content: "Unternehmensbesuche erfassen." }, { property: "og:title", content: "Unternehmensbesuche – Trafo-Hub" }, { property: "og:description", content: "Unternehmensbesuche erfassen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { data: me } = useMe(); const orgs = useOrgs(); const { data: companies = [] } = useCompanies();
  const { data: allRows = [] } = useQuery({ queryKey: ["visits"], queryFn: async () => (await supabase.from("visits").select("*").is("archived_at", null).order("visit_date", { ascending: false })).data ?? [] });
  const [edit, setEdit] = useState<any | null>(null); const [view, setView] = useState<any | null>(null); const qc = useQueryClient();
  const cname = (id: string) => companies.find((c) => c.id === id)?.name ?? "–";
  const repeat = (v: any) => allRows.some((o) => o.company_id === v.company_id && o.id !== v.id && (o.visit_date < v.visit_date || (o.visit_date === v.visit_date && o.created_at! < v.created_at!)));
  async function archive(id: string) { const { error } = await supabase.from("visits").update({ archived_at: new Date().toISOString() }).eq("id", id); if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["visits"] }); }
  const [titleQuery, setTitleQuery] = useState("");
  const visits = latestFirst(allRows.filter((r) => matchesTitle(cname(r.company_id), titleQuery)), activityEndDate, (r) => cname(r.company_id));
  const xc = useExtraColumns(visits, ['visit_date','company_id','intent','topics','created_by_initials']);
  return (
    <>
      <PageHeader title="Unternehmensbesuche" subtitle="Erfasst wird nach dem Besuch." actions={<div className="flex gap-2"><Button variant="outline" onClick={() => exportExcel({ section: "Unternehmensbesuche", description: "Liste", filters: [{ label: "Titel", value: titleQuery }] }, [{ name: "Besuche", rows: visits.map((v) => ({ Datum: fmtDate(v.visit_date), Unternehmen: cname(v.company_id), Partner: partnersOf(v).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", "), Absicht: v.intent ?? "", Themen: (v.topics ?? []).join(", "), Wiederholung: repeat(v) ? "ja" : "nein", Kürzel: v.created_by_initials ?? "", "Letzte Änderung": lastChange(v), ...xc.exportRow(v) })) }])}><Download className="mr-2 h-4 w-4" />Excel</Button><Button onClick={() => setEdit({ partner_org_ids: initialActivityPartners(me?.profile?.org_id), responsible_initials: initialActivityInitials(me?.profile?.initials) })}><Plus className="mr-2 h-4 w-4" />Neuer Besuch</Button></div>} />
      <div className="no-print mb-4 flex flex-wrap items-end justify-between gap-3"><TitleSearch value={titleQuery} onChange={setTitleQuery} titles={allRows.map((r) => cname(r.company_id))} label="Besuch / Unternehmen suchen" />{xc.controls}</div>
      {visits.length === 0 ? <Empty>Keine Besuche für die gewählte Suche.</Empty> : (
        <Table><TableHeader><TableRow><TableHead>Datum</TableHead><TableHead>Besuch</TableHead><TableHead>Unternehmen</TableHead><TableHead>Partner</TableHead><TableHead>Absicht</TableHead><TableHead>Themen</TableHead><TableHead>Wdh.</TableHead><TableHead>Kürzel</TableHead><TableHead>Letzte Änderung</TableHead><TableHead />{xc.heads}</TableRow></TableHeader>
          <TableBody>{visits.map((v) => (
            <TableRow key={v.id}><TableCell>{fmtDate(v.visit_date)}</TableCell><TableCell><button className="text-left font-medium text-primary hover:underline" onClick={() => setView(v)}>Besuch: {cname(v.company_id)}</button></TableCell><TableCell><Link to="/firmen/$id" params={{ id: v.company_id }} className="text-primary hover:underline">{cname(v.company_id)}</Link></TableCell>
              <TableCell>{partnersOf(v).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", ")}</TableCell><TableCell>{v.intent}</TableCell>
              <TableCell className="max-w-xs text-xs">{v.topics.join(", ")}</TableCell><TableCell>{repeat(v) && <Badge variant="outline">ja</Badge>}</TableCell>
              <TableCell>{v.created_by_initials}</TableCell><TableCell className="whitespace-nowrap text-xs">{lastChange(v)}</TableCell>
              <TableCell className="space-x-1 whitespace-nowrap text-right">{canEdit(me, v) && <Button size="sm" variant="ghost" onClick={() => setEdit(v)}>Bearbeiten</Button>}
                {isAdmin(me?.role) && canEdit(me, v) && <Button size="sm" variant="ghost" onClick={() => archive(v.id)}>Archivieren</Button>}</TableCell>{xc.cells(v)}</TableRow>))}
          </TableBody></Table>)}
      <ActivityDetail title={view ? `Besuch: ${cname(view.company_id)}` : ""} raw={view} onClose={() => setView(null)} />
      <VisitDialog visit={edit} onClose={() => setEdit(null)} />
    </>
  );
}


import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe, useOrgs, useSetting } from "@/lib/hub";
import { DASHBOARD_BLOCKS as BLOCKS, availableDashboardBlocks, visibleDashboardLayout } from "@/lib/dashboardBlocks";
import { useDashboardBlocks } from "@/lib/useDashboardBlocks";
import { useAllData } from "@/lib/useKpi";
import { noShowStats, type NoShowPart } from "@/lib/kpi";
import { LIGHT_CLASS, agoLabel, daysSince, lastEntry, lightFor, timelyQuota, type Entry } from "@/lib/entryStatus";
import { useKpiBoard } from "@/components/hub/KpiBoard";
import { PartnersBlock } from "@/components/hub/PartnerProfiles";
import { ProfilesBlock } from "@/components/hub/ProjectProfiles";
import { PageHeader } from "@/components/hub/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard – Trafo-Hub" }, { name: "description", content: "Persönliches Dashboard mit frei wählbaren Bausteinen." }, { property: "og:title", content: "Dashboard – Trafo-Hub" }, { property: "og:description", content: "Persönliches Dashboard." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { data: me } = useMe(); const qc = useQueryClient();
  const { data: availability } = useDashboardBlocks();
  const layout: string[] = (me?.profile?.dashboard_layout as string[] | null) ?? ["kpi", "status"];
  const visibleLayout = availability ? visibleDashboardLayout(layout, availability) : [];
  async function save(next: string[]) {
    if (!me?.profile) return;
    qc.setQueryData(["me"], { ...me, profile: { ...me.profile, dashboard_layout: next } });
    await supabase.from("profiles").update({ dashboard_layout: next }).eq("id", me.user.id);
  }
  const move = (i: number, d: number) => {
    const current = visibleLayout[i]; const adjacent = visibleLayout[i + d];
    if (!current || !adjacent) return;
    const n = [...layout]; const from = n.indexOf(current); const to = n.indexOf(adjacent);
    n[from] = adjacent; n[to] = current; save(n);
  };
  const missing = availability ? availableDashboardBlocks(availability).filter((b) => !layout.includes(b)) : [];
  return (
    <>
      <PageHeader title={`Guten Tag, ${me?.profile?.full_name?.split(" ")[0] ?? ""}`} subtitle="Stelle dir dein Dashboard aus Bausteinen zusammen." actions={missing.length > 0 && (
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline"><Plus className="mr-2 h-4 w-4" />Baustein hinzufügen</Button></DropdownMenuTrigger>
          <DropdownMenuContent>{missing.map((b) => <DropdownMenuItem key={b} onClick={() => save([...layout, b])}>{BLOCKS[b]}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>)} />
      <div className="space-y-6">{visibleLayout.map((b, i) => (
        <section key={b}>
          <div className="mb-2 flex items-center justify-between"><h2 className="text-xl">{BLOCKS[b]}</h2>
            <div className="flex gap-1"><Button size="icon" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" disabled={i === visibleLayout.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => save(layout.filter((x) => x !== b))}><X className="h-4 w-4" /></Button></div></div>
          {b === "kpi" && <KpiBlock />}{b === "overview" && <ProfilesBlock />}{b === "partners" && <PartnersBlock />}
          {b === "documents" && <DocsBlock />}{b === "status" && <StatusBlock />}{b === "noshow" && <NoShowBlock />}
        </section>))}
        {availability && visibleLayout.length === 0 && <p className="text-muted-foreground">Keine verfügbaren Bausteine gewählt.</p>}
      </div>
    </>
  );
}
function KpiBlock() { const b = useKpiBoard({}, { charts: false }); return <>{b.node}<Link to="/kpi" className="mt-2 inline-block text-sm text-primary">Zur KPI-Verwaltung →</Link></>; }
function TextBlock({ k }: { k: string }) { const { data } = useSetting<{ text?: string }>(k); return <Card><CardContent className="whitespace-pre-wrap pt-6 text-sm">{data?.text || "Noch kein Inhalt. Wird in der Administration gepflegt."}</CardContent></Card>; }
function DocsBlock() {
  const { data } = useSetting<{ items?: { title: string; url: string }[] }>("documents");
  const items = data?.items ?? [];
  return <Card><CardContent className="pt-6">{items.length === 0 ? <p className="text-sm text-muted-foreground">Noch keine Dokumente hinterlegt.</p> :
    <ul className="space-y-2">{items.map((d, i) => <li key={i}><a href={d.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">{d.title}</a></li>)}</ul>}</CardContent></Card>;
}
function StatusBlock() {
  const { data: me } = useMe(); const { data } = useAllData(); const orgs = useOrgs();
  if (!data || !me) return null;
  const all: (Entry & { created_by: string | null; created_by_org: string | null })[] = [
    ...data.visits.map((r: any) => ({ ...r, activity_date: r.visit_date })),
    ...data.events.map((r: any) => ({ ...r, activity_date: r.date_from })),
    ...data.projects.map((r: any) => ({ ...r, activity_date: r.report_date })),
  ];
  const mine = all.filter((r) => r.created_by === me.user.id);
  const org = all.filter((r) => r.created_by_org === me.profile?.org_id);
  const orgCode = orgs.find((o) => o.id === me.profile?.org_id)?.code ?? "Organisation";
  const tile = (label: string, rows: Entry[]) => {
    const d = daysSince(lastEntry(rows)); const q = timelyQuota(rows);
    return <Card key={label}><CardHeader className="pb-1"><CardTitle className="text-sm font-normal text-muted-foreground">{label}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-3"><span className={`h-5 w-5 rounded-full ${LIGHT_CLASS[lightFor(d)]}`} aria-label={`Ampel ${lightFor(d)}`} />
          <span className="font-display text-2xl">{agoLabel(d)}</span></div>
        <div><div className="font-display text-4xl text-primary">{q.pct === null ? "–" : `${q.pct} %`}</div>
          <p className="text-xs text-muted-foreground">{q.total ? `${q.timely} von ${q.total} Einträgen innerhalb von 7 Tagen nach der Aktivität erfasst${q.pct! >= 80 ? " – stark!" : ""}` : "Noch keine Einträge"}</p>
          {q.pct !== null && <div className="mt-2 h-2 rounded bg-muted"><div className="h-2 rounded bg-primary" style={{ width: `${q.pct}%` }} /></div>}</div>
      </CardContent></Card>;
  };
  return <div className="grid gap-4 md:grid-cols-3">{tile("Ich", mine)}{tile(`Organisation ${orgCode}`, org)}{tile("Projekt gesamt", all)}</div>;
}

function NoShowBlock() {
  const { data } = useAllData();
  if (!data) return null;
  const s = noShowStats(data.events as any, data.attendance as any);
  const txt = (p: NoShowPart) => p.registered ? `${p.noShows} No-Shows bei ${p.registered} Anmeldungen · ${p.attended} erschienen` : "Noch keine Anmeldungen erfasst";
  const pct = (p: NoShowPart) => (p.pct === null ? "–" : `${p.pct.toLocaleString("de-DE")} %`);
  return <Card><CardContent className="space-y-4 pt-6">
    <div><div className="font-display text-5xl text-primary">{pct(s.total)}</div><p className="text-sm text-muted-foreground">Gesamt: {txt(s.total)}</p></div>
    <div className="grid gap-4 md:grid-cols-2">{([["Workshops", s.workshop], ["Veranstaltungen", s.veranstaltung]] as const).map(([l, p]) =>
      <div key={l} className="rounded-sm border p-3"><div className="text-sm text-muted-foreground">{l}</div><div className="font-display text-2xl text-primary">{pct(p)}</div><p className="text-xs text-muted-foreground">{txt(p)}</p></div>)}</div>
  </CardContent></Card>;
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe, useOrgs, useSetting } from "@/lib/hub";
import { useAllData } from "@/lib/useKpi";
import { useKpiBoard } from "@/components/hub/KpiBoard";
import { PageHeader } from "@/components/hub/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard – Trafo-Hub" }, { name: "description", content: "Persönliches Dashboard mit frei wählbaren Bausteinen." }, { property: "og:title", content: "Dashboard – Trafo-Hub" }, { property: "og:description", content: "Persönliches Dashboard." }] }),
  component: Page,
});

const BLOCKS: Record<string, string> = { kpi: "KPI-Übersicht", overview: "Projektübersicht", partners: "Projektpartner", documents: "Wichtigste Dokumente", status: "Eingabestatus" };

function Page() {
  const { data: me } = useMe(); const qc = useQueryClient();
  const layout: string[] = (me?.profile?.dashboard_layout as string[] | null) ?? ["kpi", "status"];
  async function save(next: string[]) {
    qc.setQueryData(["me"], { ...me, profile: { ...me!.profile, dashboard_layout: next } });
    await supabase.from("profiles").update({ dashboard_layout: next }).eq("id", me!.user.id);
  }
  const move = (i: number, d: number) => { const n = [...layout]; [n[i], n[i + d]] = [n[i + d]!, n[i]!]; save(n); };
  const missing = Object.keys(BLOCKS).filter((b) => !layout.includes(b));
  return (
    <>
      <PageHeader title={`Guten Tag, ${me?.profile?.full_name?.split(" ")[0] ?? ""}`} subtitle="Stelle dir dein Dashboard aus Bausteinen zusammen." actions={missing.length > 0 && (
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline"><Plus className="mr-2 h-4 w-4" />Baustein hinzufügen</Button></DropdownMenuTrigger>
          <DropdownMenuContent>{missing.map((b) => <DropdownMenuItem key={b} onClick={() => save([...layout, b])}>{BLOCKS[b]}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>)} />
      <div className="space-y-6">{layout.filter((b) => BLOCKS[b]).map((b, i) => (
        <section key={b}>
          <div className="mb-2 flex items-center justify-between"><h2 className="text-xl">{BLOCKS[b]}</h2>
            <div className="flex gap-1"><Button size="icon" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" disabled={i === layout.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => save(layout.filter((x) => x !== b))}><X className="h-4 w-4" /></Button></div></div>
          {b === "kpi" && <KpiBlock />}{b === "overview" && <TextBlock k="project_overview" />}{b === "partners" && <TextBlock k="partners" />}
          {b === "documents" && <DocsBlock />}{b === "status" && <StatusBlock />}
        </section>))}
        {layout.length === 0 && <p className="text-muted-foreground">Noch keine Bausteine gewählt.</p>}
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
  const all = [...data.visits, ...data.events, ...data.projects];
  const mine = all.filter((r) => r.created_by === me.user.id).length;
  const org = all.filter((r) => r.created_by_org === me.profile?.org_id).length;
  const items = [["Meine Einträge", mine], [`Einträge ${orgs.find((o) => o.id === me.profile?.org_id)?.code ?? "Organisation"}`, org], ["Einträge gesamt", all.length]];
  return <div className="grid grid-cols-3 gap-4">{items.map(([l, v]) => <Card key={l as string}><CardHeader className="pb-1"><CardTitle className="text-sm font-normal text-muted-foreground">{l}</CardTitle></CardHeader><CardContent className="font-display text-4xl text-primary">{v}</CardContent></Card>)}</div>;
}

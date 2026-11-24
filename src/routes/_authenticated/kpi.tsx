import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Download, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/hub";
import { useAllData } from "@/lib/useKpi";
import type { Filter } from "@/lib/kpi";
import { PageHeader } from "@/components/hub/PageHeader";
import { FilterBar } from "@/components/hub/FilterBar";
import { useKpiBoard } from "@/components/hub/KpiBoard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OptionSelect } from "@/components/hub/Fields";

export const Route = createFileRoute("/_authenticated/kpi")({
  head: () => ({ meta: [{ title: "KPI-Verwaltung – Trafo-Hub" }, { name: "description", content: "Projekt- und regionale KPIs mit Zielwerten." }, { property: "og:title", content: "KPI-Verwaltung – Trafo-Hub" }, { property: "og:description", content: "KPIs mit Zielwerten." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const [f, setF] = useState<Filter>({}); const [busy, setBusy] = useState(false); const { data: me } = useMe();
  const board = useKpiBoard(f, { regional: true });
  return (
    <>
      <PageHeader title="KPI-Verwaltung" subtitle="Projekt-KPIs berechnen sich automatisch. Regionale KPIs werden gepflegt. Fortschritt = Anteil am Zielwert." actions={<Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { await board.exportXlsx(); } finally { setBusy(false); } }}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}{busy ? "Excel wird vorbereitet …" : "Excel mit Grafiken"}</Button>} />
      <FilterBar value={f} onChange={setF} hideOrg />
      {board.node}
      {me?.role === "lead_admin" && <LeadTools />}
    </>
  );
}

function LeadTools() {
  const { data } = useAllData(); const qc = useQueryClient();
  const [rv, setRv] = useState<any>({ code: "RKPI1" });
  if (!data) return null;
  async function saveTarget(code: string, target: string) {
    const { error } = await supabase.from("kpi_targets").update({ target: Number(target) }).eq("code", code);
    if (error) toast.error(error.message); else { toast.success("Zielwert gespeichert."); qc.invalidateQueries({ queryKey: ["alldata"] }); }
  }
  async function addRegional() {
    if (!rv.year || rv.value === undefined || rv.value === "") return void toast.error("Jahr und Wert angeben.");
    const { error } = await supabase.from("regional_values").upsert({ code: rv.code, year: Number(rv.year), value: Number(rv.value), data_label: rv.data_label?.trim() || null, source: rv.source || null, as_of: rv.as_of || null }, { onConflict: "code,year" });
    if (error) toast.error(error.message); else { toast.success("Wert gespeichert."); qc.invalidateQueries({ queryKey: ["alldata"] }); }
  }
  async function delRegional(id: string) { await supabase.from("regional_values").delete().eq("id", id); qc.invalidateQueries({ queryKey: ["alldata"] }); }
  return (
    <div className="no-print mt-10 grid gap-6 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Zielwerte</CardTitle></CardHeader><CardContent>
        <Table><TableBody>{data.targets.map((t) => <TableRow key={t.code}><TableCell className="font-semibold">{t.code}</TableCell><TableCell>{t.name}</TableCell>
          <TableCell className="w-32"><Input type="number" defaultValue={Number(t.target)} onBlur={(e) => Number(e.target.value) !== Number(t.target) && saveTarget(t.code, e.target.value)} /></TableCell></TableRow>)}</TableBody></Table>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Regionale KPIs pflegen</CardTitle></CardHeader><CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <OptionSelect value={rv.code} onChange={(v) => setRv({ ...rv, code: v })} options={data.targets.filter((t) => t.kind === "regional").map((t) => ({ value: t.code, label: `${t.code} ${t.name}` }))} />
          <Input placeholder="Jahr" type="number" value={rv.year ?? ""} onChange={(e) => setRv({ ...rv, year: e.target.value })} />
          <Input placeholder="Wert" type="number" step="any" value={rv.value ?? ""} onChange={(e) => setRv({ ...rv, value: e.target.value })} />
          <Input placeholder="Quelle" value={rv.source ?? ""} onChange={(e) => setRv({ ...rv, source: e.target.value })} />
          <label className="col-span-2 text-sm">Daten<Input placeholder="z. B. Anteil an Beschäftigung" value={rv.data_label ?? ""} onChange={(e) => setRv({ ...rv, data_label: e.target.value })} /></label>
          <label className="text-sm">Stand<Input type="date" value={rv.as_of ?? ""} onChange={(e) => setRv({ ...rv, as_of: e.target.value })} /></label>
          <Button className="self-end" onClick={addRegional}>Speichern</Button>
        </div>
        <Table><TableHeader><TableRow><TableHead>KPI</TableHead><TableHead>Jahr</TableHead><TableHead>Wert</TableHead><TableHead>Daten</TableHead><TableHead>Quelle</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{data.regional.map((r) => <TableRow key={r.id}><TableCell>{r.code}</TableCell><TableCell>{r.year}</TableCell><TableCell>{Number(r.value).toLocaleString("de-DE")}</TableCell><TableCell className="max-w-48 whitespace-normal break-words">{r.data_label}</TableCell><TableCell>{r.source}</TableCell><TableCell><Button size="sm" variant="ghost" onClick={() => delRegional(r.id)}>Löschen</Button></TableCell></TableRow>)}</TableBody></Table>
      </CardContent></Card>
    </div>
  );
}

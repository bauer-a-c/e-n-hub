import { TitleSearch } from "@/components/hub/TitleSearch";
import { activityEndDate, latestFirst } from "@/lib/sorting";
import { projectUpdateFields } from "@/lib/projectUpdate";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { matchesTitle } from "@/lib/titleSearch";
import { initialActivityPartners } from "@/lib/activityPartners";
import { useExtraColumns } from "@/components/hub/ExtraColumns";
import { useWorkPackages, useSubItems } from "@/lib/workPackages";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Download, AlertTriangle, Info } from "lucide-react";
import { ActivitySuggest } from "@/components/hub/ActivitySuggest";
import { exportExcel } from "@/lib/export";
import { ActivityDetail } from "@/components/hub/ActivityDetail";
import { useCompanies } from "@/lib/hub";
import { supabase } from "@/integrations/supabase/client";
import { partnersOf } from "@/lib/kpi";
import { canEdit, lastChange, fmtDate, isAdmin, useMe, useOptions, useOrgs } from "@/lib/hub";
import { PageHeader, Empty } from "@/components/hub/PageHeader";
import { Field, OrgMultiSelect, OptionSelect, InitialsMultiSelect, CompanyMultiSearch } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/projekte")({
  head: () => ({ meta: [{ title: "Projekte & Skizzen – Trafo-Hub" }, { name: "description", content: "Angestoßene Projekte und Projektskizzen." }, { property: "og:title", content: "Projekte & Skizzen – Trafo-Hub" }, { property: "og:description", content: "Projekte und Skizzen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
const eur = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const actCompanies = (a: any): string[] => { if (!a) return []; if (a.type === "visit") return a.raw.company_id ? [a.raw.company_id] : []; const ids = [...(a.raw.attendance ?? []).map((t: any) => t.company_id), ...(a.raw.cooperation_company_ids ?? []), ...(a.raw.organizer_company_ids ?? [])].filter(Boolean); return [...new Set(ids)] as string[]; };

function Page() {
  const { data: me } = useMe(); const workPackages = useWorkPackages(), subItems = useSubItems(); const orgs = useOrgs(); const kinds = useOptions("project_kind"); const qc = useQueryClient();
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
  const set = (k: string) => (v: any) => setF((p: any) => ({ ...p, [k]: v }));
  async function save() {
    if (f.funding !== "" && f.funding != null && !(Number(String(f.funding).replace(",", ".")) >= 0)) return void toast.error("Fördermittel bitte als Betrag angeben, z. B. 1234,56.");
    if (!f.responsible_initials?.length) return void toast.error("Bitte mindestens ein Kürzel unter Zuständigkeit wählen.");
    if (!f.title || !f.kind || !f.report_date || !f.partner_org_ids?.length || !f.work_package || !f.sub_item) return void toast.error("Bitte Titel, Art, Datum, Partner, Arbeitspaket und Unterpunkt angeben.");
    const p = { responsible_initials: f.responsible_initials, work_package: f.work_package, sub_item: f.sub_item, title: f.title, kind: f.kind, funding: Math.round(Number(String(f.funding ?? "").replace(",", ".") || 0) * 100) / 100, description: f.description || null, company_ids: f.company_ids ?? [], company_text: (f.company_ids ?? []).map((id: string) => companies.find((c) => c.id === id)?.name).filter(Boolean).join(", ") || null, report_date: f.report_date, partner_org_ids: f.partner_org_ids, partner_org_id: f.partner_org_ids[0], trigger_activity_type: f.trigger_activity_id ? f.trigger_activity_type : null, trigger_activity_id: f.trigger_activity_id || null, trigger_activity_text: f.trigger_activity_id ? null : (f.trigger_activity_text?.trim() || null) };
    const r = f.id ? await supabase.from("projects").update({ ...p, ...projectUpdateFields(f.id, f.update_note) }).eq("id", f.id) : await supabase.from("projects").insert(p);
    if (r.error) return void toast.error(r.error.message);
    if (!p.trigger_activity_id && p.trigger_activity_text) toast.warning("Auslösende Aktivität ist nicht verknüpft – bitte die Aktivität im Hub nachtragen und anschließend verknüpfen."); else toast.success("Gespeichert."); qc.invalidateQueries({ queryKey: ["projects"] }); setF(null);
  }
  async function archive(id: string) { const { error } = await supabase.from("projects").update({ archived_at: new Date().toISOString() }).eq("id", id); if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["projects"] }); }
  const [titleQuery, setTitleQuery] = useState("");
  const rows = latestFirst(allRows.filter((r) => matchesTitle(r.title, titleQuery)), activityEndDate, (r) => r.title);
  const xc = useExtraColumns(rows, ['report_date','title','kind','funding','created_by_initials']);
  return (
    <>
      <PageHeader title="Projekte & Skizzen" subtitle="Gezählt wird die Initiierung, nicht die Bewilligung." actions={<div className="flex gap-2"><Button variant="outline" onClick={() => exportExcel({ section: "Projekte & Skizzen", description: "Liste", filters: [{ label: "Titel", value: titleQuery }] }, [{ name: "Projekte & Skizzen", rows: rows.map((r: any) => { const a = actOf(r); return { Meldung: fmtDate(r.report_date), Titel: r.title, Art: r.kind, "Fördermittel (€)": Number(r.funding ?? 0), Partner: partnersOf(r).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", "), "Auslösende Aktivität": a ? `${actLabel(a)} (${fmtDate(a.date)})` : ((r as any).trigger_activity_text ? `${(r as any).trigger_activity_text} (nicht verknüpft)` : ""), "Beteiligte Unternehmen": r.company_text ?? "", Kurzbeschreibung: r.description ?? "", "Angelegt durch": r.created_by_initials ?? "", "Letzte Änderung": lastChange(r), ...xc.exportRow(r) }; }) }])}><Download className="mr-2 h-4 w-4" />Excel</Button><Button onClick={() => setF({ report_date: new Date().toISOString().slice(0, 10), partner_org_ids: initialActivityPartners(me?.profile?.org_id) })}><Plus className="mr-2 h-4 w-4" />Neuer Eintrag</Button></div>} />
      <div className="no-print mb-4 flex flex-wrap items-end justify-between gap-3"><TitleSearch value={titleQuery} onChange={setTitleQuery} titles={allRows.map((r) => r.title)} />{xc.controls}</div>
      {rows.length === 0 ? <Empty>Keine Projekte oder Skizzen für die gewählte Suche.</Empty> : (
        <Table><TableHeader><TableRow><TableHead>Meldung</TableHead><TableHead>Titel</TableHead><TableHead>Art</TableHead><TableHead className="text-right">Fördermittel</TableHead><TableHead>Partner</TableHead><TableHead>Auslösende Aktivität</TableHead><TableHead>Kürzel</TableHead><TableHead>Letzte Änderung</TableHead><TableHead />{xc.heads}</TableRow></TableHeader>
          <TableBody>{rows.map((r) => <TableRow key={r.id}><TableCell>{fmtDate(r.report_date)}</TableCell><TableCell><button className="text-left font-medium text-primary hover:underline" onClick={() => setPview(r)}>{r.title}</button></TableCell><TableCell><div className="flex items-center gap-1">{r.kind}{r.update_note?.trim() && <Popover><PopoverTrigger asChild><Button size="icon" variant="ghost" className="h-7 w-7 shrink-0 text-primary" aria-label={`Update zu ${r.title} anzeigen`} title="Update anzeigen"><Info className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="w-80 max-w-[calc(100vw-2rem)]"><h3 className="mb-2 font-medium">Update</h3><p className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words text-sm">{r.update_note}</p></PopoverContent></Popover>}</div></TableCell><TableCell className="text-right">{eur(Number(r.funding ?? 0))}</TableCell>
            <TableCell>{partnersOf(r).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", ")}</TableCell><TableCell>{(() => { const a = actOf(r); return a ? <button className="text-left text-primary hover:underline" onClick={() => setOpen(a)}>{actLabel(a)}</button> : (r as any).trigger_activity_text ? <span className="inline-flex items-center gap-1" title="Nicht verknüpft – Aktivität bitte nachtragen"><AlertTriangle className="h-4 w-4 text-status-yellow" />{(r as any).trigger_activity_text}</span> : "–"; })()}</TableCell><TableCell>{r.created_by_initials}</TableCell><TableCell className="whitespace-nowrap text-xs">{lastChange(r)}</TableCell>
            <TableCell className="whitespace-nowrap text-right">{canEdit(me, r) && <Button size="sm" variant="ghost" onClick={() => setF({ ...r, partner_org_ids: partnersOf(r as any), company_ids: (r as any).company_ids ?? [] })}>Bearbeiten / Update</Button>}{isAdmin(me?.role) && canEdit(me, r) && <Button size="sm" variant="ghost" onClick={() => archive(r.id)}>Archivieren</Button>}</TableCell>{xc.cells(r)}</TableRow>)}</TableBody></Table>)}
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>{f?.id ? "Eintrag bearbeiten" : "Neues Projekt / neue Skizze"}</DialogTitle></DialogHeader>
          {f && <div className="grid grid-cols-2 gap-4">
            {f.id && <div className="col-span-2"><Field label="Update"><Textarea aria-label="Update" value={f.update_note ?? ""} onChange={(e) => set("update_note")(e.target.value)} /></Field></div>}
            <div className="col-span-2"><Field label="Titel" required><Input value={f.title ?? ""} onChange={(e) => set("title")(e.target.value)} /></Field></div>
            <Field label="Art" required><OptionSelect value={f.kind} onChange={set("kind")} options={kinds} /></Field>
            <Field label="Fördermittel (Euro)"><Input type="number" min={0} step="0.01" inputMode="decimal" placeholder="0,00" value={f.funding ?? ""} onChange={(e) => set("funding")(e.target.value)} /></Field>
            <div className="col-span-2"><Field label="Zuständigkeit" required><InitialsMultiSelect value={f.responsible_initials ?? []} onChange={set("responsible_initials")} /></Field></div>
            <Field label="Arbeitspaket" required><OptionSelect value={f.work_package} onChange={set("work_package")} options={workPackages} /></Field>
            <Field label="Unterpunkt" required><OptionSelect value={f.sub_item} onChange={set("sub_item")} options={subItems} /></Field>
            <Field label="Datum der Meldung" required><Input type="date" value={f.report_date ?? ""} onChange={(e) => set("report_date")(e.target.value)} /></Field>
            <Field label="Verantwortliche Partner" required><OrgMultiSelect abbreviations value={f.partner_org_ids ?? []} onChange={set("partner_org_ids")} /></Field>
            <div className="col-span-2"><Field label="Kurzbeschreibung" hint="Möglichst anonymisiert, ohne Unternehmensname."><Textarea value={f.description ?? ""} onChange={(e) => set("description")(e.target.value)} /></Field></div>
            <div className="col-span-2"><Field label="Auslösende Aktivität (optional)">{(() => { const opts = acts.map((a) => ({ value: `${a.type}:${a.id}`, label: `${fmtDate(a.date)} · ${actLabel(a)}` })); const cur = f.trigger_activity_id ? opts.find((o) => o.value === `${f.trigger_activity_type}:${f.trigger_activity_id}`) ?? null : null; return <ActivitySuggest selected={cur} text={f.trigger_activity_text ?? ""} options={opts} onText={(t) => setF((p: any) => ({ ...p, trigger_activity_text: t }))} onSelect={(v) => setF((p: any) => { if (!v) return { ...p, trigger_activity_id: null, trigger_activity_type: null, trigger_activity_text: "" }; const [t, id] = v.split(":"); const ids = actCompanies(acts.find((a) => a.type === t && a.id === id)); return { ...p, trigger_activity_type: t, trigger_activity_id: id, trigger_activity_text: null, company_ids: ids.length ? ids : (p.company_ids ?? []) }; })} />; })()}</Field></div>
            <div className="col-span-2"><Field label="Beteiligte Unternehmen (optional)" hint={f.trigger_activity_id ? "Automatisch aus der auslösenden Aktivität übernommen – bei Bedarf anpassen." : "Aus dem Unternehmensregister wählen oder neues Unternehmen anlegen."}><CompanyMultiSearch value={f.company_ids ?? []} onChange={set("company_ids")} /></Field></div>
          </div>}
          <DialogFooter><Button variant="outline" onClick={() => setF(null)}>Abbrechen</Button><Button onClick={save}>Speichern</Button></DialogFooter></DialogContent>
      </Dialog>
      <ActivityDetail title={open ? actLabel(open) : ""} raw={open?.raw ?? null} onClose={() => setOpen(null)} />
      <ActivityDetail title={pview ? `Projekt: ${pview.title}` : ""} raw={pview} onClose={() => setPview(null)} />
    </>
  );
}

import { CoopWarning } from "@/components/hub/CoopWarning";
import { activityEndDate, latestFirst } from "@/lib/sorting";
import { missingWorkshopAgreements } from "@/lib/coopWarning";
import { TitleSearch } from "@/components/hub/TitleSearch";
import { matchesTitle } from "@/lib/titleSearch";
import { initialActivityPartners } from "@/lib/activityPartners";
import { useExtraColumns } from "@/components/hub/ExtraColumns";
import { Textarea } from "@/components/ui/textarea";
import { useWorkPackages, useSubItems } from "@/lib/workPackages";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ParticipantListUpload, type UploadedAttendance } from "@/components/hub/ParticipantListUpload";
import { ImportHelp } from "@/components/hub/ImportHelp";
import { AttendancePopup } from "@/components/hub/AttendancePopup";
import { ActivityDetail } from "@/components/hub/ActivityDetail";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Download, Upload } from "lucide-react";
import { exportExcel } from "@/lib/export";
import { supabase } from "@/integrations/supabase/client";
import { partnersOf } from "@/lib/kpi";
import { canEdit, lastChange, fmtDate, isAdmin, useCompanies, useMe, useOptions, useOrgs } from "@/lib/hub";
import { noShows } from "@/lib/kpi";
import { PageHeader, Empty } from "@/components/hub/PageHeader";
import { CompanyMultiSearch, CompanySearch, Field, OrgMultiSelect, OptionSelect, InitialsMultiSelect } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/veranstaltungen")({
  head: () => ({ meta: [{ title: "Workshops & Veranstaltungen – Trafo-Hub" }, { name: "description", content: "Workshops und Veranstaltungen mit Teilnahme-Tabelle erfassen." }, { property: "og:title", content: "Workshops & Veranstaltungen – Trafo-Hub" }, { property: "og:description", content: "Workshops und Veranstaltungen erfassen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

type Att = { company_id: string | null; no_company_type: string | null; registered: number; attended: number };

function Page() {
  const { data: me } = useMe(); const orgs = useOrgs(); const qc = useQueryClient();
  const { data: allRows = [] } = useQuery({ queryKey: ["events"], queryFn: async () => (await supabase.from("events").select("*, attendance(*)").is("archived_at", null).order("date_from", { ascending: false })).data ?? [] });
  const [edit, setEdit] = useState<any | null>(null); const [view, setView] = useState<any | null>(null); const [tn, setTn] = useState<any | null>(null); const { data: companies = [] } = useCompanies();
  async function archive(id: string) { const { error } = await supabase.from("events").update({ archived_at: new Date().toISOString() }).eq("id", id); if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["events"] }); }
  const [titleQuery, setTitleQuery] = useState("");
  const events = latestFirst(allRows.filter((r) => matchesTitle(r.title, titleQuery)), activityEndDate, (r) => r.title);
  const xc = useExtraColumns(events, ['date_from','kind','run_no','event_mode','title','reached_estimate','signature_list_url','created_by_initials']);
  return (
    <>
      <PageHeader title="Workshops & Veranstaltungen" subtitle="Erfasst wird nach der Aktivität. Es werden keine Personen erfasst, nur Zahlen je Unternehmen." actions={<div className="flex gap-2"><Button variant="outline" onClick={() => exportExcel({ section: "Workshops & Veranstaltungen", description: "Liste", filters: [{ label: "Titel", value: titleQuery }] }, [{ name: "Veranstaltungen", rows: events.map((e: any) => ({ Datum: fmtDate(e.date_from), Art: e.kind === "workshop" ? `Workshop${e.run_no ? ` · DL ${e.run_no}` : ""}` : `Veranstaltung · ${e.event_mode}`, Titel: e.title, Partner: partnersOf(e).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", "), Teilnehmende: e.event_mode === "passiv" ? (e.reached_estimate ?? 0) : (e.attendance ?? []).reduce((s: number, a: any) => s + a.attended, 0), Kürzel: e.created_by_initials ?? "", "Letzte Änderung": lastChange(e), ...xc.exportRow(e) })) }])}><Download className="mr-2 h-4 w-4" />Excel</Button><Button onClick={() => setEdit({ partner_org_ids: initialActivityPartners(me?.profile?.org_id) })}><Plus className="mr-2 h-4 w-4" />Neuer Eintrag</Button></div>} />
      <div className="no-print mb-4 flex flex-wrap items-end justify-between gap-3"><TitleSearch value={titleQuery} onChange={setTitleQuery} titles={allRows.map((r) => r.title)} />{xc.controls}</div>
      {events.length === 0 ? <Empty>Keine Workshops oder Veranstaltungen für die gewählte Suche.</Empty> : (
        <Table><TableHeader><TableRow><TableHead>Datum</TableHead><TableHead>Art</TableHead><TableHead>Titel</TableHead><TableHead>Partner</TableHead><TableHead className="text-right">Teilnehmende</TableHead><TableHead>Kürzel</TableHead><TableHead>Letzte Änderung</TableHead><TableHead />{xc.heads}</TableRow></TableHeader>
          <TableBody>{events.map((e: any) => {
            const att = (e.attendance ?? []).reduce((s: number, a: any) => s + a.attended, 0);
            return <TableRow key={e.id}><TableCell>{fmtDate(e.date_from)}</TableCell>
              <TableCell><Badge variant="outline">{e.kind === "workshop" ? `Workshop${e.run_no ? ` · DL ${e.run_no}` : ""}` : `Veranstaltung · ${e.event_mode}`}</Badge></TableCell>
              <TableCell><button className="text-left font-medium text-primary hover:underline" onClick={() => setView(e)}>{e.title}</button><CoopWarning companies={missingWorkshopAgreements(e, companies)} /></TableCell><TableCell>{partnersOf(e).map((id) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", ")}</TableCell>
              <TableCell className="text-right">{e.event_mode === "passiv" ? `~${e.reached_estimate ?? 0}` : <div className="flex flex-col items-end"><button className="font-medium text-primary hover:underline" onClick={() => setTn(e)}>{att}</button>{e.signature_list_url && <a href={e.signature_list_url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">{e.kind === "workshop" ? "Unterschriftenliste" : "Teilnehmerliste (abgehakt)"} ↗</a>}</div>}</TableCell><TableCell>{e.created_by_initials}</TableCell><TableCell className="whitespace-nowrap text-xs">{lastChange(e)}</TableCell>
              <TableCell className="whitespace-nowrap text-right">{canEdit(me, e) && <Button size="sm" variant="ghost" onClick={() => setEdit(e)}>Bearbeiten</Button>}{isAdmin(me?.role) && canEdit(me, e) && <Button size="sm" variant="ghost" onClick={() => archive(e.id)}>Archivieren</Button>}</TableCell>{xc.cells(e)}</TableRow>;
          })}</TableBody></Table>)}
      <ActivityDetail title={view?.title} raw={view} onClose={() => setView(null)} />
      <AttendancePopup ev={tn} onClose={() => setTn(null)} />
      <EventDialog ev={edit} onClose={() => setEdit(null)} />
    </>
  );
}

export function EventDialog({ ev, onClose }: { ev: any | null; onClose: () => void }) {
  const qc = useQueryClient(); const orgs = useOrgs(); const { data: companies = [] } = useCompanies();
  const workPackages = useWorkPackages(), subItems = useSubItems(); const formats = useOptions("format"), topics = useOptions("topic"), noTypes = useOptions("no_company_type");
  const [f, setF] = useState<any>({}); const [rows, setRows] = useState<Att[]>([]); const [up, setUp] = useState(false);
  const applyUpload = (list: UploadedAttendance[]) => setRows((prev) => { const out = [...prev.filter((r) => r.company_id || r.no_company_type !== null)]; for (const u of list) { const i = out.findIndex((r) => r.company_id === u.company_id); const row = { company_id: u.company_id, no_company_type: null, registered: u.registered, attended: u.registered }; if (i >= 0) out[i] = row; else out.push(row); } return out; });
  useEffect(() => { if (ev) { setF({ districts: [], cooperation_company_ids: [], ...ev, partner_org_ids: partnersOf(ev), organizer_company_ids: ev.organizer_company_ids?.length ? ev.organizer_company_ids : ev.organizer_company_id ? [ev.organizer_company_id] : [] }); setRows((ev.attendance ?? []).map((a: any) => ({ company_id: a.company_id, no_company_type: a.no_company_type, registered: a.registered, attended: a.attended }))); } }, [ev]);
  const set = (k: string) => (v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const ws = f.kind === "workshop", passive = f.kind === "veranstaltung" && f.event_mode === "passiv";
  const needsTable = ws || (f.kind === "veranstaltung" && f.event_mode === "aktiv");
  const sum = rows.reduce((s, r) => ({ reg: s.reg + (+r.registered || 0), att: s.att + (+r.attended || 0) }), { reg: 0, att: 0 });
  const withCo = rows.filter((r) => r.company_id);
  const kmu = withCo.filter((r) => companies.find((c) => c.id === r.company_id)?.size === "KMU").length;

  async function save() {
    const miss = (c: boolean) => c;
    if (!f.responsible_initials?.length) return void toast.error("Bitte mindestens ein Kürzel unter Zuständigkeit wählen.");
    if (!f.work_package || !f.sub_item || !f.kind || !f.title || !f.date_from || !f.partner_org_ids?.length || !f.format || !f.topic) return void toast.error("Bitte alle Pflichtfelder ausfüllen.");
    if (f.date_to && f.date_to < f.date_from) return void toast.error("Das Enddatum darf nicht vor dem Startdatum liegen.");
    if (!passive && f.feedback_link?.trim() && !isUrl(f.feedback_link.trim())) return void toast.error("Bitte einen gültigen Link zur Forms-Umfrage angeben (beginnend mit https://).");
    if (ws && (!f.run_no || !f.feedback_link || f.satisfaction == null || f.satisfaction === "")) return void toast.error("Workshop: Durchlauf, Link zur Bewertung und Zufriedenheit sind Pflicht.");
    if (!passive && f.satisfaction != null && f.satisfaction !== "" && (Number(f.satisfaction) < 1 || Number(f.satisfaction) > 5)) return void toast.error("Die Zufriedenheit muss zwischen 1 und 5 Sternen liegen.");
    if (f.location?.trim() && !/^\d{5}$/.test(f.location.trim())) return void toast.error("Bitte eine gültige fünfstellige Postleitzahl angeben.");
    if (f.kind === "veranstaltung" && !f.event_mode) return void toast.error("Bitte aktiv oder passiv wählen.");
    if (passive && (!f.organizer_company_ids?.length || f.reached_estimate == null || f.reached_estimate === "")) return void toast.error("Passiv: Veranstalter und erreichte Personen sind Pflicht.");
    if (ws && !isUrl(f.signature_list_url?.trim() ?? "")) return void toast.error("Bitte einen gültigen Link zur unterschriebenen Teilnehmerliste angeben (beginnend mit https://).");
    if (!ws && !passive && f.signature_list_url?.trim() && !isUrl(f.signature_list_url.trim())) return void toast.error("Der Link zur Teilnehmerliste ist ungültig (beginnend mit https://).");
    if (needsTable && rows.length === 0) return void toast.error("Bitte die Teilnahme-Tabelle ausfüllen.");
    if (rows.some((r) => !r.company_id && !r.no_company_type)) return void toast.error("Jede Zeile braucht ein Unternehmen oder einen Organisationstyp.");
    const seen = new Set<string>(); const dup = withCo.find((r) => seen.has(r.company_id!) || !seen.add(r.company_id!));
    if (dup) return void toast.error(`Das Unternehmen „${companies.find((c) => c.id === dup.company_id)?.name ?? ""}" ist in der Teilnahme-Tabelle bereits erfasst.`);
    void miss;
    const p = { responsible_initials: f.responsible_initials, work_package: f.work_package, sub_item: f.sub_item, kind: f.kind, title: f.title, date_from: f.date_from, date_to: f.date_to || null, partner_org_ids: f.partner_org_ids, partner_org_id: f.partner_org_ids[0], format: f.format, topic: f.topic,
      location: f.location || null, run_no: ws ? Number(f.run_no) : null, feedback_link: passive ? null : f.feedback_link?.trim() || null, satisfaction: passive || f.satisfaction === "" || f.satisfaction == null ? null : Number(f.satisfaction),
      event_mode: ws ? null : f.event_mode, organizer_company_ids: ws ? [] : f.organizer_company_ids ?? [], organizer_company_id: ws ? null : f.organizer_company_ids?.[0] ?? null, cooperation_company_ids: ws ? f.cooperation_company_ids ?? [] : [], districts: f.districts ?? [], reached_estimate: passive ? Number(f.reached_estimate) : null, signature_list_url: passive ? null : f.signature_list_url?.trim() || null, notes: f.notes?.trim() || null };
    const r = f.id ? await supabase.from("events").update(p).eq("id", f.id).select().single() : await supabase.from("events").insert(p).select().single();
    if (r.error) return void toast.error(r.error.message);
    const id = r.data.id;
    if (f.id) { const d = await supabase.from("attendance").delete().eq("event_id", id); if (d.error) return void toast.error(d.error.message); }
    if (rows.length && !passive) {
      const ins = await supabase.from("attendance").insert(rows.map((x) => ({ event_id: id, company_id: x.company_id, no_company_type: x.company_id ? null : x.no_company_type, registered: +x.registered || 0, attended: +x.attended || 0 })));
      if (ins.error) return void toast.error(ins.error.message);
    }
    toast.success("Gespeichert."); qc.invalidateQueries({ queryKey: ["events"] }); qc.invalidateQueries({ queryKey: ["workshops"] }); onClose();
  }

  const upd = (i: number, k: keyof Att, v: any) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  return (
    <Dialog open={!!ev} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
        <DialogHeader><DialogTitle>{f.id ? "Eintrag bearbeiten" : "Neuer Workshop / neue Veranstaltung"}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Art des Eintrags" required><OptionSelect value={f.kind} onChange={set("kind")} options={[{ value: "workshop", label: "Workshop" }, { value: "veranstaltung", label: "Veranstaltung" }]} /></Field>
          {f.kind === "veranstaltung" && <Field label="Art der Veranstaltung" required hint="Aktiv = wir veranstalten. Passiv = wir sind mit Stand o. Ä. dabei."><OptionSelect value={f.event_mode} onChange={set("event_mode")} options={["aktiv", "passiv"]} /></Field>}
          {f.kind && <>
            <div className="col-span-2"><Field label="Titel" required hint="Optional mit Zusatz wie Auftakt oder Abschluss."><Input value={f.title ?? ""} onChange={(e) => set("title")(e.target.value)} /></Field></div>
            <Field label="Datum von" required><Input type="date" value={f.date_from ?? ""} max={f.date_to || undefined} onChange={(e) => { const v = e.target.value; setF((p: any) => ({ ...p, date_from: v, date_to: p.date_to && v && p.date_to < v ? "" : p.date_to })); }} /></Field>
            <Field label="Datum bis"><Input type="date" value={f.date_to ?? ""} min={f.date_from || undefined} onChange={(e) => set("date_to")(e.target.value)} /></Field>
            <Field label="Verantwortliche Partner" required><OrgMultiSelect abbreviations value={f.partner_org_ids ?? []} onChange={set("partner_org_ids")} /></Field>
            <Field label="Zuständigkeit" required><InitialsMultiSelect value={f.responsible_initials ?? []} onChange={set("responsible_initials")} /></Field>
            <Field label="Arbeitspaket" required><OptionSelect value={f.work_package} onChange={set("work_package")} options={workPackages} /></Field>
            <Field label="Unterpunkt" required><OptionSelect value={f.sub_item} onChange={set("sub_item")} options={subItems} /></Field>
            <Field label="Durchführungsform" required><OptionSelect value={f.format} onChange={set("format")} options={formats} /></Field>
            <Field label="Thema" required><OptionSelect value={f.topic} onChange={set("topic")} options={topics} /></Field>
            <Field label="Postleitzahl"><Input inputMode="numeric" maxLength={5} placeholder="z. B. 86150" value={f.location ?? ""} onChange={(e) => set("location")(e.target.value)} /></Field>
            {!passive ? <Field label="Kooperationspartner" hint="Optional – Unternehmen aus der Datenbank."><CompanyMultiSearch value={(ws ? f.cooperation_company_ids : f.organizer_company_ids) ?? []} onChange={set(ws ? "cooperation_company_ids" : "organizer_company_ids")} /></Field> : <div aria-hidden="true" />}
            {passive && <>
              <Field label="Veranstalter" required><CompanyMultiSearch value={f.organizer_company_ids ?? []} onChange={set("organizer_company_ids")} /></Field>
              <Field label="Erreichte Personen (Schätzung)" required><Input type="number" min={0} value={f.reached_estimate ?? ""} onChange={(e) => set("reached_estimate")(e.target.value)} /></Field>
            </>}
            {ws && <div className="col-span-2"><Field label="Durchlauf" required><Input type="number" min={1} value={f.run_no ?? ""} onChange={(e) => set("run_no")(e.target.value)} /></Field></div>}
            {!passive && <>
              <Field label="Bewertung: Link zur Forms-Umfrage" required={ws}><Input type="url" placeholder="https://forms.office.com/…" value={f.feedback_link ?? ""} onChange={(e) => set("feedback_link")(e.target.value)} /></Field>
              <Field label="Zufriedenheit in Sternen (1-5)" required={ws}><Input type="number" min={1} max={5} step="0.1" value={f.satisfaction ?? ""} onChange={(e) => set("satisfaction")(e.target.value)} /></Field>
            </>}
            <div className="col-span-2"><Field label="Bemerkungen"><Textarea value={f.notes ?? ""} onChange={(e) => set("notes")(e.target.value)} /></Field></div>
          </>}
        </div>
        {f.kind && !passive && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between"><h3 className="text-lg">Teilnahme-Tabelle{needsTable && <span className="text-primary"> *</span>}</h3>
              <div className="flex items-center gap-2"><div className="flex items-center gap-1"><Button size="sm" variant="outline" onClick={() => setUp(true)}><Upload className="mr-1 h-4 w-4" />Teilnehmerliste hochladen</Button><ImportHelp mode="attendance" /></div><Button size="sm" variant="outline" onClick={() => setRows([...rows, { company_id: null, no_company_type: null, registered: 0, attended: 0 }])}><Plus className="mr-1 h-4 w-4" />Zeile</Button></div></div>
            <p className="rounded-sm border-l-4 border-primary bg-muted px-3 py-2 text-xs text-muted-foreground">{ws ? "Hinweis: Die unterschriebene Teilnehmerliste ist die offizielle Quelle. Bitte im SharePoint ablegen und hier verlinken." : "Hinweis: „Erschienen“ ist mit „Angemeldet“ vorausgefüllt. Bitte nur bei Abweichungen laut Notiz ändern."}</p>
            <Field label={ws ? "Link zur unterschriebenen Teilnehmerliste (SharePoint)" : "Link zur Teilnehmerliste (abgehakt)"} required={ws}><Input type="url" placeholder="https://…sharepoint.com/…" value={f.signature_list_url ?? ""} onChange={(e) => set("signature_list_url")(e.target.value)} /></Field>
            <Table><TableHeader><TableRow><TableHead className="w-1/2">Unternehmen</TableHead><TableHead>Angemeldet</TableHead><TableHead>Erschienen</TableHead><TableHead>No-Shows</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>{rows.map((r, i) => (
                <TableRow key={i}><TableCell className="space-y-1">
                  {r.no_company_type !== null && !r.company_id ? (
                    <div className="flex items-center gap-2"><span className="text-sm">Ohne Unternehmen:</span><OptionSelect value={r.no_company_type || undefined} onChange={(v) => upd(i, "no_company_type", v)} options={noTypes} /></div>
                  ) : <CompanySearch value={r.company_id} exclude={rows.filter((_, j) => j !== i).map((x) => x.company_id)} onChange={(v) => upd(i, "company_id", v)} />}
                  {!r.company_id && <button className="text-xs text-muted-foreground underline" onClick={() => upd(i, "no_company_type", r.no_company_type === null ? "" : null)}>{r.no_company_type === null ? "Ohne Unternehmen" : "Unternehmen wählen"}</button>}
                </TableCell>
                  <TableCell><Input type="number" min={0} value={r.registered} onChange={(e) => upd(i, "registered", e.target.value)} /></TableCell>
                  <TableCell><Input type="number" min={0} value={r.attended} onChange={(e) => upd(i, "attended", e.target.value)} /></TableCell>
                  <TableCell className="text-muted-foreground">{noShows(+r.registered, +r.attended)}</TableCell>
                  <TableCell><Button size="icon" variant="ghost" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>))}
              </TableBody></Table>
            <div className="grid grid-cols-5 gap-2 rounded-sm bg-muted p-3 text-sm">
              <div>Angemeldet: <strong>{sum.reg}</strong></div><div>Erschienen: <strong>{sum.att}</strong></div><div>No-Shows: <strong>{noShows(sum.reg, sum.att)}</strong></div>
              <div>Unternehmen: <strong>{withCo.length}</strong></div><div>davon KMU: <strong>{kmu}</strong></div></div>
          </div>)}
        <DialogFooter><Button variant="outline" onClick={onClose}>Abbrechen</Button><Button onClick={save}>Speichern</Button></DialogFooter>
        <ParticipantListUpload open={up} onOpenChange={setUp} mode="attendance" onDone={applyUpload} />
      </DialogContent>
    </Dialog>
  );
}

export function isUrl(v: string) {
  try { const u = new URL(v); return (u.protocol === "https:" || u.protocol === "http:") && /\.[a-z]{2,}$/i.test(u.hostname); } catch { return false; }
}

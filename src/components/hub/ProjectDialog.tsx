import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { projectUpdateFields } from "@/lib/projectUpdate";
import { fmtDate, useCompanies, useOptions, useOrgs } from "@/lib/hub";
import { useWorkPackages, useSubItems } from "@/lib/workPackages";
import { ActivitySuggest } from "@/components/hub/ActivitySuggest";
import { Field, OrgMultiSelect, OptionSelect, InitialsMultiSelect, CompanyMultiSearch } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const actCompanies = (a: any): string[] => { if (!a) return []; if (a.type === "visit") return a.raw.company_id ? [a.raw.company_id] : []; const ids = [...(a.raw.attendance ?? []).map((t: any) => t.company_id), ...(a.raw.cooperation_company_ids ?? []), ...(a.raw.organizer_company_ids ?? [])].filter(Boolean); return [...new Set(ids)] as string[]; };

export function ProjectDialog({ project, onClose }: { project: any | null; onClose: () => void }) {
  const workPackages = useWorkPackages(), subItems = useSubItems(); const kinds = useOptions("project_kind"); const qc = useQueryClient();
  const { data: companies = [] } = useCompanies();
  const { data: acts = [] } = useQuery({ queryKey: ["trigger-acts"], queryFn: async () => {
    const [v, e, a] = await Promise.all([supabase.from("visits").select("*").is("archived_at", null), supabase.from("events").select("*").is("archived_at", null), supabase.from("attendance").select("*").is("archived_at", null)]);
    return [...(v.data ?? []).map((x: any) => ({ type: "visit", id: x.id, date: x.visit_date, raw: x })), ...(e.data ?? []).map((x: any) => ({ type: "event", id: x.id, date: x.date_from, raw: { ...x, attendance: (a.data ?? []).filter((t: any) => t.event_id === x.id) } }))].sort((p, q) => q.date.localeCompare(p.date));
  } });
  const actLabel = (a: any) => a.type === "visit" ? `Besuch: ${companies.find((c) => c.id === a.raw.company_id)?.name ?? "Unternehmen"}` : `${a.raw.kind === "workshop" ? "Workshop" : "Veranstaltung"}: ${a.raw.title}`;
  const [f, setF] = useState<any | null>(null);
  useEffect(() => { setF(project); }, [project]);
  const set = (k: string) => (v: any) => setF((p: any) => ({ ...p, [k]: v }));
  async function save() {
    if (f.funding !== "" && f.funding != null && !(Number(String(f.funding).replace(",", ".")) >= 0)) return void toast.error("Fördermittel bitte als Betrag angeben, z. B. 1234,56.");
    if (!f.responsible_initials?.length) return void toast.error("Bitte mindestens ein Kürzel unter Zuständigkeit wählen.");
    if (!f.title || !f.kind || !f.report_date || !f.partner_org_ids?.length || !f.work_package || !f.sub_item) return void toast.error("Bitte Titel, Art, Datum, Partner, Arbeitspaket und Unterpunkt angeben.");
    const p = { responsible_initials: f.responsible_initials, work_package: f.work_package, sub_item: f.sub_item, title: f.title, kind: f.kind, funding: Math.round(Number(String(f.funding ?? "").replace(",", ".") || 0) * 100) / 100, description: f.description || null, company_ids: f.company_ids ?? [], company_text: (f.company_ids ?? []).map((id: string) => companies.find((c) => c.id === id)?.name).filter(Boolean).join(", ") || null, report_date: f.report_date, partner_org_ids: f.partner_org_ids, partner_org_id: f.partner_org_ids[0], trigger_activity_type: f.trigger_activity_id ? f.trigger_activity_type : null, trigger_activity_id: f.trigger_activity_id || null, trigger_activity_text: f.trigger_activity_id ? null : (f.trigger_activity_text?.trim() || null) };
    const r = f.id ? await supabase.from("projects").update({ ...p, ...projectUpdateFields(f.id, f.update_note) }).eq("id", f.id) : await supabase.from("projects").insert(p);
    if (r.error) return void toast.error(r.error.message);
    if (!p.trigger_activity_id && p.trigger_activity_text) toast.warning("Auslösende Aktivität ist nicht verknüpft – bitte die Aktivität im Hub nachtragen und anschließend verknüpfen."); else toast.success("Gespeichert."); qc.invalidateQueries({ queryKey: ["projects"] }); onClose();
  }
  return (
      <Dialog open={!!f} onOpenChange={(o) => !o && onClose()}>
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
          <DialogFooter><Button variant="outline" onClick={onClose}>Abbrechen</Button><Button onClick={save}>Speichern</Button></DialogFooter></DialogContent>
      </Dialog>
  );
}

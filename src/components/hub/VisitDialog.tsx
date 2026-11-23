import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { partnersOf } from "@/lib/kpi";
import { fmtDate, useOptions, useOrgs } from "@/lib/hub";
import { useWorkPackages, useSubItems } from "@/lib/workPackages";
import { CompanySearch, Field, OrgMultiSelect, MultiSelect, OptionSelect, InitialsMultiSelect } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function VisitDialog({ visit, onClose }: { visit: any | null; onClose: () => void }) {
  const workPackages = useWorkPackages(), subItems = useSubItems(); const qc = useQueryClient(); const orgs = useOrgs(); const intents = useOptions("intent"); const needs = useOptions("need");
  const { data: workshops = [] } = useQuery({ queryKey: ["workshops"], queryFn: async () => (await supabase.from("events").select("id,title,run_no,date_from").eq("kind", "workshop").is("archived_at", null).order("date_from", { ascending: false })).data ?? [] });
  const [f, setF] = useState<any>({});
  useEffect(() => { if (visit) setF({ topics: [], partner_org_ids: partnersOf(visit), in_workshop: false, ...visit, in_workshop_s: visit.in_workshop ? "ja" : visit.id ? "nein" : "", follow_up_none: !!visit.id && !visit.follow_up_date }); }, [visit]);
  const set = (k: string) => (v: any) => setF((p: any) => ({ ...p, [k]: v }));
  async function save() {
    if (!f.responsible_initials?.length || !f.work_package || !f.sub_item || !f.company_id || !f.visit_date || !f.partner_org_ids?.length || !f.intent || !f.topics?.length || !f.in_workshop_s || (f.in_workshop_s === "ja" && !f.workshop_id)) return void toast.error("Bitte alle Pflichtfelder ausfüllen.");
    const p = { company_id: f.company_id, visit_date: f.visit_date, partner_org_ids: f.partner_org_ids, partner_org_id: f.partner_org_ids[0], intent: f.intent, topics: f.topics,
      in_workshop: f.in_workshop_s === "ja", workshop_id: f.in_workshop_s === "ja" ? f.workshop_id : null, responsible_initials: f.responsible_initials, work_package: f.work_package, sub_item: f.sub_item, feedback: f.feedback || null, notes: f.notes || null, contact_role: f.contact_role || null, follow_up_date: f.follow_up_none ? null : (f.follow_up_date || null), offer_interest: f.offer_interest || null };
    const r = f.id ? await supabase.from("visits").update(p).eq("id", f.id) : await supabase.from("visits").insert(p);
    if (r.error) return void toast.error(r.error.message);
    toast.success("Besuch gespeichert."); qc.invalidateQueries({ queryKey: ["visits"] }); onClose();
  }
  return (
    <Dialog open={!!visit} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>{f.id ? "Besuch bearbeiten" : "Neuer Unternehmensbesuch"}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><Field label="Unternehmen" required><CompanySearch value={f.company_id} onChange={set("company_id")} /></Field></div>
          <div className="col-span-2"><Field label="Datum" required><Input type="date" value={f.visit_date ?? ""} onChange={(e) => set("visit_date")(e.target.value)} /></Field></div>
          <Field label="Verantwortliche Partner" required><OrgMultiSelect abbreviations value={f.partner_org_ids ?? []} onChange={set("partner_org_ids")} /></Field>
          <Field label="Zuständigkeit" required><InitialsMultiSelect value={f.responsible_initials ?? []} onChange={set("responsible_initials")} /></Field>
            <Field label="Arbeitspaket" required><OptionSelect value={f.work_package} onChange={set("work_package")} options={workPackages} /></Field>
            <Field label="Unterpunkt" required><OptionSelect value={f.sub_item} onChange={set("sub_item")} options={subItems} /></Field>
            <Field label="Besuchsabsicht" required><OptionSelect value={f.intent} onChange={set("intent")} options={intents} /></Field>
          <Field label="Im Rahmen eines Workshops" required><OptionSelect value={f.in_workshop_s} onChange={set("in_workshop_s")} options={["ja", "nein"]} /></Field>
          {f.in_workshop_s === "ja" && <div className="col-span-2"><Field label="Workshop" required><OptionSelect value={f.workshop_id} onChange={set("workshop_id")} options={workshops.map((w) => ({ value: w.id, label: `${w.title}${w.run_no ? ` · Durchlauf ${w.run_no}` : ""} (${fmtDate(w.date_from)})` }))} /></Field></div>}
          <div className="col-span-2"><Field label="Themen und Bedarfe" required><MultiSelect value={f.topics ?? []} onChange={set("topics")} options={needs} /></Field></div>
          <Field label="Funktion des Gesprächspartners"><Input value={f.contact_role ?? ""} onChange={(e) => set("contact_role")(e.target.value)} /></Field>
          <Field label="Folgetermin"><div className="flex items-center gap-3"><Input type="date" disabled={!!f.follow_up_none} value={f.follow_up_none ? "" : (f.follow_up_date ?? "")} onChange={(e) => set("follow_up_date")(e.target.value)} /><label className="flex shrink-0 items-center gap-1 text-sm"><input type="checkbox" checked={!!f.follow_up_none} onChange={(e) => set("follow_up_none")(e.target.checked)} />keine Angabe</label></div></Field>
          <div className="col-span-2"><Field label="Interesse an Angeboten"><Textarea value={f.offer_interest ?? ""} onChange={(e) => set("offer_interest")(e.target.value)} /></Field></div>
          <Field label="Feedback zu Formaten"><OptionSelect value={f.feedback} onChange={set("feedback")} options={["positiv", "neutral", "negativ"]} /></Field>
          <div className="col-span-2"><Field label="Bemerkungen" hint="Wichtige Aussagen und nächste Schritte; ohne Personennamen, Kürzel möglich."><Textarea value={f.notes ?? ""} onChange={(e) => set("notes")(e.target.value)} /></Field></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Abbrechen</Button><Button onClick={save}>Speichern</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

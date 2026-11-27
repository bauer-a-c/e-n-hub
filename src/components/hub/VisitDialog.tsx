import { useEffect, useState } from "react";
import { ChevronsUpDown, Plus } from "lucide-react";
import { mergeInitials } from "@/lib/activityInitials";
import { EventDialog } from "@/components/hub/EventDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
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

const WORKSHOP = "Workshop";

export function VisitDialog({ visit, onClose }: { visit: any | null; onClose: () => void }) {
  const workPackages = useWorkPackages(), subItems = useSubItems(); const qc = useQueryClient(); const orgs = useOrgs(); const intentList = useOptions("intent"); const intents = intentList.includes(WORKSHOP) ? intentList : [...intentList, WORKSHOP]; const needs = useOptions("need");
  const { data: workshops = [] } = useQuery({ queryKey: ["workshops"], queryFn: async () => (await supabase.from("events").select("id,title,run_no,date_from,responsible_initials").eq("kind", "workshop").is("archived_at", null).order("date_from", { ascending: false })).data ?? [] });
  const [f, setF] = useState<any>({});
  useEffect(() => { if (visit) setF({ topics: [], partner_org_ids: partnersOf(visit), in_workshop: false, ...visit, follow_up_none: !!visit.id && !visit.follow_up_date }); }, [visit]);
  const set = (k: string) => (v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const pickWorkshop = (w: { id: string; responsible_initials?: string[] | null }) => setF((p: any) => ({ ...p, workshop_id: w.id, responsible_initials: mergeInitials(p.responsible_initials ?? [], w.responsible_initials) }));
  async function save() {
    if (!f.responsible_initials?.length || !f.work_package || !f.sub_item || !f.company_id || !f.visit_date || !f.partner_org_ids?.length || !f.intent || !f.topics?.length || (f.in_workshop && !f.workshop_id)) return void toast.error("Bitte alle Pflichtfelder ausfüllen.");
    const p = { company_id: f.company_id, visit_date: f.visit_date, partner_org_ids: f.partner_org_ids, partner_org_id: f.partner_org_ids[0], intent: f.intent, topics: f.topics,
      in_workshop: !!f.in_workshop, workshop_id: f.in_workshop ? f.workshop_id : null, responsible_initials: f.responsible_initials, work_package: f.work_package, sub_item: f.sub_item, feedback: f.feedback || null, notes: f.notes || null, contact_role: f.contact_role || null, follow_up_date: f.follow_up_none ? null : (f.follow_up_date || null), offer_interest: f.offer_interest || null };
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
          <div className="col-span-2"><Field label="Verantwortliche Partner" required><OrgMultiSelect abbreviations value={f.partner_org_ids ?? []} onChange={set("partner_org_ids")} /></Field></div>
            <Field label="Arbeitspaket" required><OptionSelect value={f.work_package} onChange={set("work_package")} options={workPackages} /></Field>
            <Field label="Unterpunkt" required><OptionSelect value={f.sub_item} onChange={set("sub_item")} options={subItems} /></Field>
            <Field label="Besuchsabsicht" required><OptionSelect value={f.intent} onChange={(v) => setF((p: any) => ({ ...p, intent: v, in_workshop: v === WORKSHOP, workshop_id: v === WORKSHOP ? p.workshop_id : null }))} options={intents} /></Field>
          {f.in_workshop && <div className="col-span-2"><Field label="Workshop" required><WorkshopSearch workshops={workshops} value={f.workshop_id} onChange={pickWorkshop} draft={{ kind: "workshop", partner_org_ids: f.partner_org_ids ?? [], responsible_initials: f.responsible_initials ?? [] }} /></Field></div>}
          <div className="col-span-2"><Field label="Zuständigkeit" required><InitialsMultiSelect value={f.responsible_initials ?? []} onChange={set("responsible_initials")} /></Field></div>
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

type WorkshopRow = { id: string; title: string; run_no: number | null; date_from: string; responsible_initials?: string[] | null };
function WorkshopSearch({ workshops, value, onChange, draft }: { workshops: WorkshopRow[]; value?: string | null; onChange: (w: { id: string; responsible_initials?: string[] | null }) => void; draft: Record<string, unknown> }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const [create, setCreate] = useState<Record<string, unknown> | null>(null);
  const label = (w: WorkshopRow) => `${w.title}${w.run_no ? ` · Durchlauf ${w.run_no}` : ""} (${fmtDate(w.date_from)})`;
  const sel = workshops.find((w) => w.id === value);
  const list = workshops.filter((w) => label(w).toLocaleLowerCase("de").includes(q.trim().toLocaleLowerCase("de")));
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className="w-full justify-between font-normal">{sel ? label(sel) : "Workshop suchen …"}<ChevronsUpDown className="h-4 w-4 opacity-50" /></Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder="Titel eintippen …" value={q} onValueChange={setQ} />
            <CommandList onWheel={(e) => e.stopPropagation()}>
              <CommandEmpty>Kein Workshop gefunden.</CommandEmpty>
              <CommandGroup>{list.map((w) => <CommandItem key={w.id} value={w.id} onSelect={() => { onChange(w); setOpen(false); }}>{label(w)}</CommandItem>)}</CommandGroup>
            </CommandList>
            <button type="button" className="flex w-full items-center gap-2 border-t px-3 py-2 text-sm text-primary" onClick={() => { setOpen(false); setCreate({ ...draft, title: q.trim() }); }}>
              <Plus className="h-4 w-4" />Neuen Workshop anlegen{q ? `: „${q}"` : ""}
            </button>
          </Command>
        </PopoverContent>
      </Popover>
      {create && <EventDialog ev={create} onClose={() => setCreate(null)} onSaved={onChange} />}
    </>
  );
}

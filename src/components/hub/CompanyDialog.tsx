import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Field, OptionSelect } from "@/components/hub/Fields";
import { wzSection } from "@/lib/wz";
import { useWz } from "@/lib/useWz";
import { useCompanies, useOptions } from "@/lib/hub";
import { isUrl } from "@/lib/urls";
import { looksLikeInstitution } from "@/lib/institutionHint";
import { AlertTriangle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export const norm = (s?: string | null) => (s ?? "").toLowerCase().replace(/https?:\/\/|www\.|gmbh|ag|kg|&|co\.?|[^a-z0-9äöüß]/g, "");

export function findDupes(all: any[], c: { id?: string; name?: string | null; website?: string | null }) {
  const n = norm(c.name);
  return all.filter((o) => o.id !== c.id && (
    (n.length > 2 && (norm(o.name).includes(n) || n.includes(norm(o.name)))) ||
    (!!c.website && !!o.website && norm(o.website) === norm(c.website))));
}

export function CompanyDialog({ open, onOpenChange, company, initialName, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; company?: any; initialName?: string; onSaved?: (id: string) => void }) {
  const qc = useQueryClient();
  const { data: all = [] } = useCompanies();
  const { options: industries } = useWz();
  const types = useOptions("org_type"), sizes = useOptions("size");
  const empty = { name: "", city: "", place: "", website: "", industry: "", org_type: "", size: "", coop_agreement: false, coop_date: "", coop_link: "" };
  const [f, setF] = useState<any>(empty);
  useEffect(() => { if (open) setF(company ? { ...empty, ...company } : { ...empty, name: initialName ?? "" }); }, [open]);
  const set = (k: string) => (v: any) => setF((p: any) => ({ ...p, [k]: v }));

  const dupes = useMemo(() => {
    if (!f.name && !f.website) return [];
    return all.filter((c) => c.id !== company?.id && (
      (f.name.length > 2 && (norm(c.name).includes(norm(f.name)) || norm(f.name).includes(norm(c.name))) && (!f.city || norm(c.city) === norm(f.city) || true)) ||
      (f.website && c.website && norm(c.website) === norm(f.website)))).slice(0, 5);
  }, [f.name, f.website, f.city, all]);

  async function save() {
    for (const k of ["name", "city", "place", "industry", "org_type", "size"]) if (!f[k]) return void toast.error("Bitte alle Pflichtfelder ausfüllen.");
    if (!/^\d{5}$/.test(String(f.city).trim())) return void toast.error("Bitte eine gültige fünfstellige Postleitzahl angeben.");
    if (f.coop_agreement && !f.coop_link?.trim()) return void toast.error("Bitte den SharePoint-Link zur Kooperationsvereinbarung angeben.");
    if (f.coop_agreement && !isUrl(f.coop_link.trim())) return void toast.error("Bitte einen gültigen SharePoint-Link zur Kooperationsvereinbarung angeben (beginnend mit https://).");
    const payload = { name: f.name, city: String(f.city).trim(), place: String(f.place).trim(), website: f.website || null, industry: f.industry, org_type: f.org_type, size: f.size,
      coop_agreement: !!f.coop_agreement, coop_date: f.coop_date || null, coop_link: f.coop_link?.trim() || null };
    const res = company ? await supabase.from("companies").update(payload).eq("id", company.id).select().single()
                        : await supabase.from("companies").insert(payload).select().single();
    if (res.error) return void toast.error(res.error.message);
    toast.success("Unternehmen gespeichert."); qc.invalidateQueries({ queryKey: ["companies"] }); qc.invalidateQueries({ queryKey: ["company"] });
    onSaved?.(res.data.id); onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>{company ? `Unternehmen bearbeiten (${company.company_no})` : "Neues Unternehmen"}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><Field label="Name" required><div className="flex items-center gap-2"><Input value={f.name} onChange={(e) => set("name")(e.target.value)} />{looksLikeInstitution(f.name) && f.org_type !== "Institution" && (
            <TooltipProvider delayDuration={100}><Tooltip><TooltipTrigger asChild><button type="button" aria-label="Hinweis: Bitte als Institution erfassen" className="shrink-0 text-amber-600"><AlertTriangle className="h-5 w-5" /></button></TooltipTrigger>
              <TooltipContent className="max-w-xs"><p className="font-semibold">Bitte als „Institution“ erfassen!</p><p>Öffentliche Verwaltungen, Kommunen und Behörden gehören nicht zu den gewerblichen Unternehmen. Wählen Sie beim Organisationstyp bitte <strong>„Institution“</strong> aus.</p></TooltipContent></Tooltip></TooltipProvider>)}</div></Field></div>
          <Field label="Postleitzahl" required><Input inputMode="numeric" maxLength={5} placeholder="z. B. 86150" value={f.city} onChange={(e) => set("city")(e.target.value)} /></Field>
          <Field label="Ort" required><Input value={f.place ?? ""} onChange={(e) => set("place")(e.target.value)} /></Field>
          <div className="col-span-2"><Field label="Wirtschaftszweig (WZ 2025)" required><OptionSelect value={f.industry} onChange={set("industry")} options={company && f.industry && !industries.includes(f.industry) ? [{ value: f.industry, label: `${f.industry} (ausgeblendet)`, disabled: true }, ...industries.map((value) => ({ value, label: value }))] : industries} />{f.industry && <p className="mt-1 text-xs text-muted-foreground">Abschnitt: {wzSection(f.industry)}</p>}</Field></div>
          <Field label="Website"><Input value={f.website ?? ""} onChange={(e) => set("website")(e.target.value)} /></Field>
          <Field label="Organisationstyp" required><OptionSelect value={f.org_type} onChange={set("org_type")} options={types} /></Field>
          <Field label="Größe" required><OptionSelect value={f.size} onChange={set("size")} options={sizes} /></Field>
          <Field label="Kooperationsvereinbarung"><div className="flex h-9 items-center"><Switch checked={!!f.coop_agreement} onCheckedChange={set("coop_agreement")} /></div></Field>
          {f.coop_agreement && <>
            <Field label="Datum der Vereinbarung"><Input type="date" value={f.coop_date ?? ""} onChange={(e) => set("coop_date")(e.target.value)} /></Field>
            <Field label="Link (SharePoint)" required><Input type="url" required aria-label="Link (SharePoint)" value={f.coop_link ?? ""} onChange={(e) => set("coop_link")(e.target.value)} /></Field>
          </>}
        </div>
        {dupes.length > 0 && (
          <div className="rounded-sm border border-primary/40 bg-accent p-3 text-sm text-accent-foreground">
            <strong>Mögliche Dublette:</strong> {dupes.map((d) => `${d.name} (${d.city}, ${d.company_no})`).join("; ")}
          </div>
        )}
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Abbrechen</Button><Button onClick={save}>Speichern</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

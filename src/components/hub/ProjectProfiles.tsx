import { Fragment, useState } from "react";
import { alphabetical } from "@/lib/sorting";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useOrgs, useSetting } from "@/lib/hub";
import { PROFILE_CATEGORIES, PROFILE_DESC_MAX, PROFILE_FORMATS, validateProfile, type Profile } from "@/lib/profiles";
import { OrgMultiSelect } from "@/components/hub/Fields";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const CAT_CLASS: Record<string, string> = {
  Wissensaufbau: "bg-primary text-primary-foreground",
  Information: "bg-secondary text-secondary-foreground",
  Netzwerk: "bg-foreground text-background",
};
const Tag = ({ children }: { children: React.ReactNode }) => <span className="rounded-sm border bg-muted px-2 py-0.5 text-xs text-muted-foreground">{children}</span>;

function useProfiles() { return useSetting<{ items?: Profile[]; text?: string }>("project_overview"); }
function usePartnerNames() {
  const orgs = useOrgs();
  return (ids: string[], full = false) => alphabetical(ids.map((id) => { const o = orgs.find((x) => x.id === id); return o ? (full ? o.name : o.code) : "?"; }), (name) => name).join(", ");
}

export function ProfilesBlock() {
  const { data } = useProfiles(); const names = usePartnerNames();
  const items = alphabetical(data?.items ?? [], (p) => p.name); const [open, setOpen] = useState<Profile | null>(null);
  if (!items.length) return <Card><CardContent className="pt-6 text-sm text-muted-foreground">Noch keine Steckbriefe. Werden in der Administration gepflegt.</CardContent></Card>;
  return (
    <div className="space-y-6">
      {alphabetical(PROFILE_CATEGORIES, (cat) => cat).map((cat) => {
        const list = items.filter((p) => p.category === cat); if (!list.length) return null;
        return (
          <div key={cat} className="space-y-3">
            <span className={`inline-block rounded-sm px-3 py-1 text-sm font-medium ${CAT_CLASS[cat]}`}>{cat}</span>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((p) => (
                <button key={p.id} onClick={() => setOpen(p)} className="flex flex-col rounded-sm border bg-card p-4 text-left transition-shadow hover:shadow-md">
                  <h3 className="font-semibold text-primary">{p.name}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted-foreground">{p.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5"><Tag>{names(p.partner_ids)}</Tag><Tag>{p.rhythm}</Tag><Tag>{p.format}</Tag></div>
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          {open && <>
            <DialogHeader><DialogTitle className="text-primary">{open.name}</DialogTitle></DialogHeader>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {[["Kategorie", open.category], ["Kurzbeschreibung", open.description], ["Zielgruppe", open.target_group || "–"], ["Verantwortlicher Partner", names(open.partner_ids, true)], ["Rhythmus", open.rhythm], ["Durchführungsform", open.format]].map(([k, v]) =>
                <Fragment key={k}><dt className="font-medium">{k}</dt><dd className="text-muted-foreground">{v}</dd></Fragment>)}
              <dt className="font-medium">Mehr Infos</dt>
              <dd>{open.link ? <a href={open.link} target="_blank" rel="noreferrer" className="text-primary hover:underline break-all">{open.link}</a> : "–"}</dd>
            </dl>
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

const EMPTY: Partial<Profile> = { category: "", name: "", description: "", partner_ids: [], rhythm: "", format: "", target_group: "", link: "" };

export function ProfilesAdmin() {
  const { data } = useProfiles(); const qc = useQueryClient(); const names = usePartnerNames();
  const items = alphabetical(data?.items ?? [], (p) => p.name); const [f, setF] = useState<Partial<Profile> | null>(null);
  async function persist(next: Profile[]) {
    const { error } = await supabase.from("app_settings").upsert({ key: "project_overview", value: { items: next } as any, updated_at: new Date().toISOString() });
    if (error) { toast.error(error.message); return false; }
    qc.invalidateQueries({ queryKey: ["setting", "project_overview"] }); return true;
  }
  async function save() {
    if (!f) return; const errs = validateProfile(f); if (errs.length) return void toast.error(errs.join(" "));
    const p = { ...f, name: f.name!.trim(), link: f.link?.trim() } as Profile;
    const next = p.id ? items.map((x) => (x.id === p.id ? p : x)) : [...items, { ...p, id: crypto.randomUUID() }];
    if (await persist(next)) { toast.success("Gespeichert."); setF(null); }
  }
  async function remove(id: string) { if (confirm("Steckbrief entfernen?")) await persist(items.filter((x) => x.id !== id)); }
  const set = (k: keyof Profile, v: any) => setF((o) => ({ ...o, [k]: v }));
  return (
    <Card className="lg:col-span-2"><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Projektübersicht: Steckbriefe (Dashboard)</CardTitle>
      <Button size="sm" onClick={() => setF({ ...EMPTY })}><Plus className="mr-1 h-4 w-4" />Neuer Steckbrief</Button></CardHeader>
      <CardContent>
        {data?.text && !items.length && <p className="mb-2 text-xs text-muted-foreground">Bisheriger Freitext wird durch Steckbriefe ersetzt, sobald der erste gespeichert ist.</p>}
        {items.length === 0 ? <p className="text-sm text-muted-foreground">Noch keine Steckbriefe.</p> :
          <ul className="divide-y">{items.map((p) => <li key={p.id} className="flex items-center gap-3 py-2 text-sm">
            <span className="w-28 text-muted-foreground">{p.category}</span><span className="flex-1 font-medium">{p.name}</span><span className="text-muted-foreground">{names(p.partner_ids)}</span>
            <Button size="icon" variant="ghost" onClick={() => setF(p)}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => remove(p.id)}><Trash2 className="h-4 w-4" /></Button></li>)}</ul>}
      </CardContent>
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle>{f?.id ? "Steckbrief bearbeiten" : "Neuer Steckbrief"}</DialogTitle></DialogHeader>
          {f && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><Label>Kategorie *</Label><Select value={f.category ?? ""} onValueChange={(v) => set("category", v)}><SelectTrigger><SelectValue placeholder="Bitte wählen" /></SelectTrigger>
              <SelectContent>{alphabetical(PROFILE_CATEGORIES, (c) => c).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Durchführungsform *</Label><Select value={f.format ?? ""} onValueChange={(v) => set("format", v)}><SelectTrigger><SelectValue placeholder="Bitte wählen" /></SelectTrigger>
              <SelectContent>{alphabetical(PROFILE_FORMATS, (c) => c).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Name des Projektes *</Label><Input value={f.name ?? ""} onChange={(e) => set("name", e.target.value)} /></div>
            <div><Label>Rhythmus / Anzahl der Durchläufe *</Label><Input placeholder="z. B. mehrmals jährlich" value={f.rhythm ?? ""} onChange={(e) => set("rhythm", e.target.value)} /></div>
            <div className="sm:col-span-2"><Label>Kurzbeschreibung * ({f.description?.length ?? 0}/{PROFILE_DESC_MAX})</Label><Textarea maxLength={PROFILE_DESC_MAX} value={f.description ?? ""} onChange={(e) => set("description", e.target.value)} /></div>
            <div className="sm:col-span-2"><Label>Partner *</Label><OrgMultiSelect abbreviations value={f.partner_ids ?? []} onChange={(v) => set("partner_ids", v)} /></div>
            <div><Label>Zielgruppe</Label><Input value={f.target_group ?? ""} onChange={(e) => set("target_group", e.target.value)} /></div>
            <div><Label>Link für mehr Infos</Label><Input placeholder="https://…" value={f.link ?? ""} onChange={(e) => set("link", e.target.value)} /></div>
            <div className="flex justify-end gap-2 sm:col-span-2"><Button variant="outline" onClick={() => setF(null)}>Abbrechen</Button><Button onClick={save}>Speichern</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSetting } from "@/lib/hub";
import { PARTNER_DESC_MAX, validatePartner, type Partner } from "@/lib/partners";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const KEY = "partner_profiles";
const usePartners = () => useSetting<{ items?: Partner[]; text?: string }>(KEY);

export function PartnersBlock() {
  const items = usePartners().data?.items ?? [];
  if (!items.length) return <Card><CardContent className="pt-6 text-sm text-muted-foreground">Noch keine Projektpartner. Werden in der Administration gepflegt.</CardContent></Card>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((p) => (
        <div key={p.id} className="flex flex-col rounded-sm border bg-card p-4">
          <img src={p.logo} alt={`Logo ${p.name}`} className="h-12 w-auto self-start object-contain" />
          <h3 className="mt-3 font-semibold text-primary">{p.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
          <p className="mt-2 whitespace-pre-line text-sm"><span className="font-medium">Rolle im Projekt: </span>{p.role}</p>
          {!!p.links?.length && <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">{p.links.map((l, i) => <a key={i} href={l.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">{l.label}</a>)}</div>}
        </div>
      ))}
    </div>
  );
}

const EMPTY: Partial<Partner> = { name: "", logo: "", description: "", role: "", links: [] };

export function PartnersAdmin() {
  const items = usePartners().data?.items ?? []; const qc = useQueryClient();
  const [f, setF] = useState<Partial<Partner> | null>(null);
  async function persist(next: Partner[]) {
    const { error } = await supabase.from("app_settings").upsert({ key: KEY, value: { items: next } as any, updated_at: new Date().toISOString() });
    if (error) { toast.error(error.message); return false; }
    qc.invalidateQueries({ queryKey: ["setting", KEY] }); return true;
  }
  async function save() {
    if (!f) return; const errs = validatePartner(f); if (errs.length) return void toast.error(errs.join(" "));
    const links = (f.links ?? []).filter((l) => l.label.trim() || l.url.trim()).map((l) => ({ label: l.label.trim(), url: l.url.trim() }));
    const p = { ...f, name: f.name!.trim(), links } as Partner;
    const next = p.id ? items.map((x) => (x.id === p.id ? p : x)) : [...items, { ...p, id: crypto.randomUUID() }];
    if (await persist(next)) { toast.success("Gespeichert."); setF(null); }
  }
  async function upload(file: File) {
    if (file.size > 300_000) return void toast.error("Bitte ein Logo unter 300 KB verwenden.");
    const url = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(file); });
    setF((o) => ({ ...o, logo: url }));
  }
  const set = (k: keyof Partner, v: any) => setF((o) => ({ ...o, [k]: v }));
  const setLink = (i: number, k: "label" | "url", v: string) => setF((o) => ({ ...o, links: (o?.links ?? []).map((l, j) => (j === i ? { ...l, [k]: v } : l)) }));
  return (
    <Card className="lg:col-span-2"><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Projektpartner (Dashboard)</CardTitle>
      <Button size="sm" onClick={() => setF({ ...EMPTY, links: [] })}><Plus className="mr-1 h-4 w-4" />Neuer Partner</Button></CardHeader>
      <CardContent>
        {items.length === 0 ? <p className="text-sm text-muted-foreground">Noch keine Projektpartner.</p> :
          <ul className="divide-y">{items.map((p) => <li key={p.id} className="flex items-center gap-3 py-2 text-sm">
            <img src={p.logo} alt="" className="h-8 w-12 object-contain" /><span className="flex-1 font-medium">{p.name}</span>
            <Button size="icon" variant="ghost" onClick={() => setF({ ...p, links: [...(p.links ?? [])] })}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={async () => { if (confirm("Partner entfernen?")) await persist(items.filter((x) => x.id !== p.id)); }}><Trash2 className="h-4 w-4" /></Button></li>)}</ul>}
      </CardContent>
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader><DialogTitle>{f?.id ? "Partner bearbeiten" : "Neuer Projektpartner"}</DialogTitle></DialogHeader>
          {f && <div className="space-y-3">
            <div><Label>Name *</Label><Input value={f.name ?? ""} onChange={(e) => set("name", e.target.value)} /></div>
            <div><Label>Logo *</Label>
              <div className="flex items-center gap-3">{f.logo && <img src={f.logo} alt="" className="h-12 w-auto object-contain" />}
                <Input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></div></div>
            <div><Label>Kurzbeschreibung * ({f.description?.length ?? 0}/{PARTNER_DESC_MAX})</Label><Textarea maxLength={PARTNER_DESC_MAX} value={f.description ?? ""} onChange={(e) => set("description", e.target.value)} /></div>
            <div><Label>Rolle im Projekt *</Label><Textarea className="min-h-24" value={f.role ?? ""} onChange={(e) => set("role", e.target.value)} /></div>
            <div className="space-y-2"><Label>Links</Label>
              {(f.links ?? []).map((l, i) => <div key={i} className="flex gap-2">
                <Input placeholder="Name des Links" value={l.label} onChange={(e) => setLink(i, "label", e.target.value)} />
                <Input placeholder="https://…" value={l.url} onChange={(e) => setLink(i, "url", e.target.value)} />
                <Button size="icon" variant="ghost" onClick={() => set("links", (f.links ?? []).filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button></div>)}
              <Button size="sm" variant="outline" onClick={() => set("links", [...(f.links ?? []), { label: "", url: "" }])}><Plus className="mr-1 h-4 w-4" />Link hinzufügen</Button></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setF(null)}>Abbrechen</Button><Button onClick={save}>Speichern</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

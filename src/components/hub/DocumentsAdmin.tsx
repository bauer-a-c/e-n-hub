import { useState } from "react";
import { alphabetical } from "@/lib/sorting";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSetting } from "@/lib/hub";
import { isUrl } from "@/lib/urls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Doc = { title: string; url: string };

export function DocumentsAdmin() {
  const items = useSetting<{ items?: Doc[] }>("documents").data?.items ?? [];
  const qc = useQueryClient();
  const [f, setF] = useState<(Doc & { i?: number }) | null>(null);
  async function persist(next: Doc[]) {
    const { error } = await supabase.from("app_settings").upsert({ key: "documents", value: { items: next } as any, updated_at: new Date().toISOString() });
    if (error) { toast.error(error.message); return false; }
    qc.invalidateQueries({ queryKey: ["setting", "documents"] }); return true;
  }
  async function save() {
    if (!f) return;
    const title = f.title.trim(), url = f.url.trim();
    if (!title) return void toast.error("Bitte den Namen des Dokuments angeben.");
    if (!isUrl(url)) return void toast.error("Bitte eine gültige URL angeben (beginnend mit https://).");
    const next = f.i === undefined ? [...items, { title, url }] : items.map((x, j) => (j === f.i ? { title, url } : x));
    if (await persist(next)) { toast.success("Gespeichert."); setF(null); }
  }
  return (
    <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Wichtigste Dokumente</CardTitle>
      <Button size="sm" onClick={() => setF({ title: "", url: "" })}><Plus className="mr-1 h-4 w-4" />Neues Dokument</Button></CardHeader>
      <CardContent>
        {items.length === 0 ? <p className="text-sm text-muted-foreground">Noch keine Dokumente.</p> :
          <ul className="divide-y">{alphabetical(items.map((d, i) => ({ d, i })), ({ d }) => d.title).map(({ d, i }) => <li key={i} className="flex items-center gap-2 py-2 text-sm">
            <a href={d.url} target="_blank" rel="noreferrer" className="flex-1 text-primary hover:underline">{d.title}</a>
            <Button size="icon" variant="ghost" onClick={() => setF({ ...d, i })}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={async () => { if (confirm("Dokument entfernen?")) await persist(items.filter((_, j) => j !== i)); }}><Trash2 className="h-4 w-4" /></Button></li>)}</ul>}
      </CardContent>
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent><DialogHeader><DialogTitle>{f?.i === undefined ? "Neues Dokument" : "Dokument bearbeiten"}</DialogTitle></DialogHeader>
          {f && <div className="space-y-3">
            <div><Label>Name des Dokuments *</Label><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
            <div><Label>Verlinkung (URL) *</Label><Input value={f.url} placeholder="https://…" onChange={(e) => setF({ ...f, url: e.target.value })} /></div>
            <Button onClick={save}>Speichern</Button></div>}
        </DialogContent></Dialog>
    </Card>
  );
}

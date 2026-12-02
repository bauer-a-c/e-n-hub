import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { TriangleAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { newsletterIncomplete, newsletterStatusSelectOptions, newsletterStatuses, orderedNewsletterIssues, type NewsletterIssue, type NewsletterItem } from "@/lib/newsletter";
import { OptionSelect } from "@/components/hub/Fields";
import { NewsletterDeadlinePicker } from "@/components/hub/NewsletterDeadlinePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export function NewsletterCloseDialog({ issue, items, issues, onClose }: { issue: NewsletterIssue; items: NewsletterItem[]; issues: NewsletterIssue[]; onClose: () => void }) {
  const qc = useQueryClient();
  const incomplete = items.filter(newsletterIncomplete);
  const open = orderedNewsletterIssues(issues.filter((i) => !i.closed_at && !i.archived_at));
  const others = open.filter((i) => i.id !== issue.id);
  const next = others.find((i) => i.sort_order > issue.sort_order) ?? others[0];
  const [target, setTarget] = useState(next?.id ?? "");
  const [name, setName] = useState(""); const [deadline, setDeadline] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(task: () => Promise<void>) {
    setBusy(true);
    try { await task(); } catch (error) { toast.error(error instanceof Error ? error.message : "Die Aktion ist fehlgeschlagen."); }
    finally { setBusy(false); }
  }
  const close = (moveIds: string[], targetId: string | null) => run(async () => {
    const result = await supabase.rpc("close_newsletter_issue_moving", { _issue_id: issue.id, _move_item_ids: moveIds, _target_issue_id: targetId as string });
    if (result.error) throw new Error(result.error.message);
    await qc.invalidateQueries({ queryKey: ["newsletter"] });
    toast.success(moveIds.length ? `Newsletter abgeschlossen, ${moveIds.length} Beitrag/Beiträge verschoben.` : "Newsletter abgeschlossen.");
    onClose();
  });
  const moveAndClose = () => {
    const ids = incomplete.map((i) => i.id);
    if (others.length) return void (target ? close(ids, target) : toast.error("Bitte eine Zielausgabe wählen."));
    if (!name.trim() || !deadline) return void toast.error("Bitte Name und Frist für die neue Ausgabe angeben.");
    void run(async () => {
      const created = await supabase.rpc("create_deadlined_newsletter_issue", { _name: name.trim(), _deadline: deadline });
      if (created.error) throw new Error(created.error.message);
      setBusy(false); await close(ids, created.data);
    });
  };
  const setStatus = (item: NewsletterItem, status: string) => run(async () => {
    const result = await supabase.from("newsletter_items").update({ status }).eq("id", item.id);
    if (result.error) throw new Error(result.error.message);
    await qc.invalidateQueries({ queryKey: ["newsletter"] });
  });
  return <Dialog open onOpenChange={(o) => !o && !busy && onClose()}><DialogContent className="max-w-2xl"><DialogHeader><DialogTitle>Newsletter abschließen</DialogTitle>
    <DialogDescription>„{issue.name}“ in „Veröffentlichte Newsletter“ verschieben? Alle Beiträge werden dabei auf „In Newsletter eingetragen“ gestellt; reguläre Nutzer können sie anschließend nicht mehr ändern.</DialogDescription></DialogHeader>
    {incomplete.length > 0 && <div className="space-y-4">
      <div className="flex gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"><TriangleAlert className="h-4 w-4 shrink-0 text-destructive" /><span>{incomplete.length === 1 ? "1 Beitrag steht" : `${incomplete.length} Beiträge stehen`} noch nicht auf „Daten vollständig“. Wie möchten Sie fortfahren?</span></div>
      <div className="space-y-2"><p className="text-sm font-medium">Status umstellen</p>{incomplete.map((item) => <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_12rem] items-center gap-3"><span className="min-w-0 truncate text-sm" title={item.title}>{item.title}</span><OptionSelect value={item.status} options={newsletterStatusSelectOptions(newsletterStatuses, true)} onChange={(v) => setStatus(item, v)} /></div>)}</div>
      <div className="space-y-2 rounded-md border p-3"><p className="text-sm font-medium">In die nächste Ausgabe verschieben</p>
        {others.length ? <OptionSelect value={target} options={others.map((i) => ({ value: i.id, label: i.name }))} onChange={setTarget} /> : <><p className="text-xs text-muted-foreground">Es gibt keine weitere offene Ausgabe. Legen Sie eine neue an:</p><Input aria-label="Name der neuen Ausgabe" placeholder="Name der neuen Ausgabe" value={name} onChange={(e) => setName(e.target.value)} /><NewsletterDeadlinePicker value={deadline} onChange={setDeadline} /></>}
        <Button variant="outline" disabled={busy} onClick={moveAndClose}>{others.length ? "Verschieben und abschließen" : "Neue Ausgabe anlegen, verschieben und abschließen"}</Button></div>
    </div>}
    <DialogFooter><Button variant="outline" disabled={busy} onClick={onClose}>Abbrechen</Button><Button disabled={busy} onClick={() => close([], null)}>{incomplete.length ? "Trotzdem abschließen" : "Abschließen"}</Button></DialogFooter>
  </DialogContent></Dialog>;
}

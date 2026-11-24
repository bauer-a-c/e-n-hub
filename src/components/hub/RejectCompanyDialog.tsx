import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Merge, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useCompanies } from "@/lib/hub";
import { Field, OptionSelect } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type Company = { id: string; name: string; company_no: string };

export function RejectCompanyDialog({ company, onClose }: { company: Company; onClose: () => void }) {
  const { data: companies = [] } = useCompanies();
  const qc = useQueryClient();
  const [action, setAction] = useState("");
  const [target, setTarget] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const targetCompany = companies.find((entry) => entry.id === target && entry.id !== company.id);

  async function submit() {
    if (!confirming || (action !== "delete" && action !== "merge") || (action === "merge" && !targetCompany)) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("reject_pending_company", { _source: company.id, ...(action === "merge" ? { _target: target } : {}) });
      if (error) { toast.error(error.message); return; }
      await qc.invalidateQueries();
      toast.success(action === "merge" ? "Unternehmen zusammengeführt. Der ursprüngliche Eintrag wurde archiviert." : "Unternehmen samt Besuchen und Teilnahmen gelöscht.");
      onClose();
    } catch {
      toast.error("Die Aktion konnte nicht abgeschlossen werden. Bitte erneut versuchen.");
    } finally {
      setBusy(false);
    }
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent className="max-w-xl">
      <DialogHeader>
        <DialogTitle>{confirming ? (action === "delete" ? "Unternehmen endgültig löschen?" : "Unternehmen zusammenführen?") : "Unternehmen nicht freigeben"}</DialogTitle>
        <DialogDescription>{company.name} ({company.company_no})</DialogDescription>
      </DialogHeader>
      {confirming ? <div className="space-y-3 text-sm">
        {action === "delete" ? <>
          <p className="font-semibold text-destructive">Das Unternehmen, seine Besuche und seine Teilnahmen werden endgültig gelöscht. Dies kann hier nicht rückgängig gemacht werden.</p>
          <p>Gemeinsame Workshops, Veranstaltungen und Projekte bleiben bestehen. Nur die Verknüpfungen zu diesem Unternehmen werden entfernt.</p>
          <p className="text-muted-foreground">Die gelöschten Besuche und Teilnahmen zählen danach nicht mehr in den KPIs. Das Änderungsprotokoll bleibt erhalten.</p>
        </> : <>
          <p>Alle Besuche, Teilnahmen und Verknüpfungen werden auf <strong>{targetCompany?.name} ({targetCompany?.company_no})</strong> übertragen.</p>
          <p>Das Zielunternehmen bleibt unverändert bestehen. „{company.name}“ wird archiviert und nicht separat gezählt.</p>
        </>}
      </div> : <div className="space-y-4">
        <RadioGroup value={action} onValueChange={setAction} aria-label="Vorgehen bei Nichtfreigabe">
          <label className="flex cursor-pointer items-center gap-3 py-2"><RadioGroupItem value="delete" /><Trash2 className="h-4 w-4 text-destructive" />Unternehmen und zugehörige Einträge löschen</label>
          <label className="flex cursor-pointer items-center gap-3 py-2"><RadioGroupItem value="merge" /><Merge className="h-4 w-4 text-primary" />Mit anderem Unternehmen zusammenführen</label>
        </RadioGroup>
        {action === "merge" && <Field label="Zielunternehmen (bleibt bestehen)" required><OptionSelect value={target} onChange={setTarget} options={companies.filter((entry) => entry.id !== company.id).map((entry) => ({ value: entry.id, label: `${entry.name} (${entry.city}, ${entry.company_no})` }))} /></Field>}
      </div>}
      <DialogFooter>
        <Button variant="outline" disabled={busy} onClick={onClose}>Abbrechen</Button>
        {confirming ? <>
          <Button variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Zurück</Button>
          <Button variant={action === "delete" ? "destructive" : "default"} disabled={busy || (action === "merge" && !targetCompany)} onClick={submit}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : action === "delete" ? <Trash2 className="mr-2 h-4 w-4" /> : <Merge className="mr-2 h-4 w-4" />}
            {action === "delete" ? "Endgültig löschen" : "Zusammenführen"}
          </Button>
        </> : <Button disabled={!action || (action === "merge" && !targetCompany)} onClick={() => setConfirming(true)}>Weiter</Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
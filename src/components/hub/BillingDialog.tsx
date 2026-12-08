import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { initialBilling, type Billing } from "@/lib/billing";
import { downloadBillingPdf } from "@/lib/billingPdf";
import { canEdit, useCompanies, useMe, useOrgs } from "@/lib/hub";
import { BillingForm } from "@/components/hub/BillingForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function useBillingDefaults(ev: any | null) {
  const { data: me } = useMe(); const orgs = useOrgs(); const { data: companies = [] } = useCompanies();
  const employer = orgs.find((o) => o.id === me?.profile?.org_id)?.name ?? "Wirtschaftsförderung Raum Heilbronn GmbH";
  const ids: string[] = [...(ev?.organizer_company_ids ?? []), ...(ev?.cooperation_company_ids ?? [])];
  const suppliers = ids.map((id) => companies.find((c) => c.id === id)?.name).filter((n): n is string => !!n);
  return { me, employer, suppliers };
}

export function BillingDialog({ ev, onClose }: { ev: any | null; onClose: () => void }) {
  const qc = useQueryClient(); const { me, employer, suppliers } = useBillingDefaults(ev);
  const [b, setB] = useState<Billing | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { setB(ev ? initialBilling(ev, employer) : null); }, [ev, employer]);
  const editable = !!ev && canEdit(me, ev);
  async function save() {
    if (!ev || !b) return; setBusy(true);
    const { error } = await supabase.from("events").update({ billing: b as any }).eq("id", ev.id); setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("Abrechnung gespeichert."); qc.invalidateQueries({ queryKey: ["events"] }); qc.invalidateQueries({ queryKey: ["alldata"] });
  }
  return (
    <Dialog open={!!ev} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
        <DialogHeader><DialogTitle>Abrechnung: {ev?.title}</DialogTitle><DialogDescription>Das PDF zusammen mit den Kassenbelegen per E-Mail an RM/AS senden.</DialogDescription></DialogHeader>
        {b && <BillingForm value={b} onChange={setB} suppliers={suppliers} />}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Schließen</Button>
          {editable && <Button variant="outline" disabled={busy} onClick={save}>{busy ? "Speichert …" : "Speichern"}</Button>}
          <Button disabled={!b} onClick={() => b && void downloadBillingPdf(b)}><FileDown className="mr-2 h-4 w-4" />PDF herunterladen</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

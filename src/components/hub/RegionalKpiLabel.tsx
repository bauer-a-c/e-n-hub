import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function RegionalKpiLabel({ code, label }: { code: string; label: string | null }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(label ?? "");
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      const { error } = await supabase.from("kpi_targets").update({ data_label: draft.trim() || null }).eq("code", code);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["alldata"] });
      setOpen(false);
    } catch {
      toast.error("Datenart konnte nicht gespeichert werden.");
    } finally { setBusy(false); }
  }
  return <Popover open={open} onOpenChange={(next) => { if (!busy) { setOpen(next); if (next) setDraft(label ?? ""); } }}>
    <PopoverTrigger asChild><Button size="icon" variant="ghost" className="h-8 w-8" title={`${code}: Datenart bearbeiten`} aria-label={`${code}: Datenart bearbeiten`}><Pencil className="h-4 w-4" /></Button></PopoverTrigger>
    <PopoverContent align="end">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!busy) void save(); }}>
        <label className="block space-y-2 text-sm" htmlFor={`data-label-${code}`}><span className="font-semibold">Daten · {code}</span><Input id={`data-label-${code}`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="z. B. Anteil an Beschäftigung" disabled={busy} /></label>
        <Button type="submit" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Speichern</Button>
      </form>
    </PopoverContent>
  </Popover>;
}
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DASHBOARD_BLOCKS } from "@/lib/dashboardBlocks";
import { DASHBOARD_BLOCKS_QUERY_KEY, useDashboardBlocks } from "@/lib/useDashboardBlocks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

export function DashboardBlocksAdmin() {
  const { data, isPending, isError } = useDashboardBlocks();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);

  async function change(key: string, available: boolean) {
    if (!data || saving) return;
    setSaving(true);
    const unavailable = new Set(data.unavailable ?? []);
    if (available) unavailable.delete(key); else unavailable.add(key);
    const value = { unavailable: [...unavailable] };
    try {
      const { error } = await supabase.from("app_settings").upsert({ key: "dashboard_blocks", value, updated_at: new Date().toISOString() });
      if (error) throw error;
      qc.setQueryData(DASHBOARD_BLOCKS_QUERY_KEY, value);
      await qc.invalidateQueries({ queryKey: DASHBOARD_BLOCKS_QUERY_KEY });
      toast.success("Gespeichert.");
    } catch {
      toast.error("Die Verfügbarkeit konnte nicht gespeichert werden.");
    } finally {
      setSaving(false);
    }
  }

  return <Card><CardHeader><CardTitle>Bausteine für Dashboard</CardTitle></CardHeader>
    <CardContent>
      {isError && <p className="mb-3 text-sm text-destructive">Die Einstellungen konnten nicht geladen werden.</p>}
      <div className="divide-y divide-border">{Object.entries(DASHBOARD_BLOCKS).map(([key, title]) => {
        const available = !data?.unavailable?.includes(key);
        return <label key={key} className="flex items-center justify-between gap-4 py-3">
          <span className="text-sm">{title}</span>
          <span className="flex shrink-0 items-center gap-3"><span className="w-24 text-right text-xs text-muted-foreground">{available ? "verfügbar" : "nicht verfügbar"}</span>
            <Switch aria-label={`${title} verfügbar`} checked={available} disabled={isPending || isError || saving} onCheckedChange={(checked) => change(key, checked)} />
          </span>
        </label>;
      })}</div>
    </CardContent>
  </Card>;
}
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { WZ_DIVISIONS, WZ_SECTIONS } from "@/lib/wz";
import { useWz } from "@/lib/useWz";
import { setWzVisibility } from "@/lib/wzVisibility";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export function WzAdmin() {
  const { data, isPending, isError } = useWz();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const hidden = new Set(data?.hidden_codes ?? []);
  const term = search.trim().toLocaleLowerCase("de-DE");

  async function change(codes: string[], visible: boolean) {
    setBusy(true);
    try {
      const value = setWzVisibility(data ?? {}, codes, visible);
      const { error } = await supabase.from("app_settings").upsert({ key: "wz_visibility", value });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["setting", "wz_visibility"] });
      toast.success("WZ-Auswahl gespeichert.");
    } catch {
      toast.error("WZ-Auswahl konnte nicht gespeichert werden.");
    } finally { setBusy(false); }
  }

  if (isPending) return <p className="text-sm text-muted-foreground">WZ-Auswahl wird geladen …</p>;
  if (isError) return <p className="text-sm text-destructive">WZ-Auswahl konnte nicht geladen werden.</p>;
  return (
    <div className="space-y-4" aria-busy={busy}>
      <div className="flex flex-wrap gap-2">
        <Input className="min-w-48 flex-1" aria-label="WZ-Code oder Bezeichnung suchen" placeholder="Code oder Bezeichnung suchen" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button variant="outline" disabled={busy} onClick={() => change(WZ_DIVISIONS.map((d) => d.code), true)}>Alle einblenden</Button>
        <Button variant="outline" disabled={busy} onClick={() => change(WZ_DIVISIONS.map((d) => d.code), false)}>Alle ausblenden</Button>
      </div>
      {Object.entries(WZ_SECTIONS).map(([section, title]) => {
        const divisions = WZ_DIVISIONS.filter((d) => d.section === section);
        const matchesSection = `${section} ${title}`.toLocaleLowerCase("de-DE").includes(term);
        const shown = divisions.filter((d) => matchesSection || `${d.code} ${d.title}`.toLocaleLowerCase("de-DE").includes(term));
        if (!shown.length) return null;
        const count = divisions.filter((d) => !hidden.has(d.code)).length;
        return (
          <section key={section} className="border-b pb-4">
            <div className="mb-2 flex items-start justify-between gap-4 bg-muted p-3">
              <div className="min-w-0"><h3 className="text-sm font-semibold">{section} – {title}</h3><p className="mt-1 text-xs text-muted-foreground">{count} von {divisions.length} sichtbar</p></div>
              <div className="flex shrink-0 items-center gap-2">
                <Switch aria-label={`Abschnitt ${section} einblenden`} disabled={busy} checked={count === divisions.length} onCheckedChange={(visible) => change(divisions.map((d) => d.code), visible)} />
                {count > 0 && count < divisions.length && <Button size="sm" variant="ghost" disabled={busy} onClick={() => change(divisions.map((d) => d.code), false)}>Ausblenden</Button>}
              </div>
            </div>
            {shown.map((d) => <label key={d.code} className="flex items-center justify-between gap-4 px-3 py-2 text-sm">
              <span className="min-w-0">{d.code} – {d.title}</span>
              <span className="flex shrink-0 items-center gap-2"><span className="w-24 text-right text-xs text-muted-foreground">{hidden.has(d.code) ? "ausgeblendet" : "sichtbar"}</span><Switch aria-label={`WZ ${d.code} einblenden`} disabled={busy} checked={!hidden.has(d.code)} onCheckedChange={(visible) => change([d.code], visible)} /></span>
            </label>)}
          </section>
        );
      })}
    </div>
  );
}
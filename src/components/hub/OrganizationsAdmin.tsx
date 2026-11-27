import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useOrgs } from "@/lib/hub";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export function OrganizationsAdmin() {
  const orgs = useOrgs(); const qc = useQueryClient();
  const [code, setCode] = useState(""); const [name, setName] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["orgs"] });
  async function toggle(id: string, active: boolean) {
    const { error } = await supabase.from("organizations").update({ active }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success(active ? "Partner aktiviert." : "Partner deaktiviert."); refresh(); }
  }
  async function add() {
    if (!code.trim() || !name.trim()) return void toast.error("Bitte Kürzel und Namen angeben.");
    const { error } = await supabase.from("organizations").insert({ code: code.trim().toUpperCase(), name: name.trim(), sort: orgs.length + 1 });
    if (error) toast.error(error.message.includes("unique") ? "Kürzel ist schon vergeben." : error.message); else { setCode(""); setName(""); toast.success("Partner angelegt."); refresh(); }
  }
  return (
    <Card className="lg:col-span-2"><CardHeader><CardTitle>Verantwortliche Partner</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <ul className="divide-y">{orgs.map((o) => <li key={o.id} className="flex items-center gap-3 py-2 text-sm">
          <span className="w-20 font-medium">{o.code}</span><span className="flex-1">{o.name}</span>
          <label className="flex items-center gap-2"><Switch checked={o.active !== false} onCheckedChange={(c) => toggle(o.id, c)} aria-label={`${o.code} aktiv`} />{o.active !== false ? "aktiv" : "deaktiviert"}</label>
        </li>)}</ul>
        <div className="flex gap-2"><Input className="w-32" placeholder="Kürzel" value={code} onChange={(e) => setCode(e.target.value)} /><Input placeholder="Name der Organisation" value={name} onChange={(e) => setName(e.target.value)} /><Button onClick={add}>Hinzufügen</Button></div>
        <p className="text-xs text-muted-foreground">Deaktivierte Partner bleiben in bestehenden Einträgen erhalten, erscheinen aber nicht mehr in Auswahlfeldern.</p>
      </CardContent></Card>
  );
}

import { useState } from "react";
import { alphabetical } from "@/lib/sorting";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useOrgs, useSetting } from "@/lib/hub";
import { filterPartnerGroups, groupPartnersByOrganization, validatePartner, type Partner, addNetwork, sortAdvisoryMembers, validateAdvisory, type AdvisoryMember } from "@/lib/partners";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OptionSelect } from "@/components/hub/Fields";
import { useWz } from "@/lib/useWz";
import { fmtDate } from "@/lib/hub";

const usePartners = (key = "partner_profiles") => useSetting<{ items?: Partner[] }>(key);
const valid = (p: any): p is Partner => !!p?.last_name;

/** Kontaktabgaben, nur wenn vorhanden – als anwählbare Links in den Profil-Kacheln. */
function ContactLines({ p }: { p: Partner }) {
  return <>
    {p.phone?.trim() && <p className="mt-1 text-sm break-words"><span className="font-medium">Telefonnummer: </span><a className="text-primary underline" href={`tel:${p.phone.replace(/[^+\d]/g, "")}`}>{p.phone}</a></p>}
    {p.email?.trim() && <p className="mt-1 text-sm break-words"><span className="font-medium">E-Mail: </span><a className="text-primary underline" href={`mailto:${p.email}`}>{p.email}</a></p>}
  </>;
}

export function PartnersBlock() {
  const items = (usePartners().data?.items ?? []).filter(valid); const orgs = useOrgs();
  const groups = groupPartnersByOrganization(items, orgs);
  const [orgFilter, setOrgFilter] = useState<string | null>(null);
  const active = groups.some((group) => group.id === orgFilter) ? orgFilter : null;
  const visible = filterPartnerGroups(groups, active);
  if (!items.length) return <Card><CardContent className="pt-6 text-sm text-muted-foreground">Noch keine Projektpartner. Werden in der Administration gepflegt.</CardContent></Card>;
  return (
    <div className="space-y-6">
      {groups.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label="Nach Organisation filtern">
        <Button size="sm" variant={active === null ? "default" : "outline"} aria-pressed={active === null} onClick={() => setOrgFilter(null)}>Alle Organisationen</Button>
        {groups.map((group) => <Button key={group.id} size="sm" variant={active === group.id ? "default" : "outline"} aria-pressed={active === group.id} onClick={() => setOrgFilter(group.id)}>{group.name}</Button>)}
      </div>}
      {visible.map((group) => <section key={group.id} aria-label={group.name}>
        <h3 className="mb-3 border-b pb-2 text-lg font-semibold break-words">{group.name}</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {group.partners.map((p) => (
        <div key={p.id} className="flex flex-col rounded-sm border bg-card p-4">
          {p.image_url && <img src={p.image_url} alt={`${p.first_name} ${p.last_name}`} className="mb-3 h-16 w-16 rounded-sm object-cover" />}
          <h4 className="font-semibold text-primary break-words">{p.first_name} {p.last_name} <span className="font-normal text-muted-foreground">({p.initials})</span></h4>
          <p className="mt-2 text-sm"><span className="font-medium">Zuständigkeit: </span>{p.responsibility}</p>
          <p className="mt-1 text-sm"><span className="font-medium">Rolle im Hub: </span>{p.hub_role}</p>
          <ContactLines p={p} />
        </div>
      ))}
        </div>
      </section>)}
    </div>
  );
}

const useAdvisory = () => useSetting<{ items?: AdvisoryMember[] }>("advisory_profiles");
const validAdvisory = (p: any): p is AdvisoryMember => !!p?.organization;

export function AdvisoryBlock() {
  const items = sortAdvisoryMembers((useAdvisory().data?.items ?? []).filter(validAdvisory));
  if (!items.length) return <p className="text-sm text-muted-foreground">Noch keine Mitglieder im Projektbeirat.</p>;
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {items.map((p) => <div key={p.id} className="flex min-w-0 flex-col rounded-sm border bg-card p-4">
      <h4 className="font-semibold text-primary break-words">{p.organization}</h4>
      <p className="mt-1 text-sm text-muted-foreground break-words">{p.function}</p>
      <p className="mt-2 text-sm break-words"><span className="font-medium">Branche: </span>{p.industry}</p>
      <p className="mt-1 text-sm"><span className="font-medium">Mitglied seit: </span>{fmtDate(p.member_since)}</p>
      <ContactLines p={p as any} />
      {p.networks?.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{p.networks.map((n) => <span key={n} className="rounded-sm border px-2 py-0.5 text-xs break-words">{n}</span>)}</div>}
      {p.remarks?.trim() && <p className="mt-2 whitespace-pre-line text-sm break-words"><span className="font-medium">Bemerkungen: </span>{p.remarks}</p>}
    </div>)}
  </div>;
}

const EMPTY_ADVISORY: Partial<AdvisoryMember> = { organization: "", function: "", email: "", phone: "", industry: "", member_since: "", networks: [], remarks: "" };

export function AdvisoryAdmin() {
  const KEY = "advisory_profiles";
  const items = sortAdvisoryMembers((useAdvisory().data?.items ?? []).filter(validAdvisory)); const qc = useQueryClient();
  const { options: industries } = useWz();
  const [f, setF] = useState<Partial<AdvisoryMember> | null>(null); const [net, setNet] = useState("");
  async function persist(next: AdvisoryMember[]) {
    const { error } = await supabase.from("app_settings").upsert({ key: KEY, value: { items: next } as any, updated_at: new Date().toISOString() });
    if (error) { toast.error(error.message); return false; }
    qc.invalidateQueries({ queryKey: ["setting", KEY] }); return true;
  }
  async function save() {
    if (!f) return; const nets = addNetwork(f.networks ?? [], net); const errs = validateAdvisory(f); if (errs.length) return void toast.error(errs.join(" "));
    const p = { id: f.id, organization: f.organization!.trim(), function: f.function!.trim(), industry: f.industry!, member_since: f.member_since!, networks: nets, phone: f.phone?.trim() || undefined, email: f.email?.trim().toLowerCase() || undefined, remarks: f.remarks?.trim() || undefined } as AdvisoryMember;
    const next = p.id ? items.map((x) => (x.id === p.id ? p : x)) : [...items, { ...p, id: crypto.randomUUID() }];
    if (await persist(next)) { toast.success("Gespeichert."); setF(null); setNet(""); }
  }
  const set = (k: keyof AdvisoryMember, v: any) => setF((o) => ({ ...o, [k]: v }));
  const addNet = () => { set("networks", addNetwork(f?.networks ?? [], net)); setNet(""); };
  const industryOptions = f?.industry && !industries.includes(f.industry) ? [{ value: f.industry, label: `${f.industry} (ausgeblendet)`, disabled: true }, ...industries.map((value) => ({ value, label: value }))] : industries;
  return (
    <Card className="lg:col-span-2"><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Projektbeirat (Dashboard)</CardTitle>
      <Button size="sm" onClick={() => { setF({ ...EMPTY_ADVISORY }); setNet(""); }}><Plus className="mr-1 h-4 w-4" />Neues Mitglied</Button></CardHeader>
      <CardContent>
        {items.length === 0 ? <p className="text-sm text-muted-foreground">Noch keine Mitglieder im Projektbeirat.</p> :
          <ul className="divide-y">{items.map((p) => <li key={p.id} className="flex items-center gap-3 py-2 text-sm">
            <span className="min-w-0 flex-1 font-medium break-words">{p.organization} – {p.function}</span>
            <Button size="icon" variant="ghost" aria-label={`${p.organization} bearbeiten`} title="Bearbeiten" onClick={() => { setF({ ...p }); setNet(""); }}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label={`${p.organization} entfernen`} title="Entfernen" onClick={async () => { if (confirm("Mitglied entfernen?")) await persist(items.filter((x) => x.id !== p.id)); }}><Trash2 className="h-4 w-4" /></Button></li>)}</ul>}
      </CardContent>
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader><DialogTitle>{f?.id ? "Beiratsmitglied bearbeiten" : "Neues Beiratsmitglied"}</DialogTitle></DialogHeader>
          {f && <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="adv-org">Organisation *</Label><Input id="adv-org" value={f.organization ?? ""} onChange={(e) => set("organization", e.target.value)} /></div>
              <div><Label htmlFor="adv-fn">Funktion *</Label><Input id="adv-fn" value={f.function ?? ""} onChange={(e) => set("function", e.target.value)} /></div>
              <div><Label htmlFor="adv-mail">E-Mail</Label><Input id="adv-mail" type="email" placeholder="z. B. name@organisation.de" value={f.email ?? ""} onChange={(e) => set("email", e.target.value)} /></div>
              <div><Label htmlFor="adv-tel">Telefon</Label><Input id="adv-tel" type="tel" placeholder="z. B. +49 7131 123456" value={f.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></div>
            </div>
            <div><Label>Branche (WZ 2025) *</Label><OptionSelect value={f.industry || undefined} onChange={(v) => set("industry", v)} options={industryOptions} /></div>
            <div><Label htmlFor="adv-since">Mitgliedschaft seit *</Label><Input id="adv-since" type="date" className="w-48" value={f.member_since ?? ""} onChange={(e) => set("member_since", e.target.value)} /></div>
            <div><Label htmlFor="adv-net">Netzwerk</Label>
              <div className="mt-1 flex gap-2"><Input id="adv-net" placeholder="Netzwerk eingeben" value={net} onChange={(e) => setNet(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addNet(); } }} /><Button type="button" variant="outline" onClick={addNet}>Hinzufügen</Button></div>
              {(f.networks?.length ?? 0) > 0 && <div className="mt-2 flex flex-wrap gap-2">{f.networks!.map((n) => <span key={n} className="inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-sm">{n}<button type="button" aria-label={`${n} entfernen`} onClick={() => set("networks", f.networks!.filter((x) => x !== n))}><X className="h-3 w-3" /></button></span>)}</div>}
            </div>
            <div><Label htmlFor="adv-rem">Bemerkungen</Label><Textarea id="adv-rem" className="min-h-32" value={f.remarks ?? ""} onChange={(e) => set("remarks", e.target.value)} /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setF(null)}>Abbrechen</Button><Button onClick={save}>Speichern</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

const EMPTY: Partial<Partner> = { first_name: "", last_name: "", initials: "", org_id: "", responsibility: "", hub_role: "", phone: "", email: "" };

export function PartnersAdmin({ advisory = false }: { advisory?: boolean }) {
  const KEY = advisory ? "advisory_profiles" : "partner_profiles";
  const items = alphabetical((usePartners(KEY).data?.items ?? []).filter(valid), (p) => `${p.first_name} ${p.last_name}`); const qc = useQueryClient(); const orgs = useOrgs();
  const { data: kz = [] } = useQuery({ queryKey: ["initials"], queryFn: async () => ((await supabase.from("profiles").select("initials")).data ?? []).map((x) => x.initials).filter(Boolean) as string[] });
  const [f, setF] = useState<Partial<Partner> | null>(null);
  async function persist(next: Partner[]) {
    const { error } = await supabase.from("app_settings").upsert({ key: KEY, value: { items: next } as any, updated_at: new Date().toISOString() });
    if (error) { toast.error(error.message); return false; }
    qc.invalidateQueries({ queryKey: ["setting", KEY] }); return true;
  }
  async function save() {
    if (!f) return; const errs = validatePartner(f); if (errs.length) return void toast.error(errs.join(" "));
    const p = { ...f, first_name: f.first_name?.trim() ?? "", last_name: f.last_name?.trim() ?? "", responsibility: f.responsibility?.trim() ?? "", hub_role: f.hub_role?.trim() ?? "", phone: f.phone?.trim() || undefined, email: f.email?.trim().toLowerCase() || undefined } as Partner;
    const next = p.id ? items.map((x) => (x.id === p.id ? p : x)) : [...items, { ...p, id: crypto.randomUUID() }];
    if (await persist(next)) { toast.success("Gespeichert."); setF(null); }
  }
  const set = (k: keyof Partner, v: any) => setF((o) => ({ ...o, [k]: v }));
  return (
    <Card className="lg:col-span-2"><CardHeader className="flex flex-row items-center justify-between"><CardTitle>{advisory ? "Projektbeirat" : "Projektpartner"} (Dashboard)</CardTitle>
      <Button size="sm" onClick={() => setF({ ...EMPTY })}><Plus className="mr-1 h-4 w-4" />{advisory ? "Neues Mitglied" : "Neuer Partner"}</Button></CardHeader>
      <CardContent>
        {items.length === 0 ? <p className="text-sm text-muted-foreground">{advisory ? "Noch keine Mitglieder im Projektbeirat." : "Noch keine Projektpartner."}</p> :
          <ul className="divide-y">{items.map((p) => <li key={p.id} className="flex items-center gap-3 py-2 text-sm">
            <span className="flex-1 font-medium">{p.first_name} {p.last_name} ({p.initials}) – {orgs.find((o) => o.id === p.org_id)?.code}</span>
            <Button size="icon" variant="ghost" aria-label={`${p.first_name} ${p.last_name} bearbeiten`} title="Bearbeiten" onClick={() => setF({ ...p })}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label={`${p.first_name} ${p.last_name} entfernen`} title="Entfernen" onClick={async () => { if (confirm(advisory ? "Mitglied entfernen?" : "Partner entfernen?")) await persist(items.filter((x) => x.id !== p.id)); }}><Trash2 className="h-4 w-4" /></Button></li>)}</ul>}
      </CardContent>
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader><DialogTitle>{advisory ? (f?.id ? "Beiratsmitglied bearbeiten" : "Neues Beiratsmitglied") : (f?.id ? "Partner bearbeiten" : "Neuer Projektpartner")}</DialogTitle></DialogHeader>
          {f && <div className="space-y-3">
            <div><Label>Bild (optional, max. 300 KB)</Label>
              <div className="mt-1 flex items-center gap-3">
                {f.image_url && <img src={f.image_url} alt="" className="h-16 w-16 rounded-sm border object-cover" />}
                <Input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; if (file.size > 300_000) return void toast.error("Bitte ein Bild unter 300 KB verwenden."); const url = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(file); }); set("image_url", url); }} />
                {f.image_url && <Button size="sm" variant="ghost" onClick={() => set("image_url", undefined)}>Entfernen</Button>}
              </div></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Vorname *</Label><Input value={f.first_name ?? ""} onChange={(e) => set("first_name", e.target.value)} /></div>
              <div><Label>Name *</Label><Input value={f.last_name ?? ""} onChange={(e) => set("last_name", e.target.value)} /></div>
              <div><Label>Kürzel *</Label><OptionSelect value={f.initials || undefined} onChange={(v) => set("initials", v)} options={[...new Set(kz)].sort().map((k) => ({ value: k, label: k }))} /></div>
              <div><Label>Organisation *</Label><OptionSelect value={f.org_id || undefined} onChange={(v) => set("org_id", v)} options={orgs.filter((o) => o.active !== false || o.id === f.org_id).map((o) => ({ value: o.id, label: o.name }))} /></div>
            </div>
            <div><Label>Zuständigkeit *</Label><Textarea value={f.responsibility ?? ""} onChange={(e) => set("responsibility", e.target.value)} /></div>
            <div><Label>Rolle im Hub *</Label><Input value={f.hub_role ?? ""} onChange={(e) => set("hub_role", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Telefonnummer (optional)</Label><Input type="tel" placeholder="z. B. +49 821 123456" value={f.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></div>
              <div><Label>E-Mail (optional)</Label><Input type="email" placeholder="z. B. name@organisation.de" value={f.email ?? ""} onChange={(e) => set("email", e.target.value)} /></div>
            </div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setF(null)}>Abbrechen</Button><Button onClick={save}>Speichern</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

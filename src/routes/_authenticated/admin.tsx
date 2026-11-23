import { createFileRoute } from "@tanstack/react-router";
import { alphabetical, compareLabels } from "@/lib/sorting";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL, canEdit, fmtDate, fmtDateTime, useCompanies, useMe, useOrgs, useSetting, type Role } from "@/lib/hub";
import { createHubUser, setHubUserRole, deleteHubUser } from "@/lib/admin.functions";
import { Loader2, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { LIGHT_CLASS, agoLabel, daysSince, lightFor } from "@/lib/entryStatus";
import { PageHeader } from "@/components/hub/PageHeader";
import { Field, OptionSelect } from "@/components/hub/Fields";
import { DocumentsAdmin } from "@/components/hub/DocumentsAdmin";
import { DashboardBlocksAdmin } from "@/components/hub/DashboardBlocksAdmin";
import { PartnersAdmin } from "@/components/hub/PartnerProfiles";
import { ProfilesAdmin } from "@/components/hub/ProjectProfiles";
import { WzAdmin } from "@/components/hub/WzAdmin";
import { Logo } from "@/components/hub/Logo";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Administration – Trafo-Hub" }, { name: "description", content: "Benutzer, Drop-Downs, Inhalte und Statistik." }, { property: "og:title", content: "Administration – Trafo-Hub" }, { property: "og:description", content: "Administration des Trafo-Hubs." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { data: me } = useMe(); const lead = me?.role === "lead_admin";
  if (!me || me.role === "partner_user") return <p>Kein Zugriff.</p>;
  return (
    <>
      <PageHeader title="Administration" subtitle={lead ? "Projektlead: volle Rechte." : "Partner-Admin: Statistik und Hinweise für die eigene Organisation."} />
      <Tabs defaultValue="stats">
        <TabsList className="mb-6">
          <TabsTrigger value="stats">Nutzerstatistik</TabsTrigger><TabsTrigger value="archive">Archiv</TabsTrigger>
          {lead && <><TabsTrigger value="users">Benutzer</TabsTrigger><TabsTrigger value="lists">Drop-Downs anpassen</TabsTrigger>
            <TabsTrigger value="content">Inhalte & Logo</TabsTrigger><TabsTrigger value="merge">Unternehmen zusammenführen</TabsTrigger><TabsTrigger value="log">Änderungsprotokoll</TabsTrigger></>}
        </TabsList>
        <TabsContent value="stats"><Stats /></TabsContent><TabsContent value="archive"><Archive /></TabsContent>
        {lead && <><TabsContent value="users"><Users /></TabsContent><TabsContent value="lists"><Lists /></TabsContent>
          <TabsContent value="content"><Content /></TabsContent><TabsContent value="merge"><Merge /></TabsContent><TabsContent value="log"><Log /></TabsContent></>}
      </Tabs>
    </>
  );
}

function useProfiles() {
  return useQuery({ queryKey: ["profiles"], queryFn: async () => {
    const [p, r] = await Promise.all([supabase.from("profiles").select("*").order("full_name"), supabase.from("user_roles").select("*")]);
    return (p.data ?? []).map((x) => ({ ...x, role: ((r.data ?? []).find((y) => y.user_id === x.id)?.role ?? "partner_user") as Role }));
  } });
}

function Stats() {
  const { data: me } = useMe(); const { data: profiles = [] } = useProfiles(); const orgs = useOrgs(); const [days, setDays] = useState(14);
  const { data: counts = {} } = useQuery({ queryKey: ["entrycounts"], queryFn: async () => {
    const res: Record<string, { n: number; last?: string; act: number; timely: number }> = {};
    const dateCol = { visits: "visit_date", events: "date_from", projects: "report_date", companies: null } as const;
    for (const t of ["visits", "events", "projects", "companies"] as const) {
      const col = dateCol[t];
      const { data } = await supabase.from(t).select(col ? `created_by, created_at, ${col}` : "created_by, created_at");
      (data as any[] ?? []).forEach((r) => { const k = r.created_by ?? ""; const e = (res[k] ??= { n: 0, act: 0, timely: 0 }); e.n++; if (!e.last || r.created_at! > e.last) e.last = r.created_at!;
        if (col && r[col] && r.created_at) { e.act++; const a = new Date(r[col]); a.setHours(0,0,0,0); const c = new Date(r.created_at); c.setHours(0,0,0,0); if ((+c - +a) / 864e5 <= 7) e.timely++; } });
    }
    return res;
  } });
  const list = profiles.filter((p) => me?.role === "lead_admin" || p.org_id === me?.profile?.org_id);
  const cutoff = Date.now() - days * 864e5;
  const inactive = (p: any) => (!p.last_seen_at || +new Date(p.last_seen_at) < cutoff) && (!counts[p.id]?.last || +new Date(counts[p.id]!.last!) < cutoff);
  async function notify(id: string) {
    const msg = prompt("Hinweis an die Person (z. B. fehlende oder fehlerhafte Einträge):"); if (!msg) return;
    const { error } = await supabase.from("notices").insert({ to_user: id, message: msg });
    if (error) toast.error(error.message); else toast.success("Hinweis gesendet.");
  }
  return (
    <>
      <div className="mb-4 flex items-center gap-2 text-sm">Inaktiv seit mehr als <Input type="number" className="w-20" value={days} onChange={(e) => setDays(Number(e.target.value))} /> Tagen markieren</div>
      <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Kürzel</TableHead><TableHead>Organisation</TableHead><TableHead>Letzte Anmeldung</TableHead><TableHead className="text-right">Einträge</TableHead><TableHead>Letzter Eintrag</TableHead><TableHead className="text-right">Zeitnah (≤ 7 Tage)</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>{list.map((p) => <TableRow key={p.id} className={inactive(p) ? "bg-accent/50" : ""}>
          <TableCell>{p.full_name}</TableCell><TableCell>{p.initials}</TableCell><TableCell>{orgs.find((o) => o.id === p.org_id)?.code}</TableCell>
          <TableCell>{fmtDateTime(p.last_seen_at)}</TableCell><TableCell className="text-right">{counts[p.id]?.n ?? 0}</TableCell><TableCell>{(() => { const d = daysSince(counts[p.id]?.last); return <span className="flex items-center gap-2" title={fmtDateTime(counts[p.id]?.last)}><span className={`h-3 w-3 rounded-full ${LIGHT_CLASS[lightFor(d)]}`} />{agoLabel(d)}</span>; })()}</TableCell>
          <TableCell className="text-right">{counts[p.id]?.act ? `${Math.round((counts[p.id]!.timely / counts[p.id]!.act) * 100)} %` : "–"}</TableCell>
          <TableCell>{p.id !== me?.user.id && <Button size="sm" variant="outline" onClick={() => notify(p.id)}>Hinweis senden</Button>}</TableCell></TableRow>)}</TableBody></Table>
    </>
  );
}

function Users() {
  const { data: me } = useMe();
  const { data: profiles = [] } = useProfiles(); const orgs = useOrgs(); const qc = useQueryClient();
  const create = useServerFn(createHubUser); const setRole = useServerFn(setHubUserRole);
  const remove = useServerFn(deleteHubUser);
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [n, setN] = useState<any>({ role: "partner_user" });
  const roles = (Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }));
  const refresh = () => qc.invalidateQueries({ queryKey: ["profiles"] });
  async function upd(id: string, patch: any) { const { error } = await supabase.from("profiles").update(patch).eq("id", id); if (error) toast.error(error.message.includes("unique") ? "Kürzel ist schon vergeben." : error.message); else { toast.success("Gespeichert."); refresh(); } }
  return (
    <div className="space-y-6">
      <Card><CardHeader><CardTitle>Neue Person anlegen</CardTitle></CardHeader><CardContent className="grid grid-cols-3 gap-3">
        <Field label="Name"><Input value={n.full_name ?? ""} onChange={(e) => setN({ ...n, full_name: e.target.value })} /></Field>
        <Field label="E-Mail (Benutzername)"><Input value={n.email ?? ""} onChange={(e) => setN({ ...n, email: e.target.value })} /></Field>
        <Field label="Start-Passwort"><Input value={n.password ?? ""} onChange={(e) => setN({ ...n, password: e.target.value })} /></Field>
        <Field label="Kürzel"><Input value={n.initials ?? ""} onChange={(e) => setN({ ...n, initials: e.target.value })} /></Field>
        <Field label="Organisation"><OptionSelect value={n.org_id} onChange={(v) => setN({ ...n, org_id: v })} options={orgs.map((o) => ({ value: o.id, label: o.name }))} /></Field>
        <Field label="Rolle"><OptionSelect value={n.role} onChange={(v) => setN({ ...n, role: v })} options={roles} /></Field>
        <Button className="col-span-3 justify-self-start" onClick={async () => { try { await create({ data: n }); toast.success("Person angelegt."); setN({ role: "partner_user" }); refresh(); } catch (e: any) { toast.error(e.message); } }}>Anlegen</Button>
      </CardContent></Card>
      <Table><TableHeader><TableRow><TableHead>Name / E-Mail</TableHead><TableHead>Kürzel</TableHead><TableHead>Organisation</TableHead><TableHead>Rolle</TableHead><TableHead>Aktiv</TableHead><TableHead>Aktionen</TableHead></TableRow></TableHeader>
        <TableBody>{profiles.map((p) => <TableRow key={p.id}>
          <TableCell><div>{p.full_name}</div><div className="text-xs text-muted-foreground">{p.email}</div></TableCell>
          <TableCell className="w-28"><Input defaultValue={p.initials ?? ""} onBlur={(e) => e.target.value !== (p.initials ?? "") && upd(p.id, { initials: e.target.value.toUpperCase() || null })} /></TableCell>
          <TableCell className="w-56"><OptionSelect value={p.org_id} onChange={(v) => upd(p.id, { org_id: v })} options={orgs.map((o) => ({ value: o.id, label: o.code }))} /></TableCell>
          <TableCell className="w-48"><OptionSelect value={p.role} onChange={async (v) => { try { await setRole({ data: { user_id: p.id, role: v as Role } }); toast.success("Rolle geändert."); refresh(); } catch (e: any) { toast.error(e.message); } }} options={roles} /></TableCell>
          <TableCell><Switch checked={p.active} onCheckedChange={(c) => { if (c && (!p.initials || !p.org_id)) return void toast.error("Erst Kürzel und Organisation vergeben."); upd(p.id, { active: c }); }} /></TableCell>
          <TableCell><Button size="icon" variant="ghost" className="text-destructive" disabled={p.id === me?.user.id} aria-label={`Nutzer ${p.full_name || p.email || p.initials || ""} löschen`} title={p.id === me?.user.id ? "Eigenes Konto kann nicht gelöscht werden" : "Nutzer vollständig löschen"} onClick={() => { setConfirmation(""); setDeleting({ id: p.id, name: p.full_name || p.email || p.initials || "Nutzer" }); }}><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>)}</TableBody></Table>
      <AlertDialog open={deleting !== null} onOpenChange={(open) => { if (!open && !busy) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Nutzer vollständig löschen?</AlertDialogTitle>
            <AlertDialogDescription>Das Konto von {deleting?.name} wird mit Profil, Rollen und Hinweisen endgültig gelöscht. Die Person kann sich danach nicht mehr anmelden. Erfasste Unternehmen, Aktivitäten und das Änderungsprotokoll bleiben erhalten. Diese Löschung kann nicht rückgängig gemacht werden.</AlertDialogDescription>
          </AlertDialogHeader>
          <Field label="Zur Bestätigung LÖSCHEN eingeben"><Input autoComplete="off" aria-label="Löschung bestätigen" value={confirmation} disabled={busy} onChange={(e) => setConfirmation(e.target.value)} /></Field>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Abbrechen</AlertDialogCancel>
            <Button variant="destructive" disabled={busy || confirmation !== "LÖSCHEN"} onClick={async () => {
              if (!deleting || busy) return;
              setBusy(true);
              try {
                await remove({ data: { user_id: deleting.id, confirmation } });
                setDeleting(null);
                toast.success("Benutzerkonto vollständig gelöscht.");
                await qc.invalidateQueries();
              } catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Löschen fehlgeschlagen."); }
              finally { setBusy(false); }
            }}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}Endgültig löschen</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const LISTS: Record<string, string> = { topic: "Thema", need: "Themen und Bedarfe", intent: "Besuchsabsicht", format: "Durchführungsform", org_type: "Organisationstyp", size: "Größe", project_kind: "Projektart", no_company_type: "Ohne Unternehmen: Typ", work_package: "Arbeitspaket", sub_item: "Unterpunkt", wz: "Wirtschaftszweig (WZ 2025)" };
function Lists() {
  const qc = useQueryClient(); const [key, setKey] = useState("topic"); const [val, setVal] = useState("");
  const { data = [] } = useQuery({ queryKey: ["options"], queryFn: async () => (await supabase.from("option_lists").select("*").order("sort")).data ?? [] });
  const rows = alphabetical(data.filter((o) => o.list_key === key), (o) => o.value);
  const r = () => qc.invalidateQueries({ queryKey: ["options"] });
  return (
    <div className="max-w-2xl space-y-4">
      <OptionSelect value={key} onChange={setKey} options={Object.entries(LISTS).map(([value, label]) => ({ value, label }))} />
      {key === "wz" ? <WzAdmin /> : <>
      <Table><TableBody>{rows.map((o) => <TableRow key={o.id}><TableCell>{o.value}</TableCell><TableCell className="w-40"><label className="flex items-center gap-2 text-sm"><Switch checked={!!o.active} onCheckedChange={async (c) => { await supabase.from("option_lists").update({ active: c }).eq("id", o.id); r(); }} />{o.active ? "sichtbar" : "ausgeblendet"}</label></TableCell></TableRow>)}</TableBody></Table>
      <div className="flex gap-2"><Input placeholder="Neuer Wert" value={val} onChange={(e) => setVal(e.target.value)} />
        <Button onClick={async () => { if (!val) return; const { error } = await supabase.from("option_lists").insert({ list_key: key, value: val, sort: rows.length + 1 }); if (error) toast.error(error.message); else { setVal(""); r(); } }}>Hinzufügen</Button></div>
      {(key === "work_package" || key === "sub_item") && rows.length === 0 && <p className="text-xs text-muted-foreground">Solange hier keine Werte stehen, werden die Platzhalter angezeigt. Sobald du einen Wert hinzufügst, ersetzt die Liste die Platzhalter.</p>}
      <p className="text-xs text-muted-foreground">Werte werden ausgeblendet statt gelöscht, damit erfasste Daten erhalten bleiben.</p>
      </>}
    </div>
  );
}

function Content() {
  const qc = useQueryClient();
  const pa = useSetting<{ text?: string }>("partners").data;
  const docs = useSetting<{ items?: { title: string; url: string }[] }>("documents").data;
  const tpl = useSetting<{ sections?: string[] }>("report_template").data;
  const [p, setP] = useState(""); const [d, setD] = useState(""); const [t, setT] = useState("");
  useEffect(() => { setP(pa?.text ?? ""); }, [pa]);
  useEffect(() => { setD((docs?.items ?? []).map((x) => `${x.title} | ${x.url}`).join("\n")); }, [docs]);
  useEffect(() => { setT((tpl?.sections ?? []).join("\n")); }, [tpl]);
  async function save(key: string, value: any) {
    const { error } = await supabase.from("app_settings").upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) toast.error(error.message); else { toast.success("Gespeichert."); qc.invalidateQueries({ queryKey: ["setting", key] }); }
  }
  async function uploadLogo(file: File) {
    if (file.size > 500_000) return void toast.error("Bitte ein Logo unter 500 KB verwenden.");
    const url = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(file); });
    save("branding", { logo_url: url });
  }
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Logo</CardTitle></CardHeader><CardContent className="space-y-3">
        <Logo className="h-14" /><Input type="file" accept="image/png,image/svg+xml,image/jpeg" onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])} />
        <Button variant="outline" onClick={() => save("branding", { logo_url: null })}>Platzhalter wiederherstellen</Button>
        <p className="text-xs text-muted-foreground">Erscheint in Kopfzeile, Anmeldeseite und Berichten.</p></CardContent></Card>
      <ProfilesAdmin />
      <PartnersAdmin />
      <DocumentsAdmin />
      <Card><CardHeader><CardTitle>Berichtsvorlage: Abschnitte</CardTitle></CardHeader><CardContent className="space-y-2"><Textarea className="min-h-32" value={t} onChange={(e) => setT(e.target.value)} placeholder="Ein Abschnitt je Zeile" />
        <Button onClick={() => save("report_template", { sections: t.split("\n").map((s) => s.trim()).filter(Boolean) })}>Speichern</Button></CardContent></Card>
      <DashboardBlocksAdmin />
    </div>
  );
}

function Merge() {
  const { data: companies = [] } = useCompanies(); const qc = useQueryClient();
  const [src, setSrc] = useState<string>(); const [dst, setDst] = useState<string>();
  const opts = companies.map((c) => ({ value: c.id, label: `${c.name} (${c.city}, ${c.company_no})` }));
  async function merge() {
    if (!src || !dst || src === dst) return void toast.error("Zwei verschiedene Unternehmen wählen.");
    if (!confirm("Alle Besuche und Teilnahmen werden auf das Zielunternehmen übertragen, die Dublette wird archiviert. Fortfahren?")) return;
    for (const [t, col] of [["visits", "company_id"], ["attendance", "company_id"], ["events", "organizer_company_id"]] as const) {
      const { error } = await (supabase.from(t) as any).update({ [col]: dst }).eq(col, src); if (error) return void toast.error(error.message);
    }
    for (const col of ["organizer_company_ids", "cooperation_company_ids"] as const) {
      const { data: evs } = await supabase.from("events").select(`id,${col}`).contains(col, [src]);
      for (const e of (evs ?? []) as any[]) {
        const ids = [...new Set((e[col] as string[]).map((x) => (x === src ? dst : x)))];
        const { error } = await supabase.from("events").update({ [col]: ids } as any).eq("id", e.id); if (error) return void toast.error(error.message);
      }
    }
    await supabase.from("companies").update({ archived_at: new Date().toISOString() }).eq("id", src);
    toast.success("Zusammengeführt."); setSrc(undefined); qc.invalidateQueries();
  }
  return <div className="max-w-xl space-y-4"><Field label="Dublette (wird archiviert)"><OptionSelect value={src} onChange={setSrc} options={opts} /></Field>
    <Field label="Zielunternehmen (bleibt bestehen)"><OptionSelect value={dst} onChange={setDst} options={opts} /></Field><Button onClick={merge}>Zusammenführen</Button></div>;
}

function Log() {
  const { data: profiles = [] } = useProfiles();
  const T: Record<string, string> = { visits: "Besuch", events: "Workshop/Veranstaltung", attendance: "Teilnahme", projects: "Projekt", companies: "Unternehmen" };
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [who, setWho] = useState(""); const [area, setArea] = useState("");
  const { data = [] } = useQuery({ queryKey: ["audit", from, to, who, area], queryFn: async () => {
    let q = supabase.from("audit_log").select("id,table_name,action,changed_by,changed_at").order("changed_at", { ascending: false }).limit(500);
    if (from) q = q.gte("changed_at", new Date(from + "T00:00:00").toISOString());
    if (to) q = q.lte("changed_at", new Date(to + "T23:59:59.999").toISOString());
    if (who) q = q.eq("changed_by", who);
    if (area) q = q.eq("table_name", area);
    return (await q).data ?? [];
  } });
  const people = profiles.filter((p) => p.initials).sort((x, y) => compareLabels(String(x.initials), String(y.initials)));
  const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";
  return <>
    <div className="mb-4 flex flex-wrap items-end gap-3">
      <label className="text-sm">Von<Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="w-40" /></label>
      <label className="text-sm">Bis<Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="w-40" /></label>
      <label className="text-sm flex flex-col">Kürzel<select aria-label="Kürzel" className={sel} value={who} onChange={(e) => setWho(e.target.value)}><option value="">Alle</option>{people.map((p) => <option key={p.id} value={p.id}>{p.initials}</option>)}</select></label>
      <label className="text-sm flex flex-col">Bereich<select aria-label="Bereich" className={sel} value={area} onChange={(e) => setArea(e.target.value)}><option value="">Alle</option>{alphabetical(Object.entries(T), ([, label]) => label).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      {(from || to || who || area) && <Button variant="outline" size="sm" onClick={() => { setFrom(""); setTo(""); setWho(""); setArea(""); }}>Filter zurücksetzen</Button>}
    </div>
    {!data.length ? <p className="text-sm text-muted-foreground">Keine Einträge für diese Filter.</p> :
    <Table><TableHeader><TableRow><TableHead>Zeit</TableHead><TableHead>Bereich</TableHead><TableHead>Aktion</TableHead><TableHead>Von</TableHead></TableRow></TableHeader>
    <TableBody>{data.map((l) => <TableRow key={l.id}><TableCell>{fmtDateTime(l.changed_at)}</TableCell><TableCell>{T[l.table_name ?? ""] ?? l.table_name}</TableCell>
      <TableCell>{l.action === "INSERT" ? "angelegt" : l.action === "UPDATE" ? "geändert" : "gelöscht"}</TableCell><TableCell>{profiles.find((p) => p.id === l.changed_by)?.initials ?? "–"}</TableCell></TableRow>)}</TableBody></Table>}
  </>;
}

const ARCH = [
  { t: "visits", label: "Besuch", sel: "id,visit_date,archived_at,created_by,created_by_org,created_by_initials,companies(name)", name: (r: any) => `Besuch: ${r.companies?.name ?? "–"}`, date: (r: any) => r.visit_date },
  { t: "events", label: "Workshop/Veranstaltung", sel: "id,title,date_from,archived_at,created_by,created_by_org,created_by_initials", name: (r: any) => r.title, date: (r: any) => r.date_from },
  { t: "projects", label: "Projekt", sel: "id,title,report_date,archived_at,created_by,created_by_org,created_by_initials", name: (r: any) => r.title, date: (r: any) => r.report_date },
  { t: "companies", label: "Unternehmen", sel: "id,name,city,archived_at,created_by,created_by_org,created_by_initials", name: (r: any) => `${r.name} (${r.city})`, date: () => null },
] as const;
function Archive() {
  const { data: me } = useMe(); const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ["archive"], queryFn: async () => {
    const out: any[] = [];
    for (const a of ARCH) {
      const { data } = await (supabase.from(a.t) as any).select(a.sel).not("archived_at", "is", null).order("archived_at", { ascending: false });
      (data ?? []).forEach((r: any) => out.push({ ...r, _t: a.t, _label: a.label, _name: a.name(r), _date: a.date(r) }));
    }
    return out.sort((x, y) => (y.archived_at > x.archived_at ? 1 : -1));
  } });
  const rows = data.filter((r) => canEdit(me, r));
  async function restore(r: any) {
    if (!confirm(`„${r._name}“ wiederherstellen? Der Eintrag zählt danach wieder in den KPIs.`)) return;
    const { error } = await (supabase.from(r._t) as any).update({ archived_at: null }).eq("id", r.id);
    if (error) toast.error(error.message); else { toast.success("Wiederhergestellt."); qc.invalidateQueries(); }
  }
  if (!rows.length) return <p className="text-sm text-muted-foreground">Keine archivierten Einträge.</p>;
  return <Table><TableHeader><TableRow><TableHead>Bereich</TableHead><TableHead>Eintrag</TableHead><TableHead>Datum</TableHead><TableHead>Angelegt durch</TableHead><TableHead>Archiviert am</TableHead><TableHead /></TableRow></TableHeader>
    <TableBody>{rows.map((r) => <TableRow key={r._t + r.id}><TableCell>{r._label}</TableCell><TableCell>{r._name}</TableCell><TableCell>{fmtDate(r._date)}</TableCell><TableCell>{r.created_by_initials ?? "–"}</TableCell><TableCell>{fmtDateTime(r.archived_at)}</TableCell>
      <TableCell><Button size="sm" variant="outline" onClick={() => restore(r)}>Wiederherstellen</Button></TableCell></TableRow>)}</TableBody></Table>;
}

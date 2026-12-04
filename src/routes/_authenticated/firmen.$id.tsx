import { wzSection } from "@/lib/wz";
import { WzText } from "@/components/hub/WzSelect";
import { exportExcel } from "@/lib/export";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { canEdit, fmtDate, useMe } from "@/lib/hub";
import { PageHeader } from "@/components/hub/PageHeader";
import { CompanyDialog } from "@/components/hub/CompanyDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/firmen/$id")({
  head: () => ({ meta: [{ title: "Unternehmensprofil – Trafo-Hub" }, { name: "description", content: "Unternehmensprofil mit Besuchen und Teilnahmen." }, { property: "og:title", content: "Unternehmensprofil – Trafo-Hub" }, { property: "og:description", content: "Unternehmensprofil." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Profile,
});

function Profile() {
  const { id } = Route.useParams(); const { data: me } = useMe(); const [edit, setEdit] = useState(false);
  const { data } = useQuery({ queryKey: ["company", id], queryFn: async () => {
    const [c, v, a] = await Promise.all([
      supabase.from("companies").select("*").eq("id", id).single(),
      supabase.from("visits").select("*").eq("company_id", id).is("archived_at", null).order("visit_date", { ascending: false }),
      supabase.from("attendance").select("*, events(id,title,kind,date_from,run_no)").eq("company_id", id),
    ]);
    return { c: c.data, visits: v.data ?? [], att: a.data ?? [] };
  } });
  if (!data?.c) return <p className="text-muted-foreground">Lädt …</p>;
  const { c, visits, att } = data;
  const parts = att.filter((x) => x.attended > 0);
  const stat = [["Kontakte", visits.length + parts.length], ["Teilnahmen", parts.length], ["Besuche", visits.length], ["Kooperation", c.coop_agreement ? `ja${c.coop_date ? ` (${fmtDate(c.coop_date)})` : ""}` : "nein"]];
  return (
    <>
      <PageHeader title={c.name} subtitle={`${c.company_no} · ${c.city} ${c.place ?? ""} · ${c.status}`} actions={<>
        <Button variant="outline" asChild><Link to="/firmen">Zurück</Link></Button>
        <Button variant="outline" onClick={() => exportExcel({ section: "Unternehmen", description: `Profil ${c.name}`, scope: `Unternehmensprofil ${c.company_no} mit den im Profil angezeigten Besuchen und Teilnahmen` }, [
          { name: "Stammdaten", rows: [{ "Unternehmens-Nr.": c.company_no, Name: c.name, PLZ: c.city, Ort: c.place ?? "", Wirtschaftszweig: c.industry, Abschnitt: wzSection(c.industry), Organisationstyp: c.org_type, "Größe": c.size, Website: c.website ?? "", Status: c.status, Kooperationsvereinbarung: c.coop_agreement ? "ja" : "nein", Kooperationsdatum: c.coop_date ? fmtDate(c.coop_date) : "", Kooperationslink: c.coop_link ?? "", Kontakte: visits.length + parts.length, Teilnahmen: parts.length, Besuche: visits.length, "Angelegt durch": c.created_by_initials ?? "", "Angelegt am": fmtDate(c.created_at), "Letzte Änderung": `${fmtDate(c.updated_at)} · ${c.updated_by_initials ?? ""}` }] },
          { name: "Besuche", rows: visits.length ? visits.map((v) => ({ Datum: fmtDate(v.visit_date), Anlass: v.intent, Themen: (v.topics ?? []).join(", "), "Angelegt durch": v.created_by_initials ?? "" })) : [{ Hinweis: "Keine Besuche" }] },
          { name: "Teilnahmen", rows: att.length ? att.map((a: any) => ({ Datum: fmtDate(a.events?.date_from), Titel: a.events?.title ?? "", Durchlauf: a.events?.run_no ?? "", Angemeldet: a.registered, Erschienen: a.attended })) : [{ Hinweis: "Keine Teilnahmen" }] },
        ])}>Excel-Export</Button>
        {canEdit(me, c) && <Button onClick={() => setEdit(true)}>Bearbeiten</Button>}</>} />
      <div className="mb-6 grid grid-cols-4 gap-4">{stat.map(([l, v]) => <Card key={l as string}><CardContent className="pt-6"><div className="text-xs uppercase text-muted-foreground">{l}</div><div className="mt-1 font-display text-3xl text-primary">{v}</div></CardContent></Card>)}</div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card><CardHeader><CardTitle>Stammdaten</CardTitle></CardHeader><CardContent className="space-y-1 text-sm">
          <div>Wirtschaftszweig: <WzText industry={c.industry} /></div><div>Abschnitt: {wzSection(c.industry)}</div><div>Organisationstyp: {c.org_type}</div><div>Größe: {c.size}</div>
          <div>Website: {c.website ?? "–"}</div>{c.coop_link && <div><a className="text-primary underline" href={c.coop_link} target="_blank" rel="noreferrer">Kooperationsvereinbarung</a></div>}
          <div className="pt-2 text-xs text-muted-foreground">Angelegt durch: {c.created_by_initials ?? "–"} am {fmtDate(c.created_at)}</div></CardContent></Card>
        <Card><CardHeader><CardTitle>Teilnahmen</CardTitle></CardHeader><CardContent className="text-sm">
          {att.length === 0 ? "Keine." : <ul className="space-y-1">{att.map((a: any) => <li key={a.id}>{fmtDate(a.events?.date_from)} · {a.events?.title}{a.events?.run_no ? ` (Durchlauf ${a.events.run_no})` : ""} – {a.attended}/{a.registered} erschienen</li>)}</ul>}</CardContent></Card>
        <Card className="md:col-span-2"><CardHeader><CardTitle>Besuche</CardTitle></CardHeader><CardContent className="text-sm">
          {visits.length === 0 ? "Keine." : <ul className="space-y-2">{visits.map((v) => <li key={v.id}><strong>{fmtDate(v.visit_date)}</strong> · {v.intent} · {v.topics.join(", ")}</li>)}</ul>}</CardContent></Card>
      </div>
      <CompanyDialog open={edit} onOpenChange={setEdit} company={c} />
    </>
  );
}

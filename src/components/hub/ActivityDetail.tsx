import { Fragment, useState } from "react";
import { Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BillingDialog } from "@/components/hub/BillingDialog";
import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { lastChange, fmtDate, useCompanies, useOrgs } from "@/lib/hub";
import { alphabeticalAttendance } from "@/lib/attendanceSorting";

export const LABELS: Record<string, string> = { kind: "Art", title: "Titel", date_from: "Datum von", date_to: "Datum bis", visit_date: "Datum", report_date: "Meldung", format: "Durchführungsform", topic: "Thema", topics: "Themen", location: "Postleitzahl", run_no: "Durchlauf", feedback_link: "Bewertungsnachweis (Link)", satisfaction: "Zufriedenheit in Sternen (1-5)", event_mode: "Veranstaltungsart", reached_estimate: "Erreichte Personen", intent: "Absicht", notes: "Bemerkungen", description: "Beschreibung", funding: "Fördermittel (€)", company_text: "Unternehmen", created_by_initials: "Angelegt durch:", created_at: "Eingetragen am", feedback: "Feedback", signature_list_url: "Unterschriftenliste (SharePoint)", in_workshop: "Im Rahmen eines Workshops", work_package: "Arbeitspaket", sub_item: "Unterpunkt", responsible_initials: "Zuständigkeit", contact_role: "Funktion des Gesprächspartners", follow_up_date: "Folgetermin", offer_interest: "Interesse an Angeboten" };

export function ActivityDetail({ title, raw, onClose }: { title?: string; raw: any | null; onClose: () => void }) {
  const orgs = useOrgs(); const { data: companies = [] } = useCompanies();
  const cname = (id?: string | null) => companies.find((c) => c.id === id)?.name;
  const companyIds: string[] = raw?.company_id ? [raw.company_id] : raw?.organizer_company_ids?.length ? raw.organizer_company_ids : raw?.organizer_company_id ? [raw.organizer_company_id] : [];
  const coop: string[] = raw?.cooperation_company_ids ?? [];
  const link = (id: string) => <Link key={id} to="/firmen/$id" params={{ id }} className="mr-2 text-primary hover:underline">{cname(id) ?? "Unternehmen öffnen"}</Link>;
  const [bill, setBill] = useState<any | null>(null);
  const att = alphabeticalAttendance<any>(raw?.attendance ?? [], companies).map(({ row }) => row);
  return (<>
    <BillingDialog ev={bill} onClose={() => setBill(null)} />
    <Dialog open={!!raw} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto"><DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        {raw && <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {companyIds.length > 0 && <><dt className="text-muted-foreground">{raw.company_id ? "Unternehmen" : raw.event_mode === "passiv" ? "Veranstalter" : "Kooperationspartner"}</dt><dd>{companyIds.map(link)}</dd></>}
          {coop.length > 0 && <><dt className="text-muted-foreground">Kooperationspartner</dt><dd>{coop.map(link)}</dd></>}
          {Object.entries(raw).filter(([k, v]) => !/(^id$|_id$|^archived|^created_by$|^updated|attendance|billing|_org$|_ids$)/.test(k) && v !== null && v !== "" && !(Array.isArray(v) && !v.length)).map(([k, v]) => (
            <Fragment key={k}><dt className="text-muted-foreground">{k === "update_note" ? "Update" : k === "signature_list_url" && raw.kind === "veranstaltung" ? "Teilnehmerliste (abgehakt)" : LABELS[k] ?? k}</dt><dd>{k === "update_note" ? <span className="whitespace-pre-wrap break-words">{String(v)}</span> : typeof v === "boolean" ? (v ? "ja" : "nein") : Array.isArray(v) ? v.join(", ") : /date|_at$/.test(k) ? fmtDate(String(v)) : String(v)}</dd></Fragment>))}
          <dt className="text-muted-foreground">Letzte Änderung</dt><dd>{lastChange(raw)}</dd>
          <dt className="text-muted-foreground">Partner</dt><dd>{(raw.partner_org_ids?.length ? raw.partner_org_ids : [raw.partner_org_id]).map((id: string) => orgs.find((o) => o.id === id)?.code).filter(Boolean).join(", ")}</dd>
          {att.length > 0 && <><dt className="text-muted-foreground">Teilnahme</dt><dd><ul>{att.map((a, i) => <li key={i}>{a.company_id ? <Link to="/firmen/$id" params={{ id: a.company_id }} className="text-primary hover:underline">{cname(a.company_id)}</Link> : a.no_company_type}: {a.attended}/{a.registered}</li>)}</ul></dd></>}
        </dl>}
        {raw?.kind && raw?.date_from && <div><Button variant="outline" size="sm" onClick={() => setBill(raw)}><Receipt className="mr-2 h-4 w-4" />{raw.billing ? "Abrechnung öffnen" : "Abrechnung erstellen"}</Button></div>}
      </DialogContent></Dialog>
  </>);
}

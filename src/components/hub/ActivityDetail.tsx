import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { lastChange, fmtDate, useCompanies, useOrgs } from "@/lib/hub";

export const LABELS: Record<string, string> = { kind: "Art", title: "Titel", date_from: "Datum von", date_to: "Datum bis", visit_date: "Datum", report_date: "Meldung", format: "Durchführungsform", topic: "Thema", topics: "Themen", location: "Ort", run_no: "Durchlauf", feedback_link: "Link zur Umfrage", satisfaction: "Zufriedenheit", event_mode: "Veranstaltungsart", districts: "Landkreise", reached_estimate: "Erreichte Personen", intent: "Absicht", notes: "Notizen", description: "Beschreibung", funding: "Fördermittel (€)", company_text: "Unternehmen", created_by_initials: "Angelegt durch:", created_at: "Eingetragen am", feedback: "Feedback", in_workshop: "Im Rahmen eines Workshops" };

export function ActivityDetail({ title, raw, onClose }: { title?: string; raw: any | null; onClose: () => void }) {
  const orgs = useOrgs(); const { data: companies = [] } = useCompanies();
  const cname = (id?: string | null) => companies.find((c) => c.id === id)?.name;
  const companyId = raw?.company_id ?? raw?.organizer_company_id ?? null;
  const att: any[] = raw?.attendance ?? [];
  return (
    <Dialog open={!!raw} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto"><DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        {raw && <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {companyId && <><dt className="text-muted-foreground">Firma</dt><dd><Link to="/firmen/$id" params={{ id: companyId }} className="text-primary hover:underline">{cname(companyId) ?? "Firma öffnen"}</Link></dd></>}
          {Object.entries(raw).filter(([k, v]) => !/(^id$|_id$|^archived|^created_by$|^updated|attendance|_org$)/.test(k) && v !== null && v !== "" && !(Array.isArray(v) && !v.length)).map(([k, v]) => (
            <Fragment key={k}><dt className="text-muted-foreground">{LABELS[k] ?? k}</dt><dd>{typeof v === "boolean" ? (v ? "ja" : "nein") : Array.isArray(v) ? v.join(", ") : /date|_at$/.test(k) ? fmtDate(String(v)) : String(v)}</dd></Fragment>))}
          <dt className="text-muted-foreground">Letzte Änderung</dt><dd>{lastChange(raw)}</dd>
          <dt className="text-muted-foreground">Partner</dt><dd>{orgs.find((o) => o.id === raw.partner_org_id)?.code}</dd>
          {att.length > 0 && <><dt className="text-muted-foreground">Teilnahme</dt><dd><ul>{att.map((a, i) => <li key={i}>{a.company_id ? <Link to="/firmen/$id" params={{ id: a.company_id }} className="text-primary hover:underline">{cname(a.company_id)}</Link> : a.no_company_type}: {a.attended}/{a.registered}</li>)}</ul></dd></>}
        </dl>}
      </DialogContent></Dialog>
  );
}

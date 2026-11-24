import type { Tables } from "@/integrations/supabase/types";
import { compareLabels } from "@/lib/sorting";

export type AuditEntry = Tables<"audit_log">;
export const AUDIT_AREAS: Record<string, string> = { visits: "Besuch", events: "Workshop/Veranstaltung", attendance: "Teilnahme", projects: "Projekt/Skizze", companies: "Unternehmen", newsletter_items: "Newsletterbeitrag", newsletter_issues: "Newsletterausgabe" };
export const AUDIT_FIELDS: Record<string, string> = {
  name: "Name", title: "Titel", kind: "Art des Eintrags", event_mode: "Veranstaltungsart", date_from: "Beginn", date_to: "Ende", visit_date: "Datum", report_date: "Meldedatum",
  start_date: "Startdatum", end_date: "Enddatum", deadline: "Frist", closed_at: "Abschluss", sort_order: "Reihenfolge", position: "Reihenfolge", sort: "Reihenfolge",
  partner_org_id: "Verantwortliche Partner", partner_org_ids: "Verantwortliche Partner", responsible_initials: "Zuständigkeit", work_package: "Arbeitspaket", sub_item: "Unterpunkt",
  format: "Durchführungsform", topic: "Thema", topics: "Themen und Bedarfe", location: "PLZ", run_no: "Durchlauf", feedback_link: "Bewertungsnachweis (Link)", satisfaction: "Bewertung",
  intent: "Besuchsabsicht", in_workshop: "Workshop-Zuordnung", workshop_id: "Workshop-Zuordnung", contact_role: "Gesprächspartnerfunktion", follow_up_date: "Folgetermin", offer_interest: "Interesse an Angeboten", feedback: "Feedback",
  notes: "Bemerkungen", description: "Beschreibung", funding: "Fördermittel", update_note: "Update", signature_list_url: "Teilnehmerlisten-Link", reached_estimate: "Erreichte Personen", trigger_activity_id: "Auslösende Aktivität", trigger_activity_text: "Auslösende Aktivität", trigger_activity_type: "Art der auslösenden Aktivität",
  company_id: "Unternehmen", company_ids: "Beteiligte Unternehmen", company_text: "Unternehmen", organizer_company_id: "Veranstalter / Kooperationspartner", organizer_company_ids: "Veranstalter / Kooperationspartner", cooperation_company_ids: "Kooperationspartner",
  event_id: "Workshop/Veranstaltung", registered: "Angemeldete Teilnehmende", attended: "Erschienene Teilnehmende", no_company_type: "Teilnahme ohne Unternehmen",
  company_no: "Unternehmensnummer", city: "PLZ", place: "Ort", industry: "Wirtschaftszweig", status: "Prüfstatus", districts: "Landkreise", postal_code: "PLZ", zip: "PLZ", street: "Straße", address: "Adresse", website: "Website", org_type: "Organisationstyp", size: "Größe", wz: "Wirtschaftszweig", wz_code: "Wirtschaftszweig",
  coop_agreement: "Kooperationsvereinbarung", coop_date: "Datum der Kooperationsvereinbarung", coop_url: "SharePoint-Link zur Kooperationsvereinbarung", coop_link: "SharePoint-Link zur Kooperationsvereinbarung", approved: "Freigabe", verified: "Geprüft", checked: "Geprüft", archived_at: "Archivierung",
  category: "Kategorie", target_url: "Ziellink", target_link: "Ziellink", graphic_status: "Grafik vorhanden?", graphic_url: "Pfad zur Grafik", graphic_path: "Pfad zur Grafik", graphic_path_or_note: "Pfad zur Grafik", teaser_text: "Teasertext", issue_id: "Newsletterausgabe", period_from: "Zeitraum von", period_to: "Zeitraum bis", start_time: "Startzeit", end_time: "Endzeit", additional_info: "Zusätzliche Informationen", comments: "Bemerkungen",
};
export function auditObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value, i) => equal(value, b[i]));
  if (a && b && typeof a === "object" && typeof b === "object") {
    const x = auditObject(a); const y = auditObject(b);
    const keys = Object.keys(x);
    return keys.length === Object.keys(y).length && keys.every((key) => Object.hasOwn(y, key) && equal(x[key], y[key]));
  }
  return false;
}
export function changedAuditFields(entry: Pick<AuditEntry, "action" | "old_data" | "new_data"> & Partial<Pick<AuditEntry, "table_name">>): string[] {
  if (entry.action !== "UPDATE" || !entry.old_data || !entry.new_data) return [];
  const before = auditObject(entry.old_data); const after = auditObject(entry.new_data);
  return [...new Set(Object.keys(AUDIT_FIELDS).filter((key) => !equal(before[key], after[key])).map((key) => key === "location" && entry.table_name === "newsletter_items" ? "Ort" : AUDIT_FIELDS[key] ?? key))].sort(compareLabels);
}
export function auditSnapshot(entry: AuditEntry): Record<string, unknown> { return auditObject(entry.action === "DELETE" ? entry.old_data : entry.new_data ?? entry.old_data); }
export function auditTarget(entry: AuditEntry): { table: "companies" | "visits" | "events" | "projects"; id: string } | null {
  const row = auditSnapshot(entry);
  if (entry.table_name === "attendance" && typeof row['event_id'] === "string") return { table: "events", id: row['event_id'] };
  const table = entry.table_name;
  if (entry.row_id && (table === "companies" || table === "visits" || table === "events" || table === "projects")) return { table, id: entry.row_id };
  return null;
}
export function auditTitle(entry: AuditEntry): string {
  const row = auditSnapshot(entry);
  const title = row['title'] ?? row['name'] ?? row['company_text'];
  return typeof title === "string" && title.trim() ? title : AUDIT_AREAS[entry.table_name ?? ""] ?? "Eintrag";
}
export function groupAuditDays(entries: readonly AuditEntry[]) {
  const groups = new Map<string, AuditEntry[]>();
  const dayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" });
  for (const entry of entries) {
    const date = entry.changed_at ? new Date(entry.changed_at) : null;
    const day = date && !Number.isNaN(+date) ? dayFormat.format(date) : "unknown";
    const rows = groups.get(day) ?? []; rows.push(entry); groups.set(day, rows);
  }
  return [...groups].sort(([a], [b]) => a === "unknown" ? 1 : b === "unknown" ? -1 : b.localeCompare(a)).map(([day, rows], i) => ({ day, label: day === "unknown" ? "Ohne Datum" : new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(`${day}T12:00:00Z`)), defaultOpen: i === 0, entries: [...rows].sort((a, b) => (b.changed_at ?? "").localeCompare(a.changed_at ?? "") || b.id - a.id) }));
}
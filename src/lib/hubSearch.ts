import { compareLabels } from "@/lib/sorting";

export type SearchArea = { to: string; label: string };
export type SearchKind = "company" | "visit" | "event" | "project" | "newsletter" | "issue" | "area";
export type SearchResult = { id: string; kind: SearchKind; title: string; group: string; subtitle: string; terms: string; to?: string };
type Row = { id: string; title?: string; name?: string; city?: string | null; place?: string | null; company_id?: string; company_ids?: string[]; kind?: string; visit_date?: string; date_from?: string; date_to?: string | null; report_date?: string; start_date?: string | null; end_date?: string | null; issue_id?: string | null; deadline?: string | null; description?: string | null; notes?: string | null; topic?: string | null; teaser_text?: string; archived_at?: string | null };
export type SearchData = { companies: Row[]; visits: Row[]; events: Row[]; projects: Row[]; items: Row[]; issues: Row[] };
const dateLabel = (date?: string | null) => date ? date.split("-").reverse().join(".") : "";

export function buildHubSearchIndex(data: SearchData, areas: readonly SearchArea[]): SearchResult[] {
  const active = (rows: Row[]) => rows.filter((row) => !row.archived_at);
  const companies = active(data.companies);
  const companyName = (id?: string) => companies.find((company) => company.id === id)?.name ?? "";
  const issues = active(data.issues);
  const result = (kind: SearchKind, row: Row, title: string, group: string, subtitle: string, extra = ""): SearchResult => ({
    id: row.id, kind, title, group, subtitle, terms: [title, subtitle, extra, row.description, row.notes, row.topic, row.teaser_text].filter(Boolean).join(" "),
  });
  return [
    ...areas.map((area): SearchResult => ({ id: area.to, kind: "area", title: area.label, group: "Bereiche", subtitle: "", terms: area.label, to: area.to })),
    ...companies.map((row) => result("company", row, row.name ?? "Unternehmen", "Unternehmen", [row.city, row.place].filter(Boolean).join(" · "))),
    ...active(data.visits).map((row) => result("visit", row, companyName(row.company_id) || "Unternehmensbesuch", "Unternehmensbesuche", dateLabel(row.visit_date), row.visit_date)),
    ...active(data.events).map((row) => result("event", row, row.title ?? "", row.kind === "workshop" ? "Workshops" : "Veranstaltungen", [dateLabel(row.date_from), dateLabel(row.date_to)].filter(Boolean).join(" – "), [row.date_from, row.date_to].join(" "))),
    ...active(data.projects).map((row) => result("project", row, row.title ?? "", "Projekte & Skizzen", dateLabel(row.report_date), [row.report_date, ...(row.company_ids ?? []).map(companyName)].join(" "))),
    ...active(data.items).filter((row) => issues.some((issue) => issue.id === row.issue_id)).map((row) => result("newsletter", row, row.title ?? "", "Newsletterbeiträge", issues.find((issue) => issue.id === row.issue_id)?.name ?? "", [row.start_date, row.end_date].join(" "))),
    ...issues.map((row) => result("issue", row, row.name ?? "Newsletterausgabe", "Newsletterausgaben", row.deadline ? `Frist: ${dateLabel(row.deadline)}` : "")),
  ];
}

export function searchHub(index: readonly SearchResult[], query: string): SearchResult[] {
  const words = query.trim().toLocaleLowerCase("de-DE").split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return index.filter((result) => words.every((word) => result.terms.toLocaleLowerCase("de-DE").includes(word)))
    .sort((a, b) => compareLabels(a.group, b.group) || compareLabels(a.title, b.title));
}
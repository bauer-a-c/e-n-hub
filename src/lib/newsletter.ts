import type { Database } from "@/integrations/supabase/types";
import { compareLabels } from "@/lib/sorting";
import type { Role } from "@/lib/hub";

export type NewsletterItem = Database["public"]["Tables"]["newsletter_items"]["Row"];
export type NewsletterIssue = Database["public"]["Tables"]["newsletter_issues"]["Row"];
export type NewsletterSnapshot = NewsletterItem & { responsible_person: string };
export type NewsletterDraft = Pick<NewsletterItem, "title" | "category" | "status" | "comments" | "start_date" | "end_date" | "start_time" | "end_time" | "location" | "additional_info" | "teaser_text" | "target_url" | "graphic_status" | "graphic_path_or_note">;
export const newsletterCategories = ["Information", "Netzwerk", "Wissensaufbau"];
export const newsletterExportStatus = "Daten vollständig";
export const emptyNewsletter: NewsletterDraft = { title: "", category: "", status: "Daten vollständig (TRAFO)", comments: "", start_date: null, end_date: null, start_time: null, end_time: null, location: "", additional_info: "", teaser_text: "", target_url: "", graphic_status: "", graphic_path_or_note: "" };
export const canCreateNewsletterIssue = (role?: Role) => role === "lead_admin";
type IssueAccess = Pick<NewsletterIssue, "deadline" | "closed_at" | "archived_at">;
export function newsletterToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function newsletterDeadlinePassed(issue: Pick<IssueAccess, "deadline">, now = new Date()) {
  return Boolean(issue.deadline && issue.deadline < newsletterToday(now));
}
export function canContributeNewsletter(role: Role | undefined, issue: IssueAccess, now = new Date()) {
  return Boolean(role && !issue.archived_at && (role === "lead_admin" || (!issue.closed_at && !newsletterDeadlinePassed(issue, now))));
}
export function orderedNewsletterIssues(issues: NewsletterIssue[]) {
  return [...issues].sort((a, b) => a.sort_order - b.sort_order || compareLabels(a.name, b.name) || a.id.localeCompare(b.id));
}
export const newsletterGraphicRequested = (item: Pick<NewsletterDraft, "graphic_status">) => item.graphic_status === "BEANTRAGT";
export function validNewsletterLink(value: string) {
  try { const url = new URL(value.trim()); return ["https:", "http:"].includes(url.protocol) && Boolean(url.hostname) && !/\s/u.test(value.trim()); } catch { return false; }
}
export const wordCount = (text: string) => text.trim() ? text.trim().split(/\s+/u).length : 0;
export function validateNewsletter(f: NewsletterDraft) {
  if (!f.title.trim()) return "Bitte Titel / Veranstaltung angeben.";
  if (!newsletterCategories.includes(f.category)) return "Bitte eine Kategorie auswählen.";
  if (!f.start_date) return "Bitte ein Startdatum angeben.";
  if (!f.end_date) return "Bitte ein Enddatum angeben.";
  if (f.end_date && (!f.start_date || f.end_date < f.start_date)) return "Das Enddatum darf nicht vor dem Startdatum liegen.";
  if (!validNewsletterLink(f.target_url)) return "Bitte einen gültigen Ziellink angeben.";
  if (!["JA", "NEIN", "BEANTRAGT"].includes(f.graphic_status)) return "Bitte Grafik vorhanden? auswählen.";
  if (f.graphic_status === "JA" && !validNewsletterLink(f.graphic_path_or_note)) return "Bitte einen gültigen Link im Feld Pfad zur Grafik angeben.";
  return null;
}
export const newsletterDate = (date?: string | null) => date ? date.split("-").reverse().join(".") : "";
export const newsletterPeriod = (from?: string | null, to?: string | null) => [newsletterDate(from), to && to !== from ? newsletterDate(to) : ""].filter(Boolean).join("–") || "–";
export const newsletterIssueTitle = (issue: Pick<NewsletterIssue, "name">) => issue.name;
export function orderedNewsletterItems(items: NewsletterItem[]) {
  return [...items].sort((a, b) => (b.end_date ?? b.start_date ?? "").localeCompare(a.end_date ?? a.start_date ?? "") || (b.created_at ?? "").localeCompare(a.created_at ?? "") || compareLabels(a.title, b.title));
}
export function issueSnapshots(issue: NewsletterIssue): NewsletterSnapshot[] {
  if (!Array.isArray(issue.snapshot)) throw new Error("Die Ausgabedaten sind nicht verfügbar.");
  return issue.snapshot.map((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value) || typeof value["title"] !== "string") throw new Error("Die Ausgabedaten sind nicht verfügbar.");
    return value as unknown as NewsletterSnapshot;
  });
}
import type { Database } from "@/integrations/supabase/types";
import { compareLabels } from "@/lib/sorting";
import type { Role } from "@/lib/hub";

export type NewsletterItem = Database["public"]["Tables"]["newsletter_items"]["Row"];
export type NewsletterIssue = Database["public"]["Tables"]["newsletter_issues"]["Row"];
export type NewsletterSnapshot = NewsletterItem & { responsible_person: string };
export type NewsletterDraft = Pick<NewsletterItem, "title" | "category" | "status" | "comments" | "start_date" | "end_date" | "start_time" | "end_time" | "location" | "additional_info" | "teaser_text" | "target_url" | "graphic_status" | "graphic_path_or_note">;
export const newsletterCategories = ["Information", "Netzwerk", "Wissensaufbau"];
export const newsletterStatuses = ["In Bearbeitung (TRAFO)", "Daten fehlen – siehe Kommentarfeld (TRAFO)", "Daten vollständig (TRAFO)", "An Kommunikation übergeben", "In Bearbeitung (Kommunikation)", "In Newsletter eingefügt"];
export const emptyNewsletter: NewsletterDraft = { title: "", category: "Information", status: "In Bearbeitung (TRAFO)", comments: "", start_date: null, end_date: null, start_time: null, end_time: null, location: "", additional_info: "", teaser_text: "", target_url: "", graphic_status: "NEIN", graphic_path_or_note: "" };
export const canCreateNewsletterIssue = (role?: Role) => role === "lead_admin";
export const wordCount = (text: string) => text.trim() ? text.trim().split(/\s+/u).length : 0;
export function validateNewsletter(f: NewsletterDraft) {
  if (!f.title.trim()) return "Bitte Titel / Veranstaltung angeben.";
  if (!newsletterCategories.includes(f.category)) return "Bitte eine Kategorie auswählen.";
  if (f.end_date && (!f.start_date || f.end_date < f.start_date)) return "Das Enddatum darf nicht vor dem Startdatum liegen.";
  if (f.target_url) { try { const u = new URL(f.target_url); if (!["https:", "http:"].includes(u.protocol)) return "Bitte einen gültigen Ziellink angeben."; } catch { return "Bitte einen gültigen Ziellink angeben."; } }
  return null;
}
export const newsletterDate = (date?: string | null) => date ? date.split("-").reverse().join(".") : "";
export const newsletterPeriod = (from?: string | null, to?: string | null) => [newsletterDate(from), to && to !== from ? newsletterDate(to) : ""].filter(Boolean).join("–") || "–";
export const newsletterIssueTitle = (issue: Pick<NewsletterIssue, "period_from" | "period_to">) => `Newsletterausgabe ${newsletterPeriod(issue.period_from, issue.period_to)}`;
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
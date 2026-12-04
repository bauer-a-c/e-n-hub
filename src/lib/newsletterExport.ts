import { download } from "@/lib/export";
import { exportMetadata } from "@/lib/exportMetadata";
import { newsletterCategories, newsletterIssueTitle, type NewsletterDraft, type NewsletterIssue } from "@/lib/newsletter";
import { compareLabels } from "@/lib/sorting";

const months = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
function longDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}. ${months[Number(month) - 1] ?? ""} ${year}`;
}
export function newsletterTextPeriod(from: string | null, to: string | null) {
  if (!from) return to ? longDate(to) : "";
  if (!to || from === to) return longDate(from);
  const [year, month, day] = from.split("-");
  const [endYear, endMonth, endDay] = to.split("-");
  if (year === endYear && month === endMonth) return `${Number(day)}.–${Number(endDay)}. ${months[Number(month) - 1] ?? ""} ${year}`;
  return `${longDate(from)}–${longDate(to)}`;
}
function compactTime(value: string | null) {
  if (!value) return "";
  const [hours, minutes] = value.split(":");
  return `${Number(hours)}${minutes && minutes !== "00" ? `:${minutes}` : ""}`;
}
export function newsletterTextDetails(item: NewsletterDraft) {
  const times = [compactTime(item.start_time), compactTime(item.end_time)].filter(Boolean).join(" bis ");
  return [newsletterTextPeriod(item.start_date, item.end_date), times ? `${times} Uhr` : "", item.location.trim(), item.additional_info.trim()].filter(Boolean).join(" | ");
}
export function orderedNewsletterTextItems(items: NewsletterDraft[]) {
  return [...items].sort((a, b) => (a.start_date ?? "9999-12-31").localeCompare(b.start_date ?? "9999-12-31") || (a.start_time ?? "24:00").localeCompare(b.start_time ?? "24:00") || compareLabels(a.title, b.title));
}
export function createNewsletterText(items: NewsletterDraft[], issue: Pick<NewsletterIssue, "name">, now = new Date()) {
  const sections = newsletterCategories.flatMap((category) => {
    const entries = orderedNewsletterTextItems(items.filter((item) => item.category === category));
    if (!entries.length) return [];
    const contributions = entries.map((item) => {
      const graphic = item.graphic_status === "JA" ? "Ja" : item.graphic_status === "NEIN" ? "Nein" : "Beantragt";
      return [item.title, newsletterTextDetails(item), item.teaser_text].filter(Boolean).join("\n\n") + `\n\nZiellink: ${item.target_url}\n\nGrafik: ${graphic}\nPfad: ${item.graphic_status === "JA" ? item.graphic_path_or_note.trim() : ""}\n\n-------------------------------------`;
    });
    return [`----------------\n${category.toLocaleUpperCase("de-DE")}\n----------------\n\n${contributions.join("\n\n")}`];
  });
  const meta = exportMetadata({ section: "Newsletter", description: newsletterIssueTitle(issue), filters: [], scope: `${items.length} Beiträge` }, now);
  return { text: sections.join("\n\n") + (sections.length ? "\n" : ""), filename: meta.filename.replace(/\.xlsx$/u, ".txt") };
}
export async function exportNewsletter(items: NewsletterDraft[], issue: NewsletterIssue) {
  const { text, filename } = createNewsletterText(items, issue);
  download(new Blob([text.replace(/\n/g, "\r\n")], { type: "text/plain;charset=utf-8" }), filename);
}

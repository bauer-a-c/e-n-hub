const german = new Intl.Collator("de", { sensitivity: "accent", numeric: true });

export const compareLabels = (a: string, b: string) => german.compare(a, b);

export function alphabetical<T>(items: readonly T[], label: (item: T) => string): T[] {
  return [...items].sort((a, b) => compareLabels(label(a), label(b)));
}

export function sortedOptions<T extends { value: string; label: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    const special = (value: string) => value === "" || value.startsWith("__");
    return Number(special(b.value)) - Number(special(a.value)) || compareLabels(a.label, b.label);
  });
}

export type ActivityDates = { date_to?: string | null; date_from?: string | null; visit_date?: string | null; report_date?: string | null };
export const activityEndDate = (row: ActivityDates): string => row.date_to || row.date_from || row.visit_date || row.report_date || "";

export function latestFirst<T>(items: readonly T[], date: (item: T) => string, label: (item: T) => string): T[] {
  return [...items].sort((a, b) => date(b).localeCompare(date(a)) || compareLabels(label(a), label(b)));
}
import { compareLabels } from "@/lib/sorting";

type Company = { id: string; name: string };
type Attendance = { company_id: string | null; no_company_type?: string | null };

/** Preserve source indices so sorted form rows still update the correct draft. */
export function alphabeticalAttendance<T extends Attendance>(rows: readonly T[], companies: readonly Company[]) {
  const names = new Map(companies.map((company) => [company.id, company.name]));
  const label = (row: T) => row.company_id
    ? names.get(row.company_id) ?? "Unternehmen"
    : row.no_company_type ? `Ohne Unternehmen (${row.no_company_type})` : "";
  return rows.map((row, index) => ({ row, index })).sort((a, b) => {
    const left = label(a.row), right = label(b.row);
    return Number(!left) - Number(!right) || compareLabels(left, right) || a.index - b.index;
  });
}
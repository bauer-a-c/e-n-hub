type Workshop = {
  kind: string;
  archived_at?: string | null;
  attendance?: readonly { company_id: string | null; attended: number }[];
};
type Company = { id: string; name: string; coop_agreement: boolean | null };

export function missingWorkshopAgreements<T extends Company>(workshop: Workshop, companies: readonly T[]): T[] {
  if (workshop.kind !== "workshop" || workshop.archived_at) return [];
  const participants = new Set((workshop.attendance ?? [])
    .filter((row) => row.attended > 0 && row.company_id)
    .map((row) => row.company_id));
  return companies.filter((company) => participants.has(company.id) && company.coop_agreement !== true);
}
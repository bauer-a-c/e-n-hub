export const NEW_COMPANY = "__new__";

/** Keep source-group indices stable even when an intermediate draft is skipped. */
export function importCreationPlan<T>(choices: string[], drafts: T[], skippedSteps: number[]) {
  const newGroups = choices.flatMap((choice, index) => choice === NEW_COMPANY ? [index] : []);
  return newGroups.flatMap((groupIndex, step) => {
    const draft = drafts[step];
    return draft !== undefined && !skippedSteps.includes(step) ? [{ groupIndex, draft }] : [];
  });
}

export function resolveImportedAttendance(
  groups: { registered: number }[],
  choices: string[],
  created: ReadonlyMap<number, string>,
  skippedSteps: number[],
) {
  const newGroups = choices.flatMap((choice, index) => choice === NEW_COMPANY ? [index] : []);
  const skippedGroups = new Set(skippedSteps.flatMap((step) => {
    const index = newGroups[step];
    return index === undefined ? [] : [index];
  }));
  const merged = new Map<string, number>();
  groups.forEach((group, index) => {
    if (skippedGroups.has(index)) return;
    const choice = choices[index];
    const id = choice === NEW_COMPANY ? created.get(index) : choice;
    if (!id) throw new Error("Die Unternehmenszuordnung ist unvollständig.");
    merged.set(id, (merged.get(id) ?? 0) + group.registered);
  });
  return [...merged].map(([company_id, registered]) => ({ company_id, registered }));
}
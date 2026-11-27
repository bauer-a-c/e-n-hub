/** Initial responsibility for a new activity: the signed-in person's own initials. */
export function initialActivityInitials(initials: string | null | undefined): string[] {
  const k = initials?.trim();
  return k ? [k] : [];
}

/** Adds initials (e.g. from a linked workshop) without duplicates, keeping existing order. */
export function mergeInitials(current: string[], extra: (string | null | undefined)[] | null | undefined): string[] {
  const out = [...current];
  for (const k of extra ?? []) if (k && !out.includes(k)) out.push(k);
  return out;
}

/** Initials still offered in the picker: active initials not yet selected. */
export function availableInitials(all: string[], selected: string[]): string[] {
  return all.filter((k) => !selected.includes(k));
}

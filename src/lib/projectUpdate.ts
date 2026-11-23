// New entries do not submit update notes; edits may set or clear the current note.
export function projectUpdateFields(id: string | null | undefined, note: string | null | undefined): { update_note?: string | null } {
  return id ? { update_note: note?.trim() || null } : {};
}
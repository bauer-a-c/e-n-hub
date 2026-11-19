export type Partner = { id: string; first_name: string; last_name: string; initials: string; org_id: string; responsibility: string; hub_role: string; image_url?: string };

export const isValidUrl = (s: string) => {
  try { const u = new URL(s.trim()); return (u.protocol === "http:" || u.protocol === "https:") && /^[^.\s]+(\.[^.\s]+)+$/.test(u.hostname); } catch { return false; }
};

/** German error messages; empty = valid. */
export function validatePartner(p: Partial<Partner>): string[] {
  const e: string[] = [];
  if (!p.first_name?.trim()) e.push("Vorname angeben.");
  if (!p.last_name?.trim()) e.push("Name angeben.");
  if (!p.initials) e.push("Kürzel wählen.");
  if (!p.org_id) e.push("Organisation wählen.");
  if (!p.responsibility?.trim()) e.push("Zuständigkeit angeben.");
  if (!p.hub_role?.trim()) e.push("Rolle im Hub angeben.");
  return e;
}

export const PARTNER_DESC_MAX = 500;
export type PartnerLink = { label: string; url: string };
export type Partner = { id: string; name: string; logo: string; description: string; role: string; links: PartnerLink[] };

export const isValidUrl = (s: string) => {
  try { const u = new URL(s.trim()); return (u.protocol === "http:" || u.protocol === "https:") && /^[^.\s]+(\.[^.\s]+)+$/.test(u.hostname); } catch { return false; }
};

/** German error messages; empty = valid. */
export function validatePartner(p: Partial<Partner>): string[] {
  const e: string[] = [];
  if (!p.name?.trim()) e.push("Name angeben.");
  if (!p.logo) e.push("Logo hochladen.");
  if (!p.description?.trim()) e.push("Kurzbeschreibung angeben.");
  else if (p.description.length > PARTNER_DESC_MAX) e.push(`Kurzbeschreibung höchstens ${PARTNER_DESC_MAX} Zeichen.`);
  if (!p.role?.trim()) e.push("Rolle im Projekt angeben.");
  (p.links ?? []).forEach((l, i) => {
    if (!l.label?.trim() && !l.url?.trim()) return;
    if (!l.label?.trim()) e.push(`Link ${i + 1}: Name des Links angeben.`);
    if (!isValidUrl(l.url ?? "")) e.push(`Link ${i + 1}: ungültige URL (z. B. https://beispiel.de).`);
  });
  return e;
}

export const PROFILE_CATEGORIES = ["Wissensaufbau", "Information", "Netzwerk"] as const;
export const PROFILE_FORMATS = ["Präsenz", "digital", "hybrid"] as const;
export const PROFILE_DESC_MAX = 300;

export type Profile = {
  id: string; category: string; name: string; description: string; partner_ids: string[];
  rhythm: string; format: string; target_group?: string; link?: string;
};

/** Returns a list of German error messages; empty = valid. */
export function validateProfile(p: Partial<Profile>): string[] {
  const e: string[] = [];
  if (!PROFILE_CATEGORIES.includes(p.category as any)) e.push("Kategorie wählen.");
  if (!p.name?.trim()) e.push("Name des Projektes angeben.");
  if (!p.description?.trim()) e.push("Kurzbeschreibung angeben.");
  else if (p.description.length > PROFILE_DESC_MAX) e.push(`Kurzbeschreibung höchstens ${PROFILE_DESC_MAX} Zeichen.`);
  if (!p.partner_ids?.length) e.push("Mindestens einen Partner wählen.");
  if (!p.rhythm?.trim()) e.push("Rhythmus / Anzahl der Durchläufe angeben.");
  if (!PROFILE_FORMATS.includes(p.format as any)) e.push("Durchführungsform wählen.");
  if (p.link?.trim() && !/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(p.link.trim())) e.push("Link muss mit http(s):// beginnen.");
  return e;
}

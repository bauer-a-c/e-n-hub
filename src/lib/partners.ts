import { compareLabels } from "@/lib/sorting";

export type Partner = { id: string; first_name: string; last_name: string; initials: string; org_id: string; responsibility: string; hub_role: string; image_url?: string; phone?: string; email?: string };

export function sortMembersByLastName(items: readonly Partner[]) {
  return [...items].sort((a, b) => compareLabels(a.last_name, b.last_name) || compareLabels(a.first_name, b.first_name));
}

export function groupPartnersByOrganization(items: readonly Partner[], orgs: readonly { id: string; name: string }[]) {
  const groups = new Map<string, { id: string; name: string; partners: Partner[] }>();
  for (const partner of items) {
    let group = groups.get(partner.org_id);
    if (!group) {
      group = { id: partner.org_id, name: orgs.find((org) => org.id === partner.org_id)?.name ?? "Ohne Organisation", partners: [] };
      groups.set(partner.org_id, group);
    }
    group.partners.push(partner);
  }
  return [...groups.values()].sort((a, b) => compareLabels(a.name, b.name)).map((group) => ({
    ...group,
    partners: sortMembersByLastName(group.partners),
  }));
}

/** Limits the organization sections to one organization; null keeps all of them. */
export function filterPartnerGroups<T extends { id: string }>(groups: readonly T[], orgId: string | null): T[] {
  return orgId ? groups.filter((group) => group.id === orgId) : [...groups];
}

export const isValidUrl = (s: string) => {
  try { const u = new URL(s.trim()); return (u.protocol === "http:" || u.protocol === "https:") && /^[^.\s]+(\.[^.\s]+)+$/.test(u.hostname); } catch { return false; }
};

/** E-Mail-Adresse: genau ein @, keine Leerzeichen, Domain mit Punkt. Leer = nicht ausgefüllt. */
export const isValidEmail = (s: string) => {
  const v = s.trim();
  return !v || /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(v);
};

/** Telefonnummer: Ziffern mit +, Leerzeichen, Bindestrich, Klammern oder Schrägstrich. Leer = nicht ausgefüllt. */
export const isValidPhone = (s: string) => {
  const v = s.trim();
  return !v || (/^\+?[0-9][0-9 ()/\-]{5,24}$/.test(v) && (v.match(/\d/g) ?? []).length >= 6);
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
  if (!isValidPhone(p.phone ?? "")) e.push("Telefonnummer ungültig (nur Ziffern, optional +, Leerzeichen oder Bindestrich).");
  if (!isValidEmail(p.email ?? "")) e.push("E-Mail-Adresse ungültig (z. B. name@organisation.de).");
  return e;
}

/** Projektbeirat: organisationsbezogene Mitgliedsdaten (ersetzt die früheren Personenfelder). */
export type AdvisoryMember = { id: string; organization: string; function: string; email?: string; phone?: string; industry: string; member_since: string; networks: string[]; remarks?: string };

export function sortAdvisoryMembers(items: readonly AdvisoryMember[]) {
  return [...items].sort((a, b) => compareLabels(a.organization, b.organization) || compareLabels(a.function, b.function));
}

/** Fügt einen Netzwerk-Eintrag hinzu; leer oder doppelt (ohne Groß-/Kleinschreibung) bleibt unverändert. */
export function addNetwork(list: readonly string[], value: string): string[] {
  const v = value.trim();
  if (!v || list.some((x) => x.toLowerCase() === v.toLowerCase())) return [...list];
  return [...list, v];
}

export function validateAdvisory(p: Partial<AdvisoryMember>): string[] {
  const e: string[] = [];
  if (!p.organization?.trim()) e.push("Organisation angeben.");
  if (!p.function?.trim()) e.push("Funktion angeben.");
  if (!p.industry) e.push("Branche wählen.");
  if (!p.member_since) e.push("Mitgliedschaft seit angeben.");
  if (!isValidPhone(p.phone ?? "")) e.push("Telefonnummer ungültig (nur Ziffern, optional +, Leerzeichen oder Bindestrich).");
  if (!isValidEmail(p.email ?? "")) e.push("E-Mail-Adresse ungültig (z. B. name@organisation.de).");
  return e;
}

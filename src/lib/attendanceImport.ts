/** Teilnehmerliste aus dem Eventmanager: nur Firma, PLZ, Ort, Einladungsstatus werden gelesen. Keine Personendaten. */
export const ATTENDANCE_COLUMNS = ["Firma", "PLZ", "Ort", "Einladungsstatus"] as const;
export const COMPANY_COLUMNS = ["Firma", "PLZ", "Ort"] as const;
export const REGISTERED_STATUS = "zugesagt";

type Co = { id: string; name: string; city?: string | null };
type Org = { name: string; code: string };
export type ListGroup = { name: string; plz: string; place: string; registered: number; matchId: string | null; suggestions: string[] };
export type ParseResult = { error: string | null; groups: ListGroup[]; skippedPartners: number; skippedStatus: number };

const LEGAL = /\b(gmbh|mbh|ag|kg|kgaa|ohg|gbr|ug|haftungsbeschränkt|e\.?\s?v|e\.?\s?k|se|co|und|&|inc|ltd)\b/g;
export const normName = (s?: string | null) => (s ?? "").toLowerCase().replace(/\./g, " ").replace(LEGAL, " ").replace(/[^a-z0-9äöüß]/g, "");

function cellText(v: any): string {
  if (v == null) return "";
  if (typeof v === "object" && !(v instanceof Date)) return String(v.text ?? v.result ?? (v.richText ? v.richText.map((r: any) => r.text).join("") : "")).trim();
  return String(v).trim();
}

function similar(a: string, b: string) {
  if (!a || !b) return false;
  if (a === b) return true;
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  return s.length >= 3 && l.includes(s);
}

export function isPartner(name: string, orgs: Org[]) {
  const n = normName(name);
  return !!n && orgs.some((o) => n === normName(o.name) || n === normName(o.code) || (normName(o.name).length >= 5 && n.includes(normName(o.name))));
}

/** raw: Zellenzeilen, erste Zeile = Überschriften. withStatus=false für den Unternehmensimport (zählt keine Teilnahmen). */
export function parseParticipantList(raw: any[][], orgs: Org[], companies: Co[], withStatus = true): ParseResult {
  const cols = withStatus ? ATTENDANCE_COLUMNS : COMPANY_COLUMNS;
  const head = (raw[0] ?? []).map(cellText);
  const idx = Object.fromEntries(cols.map((c) => [c, head.indexOf(c)])) as Record<string, number>;
  const missing = cols.filter((c) => idx[c]! < 0);
  const empty: ParseResult = { error: null, groups: [], skippedPartners: 0, skippedStatus: 0 };
  if (missing.length) return { ...empty, error: `In der Datei fehlen die Spalten: ${missing.join(", ")}. Bitte die unveränderte Excel-Datei aus dem Eventmanager verwenden.` };
  const map = new Map<string, ListGroup>(); let skippedPartners = 0, skippedStatus = 0;
  for (const cells of raw.slice(1)) {
    const get = (c: string) => cellText(cells?.[idx[c]!]);
    const name = get("Firma"); if (!name) continue;
    if (withStatus && get("Einladungsstatus") !== REGISTERED_STATUS) { skippedStatus++; continue; }
    if (isPartner(name, orgs)) { skippedPartners++; continue; }
    const plz = get("PLZ"), key = `${normName(name)}|${plz}`;
    const g = map.get(key);
    if (g) { g.registered++; continue; }
    const n = normName(name);
    const exact = companies.find((c) => normName(c.name) === n && (c.city ?? "") === plz);
    const sugg = exact ? [] : companies.filter((c) => similar(normName(c.name), n) && (!plz || !c.city || c.city === plz || normName(c.name) === n)).map((c) => c.id).slice(0, 5);
    map.set(key, { name, plz, place: get("Ort"), registered: 1, matchId: exact?.id ?? null, suggestions: sugg });
  }
  return { error: null, groups: [...map.values()], skippedPartners, skippedStatus };
}

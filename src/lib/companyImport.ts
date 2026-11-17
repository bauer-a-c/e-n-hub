// Pure parsing/validation for the company Excel import (tested).
export const COLUMNS = ["Name", "Postleitzahl", "Ort", "Website", "Wirtschaftszweig", "Organisationstyp", "Größe", "Kooperationsvereinbarung", "Kooperationsdatum", "Kooperationslink"] as const;
const KEY: Record<string, string> = { name: "name", ort: "place", postleitzahl: "city", plz: "city", website: "website", branche: "industry", wirtschaftszweig: "industry", organisationstyp: "org_type", größe: "size", groesse: "size", kooperationsvereinbarung: "coop_agreement", kooperationsdatum: "coop_date", kooperationslink: "coop_link" };

export const norm = (s?: string | null) => (s ?? "").toLowerCase().replace(/https?:\/\/|www\.|gmbh|ag|kg|&|co\.?|[^a-z0-9äöüß]/g, "");
export function isDupe(a: { name?: string | null; website?: string | null }, b: { name?: string | null; website?: string | null }) {
  const n = norm(a.name), m = norm(b.name);
  return (n.length > 2 && m.length > 0 && (m.includes(n) || n.includes(m))) || (!!a.website && !!b.website && norm(a.website) === norm(b.website));
}

export type Options = { industry: string[]; org_type: string[]; size: string[] };
export type ImportRow = { line: number; data: any; errors: string[]; dupes: string[] };

function cellText(v: any): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") return String(v.text ?? v.result ?? v.hyperlink ?? (v.richText ? v.richText.map((r: any) => r.text).join("") : ""));
  return String(v).trim();
}
export function parseBool(s: string) { return ["ja", "yes", "x", "1", "true", "wahr"].includes(s.trim().toLowerCase()); }
export function parseDate(s: string): string | null {
  if (!s) return null;
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); if (m) return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  return null;
}
const matchOpt = (v: string, opts: string[]) => opts.find((o) => o.toLowerCase() === v.toLowerCase()) ?? opts.find((o) => /^\d{2} – /.test(o) && o.slice(0, 2) === v.trim().padStart(2, "0").slice(0, 2) && /^\d{1,2}$/.test(v.trim()));

/** rows: raw cell arrays, first row = header. */
export function validateRows(raw: any[][], opts: Options, existing: { name: string; city?: string; website?: string | null; company_no?: string }[]): ImportRow[] {
  const [head = [], ...body] = raw;
  const map = head.map((h) => KEY[cellText(h).replace(/\*/g, "").trim().toLowerCase()]);
  const out: ImportRow[] = [];
  body.forEach((cells, i) => {
    const r: any = {};
    map.forEach((k, j) => { if (k) r[k] = cellText(cells[j]); });
    if (!Object.values(r).some(Boolean)) return;
    const errors: string[] = [];
    for (const [k, l] of [["name", "Name"], ["city", "Postleitzahl"], ["place", "Ort"], ["industry", "Wirtschaftszweig"], ["org_type", "Organisationstyp"], ["size", "Größe"]]) if (!r[k!]) errors.push(`${l} fehlt`);
    const data: any = { name: r.name ?? "", city: r.city ?? "", place: r.place ?? "", website: r.website || null, industry: r.industry ?? "", org_type: r.org_type ?? "", size: r.size ?? "",
      coop_agreement: parseBool(r.coop_agreement ?? ""), coop_date: null, coop_link: r.coop_link || null };
    for (const [k, l] of [["industry", "Wirtschaftszweig"], ["org_type", "Organisationstyp"], ["size", "Größe"]] as const) {
      if (!r[k]) continue; const m = matchOpt(r[k]!, opts[k]);
      if (m) data[k] = m; else errors.push(`${l} „${r[k]}“ nicht in Auswahlliste`);
    }
    if (r.coop_date) { const d = parseDate(r.coop_date); if (d) data.coop_date = d; else errors.push("Kooperationsdatum ungültig (TT.MM.JJJJ)"); }
    if (r.coop_link && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(r.coop_link)) errors.push("Kooperationslink ungültig");
    const dupes = existing.filter((e) => isDupe(data, e)).map((e) => `${e.name}${e.company_no ? ` (${e.company_no})` : ""}`);
    out.forEach((o) => { if (isDupe(data, o.data)) dupes.push(`Zeile ${o.line}: ${o.data.name}`); });
    out.push({ line: i + 2, data, errors, dupes });
  });
  return out;
}

import { useMemo, useState } from "react";
import { Columns3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TableCell, TableHead } from "@/components/ui/table";
import { LABELS } from "@/components/hub/ActivityDetail";
import { fmtDate } from "@/lib/hub";

const HIDDEN = /(^id$|_id$|^archived|^created_by$|^updated|attendance|_org$|_ids$|logo|image|^districts$)/;
const EXTRA_LABELS: Record<string, string> = { name: "Name", city: "Postleitzahl", place: "Ort", website: "Website", industry: "Wirtschaftszweig", org_type: "Organisationstyp", size: "Größe", status: "Status", coop_agreement: "Kooperation", company_no: "Unternehmens-ID", company_id: "Unternehmen", need: "Bedarfe", needs: "Bedarfe", follow_up_none: "Folgetermin: keine Angabe", coop_date: "Kooperation seit", coop_link: "Link Kooperationsvereinbarung", no_company_type: "Ohne Unternehmen", trigger_activity_type: "Auslösende Aktivität (Art)", organizer: "Veranstalter", contact_name: "Gesprächspartner", phone: "Telefon", email: "E-Mail" };
export const colLabel = (k: string) => LABELS[k] ?? EXTRA_LABELS[k] ?? k;

export function fmtValue(k: string, v: any): string {
  if (v === null || v === undefined || v === "") return "–";
  if (typeof v === "boolean") return v ? "ja" : "nein";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "–";
  if (/date|_at$/.test(k)) return fmtDate(String(v));
  return String(v);
}

/** Zusätzliche, frei wählbare Spalten aus allen gespeicherten Angaben der Zeilen. */
export function useExtraColumns(rows: any[], shown: string[], getRaw: (r: any) => any = (r) => r) {
  const [sel, setSel] = useState<string[]>([]);
  const keys = useMemo(() => {
    const s = new Set<string>();
    rows.forEach((r) => Object.keys(getRaw(r) ?? {}).forEach((k) => { if (!HIDDEN.test(k) && !shown.includes(k)) s.add(k); }));
    return [...s].sort((a, b) => colLabel(a).localeCompare(colLabel(b), "de"));
  }, [rows, shown.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const active = keys.filter((k) => sel.includes(k));
  const all = keys.length > 0 && active.length === keys.length;
  const toggle = (k: string) => setSel((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const controls = keys.length === 0 ? null : (
    <div className="no-print flex gap-2">
      <Popover>
        <PopoverTrigger asChild><Button variant="outline"><Columns3 className="mr-2 h-4 w-4" />Spalten{active.length ? ` (+${active.length})` : ""}</Button></PopoverTrigger>
        <PopoverContent align="end" className="max-h-96 w-72 overflow-y-auto">
          <p className="mb-2 text-xs text-muted-foreground">Weitere Spalten einblenden</p>
          {keys.map((k) => <label key={k} className="flex cursor-pointer items-center gap-2 py-1 text-sm"><Checkbox checked={sel.includes(k)} onCheckedChange={() => toggle(k)} />{colLabel(k)}</label>)}
        </PopoverContent>
      </Popover>
      <Button variant={all ? "default" : "outline"} onClick={() => setSel(all ? [] : keys)}>{all ? "Standardansicht" : "Alle Eingaben"}</Button>
    </div>
  );
  const heads = active.map((k) => <TableHead key={`x-${k}`} className="whitespace-nowrap">{colLabel(k)}</TableHead>);
  const cells = (r: any) => active.map((k) => <TableCell key={`x-${k}`} className="max-w-xs text-xs">{fmtValue(k, getRaw(r)?.[k])}</TableCell>);
  const exportRow = (r: any) => Object.fromEntries(active.map((k) => [colLabel(k), fmtValue(k, getRaw(r)?.[k])]));
  return { controls, heads, cells, exportRow };
}

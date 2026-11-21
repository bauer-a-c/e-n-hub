import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCompanies, useOptions } from "@/lib/hub";
import { download } from "@/lib/export";
import { useWz } from "@/lib/useWz";
import { COLUMNS, validateRows, type ImportRow } from "@/lib/companyImport";

export function CompanyImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const { data: companies = [] } = useCompanies();
  const { options: industries } = useWz();
  const opts = { industry: industries, org_type: useOptions("org_type"), size: useOptions("size") };
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [force, setForce] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setRows([]); setForce(new Set()); } }, [open]);

  async function template() {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Unternehmen");
    ws.addRow(COLUMNS.map((c) => (["Name", "Postleitzahl", "Ort", "Wirtschaftszweig", "Organisationstyp", "Größe"].includes(c) ? `${c}*` : c)));
    ws.getRow(1).font = { bold: true }; ws.columns.forEach((c) => (c.width = 22));
    const v = wb.addWorksheet("Gültige Werte");
    v.addRow(["Wirtschaftszweig", "Organisationstyp", "Größe", "Kooperationsvereinbarung"]); v.getRow(1).font = { bold: true };
    const n = Math.max(opts.industry.length, opts.org_type.length, opts.size.length, 2);
    for (let i = 0; i < n; i++) v.addRow([opts.industry[i] ?? "", opts.org_type[i] ?? "", opts.size[i] ?? "", ["ja", "nein"][i] ?? ""]);
    v.columns.forEach((c) => (c.width = 28));
    const lists: [string, string, number][] = [["E", "A", opts.industry.length], ["F", "B", opts.org_type.length], ["G", "C", opts.size.length], ["H", "D", 2]];
    for (const [col, src, len] of lists) {
      if (!len) continue;
      for (let r = 2; r <= 500; r++) ws.getCell(`${col}${r}`).dataValidation = { type: "list", allowBlank: true, formulae: [`'Gültige Werte'!$${src}$2:$${src}$${len + 1}`], showErrorMessage: true, errorTitle: "Ungültiger Wert", error: "Bitte einen Wert aus der Liste wählen." };
    }
    for (let r = 2; r <= 500; r++) ws.getCell(`I${r}`).numFmt = "dd.mm.yyyy";
    download(new Blob([await wb.xlsx.writeBuffer()]), "Unternehmens-Importvorlage.xlsx");
  }

  async function onFile(file?: File) {
    if (!file) return;
    try {
      const ExcelJS = (await import("exceljs")).default;
      const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
      const ws = wb.worksheets[0]; if (!ws) throw new Error("Keine Tabelle gefunden.");
      const raw: any[][] = [];
      ws.eachRow({ includeEmpty: false }, (r) => { raw.push((r.values as any[]).slice(1)); });
      const res = validateRows(raw, opts, companies);
      if (!res.length) toast.error("Keine Datenzeilen gefunden."); setRows(res); setForce(new Set());
    } catch (e: any) { toast.error(`Datei konnte nicht gelesen werden: ${e.message}`); }
  }

  const willImport = rows.filter((r) => !r.errors.length && (!r.dupes.length || force.has(r.line)));
  const bad = rows.filter((r) => r.errors.length).length;

  async function run() {
    setBusy(true);
    let ok = 0;
    for (let i = 0; i < willImport.length; i += 100) {
      const { error } = await supabase.from("companies").insert(willImport.slice(i, i + 100).map((r) => r.data as any));
      if (error) { toast.error(`Fehler nach ${ok} Unternehmen: ${error.message}`); break; }
      ok += Math.min(100, willImport.length - i);
    }
    setBusy(false);
    qc.invalidateQueries({ queryKey: ["companies"] });
    if (ok) { toast.success(`${ok} Unternehmen angelegt (Status „ungeprüft“).`); onOpenChange(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl">
        <DialogHeader><DialogTitle>Unternehmen aus Excel importieren</DialogTitle></DialogHeader>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={template}>Vorlage herunterladen</Button>
          <Input type="file" accept=".xlsx" className="w-80" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {rows.length > 0 && <>
          <p className="text-sm"><strong>{willImport.length}</strong> werden angelegt, <strong>{rows.length - willImport.length - bad}</strong> übersprungen (Dublette), <strong>{bad}</strong> fehlerhaft.</p>
          <div className="max-h-[50vh] overflow-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Zeile</TableHead><TableHead>Name</TableHead><TableHead>PLZ</TableHead><TableHead>Branche</TableHead><TableHead>Typ</TableHead><TableHead>Größe</TableHead><TableHead>Hinweise</TableHead><TableHead>Trotzdem anlegen</TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((r) => (
                <TableRow key={r.line} className={r.errors.length ? "bg-destructive/10" : r.dupes.length ? "bg-accent" : ""}>
                  <TableCell>{r.line}</TableCell><TableCell>{r.data.name}</TableCell><TableCell>{r.data.city}</TableCell>
                  <TableCell>{r.data.industry}</TableCell><TableCell>{r.data.org_type}</TableCell><TableCell>{r.data.size}</TableCell>
                  <TableCell className="text-xs">
                    {r.errors.map((e) => <div key={e} className="text-destructive">{e}</div>)}
                    {r.dupes.length > 0 && <div>Mögliche Dublette: {r.dupes.join("; ")}</div>}
                    {!r.errors.length && !r.dupes.length && "ok"}
                  </TableCell>
                  <TableCell>{!r.errors.length && r.dupes.length > 0 && <Checkbox checked={force.has(r.line)} onCheckedChange={(c) => setForce((s) => { const n = new Set(s); c ? n.add(r.line) : n.delete(r.line); return n; })} />}</TableCell>
                </TableRow>))}
              </TableBody>
            </Table>
          </div>
        </>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Abbrechen</Button>
          <Button disabled={!willImport.length || busy} onClick={run}>{busy ? "Importiere…" : `${willImport.length} Unternehmen importieren`}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

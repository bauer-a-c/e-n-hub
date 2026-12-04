import { useEffect, useMemo, useState } from "react";
import { WzSelect } from "@/components/hub/WzSelect";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Field, OptionSelect } from "@/components/hub/Fields";
import { useCompanies, useOptions, useOrgs } from "@/lib/hub";
import { useWz } from "@/lib/useWz";
import { wzSection } from "@/lib/wz";
import { normName, parseParticipantList, ATTENDANCE_COLUMNS, COMPANY_COLUMNS, type ListGroup } from "@/lib/attendanceImport";
import { SkipForward } from "lucide-react";
import { importCreationPlan, NEW_COMPANY, resolveImportedAttendance } from "@/lib/companyImportSelection";

export type UploadedAttendance = { company_id: string; registered: number };
type Draft = { name: string; city: string; place: string; industry: string; size: string; org_type: string };
const NEW = NEW_COMPANY;

/** Gemeinsamer Ablauf für Teilnahme-Tabelle (mode "attendance") und Reiter Unternehmen (mode "companies"). Die Datei wird nur im Browser gelesen. */
export function ParticipantListUpload({ open, onOpenChange, mode, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; mode: "attendance" | "companies"; onDone?: (rows: UploadedAttendance[]) => void }) {
  const qc = useQueryClient(); const orgs = useOrgs(); const { data: companies = [] } = useCompanies();
  const { options: industries } = useWz(); const sizes = useOptions("size"), types = useOptions("org_type");
  const withStatus = mode === "attendance";
  const [groups, setGroups] = useState<ListGroup[] | null>(null); const [info, setInfo] = useState({ partners: 0, status: 0 });
  const [choice, setChoice] = useState<string[]>([]);
  const [step, setStep] = useState<number | null>(null); const [drafts, setDrafts] = useState<Draft[]>([]); const [busy, setBusy] = useState(false);
  const [skippedSteps, setSkippedSteps] = useState<number[]>([]);
  useEffect(() => { if (open) { setGroups(null); setChoice([]); setStep(null); setDrafts([]); setSkippedSteps([]); } }, [open]);
  const coName = (id: string) => { const c = companies.find((x) => x.id === id); return c ? `${c.name} (${c.city}, ${c.company_no})` : ""; };
  const newIdx = useMemo(() => choice.map((c, i) => (c === NEW ? i : -1)).filter((i) => i >= 0), [choice]);

  async function read(file: File) {
    try {
      const ExcelJS = (await import("exceljs")).default; const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await file.arrayBuffer());
      const ws = wb.worksheets[0]; const raw: any[][] = [];
      ws?.eachRow({ includeEmpty: false }, (r) => { raw.push((r.values as any[]).slice(1)); });
      const res = parseParticipantList(raw, orgs, companies, withStatus);
      if (res.error) return void toast.error(res.error);
      if (!res.groups.length) return void toast.error(withStatus ? "Keine Zeilen mit Einladungsstatus „zugesagt“ gefunden." : "Keine Unternehmen in der Datei gefunden.");
      setGroups(res.groups); setInfo({ partners: res.skippedPartners, status: res.skippedStatus });
      setChoice(res.groups.map((g) => g.matchId ?? (g.suggestions.length ? "" : NEW)));
    } catch { toast.error("Die Datei konnte nicht gelesen werden. Bitte eine Excel-Datei (.xlsx) wählen."); }
  }

  function startNew() {
    if (choice.some((c) => !c)) return void toast.error("Bitte bei allen unsicheren Treffern ein Unternehmen wählen oder „Neu anlegen“.");
    if (!newIdx.length) return void finish([], []);
    if (!groups) return;
    setDrafts(newIdx.flatMap((i) => {
      const group = groups[i];
      return group ? [{ name: group.name, city: group.plz, place: group.place, industry: "", size: "", org_type: "" }] : [];
    }));
    setStep(0);
    setSkippedSteps([]);
  }

  async function next(skip = false) {
    if (step === null) return;
    const draft = drafts[step];
    if (!draft) return;
    if (!skip) {
      if (!draft.name.trim() || !draft.place.trim() || !draft.industry || !draft.size || !draft.org_type) return void toast.error("Bitte alle Pflichtfelder ausfüllen.");
      if (!/^\d{5}$/.test(draft.city.trim())) return void toast.error("Bitte eine gültige fünfstellige Postleitzahl angeben.");
    }
    const skipped = [...skippedSteps.filter((index) => index !== step), ...(skip ? [step] : [])];
    setSkippedSteps(skipped);
    if (step < drafts.length - 1) return setStep(step + 1);
    await finish(drafts, skipped);
  }

  async function finish(all: Draft[], skipped: number[]) {
    if (!groups) return;
    setBusy(true);
    try {
      const plan = importCreationPlan(choice, all, skipped).map((entry) => ({ ...entry, id: crypto.randomUUID() }));
      const resolved = resolveImportedAttendance(groups, choice, new Map(plan.map((entry) => [entry.groupIndex, entry.id])), skipped);
      if (plan.length) {
        const { error } = await supabase.from("companies").insert(plan.map(({ id, draft }) => ({ id, name: draft.name.trim(), city: draft.city.trim(), place: draft.place.trim(), industry: draft.industry, size: draft.size, org_type: draft.org_type })));
        if (error) throw error;
        qc.invalidateQueries({ queryKey: ["companies"] });
      }
      const skipNotice = skipped.length ? ` ${skipped.length} Unternehmen übersprungen und nicht gezählt${withStatus ? " (einschließlich ihrer Teilnahmen)" : ""}.` : "";
      if (withStatus) {
        onDone?.(resolved);
        toast.success(`Teilnehmerliste übernommen${plan.length ? `, ${plan.length} Unternehmen neu angelegt (ungeprüft)` : ""}.${skipNotice}`);
      } else {
        const existing = choice.filter((value) => value !== NEW).length;
        toast.success(`${plan.length} Unternehmen neu angelegt (ungeprüft). ${existing} waren bereits vorhanden.${skipNotice}`);
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Der Import konnte nicht abgeschlossen werden.");
    } finally {
      setBusy(false);
    }
  }

  const d = step !== null ? drafts[step] : null;
  const setD = (k: keyof Draft) => (v: string) => setDrafts(drafts.map((x, i) => (i === step ? { ...x, [k]: v } : x)));
  const dupes = d ? companies.filter((c) => c.city === d.city.trim() && (() => { const a = normName(c.name), b = normName(d.name); return a.length > 2 && b.length > 2 && (a.includes(b) || b.includes(a)); })()).slice(0, 3) : [];

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        {d && step !== null ? <>
          <DialogHeader><DialogTitle>Neues Unternehmen {step + 1} von {drafts.length}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Bitte ergänzen. Gespeichert wird erst nach dem letzten Unternehmen – bei Abbruch wird nichts gespeichert{withStatus ? ", auch keine Teilnahme" : ""}.</p>
          <div key={step} className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><Field label="Name" required><Input value={d.name} onChange={(e) => setD("name")(e.target.value)} /></Field></div>
            <Field label="Postleitzahl" required><Input inputMode="numeric" maxLength={5} value={d.city} onChange={(e) => setD("city")(e.target.value)} /></Field>
            <Field label="Ort" required><Input value={d.place} onChange={(e) => setD("place")(e.target.value)} /></Field>
            <div className="col-span-2"><Field label="Wirtschaftszweig (WZ 2025)" required><WzSelect value={d.industry} onChange={setD("industry")} options={industries} />{d.industry && <p className="mt-1 text-xs text-muted-foreground">Abschnitt: {wzSection(d.industry)}</p>}</Field></div>
            <Field label="Größe (KMU)" required><OptionSelect value={d.size} onChange={setD("size")} options={sizes} /></Field>
            <Field label="Organisationstyp" required><OptionSelect value={d.org_type} onChange={setD("org_type")} options={types} /></Field>
          </div>
          {dupes.length > 0 && <div className="rounded-sm border border-primary/40 bg-accent p-3 text-sm text-accent-foreground"><strong>Mögliche Dublette:</strong> {dupes.map((c) => `${c.name} (${c.city}, ${c.company_no})`).join(" · ")}</div>}
          <p role="note" className="text-sm text-muted-foreground">Beim Überspringen wird dieses Unternehmen nicht angelegt und nicht gezählt{withStatus ? "; seine Teilnahmen werden ebenfalls nicht übernommen" : ""}.</p>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Abbrechen</Button>
            {step > 0 && <Button variant="outline" disabled={busy} onClick={() => setStep(step - 1)}>Zurück</Button>}
            <Button variant="outline" disabled={busy} onClick={() => next(true)}><SkipForward className="mr-2 h-4 w-4" />Überspringen</Button>
            <Button disabled={busy} onClick={() => next()}>{step < drafts.length - 1 ? "Speichern und weiter" : "Speichern und abschließen"}</Button></DialogFooter>
        </> : <>
          <DialogHeader><DialogTitle>{withStatus ? "Teilnahmen erfassen" : "Excel importieren"}</DialogTitle></DialogHeader>
          {!groups ? <div className="space-y-3">
            {withStatus && <aside aria-label="Hinweis vor dem Import" className="rounded-sm border border-primary/40 bg-accent p-3 text-sm text-accent-foreground">
              <strong>Hinweis vor dem Import:</strong> Bitte ergänzen Sie Teilnehmende, die ohne Anmeldung erschienen sind, vor dem Import in der Anmeldeliste mit dem Einladungsstatus „zugesagt“, damit sie korrekt erfasst werden.
            </aside>}
            <p className="text-sm text-muted-foreground">{withStatus ? "Bitte die unveränderte Excel-Datei aus dem Eventmanager wählen." : "Excel-Liste mit Unternehmen wählen."} Gelesen werden nur die Spalten {(withStatus ? ATTENDANCE_COLUMNS : COMPANY_COLUMNS).join(", ")}{withStatus ? "; nur „zugesagt“ zählt als angemeldet" : ""}. Die Datei, Namen und E-Mail-Adressen werden nicht gespeichert.</p>
            <Input type="file" accept=".xlsx" onChange={(e) => { const file = e.target.files?.[0]; if (file) void read(file); e.target.value = ""; }} />
          </div> : <div className="space-y-3">
            <div className="rounded-sm bg-muted p-3 text-sm">{groups.length} Unternehmen erkannt{withStatus && ` · ${groups.reduce((s, g) => s + g.registered, 0)} Anmeldungen („zugesagt“)`}{info.partners > 0 && ` · ${info.partners} Zeile${info.partners === 1 ? "" : "n"} von Projektpartnern ausgelassen`}{withStatus && info.status > 0 && ` · ${info.status} Zeile${info.status === 1 ? "" : "n"} ohne Zusage nicht gezählt`}</div>
            <Table><TableHeader><TableRow><TableHead>Firma</TableHead><TableHead>PLZ</TableHead><TableHead>Ort</TableHead>{withStatus && <TableHead className="text-right">Angemeldet</TableHead>}<TableHead className="w-2/5">Zuordnung</TableHead></TableRow></TableHeader>
              <TableBody>{groups.map((g, i) => <TableRow key={i}><TableCell>{g.name}</TableCell><TableCell>{g.plz}</TableCell><TableCell>{g.place}</TableCell>{withStatus && <TableCell className="text-right">{g.registered}</TableCell>}
                <TableCell>{g.matchId ? <span className="text-sm">✓ {coName(g.matchId)}</span> : <OptionSelect value={choice[i]} placeholder="Treffer wählen …" onChange={(v) => setChoice(choice.map((c, j) => (j === i ? v : c)))} options={[...g.suggestions.map((id) => ({ value: id, label: coName(id) })), { value: NEW, label: "Neu anlegen" }]} />}</TableCell></TableRow>)}</TableBody></Table>
            <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Abbrechen</Button><Button disabled={busy} onClick={startNew}>{newIdx.length ? `Weiter (${newIdx.length} neu anlegen)` : withStatus ? "Übernehmen" : "Abschließen"}</Button></DialogFooter>
          </div>}
        </>}
      </DialogContent>
    </Dialog>
  );
}

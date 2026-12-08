import { Plus, Trash2 } from "lucide-react";
import { EVENT_TYPES, billingTotal, fmtEuro, sectionTotal, type Billing, type BillingRow } from "@/lib/billing";
import { Field, OptionSelect } from "@/components/hub/Fields";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export function BillingForm({ value: b, onChange, suppliers = [] }: { value: Billing; onChange: (b: Billing) => void; suppliers?: string[] }) {
  const set = <K extends keyof Billing>(k: K, v: Billing[K]) => onChange({ ...b, [k]: v });
  const setRow = (si: number, ri: number, patch: Partial<BillingRow>) => onChange({ ...b, sections: b.sections.map((s, i) => i !== si ? s : { ...s, rows: s.rows.map((r, j) => j === ri ? { ...r, ...patch } : r) }) });
  const addRow = (si: number) => onChange({ ...b, sections: b.sections.map((s, i) => i !== si ? s : { ...s, rows: [...s.rows, { label: s.key === "catering" ? "Essen" : "", position: s.key === "catering" ? "F835 lfd. Nr. 5" : "-", cost: "", receipt: "", ...(s.key === "catering" ? { firma: "" } : {}) }] }) });
  const delRow = (si: number, ri: number) => onChange({ ...b, sections: b.sections.map((s, i) => i !== si ? s : { ...s, rows: s.rows.filter((_, j) => j !== ri) }) });
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Name der Veranstaltung"><Input value={b.event_name} onChange={(e) => set("event_name", e.target.value)} /></Field></div>
        <div className="sm:col-span-2"><Field label="Veranstaltungsart"><OptionSelect value={b.event_type || undefined} onChange={(v) => set("event_type", v)} options={EVENT_TYPES} /></Field></div>
        <Field label="Kostenstelle"><Input value={b.cost_center} onChange={(e) => set("cost_center", e.target.value)} /></Field>
        <Field label="Arbeitgeber"><Input value={b.employer} onChange={(e) => set("employer", e.target.value)} /></Field>
        <Field label="Datum"><Input value={b.date} onChange={(e) => set("date", e.target.value)} /></Field>
        <Field label="Uhrzeit"><Input placeholder="z. B. 14:00 – 17:00 Uhr" value={b.time} onChange={(e) => set("time", e.target.value)} /></Field>
        <Field label="Veranstaltungsort"><Input value={b.venue} onChange={(e) => set("venue", e.target.value)} /></Field>
        <Field label="Interne Zuständigkeit (Kürzel)"><Input value={b.initials} onChange={(e) => set("initials", e.target.value)} /></Field>
      </div>
      <datalist id="billing-suppliers">{suppliers.map((s) => <option key={s} value={s} />)}</datalist>
      {b.sections.map((s, si) => (
        <div key={s.key} className="rounded-md border">
          <div className="flex items-center justify-between bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground"><span>{s.title}</span><span>{fmtEuro(sectionTotal(s))}</span></div>
          <div className="space-y-2 p-2">
            <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_7rem_6rem_2rem] gap-2 px-1 text-xs text-muted-foreground sm:grid"><span>Position{s.key === "catering" ? " / Firma" : ""}</span><span>Auftragspositions-Nr.</span><span>Kosten (€)</span><span>Beleg</span><span /></div>
            {s.rows.map((r, ri) => (
              <div key={ri} className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_7rem_6rem_2rem]">
                <div className="col-span-2 flex gap-2 sm:col-span-1">
                  <Input aria-label={`${s.title} Position ${ri + 1}`} value={r.label} onChange={(e) => setRow(si, ri, { label: e.target.value })} className={r.firma !== undefined ? "w-24 shrink-0" : ""} />
                  {r.firma !== undefined && <Input aria-label={`Bewirtung Firma ${ri + 1}`} list="billing-suppliers" placeholder="Firma" value={r.firma} onChange={(e) => setRow(si, ri, { firma: e.target.value })} />}
                </div>
                <Input aria-label={`${s.title} Auftragspositions-Nr. ${ri + 1}`} value={r.position} onChange={(e) => setRow(si, ri, { position: e.target.value })} />
                <Input aria-label={`${s.title} Kosten ${ri + 1}`} inputMode="decimal" placeholder="0,00" value={r.cost} onChange={(e) => setRow(si, ri, { cost: e.target.value })} />
                <Input aria-label={`${s.title} Beleg ${ri + 1}`} placeholder="Nr." value={r.receipt} onChange={(e) => setRow(si, ri, { receipt: e.target.value })} />
                <Button type="button" size="icon" variant="ghost" aria-label="Zeile entfernen" onClick={() => delRow(si, ri)}><Trash2 className="h-4 w-4" /></Button>
              </div>))}
            <Button type="button" size="sm" variant="ghost" onClick={() => addRow(si)}><Plus className="mr-1 h-4 w-4" />Zeile</Button>
          </div>
        </div>))}
      <div className="flex items-center justify-between rounded-md bg-muted px-3 py-2 font-semibold"><span>Gesamtbetrag</span><span>{fmtEuro(billingTotal(b))}</span></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Reisekostenabrechnung wird eingereicht durch (Kürzel)"><Input value={b.travel_initials} onChange={(e) => set("travel_initials", e.target.value)} /></Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><Checkbox checked={b.lists_attached} onCheckedChange={(v) => set("lists_attached", v === true)} />Teilnehmerliste(n) intern / extern beigefügt</label>
      </div>
    </div>
  );
}

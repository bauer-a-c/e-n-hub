import { useMemo, useState } from "react";
import { activityEndDate, latestFirst } from "@/lib/sorting";
import { Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { fmtDate, useOrgs } from "@/lib/hub";
import { partnersOf, inFilter, noShows, type Filter } from "@/lib/kpi";
import { sums, byCompany, byOffer, quote, type AttRow } from "@/lib/attendanceStats";
import { WZ_DIVISIONS } from "@/lib/wz";
import { useWz } from "@/lib/useWz";
import { exportExcel, periodFilters } from "@/lib/export";
import { OptionSelect } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type AttFilter = { art: string; cat: string; topic: string; company: string; wz: string; plz: string; onlyNs: boolean; minPct: string; view: "row" | "company" | "offer" };
export const emptyAttFilter: AttFilter = { art: "__all", cat: "__all", topic: "__all", company: "__all", wz: "__all", plz: "", onlyNs: false, minPct: "", view: "row" };

const pctTxt = (p: number | null) => (p == null ? "–" : `${p.toLocaleString("de-DE")} %`);
const wzLabel = (code: string) => { const d = WZ_DIVISIONS.find((x) => x.code === code); return d ? `${d.code} – ${d.title}` : code; };
const wzCode = (s?: string | null) => (s ?? "").match(/^\d{2}/)?.[0] ?? "";

export function AttendanceTab({ data, f, af, setAf, onOpen }: { data: any; f: Filter; af: AttFilter; setAf: (a: AttFilter) => void; onOpen: (e: any) => void }) {
  const orgs = useOrgs();
  const set = (p: Partial<AttFilter>) => setAf({ ...af, ...p });
  const events = useMemo(() => (data?.events ?? []).filter((e: any) => e.kind === "workshop" || e.event_mode !== "passiv"), [data]);
  const base = useMemo((): (AttRow & { ev: any; comp: any })[] => {
    const comp = new Map<string, any>((data?.companies ?? []).map((c: any) => [c.id, c]));
    const ev = new Map<string, any>(events.map((e: any) => [e.id, e]));
    return ((data?.attendance ?? []) as any[]).filter((a: any) => ev.has(a.event_id) && !a.archived_at).map((a: any) => {
      const e = ev.get(a.event_id); const c = a.company_id ? comp.get(a.company_id) : null;
      return { companyId: a.company_id, companyName: c?.name ?? (a.no_company_type ? `Ohne Unternehmen (${a.no_company_type})` : "Ohne Unternehmen"), companyNo: c?.company_no ?? "", eventId: e.id, title: e.title, art: e.kind === "workshop" ? "Workshop" : "Aktive Veranstaltung", date: e.date_from, registered: a.registered || 0, attended: a.attended || 0, ev: e, comp: c } as AttRow & { ev: any; comp: any };
    });
  }, [data, events]);
  const uniq = (xs: (string | null | undefined)[]) => [...new Set(xs.filter(Boolean) as string[])].sort();
  const cats = uniq(events.map((e: any) => e.format)); const topics = uniq(events.map((e: any) => e.topic));
  const companies = [...new Map(base.filter((r) => r.companyId).map((r) => [r.companyId!, r.companyName])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const { divisions } = useWz();
  const wzs = divisions.map((d) => d.code);
  const min = af.minPct === "" ? null : Number(af.minPct.replace(",", "."));

  const filtered = base.filter((r) => inFilter(r.date, partnersOf(r.ev), f)
    && (af.art === "__all" || r.art === af.art) && (af.cat === "__all" || r.ev.format === af.cat) && (af.topic === "__all" || r.ev.topic === af.topic)
    && (af.company === "__all" || r.companyId === af.company) && (af.wz === "__all" || wzCode(r.comp?.industry) === af.wz)
    && (!af.plz.trim() || String(r.comp?.city ?? "").startsWith(af.plz.trim())));
  const keep = (x: { noShows: number; pct: number | null }) => (!af.onlyNs || x.noShows > 0) && (min == null || isNaN(min) || (x.pct ?? 0) >= min);
  const rowView = latestFirst(filtered.map((r) => ({ ...r, noShows: noShows(r.registered, r.attended), pct: quote(noShows(r.registered, r.attended), r.registered) })).filter(keep), (r) => activityEndDate(r.ev), (r) => r.companyName);
  const lastDate = (rows: typeof filtered) => rows.reduce((last, r) => { const date = activityEndDate(r.ev); return date > last ? date : last; }, "");
  const compView = latestFirst(byCompany(filtered).filter(keep), (company) => lastDate(filtered.filter((r) => r.companyId === company.companyId && r.companyName === company.companyName)), (r) => r.companyName);
  const offerView = latestFirst(byOffer(filtered).filter(keep), (offer) => lastDate(filtered.filter((r) => r.title.trim().toLowerCase() === offer.title.trim().toLowerCase())), (r) => r.title);
  const shown = af.view === "row" ? rowView : af.view === "company" ? compView : offerView;
  const tot = (() => { const reg = shown.reduce((a, x: any) => a + x.registered, 0); const ns = shown.reduce((a, x: any) => a + x.noShows, 0); return { registered: reg, attended: shown.reduce((a, x: any) => a + x.attended, 0), noShows: ns, pct: quote(ns, reg) }; })();

  const firm = (id: string | null, name: string) => id ? <Link to="/firmen/$id" params={{ id }} className="text-primary hover:underline">{name}</Link> : <span>{name}</span>;
  const nums = (x: any) => <><TableCell className="text-right">{x.registered}</TableCell><TableCell className="text-right">{x.attended}</TableCell><TableCell className="text-right font-semibold text-primary">{x.noShows}</TableCell><TableCell className="text-right">{pctTxt(x.pct)}</TableCell></>;
  const numHeads = <><TableHead className="text-right">Angemeldet</TableHead><TableHead className="text-right">Erschienen</TableHead><TableHead className="text-right">No-Shows</TableHead><TableHead className="text-right">Quote</TableHead></>;
  const n = (x: any) => ({ Angemeldet: x.registered, Erschienen: x.attended, "No-Shows": x.noShows, "No-Show-Quote (%)": x.pct ?? "" });

  const doExport = () => {
    const name = af.view === "row" ? "Je Unternehmen und Aktivität" : af.view === "company" ? "Je Unternehmen" : "Je Angebot";
    const rows = af.view === "row" ? rowView.map((r) => ({ Unternehmen: r.companyName, "Unternehmens-ID": r.companyNo, Aktivität: r.title, Art: r.art, Datum: fmtDate(r.date), ...n(r) }))
      : af.view === "company" ? compView.map((r) => ({ Unternehmen: r.companyName, "Unternehmens-ID": r.companyNo, Aktivitäten: r.activities, ...n(r) }))
      : offerView.map((r) => ({ Angebot: r.title, Art: r.art, Durchführungen: r.runs, ...n(r) }));
    exportExcel({ section: "Teilnahmen", description: af.view === "row" ? name : `Auswertung ${name.toLowerCase()}`, scope: "Teilnahmen an Workshops und aktiven Veranstaltungen; No-Show-Filter auf die gewählte Darstellung angewendet", filters: [
      ...periodFilters(f, orgs), { label: "Art", value: af.art }, { label: "Kategorie", value: af.cat }, { label: "Thema", value: af.topic },
      { label: "Unternehmen", value: af.company === "__all" ? "" : companies.find(([id]) => id === af.company)?.[1] ?? "Ausgewähltes Unternehmen" },
      { label: "WZ", value: af.wz }, { label: "PLZ beginnt mit", value: af.plz.trim() }, { label: "Nur Zeilen mit No-Shows", value: af.onlyNs ? "ja" : "" },
      { label: "No-Show-Quote ab", value: min != null && Number.isFinite(min) ? `${min.toLocaleString("de-DE")} %` : "" },
    ] }, [{ name, rows }]);
  };

  const Card = ({ label, value, red }: { label: string; value: string | number; red?: boolean }) => (
    <div className="rounded-sm border bg-card p-4"><div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div><div className={`mt-1 text-3xl font-light ${red ? "text-primary" : ""}`}>{value}</div></div>);

  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-end gap-3 rounded-sm bg-muted p-4 text-sm">
        <div className="w-48">Art<OptionSelect value={af.art} onChange={(v) => set({ art: v })} options={[{ value: "__all", label: "Alle" }, { value: "Workshop", label: "Workshop" }, { value: "Aktive Veranstaltung", label: "Aktive Veranstaltung" }]} /></div>
        <div className="w-48">Kategorie<OptionSelect value={af.cat} onChange={(v) => set({ cat: v })} options={[{ value: "__all", label: "Alle" }, ...cats.map((c) => ({ value: c, label: c }))]} /></div>
        <div className="w-48">Thema<OptionSelect value={af.topic} onChange={(v) => set({ topic: v })} options={[{ value: "__all", label: "Alle" }, ...topics.map((c) => ({ value: c, label: c }))]} /></div>
        <div className="w-56">Unternehmen<OptionSelect value={af.company} onChange={(v) => set({ company: v })} options={[{ value: "__all", label: "Alle" }, ...companies.map(([id, nm]) => ({ value: id, label: nm }))]} /></div>
        <div className="w-64">Wirtschaftszweig<OptionSelect value={af.wz} onChange={(v) => set({ wz: v })} options={[{ value: "__all", label: "Alle" }, ...wzs.map((c) => ({ value: c, label: wzLabel(c) }))]} /></div>
        <label className="w-32">Postleitzahl<Input value={af.plz} inputMode="numeric" maxLength={5} placeholder="z. B. 86" onChange={(e) => set({ plz: e.target.value.replace(/\D/g, "") })} /></label>
        <label className="w-36">Quote ab (%)<Input value={af.minPct} inputMode="decimal" placeholder="0" onChange={(e) => set({ minPct: e.target.value })} /></label>
        <label className="flex items-center gap-2 pb-2"><input type="checkbox" checked={af.onlyNs} onChange={(e) => set({ onlyNs: e.target.checked })} />nur Zeilen mit No-Shows</label>
        <Button variant="ghost" size="sm" onClick={() => setAf({ ...emptyAttFilter, view: af.view })}>Filter zurücksetzen</Button>
      </div>
      <div className="mb-4 grid grid-cols-4 gap-3">
        <Card label="Angemeldet gesamt" value={tot.registered} /><Card label="Erschienen gesamt" value={tot.attended} />
        <Card label="No-Shows gesamt" value={tot.noShows} red /><Card label="No-Show-Quote" value={pctTxt(tot.pct)} red />
      </div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm"><span className="font-medium">Darstellung:</span>
          {([["row", "Je Unternehmen und Aktivität"], ["company", "Je Unternehmen"], ["offer", "Je Angebot"]] as const).map(([v, l]) => <Button key={v} size="sm" variant={af.view === v ? "default" : "outline"} onClick={() => set({ view: v })}>{l}</Button>)}
        </div>
        <Button variant="outline" onClick={doExport}><Download className="mr-2 h-4 w-4" />Excel</Button>
      </div>
      {shown.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Keine Teilnahmen für die gewählten Filter.</p> : af.view === "row" ? (
        <Table><TableHeader><TableRow><TableHead>Unternehmen</TableHead><TableHead>Unternehmens-ID</TableHead><TableHead>Aktivität</TableHead><TableHead>Art</TableHead><TableHead>Datum</TableHead>{numHeads}</TableRow></TableHeader>
          <TableBody>{rowView.map((r, i) => <TableRow key={i}><TableCell>{firm(r.companyId, r.companyName)}</TableCell><TableCell>{r.companyNo}</TableCell><TableCell><button className="text-left font-medium text-primary hover:underline" onClick={() => onOpen(r.ev)}>{r.title}</button></TableCell><TableCell>{r.art}</TableCell><TableCell>{fmtDate(r.date)}</TableCell>{nums(r)}</TableRow>)}</TableBody></Table>
      ) : af.view === "company" ? (
        <Table><TableHeader><TableRow><TableHead>#</TableHead><TableHead>Unternehmen</TableHead><TableHead>Unternehmens-ID</TableHead><TableHead className="text-right">Aktivitäten</TableHead>{numHeads}</TableRow></TableHeader>
          <TableBody>{compView.map((r, i) => <TableRow key={i}><TableCell>{i + 1}</TableCell><TableCell>{firm(r.companyId, r.companyName)}</TableCell><TableCell>{r.companyNo}</TableCell><TableCell className="text-right">{r.activities}</TableCell>{nums(r)}</TableRow>)}</TableBody></Table>
      ) : (
        <Table><TableHeader><TableRow><TableHead>Angebot</TableHead><TableHead>Art</TableHead><TableHead className="text-right">Durchführungen</TableHead>{numHeads}</TableRow></TableHeader>
          <TableBody>{offerView.map((r, i) => <TableRow key={i}><TableCell className="font-medium">{r.title}</TableCell><TableCell>{r.art}</TableCell><TableCell className="text-right">{r.runs}</TableCell>{nums(r)}</TableRow>)}</TableBody></Table>
      )}
    </div>
  );
}

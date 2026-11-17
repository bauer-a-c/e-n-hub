import { Link } from "@tanstack/react-router";
import { Download, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCompanies } from "@/lib/hub";
import { noShows } from "@/lib/kpi";
import { exportExcel } from "@/lib/export";

export function AttendancePopup({ ev, onClose }: { ev: any | null; onClose: () => void }) {
  const { data: companies = [] } = useCompanies();
  const att: any[] = ev?.attendance ?? [];
  const name = (a: any) => companies.find((c) => c.id === a.company_id)?.name ?? `Ohne Unternehmen (${a.no_company_type ?? "–"})`;
  const reg = att.reduce((s, a) => s + a.registered, 0), came = att.reduce((s, a) => s + a.attended, 0);
  const ns = att.reduce((s, a) => s + noShows(a.registered, a.attended), 0);
  const quote = reg ? Math.round((ns / reg) * 1000) / 10 : null;
  function exp() {
    exportExcel(`Teilnahme_${ev?.title ?? "Aktivitaet"}.xlsx`, [{ name: "Teilnahme", rows: att.map((a) => ({ Unternehmen: name(a), "Firmen-ID": companies.find((c) => c.id === a.company_id)?.company_no ?? "", Angemeldet: a.registered, Erschienen: a.attended, "Nicht erschienen": noShows(a.registered, a.attended) })) }]);
  }
  return (
    <Dialog open={!!ev} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>Teilnehmende: {ev?.title}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-4 gap-2 rounded-sm bg-muted p-3 text-sm">
          <div>Erschienen: <strong>{came}</strong></div><div>Nicht erschienen: <strong>{ns}</strong></div>
          <div>No-Shows: <strong>{ns}</strong></div><div>No-Show-Quote: <strong>{quote == null ? "–" : `${quote.toLocaleString("de-DE")} %`}</strong></div>
        </div>
        {ev?.signature_list_url && <a href={ev.signature_list_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ExternalLink className="h-4 w-4" />Unterschriebene Teilnehmerliste (SharePoint)</a>}
        <Table><TableHeader><TableRow><TableHead>Unternehmen</TableHead><TableHead className="text-right">Angemeldet</TableHead><TableHead className="text-right">Erschienen</TableHead><TableHead className="text-right">Nicht erschienen</TableHead></TableRow></TableHeader>
          <TableBody>{att.map((a, i) => <TableRow key={i}><TableCell>{a.company_id ? <Link to="/firmen/$id" params={{ id: a.company_id }} className="text-primary hover:underline">{name(a)}</Link> : name(a)}</TableCell><TableCell className="text-right">{a.registered}</TableCell><TableCell className="text-right">{a.attended}</TableCell><TableCell className="text-right">{noShows(a.registered, a.attended)}</TableCell></TableRow>)}</TableBody></Table>
        <div className="flex justify-end"><Button variant="outline" onClick={exp} disabled={!att.length}><Download className="mr-2 h-4 w-4" />Excel-Export</Button></div>
      </DialogContent>
    </Dialog>
  );
}

import { CoopWarning } from "@/components/hub/CoopWarning";
import { WzText } from "@/components/hub/WzSelect";
import { missingWorkshopAgreements } from "@/lib/coopWarning";
import { useExtraColumns } from "@/components/hub/ExtraColumns";
import { Link } from "@tanstack/react-router";
import { wzSection } from "@/lib/wz";
import { useWz } from "@/lib/useWz";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Plus, Upload } from "lucide-react";
import { ParticipantListUpload } from "@/components/hub/ParticipantListUpload";
import { RejectCompanyDialog } from "@/components/hub/RejectCompanyDialog";
import { ImportHelp } from "@/components/hub/ImportHelp";
import { supabase } from "@/integrations/supabase/client";
import { useCompanies, useMe, useOptions, lastChange } from "@/lib/hub";
import { exportExcel } from "@/lib/export";
import { PageHeader, Empty } from "@/components/hub/PageHeader";
import { CompanyDialog, findDupes } from "@/components/hub/CompanyDialog";
import { OptionSelect } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const ALL = "__all";
export function FirmenList() {
  const { data: me } = useMe(); const qc = useQueryClient();
  const { data: companies = [] } = useCompanies();
  const { data: workshops = [] } = useQuery({
    queryKey: ["events", "workshop-agreements"],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("kind, attendance(company_id, attended)").eq("kind", "workshop").is("archived_at", null);
      if (error) throw error;
      return data ?? [];
    },
  });
  const missingAgreementIds = new Set(workshops.flatMap((workshop) => missingWorkshopAgreements(workshop, companies).map((company) => company.id)));
  const [q, setQ] = useState(""); const [open, setOpen] = useState(false); const [imp, setImp] = useState(false);
  const [rejectedId, setRejectedId] = useState<string | null>(null);
  const rejected = companies.find((company) => company.id === rejectedId);
  const [flt, setFlt] = useState({ industry: ALL, org_type: ALL, size: ALL, status: ALL });
  const { options: industries } = useWz();
  const types = useOptions("org_type"), sizes = useOptions("size");
  const rows = useMemo(() => companies.filter((c) =>
    (!q || `${c.name} ${c.city} ${c.place ?? ""}`.toLowerCase().includes(q.toLowerCase())) &&
    (flt.industry === ALL || c.industry === flt.industry) && (flt.org_type === ALL || c.org_type === flt.org_type) &&
    (flt.size === ALL || c.size === flt.size) && (flt.status === ALL || c.status === flt.status)), [companies, q, flt]);
  const sel = (k: keyof typeof flt, opts: string[], label: string) => (
    <div className="w-44"><OptionSelect value={flt[k]} onChange={(v) => setFlt({ ...flt, [k]: v })} options={[{ value: ALL, label: `${label}: alle` }, ...opts.map((o) => ({ value: o, label: o }))]} /></div>);

  async function approve(id: string) {
    const c = companies.find((x) => x.id === id);
    const d = c ? findDupes(companies, c) : [];
    if (d.length && !confirm(`Mögliche Dubletten gefunden:\n${d.map((x) => `• ${x.name} (${x.city}, ${x.company_no})`).join("\n")}\n\nGgf. zuerst unter Administration → Unternehmen zusammenführen. Trotzdem freigeben?`)) return;
    const { error } = await supabase.from("companies").update({ status: "geprüft" }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Freigegeben."); qc.invalidateQueries({ queryKey: ["companies"] }); }
  }

  const xc = useExtraColumns(rows, ['company_no','name','city','industry','org_type','size','status','created_by_initials']);
  return (
    <>
      <PageHeader title="Unternehmen" subtitle="Zentrale Datenbank. Alle Reiter greifen über die Unternehmens-ID zu." actions={<>
        <Button variant="outline" onClick={() => exportExcel({ section: "Unternehmen", description: "Stammdatenliste", filters: [{ label: "Suche (Name, PLZ, Ort)", value: q }, { label: "WZ", value: flt.industry }, { label: "Organisationstyp", value: flt.org_type }, { label: "Größe", value: flt.size }, { label: "Prüfstatus", value: flt.status }] }, [{ name: "Unternehmen", rows: rows.map((c) => ({ "Unternehmens-ID": c.company_no, Name: c.name, Postleitzahl: c.city, Website: c.website, Ort: c.place, Wirtschaftszweig: c.industry, Abschnitt: wzSection(c.industry), Organisationstyp: c.org_type, Größe: c.size, Status: c.status, Kooperation: c.coop_agreement ? "ja" : "nein", "Eingetragen von": c.created_by_initials, ...xc.exportRow(c) })) }])}><Download className="mr-2 h-4 w-4" />Excel</Button>
        <div className="flex items-center gap-1"><Button variant="outline" onClick={() => setImp(true)}><Upload className="mr-2 h-4 w-4" />Excel importieren</Button><ImportHelp mode="companies" /></div>
        <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" />Neues Unternehmen</Button></>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input placeholder="Name oder PLZ suchen" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
        {sel("industry", industries, "Wirtschaftszweig")}{sel("org_type", types, "Typ")}{sel("size", sizes, "Größe")}{sel("status", ["ungeprüft", "geprüft"], "Status")}
      </div>
      <div className="mb-3 flex justify-end">{xc.controls}</div>
      {rows.length === 0 ? <Empty>Noch keine Unternehmen.</Empty> : (
        <Table>
          <TableHeader><TableRow><TableHead>ID</TableHead><TableHead>Name</TableHead><TableHead>PLZ</TableHead><TableHead>Branche</TableHead><TableHead>Typ</TableHead><TableHead>Größe</TableHead><TableHead>Status</TableHead><TableHead>Kürzel</TableHead><TableHead>Letzte Änderung</TableHead><TableHead />{xc.heads}</TableRow></TableHeader>
          <TableBody>{rows.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="font-mono text-xs">{c.company_no}</TableCell>
              <TableCell><Link to="/firmen/$id" params={{ id: c.id }} className="text-primary hover:underline">{c.name}</Link>{missingAgreementIds.has(c.id) && <CoopWarning companies={[c]} companyView />}</TableCell>
              <TableCell>{c.city}{c.place ? ` ${c.place}` : ""}</TableCell><TableCell><WzText industry={c.industry} /></TableCell><TableCell>{c.org_type}</TableCell><TableCell>{c.size}</TableCell>
              <TableCell><Badge variant={c.status === "geprüft" ? "default" : "outline"}>{c.status}</Badge>
                {me?.role === "lead_admin" && c.status !== "geprüft" && findDupes(companies, c).length > 0 && <Badge variant="destructive" className="ml-1" title={findDupes(companies, c).map((x) => `${x.name} (${x.company_no})`).join("; ")}>Mögliche Dublette</Badge>}</TableCell>
              <TableCell>{c.created_by_initials}</TableCell><TableCell className="whitespace-nowrap text-xs">{lastChange(c)}</TableCell>
              <TableCell>{me?.role === "lead_admin" && c.status === "ungeprüft" && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => approve(c.id)}>Freigeben</Button><Button size="sm" variant="outline" onClick={() => setRejectedId(c.id)}>Nicht freigeben</Button></div>}</TableCell>
            {xc.cells(c)}</TableRow>))}
          </TableBody>
        </Table>)}
      <CompanyDialog open={open} onOpenChange={setOpen} />
      <ParticipantListUpload open={imp} onOpenChange={setImp} mode="companies" />
      {rejected && <RejectCompanyDialog key={rejected.id} company={rejected} onClose={() => setRejectedId(null)} />}
    </>
  );
}

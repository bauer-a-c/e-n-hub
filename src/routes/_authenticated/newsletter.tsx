import { useState, Fragment } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, FileSpreadsheet, ChevronRight, ChevronDown, Pencil, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { canEdit, fmtDate, useMe } from "@/lib/hub";
import { newsletterQuery } from "@/lib/newsletterQueries";
import { canCreateNewsletterIssue, issueSnapshots, newsletterIssueTitle, newsletterPeriod, type NewsletterItem, type NewsletterIssue } from "@/lib/newsletter";
import { exportNewsletter } from "@/lib/newsletterExport";
import { NewsletterDialog } from "@/components/hub/NewsletterDialog";
import { PageHeader } from "@/components/hub/PageHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/newsletter")({
  loader: ({ context }) => context.queryClient.ensureQueryData(newsletterQuery),
  head: () => ({ meta: [{ title: "Newsletter – Trafo-Hub" }, { name: "description", content: "Newsletterbeiträge der Projektpartner koordinieren und Ausgaben erstellen." }, { property: "og:title", content: "Newsletter – Trafo-Hub" }, { property: "og:description", content: "Beiträge und Newsletterausgaben des Trafo-Hubs." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: NewsletterPage,
});

function NewsletterPage() {
  const { data } = useSuspenseQuery(newsletterQuery); const { data: me } = useMe(); const qc = useQueryClient();
  const [dialog, setDialog] = useState<{ item: NewsletterItem | null; readOnly: boolean } | null>(null);
  const [selecting, setSelecting] = useState(false); const [selected, setSelected] = useState<string[]>([]);
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [busy, setBusy] = useState<string | null>(null); const [expanded, setExpanded] = useState<string[]>([]);
  const open = data.items.filter((item) => !item.issue_id);
  const selectedOpen = selected.filter((id) => open.some((item) => item.id === id));
  const person = (item: NewsletterItem) => data.people.find((p) => p.id === item.created_by);
  async function exportIssue(issue: NewsletterIssue) {
    setBusy(issue.id);
    try { await exportNewsletter(issueSnapshots(issue), issue); } catch (error) { toast.error(error instanceof Error ? error.message : "Der Export konnte nicht erstellt werden."); }
    finally { setBusy(null); }
  }
  async function createIssue() {
    if (!selectedOpen.length) return void toast.error("Bitte mindestens einen offenen Beitrag auswählen.");
    if (!from || !to || to < from) return void toast.error("Bitte einen gültigen Zeitraum angeben.");
    setBusy("create");
    try {
      const result = await supabase.rpc("create_newsletter_issue", { _item_ids: selectedOpen, _from: from, _to: to });
      if (result.error) throw new Error(result.error.message);
      setSelecting(false); setSelected([]);
      await qc.invalidateQueries({ queryKey: ["newsletter"] });
      const issue = await supabase.from("newsletter_issues").select("*").eq("id", result.data).single();
      if (issue.error) throw new Error("Ausgabe gespeichert. Bitte die Tabelle aktualisieren und erneut exportieren.");
      toast.success("Newsletterausgabe erstellt.");
      await exportIssue(issue.data);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Die Ausgabe konnte nicht erstellt werden."); await qc.invalidateQueries({ queryKey: ["newsletter"] }); }
    finally { setBusy(null); }
  }
  const showItem = (item: NewsletterItem) => setDialog({ item, readOnly: Boolean(item.issue_id) || !canEdit(me, item) });
  const columns = selecting ? 8 : 7;
  function itemRow(item: NewsletterItem) {
    const p = person(item);
    return <tr key={item.id} className="border-b hover:bg-muted/40">
      {selecting && <td className="p-3">{!item.issue_id && <Checkbox aria-label={`Beitrag auswählen: ${item.title}`} checked={selectedOpen.includes(item.id)} onCheckedChange={(checked) => setSelected((prev) => checked ? [...prev, item.id] : prev.filter((id) => id !== item.id))} />}</td>}
      <td className="p-3"><Button variant="link" className="h-auto max-w-full whitespace-normal p-0 text-left" onClick={() => showItem(item)}>{item.title}</Button></td>
      <td className="p-3 text-sm">{newsletterPeriod(item.start_date, item.end_date)}</td>
      <td className="p-3">{item.target_url ? <a href={item.target_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary" title={item.target_url}>Ziellink<ExternalLink className="h-3 w-3" /></a> : "–"}</td>
      <td className="p-3"><Badge variant="outline">{item.graphic_status}</Badge>{item.graphic_path_or_note && <div className="mt-1 max-w-48 break-words text-xs text-muted-foreground">{item.graphic_path_or_note}</div>}</td>
      <td className="p-3 text-sm">{fmtDate(item.created_at)}</td><td className="p-3 text-sm">{p?.initials ?? item.created_by_initials ?? "–"}</td>
      <td className="p-3">{!item.issue_id && canEdit(me, item) && <Button size="icon" variant="ghost" aria-label={`Bearbeiten: ${item.title}`} title="Bearbeiten" onClick={() => showItem(item)}><Pencil className="h-4 w-4" /></Button>}</td>
    </tr>;
  }
  return <>
    <PageHeader title="Newsletter" actions={<><Button onClick={() => setDialog({ item: null, readOnly: false })}><Plus className="mr-2 h-4 w-4" />Newsletter-Eintrag erstellen</Button>{canCreateNewsletterIssue(me?.role) && <Button variant="outline" disabled={!!busy} onClick={() => { setSelecting(!selecting); setSelected([]); }}><FileSpreadsheet className="mr-2 h-4 w-4" />Newsletterausgabe erstellen</Button>}</>} />
    {selecting && <div className="mb-6 flex flex-wrap items-end gap-4 border-b pb-5">
      <div><label htmlFor="issue-from" className="mb-1 block text-sm">Zeitraum von</label><Input id="issue-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
      <div><label htmlFor="issue-to" className="mb-1 block text-sm">Zeitraum bis</label><Input id="issue-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></div>
      <span className="pb-2 text-sm text-muted-foreground">{selectedOpen.length} Beiträge ausgewählt</span><Button disabled={!!busy || !selectedOpen.length} onClick={createIssue}>{busy === "create" ? "Erstellt …" : "Ausgabe erstellen"}</Button><Button variant="ghost" onClick={() => { setSelecting(false); setSelected([]); }}>Abbrechen</Button>
    </div>}
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-muted"><tr>{selecting && <th className="p-3"><Checkbox aria-label="Alle offenen Beiträge auswählen" checked={open.length > 0 && selectedOpen.length === open.length} onCheckedChange={(checked) => setSelected(checked ? open.map((item) => item.id) : [])} /></th>}{["Titel / Veranstaltung", "Termin / Zeitraum", "Ziellink", "Grafik", "Erstelldatum", "Erstellerkürzel", ""].map((label) => <th key={label} className="p-3 font-semibold">{label}</th>)}</tr></thead><tbody>
      {open.map(itemRow)}{!open.length && <tr><td colSpan={columns} className="p-8 text-center text-muted-foreground">Keine offenen Newsletterbeiträge.</td></tr>}
      {data.issues.map((issue) => { const isOpen = expanded.includes(issue.id); const entries = data.items.filter((item) => item.issue_id === issue.id); return <Fragment key={issue.id}>
        <tr className="border-b bg-muted/50"><td colSpan={columns} className="p-3"><div className="flex flex-wrap items-center justify-between gap-3"><Button variant="ghost" className="h-auto whitespace-normal text-left" aria-expanded={isOpen} onClick={() => setExpanded((prev) => isOpen ? prev.filter((id) => id !== issue.id) : [...prev, issue.id])}>{isOpen ? <ChevronDown className="mr-2 h-4 w-4 shrink-0" /> : <ChevronRight className="mr-2 h-4 w-4 shrink-0" />}{newsletterIssueTitle(issue)}<span className="ml-3 text-muted-foreground">({entries.length})</span></Button><Button variant="outline" size="sm" disabled={!!busy} onClick={() => exportIssue(issue)}><FileSpreadsheet className="mr-2 h-4 w-4" />{busy === issue.id ? "Exportiert …" : "Excel exportieren"}</Button></div></td></tr>
        {isOpen && entries.map(itemRow)}
      </Fragment>; })}
    </tbody></table></div>
    {dialog && <NewsletterDialog item={dialog.item} readOnly={dialog.readOnly} responsible={dialog.item ? person(dialog.item)?.full_name ?? dialog.item.created_by_initials ?? "–" : me?.profile?.full_name ?? "–"} onClose={() => setDialog(null)} />}
  </>;
}
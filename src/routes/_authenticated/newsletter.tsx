import { useState, Fragment } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, FileSpreadsheet, ChevronRight, ChevronDown, Pencil, ExternalLink, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { canEdit, fmtDate, useMe } from "@/lib/hub";
import { newsletterQuery } from "@/lib/newsletterQueries";
import { canCreateNewsletterIssue, newsletterGraphicRequested, newsletterIssueTitle, newsletterPeriod, type NewsletterItem, type NewsletterIssue } from "@/lib/newsletter";
import { exportNewsletter } from "@/lib/newsletterExport";
import { NewsletterDialog } from "@/components/hub/NewsletterDialog";
import { PageHeader } from "@/components/hub/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { alphabetical } from "@/lib/sorting";

export const Route = createFileRoute("/_authenticated/newsletter")({
  loader: ({ context }) => context.queryClient.ensureQueryData(newsletterQuery),
  head: () => ({ meta: [{ title: "Newsletter – Trafo-Hub" }, { name: "description", content: "Newsletterbeiträge der Projektpartner koordinieren und Ausgaben erstellen." }, { property: "og:title", content: "Newsletter – Trafo-Hub" }, { property: "og:description", content: "Beiträge und Newsletterausgaben des Trafo-Hubs." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: NewsletterPage,
});

function NewsletterPage() {
  const { data } = useSuspenseQuery(newsletterQuery); const { data: me } = useMe(); const qc = useQueryClient();
  const [dialog, setDialog] = useState<{ item: NewsletterItem | null; issueId: string; readOnly: boolean } | null>(null);
  const [creating, setCreating] = useState(false); const [name, setName] = useState("");
  const [busy, setBusy] = useState<string | null>(null); const [expanded, setExpanded] = useState<string[]>([]);
  const person = (item: NewsletterItem) => data.people.find((p) => p.id === item.created_by);
  async function exportIssue(issue: NewsletterIssue) {
    setBusy(issue.id);
    try {
      const current = await qc.fetchQuery({ ...newsletterQuery, staleTime: 0 });
      const entries = current.items.filter((item) => item.issue_id === issue.id).map((item) => {
        const p = current.people.find((profile) => profile.id === item.created_by);
        return { ...item, responsible_person: p?.full_name ?? item.created_by_initials ?? "–" };
      });
      await exportNewsletter(entries, issue);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Der Export konnte nicht erstellt werden."); }
    finally { setBusy(null); }
  }
  async function createIssue() {
    if (!name.trim()) return void toast.error("Bitte einen Namen für die Ausgabe angeben.");
    setBusy("create");
    try {
      const result = await supabase.rpc("create_named_newsletter_issue", { _name: name.trim() });
      if (result.error) throw new Error(result.error.message);
      await qc.invalidateQueries({ queryKey: ["newsletter"] });
      setCreating(false); setName(""); setExpanded((prev) => [...prev, result.data]);
      toast.success("Newsletterausgabe erstellt.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Die Ausgabe konnte nicht erstellt werden."); }
    finally { setBusy(null); }
  }
  const showItem = (item: NewsletterItem) => {
    if (!item.issue_id) return;
    setDialog({ item, issueId: item.issue_id, readOnly: !canEdit(me, item) });
  };
  function itemRow(item: NewsletterItem) {
    const p = person(item);
    return <tr key={item.id} className="border-b hover:bg-muted/40">
      <td className="p-3"><div className="flex items-center gap-1"><Button variant="link" className="h-auto max-w-full whitespace-normal p-0 text-left" onClick={() => showItem(item)}>{item.title}</Button>
        {newsletterGraphicRequested(item) && <Popover><PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-destructive" aria-label={`Grafik beantragt: ${item.title}`} title="Grafik beantragt"><TriangleAlert className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="text-sm">Die Grafik für diesen Newsletterbeitrag ist beantragt und liegt noch nicht vor.</PopoverContent></Popover>}
      </div></td>
      <td className="p-3 text-sm">{newsletterPeriod(item.start_date, item.end_date)}</td>
      <td className="p-3">{item.target_url ? <a href={item.target_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary" title={item.target_url}>Ziellink<ExternalLink className="h-3 w-3" /></a> : "–"}</td>
      <td className="p-3"><Badge variant="outline">{item.graphic_status === "JA" ? "Ja" : item.graphic_status === "NEIN" ? "Nein" : "Beantragt"}</Badge>{item.graphic_status === "JA" && item.graphic_path_or_note && <a href={item.graphic_path_or_note} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1 text-xs text-primary">Grafik<ExternalLink className="h-3 w-3" /></a>}</td>
      <td className="p-3 text-sm">{fmtDate(item.created_at)}</td><td className="p-3 text-sm">{p?.initials ?? item.created_by_initials ?? "–"}</td>
      <td className="p-3">{canEdit(me, item) && <Button size="icon" variant="ghost" aria-label={`Bearbeiten: ${item.title}`} title="Bearbeiten" onClick={() => showItem(item)}><Pencil className="h-4 w-4" /></Button>}</td>
    </tr>;
  }
  return <>
    <PageHeader title="Newsletter" actions={canCreateNewsletterIssue(me?.role) && <Button onClick={() => { setName(""); setCreating(true); }}><Plus className="mr-2 h-4 w-4" />Newsletterausgabe erstellen</Button>} />
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-muted"><tr>{["Titel / Veranstaltung", "Termin / Zeitraum", "Ziellink", "Grafik", "Erstelldatum", "Erstellerkürzel", ""].map((label) => <th key={label} className="p-3 font-semibold">{label}</th>)}</tr></thead><tbody>
      {!data.issues.length && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">Noch keine Newsletterausgaben.</td></tr>}
      {alphabetical(data.issues, (issue) => issue.name).map((issue) => { const isOpen = expanded.includes(issue.id); const entries = data.items.filter((item) => item.issue_id === issue.id); return <Fragment key={issue.id}>
        <tr className="border-b bg-muted/50"><td colSpan={7} className="p-3"><div className="flex flex-wrap items-center justify-between gap-3"><Button variant="ghost" className="h-auto whitespace-normal text-left" aria-expanded={isOpen} onClick={() => setExpanded((prev) => isOpen ? prev.filter((id) => id !== issue.id) : [...prev, issue.id])}>{isOpen ? <ChevronDown className="mr-2 h-4 w-4 shrink-0" /> : <ChevronRight className="mr-2 h-4 w-4 shrink-0" />}{newsletterIssueTitle(issue)}<span className="ml-3 text-muted-foreground">({entries.length})</span></Button><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => { setExpanded((prev) => prev.includes(issue.id) ? prev : [...prev, issue.id]); setDialog({ item: null, issueId: issue.id, readOnly: false }); }}><Plus className="mr-2 h-4 w-4" />Beitrag hinzufügen</Button><Button variant="outline" size="sm" disabled={!!busy} onClick={() => exportIssue(issue)}><FileSpreadsheet className="mr-2 h-4 w-4" />{busy === issue.id ? "Exportiert …" : "Excel exportieren"}</Button></div></div></td></tr>
        {isOpen && entries.map(itemRow)}
        {isOpen && !entries.length && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">Noch keine Beiträge in dieser Ausgabe.</td></tr>}
      </Fragment>; })}
    </tbody></table></div>
    {dialog && <NewsletterDialog item={dialog.item} issueId={dialog.issueId} readOnly={dialog.readOnly} responsible={dialog.item ? person(dialog.item)?.full_name ?? dialog.item.created_by_initials ?? "–" : me?.profile?.full_name ?? "–"} onClose={() => setDialog(null)} />}
    <Dialog open={creating} onOpenChange={setCreating}><DialogContent><DialogHeader><DialogTitle>Newsletterausgabe erstellen</DialogTitle></DialogHeader><div className="space-y-2"><label htmlFor="issue-name" className="text-sm font-medium">Name der Ausgabe <span className="text-primary">*</span></label><Input id="issue-name" value={name} onChange={(e) => setName(e.target.value)} /></div><DialogFooter><Button variant="outline" onClick={() => setCreating(false)}>Abbrechen</Button><Button disabled={!!busy} onClick={createIssue}>{busy === "create" ? "Erstellt …" : "Ausgabe erstellen"}</Button></DialogFooter></DialogContent></Dialog>
  </>;
}

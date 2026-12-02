import { useState, useEffect, Fragment } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, FileSpreadsheet, ChevronRight, ChevronDown, Pencil, ExternalLink, TriangleAlert, ArrowUp, ArrowDown, RotateCcw, ArrowRightLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { canEdit, fmtDate, useMe } from "@/lib/hub";
import { newsletterQuery } from "@/lib/newsletterQueries";
import { canManageNewsletter, newsletterLocked, newsletterStatusOptions, newsletterStatusSelectOptions, newsletterStatusLabel, defaultArticleLimit, newsletterLimitReached, parseArticleLimit, newsletterTimeLocation, canContributeNewsletter, newsletterDeadlinePassed, orderedNewsletterIssues, newsletterGraphicRequested, newsletterIssueTitle, newsletterPeriod, type NewsletterItem, type NewsletterIssue } from "@/lib/newsletter";
import { exportNewsletter } from "@/lib/newsletterExport";
import { NewsletterDialog } from "@/components/hub/NewsletterDialog";
import { NewsletterCloseDialog } from "@/components/hub/NewsletterCloseDialog";
import { OptionSelect } from "@/components/hub/Fields";
import { PageHeader } from "@/components/hub/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NewsletterDeadlinePicker } from "@/components/hub/NewsletterDeadlinePicker";

export const Route = createFileRoute("/_authenticated/newsletter")({
  loader: ({ context }) => context.queryClient.ensureQueryData(newsletterQuery),
  head: () => ({ meta: [{ title: "Newsletter – Trafo-Hub" }, { name: "description", content: "Newsletterbeiträge der Projektpartner koordinieren und Ausgaben erstellen." }, { property: "og:title", content: "Newsletter – Trafo-Hub" }, { property: "og:description", content: "Beiträge und Newsletterausgaben des Trafo-Hubs." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: NewsletterPage,
});

function NewsletterPage() {
  const { data } = useSuspenseQuery(newsletterQuery); const { data: me } = useMe(); const qc = useQueryClient();
  const [dialog, setDialog] = useState<{ item: NewsletterItem | null; issueId: string; readOnly: boolean } | null>(null);
  const [creating, setCreating] = useState(false); const [name, setName] = useState("");
  const [editingIssue, setEditingIssue] = useState<NewsletterIssue | null>(null);
  const [deadline, setDeadline] = useState(""); const [limit, setLimit] = useState(String(defaultArticleLimit)); const [limitWarning, setLimitWarning] = useState<NewsletterIssue | null>(null); const [reopening, setReopening] = useState<NewsletterIssue | null>(null); const [closing, setClosing] = useState<NewsletterIssue | null>(null); const [moving, setMoving] = useState<NewsletterItem | null>(null); const [moveTarget, setMoveTarget] = useState("");
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(timer); }, []);
  const lead = canManageNewsletter(me?.roles);
  const accepts = (issue: NewsletterIssue) => canContributeNewsletter(me?.role, issue, now, lead);
  const editable = (item: NewsletterItem) => { const issue = data.issues.find((i) => i.id === item.issue_id); return Boolean(issue && accepts(issue) && (lead || (canEdit(me, item) && !newsletterLocked(item)))); };
  async function changeStatus(item: NewsletterItem, status: string) {
    const result = await supabase.from("newsletter_items").update({ status }).eq("id", item.id);
    if (result.error) return void toast.error("Der Status konnte nicht geändert werden: " + result.error.message);
    await qc.invalidateQueries({ queryKey: ["newsletter"] });
  }
  const dialogIssue = dialog ? data.issues.find((i) => i.id === dialog.issueId) : null;
  async function issueAction(issue: NewsletterIssue, direction?: number) {
    setBusy(issue.id);
    try {
      const result = direction === undefined ? await supabase.rpc("close_newsletter_issue", { _issue_id: issue.id }) : await supabase.rpc("reorder_newsletter_issue", { _issue_id: issue.id, _direction: direction });
      if (result.error) throw new Error(result.error.message);
      await qc.invalidateQueries({ queryKey: ["newsletter"] }); setClosing(null);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Die Ausgabe konnte nicht geändert werden."); }
    finally { setBusy(null); }
  }
  const moveTargets = (item: NewsletterItem) => orderedNewsletterIssues(data.issues.filter((issue) => issue.id !== item.issue_id && !issue.closed_at && accepts(issue)));
  const issueCount = (issue: NewsletterIssue) => data.items.filter((entry) => entry.issue_id === issue.id).length;
  async function moveItem() {
    if (!moving || !moveTarget) return;
    setBusy("move");
    try {
      const result = await supabase.rpc("move_newsletter_item", { _item_id: moving.id, _target_issue_id: moveTarget });
      if (result.error) throw new Error(result.error.message);
      await qc.invalidateQueries({ queryKey: ["newsletter"] });
      setExpanded((prev) => prev.includes(moveTarget) ? prev : [...prev, moveTarget]);
      toast.success("Beitrag verschoben."); setMoving(null);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Der Beitrag konnte nicht verschoben werden."); }
    finally { setBusy(null); }
  }
  async function reopenIssue(issue: NewsletterIssue) {
    setBusy(issue.id);
    try {
      const result = await supabase.rpc("reopen_newsletter_issue", { _issue_id: issue.id });
      if (result.error) throw new Error(result.error.message);
      await qc.invalidateQueries({ queryKey: ["newsletter"] }); setReopening(null);
      toast.success("Ausgabe wieder geöffnet.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Die Ausgabe konnte nicht geöffnet werden."); }
    finally { setBusy(null); }
  }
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
  async function saveIssue() {
    if (!name.trim() || !deadline) return void toast.error("Bitte Name und Frist für die Ausgabe angeben.");
    const articleLimit = parseArticleLimit(limit);
    if (!articleLimit) return void toast.error("Bitte als Artikellimit eine ganze Zahl ab 1 angeben.");
    setBusy("save-issue");
    try {
      if (editingIssue) {
        const result = await supabase.rpc("update_newsletter_issue", { _issue_id: editingIssue.id, _name: name.trim(), _deadline: deadline });
        if (result.error) throw new Error(result.error.message);
        if (articleLimit !== editingIssue.article_limit) { const lim = await supabase.rpc("set_newsletter_issue_limit", { _issue_id: editingIssue.id, _limit: articleLimit }); if (lim.error) throw new Error(lim.error.message); }
      } else {
        const result = await supabase.rpc("create_limited_newsletter_issue", { _name: name.trim(), _deadline: deadline, _limit: articleLimit });
        if (result.error) throw new Error(result.error.message);
        setExpanded((prev) => [...prev, result.data]);
      }
      await qc.invalidateQueries({ queryKey: ["newsletter"] });
      toast.success(editingIssue ? "Newsletterausgabe gespeichert." : "Newsletterausgabe erstellt.");
      setCreating(false); setEditingIssue(null); setName(""); setDeadline("");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Die Ausgabe konnte nicht gespeichert werden."); }
    finally { setBusy(null); }
  }
  const showItem = (item: NewsletterItem) => {
    if (!item.issue_id) return;
    setDialog({ item, issueId: item.issue_id, readOnly: !editable(item) });
  };
  function itemRow(item: NewsletterItem) {
    const p = person(item);
    const tl = newsletterTimeLocation(item);
    return <tr key={item.id} className={newsletterLocked(item) ? "border-b bg-locked hover:bg-locked/80" : "border-b hover:bg-muted/40"}>
      <td className="p-3"><div className="flex items-center gap-1"><Button variant="link" className="h-auto max-w-full whitespace-normal p-0 text-left" onClick={() => showItem(item)}>{item.title}</Button>
        {newsletterGraphicRequested(item) && <Popover><PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-destructive" aria-label={`Grafik beantragt: ${item.title}`} title="Grafik beantragt"><TriangleAlert className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="text-sm">Die Grafik für diesen Newsletterbeitrag ist beantragt und liegt noch nicht vor.</PopoverContent></Popover>}
      </div></td>
      <td className="p-3">{editable(item) ? <div className="w-44"><OptionSelect value={item.status} options={newsletterStatusSelectOptions(newsletterStatusOptions(lead), lead)} onChange={(v) => changeStatus(item, v)} /></div> : <Badge variant={newsletterLocked(item) ? "default" : "outline"}>{newsletterStatusLabel(item.status)}</Badge>}</td>
      <td className="p-3 text-sm">{newsletterPeriod(item.start_date, item.end_date)}</td>
      <td className="p-3 text-sm">{tl.time || tl.location ? <>{tl.time && <div>{tl.time}</div>}{tl.location && <div className="text-xs text-muted-foreground">{tl.location}</div>}</> : "–"}</td>
      <td className="p-3">{item.target_url ? <a href={item.target_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary" title={item.target_url}>Ziellink<ExternalLink className="h-3 w-3" /></a> : "–"}</td>
      <td className="p-3"><Badge variant="outline">{item.graphic_status === "JA" ? "Ja" : item.graphic_status === "NEIN" ? "Nein" : "Beantragt"}</Badge>{item.graphic_status === "JA" && item.graphic_path_or_note && <a href={item.graphic_path_or_note} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1 text-xs text-primary">Grafik<ExternalLink className="h-3 w-3" /></a>}</td>
      <td className="p-3 text-sm">{fmtDate(item.created_at)}</td><td className="p-3 text-sm">{p?.initials ?? item.created_by_initials ?? "–"}</td>
      <td className="p-3">{editable(item) && <Button size="icon" variant="ghost" aria-label={`Bearbeiten: ${item.title}`} title="Bearbeiten" onClick={() => showItem(item)}><Pencil className="h-4 w-4" /></Button>}{editable(item) && <Button size="icon" variant="ghost" aria-label={`In andere Ausgabe verschieben: ${item.title}`} title="In andere Ausgabe verschieben" onClick={() => { setMoveTarget(""); setMoving(item); }}><ArrowRightLeft className="h-4 w-4" /></Button>}</td>
    </tr>;
  }
  return <>
    <PageHeader title="Newsletter" actions={lead && <Button onClick={() => { setName(""); setDeadline(""); setLimit(String(defaultArticleLimit)); setCreating(true); }}><Plus className="mr-2 h-4 w-4" />Newsletterausgabe erstellen</Button>} />
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-muted"><tr>{["Titel / Veranstaltung", "Status", "Termin / Zeitraum", "Uhrzeit & Ort", "Ziellink", "Grafik", "Erstelldatum", "Erstellerkürzel", ""].map((label) => <th key={label} className="p-3 font-semibold">{label}</th>)}</tr></thead><tbody>
      {!data.issues.length && <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">Noch keine Newsletterausgaben.</td></tr>}
      {[false, true].map((published) => { const issues = orderedNewsletterIssues(data.issues.filter((issue) => Boolean(issue.closed_at) === published)); return <Fragment key={String(published)}>{issues.length > 0 && <tr><th colSpan={9} className="px-3 pb-3 pt-6 text-lg font-semibold">{published ? "Veröffentlichte Newsletter" : "Offene Newsletter"}</th></tr>}{issues.map((issue, index) => { const isOpen = expanded.includes(issue.id); const entries = data.items.filter((item) => item.issue_id === issue.id); const full = newsletterLimitReached(entries.length, issue.article_limit); return <Fragment key={issue.id}>
        <tr className="border-b bg-muted/50"><td colSpan={9} className="p-3"><div className="flex flex-wrap items-center justify-between gap-3"><Button variant="ghost" className="h-auto whitespace-normal text-left" aria-expanded={isOpen} onClick={() => setExpanded((prev) => isOpen ? prev.filter((id) => id !== issue.id) : [...prev, issue.id])}>{isOpen ? <ChevronDown className="mr-2 h-4 w-4 shrink-0" /> : <ChevronRight className="mr-2 h-4 w-4 shrink-0" />}{newsletterIssueTitle(issue)}<span className="ml-3 text-muted-foreground">({entries.length}/{issue.article_limit})</span></Button>{full && <Popover><PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-destructive" aria-label={`Artikellimit erreicht: ${issue.name}`} title="Artikellimit erreicht"><TriangleAlert className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="text-sm">Das Artikellimit dieser Ausgabe ist erreicht. Bitte wenden Sie sich an die Newsletterverantwortlichen.</PopoverContent></Popover>}<div className="text-sm text-muted-foreground">Frist: {issue.deadline ? fmtDate(issue.deadline) : "Keine Frist"}{issue.closed_at ? ` · Abgeschlossen: ${fmtDate(issue.closed_at)}` : newsletterDeadlinePassed(issue, now) ? " · Frist abgelaufen" : ""}</div><div className="flex flex-wrap gap-2">{lead && <><Button variant="ghost" size="icon" title="Ausgabe bearbeiten" aria-label={`Ausgabe bearbeiten: ${issue.name}`} disabled={!!busy} onClick={() => { setName(issue.name); setDeadline(issue.deadline ?? ""); setLimit(String(issue.article_limit)); setEditingIssue(issue); }}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" title="Ausgabe nach oben" aria-label={`Nach oben: ${issue.name}`} disabled={!!busy || index === 0} onClick={() => issueAction(issue, -1)}><ArrowUp className="h-4 w-4" /></Button><Button variant="ghost" size="icon" title="Ausgabe nach unten" aria-label={`Nach unten: ${issue.name}`} disabled={!!busy || index === issues.length - 1} onClick={() => issueAction(issue, 1)}><ArrowDown className="h-4 w-4" /></Button>{!published ? <Button variant="outline" size="sm" disabled={!!busy} onClick={() => setClosing(issue)}>Newsletter abschließen</Button> : <Button variant="outline" size="sm" disabled={!!busy} onClick={() => setReopening(issue)}><RotateCcw className="mr-2 h-4 w-4" />Ausgabe wieder öffnen</Button>}</>}{accepts(issue) && <Button variant="outline" size="sm" onClick={() => { if (full) return void setLimitWarning(issue); setExpanded((prev) => prev.includes(issue.id) ? prev : [...prev, issue.id]); setDialog({ item: null, issueId: issue.id, readOnly: false }); }}><Plus className="mr-2 h-4 w-4" />Beitrag hinzufügen</Button>}<Button variant="outline" size="sm" disabled={!!busy} onClick={() => exportIssue(issue)}><FileSpreadsheet className="mr-2 h-4 w-4" />{busy === issue.id ? "Exportiert …" : "Excel exportieren"}</Button></div></div></td></tr>
        {isOpen && entries.map(itemRow)}
        {isOpen && !entries.length && <tr><td colSpan={9} className="p-6 text-center text-muted-foreground">Noch keine Beiträge in dieser Ausgabe.</td></tr>}
      </Fragment>; })}</Fragment>; })}
    </tbody></table></div>
    {dialog && <NewsletterDialog item={dialog.item} issueId={dialog.issueId} admin={lead} readOnly={dialog.readOnly || !dialogIssue || !accepts(dialogIssue) || Boolean(dialog.item && !editable(dialog.item))} responsible={dialog.item ? person(dialog.item)?.full_name ?? dialog.item.created_by_initials ?? "–" : me?.profile?.full_name ?? "–"} onClose={() => setDialog(null)} />}
    <Dialog open={creating || !!editingIssue} onOpenChange={(open) => { if (!open && !busy) { setCreating(false); setEditingIssue(null); } }}><DialogContent><DialogHeader><DialogTitle>{editingIssue ? "Newsletterausgabe bearbeiten" : "Newsletterausgabe erstellen"}</DialogTitle></DialogHeader><div className="space-y-2"><label htmlFor="issue-name" className="text-sm font-medium">Name der Ausgabe <span className="text-primary">*</span></label><Input id="issue-name" value={name} onChange={(e) => setName(e.target.value)} /></div><div className="space-y-2"><label className="text-sm font-medium">Frist <span className="text-primary">*</span></label><NewsletterDeadlinePicker value={deadline} onChange={setDeadline} /></div><div className="space-y-2"><label htmlFor="issue-limit" className="text-sm font-medium">Artikellimit <span className="text-primary">*</span></label><Input id="issue-limit" type="number" min={1} step={1} value={limit} onChange={(e) => setLimit(e.target.value)} className="w-32" /><p className="text-xs text-muted-foreground">Maximale Anzahl an Beiträgen in dieser Ausgabe.</p></div><DialogFooter><Button variant="outline" disabled={!!busy} onClick={() => { setCreating(false); setEditingIssue(null); }}>Abbrechen</Button><Button disabled={!!busy} onClick={saveIssue}>{busy === "save-issue" ? "Speichert …" : editingIssue ? "Änderungen speichern" : "Ausgabe erstellen"}</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!limitWarning} onOpenChange={(open) => !open && setLimitWarning(null)}><DialogContent><DialogHeader><DialogTitle className="flex items-center gap-2"><TriangleAlert className="h-5 w-5 text-destructive" />Artikellimit erreicht</DialogTitle></DialogHeader><p className="text-sm">„{limitWarning?.name}“ hat das Artikellimit von {limitWarning?.article_limit} Beiträgen erreicht. Es kann kein weiterer Beitrag angelegt werden. Bitte wenden Sie sich an die Newsletterverantwortlichen.</p><DialogFooter><Button onClick={() => setLimitWarning(null)}>Verstanden</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!reopening} onOpenChange={(open) => { if (!open && !busy) setReopening(null); }}><DialogContent><DialogHeader><DialogTitle>Ausgabe wieder öffnen</DialogTitle></DialogHeader><p className="text-sm">„{reopening?.name}“ zurück zu „Offene Newsletter“ verschieben? Beiträge mit „In Newsletter eingetragen“ werden wieder auf „Daten vollständig“ gestellt und sind dann wieder bearbeitbar.</p><DialogFooter><Button variant="outline" disabled={!!busy} onClick={() => setReopening(null)}>Abbrechen</Button><Button disabled={!!busy} onClick={() => reopening && reopenIssue(reopening)}>{busy ? "Öffnet …" : "Wieder öffnen"}</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!moving} onOpenChange={(open) => { if (!open && !busy) setMoving(null); }}><DialogContent><DialogHeader><DialogTitle>Beitrag verschieben</DialogTitle></DialogHeader>{moving && <div className="space-y-3 text-sm"><p>„{moving.title}“ ist aktuell in „{data.issues.find((i) => i.id === moving.issue_id)?.name ?? "–"}“.</p>{moveTargets(moving).length ? <div className="space-y-2"><label className="font-medium">Zielausgabe wählen</label><OptionSelect value={moveTarget} options={moveTargets(moving).map((issue) => { const count = issueCount(issue); const full = newsletterLimitReached(count, issue.article_limit); return { value: issue.id, label: `${issue.name} (${count}/${issue.article_limit})${full ? " – Limit erreicht" : ""}`, disabled: full }; })} onChange={setMoveTarget} /></div> : <p className="text-muted-foreground">Es gibt keine andere offene Ausgabe, in die der Beitrag verschoben werden kann.</p>}</div>}<DialogFooter><Button variant="outline" disabled={!!busy} onClick={() => setMoving(null)}>Abbrechen</Button><Button disabled={!!busy || !moveTarget} onClick={moveItem}>{busy === "move" ? "Verschiebt …" : "Beitrag verschieben"}</Button></DialogFooter></DialogContent></Dialog>
    {closing && <NewsletterCloseDialog issue={closing} items={data.items.filter((item) => item.issue_id === closing.id)} issues={data.issues} onClose={() => setClosing(null)} />}
  </>;
}

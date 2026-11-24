import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, ExternalLink, LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { alphabetical, compareLabels } from "@/lib/sorting";
import { fmtDateTime } from "@/lib/hub";
import { AUDIT_AREAS, AUDIT_FIELDS, auditObject, auditSnapshot, auditTarget, auditTitle, changedAuditFields, groupAuditDays, type AuditEntry } from "@/lib/auditFieldLabels";
import { ActivityDetail } from "@/components/hub/ActivityDetail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Profile = { id: string; initials: string | null };

export function AuditLog({ profiles }: { profiles: readonly Profile[] }) {
  const navigate = useNavigate();
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [who, setWho] = useState(""); const [area, setArea] = useState("");
  const [selected, setSelected] = useState<AuditEntry | null>(null);
  const log = useQuery({ queryKey: ["audit", from, to, who, area], queryFn: async () => {
    let q = supabase.from("audit_log").select("*").order("changed_at", { ascending: false }).order("id", { ascending: false }).limit(500);
    if (from) q = q.gte("changed_at", new Date(from + "T00:00:00").toISOString());
    if (to) q = q.lte("changed_at", new Date(to + "T23:59:59.999").toISOString());
    if (who) q = q.eq("changed_by", who);
    if (area) q = q.eq("table_name", area);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data ?? [];
  } });
  const people = profiles.filter((p) => p.initials).sort((x, y) => compareLabels(x.initials ?? "", y.initials ?? ""));
  const groups = groupAuditDays(log.data ?? []);
  const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";
  return <>
    <div className="mb-4 flex flex-wrap items-end gap-3">
      <label className="text-sm">Von<Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="w-40" /></label>
      <label className="text-sm">Bis<Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="w-40" /></label>
      <label className="flex flex-col text-sm">Kürzel<select aria-label="Kürzel" className={sel} value={who} onChange={(e) => setWho(e.target.value)}><option value="">Alle</option>{people.map((p) => <option key={p.id} value={p.id}>{p.initials}</option>)}</select></label>
      <label className="flex flex-col text-sm">Bereich<select aria-label="Bereich" className={sel} value={area} onChange={(e) => setArea(e.target.value)}><option value="">Alle</option>{alphabetical(Object.entries(AUDIT_AREAS), ([, label]) => label).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      {(from || to || who || area) && <Button variant="outline" size="sm" onClick={() => { setFrom(""); setTo(""); setWho(""); setArea(""); }}>Filter zurücksetzen</Button>}
    </div>
    {log.isPending ? <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />Protokoll wird geladen …</p>
      : log.isError ? <p role="alert" className="text-sm text-destructive">Protokoll konnte nicht geladen werden.<Button variant="link" onClick={() => void log.refetch()}>Erneut versuchen</Button></p>
      : !groups.length ? <p className="text-sm text-muted-foreground">Keine Einträge für diese Filter.</p>
      : <div key={[from, to, who, area, groups[0]?.day].join("|")} className="divide-y border-y">{groups.map((group) => <Collapsible key={group.day} defaultOpen={group.defaultOpen}>
        <CollapsibleTrigger asChild><Button variant="ghost" className="group h-auto w-full justify-start gap-3 rounded-none px-3 py-3 text-left" aria-label={`${group.label}, ${group.entries.length} Vorgänge`}>
          <ChevronDown className="h-4 w-4 shrink-0 -rotate-90 group-data-[state=open]:rotate-0" /><span className="font-semibold">{group.label}</span><span className="ml-auto text-xs text-muted-foreground">{group.entries.length} {group.entries.length === 1 ? "Vorgang" : "Vorgänge"}</span>
        </Button></CollapsibleTrigger>
        <CollapsibleContent><Table><TableHeader><TableRow><TableHead>Zeit</TableHead><TableHead>Bereich</TableHead><TableHead>Eintrag</TableHead><TableHead>Aktion</TableHead><TableHead>Von</TableHead></TableRow></TableHeader>
          <TableBody>{group.entries.map((entry) => {
            const fields = changedAuditFields(entry); const target = auditTarget(entry); const title = auditTitle(entry);
            const newsletter = entry.table_name === "newsletter_items" || entry.table_name === "newsletter_issues";
            return <TableRow key={entry.id}>
              <TableCell className="whitespace-nowrap align-top">{entry.changed_at ? new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" }).format(new Date(entry.changed_at)) : "–"}</TableCell>
              <TableCell className="align-top">{AUDIT_AREAS[entry.table_name ?? ""] ?? "Eintrag"}</TableCell>
              <TableCell className="max-w-md align-top">
                {entry.action !== "DELETE" && target?.table === "companies" ? <Button asChild variant="link" className="h-auto max-w-full justify-start whitespace-normal p-0 text-left"><Link to="/firmen/$id" params={{ id: target.id }}>{title}<ExternalLink className="h-3 w-3 shrink-0" /></Link></Button>
                  : <Button variant="link" className="h-auto max-w-full justify-start whitespace-normal p-0 text-left" onClick={() => { if (newsletter && entry.action !== "DELETE") void navigate({ to: "/newsletter" }); else setSelected(entry); }}>{title}<ExternalLink className="h-3 w-3 shrink-0" /></Button>}
                {fields.length > 0 && <div className="mt-1 break-words text-xs text-muted-foreground">Geändert: {fields.join(", ")}</div>}
              </TableCell>
              <TableCell className="align-top">{entry.action === "INSERT" ? "angelegt" : entry.action === "UPDATE" ? "geändert" : "gelöscht"}</TableCell>
              <TableCell className="align-top">{profiles.find((p) => p.id === entry.changed_by)?.initials ?? String(auditSnapshot(entry)['updated_by_initials'] ?? auditSnapshot(entry)['created_by_initials'] ?? "–")}</TableCell>
            </TableRow>;
          })}</TableBody></Table></CollapsibleContent>
      </Collapsible>)}</div>}
    {selected && <AuditEntryDetail entry={selected} onClose={() => setSelected(null)} />}
  </>;
}

function AuditEntryDetail({ entry, onClose }: { entry: AuditEntry; onClose: () => void }) {
  const target = auditTarget(entry);
  const live = useQuery({ queryKey: ["audit-detail", entry.id], enabled: entry.action !== "DELETE" && Boolean(target), queryFn: async () => {
    if (!target) return null;
    const { data, error } = target.table === "events"
      ? await supabase.from("events").select("*, attendance(*)").eq("id", target.id).maybeSingle()
      : await supabase.from(target.table).select("*").eq("id", target.id).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  } });
  if (entry.action !== "DELETE" && target && live.isPending) return <Dialog open onOpenChange={(open) => !open && onClose()}><DialogContent><DialogHeader><DialogTitle>{auditTitle(entry)}</DialogTitle></DialogHeader><p role="status">Eintrag wird geladen …</p></DialogContent></Dialog>;
  if (entry.action !== "DELETE" && target && live.isError) return <Dialog open onOpenChange={(open) => !open && onClose()}><DialogContent><DialogHeader><DialogTitle>{auditTitle(entry)}</DialogTitle></DialogHeader><p role="alert" className="text-destructive">Eintrag konnte nicht geladen werden.</p><Button variant="outline" onClick={() => void live.refetch()}>Erneut versuchen</Button></DialogContent></Dialog>;
  const liveTitle = auditObject(live.data)['title'];
  if (live.data && target?.table !== "companies") return <ActivityDetail title={typeof liveTitle === "string" ? liveTitle : auditTitle(entry)} raw={live.data} onClose={onClose} />;
  const snapshot = auditSnapshot(entry);
  const fields = Object.entries(snapshot).filter(([key, value]) => AUDIT_FIELDS[key] && value !== null && value !== "" && !key.endsWith("_id") && !key.endsWith("_ids"));
  return <Dialog open onOpenChange={(open) => !open && onClose()}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{auditTitle(entry)} – letzter protokollierter Stand</DialogTitle></DialogHeader>
    <p className="text-sm text-muted-foreground">{entry.action === "DELETE" ? "Dieser Eintrag wurde gelöscht." : "Der ursprüngliche Eintrag ist nicht mehr verfügbar."} {fmtDateTime(entry.changed_at)}</p>
    <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-4 gap-y-2 text-sm">{fields.map(([key, value]) => <div key={key} className="contents"><dt className="text-muted-foreground">{AUDIT_FIELDS[key]}</dt><dd className="whitespace-pre-wrap break-words">{typeof value === "boolean" ? value ? "Ja" : "Nein" : Array.isArray(value) ? value.join(", ") : typeof value === "object" ? "–" : String(value)}</dd></div>)}</dl>
  </DialogContent></Dialog>;
}
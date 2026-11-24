import { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Search, X, ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ActivityDetail } from "@/components/hub/ActivityDetail";
import { NewsletterDialog } from "@/components/hub/NewsletterDialog";
import { buildHubSearchIndex, searchHub, type SearchArea, type SearchResult } from "@/lib/hubSearch";
import { hubSearchQuery } from "@/lib/hubSearchQuery";
import { fmtDate } from "@/lib/hub";

export function HubSearch({ userId, areas }: { userId: string; areas: readonly SearchArea[] }) {
  const id = useId(); const input = useRef<HTMLInputElement>(null); const navigate = useNavigate();
  const [query, setQuery] = useState(""); const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1); const [selected, setSelected] = useState<SearchResult | null>(null);
  const search = useQuery({ ...hubSearchQuery(userId), enabled: open && Boolean(query.trim()), refetchOnMount: "always" });
  const empty = { companies: [], visits: [], events: [], projects: [], items: [], issues: [] };
  const results = searchHub(buildHubSearchIndex(search.data ?? empty, areas), query);
  const expanded = open && Boolean(query.trim());
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); input.current?.focus(); setOpen(true); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  useEffect(() => { if (expanded && active >= 0) document.getElementById(`${id}-result-${active}`)?.scrollIntoView({ block: "nearest" }); }, [active, expanded, id]);
  const close = () => setSelected(null);
  function choose(result: SearchResult) {
    setOpen(false); setActive(-1); setQuery("");
    if (result.kind === "company") { void navigate({ to: "/firmen/$id", params: { id: result.id } }); return; }
    if (result.kind === "area" && result.to) { void navigate({ to: result.to }); return; }
    setSelected(result);
  }
  const data = search.data;
  const activity = selected?.kind === "visit" ? data?.visits.find((row) => row.id === selected.id)
    : selected?.kind === "event" ? data?.events.find((row) => row.id === selected.id)
    : selected?.kind === "project" ? data?.projects.find((row) => row.id === selected.id) : null;
  const item = selected?.kind === "newsletter" ? data?.items.find((row) => row.id === selected.id) : null;
  const issue = selected?.kind === "issue" ? data?.issues.find((row) => row.id === selected.id) : null;
  return <>
    <div className="border-b px-3 py-3">
      <Popover open={expanded} onOpenChange={setOpen}>
        <PopoverAnchor asChild><div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input ref={input} role="combobox" aria-label="Hub durchsuchen" aria-autocomplete="list" aria-expanded={expanded}
            aria-controls={`${id}-results`} aria-activedescendant={expanded && active >= 0 && results[active] ? `${id}-result-${active}` : undefined}
            autoComplete="off" placeholder="Hub durchsuchen …" className="bg-background pl-9 pr-8" value={query}
            onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); setActive(-1); }}
            onKeyDown={(event) => {
              if (event.key === "Escape") { setOpen(false); setActive(-1); }
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault(); setOpen(true);
                setActive((previous) => results.length ? (previous < 0 ? (event.key === "ArrowDown" ? 0 : results.length - 1) : (previous + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length) : -1);
              }
              const result = results[active];
              if (event.key === "Enter" && expanded && result) { event.preventDefault(); choose(result); }
            }} />
          {query && <Button variant="ghost" size="icon" className="absolute right-0.5 top-0.5 h-8 w-7" aria-label="Hub-Suche zurücksetzen" title="Suche zurücksetzen" onClick={() => { setQuery(""); setActive(-1); input.current?.focus(); }}><X className="h-3.5 w-3.5" /></Button>}
        </div></PopoverAnchor>
        <PopoverContent align="start" className="w-[420px] max-w-[80vw] p-0" onOpenAutoFocus={(event) => event.preventDefault()} onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => { if (event.target === input.current) event.preventDefault(); }}>
          <div className="flex items-center justify-between border-b px-3 py-2 text-sm"><span className="font-semibold">Suchergebnisse</span><span className="text-muted-foreground">{results.length}</span></div>
          {search.isFetching && <div role="status" className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />Einträge werden gesucht …</div>}
          {search.isError && <div role="alert" className="px-3 py-2 text-sm text-destructive">Einträge konnten nicht geladen werden.<Button variant="link" size="sm" onClick={() => void search.refetch()}>Erneut versuchen</Button></div>}
          <div id={`${id}-results`} role="listbox" aria-label="Hub-Suchergebnisse" className="max-h-[55vh] overflow-y-auto">
            {results.map((result, index) => <div key={`${result.kind}-${result.id}`}>
              {results[index - 1]?.group !== result.group && <div role="presentation" className="bg-muted/50 px-3 py-1.5 text-xs font-semibold text-muted-foreground">{result.group}</div>}
              <Button id={`${id}-result-${index}`} role="option" aria-selected={active === index} variant="ghost"
                className={`h-auto w-full justify-between gap-3 whitespace-normal rounded-none px-3 py-2.5 text-left ${active === index ? "bg-accent text-accent-foreground" : ""}`}
                onMouseDown={(event) => event.preventDefault()} onClick={() => choose(result)}>
                <span className="min-w-0 break-words"><span className="block">{result.title}</span>{result.subtitle && <span className="block text-xs font-normal text-muted-foreground">{result.subtitle}</span>}</span><ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </Button>
            </div>)}
            {!results.length && !search.isFetching && !search.isError && <div className="px-3 py-5 text-sm text-muted-foreground">Keine passenden Einträge.</div>}
          </div>
        </PopoverContent>
      </Popover>
    </div>
    {activity && <ActivityDetail title={selected?.title ?? ""} raw={activity} onClose={close} />}
    {item?.issue_id && <NewsletterDialog item={item} issueId={item.issue_id} responsible={item.created_by_initials ?? ""} readOnly onClose={close} />}
    {issue && <Dialog open onOpenChange={(value) => !value && close()}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{issue.name}</DialogTitle></DialogHeader><dl className="grid grid-cols-[auto_1fr] gap-3 text-sm"><dt className="text-muted-foreground">Frist</dt><dd>{fmtDate(issue.deadline) || "–"}</dd><dt className="text-muted-foreground">Status</dt><dd>{issue.closed_at ? "Veröffentlicht" : "Offen"}</dd><dt className="text-muted-foreground">Angelegt durch:</dt><dd>{issue.created_by_initials || "–"}</dd></dl><Button variant="outline" onClick={() => { close(); void navigate({ to: "/newsletter" }); }}>Newsletter öffnen</Button></DialogContent></Dialog>}
  </>;
}
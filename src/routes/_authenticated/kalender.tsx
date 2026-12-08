import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Clock, MapPin } from "lucide-react";
import { getUpcomingEvents } from "@/lib/calendar.functions";
import { berlinDay, groupByDay, type CalendarEvent } from "@/lib/calendar";
import { calendarQuery } from "@/components/hub/CalendarBlock";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/kalender")({
  head: () => ({ meta: [{ title: "Kalender · Trafo-Hub" }] }),
  component: KalenderPage,
});

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const time = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
const longDay = (k: string) => new Date(k + "T12:00:00Z").toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" });

function when(e: CalendarEvent, dayKey: string) {
  if (e.allDay) return "ganztägig";
  const s = berlinDay(e.start) === dayKey ? time(e.start) : "ab 00:00";
  const en = berlinDay(e.end) === dayKey ? time(e.end) : "24:00";
  return `${s}–${en} Uhr`;
}

function KalenderPage() {
  const fetchEvents = useServerFn(getUpcomingEvents);
  const q = useQuery(calendarQuery(() => fetchEvents()));
  const byDay = useMemo(() => groupByDay(q.data?.events ?? []), [q.data]);
  const today = berlinDay(new Date().toISOString());
  const [selected, setSelected] = useState<string | null>(null);
  const days = Array.from({ length: 31 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`);
  const offset = 1; // 01.12.2026 ist ein Dienstag
  const agenda = (selected ? [selected] : days).filter((d) => (byDay.get(d)?.length ?? 0) > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Kalender</h1>
        <p className="text-sm text-muted-foreground">Gemeinsamer Outlook-Kalender · Dezember 2026</p>
      </div>
      {q.isLoading ? <p className="text-sm text-muted-foreground">Termine werden geladen…</p>
        : q.isError ? <p className="text-sm text-destructive">Termine konnten nicht geladen werden.</p>
        : !q.data?.configured ? <p className="text-sm text-muted-foreground">Noch kein Kalender hinterlegt. Super-Admins tragen den Link am Dashboard-Baustein „Anstehende Termine“ ein.</p>
        : q.data.error ? <p className="text-sm text-destructive">{q.data.error}</p>
        : <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card><CardContent className="pt-6">
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground">{WEEKDAYS.map((w) => <div key={w}>{w}</div>)}</div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {Array.from({ length: offset }, (_, i) => <div key={`e${i}`} />)}
              {days.map((d) => {
                const evs = byDay.get(d) ?? [];
                return (
                  <button key={d} type="button" onClick={() => setSelected(selected === d ? null : d)} aria-label={longDay(d)} aria-pressed={selected === d}
                    className={cn("flex min-h-24 min-w-0 flex-col rounded-md border p-1 text-left text-xs transition-colors hover:bg-muted",
                      selected === d && "border-primary ring-2 ring-primary/30", d === today && "bg-primary/5")}>
                    <span className={cn("mb-1 font-semibold", d === today && "text-primary")}>{Number(d.slice(8))}</span>
                    {evs.slice(0, 3).map((e) => <span key={e.id} className="truncate rounded bg-primary/10 px-1 text-[11px] text-foreground">{e.allDay ? "" : time(e.start) + " "}{e.title}</span>)}
                    {evs.length > 3 && <span className="text-[11px] text-muted-foreground">+{evs.length - 3} weitere</span>}
                  </button>
                );
              })}
            </div>
          </CardContent></Card>
          <div className="space-y-4">
            {selected && <button type="button" className="text-sm text-primary underline" onClick={() => setSelected(null)}>Alle Tage anzeigen</button>}
            {agenda.length === 0 ? <p className="text-sm text-muted-foreground">{selected ? "An diesem Tag gibt es keine Termine." : "Im Dezember gibt es keine Termine."}</p>
              : agenda.map((d) => (
                <section key={d}>
                  <h2 className={cn("mb-2 font-semibold", d === today && "text-primary")}>{longDay(d)}{d === today ? " · heute" : ""}</h2>
                  <ul className="divide-y rounded-md border">{(byDay.get(d) ?? []).map((e) => (
                    <li key={e.id} className="space-y-0.5 p-3">
                      <div className="font-medium">{e.title}</div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground"><Clock className="h-3 w-3 shrink-0" />{when(e, d)}</div>
                      {e.location && <div className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3 w-3 shrink-0" /><span className="min-w-0 truncate">{e.location}</span></div>}
                      {e.description.trim() && <p className="whitespace-pre-line text-sm text-muted-foreground line-clamp-4">{e.description.trim()}</p>}
                    </li>))}</ul>
                </section>))}
          </div>
        </div>}
    </div>
  );
}

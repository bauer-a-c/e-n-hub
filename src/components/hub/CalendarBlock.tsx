import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, MapPin, Settings2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe, useSetting } from "@/lib/hub";
import { getUpcomingEvents } from "@/lib/calendar.functions";
import { isCalendarUrl, type CalendarEvent } from "@/lib/calendar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const day = (d: Date) => d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "Europe/Berlin" });
const time = (d: Date) => d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

function when(e: CalendarEvent) {
  const s = new Date(e.start); const en = new Date(e.end);
  if (e.allDay) return `${day(s)} · ganztägig`;
  return `${day(s)} · ${time(s)}–${time(en)} Uhr`;
}

export const calendarQuery = (fetchEvents: () => Promise<Awaited<ReturnType<typeof getUpcomingEvents>>>) => ({ queryKey: ["calendar-events"], queryFn: () => fetchEvents(), refetchInterval: 15 * 60_000, staleTime: 5 * 60_000 });

export function CalendarBlock() {
  const { data: me } = useMe(); const qc = useQueryClient();
  const fetchEvents = useServerFn(getUpcomingEvents);
  const { data: setting } = useSetting<{ url?: string }>("calendar");
  const q = useQuery(calendarQuery(() => fetchEvents()));
  const isLead = me?.role === "lead_admin";
  const [url, setUrl] = useState(""); const [open, setOpen] = useState(false);

  async function saveUrl() {
    if (url.trim() && !isCalendarUrl(url)) return void toast.error("Bitte einen https- oder webcal-Link (ICS) eingeben.");
    const { error } = await supabase.from("app_settings").upsert({ key: "calendar", value: { url: url.trim() }, updated_at: new Date().toISOString() });
    if (error) return void toast.error(error.message);
    toast.success("Kalender gespeichert."); setOpen(false);
    qc.invalidateQueries({ queryKey: ["setting", "calendar"] }); qc.invalidateQueries({ queryKey: ["calendar-events"] });
  }

  const data = q.data;
  const now = new Date().toISOString();
  const upcoming = (data?.events ?? []).filter((e) => e.end > now).slice(0, 6);
  return (
    <Card><CardContent className="pt-6">
      <div className="mb-2 flex items-center justify-between gap-2"><Button asChild size="sm" variant="outline"><Link to="/kalender">Zum Kalender</Link></Button>
      {isLead && <div>
        <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) setUrl(setting?.url ?? ""); }}>
          <PopoverTrigger asChild><Button size="sm" variant="ghost"><Settings2 className="mr-1 h-4 w-4" />Kalender einstellen</Button></PopoverTrigger>
          <PopoverContent className="w-96 space-y-2">
            <p className="text-sm">ICS-Link des Outlook-Kalenders</p>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://outlook.office365.com/…/calendar.ics" aria-label="ICS-Link" />
            <Button size="sm" onClick={saveUrl}>Speichern</Button>
          </PopoverContent>
        </Popover></div>}</div>
      {q.isLoading ? <p className="text-sm text-muted-foreground">Termine werden geladen…</p>
        : q.isError ? <p className="text-sm text-destructive">Termine konnten nicht geladen werden.</p>
        : !data?.configured ? <p className="text-sm text-muted-foreground">Noch kein Kalender hinterlegt.{isLead ? " Über „Kalender einstellen“ den ICS-Link aus Outlook eintragen." : ""}</p>
        : data.error ? <p className="text-sm text-destructive">{data.error}</p>
        : upcoming.length === 0 ? <p className="text-sm text-muted-foreground">Keine Termine in den nächsten 60 Tagen.</p>
        : <ul className="divide-y">{upcoming.map((e) => (
          <li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-2">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <div className="truncate font-medium">{e.title}</div>
              <div className="text-sm text-muted-foreground">{when(e)}</div>
              {e.location && <div className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{e.location}</span></div>}
            </div>
          </li>))}</ul>}
    </CardContent></Card>
  );
}

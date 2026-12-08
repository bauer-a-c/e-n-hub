import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CALENDAR_WINDOW, isCalendarUrl, upcomingEvents, type CalendarEvent } from "./calendar";

export const getUpcomingEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ events: CalendarEvent[]; configured: boolean; error?: string }> => {
    const { data } = await context.supabase.from("app_settings").select("value").eq("key", "calendar").maybeSingle();
    const url = ((data?.value as { url?: string } | null)?.url ?? "").trim();
    if (!url) return { events: [], configured: false };
    if (!isCalendarUrl(url)) return { events: [], configured: true, error: "Die hinterlegte Kalenderadresse ist ungültig." };
    try {
      const res = await fetch(url.replace(/^webcal:/i, "https:"));
      if (!res.ok) { console.error("calendar fetch", res.status); return { events: [], configured: true, error: "Der Outlook-Kalender ist gerade nicht erreichbar." }; }
      return { events: upcomingEvents(await res.text(), CALENDAR_WINDOW.from, CALENDAR_WINDOW.to), configured: true };
    } catch (e) {
      console.error("calendar parse", e);
      return { events: [], configured: true, error: "Der Outlook-Kalender konnte nicht gelesen werden." };
    }
  });

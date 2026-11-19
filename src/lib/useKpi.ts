import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { inFilter, partnersOf, pkpi1, pkpi2, pkpi3, pkpi4, pkpi5, pkpi6, type Filter } from "@/lib/kpi";

export function useAllData() {
  return useQuery({ queryKey: ["alldata"], queryFn: async () => {
    const [v, e, a, p, c, t, r] = await Promise.all([
      supabase.from("visits").select("*").is("archived_at", null),
      supabase.from("events").select("*").is("archived_at", null),
      supabase.from("attendance").select("*"),
      supabase.from("projects").select("*").is("archived_at", null),
      supabase.from("companies").select("id,org_type,size,name,company_no,industry,city,place").is("archived_at", null),
      supabase.from("kpi_targets").select("*").order("sort"),
      supabase.from("regional_values").select("*").order("year"),
    ]);
    return { visits: v.data ?? [], events: e.data ?? [], attendance: a.data ?? [], projects: p.data ?? [], companies: c.data ?? [], targets: t.data ?? [], regional: r.data ?? [] };
  } });
}

export function useKpi(f: Filter) {
  const q = useAllData();
  const d = q.data;
  if (!d) return { loading: true as const };
  const visits = d.visits.filter((v) => inFilter(v.visit_date, partnersOf(v as any), f));
  const events = d.events.filter((e) => inFilter(e.date_from, partnersOf(e as any), f));
  const evIds = new Set(events.map((e) => e.id));
  const attendance = d.attendance.filter((a) => evIds.has(a.event_id));
  const projects = d.projects.filter((p) => inFilter(p.report_date, partnersOf(p as any), f));
  const target = (code: string) => Number(d.targets.find((t) => t.code === code)?.target ?? 100);
  return {
    loading: false as const, raw: d, target, targets: d.targets,
    p1: pkpi1(visits as any, d.companies as any), p2: pkpi2(visits as any, events as any, attendance), p3: pkpi3(events as any, attendance),
    p4: pkpi4(events as any, attendance), p5: pkpi5(projects as any), p6: pkpi6(visits as any),
  };
}

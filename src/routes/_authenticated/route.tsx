import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { LayoutDashboard, List, Building2, CalendarDays, FolderKanban, Factory, BarChart3, FileText, Settings, LogOut, Plus, Mail, CalendarRange } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe, ROLE_LABEL, isAdmin } from "@/lib/hub";
import { Logo } from "@/components/hub/Logo";
import { ProjectMark } from "@/components/hub/ProjectMark";
import { Button } from "@/components/ui/button";
import { Notices } from "@/components/hub/Notices";
import { ThemeToggle } from "@/components/hub/ThemeProvider";
import { HubSearch } from "@/components/hub/HubSearch";
import { ManualDialog } from "@/components/hub/ManualDialog";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Layout,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, parent: null },
  { to: "/aktivitaet-erfassen", label: "Aktivität erfassen", icon: Plus, parent: null },
  { to: "/aktivitaeten", label: "Aktivitäten", icon: List, parent: null },
  { to: "/besuche", label: "Unternehmensbesuche", icon: Building2, parent: "/aktivitaeten" },
  { to: "/veranstaltungen", label: "Workshops & Veranstaltungen", icon: CalendarDays, parent: "/aktivitaeten" },
  { to: "/projekte", label: "Projekte & Skizzen", icon: FolderKanban, parent: "/aktivitaeten" },
  { to: "/firmen", label: "Unternehmen und Organisationen", icon: Factory, parent: null },
  { to: "/kalender", label: "Kalender", icon: CalendarRange, parent: null },
  { to: "/newsletter", label: "Newsletter", icon: Mail, parent: null },
  { to: "/kpi", label: "KPI-Verwaltung", icon: BarChart3, parent: null },
  { to: "/berichte", label: "Berichte", icon: FileText, parent: null },
] as const;

function Layout() {
  const { data: me, isLoading } = useMe();
  const qc = useQueryClient(); const nav = useNavigate();
  useEffect(() => { if (me?.profile?.active) supabase.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", me.user.id).then(); }, [me?.user.id, me?.profile?.active]);

  async function signOut() { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); nav({ to: "/auth", replace: true }); }

  if (isLoading) return <div className="p-10 text-muted-foreground">Lädt …</div>;
  if (!me?.profile?.active) return (
    <div className="flex min-h-screen items-center justify-center p-6"><div className="max-w-md space-y-4 text-center">
      <Logo className="mx-auto h-12" />
      <h1 className="text-2xl">Zugang noch nicht freigeschaltet</h1>
      <p className="text-muted-foreground">Die Administration vergibt dein Kürzel und deine Organisation. Danach kannst du den Hub nutzen.</p>
      <Button variant="outline" onClick={signOut}>Abmelden</Button></div></div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="no-print sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r bg-sidebar">
        <div className="border-b p-5"><Logo className="h-10" /></div>
        <HubSearch key={me.user.id} userId={me.user.id} areas={isAdmin(me.role) ? [...NAV, { to: "/admin", label: "Administration" }] : NAV} />
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          <ul className="space-y-0.5">
            {NAV.filter((n) => n.parent === null).map((n) => (
              <li key={n.to}>
                <Link to={n.to} activeOptions={{ exact: true }} className="flex items-center gap-3 rounded-sm px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent" activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-semibold" }}>
                  <n.icon className="h-4 w-4 shrink-0" /><span>{n.label}</span>
                </Link>
                {NAV.some((child) => child.parent === n.to) && (
                  <ul className="mb-2 ml-5 space-y-0.5 border-l border-sidebar-border pl-2">
                    {NAV.filter((child) => child.parent === n.to).map((child) => (
                      <li key={child.to}>
                        <Link to={child.to} activeOptions={{ exact: true }} className="flex items-center gap-2 rounded-sm px-2 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent" activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-semibold" }}>
                          <child.icon className="h-3.5 w-3.5 shrink-0" /><span className="min-w-0 break-words">{child.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          {isAdmin(me.role) && (
            <Link to="/admin" className="flex items-center gap-3 rounded-sm px-3 py-2 text-sm hover:bg-sidebar-accent" activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-semibold" }}>
              <Settings className="h-4 w-4" />Administration
            </Link>
          )}
        </nav>
        <div className="border-t p-4 text-sm">
          <div className="font-semibold">{me.profile.full_name}</div>
          <div className="text-muted-foreground">{me.profile.initials} · {ROLE_LABEL[me.role]}</div>
          <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={signOut}><LogOut className="mr-2 h-4 w-4" />Abmelden</Button>
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="no-print flex items-center justify-end gap-2 border-b px-8 py-2"><Notices userId={me.user.id} /><ManualDialog /><ThemeToggle /></div>
        <div className="flex-1 p-8"><Outlet /></div>
        <ProjectMark />
      </main>
    </div>
  );
}

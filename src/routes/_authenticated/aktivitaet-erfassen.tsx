import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, CalendarDays, FolderKanban, Presentation, Plus } from "lucide-react";
import { useMe } from "@/lib/hub";
import { initialActivityPartners } from "@/lib/activityPartners";
import { initialActivityInitials } from "@/lib/activityInitials";
import { alphabetical } from "@/lib/sorting";
import { PageHeader } from "@/components/hub/PageHeader";
import { VisitDialog } from "@/components/hub/VisitDialog";
import { EventDialog } from "@/components/hub/EventDialog";
import { ProjectDialog } from "@/components/hub/ProjectDialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/aktivitaet-erfassen")({
  head: () => ({ meta: [
    { title: "Aktivität erfassen – Trafo-Hub" },
    { name: "description", content: "Unternehmensbesuche, Workshops, Veranstaltungen sowie Projekte und Skizzen im Trafo-Hub erfassen." },
    { property: "og:title", content: "Aktivität erfassen – Trafo-Hub" },
    { property: "og:description", content: "Neue Unternehmensbesuche, Workshops, Veranstaltungen, Projekte und Skizzen erfassen." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Page,
});

const activities = alphabetical([
  { id: "visit", label: "Unternehmensbesuch", icon: Building2 },
  { id: "workshop", label: "Workshop", icon: Presentation },
  { id: "event", label: "Veranstaltung", icon: CalendarDays },
  { id: "project", label: "Projekt / Skizze", icon: FolderKanban },
] as const, (activity) => activity.label);
type ActivityKind = (typeof activities)[number]["id"];

function Page() {
  const { data: me } = useMe();
  const [draft, setDraft] = useState<{ kind: ActivityKind; data: Record<string, unknown> } | null>(null);
  function open(kind: ActivityKind) {
    setDraft({ kind, data: {
      partner_org_ids: initialActivityPartners(me?.profile?.org_id), responsible_initials: initialActivityInitials(me?.profile?.initials),
      ...(kind === "workshop" ? { kind: "workshop" } : {}),
      ...(kind === "event" ? { kind: "veranstaltung" } : {}),
      ...(kind === "project" ? { report_date: new Date().toISOString().slice(0, 10) } : {}),
    } });
  }
  const close = () => setDraft(null);
  return (
    <>
      <PageHeader title="Aktivität erfassen" />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {activities.map((activity) => (
          <section key={activity.id} className="flex min-h-52 flex-col items-start rounded-sm border bg-card p-6 text-card-foreground">
            <activity.icon className="mb-4 h-8 w-8 text-primary" aria-hidden="true" />
            <h2 className="mb-6 text-xl">{activity.label}</h2>
            <Button className="mt-auto" onClick={() => open(activity.id)} aria-label={`${activity.label} erfassen`}>
              <Plus className="mr-2 h-4 w-4" />Erfassen
            </Button>
          </section>
        ))}
      </div>
      {draft?.kind === "visit" && <VisitDialog visit={draft.data} onClose={close} />}
      {(draft?.kind === "workshop" || draft?.kind === "event") && <EventDialog ev={draft.data} onClose={close} />}
      {draft?.kind === "project" && <ProjectDialog project={draft.data} onClose={close} />}
    </>
  );
}

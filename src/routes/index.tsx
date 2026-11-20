import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Trafo-Hub" }, { name: "description", content: "Trafo-Hub: Aktivitäten erfassen, KPIs auswerten, Berichte erstellen." },
    { property: "og:title", content: "Trafo-Hub" }, { property: "og:description", content: "Aktivitäten erfassen, KPIs auswerten, Berichte erstellen." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  beforeLoad: () => { throw redirect({ to: "/dashboard" }); },
});

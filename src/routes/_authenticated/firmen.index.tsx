import { createFileRoute } from "@tanstack/react-router";
import { FirmenList } from "@/components/hub/FirmenList";
export const Route = createFileRoute("/_authenticated/firmen/")({
  head: () => ({ meta: [{ title: "Unternehmen – Trafo-Hub" }, { name: "description", content: "Zentrale Unternehmensdatenbank des Trafo-Hubs." }, { property: "og:title", content: "Unternehmen – Trafo-Hub" }, { property: "og:description", content: "Zentrale Unternehmensdatenbank." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: FirmenList,
});

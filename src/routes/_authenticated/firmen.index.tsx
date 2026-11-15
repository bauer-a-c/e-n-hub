import { createFileRoute } from "@tanstack/react-router";
import { FirmenList } from "@/components/hub/FirmenList";
export const Route = createFileRoute("/_authenticated/firmen/")({
  head: () => ({ meta: [{ title: "Firmen – Trafo-Hub" }, { name: "description", content: "Zentrale Firmendatenbank des Trafo-Hubs." }, { property: "og:title", content: "Firmen – Trafo-Hub" }, { property: "og:description", content: "Zentrale Firmendatenbank." }] }),
  component: FirmenList,
});

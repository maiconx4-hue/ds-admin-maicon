import { createFileRoute } from "@tanstack/react-router";
import { fleetQuery, Dashboard } from "@/components/fleet/Dashboard";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Frota Painel — Dashboard de Frota e Condutores" },
      { name: "description", content: "KPIs, gráficos e edição rápida da frota, sincronizados com Google Sheets." },
      { property: "og:title", content: "Frota Painel — Dashboard de Frota" },
      { property: "og:description", content: "KPIs, gráficos e edição rápida da frota, sincronizados com Google Sheets." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(fleetQuery),
  component: Dashboard,
});

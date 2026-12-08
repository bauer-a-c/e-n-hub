export const DASHBOARD_BLOCKS: Record<string, string> = {
  kpi: "KPI-Übersicht",
  overview: "Projektübersicht",
  partners: "Projektpartner",
  advisory: "Projektbeirat",
  documents: "Wichtigste Dokumente",
  status: "Eingabestatus",
  calendar: "Anstehende Termine",
};

export type DashboardAvailability = { unavailable?: string[] };

export function availableDashboardBlocks(settings: DashboardAvailability = {}) {
  return Object.keys(DASHBOARD_BLOCKS).filter((key) => !settings.unavailable?.includes(key));
}

export function visibleDashboardLayout(layout: string[], settings: DashboardAvailability = {}) {
  const available = availableDashboardBlocks(settings);
  return layout.filter((key) => available.includes(key));
}
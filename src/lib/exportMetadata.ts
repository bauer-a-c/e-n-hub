export type ExportFilter = { label: string; value: string | null | undefined };
export type ExportSpec = { section: string; description: string; filters?: ExportFilter[]; scope?: string };

const pad = (n: number) => String(n).padStart(2, "0");
export const exportDate = (d: Date) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
const displayDate = (s: string) => { const [y, m, d] = s.split("-"); return y && m && d ? `${d}.${m}.${y}` : s; };
export function periodFilters(f: { from?: string | undefined; to?: string | undefined; org?: string | undefined }, orgs: { id: string; code: string }[] = []): ExportFilter[] {
  return [
    { label: "Partner", value: f.org ? orgs.find((o) => o.id === f.org)?.code ?? "Ausgewählte Organisation" : "" },
    { label: "Zeitraum", value: f.from && f.to ? `${displayDate(f.from)}–${displayDate(f.to)}` : f.from ? `ab ${displayDate(f.from)}` : f.to ? `bis ${displayDate(f.to)}` : "" },
  ];
}
export function exportMetadata(spec: ExportSpec, now = new Date()) {
  const filters = (spec.filters ?? []).filter((f) => f.value?.trim() && f.value !== "__all");
  const suffix = filters.map((f) => ["Partner", "Zeitraum"].includes(f.label) ? f.value : `${f.label} ${f.value}`).join(", ");
  const safe = (s: string) => s.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim();
  const stem = safe(`${exportDate(now)}_${spec.section}_${spec.description}${suffix ? ` (${suffix})` : ""}`);
  const filename = `${stem.length > 220 ? `${stem.slice(0, 217)}...` : stem}.xlsx`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const notice = `Exportiert am ${displayDate(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`)} um ${time} Uhr (lokale Zeit) | ${spec.section}: ${spec.description} | ${filters.length ? `Aktive Filter: ${filters.map((f) => `${f.label}: ${f.value}`).join("; ")}` : "Keine zusätzlichen Filter aktiv"} | Umfang: ${spec.scope ?? "In dieser Ansicht zugängliche, nicht archivierte Einträge"}`;
  return { filename, notice };
}

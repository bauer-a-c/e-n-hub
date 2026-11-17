import { Input } from "@/components/ui/input";
import { OptionSelect } from "@/components/hub/Fields";
import { useOrgs } from "@/lib/hub";
import type { Filter } from "@/lib/kpi";
export function FilterBar({ value, onChange, hideOrg }: { value: Filter; onChange: (f: Filter) => void; hideOrg?: boolean }) {
  const orgs = useOrgs();
  return (
    <div className="no-print mb-6 flex flex-wrap items-end gap-3 rounded-sm bg-muted p-4">
      <label className="text-sm">Von<Input type="date" value={value.from ?? ""} max={value.to || undefined} onChange={(e) => onChange({ ...value, from: e.target.value || undefined })} /></label>
      <label className="text-sm">Bis<Input type="date" value={value.to ?? ""} min={value.from || undefined} onChange={(e) => onChange({ ...value, to: e.target.value || undefined })} /></label>
      {!hideOrg && <div className="w-64 text-sm">Organisation<OptionSelect value={value.org ?? "__all"} onChange={(v) => onChange({ ...value, org: v === "__all" ? undefined : v })} options={[{ value: "__all", label: "Alle Organisationen" }, ...orgs.map((o) => ({ value: o.id, label: o.name }))]} /></div>}
    </div>
  );
}

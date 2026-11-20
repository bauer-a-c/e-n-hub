import { useSetting } from "@/lib/hub";
import { visibleWz, type WzVisibility } from "@/lib/wzVisibility";

export function useWz() {
  const query = useSetting<WzVisibility>("wz_visibility");
  const divisions = visibleWz(query.data);
  return { ...query, divisions, options: divisions.map((d) => `${d.code} – ${d.title}`) };
}
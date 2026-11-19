import { useOptions } from "@/lib/hub";
// Platzhalter – greifen nur, solange in Administration → Drop-Downs anpassen keine Werte gepflegt sind.
export const WORK_PACKAGES = ["AP 1 (Platzhalter)", "AP 2 (Platzhalter)", "AP 3 (Platzhalter)", "AP 4 (Platzhalter)"];
export const SUB_ITEMS = ["Unterpunkt 1 (Platzhalter)", "Unterpunkt 2 (Platzhalter)", "Unterpunkt 3 (Platzhalter)"];
export function useWorkPackages() { const v = useOptions("work_package"); return v.length ? v : WORK_PACKAGES; }
export function useSubItems() { const v = useOptions("sub_item"); return v.length ? v : SUB_ITEMS; }

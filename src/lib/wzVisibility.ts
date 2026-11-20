import { WZ_DIVISIONS } from "@/lib/wz";

export type WzVisibility = { hidden_codes?: string[] };

export function visibleWz(settings: WzVisibility = {}) {
  const hidden = new Set(settings.hidden_codes ?? []);
  return WZ_DIVISIONS.filter((d) => !hidden.has(d.code));
}

export function setWzVisibility(settings: WzVisibility, codes: string[], visible: boolean): WzVisibility {
  const hidden = new Set(settings.hidden_codes ?? []);
  const known = new Set(WZ_DIVISIONS.map((d) => d.code));
  for (const code of codes) {
    if (!known.has(code)) continue;
    if (visible) hidden.delete(code); else hidden.add(code);
  }
  return { hidden_codes: [...hidden].sort() };
}
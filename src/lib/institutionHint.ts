const WORDS = ["stadt", "gemeinde", "kommune", "landkreis", "kreis", "amt", "behörde", "verband"];

/** True when a name suggests a public body that should be recorded as "Institution". */
export function looksLikeInstitution(name?: string | null): boolean {
  const tokens = (name ?? "").toLowerCase().split(/[^a-zäöüß]+/).filter(Boolean);
  return tokens.some((t) => WORDS.some((w) => t === w || t.startsWith(w) || t.endsWith(w)));
}

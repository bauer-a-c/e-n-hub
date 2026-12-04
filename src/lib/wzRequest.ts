/** Beantragte (noch nicht freigeschaltete) Wirtschaftszweige werden als Freitext mit diesem Präfix gespeichert. */
export const WZ_REQUEST_PREFIX = "Beantragt: ";
export const isWzRequest = (industry?: string | null) => !!industry && industry.startsWith(WZ_REQUEST_PREFIX);
export const wzRequestText = (industry?: string | null) => (isWzRequest(industry) ? industry!.slice(WZ_REQUEST_PREFIX.length) : "");
export const toWzRequest = (wish: string) => { const t = wish.trim(); return t ? `${WZ_REQUEST_PREFIX}${t}` : ""; };
/** Suche nach Code oder Bezeichnung, unabhängig von Groß-/Kleinschreibung. */
export const matchesWz = (option: string, q: string) => option.toLocaleLowerCase("de").includes(q.trim().toLocaleLowerCase("de"));

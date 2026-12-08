// Veranstaltungsabrechnung nach Vorlage „Abrechnung Veranstaltung TRANSFORMOTIVE“.
export type BillingRow = { label: string; firma?: string; position: string; cost: string; receipt: string };
export type BillingSection = { key: string; title: string; rows: BillingRow[] };
export type Billing = {
  event_name: string; event_type: string; cost_center: string; employer: string; date: string; time: string; venue: string; initials: string;
  sections: BillingSection[]; travel_initials: string; lists_attached: boolean;
};

export const EVENT_TYPES = [
  "Durchführung Matchmaking Events F835 lfd. Nr. 4",
  "Kleine Veranstaltungen bis 29 Personen F835 lfd. Nr. 25",
  "Mittlere Veranstaltungen ab 30-70 Personen F835 lfd. Nr. 26",
  "Große Veranstaltungen „Konferenzen/Kickoff“ ab ca. 70 Personen F835 lfd. Nr. 27",
];

const r = (label: string, position = "-", firma?: string): BillingRow => ({ label, position, cost: "", receipt: "", ...(firma !== undefined ? { firma } : {}) });

export function defaultSections(): BillingSection[] {
  return [
    { key: "fees", title: "Teilnahmegebühren", rows: [r(""), r(""), r("")] },
    { key: "venue", title: "Veranstaltungsort", rows: [r("Gebühren für Raum/Halle"), r("Personal Veranstaltungsort"), r("Ausstattung")] },
    { key: "pr", title: "Öffentlichkeitsarbeit", rows: [r("Druckkosten Einladungen", "F843 lfd. Nr. 3"), r("Porto", "F843 lfd. Nr. 6"), r("Werbematerialien")] },
    { key: "catering", title: "Bewirtung", rows: [r("Essen", "F835 lfd. Nr. 5", ""), r("Essen", "F835 lfd. Nr. 5", ""), r("Essen", "F835 lfd. Nr. 5", ""), r("Getränke", "F835 lfd. Nr. 5", "")] },
    { key: "other", title: "Sonstiges", rows: [r("Referenten", "F835 lfd. Nr. 6"), r("Transport Pop-up-Stores", "F835 lfd. Nr. 30"), r("Verbrauchsmaterial")] },
  ];
}

/** Parses German or plain amounts ("1.234,50", "12,5", "12.5"); empty or invalid = 0. */
export function parseAmount(v: string | null | undefined): number {
  const s = (v ?? "").trim().replace(/\s|€/g, "");
  if (!s) return 0;
  const norm = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(norm);
  return Number.isFinite(n) ? n : 0;
}
export const sectionTotal = (s: BillingSection) => Math.round(s.rows.reduce((a, x) => a + parseAmount(x.cost), 0) * 100) / 100;
export const billingTotal = (b: Billing) => Math.round(b.sections.reduce((a, s) => a + sectionTotal(s), 0) * 100) / 100;
export const fmtEuro = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });

const de = (d?: string | null) => (d ? new Date(d).toLocaleDateString("de-DE") : "");

/** Stored billing wins; otherwise prefill from the event and the signed-in user's organization. */
export function initialBilling(ev: any, employer: string): Billing {
  const stored = ev?.billing as Partial<Billing> | null | undefined;
  const date = ev?.date_to && ev.date_to !== ev.date_from ? `${de(ev.date_from)} – ${de(ev.date_to)}` : de(ev?.date_from);
  const base: Billing = {
    event_name: ev?.title ?? "", event_type: "", cost_center: "6612 -223", employer, date, time: "", venue: ev?.location ?? "",
    initials: (ev?.responsible_initials ?? []).join(", "), sections: defaultSections(), travel_initials: "", lists_attached: false,
  };
  return stored ? { ...base, ...stored, sections: stored.sections?.length ? stored.sections : base.sections } : base;
}

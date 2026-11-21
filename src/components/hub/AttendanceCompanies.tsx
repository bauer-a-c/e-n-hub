import { useState } from "react";
import { Link } from "@tanstack/react-router";

type Co = { id: string; name: string };
type Att = { company_id: string | null; no_company_type?: string | null; attended: number; registered?: number };

export function AttendanceCompanies({ attendance, companies, fallbackIds = [] }: { attendance: Att[]; companies: Co[]; fallbackIds?: (string | null | undefined)[] }) {
  const [open, setOpen] = useState(false);
  const name = (a: Att) => (a.company_id ? companies.find((c) => c.id === a.company_id)?.name ?? "Unternehmen" : `Ohne Unternehmen (${a.no_company_type ?? "–"})`);
  const sorted = [...attendance].sort((a, b) => (b.attended || 0) - (a.attended || 0) || (b.registered || 0) - (a.registered || 0) || name(a).localeCompare(name(b)));
  const item = (a: Att, i: number) => (
    <div key={i} className="whitespace-nowrap">
      {a.company_id ? <Link to="/firmen/$id" params={{ id: a.company_id }} className="text-primary hover:underline">{name(a)}</Link> : <span>{name(a)}</span>}
      <span className="ml-1 text-xs text-muted-foreground">({a.attended || 0} TN)</span>
    </div>
  );
  if (!sorted.length) {
    const fs = fallbackIds.map((id) => companies.find((c) => c.id === id)).filter((c): c is Co => !!c);
    if (!fs.length) return <>–</>;
    return <div>{fs.map((c) => <div key={c.id}><Link to="/firmen/$id" params={{ id: c.id }} className="text-primary hover:underline">{c.name}</Link></div>)}</div>;
  }
  return (
    <div>
      {item(sorted[0]!, 0)}
      {sorted.length > 1 && <>
        {open && sorted.slice(1).map((a, i) => item(a, i + 1))}
        <button type="button" className="text-xs text-muted-foreground underline" onClick={() => setOpen(!open)}>{open ? "weniger ▴" : `+${sorted.length - 1} weitere ▾`}</button>
      </>}
    </div>
  );
}

import { useRef, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Image as ImageIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { progressPercent } from "@/lib/kpi";
import { download, elementToImage } from "@/lib/export";

export const C = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export function KpiCard({ code, title, value, target, extra, children, chartRef }: { code: string; title: string; value: number; target?: number; extra?: ReactNode; children?: ReactNode; chartRef?: (el: HTMLDivElement | null) => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  async function save(type: "png" | "jpeg") {
    if (!ref.current) return; const url = await elementToImage(ref.current, type); if (!url) return;
    download(await (await fetch(url)).blob(), `${code}.${type === "png" ? "png" : "jpg"}`);
  }
  const pct = target != null ? progressPercent(value, target) : null;
  return (
    <Card>
      <CardHeader className="pb-2"><div className="flex items-start justify-between gap-2">
        <div><div className="text-xs font-semibold uppercase tracking-wider text-primary">{code}</div><CardTitle className="font-display text-lg font-light">{title}</CardTitle></div>
        {children && <div className="no-print flex gap-1"><Button size="sm" variant="ghost" onClick={() => save("png")} title="Als PNG speichern"><ImageIcon className="h-4 w-4" />PNG</Button><Button size="sm" variant="ghost" onClick={() => save("jpeg")}>JPEG</Button></div>}
      </div></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-baseline gap-3"><span className="font-display text-4xl text-primary">{value.toLocaleString("de-DE")}</span>
          {target != null && <span className="text-sm text-muted-foreground">von Ziel {target.toLocaleString("de-DE")} · {pct}%</span>}</div>
        {pct != null && <Progress value={Math.min(100, pct)} />}
        {extra && <div className="text-sm text-muted-foreground">{extra}</div>}
        {children && <div ref={(el) => { ref.current = el; chartRef?.(el); }} className="h-56">{children}</div>}
      </CardContent>
    </Card>
  );
}

export function Bars({ data, keys, x = "quarter", stacked, horizontal }: { data: any[]; keys: string[]; x?: string; stacked?: boolean; horizontal?: boolean }) {
  return <ResponsiveContainer><BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ left: horizontal ? 40 : 0 }}>
    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
    {horizontal ? <><XAxis type="number" allowDecimals={false} fontSize={11} /><YAxis type="category" dataKey={x} width={140} fontSize={11} /></> : <><XAxis dataKey={x} fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /></>}
    <Tooltip />{keys.length > 1 && <Legend />}
    {keys.map((k, i) => <Bar key={k} dataKey={k} fill={C[i % C.length]!} {...(stacked ? { stackId: "a" } : {})} />)}
  </BarChart></ResponsiveContainer>;
}
export function Donut({ data }: { data: { name: string; value: number }[] }) {
  return <ResponsiveContainer><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>{data.map((_, i) => <Cell key={i} fill={C[i % C.length]!} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>;
}
export function Lines({ data }: { data: { year: number; value: number }[] }) {
  return <ResponsiveContainer><LineChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="year" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Line dataKey="value" stroke={C[0]} strokeWidth={2} /></LineChart></ResponsiveContainer>;
}

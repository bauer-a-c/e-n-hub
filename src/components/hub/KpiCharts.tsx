import { useRef, useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FileDown, Image as ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { progressPercent } from "@/lib/kpi";
import { download, elementToImage, elementToPdf } from "@/lib/export";

export const C = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export function KpiCard({ code, title, value, target, extra, children, chartRef, headerActions }: { code: string; title: string; value: number; target?: number; extra?: ReactNode; children?: ReactNode; chartRef?: (el: HTMLDivElement | null) => void; headerActions?: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  async function save() {
    if (!ref.current) return; const url = await elementToImage(ref.current); if (!url) return;
    download(await (await fetch(url)).blob(), `${code}.png`);
  }
  async function savePdf() {
    const el = ref.current;
    if (!el || pdfBusy) return;
    setPdfBusy(true);
    try {
      download(await elementToPdf(el, `${code} – ${title}`), `${code}.pdf`);
    } catch {
      toast.error("PDF-Export fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setPdfBusy(false);
    }
  }
  const pct = target != null ? progressPercent(value, target) : null;
  return (
    <Card ref={(el) => { ref.current = el; chartRef?.(el); }}>
      <CardHeader className="pb-2"><div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1"><div className="text-xs font-semibold uppercase tracking-wider text-primary">{code}</div><CardTitle className="font-display text-lg font-light">{title}</CardTitle></div>
        {(children || headerActions) && <div className="no-print flex shrink-0 gap-1">{headerActions}{children && <><Button size="sm" variant="ghost" onClick={save} title="Als PNG speichern"><ImageIcon className="h-4 w-4" />PNG</Button><Button size="sm" variant="ghost" onClick={savePdf} disabled={pdfBusy} aria-busy={pdfBusy} title="Als PDF speichern">{pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}PDF</Button></>}</div>}
      </div></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-baseline gap-3"><span className="font-display text-4xl text-primary">{value.toLocaleString("de-DE")}</span>
          {target != null && <span className="text-sm text-muted-foreground">von Ziel {target.toLocaleString("de-DE")} · {pct}%</span>}</div>
        {pct != null && <Progress value={Math.min(100, pct)} />}
        {extra && <div className="text-sm text-muted-foreground">{extra}</div>}
        {children && <div className="h-80">{children}</div>}
      </CardContent>
    </Card>
  );
}

function QuarterTick({ x = 0, y = 0, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const [year, quarter] = String(payload?.value ?? "").split(" ");
  return <text x={x} y={y} textAnchor="middle" fill="var(--foreground)" fontSize={12}>
    <tspan x={x} dy={16}>{quarter}</tspan><tspan x={x} dy={16}>{year}</tspan>
  </text>;
}

function WrapTick({ x = 0, y = 0, payload, width = 14 }: { x?: number; y?: number; payload?: { value: string }; width?: number }) {
  const words = String(payload?.value ?? "").split(" ");
  const lines: string[] = [];
  words.forEach((w) => {
    if (!lines.length || (lines[lines.length - 1]! + " " + w).length > width) lines.push(w);
    else lines[lines.length - 1] = lines[lines.length - 1] + " " + w;
  });
  const first = y;
  return <text x={x} y={first} textAnchor="middle" fill="var(--foreground)" fontSize={12}>
    {lines.map((l, i) => <tspan key={i} x={x} dy={i === 0 ? 8 : 14}>{l}</tspan>)}
  </text>;
}

export function Bars({ data, keys, x = "quarter", stacked, horizontal, valueName }: { data: any[]; keys: string[]; x?: string; stacked?: boolean; horizontal?: boolean; valueName?: string }) {
  const quarterly = x === "quarter" && !horizontal;
  return <ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 24, right: 24, bottom: 16, left: 12 }}>
    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
    <XAxis type={horizontal ? "number" : "category"} {...(horizontal ? {} : { dataKey: x })} allowDecimals={false} fontSize={12} stroke="var(--border)" tick={quarterly ? <QuarterTick /> : horizontal ? { fill: "var(--foreground)" } : <WrapTick width={14} />} tickLine={false} height={quarterly ? 68 : 88} interval={horizontal ? "preserveStartEnd" : 0} label={{ value: horizontal ? "Anzahl" : quarterly ? "Quartal / Jahr" : "", position: "insideBottom", offset: 0, fill: "var(--foreground)", fontSize: 12 }} />
    <YAxis type={horizontal ? "category" : "number"} {...(horizontal ? { dataKey: x, interval: 0 } : {})} width={horizontal ? 140 : 56} allowDecimals={false} fontSize={12} stroke="var(--border)" tick={{ fill: "var(--foreground)" }} tickLine={false} {...(horizontal ? {} : { label: { value: "Anzahl", angle: -90, position: "insideLeft" as const, fill: "var(--foreground)", fontSize: 12 } })} />
    <Tooltip formatter={(value, name, item) => [value, item.payload?.data_label || (name === "value" ? valueName || name : name)]} />{keys.length > 1 && <Legend wrapperStyle={{ paddingTop: 8 }} />}
    {keys.map((k, i) => <Bar key={k} dataKey={k} {...(k === "value" && valueName ? { name: valueName } : {})} fill={C[i % C.length] ?? "var(--chart-1)"} maxBarSize={48} isAnimationActive={false} {...(stacked ? { stackId: "a" } : {})}>
      <LabelList dataKey={k} position={horizontal ? "right" : stacked ? "center" : "top"} fill={stacked ? "var(--chart-label)" : "var(--foreground)"} fontSize={12} formatter={(value: unknown) => typeof value === "number" && value > 0 ? value.toLocaleString("de-DE") : ""} />
    </Bar>)}
  </BarChart></ResponsiveContainer>;
}
export function Donut({ data }: { data: { name: string; value: number }[] }) {
  return <ResponsiveContainer><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} isAnimationActive={false}>{data.map((_, i) => <Cell key={i} fill={C[i % C.length] ?? "var(--chart-1)"} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>;
}
export function Lines({ data, valueName = "Wert" }: { data: { year: number; value: number; data_label?: string | null }[]; valueName?: string }) {
  return <ResponsiveContainer><LineChart data={data} margin={{ top: 20, right: 24, bottom: 16, left: 12 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="year" fontSize={12} height={48} tick={{ fill: "var(--foreground)" }} label={{ value: "Jahr", position: "insideBottom", offset: 0, fill: "var(--foreground)", fontSize: 12 }} /><YAxis fontSize={12} tick={{ fill: "var(--foreground)" }} /><Tooltip formatter={(value, name, item) => [value, item.payload?.data_label || name]} /><Line dataKey="value" name={valueName} stroke={C[0]} strokeWidth={2} isAnimationActive={false} /></LineChart></ResponsiveContainer>;
}

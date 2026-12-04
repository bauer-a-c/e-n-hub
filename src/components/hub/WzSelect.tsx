import { useState } from "react";
import { AlertTriangle, Check, ChevronsUpDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { isWzRequest, matchesWz, toWzRequest, wzRequestText } from "@/lib/wzRequest";

export function WzRequestIcon({ industry }: { industry?: string | null | undefined }) {
  if (!isWzRequest(industry)) return null;
  return (
    <TooltipProvider delayDuration={100}><Tooltip><TooltipTrigger asChild>
      <button type="button" aria-label="Neuer Wirtschaftszweig beantragt" className="inline-flex shrink-0 align-middle text-amber-600"><AlertTriangle className="h-4 w-4" /></button>
    </TooltipTrigger><TooltipContent>Neuer Wirtschaftszweig beantragt</TooltipContent></Tooltip></TooltipProvider>
  );
}

/** Anzeige eines gespeicherten Wirtschaftszweigs inkl. Warnsymbol bei Antrag. */
export function WzText({ industry }: { industry?: string | null | undefined }) {
  return <span className="inline-flex items-center gap-1">{isWzRequest(industry) ? wzRequestText(industry) : industry}<WzRequestIcon industry={industry} /></span>;
}

/** Durchsuchbares WZ-Dropdown mit Knopf „Neuen Wirtschaftszweig beantragen“. */
export function WzSelect({ value, onChange, options, hiddenLabel = true }: { value?: string | null | undefined; onChange: (v: string) => void; options: string[]; hiddenLabel?: boolean }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState("");
  const requesting = isWzRequest(value);
  const [wish, setWish] = useState(wzRequestText(value));
  const [requestMode, setRequestMode] = useState(requesting);
  const list = options.filter((o) => matchesWz(o, q));
  const unknown = !!value && !requesting && !options.includes(value);
  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ(""); }}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" role="combobox" aria-label="Wirtschaftszweig auswählen" className="w-full justify-between font-normal" data-placeholder={!value && !requestMode ? "" : undefined} onKeyDown={(e) => { if (e.key === "Enter" || e.key === "ArrowDown") { e.preventDefault(); setOpen(true); } }}>
            <span className="min-w-0 truncate text-left">{requestMode ? "Neuer Wirtschaftszweig (Antrag)" : value ? `${value}${unknown && hiddenLabel ? " (ausgeblendet)" : ""}` : "Bitte wählen"}</span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="flex w-[--radix-popover-trigger-width] min-w-80 flex-col p-0" align="start">
          <div className="border-b p-2"><Input autoFocus placeholder="Code oder Bezeichnung suchen …" aria-label="Wirtschaftszweig suchen" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div role="listbox" aria-label="Wirtschaftszweige" className="max-h-64 overflow-y-auto p-1">
            {list.length === 0 && <p className="px-2 py-3 text-sm text-muted-foreground">Kein Wirtschaftszweig gefunden.</p>}
            {list.map((o) => (
              <button key={o} type="button" role="option" aria-selected={value === o} className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent" onClick={() => { onChange(o); setRequestMode(false); setOpen(false); setQ(""); }}>
                <Check className={`h-4 w-4 shrink-0 ${value === o ? "opacity-100" : "opacity-0"}`} /><span className="min-w-0">{o}</span>
              </button>
            ))}
          </div>
          <div className="border-t p-2">
            <Button type="button" className="w-full" onClick={() => { setRequestMode(true); onChange(toWzRequest(wish || q)); if (!wish && q) setWish(q); setOpen(false); setQ(""); }}>
              <Plus className="mr-2 h-4 w-4" />Neuen Wirtschaftszweig beantragen
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {requestMode && (
        <div className="flex items-center gap-2">
          <Input placeholder="Gewünschten Wirtschaftszweig eintragen" aria-label="Gewünschter Wirtschaftszweig" value={wish} onChange={(e) => { setWish(e.target.value); onChange(toWzRequest(e.target.value)); }} />
          {wish.trim() && <WzRequestIcon industry={toWzRequest(wish)} />}
        </div>
      )}
    </div>
  );
}

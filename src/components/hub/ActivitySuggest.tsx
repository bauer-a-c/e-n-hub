import { useState } from "react";
import { alphabetical } from "@/lib/sorting";
import { X, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";

export type SuggestOption = { value: string; label: string };

/** Freitext-Eingabe mit Vorschlägen bereits erfasster Aktivitäten. */
export function ActivitySuggest({ selected, text, options, onSelect, onText }: { selected: SuggestOption | null; text: string; options: SuggestOption[]; onSelect: (value: string) => void; onText: (text: string) => void }) {
  const [focus, setFocus] = useState(false);
  if (selected) return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
      <span>{selected.label}</span>
      <button type="button" aria-label="Auswahl entfernen" onClick={() => onSelect("")}><X className="h-4 w-4" /></button>
    </div>
  );
  const q = text.trim().toLowerCase();
  const hits = q ? alphabetical(options.filter((o) => o.label.toLowerCase().includes(q)), (o) => o.label).slice(0, 8) : [];
  return (
    <div className="relative">
      <Input value={text} placeholder="Aktivität eintippen …" onChange={(e) => onText(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)} />
      {focus && hits.length > 0 && (
        <div className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-md border bg-popover shadow-md">
          {hits.map((o) => <button type="button" key={o.value} className="block w-full px-3 py-2 text-left text-sm hover:bg-accent" onMouseDown={(e) => e.preventDefault()} onClick={() => { onSelect(o.value); setFocus(false); }}>{o.label}</button>)}
        </div>
      )}
      {q && <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><AlertTriangle className="h-3 w-3 text-status-yellow" />Nicht verknüpft – Vorschlag anklicken oder Aktivität später nachtragen.</p>}
    </div>
  );
}

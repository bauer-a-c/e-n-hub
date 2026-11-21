import { useId, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { titleSuggestions } from "@/lib/titleSearch";

export function TitleSearch({ value, onChange, titles, label = "Titel suchen" }: {
  value: string;
  onChange: (value: string) => void;
  titles: string[];
  label?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = titleSuggestions(titles, value);
  const expanded = open && !!value.trim();
  const choose = (title: string) => { onChange(title); setOpen(false); setActive(-1); };
  return (
    <div className="relative w-80 max-w-full text-sm" onBlur={(e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }}>
      <label htmlFor={id} className="mb-1 block">{label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input id={id} role="combobox" aria-autocomplete="list" aria-expanded={expanded}
          aria-controls={`${id}-list`} aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined}
          autoComplete="off" placeholder={label === "Titel suchen" ? "Titel eingeben …" : "Unternehmensname eingeben …"}
          className="pl-9 pr-10" value={value} onFocus={() => setOpen(true)}
          onChange={(e) => { onChange(e.target.value); setActive(-1); setOpen(true); }}
          onKeyDown={(e) => {
            if (e.key === "Escape") { setOpen(false); setActive(-1); }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault(); setOpen(true);
              setActive((index) => suggestions.length ? (index + (e.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length : -1);
            }
            const suggestion = suggestions[active];
            if (e.key === "Enter" && expanded && suggestion) { e.preventDefault(); choose(suggestion); }
          }} />
        {value && <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1 h-8 w-8"
          aria-label="Titelsuche zurücksetzen" title="Titelsuche zurücksetzen" onClick={() => { onChange(""); setOpen(false); setActive(-1); }}><X className="h-4 w-4" /></Button>}
      </div>
      {expanded && <div id={`${id}-list`} role="listbox" aria-label="Passende Titel" className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md">
        {suggestions.length ? suggestions.map((title, index) => <Button key={title} id={`${id}-option-${index}`} type="button"
          role="option" aria-selected={active === index} variant="ghost"
          className={`h-auto w-full justify-start whitespace-normal rounded-none px-3 py-2 text-left ${active === index ? "bg-accent text-accent-foreground" : ""}`}
          onMouseDown={(e) => e.preventDefault()} onClick={() => choose(title)}>{title}</Button>) : <div className="px-3 py-2 text-muted-foreground">Keine passenden Titel.</div>}
      </div>}
    </div>
  );
}
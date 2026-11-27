import { useState, type ReactNode } from "react";
import { alphabetical, sortedOptions } from "@/lib/sorting";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useCompanies, useOrgs } from "@/lib/hub";
import { X } from "lucide-react";
import { CompanyDialog } from "@/components/hub/CompanyDialog";
import { availableInitials } from "@/lib/activityInitials";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useActiveInitials = () => useQuery({ queryKey: ["active-initials"], queryFn: async () => ((await supabase.from("profiles").select("initials").eq("active", true)).data ?? []).map((x) => x.initials).filter(Boolean) as string[] });

export function Field({ label, required, children, hint }: { label: string; required?: boolean; children: ReactNode; hint?: string }) {
  return <div className="space-y-1.5"><Label>{label}{required && <span className="text-primary"> *</span>}</Label>{children}{hint && <p className="text-xs text-muted-foreground">{hint}</p>}</div>;
}

export function OptionSelect({ value, onChange, options, placeholder = "Bitte wählen" }: { value?: string | null | undefined; onChange: (v: string) => void; options: (string | { value: string; label: string; disabled?: boolean })[]; placeholder?: string }) {
  const opts = sortedOptions(options.map((o) => (typeof o === "string" ? { value: o, label: o, disabled: false } : o)));
  return (
    <Select {...(value ? { value } : {})} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>{opts.map((o) => <SelectItem key={o.value} value={o.value} disabled={o.disabled ?? false}>{o.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}

export function MultiSelect({ value, onChange, options }: { value: string[]; onChange: (v: string[]) => void; options: string[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-sm border p-3">
      {alphabetical(options, (o) => o).map((o) => (
        <label key={o} className="flex items-center gap-2 text-sm">
          <Checkbox checked={value.includes(o)} onCheckedChange={(c) => onChange(c ? [...value, o] : value.filter((x) => x !== o))} />{o}
        </label>
      ))}
    </div>
  );
}

export function CompanySearch({ value, onChange, exclude = [] }: { value?: string | null | undefined; onChange: (id: string) => void; exclude?: (string | null | undefined)[] }) {
  const { data: all = [] } = useCompanies();
  const companies = all.filter((c) => c.id === value || !exclude.includes(c.id));
  const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const [create, setCreate] = useState(false);
  const sel = companies.find((c) => c.id === value);
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className="w-full justify-between font-normal">
            {sel ? `${sel.name} (${sel.company_no})` : "Unternehmen suchen …"}<ChevronsUpDown className="h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder="Name eintippen …" value={q} onValueChange={setQ} />
            <CommandList>
              <CommandEmpty>Kein Unternehmen gefunden.</CommandEmpty>
              <CommandGroup>
                {companies.filter((c) => `${c.name} ${c.city} ${c.company_no}`.toLocaleLowerCase("de").includes(q.trim().toLocaleLowerCase("de"))).map((c) => (
                  <CommandItem key={c.id} value={`${c.name} ${c.city} ${c.company_no}`} onSelect={() => { onChange(c.id); setOpen(false); }}>
                    {c.name} <span className="ml-auto text-xs text-muted-foreground">{c.city} · {c.company_no}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
            <button type="button" className="flex w-full items-center gap-2 border-t px-3 py-2 text-sm text-primary" onClick={() => { setOpen(false); setCreate(true); }}>
              <Plus className="h-4 w-4" />Neues Unternehmen anlegen{q ? `: „${q}"` : ""}
            </button>
          </Command>
        </PopoverContent>
      </Popover>
      <CompanyDialog open={create} onOpenChange={setCreate} initialName={q} onSaved={(id) => onChange(id)} />
    </>
  );
}

export function OrgMultiSelect({ value, onChange, abbreviations = false }: { value: string[]; onChange: (v: string[]) => void; abbreviations?: boolean }) {
  const orgs = useOrgs();
  return (
    <div className="grid grid-cols-2 gap-2 rounded-sm border p-3">
      {alphabetical(orgs.filter((o) => o.active !== false || value.includes(o.id)), (o) => abbreviations ? o.code : o.name).map((o) => (
        <label key={o.id} className="flex items-center gap-2 text-sm">
          <Checkbox checked={value.includes(o.id)} onCheckedChange={(c) => onChange(c ? [...value, o.id] : value.filter((x) => x !== o.id))} />{abbreviations ? o.code : o.name}
        </label>
      ))}
    </div>
  );
}

export function CompanyMultiSearch({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { data: companies = [] } = useCompanies();
  return (
    <div className="space-y-2">
      {value.length > 0 && <div className="flex flex-wrap gap-1">{alphabetical(value, (id) => companies.find((c) => c.id === id)?.name ?? "Unternehmen").map((id) => (
        <span key={id} className="inline-flex items-center gap-1 rounded-sm border bg-muted px-2 py-0.5 text-sm">
          {companies.find((c) => c.id === id)?.name ?? "Unternehmen"}
          <button type="button" aria-label="Entfernen" onClick={() => onChange(value.filter((x) => x !== id))}><X className="h-3 w-3" /></button>
        </span>))}</div>}
      <CompanySearch key={value.join(",")} value={null} exclude={value} onChange={(id) => !value.includes(id) && onChange([...value, id])} />
    </div>
  );
}

export function InitialsMultiSelect({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { data: kz = [] } = useActiveInitials();
  const [open, setOpen] = useState(false); const [q, setQ] = useState("");
  const all = availableInitials(alphabetical([...new Set(kz)], (k) => k), value);
  const toggle = (k: string) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ(""); }}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className="w-full justify-between font-normal">
            {value.length ? alphabetical(value, (k) => k).join(", ") : "Kürzel auswählen …"}<ChevronsUpDown className="h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder="Kürzel suchen …" value={q} onValueChange={setQ} />
            <CommandList onWheel={(e) => e.stopPropagation()}>
              <CommandEmpty>{kz.length ? "Keine weiteren Kürzel." : "Keine aktiven Mitarbeiter mit Kürzel."}</CommandEmpty>
              <CommandGroup>
                {all.map((k) => (
                  <CommandItem key={k} value={k} onSelect={() => { toggle(k); setQ(""); }}>{k}</CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && <div className="flex flex-wrap gap-1">{alphabetical(value, (k) => k).map((k) => (
        <span key={k} className="inline-flex items-center gap-1 rounded-sm border bg-muted px-2 py-0.5 text-sm">
          {k}<button type="button" aria-label="Entfernen" onClick={() => toggle(k)}><X className="h-3 w-3" /></button>
        </span>))}</div>}
    </div>
  );
}

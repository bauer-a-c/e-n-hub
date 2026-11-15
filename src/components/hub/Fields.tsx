import { useState, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ChevronsUpDown, Plus } from "lucide-react";
import { useCompanies } from "@/lib/hub";
import { CompanyDialog } from "@/components/hub/CompanyDialog";

export function Field({ label, required, children, hint }: { label: string; required?: boolean; children: ReactNode; hint?: string }) {
  return <div className="space-y-1.5"><Label>{label}{required && <span className="text-primary"> *</span>}</Label>{children}{hint && <p className="text-xs text-muted-foreground">{hint}</p>}</div>;
}

export function OptionSelect({ value, onChange, options, placeholder = "Bitte wählen" }: { value?: string | null | undefined; onChange: (v: string) => void; options: (string | { value: string; label: string })[]; placeholder?: string }) {
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <Select {...(value ? { value } : {})} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>{opts.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}

export function MultiSelect({ value, onChange, options }: { value: string[]; onChange: (v: string[]) => void; options: string[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-sm border p-3">
      {options.map((o) => (
        <label key={o} className="flex items-center gap-2 text-sm">
          <Checkbox checked={value.includes(o)} onCheckedChange={(c) => onChange(c ? [...value, o] : value.filter((x) => x !== o))} />{o}
        </label>
      ))}
    </div>
  );
}

export function CompanySearch({ value, onChange }: { value?: string | null | undefined; onChange: (id: string) => void }) {
  const { data: companies = [] } = useCompanies();
  const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const [create, setCreate] = useState(false);
  const sel = companies.find((c) => c.id === value);
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className="w-full justify-between font-normal">
            {sel ? `${sel.name} (${sel.company_no})` : "Firma suchen …"}<ChevronsUpDown className="h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder="Name eintippen …" value={q} onValueChange={setQ} />
            <CommandList>
              <CommandEmpty>Keine Firma gefunden.</CommandEmpty>
              <CommandGroup>
                {companies.map((c) => (
                  <CommandItem key={c.id} value={`${c.name} ${c.city} ${c.company_no}`} onSelect={() => { onChange(c.id); setOpen(false); }}>
                    {c.name} <span className="ml-auto text-xs text-muted-foreground">{c.city} · {c.company_no}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
            <button type="button" className="flex w-full items-center gap-2 border-t px-3 py-2 text-sm text-primary" onClick={() => { setOpen(false); setCreate(true); }}>
              <Plus className="h-4 w-4" />Neue Firma anlegen{q ? `: „${q}"` : ""}
            </button>
          </Command>
        </PopoverContent>
      </Popover>
      <CompanyDialog open={create} onOpenChange={setCreate} initialName={q} onSaved={(id) => onChange(id)} />
    </>
  );
}

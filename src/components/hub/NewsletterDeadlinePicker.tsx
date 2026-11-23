import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function NewsletterDeadlinePicker({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  return <Popover><PopoverTrigger asChild><Button variant="outline" className="w-full justify-start font-normal" aria-label="Frist"><CalendarIcon className="mr-2 h-4 w-4" />{value ? format(parseISO(value), "dd.MM.yyyy") : "Frist auswählen"}</Button></PopoverTrigger><PopoverContent align="start" className="w-auto p-0"><Calendar mode="single" locale={de} selected={value ? parseISO(value) : undefined} onSelect={(date) => onChange(date ? format(date, "yyyy-MM-dd") : "")} className="pointer-events-auto p-3" /></PopoverContent></Popover>;
}
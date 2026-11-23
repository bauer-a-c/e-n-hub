import { useId, useState } from "react";
import { CircleHelp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ATTENDANCE_COLUMNS, COMPANY_COLUMNS, REGISTERED_STATUS } from "@/lib/attendanceImport";

export function ImportHelp({ mode }: { mode: "companies" | "attendance" }) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const attendance = mode === "attendance";
  const title = attendance ? "Hilfe zum Teilnehmerlisten-Import" : "Hilfe zum Unternehmensimport";
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground" aria-label={title} title={title}>
          <CircleHelp className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 max-w-[calc(100vw-2rem)] max-h-[70vh] overflow-y-auto" aria-labelledby={titleId}>
        <div className="mb-2 flex items-start justify-between gap-2">
          <h3 id={titleId} className="font-semibold">{title}</h3>
          <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" aria-label="Hilfe schließen" onClick={() => setOpen(false)}><X className="h-4 w-4" /></Button>
        </div>
        <ul className="list-disc space-y-2 pl-4 text-sm">
          <li>Eine Excel-Datei (.xlsx) auswählen. Die erste Tabelle muss exakt diese Spaltenüberschriften enthalten: <strong>{(attendance ? ATTENDANCE_COLUMNS : COMPANY_COLUMNS).join(", ")}</strong>. „Firma“ ist dabei die vorgegebene Bezeichnung in der Importdatei.</li>
          {attendance ? <li>Nur Zeilen mit Einladungsstatus „{REGISTERED_STATUS}“ zählen als angemeldet. Die Zahlen werden je Unternehmen zusammengefasst.</li> : <li>Der Import übernimmt Unternehmen ins Register, keine Teilnahmen. Ein Einladungsstatus ist dafür nicht erforderlich.</li>}
          <li>Vorhandene Unternehmen werden über Name und PLZ zugeordnet. Unsichere Treffer bitte prüfen; neue Unternehmen werden nach Ergänzung der Pflichtangaben als „ungeprüft“ angelegt. Projektpartner werden ausgelassen.</li>
          {attendance && <li>Nach der Übernahme ist „Erschienen“ mit „Angemeldet“ vorausgefüllt. Bitte anhand der Teilnehmerliste korrigieren und den Eintrag speichern; No-Shows werden automatisch berechnet.</li>}
          <li className="text-muted-foreground">Die Datei wird nur im Browser verarbeitet und nicht hochgeladen. Persönliche Namen und E-Mail-Adressen werden nicht gespeichert.</li>
        </ul>
      </PopoverContent>
    </Popover>
  );
}
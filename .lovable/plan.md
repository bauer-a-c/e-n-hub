# Excel-Import für Firmen

## Was gebaut wird
Neuer Button **„Excel-Import“** in der Firmenübersicht neben „Excel“ und „Neue Firma“. Er steht allen aktiven Nutzern zur Verfügung.

### 1. Vorlage herunterladen
- Im Import-Fenster gibt es den Button „Vorlage herunterladen“.
- Blatt „Firmen“ mit den Spalten: Name*, Ort*, Website, Branche*, Organisationstyp*, Größe*, Kooperationsvereinbarung (ja/nein), Kooperationsdatum, Kooperationslink.
- Blatt „Gültige Werte“ listet die aktuellen Auswahllisten (Branche, Organisationstyp, Größe).

### 2. Hochladen und Vorschau
- Datei (.xlsx) auswählen; die Zeilen erscheinen in einer Vorschautabelle.
- Prüfung je Zeile:
  - Pflichtfelder fehlen: Zeile rot, wird nicht importiert.
  - Branche/Typ/Größe nicht in der Auswahlliste (Groß-/Kleinschreibung egal): rot markiert mit Hinweis.
  - Ungültiges Datum oder Link: Hinweis.
  - Mögliche Dublette zu bestehender Firma oder zu einer anderen Zeile in der Datei: gelb markiert, standardmäßig „Überspringen“, per Häkchen „Trotzdem anlegen“.
- Zusammenfassung oben: „X werden angelegt, Y übersprungen, Z fehlerhaft“.

### 3. Anlegen
- Button „X Firmen importieren“ legt alle gültigen und ausgewählten Zeilen an.
- Jede Firma bekommt automatisch ihre Firmen-ID, Status „ungeprüft“ und Kürzel/Organisation des importierenden Nutzers (wie beim normalen Anlegen).
- Danach Meldung mit Ergebnis; die Liste aktualisiert sich. Neu importierte Firmen erscheinen beim Lead-Admin zur Freigabe.

## Technische Details
- Neue Komponente `src/components/hub/CompanyImportDialog.tsx`; `exceljs` wird wie beim Export erst im Browser geladen.
- Reine Prüf-/Zuordnungslogik in `src/lib/companyImport.ts` (Kopfzeilen-Zuordnung, Pflichtfelder, Werte-Abgleich, Ja/Nein, Datumsumwandlung, Dublettenprüfung über vorhandenes `findDupes`), mit Tests in `src/test/companyImport.test.ts`.
- Einfügen in Blöcken über den normalen Datenbankzugriff; bestehende Zugriffsregeln und der Audit-Trigger setzen Ersteller-Felder. Keine Datenbankänderung nötig.
- Button in `FirmenList.tsx` ergänzen.

# Klickbare Einträge in Workshops/Veranstaltungen und Unternehmensbesuchen

## Was sich ändert
- **Unternehmensbesuche:** Der Firmenname wird ein Link zum Firmenprofil. Das Datum bzw. ein neuer Eintrag „Besuch: Firma“ öffnet ein Fenster mit allen Angaben (Absicht, Themen, Workshop, Feedback, Notizen, Partner, Kürzel).
- **Workshops & Veranstaltungen:** Der Titel öffnet ein Fenster mit allen Angaben (Datum, Format, Thema, Ort, Durchlauf, Umfrage, Zufriedenheit, Landkreise, Teilnehmende je Firma). Neue Spalte „Firma“ (Veranstalter), falls hinterlegt, verlinkt zum Firmenprofil.
- Die Buttons „Bearbeiten“/„Archivieren“ bleiben unverändert.

## Technisch
- Detail-Dialog aus `aktivitaeten.tsx` (inkl. Feldbeschriftungen) in eine gemeinsame Komponente `src/components/hub/ActivityDetail.tsx` auslagern und in allen drei Seiten verwenden.
- Links via `<Link to="/firmen/$id">`.

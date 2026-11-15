# Trafo-Hub: Umsetzungsplan

**Kurze Antwort:** Ja, das geht. Jede KPI (PKPI 1–6, RKPI 1–6) bekommt vorerst den Zielwert **100**. Der Projektlead kann den Wert später in der KPI-Verwaltung ändern. Der Fortschritt wird als Anteil am Zielwert gezeigt. Alles andere aus beiden Dokumenten lässt sich umsetzen. Zwei Punkte hängen von euch ab (siehe "Offene Punkte").

Wegen des Umfangs bauen wir in Etappen. Nach jeder Etappe könnt ihr die Seiten ausprobieren.

## Etappe 1: Grundgerüst, Anmeldung, Rollen
- Lovable Cloud wird eingeschaltet: Datenbank, persönliche Logins und Passwort-Reset.
- Drei Rollen: Projektlead-Admin, Partner-Admin (einer pro Partner), Partner-Nutzer. Dazu die fünf Organisationen (WFG, WHF, Bildungswerk, IG Metall, Fraunhofer IAO).
- Ein festes Kürzel pro Person, das nur die Administration vergibt.
- Jeder Eintrag speichert automatisch: eingetragen von/am und zuletzt geändert von/am.
- Das Design folgt dem Styleguide TRANSFORMOTIVE: Rot #BD1D1D, Grau #7C7C7B, weißer Hintergrund. Überschriften in Lato Light. Für den Fließtext nehmen wir eine schmale, leichte Schrift als Ersatz für Arial Nova Condensed Light, weil Arial Nova im Browser nicht frei verfügbar ist.
- Das Logo ist vorerst ein Platzhalter. Der Projektlead kann es später in der Administration hochladen und austauschen. Es erscheint in der Kopfzeile, auf der Anmeldeseite und in den PDF-Exporten.
- Navigation mit allen Reitern.

## Etappe 2: Firmen und Erfassung
- **Firmen:** fortlaufende ID (UN-0001), Warnung bei möglichen Dubletten, Status ungeprüft/geprüft, Firmenprofil mit Schnellübersicht, Filter und Excel-Export.
- **Suchfeld Firma:** schlägt Firmen vor und kann eine fehlende Firma direkt neu anlegen.
- **Unternehmensbesuche:** alle Felder; "Wiederholungsbesuch" wird berechnet.
- **Workshops & Veranstaltungen:** ein Reiter. Die Pflichtfelder hängen von der Wahl ab (Workshop, aktive oder passive Veranstaltung).
- **Teilnahme-Tabelle:** Zahlen je Firma, No-Shows und Summen werden berechnet, Zeile "Ohne Unternehmen", Download als PDF und Excel.
- **Projekte & Skizzen:** inklusive Art und Fördermittel.
- Die Rechte gelten nach eurer Matrix: Nutzer ändern nur eigene Einträge, Partner-Admins die Einträge ihrer Organisation, der Lead alle. Löschen nur als Archivieren, nur durch Admins.

## Etappe 3: Aktivitäten, KPIs, Dashboard
- **Aktivitäten-Übersicht:** alles in einer Liste, Filter (u. a. Kürzel, Organisation, Datum), Excel-Export.
- **KPI-Verwaltung:**
  - PKPI 1–6 werden automatisch berechnet, mit den vorgeschlagenen Grafiken.
  - RKPI 1–6 werden von Hand gepflegt (Jahr, Wert, Quelle, Stand).
  - Zielwert zunächst 100 bei jeder KPI, mit Fortschrittsbalken.
  - Filter nach Zeitraum und Organisation; Export als Excel mit Grafiken und jede Grafik einzeln als PNG/JPEG.
- **Dashboard:** Jede Person stellt sich ihre Bausteine selbst zusammen und ordnet sie (KPI-Übersicht, Projektübersicht, Projektpartner, Dokumente, Eingabestatus).

## Etappe 4: Berichte und Administration
- **Berichte:** Berichtsart, Zeitraum, KPI-Zahlen und Grafiken werden automatisch eingefügt, dazu Freitext. Export als PDF und Excel, die Vorlage bleibt änderbar.
- **Administration:**
  - Benutzer verwalten
  - Nutzerstatistik (Lead sieht alle Organisationen, Partner-Admin nur die eigene)
  - Hinweise im Hub an einzelne Personen
  - Auswahllisten pflegen
  - Firmen freigeben und zusammenführen
  - Dashboard-Inhalte und Systemtexte bearbeiten
  - Reservefelder aktivieren und ausblenden
  - Änderungsprotokoll

## Offene Punkte (gehen mit Annahmen in den Bau)
- **Zielwerte:** 100 als Platzhalter, später änderbar.
- **Teilnahme je Durchlauf oder je Termin:** Wir nehmen "je Durchlauf" an.
- **Themen und Bedarfe:** vorläufige Liste, später in der Administration änderbar.
- **Erinnerungs-E-Mail nach 14 Tagen:** technisch möglich, braucht aber eine eigene Absender-Domain. Bis dahin gibt es nur Hinweise im Hub.
- **Logo:** Platzhalter, bis ihr das neue Logo hochladet.

## Technische Details
- TanStack Start mit Lovable Cloud (Postgres). Alle Zugriffsregeln laufen über RLS und Security-Definer-Funktionen. Die Rollen stehen in einer eigenen Tabelle `user_roles`, Profile in `profiles` mit `org_id` und `initials` (Kürzel). Das Kürzel ist per Trigger unveränderlich.
- Audit-Spalten und ein `audit_log` werden per Trigger befüllt. Soft-Delete über `archived_at`.
- Die KPI-Ziele liegen in der Tabelle `kpi_targets` (Standard 100). PKPIs werden über SQL-Views/RPCs mit Zeitraum- und Org-Parametern berechnet.
- UI-Texte, Auswahllisten und Reservefelder sind Konfigurationstabellen.
- Grafiken mit Recharts, Excel mit exceljs, PDF mit jsPDF.

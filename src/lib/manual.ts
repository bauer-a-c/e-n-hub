// Hub-Handbuch: eine Quelle für Hilfe-Dialog und PDF.
export type ManualSection = { title: string; intro?: string; items: [string, string][] };

export const MANUAL_TITLE = "Trafo-Hub – Handbuch";
export const MANUAL_SUBTITLE = "Alle Funktionen kurz erklärt";

export const MANUAL: ManualSection[] = [
  { title: "1. Rollen und Rechte", intro: "Wer mehrere Rollen hat, erhält immer die Rechte der höchsten Rolle.", items: [
    ["Super-Admin", "Darf alles: Benutzer, Auswahllisten, Inhalte, Archiv, Zusammenführen und Änderungsprotokoll."],
    ["Projektleitung", "Bearbeitet und archiviert Einträge aller Organisationen und verwaltet Hinweise."],
    ["Partner-Admin", "Bearbeitet und archiviert Einträge der eigenen Organisation."],
    ["Newsletter-Admin", "Nutzt im Reiter Newsletter alle Funktionen, z. B. Ausgaben anlegen, abschließen und wieder öffnen."],
    ["Nutzer", "Erfasst Unternehmen und Aktivitäten und bearbeitet eigene Einträge."],
    ["Kürzel", "Wer etwas anlegt oder ändert, wird automatisch mit Kürzel und Organisation vermerkt."],
  ]},
  { title: "2. Allgemeine Bedienung", items: [
    ["Seitenleiste", "Führt zu allen Bereichen; Unterpunkte sind eingerückt."],
    ["Suche", "Das Suchfeld oben in der Seitenleiste findet Bereiche, Unternehmen und Aktivitäten im ganzen Hub."],
    ["Glocke", "Zeigt Hinweise und Erinnerungen, z. B. zu Newsletter-Fristen. Sie aktualisiert sich von selbst."],
    ["Hell/Dunkel", "Das Sonnen-/Mond-Symbol oben rechts wechselt die Darstellung."],
    ["Fragezeichen", "Öffnet dieses Handbuch; dort gibt es auch den PDF-Download."],
    ["Excel-Export", "Tabellen lassen sich mit Datum im Dateinamen und den gewählten Filtern exportieren."],
  ]},
  { title: "3. Dashboard", intro: "Persönliche Startseite aus Blöcken, die du anordnen und ein- oder ausblenden kannst.", items: [
    ["KPI-Übersicht", "Stand der wichtigsten Kennzahlen."],
    ["Projektübersicht", "Kurzüberblick über das Projekt."],
    ["Projektpartner", "Ansprechpersonen der Partner mit Telefon und E-Mail, filterbar nach Organisation."],
    ["Projektbeirat", "Mitglieder mit Organisation, Funktion, Branche, Mitgliedschaft seit, Netzwerk und Bemerkungen."],
    ["Wichtigste Dokumente", "Schnellzugriff auf zentrale Dateien und Links."],
    ["Eingabestatus", "Zeigt, wie viele Einträge erfasst wurden."],
    ["Anstehende Termine", "Vorschau auf den verknüpften Outlook-Kalender."],
  ]},
  { title: "4. Aktivität erfassen", intro: "Vier Kacheln für den schnellen Einstieg. Die eigene Organisation ist als verantwortlicher Partner vorausgewählt.", items: [
    ["Unternehmensbesuch", "Besuch mit Datum, Gesprächspartnern und Ergebnis erfassen."],
    ["Workshop / Veranstaltung", "Termin, Ort, Format und Teilnahmen erfassen."],
    ["Projekt / Skizze", "Projektidee oder Antrag mit beteiligten Unternehmen erfassen."],
    ["Unternehmen", "Neues Unternehmen oder neue Organisation anlegen."],
  ]},
  { title: "5. Aktivitäten", items: [
    ["Gesamtliste", "Alle Aktivitäten mit Filtern, Titelsuche, Detail-Popup und Excel-Export."],
    ["Unternehmensbesuche", "Liste aller Besuche. Bei Besuchsabsicht „Workshop“ kann direkt ein neuer Workshop angelegt werden; die Kürzel werden übernommen."],
    ["Workshops & Veranstaltungen", "Liste mit Teilnahmen. Ein Warnsymbol zeigt Unternehmen ohne Kooperationsvereinbarung; ein Klick nennt sie."],
    ["Abrechnung", "Schaltfläche neben Bearbeiten/Archivieren: Kosten in fünf Blöcken erfassen, Summen werden berechnet, Download als PDF für RM/AS."],
    ["Projekte & Skizzen", "Projekte mit Laufzeit, beteiligten Unternehmen und auslösender Aktivität; Projekte lassen sich duplizieren."],
    ["Teilnehmerlisten", "Excel-Listen mit den Spalten Firma, PLZ, Ort und Einladungsstatus einlesen; nur „zugesagt“ zählt."],
    ["Archivieren", "Archivierte Einträge verschwinden aus Listen und Kennzahlen, bleiben aber erhalten."],
  ]},
  { title: "6. Unternehmen und Organisationen", items: [
    ["Liste und Profil", "Alle Unternehmen alphabetisch; das Profil zeigt Stammdaten, Branche und alle Aktivitäten."],
    ["Dubletten-Hinweis", "Beim Anlegen warnt der Hub vor ähnlichen vorhandenen Namen."],
    ["Institutionen", "Enthält der Name z. B. Stadt, Gemeinde oder Landkreis, erinnert ein Symbol daran, „Institution“ zu wählen."],
    ["Wirtschaftszweig", "Auswahl mit Suchfeld. Fehlt ein Zweig, kann er unten beantragt werden; beantragte Zweige tragen ein Warnsymbol."],
    ["Freigeben", "Neue Unternehmen werden geprüft und freigegeben, zusammengeführt oder abgelehnt."],
  ]},
  { title: "7. Kalender", items: [
    ["Monatsansicht", "Zeigt die Termine des verknüpften Outlook-Kalenders im Monatsraster."],
    ["Tagesansicht", "Ein Klick auf einen Tag listet dessen Termine mit Uhrzeit und Ort."],
  ]},
  { title: "8. Newsletter", items: [
    ["Ausgaben", "Mit Name, Frist und Artikellimit (Standard 9, Anzeige z. B. 4/9). Ist das Limit erreicht, kann kein Beitrag mehr angelegt werden."],
    ["Beitrag verfassen", "Kategorie, Titel, Teaser (Pflicht), optional Datum, Uhrzeit, Ort, Ziellink und Grafik."],
    ["Status", "„In Bearbeitung“ oder „Daten vollständig“; Admins setzen „In Newsletter eingetragen“ – dann ist der Beitrag gesperrt und farbig markiert."],
    ["Verschieben", "Das Pfeilsymbol verschiebt einen Beitrag in eine andere offene Ausgabe."],
    ["Abschließen", "Admins schließen die Ausgabe; unvollständige Beiträge können verschoben oder trotzdem übernommen werden. Ausgaben lassen sich wieder öffnen."],
    ["Erinnerung", "Zwei Werktage vor der Frist erinnert die Glocke an offene Beiträge."],
    ["TXT-Export", "Textdatei nach Kategorien und Datum sortiert, im Format der Newsletter-Vorlage."],
  ]},
  { title: "9. KPI-Verwaltung und Berichte", items: [
    ["KPI-Verwaltung", "Zielwerte (Standard 100) und Ist-Werte je Kennzahl; regionale Kennzahlen mit Angabe zur Datenart."],
    ["Berichte", "Auswertungen nach Zeitraum und Organisation."],
    ["Export", "Diagramme als Bild (PNG) oder PDF, Daten als Excel."],
  ]},
  { title: "10. Administration", intro: "Nur für Leitungsrollen sichtbar.", items: [
    ["Nutzerstatistik", "Überblick über die Nutzung des Hubs."],
    ["Archiv", "Archivierte Einträge ansehen und wiederherstellen."],
    ["Benutzer", "Zugänge freischalten, Kürzel, Organisation und Rolle vergeben, Konten löschen."],
    ["Drop-Downs anpassen", "Auswahllisten, verantwortliche Partner und sichtbare Wirtschaftszweige pflegen."],
    ["Inhalte anpassen", "Logo, Dokumente, Dashboard-Blöcke, Projektpartner und Projektbeirat pflegen."],
    ["Unternehmen zusammenführen", "Doppelte Unternehmen vereinen; alle Aktivitäten wandern mit."],
    ["Änderungsprotokoll", "Alle Änderungen tageweise mit Vorher/Nachher und Kürzel."],
  ]},
];

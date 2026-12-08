// Hub-Handbuch: eine Quelle für Hilfe-Dialog und PDF.
export type ManualGuide = { title: string; steps: string[] };
export type ManualSection = { title: string; intro?: string; items: [string, string][]; guides?: ManualGuide[] };

export const MANUAL_TITLE = "Trafo-Hub – Handbuch";
export const MANUAL_SUBTITLE = "Alle Funktionen kurz erklärt – mit Schritt-für-Schritt-Anleitungen";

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
  ], guides: [
    { title: "Etwas im Hub finden", steps: ["Oben in der Seitenleiste in das Suchfeld klicken.", "Einen Namen, Titel oder Bereich eintippen.", "Im Ergebnis auf den gewünschten Eintrag klicken – er öffnet sich direkt."] },
    { title: "Tabelle als Excel exportieren", steps: ["Den gewünschten Bereich in der Seitenleiste öffnen.", "Filter und Titelsuche nach Bedarf setzen.", "Auf „Excel-Export“ klicken; die Datei enthält genau die gefilterten Zeilen."] },
  ]},
  { title: "3. Dashboard", intro: "Persönliche Startseite aus Blöcken, die du anordnen und ein- oder ausblenden kannst.", items: [
    ["KPI-Übersicht", "Stand der wichtigsten Kennzahlen."],
    ["Projektübersicht", "Kurzüberblick über das Projekt."],
    ["Projektpartner", "Ansprechpersonen der Partner mit Telefon und E-Mail, filterbar nach Organisation."],
    ["Projektbeirat", "Mitglieder mit Organisation, Funktion, Branche, Mitgliedschaft seit, Netzwerk und Bemerkungen."],
    ["Wichtigste Dokumente", "Schnellzugriff auf zentrale Dateien und Links."],
    ["Eingabestatus", "Zeigt, wie viele Einträge erfasst wurden."],
    ["Anstehende Termine", "Vorschau auf den verknüpften Outlook-Kalender."],
  ], guides: [
    { title: "Dashboard anpassen", steps: ["In der Seitenleiste „Dashboard“ öffnen.", "Über die Schaltfläche zum Anpassen Blöcke hinzufügen oder ausblenden.", "Blöcke in die gewünschte Reihenfolge ziehen; die Anordnung wird für dich gespeichert."] },
  ]},
  { title: "4. Aktivität erfassen", intro: "Vier Kacheln für den schnellen Einstieg. Die eigene Organisation ist als verantwortlicher Partner vorausgewählt.", items: [
    ["Unternehmensbesuch", "Besuch mit Datum, Gesprächspartnern und Ergebnis erfassen."],
    ["Workshop / Veranstaltung", "Termin, Ort, Format und Teilnahmen erfassen."],
    ["Projekt / Skizze", "Projektidee oder Antrag mit beteiligten Unternehmen erfassen."],
    ["Unternehmen", "Neues Unternehmen oder neue Organisation anlegen."],
  ], guides: [
    { title: "Neue Aktivität anlegen", steps: ["In der Seitenleiste „Aktivität erfassen“ öffnen.", "Auf die passende Kachel klicken, z. B. „Workshop / Veranstaltung“.", "Pflichtfelder ausfüllen; die eigene Organisation ist schon als verantwortlicher Partner gesetzt.", "Auf „Speichern“ klicken."] },
  ]},
  { title: "5. Aktivitäten", items: [
    ["Gesamtliste", "Alle Aktivitäten mit Filtern, Titelsuche, Detail-Popup und Excel-Export."],
    ["Unternehmensbesuche", "Liste aller Besuche. Bei Besuchsabsicht „Workshop“ kann direkt ein neuer Workshop angelegt werden; die Kürzel werden übernommen."],
    ["Workshops & Veranstaltungen", "Liste mit Teilnahmen. Ein Warnsymbol zeigt Unternehmen ohne Kooperationsvereinbarung; ein Klick nennt sie."],
    ["Abrechnung", "Schaltfläche neben Bearbeiten/Archivieren: Kosten in fünf Blöcken erfassen, Summen werden berechnet, Download als PDF für RM/AS."],
    ["Projekte & Skizzen", "Projekte mit Laufzeit, beteiligten Unternehmen und auslösender Aktivität; Projekte lassen sich duplizieren."],
    ["Teilnehmerlisten", "Excel-Listen mit den Spalten Firma, PLZ, Ort und Einladungsstatus einlesen; nur „zugesagt“ zählt."],
    ["Archivieren", "Archivierte Einträge verschwinden aus Listen und Kennzahlen, bleiben aber erhalten."],
  ], guides: [
    { title: "Unternehmensbesuch erfassen", steps: ["„Aktivität erfassen“ → Kachel „Unternehmensbesuch“ wählen.", "Unternehmen auswählen, Datum, Gesprächspartner und Ergebnis eintragen.", "Ist ein Workshop geplant, bei Besuchsabsicht „Workshop“ wählen und auf „Neuen Workshop anlegen“ klicken – die Kürzel werden übernommen.", "Auf „Speichern“ klicken."] },
    { title: "Workshop oder Veranstaltung erfassen", steps: ["„Aktivität erfassen“ → Kachel „Workshop / Veranstaltung“ wählen.", "Titel, Datum, Uhrzeit, Ort und Format eintragen.", "Unter Teilnahmen die Unternehmen mit ihrer Teilnehmerzahl hinzufügen.", "Auf „Speichern“ klicken. Ein Warnsymbol in der Liste zeigt Unternehmen ohne Kooperationsvereinbarung; ein Klick darauf nennt sie."] },
    { title: "Abrechnung erstellen", steps: ["In der Seitenleiste „Workshops & Veranstaltungen“ öffnen.", "In der Zeile der Veranstaltung rechts auf „Abrechnung“ klicken.", "Name, Datum, Uhrzeit und Ort sind vorausgefüllt; Kosten in den fünf Blöcken eintragen, weitere Posten mit „+ Zeile“.", "Auf „Speichern“ und dann auf den PDF-Download klicken.", "Das PDF mit den Kassenbelegen per E-Mail an RM/AS senden."] },
    { title: "Teilnehmerliste importieren", steps: ["Die Excel-Liste mit den Spalten Firma, PLZ, Ort und Einladungsstatus vorbereiten.", "Im Workshop auf den Import der Teilnehmerliste klicken und die Datei auswählen.", "Für jedes Unternehmen einen Vorschlag übernehmen, ein vorhandenes zuordnen, neu anlegen oder „Überspringen“ wählen.", "Import bestätigen – nur Zeilen mit „zugesagt“ werden gezählt."] },
    { title: "Projekt anlegen oder duplizieren", steps: ["„Aktivität erfassen“ → Kachel „Projekt / Skizze“ wählen.", "Titel, Laufzeit, beteiligte Unternehmen und ggf. die auslösende Aktivität eintragen und speichern.", "Zum Duplizieren in „Projekte & Skizzen“ beim Projekt auf das Duplizieren-Symbol klicken und die Kopie anpassen."] },
    { title: "Eintrag bearbeiten oder archivieren", steps: ["Die Liste des Bereichs öffnen.", "In der Zeile auf das Stift-Symbol klicken, ändern und speichern.", "Zum Archivieren auf „Archivieren“ klicken und bestätigen; der Eintrag bleibt im Archiv erhalten."] },
  ]},
  { title: "6. Unternehmen und Organisationen", items: [
    ["Liste und Profil", "Alle Unternehmen alphabetisch; das Profil zeigt Stammdaten, Branche und alle Aktivitäten."],
    ["Dubletten-Hinweis", "Beim Anlegen warnt der Hub vor ähnlichen vorhandenen Namen."],
    ["Institutionen", "Enthält der Name z. B. Stadt, Gemeinde oder Landkreis, erinnert ein Symbol daran, „Institution“ zu wählen."],
    ["Wirtschaftszweig", "Auswahl mit Suchfeld. Fehlt ein Zweig, kann er unten beantragt werden; beantragte Zweige tragen ein Warnsymbol."],
    ["Freigeben", "Neue Unternehmen werden geprüft und freigegeben, zusammengeführt oder abgelehnt."],
  ], guides: [
    { title: "Neues Unternehmen anlegen", steps: ["„Aktivität erfassen“ → Kachel „Unternehmen“ wählen (oder in „Unternehmen und Organisationen“ auf „Neues Unternehmen“).", "Namen eintragen; erscheint eine Dubletten-Warnung, erst prüfen, ob es das Unternehmen schon gibt.", "Organisationstyp wählen – bei Stadt, Gemeinde, Landkreis usw. bitte „Institution“.", "Wirtschaftszweig wählen und speichern."] },
    { title: "Fehlenden Wirtschaftszweig beantragen", steps: ["Das Auswahlfeld Wirtschaftszweig öffnen.", "Oben im Suchfeld Code oder Begriff eintippen.", "Ist nichts passend, unten auf die Schaltfläche zum Beantragen klicken.", "Den Wunsch ins Freifeld schreiben und übernehmen; ein Warnsymbol zeigt „neuer Wirtschaftszweig beantragt“."] },
  ]},
  { title: "7. Kalender", items: [
    ["Monatsansicht", "Zeigt die Termine des verknüpften Outlook-Kalenders im Monatsraster."],
    ["Tagesansicht", "Ein Klick auf einen Tag listet dessen Termine mit Uhrzeit und Ort."],
  ], guides: [
    { title: "Termine ansehen", steps: ["In der Seitenleiste „Kalender“ öffnen.", "Auf einen Tag im Monatsraster klicken.", "Rechts bzw. darunter erscheinen die Termine des Tages mit Uhrzeit und Ort."] },
  ]},
  { title: "8. Newsletter", items: [
    ["Ausgaben", "Mit Name, Frist und Artikellimit (Standard 9, Anzeige z. B. 4/9). Ist das Limit erreicht, kann kein Beitrag mehr angelegt werden."],
    ["Beitrag verfassen", "Kategorie, Titel, Teaser (Pflicht), optional Datum, Uhrzeit, Ort, Ziellink und Grafik."],
    ["Status", "„In Bearbeitung“ oder „Daten vollständig“; Admins setzen „In Newsletter eingetragen“ – dann ist der Beitrag gesperrt und farbig markiert."],
    ["Verschieben", "Das Pfeilsymbol verschiebt einen Beitrag in eine andere offene Ausgabe."],
    ["Abschließen", "Admins schließen die Ausgabe; unvollständige Beiträge können verschoben oder trotzdem übernommen werden. Ausgaben lassen sich wieder öffnen."],
    ["Erinnerung", "Zwei Werktage vor der Frist erinnert die Glocke an offene Beiträge."],
    ["TXT-Export", "Textdatei nach Kategorien und Datum sortiert, im Format der Newsletter-Vorlage."],
  ], guides: [
    { title: "Beitrag verfassen", steps: ["In der Seitenleiste „Newsletter“ öffnen und die Ausgabe wählen.", "Auf „Beitrag verfassen“ klicken (bei vollem Artikellimit erscheint ein Hinweis).", "Status, Kategorie, Titel und Teaser ausfüllen; Datum, Uhrzeit, Ort, Ziellink und Grafik sind optional.", "Speichern. Sind alle Angaben fertig, den Status in der Tabelle auf „Daten vollständig“ umstellen."] },
    { title: "Beitrag in eine andere Ausgabe verschieben", steps: ["In der Tabelle neben dem Stift auf das Verschieben-Symbol klicken.", "Die Zielausgabe wählen (nur offene, nicht volle Ausgaben).", "Bestätigen."] },
    { title: "Ausgabe abschließen (Admins)", steps: ["In der Ausgabe auf „Newsletter abschließen“ klicken.", "Bei unvollständigen Beiträgen wählen: verschieben, Status umstellen oder trotzdem abschließen.", "Alle Beiträge stehen danach auf „In Newsletter eingetragen“.", "Über den TXT-Export die Textdatei herunterladen. Bei Bedarf „Ausgabe wieder öffnen“."] },
  ]},
  { title: "9. KPI-Verwaltung und Berichte", items: [
    ["KPI-Verwaltung", "Zielwerte (Standard 100) und Ist-Werte je Kennzahl; regionale Kennzahlen mit Angabe zur Datenart."],
    ["Berichte", "Auswertungen nach Zeitraum und Organisation."],
    ["Export", "Diagramme als Bild (PNG) oder PDF, Daten als Excel."],
  ], guides: [
    { title: "Diagramm exportieren", steps: ["In der Seitenleiste „Berichte“ öffnen und Zeitraum/Organisation wählen.", "Bei der gewünschten Karte das Export-Menü öffnen.", "PNG, PDF oder Excel auswählen."] },
  ]},
  { title: "10. Administration", intro: "Nur für Leitungsrollen sichtbar.", items: [
    ["Nutzerstatistik", "Überblick über die Nutzung des Hubs."],
    ["Archiv", "Archivierte Einträge ansehen und wiederherstellen."],
    ["Benutzer", "Zugänge freischalten, Kürzel, Organisation und Rolle vergeben, Konten löschen."],
    ["Drop-Downs anpassen", "Auswahllisten, verantwortliche Partner und sichtbare Wirtschaftszweige pflegen."],
    ["Inhalte anpassen", "Logo, Dokumente, Dashboard-Blöcke, Projektpartner und Projektbeirat pflegen."],
    ["Unternehmen zusammenführen", "Doppelte Unternehmen vereinen; alle Aktivitäten wandern mit."],
    ["Änderungsprotokoll", "Alle Änderungen tageweise mit Vorher/Nachher und Kürzel."],
  ], guides: [
    { title: "Neuen Zugang freischalten", steps: ["„Benutzer“ in der Administration öffnen.", "Beim neuen Konto Kürzel, Organisation und Rolle eintragen.", "Freischalten und speichern."] },
    { title: "Unternehmen zusammenführen", steps: ["„Unternehmen zusammenführen“ öffnen.", "Das zu behaltende und das doppelte Unternehmen wählen.", "Bestätigen – alle Aktivitäten wandern zum behaltenen Unternehmen."] },
  ]},
];

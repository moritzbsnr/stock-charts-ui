# Einsatz von KI im Projekt

## Überblick

Für dieses Projekt habe ich **Claude Code** (Modell Claude Opus 5.5) als Unterstützung
beim Programmieren genutzt. Die Ideen für die Funktionen und die Entscheidungen zwischen den
vorgeschlagenen Varianten stammen von mir. Umsetzungsvorschläge und den größten
Teil des Codes hat die KI geliefert.

Gearbeitet habe ich in kleinen Schritten: Vor jedem größeren Schritt hat die KI
beschrieben, was sie vorhat, und erst nach meiner Zustimmung Dateien angelegt oder
geändert. Kleine Fehler, die beim Testen auffielen, hat sie direkt behoben und mir
danach erklärt. Getestet wurde im Browser, teils von mir, teils von der KI.

„Ich“ steht in diesem Dokument für Moritz. Das Suchfeld (22.11.) und das dunkle Theme
(24.11.) stammen von DKlivee. KI-Einsatz dabei: *von DKlivee zu ergänzen*.

## Wofür die KI eingesetzt wurde

| Aufgabe | Einsatz der KI |
|---|---|
| Code | Varianten vorgeschlagen und nach meiner Auswahl umgesetzt |
| Fehlersuche | Ursachen im Browser und in der Konsole gesucht, Lösungen vorgeschlagen |
| Überprüfung | Code auf Schwachstellen durchgesehen, daraufhin Fehlermeldungen verbessert |
| Verständnis | Code und Grundlagen wie ES-Module und Lebenszyklus auf Nachfrage erklärt |
| Dokumentation | README, `Implementation.md`, diese Datei und die Übersicht in `Prompts` entworfen |
| Commits | Commit-Nachrichten vorgeschlagen, einen Teil der Commits auf meine Bitte angelegt |

Die wichtigsten Prompts zur Codegenerierung stehen im Verzeichnis [Prompts](Prompts/README.md).

## Fehler, die beim Testen gefunden wurden

- **Chart leer beim Start:** `fitContent()` lief, als der Container noch 0 px breit
  war. Lösung: `ResizeObserver`.
- **Chart leer nach „Vergleich entfernen“:** Lightweight Charts verliert die Zeitachse,
  wenn man zuerst die Hauptlinie setzt und danach die Vergleichslinie leert. Durch
  mehrfaches Nachstellen in der Konsole gefunden; jetzt wird immer zuerst die
  Vergleichslinie gesetzt.
- **Feld wurde nicht geleert:** `removeAttribute()` löst keinen
  `attributeChangedCallback` aus, wenn das Attribut nie gesetzt war.
- **Datum einen Tag daneben:** `toISOString()` rechnet in UTC, deshalb wird das Datum
  aus der lokalen Zeit gebaut.

## Grenzen und Erfahrungen

Den Code habe ich nachvollzogen und kann ihn erklären, geschrieben hat ihn aber zum
größten Teil die KI. Beim Testen war das API-Limit (8 Anfragen pro Minute) mehrmals
erreicht, weil Live Server bei jedem Speichern alle offenen Tabs neu lädt und jedes
Neuladen eine Anfrage kostet.

## Was ich dabei gelernt habe

- Aufbau und Lebenszyklus einer Web Component (`customElements.define`, Shadow DOM,
  `observedAttributes`, Callbacks)
- Komponenten über Events und Attribute lose koppeln, sodass man dieselbe Komponente
  mehrfach einsetzen kann
- Wann man ein Attribut und wann eine Property verwendet
- CSS-Variablen als Schnittstelle für das Aussehen, auch über das Shadow DOM hinweg
- Veraltete Antworten von Netzwerkanfragen erkennen und verwerfen
- Fehler systematisch nachstellen, statt zu raten

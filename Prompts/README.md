# Prompts

Hier stehen die wichtigsten Prompts, mit denen Code für dieses Projekt erzeugt wurde, und eine
Auswahl der Rückfragen zum Code. Verwendet wurde **Claude Code** mit dem Modell Claude Opus 5.5.
Wie die KI insgesamt eingesetzt wurde, beschreibt die [AI.md](../AI.md).

- [codegenerierung.md](codegenerierung.md): Prompts zu den einzelnen Funktionen
- [verstaendnisfragen.md](verstaendnisfragen.md): Verständnis- und Rückfragen

## Funktionen

| Abschnitt | Datum |
|---|---|
| [Projektgerüst und `<stock-chart>`](codegenerierung.md#projektgerüst-und-stock-chart) | 11.11. und 16.11.2026 |
| [Fehler: Chart beim Start leer](codegenerierung.md#fehler-chart-beim-start-leer) | 18.11.2026 |
| [Vorschläge in `<stock-search>`](codegenerierung.md#vorschläge-in-stock-search) | 25.11.2026 |
| [Zwei Aktien im selben Chart](codegenerierung.md#zwei-aktien-im-selben-chart) | 02.12.2026 |
| [`<zeitraum-auswahl>`](codegenerierung.md#zeitraum-auswahl) | 02.12.2026 |
| [`<stock-kennzahlen>`](codegenerierung.md#stock-kennzahlen) | 02.12.2026 |
| [Seite ohne Scrollen](codegenerierung.md#seite-ohne-scrollen) | 02.12.2026 |
| [`<aktien-logo>` und Titel mit Firmennamen](codegenerierung.md#aktien-logo-und-titel-mit-firmennamen) | 02.12.2026 |
| [Verständliche Fehlermeldungen](codegenerierung.md#verständliche-fehlermeldungen) | 16.12.2026 |

## Hinweise

- **Auswahl:** Aufgeführt sind die Prompts, die eine Funktion angestoßen oder ihre Richtung
  bestimmt haben. Weggelassen sind reine Zustimmungen („ja“, „Ja, einbauen“),
  knappe Umsetzungsaufträge, weitere Fragen, Prompts ohne umgesetztes Ergebnis,
  Absprachen zu Commits und Repository sowie Prompts zur Dokumentation.
- **Ablauf:** Vor jedem größeren Schritt hat die KI einen Vorschlag gemacht und ihn erst
  nach Zustimmung umgesetzt.
- **Wortlaut:** Die Prompts (als Zitat eingerückt) sind im Original übernommen. Nur der
  lokale Dateipfad der Präsentation ist durch `[Präsentation]` ersetzt, und Code in
  den Zitaten ist als Code formatiert. „Ziel“, „Kontext“, „Meine Entscheidung“ und „Ergebnis“ wurden nachträglich ergänzt.
- Für die Commits vom 22.11. (Suchfeld) und 24.11. (dunkles Theme) liegen hier keine
  Prompts vor.

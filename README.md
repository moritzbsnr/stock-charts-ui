# Stock-Charts-UI

Seminarprojekt Web-Komponenten: Eine Web Component zeigt den Kursverlauf einer
Aktie der letzten 30 Tage als Flächen-Chart im dunklen Design.

## Aktueller Stand

- `<stock-chart>` lädt die Tageskurse über die [Twelve-Data-API](https://twelvedata.com)
  und zeichnet sie mit [TradingView Lightweight Charts](https://tradingview.github.io/lightweight-charts/).
- `<stock-search>` ist ein Eingabefeld, über das man das Symbol wechselt.
- Über ein zweites `<stock-search>` lässt sich eine weitere Aktie zum Vergleich
  einblenden. Beide Linien liegen dann übereinander, die Achse zeigt die
  Veränderung in Prozent seit dem ersten Tag.
- `<zeitraum-auswahl>` ist eine Buttonleiste (1W, 1M, 3M, 6M, 1J), über die man
  den angezeigten Zeitraum wechselt.
- `<stock-kennzahlen>` zeigt unter dem Chart Kacheln mit Kennzahlen (letzter Kurs,
  Veränderung, Hoch/Tief, Volumen, Schwankung), beim Vergleich für beide Aktien.
  Sie rechnet mit den Kursen, die der Chart ohnehin geladen hat, und braucht
  deshalb keine eigenen API-Anfragen.
- Die Komponenten kennen sich nicht. `<stock-search>` und `<zeitraum-auswahl>`
  melden ihre Auswahl per Event, und `index.html` setzt sie als Attribut am Chart.
  Der Chart meldet seine geladenen Kurse ebenfalls per Event, und `index.html`
  gibt sie an `<stock-kennzahlen>` weiter.

```html
<stock-search value="AAPL"></stock-search>
<stock-chart symbol="AAPL"></stock-chart>

<script type="module">
  const chart = document.querySelector('stock-chart');
  document.querySelector('stock-search').addEventListener('symbol-gewaehlt', (event) => {
    chart.setAttribute('symbol', event.detail.symbol);
  });
</script>
```

### `<stock-chart>`

| Attribut / Event | Bedeutung |
|---|---|
| `symbol` | Aktie, z. B. `AAPL` oder `MSFT`. Ändert sich das Attribut, lädt der Chart neu. Im Titel stehen Logo, Firmenname und Ticker. |
| `vergleich` | Zweite Aktie zum Vergleich (optional). Ist es gesetzt, zeigt der Chart beide Linien in Prozent, und im Titel stehen beide Aktien gleich groß nebeneinander, jeweils mit der Veränderung im Zeitraum. Ohne das Attribut zeigt er wieder Dollar. |
| `von` | Startdatum wie `2026-09-02` (optional). Der Chart zeigt alle Tageskurse ab diesem Datum, auch für die Vergleichsaktie. Ohne das Attribut sind es die letzten 30 Tage. |
| `kurse-geladen` | Event nach jedem Laden. `event.detail` ist `{ haupt: { symbol, kurse }, vergleich: { symbol, kurse } \| null }`. Jeder Tag in `kurse` hat `time`, `value` (Schlusskurs), `hoch`, `tief` und `volumen`. Bei einem Fehler ist `event.detail` `null`. |

### `<stock-search>`

| Attribut / Event | Bedeutung |
|---|---|
| `value` | Startwert im Eingabefeld (optional). |
| `symbol-gewaehlt` | Event beim Absenden (Enter oder Button). Das Symbol steht groß geschrieben in `event.detail.symbol`. |

### `<zeitraum-auswahl>`

| Attribut / Event | Bedeutung |
|---|---|
| `value` | Kürzel des aktiven Zeitraums: `1W`, `1M`, `3M`, `6M` oder `1J` (optional). Wird beim Klick automatisch gesetzt. |
| `zeitraum-gewaehlt` | Event beim Klick auf einen Button. `event.detail.zeitraum` enthält das Kürzel, `event.detail.von` das daraus berechnete Startdatum, z. B. `2026-09-02`. |

### `<stock-kennzahlen>`

| Property | Bedeutung |
|---|---|
| `daten` | Kurse für die Kacheln, im selben Format wie `event.detail` von `kurse-geladen`. `null` leert die Kacheln. |

`daten` ist eine JavaScript-Property und kein Attribut, weil Attribute nur Text
enthalten können. Die Seite verbindet beide Komponenten so:

```js
chart.addEventListener('kurse-geladen', (event) => {
  kennzahlen.daten = event.detail;
});
```

### `<aktien-logo>`

Kleines rundes Firmenlogo, das `<stock-chart>` im Titel verwendet. Die Komponente steckt also im Shadow DOM einer anderen Komponente.

| Attribut / Variable | Bedeutung |
|---|---|
| `symbol` | Aktie, deren Logo angezeigt wird. Bis das Logo geladen ist (oder wenn es keins gibt), steht der Anfangsbuchstabe da. |
| `--logo-groesse` | Durchmesser (Vorgabe `1.5rem`). |

Das Logo kommt in zwei Schritten: Die API (`/logo`) liefert für 1 Credit die
Adresse des Bildes, danach lädt der Browser das Bild ganz normal ohne Credit.
Die Adresse wird im `localStorage` gespeichert, deshalb kostet jedes Symbol nur
beim ersten Mal einen Credit. Tipp für Vorführungen: Die gezeigten Aktien vorher
einmal im selben Browser aufrufen.

Den Firmennamen im Titel holt `<stock-chart>` über die Symbolsuche von Twelve
Data (`/symbol_search`). Diese Abfrage kostet keine Credits. Zusätze wie „Inc.“
oder „Corp“ werden für die Anzeige weggelassen, der volle Name steht im Tooltip.

### Theme über CSS-Variablen

Alle Komponenten lesen ihre Farben aus CSS-Variablen. CSS-Variablen werden ins
Shadow DOM vererbt, deshalb kann die Seite das Aussehen von außen ändern, ohne
die Komponenten anzufassen. Das aktuelle dunkle Theme mit Violett steht in
`index.html`. Ohne Angaben verwenden die Komponenten dieselben Farben als Vorgabe.

| Variable | Wirkung |
|---|---|
| `--chart-hintergrund` | Hintergrund von Chart und Eingabefeld |
| `--chart-rahmen` | Rahmenfarbe |
| `--chart-text` | Textfarbe |
| `--chart-beschriftung` | Achsenbeschriftung und Platzhalter |
| `--chart-linie` | Kurslinie, Button und Preisschild |
| `--chart-vergleich` | Linie der Vergleichsaktie |
| `--chart-flaeche-oben` / `--chart-flaeche-unten` | Farbverlauf unter der Linie |
| `--chart-fadenkreuz` | Fadenkreuz beim Überfahren mit der Maus |
| `--chart-fehler` | Fehlermeldungen |
| `--chart-plus` / `--chart-minus` | Steigende und fallende Werte in den Kennzahlen |
| `--chart-hoehe` | Höhe des Charts (Vorgabe `400px`). `index.html` passt sie mit `clamp()` an die Fensterhöhe an, damit die ganze Seite ohne Scrollen sichtbar ist. |

Die Chart-Farben werden beim Einfügen des Elements gelesen. Eine spätere Änderung
der Variablen wirkt sich auf den Chart erst nach dem Neuladen der Seite aus.

## Technik

- Reines JavaScript als ES-Module, kein Framework und kein Build-Tool
- Shadow DOM für gekapseltes HTML und CSS
- Lightweight Charts wird per CDN geladen
- Kein eigener Server: die Seite ruft die API direkt aus dem Browser auf

## Projektstruktur

```text
index.html                  Seite, bindet die Komponenten ein und verbindet sie
components/stock-chart.js   Web Component <stock-chart>
components/stock-search.js  Web Component <stock-search>
components/zeitraum-auswahl.js  Web Component <zeitraum-auswahl>
components/stock-kennzahlen.js  Web Component <stock-kennzahlen>
components/aktien-logo.js       Web Component <aktien-logo>
config.example.js          Vorlage für den API-Key
AI.md                      Dokumentation zum Einsatz von KI
```

## Einrichtung

1. Einen kostenlosen API-Key bei [Twelve Data](https://twelvedata.com) anlegen.
2. `config.example.js` nach `config.js` kopieren und den Key eintragen.
   `config.js` steht in `.gitignore` und wird nicht ins Repo hochgeladen.

> **Hinweis:** Der Key ist nur vor Git geschützt. Da die Seite die API direkt
> aufruft, ist er im Browser in den DevTools sichtbar.

## Starten

ES-Module funktionieren nicht über `file://`, deshalb braucht die Seite einen
lokalen Server, z. B. die VS-Code-Erweiterung **Live Server**

## Einschränkungen (kostenloser Plan)

- 8 API-Anfragen pro Minute, 800 pro Tag
- Bei Überschreitung antwortet die API mit Fehler 429

## Geplant

- Bessere Fehleranzeige (z.B. Limit erreicht)
- Optional ein helles Theme

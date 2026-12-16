# Stock-Charts-UI

Eine kleine Sammlung von Web Components für Aktienkurse, entstanden im Seminar
Web-Komponenten. Man gibt eine Aktie ein und sieht den Kursverlauf. Man kann auch zwei Aktien
vergleichen und den Zeitraum ändern.

Alles ist normales JavaScript, ohne Framework und ohne Build-Tool.

| Komponente | Was macht sie? |
|---|---|
| `<stock-search>` | Suchfeld mit Vorschlägen |
| `<zeitraum-auswahl>` | Buttons für den Zeitraum (1W, 1M, 3M, 6M, 1J) |
| `<stock-chart>` | Lädt die Kurse und zeichnet den Chart |
| `<stock-kennzahlen>` | Kacheln mit Kurs, Veränderung, Hoch/Tief, Volumen und Schwankung |
| `<aktien-logo>` | Logo der Firma im Titel vom Chart |

Die Kurse kommen von [Twelve Data](https://twelvedata.com), gezeichnet wird mit
[Lightweight Charts](https://tradingview.github.io/lightweight-charts/) von TradingView.

Wie der Code aufgebaut ist, steht in [Implementation.md](Implementation.md). Wo KI benutzt
wurde, steht in [AI.md](AI.md).

## Starten

1. Repository klonen oder herunterladen.
2. Bei [Twelve Data](https://twelvedata.com) einen kostenlosen API-Key holen.
3. `config.example.js` kopieren, die Kopie `config.js` nennen und den Key eintragen.
4. `index.html` mit einem lokalen Server öffnen, z. B. mit **Live Server** in VS Code.
   Ein Doppelklick auf die Datei reicht nicht, weil der Browser die Module dann nicht lädt.

**Achtung:** `config.js` landet nicht auf GitHub. Im Browser kann man den Key in den DevTools
aber trotzdem sehen.

## In eine eigene Seite einbauen

Den Ordner `components` und die Datei `config.js` neben die eigene HTML-Datei legen. Für einen
Chart reicht dann das:

```html
<script type="module" src="components/stock-chart.js"></script>

<stock-chart symbol="AAPL"></stock-chart>
```

Mit einer zweiten Aktie zum Vergleich:

```html
<stock-chart symbol="AAPL" vergleich="MSFT"></stock-chart>
```

Beide Linien starten dann bei 0 %.

### Komponenten verbinden

Die Komponenten kennen sich nicht. Jede meldet per Event, was passiert ist, und die Seite gibt
es an die nächste weiter:

```html
<script type="module" src="components/stock-search.js"></script>
<script type="module" src="components/zeitraum-auswahl.js"></script>
<script type="module" src="components/stock-chart.js"></script>
<script type="module" src="components/stock-kennzahlen.js"></script>

<stock-search value="AAPL"></stock-search>
<zeitraum-auswahl></zeitraum-auswahl>
<stock-chart symbol="AAPL"></stock-chart>
<stock-kennzahlen></stock-kennzahlen>

<script type="module">
  const chart = document.querySelector('stock-chart');
  const kennzahlen = document.querySelector('stock-kennzahlen');

  // Suche → Chart
  document.querySelector('stock-search').addEventListener('symbol-gewaehlt', (event) => {
    chart.setAttribute('symbol', event.detail.symbol);
  });

  // Zeitraum → Chart
  document.querySelector('zeitraum-auswahl').addEventListener('zeitraum-gewaehlt', (event) => {
    chart.setAttribute('von', event.detail.von);
  });

  // Chart → Kennzahlen
  chart.addEventListener('kurse-geladen', (event) => {
    kennzahlen.daten = event.detail;
  });
</script>
```

Das komplette Beispiel mit Vergleich steht in [index.html](index.html).

## Die Komponenten im Detail

### `<stock-search>`

| Name | Art | Bedeutung |
|---|---|---|
| `value` | Attribut | Was am Anfang im Suchfeld steht |
| `symbol-gewaehlt` | Event | Eine Aktie wurde gewählt, sie steht in `event.detail.symbol` |

Ab zwei Buchstaben kommen Vorschläge, aber nur für US-Börsen. Bekannte Marken gehen auch, zum
Beispiel „Google“ für `GOOGL`.

### `<zeitraum-auswahl>`

| Name | Art | Bedeutung |
|---|---|---|
| `value` | Attribut | Welcher Button markiert ist, z. B. `3M` |
| `zeitraum-gewaehlt` | Event | Ein Button wurde geklickt. `event.detail.von` ist das Startdatum, `event.detail.zeitraum` das Kürzel |

`value` ändert nur die Markierung. Der Chart lädt erst bei einem Klick neu.

### `<stock-chart>`

| Name | Art | Bedeutung |
|---|---|---|
| `symbol` | Attribut | Die Aktie in Großbuchstaben, z. B. `AAPL` |
| `vergleich` | Attribut | Zweite Aktie (optional) |
| `von` | Attribut | Startdatum, z. B. `2026-09-02` (optional). Ohne Angabe sind es die letzten 30 Handelstage |
| `kurse-geladen` | Event | Die Kurse sind da und stehen in `event.detail`. Bei einem Fehler ist es `null` |

Ändert man ein Attribut, lädt der Chart von selbst neu.

So sieht `event.detail` aus:

```js
{
  haupt: { symbol: 'AAPL', kurse: [ /* ein Eintrag pro Tag */ ] },
  vergleich: null   // oder die zweite Aktie, aufgebaut wie haupt
}
```

Ein Tag hat `time` (Datum), `value` (Schlusskurs), `hoch`, `tief` und `volumen`.

### `<stock-kennzahlen>`

| Name | Art | Bedeutung |
|---|---|---|
| `daten` | Property | Die Kurse aus `kurse-geladen`. Bei `null` werden die Kacheln leer |

`daten` ist kein Attribut, weil Attribute nur Text speichern können.

### `<aktien-logo>`

| Name | Art | Bedeutung |
|---|---|---|
| `symbol` | Attribut | Aktie, zu der das Logo gehört |

Das Logo steht nicht in `index.html`, weil der Chart es selbst in seinen Titel einbaut:

```js
const logo = document.createElement('aktien-logo');
logo.setAttribute('symbol', symbol);
```

So wird das Bild geholt:

1. Erst steht nur der Anfangsbuchstabe da.
2. Dann wird geschaut, ob die Adresse vom Logo schon im Browser gespeichert ist (`localStorage`).
3. Wenn nicht, wird Twelve Data gefragt und die Adresse gespeichert.
4. Der Browser lädt das Bild, und es ersetzt den Buchstaben.

Gibt es kein Logo, bleibt der Buchstabe stehen.

## Farben ändern

Die Farben sind CSS-Variablen. Man kann sie in der eigenen Seite ändern, ohne den Code der
Komponenten anzufassen:

```css
:root {
  --chart-linie: #2563eb;
  --chart-flaeche-oben: rgba(37, 99, 235, 0.55);
  --chart-flaeche-unten: rgba(37, 99, 235, 0.02);
  --chart-hoehe: 300px;
}
```

| Variable | Wofür? |
|---|---|
| `--chart-hintergrund` | Hintergrund von Chart, Suchfeld und Kacheln |
| `--chart-rahmen` | Rahmen |
| `--chart-text` | Text |
| `--chart-beschriftung` | Achsen und kleine Beschriftungen |
| `--chart-linie` | Kurslinie und Buttons |
| `--chart-vergleich` | Linie der zweiten Aktie |
| `--chart-flaeche-oben`, `--chart-flaeche-unten` | Farbverlauf unter der Linie |
| `--chart-fadenkreuz` | Fadenkreuz bei der Maus |
| `--chart-plus`, `--chart-minus` | Gewinn und Verlust |
| `--chart-fehler` | Fehlermeldungen |
| `--chart-hoehe` | Höhe vom Chart |
| `--logo-groesse` | Größe vom Logo |

Nach dem Ändern die Seite neu laden, sonst behält der Chart die alten Farben.

## API-Limit

Im kostenlosen Plan gibt es 8 Credits pro Minute und 800 pro Tag.

- Kurse laden kostet 1 Credit, mit Vergleich 2.
- Ein neues Logo kostet 1 Credit, danach ist die Adresse gespeichert.
- Die Suche kostet nichts.

Kommt die Meldung „API-Limit erreicht“, einfach eine Minute warten. Ist das Tageslimit
aufgebraucht, geht es erst am nächsten Tag weiter.

## Dateien

```text
index.html              Demo-Seite, verbindet die Komponenten
config.example.js       Vorlage für den API-Key
components/             Die fünf Komponenten und marken.js (Markennamen für die Suche)
Implementation.md       Erklärung für Entwickler
AI.md                   Einsatz von KI
Prompts/                Die wichtigsten Prompts
```

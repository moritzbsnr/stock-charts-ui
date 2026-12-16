# Stock-Charts-UI

Web Components, mit denen sich Aktienkurse in jeder Webseite anzeigen lassen: ein Chart mit
Suche, Vergleich zweier Aktien, Zeitraumwahl und Kennzahlen. Reines JavaScript, kein
Framework und kein Build-Tool.

| Komponente | Aufgabe |
|---|---|
| `<stock-chart>` | Zeigt den Kursverlauf einer Aktie, optional mit einer zweiten zum Vergleich |
| `<stock-search>` | Eingabefeld für die Aktie, schlägt beim Tippen passende Aktien und Marken vor |
| `<zeitraum-auswahl>` | Buttons für den Zeitraum (1W, 1M, 3M, 6M, 1J) |
| `<stock-kennzahlen>` | Kacheln mit Kurs, Veränderung, Hoch/Tief, Volumen und Schwankung |
| `<aktien-logo>` | Rundes Firmenlogo, wird von `<stock-chart>` automatisch verwendet |

Die Kurse kommen von [Twelve Data](https://twelvedata.com), gezeichnet werden sie mit
[TradingView Lightweight Charts](https://tradingview.github.io/lightweight-charts/).

Weitere Dokumente: [Implementation.md](Implementation.md) für Entwickler, die die Komponenten
erweitern wollen, und [AI.md](AI.md) zum Einsatz von KI.

## Demo starten

1. Das Repository klonen oder herunterladen.
2. Einen kostenlosen API-Key bei [Twelve Data](https://twelvedata.com) anlegen.
3. `config.example.js` nach `config.js` kopieren und den Key eintragen.
4. Den Ordner über einen lokalen Server öffnen, z. B. mit der VS-Code-Erweiterung
   **Live Server**. Ein Doppelklick auf `index.html` reicht nicht, weil ES-Module nicht über
   `file://` funktionieren.

> **Hinweis:** `config.js` steht in `.gitignore` und landet nicht im Repository. Im Browser ist
> der Key trotzdem in den DevTools sichtbar, weil die Seite die API direkt aufruft.

## In die eigene Seite einbauen

Den Ordner `components` und die eigene `config.js` nebeneinander in das Projekt kopieren:

```text
meine-seite.html
config.js
components/
```

### Nur der Chart

```html
<script type="module" src="components/stock-chart.js"></script>

<stock-chart symbol="AAPL"></stock-chart>
```

### Mehrere Komponenten verbinden

Die Komponenten kennen sich nicht. Sie melden Änderungen per Event, und die Seite gibt sie an
die anderen weiter. So lassen sie sich frei kombinieren:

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

### Zwei Aktien vergleichen

```html
<stock-chart symbol="AAPL" vergleich="MSFT"></stock-chart>
```

Beide Linien liegen übereinander, und die Achse zeigt die Veränderung in Prozent seit dem
ersten Tag. `chart.removeAttribute('vergleich')` beendet den Vergleich. Ein vollständiges
Beispiel mit zweitem Suchfeld steht in [index.html](index.html).

## Referenz

### `<stock-chart>`

| Attribut | Bedeutung |
|---|---|
| `symbol` | Aktie in Großbuchstaben, z. B. `AAPL`. Im Titel stehen Logo, Firmenname und Symbol. |
| `vergleich` | Zweite Aktie zum Vergleich (optional). |
| `von` | Startdatum, z. B. `2026-09-02` (optional). Ohne Angabe zeigt der Chart die letzten 30 Handelstage. |

Ändert sich eines der Attribute, lädt der Chart automatisch neu.

| Event | Bedeutung |
|---|---|
| `kurse-geladen` | Nach jedem Laden. `event.detail` enthält die Kurse, bei einem Fehler `null`. |

Aufbau von `event.detail`:

```js
{
  haupt: { symbol: 'AAPL', kurse: [ /* Tage */ ] },
  vergleich: null   // oder { symbol, kurse } wie bei haupt
}
```

Jeder Tag in `kurse` hat `time` (Datum), `value` (Schlusskurs), `hoch`, `tief` und `volumen`.

### `<stock-search>`

| Attribut / Event | Bedeutung |
|---|---|
| `value` | Startwert im Eingabefeld (optional). |
| `symbol-gewaehlt` | Event bei Enter, Klick auf „Anzeigen“ oder auf einen Vorschlag. `event.detail.symbol` enthält das Symbol in Großbuchstaben. |

Ab zwei Zeichen erscheinen bis zu sechs Vorschläge. Man kann Symbole, Firmennamen und einige
bekannte Marken eingeben, zum Beispiel „Google“ für `GOOGL`. Vorgeschlagen werden nur
Wertpapiere an US-Börsen. `Esc` schließt die Liste.

### `<zeitraum-auswahl>`

| Attribut / Event | Bedeutung |
|---|---|
| `value` | Markierter Zeitraum: `1W`, `1M`, `3M`, `6M` oder `1J` (optional). Wird beim Klick automatisch gesetzt. |
| `zeitraum-gewaehlt` | Event beim Klick. `event.detail.zeitraum` enthält das Kürzel, `event.detail.von` das Startdatum, z. B. `2026-09-02`. |

`value` markiert nur den Button und löst kein Event aus.

### `<stock-kennzahlen>`

| Property | Bedeutung |
|---|---|
| `daten` | Kurse im Format von `kurse-geladen`. `null` leert die Kacheln. |

`daten` ist eine JavaScript-Property und kein Attribut, weil Attribute nur Text enthalten
können. Die Komponente braucht keine eigenen API-Anfragen. Beim Vergleich zeigt jede Kachel
beide Aktien.

### `<aktien-logo>`

| Attribut | Bedeutung |
|---|---|
| `symbol` | Aktie, deren Logo angezeigt wird. Gibt es keins, steht der Anfangsbuchstabe da. |

**Wie es mit dem Chart verbunden ist:** Das Logo steht nicht in `index.html`. `<stock-chart>`
importiert die Komponente selbst und setzt sie in seinen Titel, vor den Firmennamen:

```js
const logo = document.createElement('aktien-logo');
logo.setAttribute('symbol', symbol);
```

Beim Vergleich gibt es zwei Logos, eins pro Aktie.

**Wie das Bild geladen wird:**

1. Zuerst steht der Anfangsbuchstabe des Symbols da.
2. Die Komponente schaut im `localStorage` nach, ob die Adresse des Logos schon bekannt ist.
3. Wenn nicht, fragt sie Twelve Data (`/logo`). Die Antwort enthält nur die Adresse des Bildes.
   Diese Anfrage kostet einen Credit, danach wird die Adresse gespeichert.
4. Der Browser lädt das Bild von dieser Adresse, das kostet nichts.
5. Ist das Bild da, ersetzt es den Buchstaben.

Einzeln lässt sich das Logo auch ohne Chart verwenden:

```html
<script type="module" src="components/aktien-logo.js"></script>

<aktien-logo symbol="AAPL"></aktien-logo>
```

## Aussehen anpassen

Farben und Größen lassen sich über CSS-Variablen ändern, ohne die Komponenten anzufassen.
Ohne Angaben gilt das dunkle Theme mit Violett.

```css
:root {
  --chart-linie: #2563eb;
  --chart-flaeche-oben: rgba(37, 99, 235, 0.55);
  --chart-flaeche-unten: rgba(37, 99, 235, 0.02);
  --chart-hoehe: 300px;
}
```

| Variable | Wirkung |
|---|---|
| `--chart-hintergrund` | Hintergrund von Chart, Eingabefeld und Kacheln |
| `--chart-rahmen` | Rahmen |
| `--chart-text` | Text |
| `--chart-beschriftung` | Achsenbeschriftung, Platzhalter und Überschriften der Kacheln |
| `--chart-linie` | Kurslinie, Buttons und Preisschild |
| `--chart-vergleich` | Linie der Vergleichsaktie |
| `--chart-flaeche-oben` / `--chart-flaeche-unten` | Farbverlauf unter der Linie |
| `--chart-fadenkreuz` | Fadenkreuz beim Überfahren mit der Maus |
| `--chart-plus` / `--chart-minus` | Steigende und fallende Werte |
| `--chart-fehler` | Fehlermeldungen |
| `--chart-hoehe` | Höhe des Charts (Vorgabe `400px`) |
| `--logo-groesse` | Durchmesser des Logos (Vorgabe `1.5rem`) |

Der Chart liest seine Farben beim Einfügen in die Seite. Spätere Änderungen wirken dort erst
nach dem Neuladen.

## Grenzen des kostenlosen API-Plans

- Erlaubt sind 8 Credits pro Minute und 800 pro Tag. Danach zeigt der Chart eine
  Fehlermeldung. Nach einer Minute ist das Minutenlimit wieder frei.
- Jedes Laden der Kurse kostet einen Credit, mit Vergleich zwei.
- Jedes Logo kostet beim ersten Mal einen Credit, danach ist seine Adresse im Browser
  gespeichert. Suche und Firmennamen kosten nichts.
- Für Vorführungen die gezeigten Aktien vorher einmal im selben Browser aufrufen und die Seite
  nur in einem Tab öffnen.

## Projektstruktur

```text
index.html                      Demo-Seite, verbindet alle Komponenten
config.example.js               Vorlage für den API-Key
components/stock-chart.js       <stock-chart>
components/stock-search.js      <stock-search>
components/marken.js            Bekannte Marken für die Suche
components/zeitraum-auswahl.js  <zeitraum-auswahl>
components/stock-kennzahlen.js  <stock-kennzahlen>
components/aktien-logo.js       <aktien-logo>
Implementation.md               Dokumentation für Entwickler
AI.md                           Einsatz von KI
Prompts/                        Prompts zur Codegenerierung
```

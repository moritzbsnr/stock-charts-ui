# Implementierung

Dieses Dokument richtet sich an Entwickler, die die Komponenten ändern oder erweitern
wollen. Einrichtung, Start und die vollständige Liste aller Attribute, Events und
CSS-Variablen stehen in der [README](README.md).

## Überblick

Das Projekt besteht aus fünf Web Components in reinem JavaScript, ohne Framework und
ohne Build-Tool. Der Browser lädt die Dateien direkt als ES-Module.

| Datei | Aufgabe | Lädt Daten? |
|---|---|---|
| `components/stock-search.js` | Eingabefeld mit Vorschlägen | ja, Symbolsuche |
| `components/marken.js` | Tabelle Marke → Aktie für die Suche (keine Komponente) | nein |
| `components/zeitraum-auswahl.js` | Buttons für den Zeitraum | nein |
| `components/stock-chart.js` | Chart und Titel | ja, Kurse und Firmennamen |
| `components/stock-kennzahlen.js` | Kacheln mit Kennzahlen | nein, bekommt die Kurse übergeben |
| `components/aktien-logo.js` | Firmenlogo im Titel des Charts | ja, Logo-Adresse |
| `index.html` | Verbindet die Komponenten, legt Layout und Theme fest | nein |

## Datenfluss

Die Komponenten auf der Seite kennen sich nicht. Jede meldet Änderungen per Event, und
`index.html` gibt sie als Attribut oder Property weiter:

```mermaid
flowchart LR
  S["stock-search #suche"] -- "symbol-gewaehlt → symbol" --> C["stock-chart"]
  V["stock-search #vergleich-suche"] -- "symbol-gewaehlt → vergleich" --> C
  Z["zeitraum-auswahl"] -- "zeitraum-gewaehlt → von" --> C
  C -- "kurse-geladen → daten" --> K["stock-kennzahlen"]
  C -. "enthält im Shadow DOM" .-> L["aktien-logo"]
```

Dadurch lässt sich jede Komponente einzeln verwenden oder austauschen, und
`<stock-search>` kann zweimal auf derselben Seite stehen. Die einzige Ausnahme ist
`<aktien-logo>`: `stock-chart.js` importiert es selbst, weil es fest zum Titel gehört.

**Attribut oder Property?** Einfache Texte (Symbol, Datum) sind Attribute, damit man sie
direkt im HTML setzen kann. Die Kurse für `<stock-kennzahlen>` sind eine Liste von
Objekten und werden deshalb als Property `daten` übergeben.

## Gemeinsamer Aufbau

- Der `constructor` legt das Shadow DOM an und merkt sich die wichtigsten Elemente.
- `static observedAttributes` nennt die Attribute, deren Änderungen der Browser über
  `attributeChangedCallback` meldet. `<stock-kennzahlen>` hat keine, sondern einen Setter.
- Events haben `bubbles: true` und `composed: true`, damit sie auch außerhalb des
  Shadow DOM ankommen.
- Texte aus der API werden mit `textContent` eingesetzt, nie mit `innerHTML`. So kann
  eine Antwort kein HTML in die Seite einschleusen.
- Farben kommen aus CSS-Variablen mit Vorgabewert: `var(--chart-text, #e5e5ef)`.
- Bezeichner und Kommentare sind deutsch, Commit-Nachrichten englisch nach
  Conventional Commits, z. B. `feat(stock-chart): ...`.

## Die Komponenten im Detail

### `<stock-chart>`

| Methode | Aufgabe |
|---|---|
| `connectedCallback()` | Liest die Farben, erzeugt Chart und beide Serien, startet das erste Laden |
| `disconnectedCallback()` | Entfernt Chart und `ResizeObserver` |
| `attributeChangedCallback()` | Stellt bei neuem Symbol den Titel sofort um und lädt neu |
| `aktualisieren()` | Lädt die Kurse, zeichnet sie und löst `kurse-geladen` aus |
| `titelZeigen()` / `titelEintrag()` | Bauen den Titel mit Logo, Name, Ticker und Prozentwert |

Das Laden selbst steckt in der Funktion `ladeKurse(symbol, von)`. Sie wandelt die Antwort
der API um: Die Zahlen kommen als Text und mit dem neuesten Tag zuerst, Lightweight Charts
braucht echte Zahlen in aufsteigender Reihenfolge. Ein Tag sieht danach so aus:

```js
{ time: '2026-12-01', value: 100.5, hoch: 101.2, tief: 99.8, volumen: 52300000 }
```

Fehlercodes der API übersetzt `fehlerText()` in eine deutsche Meldung.

Es gibt immer zwei Serien: eine Fläche für die Hauptaktie und eine Linie für den Vergleich.
Ohne Vergleich bleibt die Linie leer. Mit Vergleich wechselt die Achse in den Prozentmodus,
damit auch Aktien mit sehr unterschiedlichen Kursen vergleichbar sind.

### `<stock-search>`

- `eingabeGeaendert()` sucht ab zwei Zeichen und wartet nach dem Tippen 300 ms (Debounce),
  damit nicht jeder Buchstabe eine Anfrage auslöst.
- `vorschlagen()` verbindet Treffer aus `marken.js` mit denen der Symbolsuche. Marken
  stehen zuerst, jedes Symbol kommt nur einmal vor, und es gibt höchstens sechs Einträge.
- `waehlen()` übersetzt einen genauen Markennamen in sein Symbol und löst das Event aus.
  Ob es das Symbol gibt, prüft die Suche nicht. Das zeigt erst der Fehler im Chart.

### `<zeitraum-auswahl>`

Die Buttons entstehen aus der Liste `ZEITRAEUME`. `startDatum()` rechnet vom heutigen Tag
zurück. Der aktive Button steht im Attribut `value`.

### `<stock-kennzahlen>`

Beim Setzen von `daten` berechnet `berechnen()` die Werte jeder Aktie, und `zeichnen()`
baut alle Kacheln neu. Welche Kacheln es gibt, steht in der Liste `KACHELN`.

### `<aktien-logo>`

Zeigt zuerst den Anfangsbuchstaben und ersetzt ihn, sobald das Bild geladen ist. Die
Bild-Adresse wird im Speicher und im `localStorage` (Präfix `aktien-logo:`) gemerkt. Auch
„kein Logo vorhanden“ wird gemerkt, Fehler dagegen nicht. Zum Testen muss man den Eintrag
im `localStorage` löschen, sonst geht keine neue Anfrage raus.

## API-Anfragen

Alle Daten kommen von [Twelve Data](https://twelvedata.com/docs). Der kostenlose Plan
erlaubt 8 Credits pro Minute.

| Endpunkt | Verwendet in | Credits | Wann |
|---|---|---|---|
| `/time_series` | `stock-chart.js` | 1 pro Aktie | bei jeder Änderung von `symbol`, `vergleich` oder `von` |
| `/symbol_search` | `stock-chart.js`, `stock-search.js` | keine | einmal pro Firmenname und beim Tippen |
| `/logo` | `aktien-logo.js` | 1 | einmal pro Symbol und Browser |

Kurse werden nicht zwischengespeichert. Ist ein Vergleich aktiv, kostet deshalb jede
Änderung zwei Credits, weil beide Aktien neu geladen werden.

## Erweitern

### Neuer Zeitraum

Ein Eintrag in `ZEITRAEUME` (`zeitraum-auswahl.js`) genügt, mit `tage` oder `monate`:

```js
{ kuerzel: '2J', monate: 24 },
```

### Neue Marke

Ein Eintrag in `MARKEN` (`marken.js`). Das Symbol muss an einer US-Börse gehandelt werden:

```js
{ marke: 'Oreo', symbol: 'MDLZ', firma: 'Mondelez' },
```

### Neue Kennzahl

Beispiel: Abstand zwischen Tief und Hoch in Prozent. Beide Schritte in `stock-kennzahlen.js`.

1. Den Wert in `berechnen()` zum zurückgegebenen Objekt hinzufügen:

   ```js
   spanne: (hoch.hoch / tief.tief - 1) * 100,
   ```

2. Einen Eintrag in `KACHELN` ergänzen. `inhalt` gibt eine Liste von DOM-Knoten zurück,
   `tooltip` ist optional:

   ```js
   {
     titel: 'Spanne',
     inhalt: (k) => [text(zahl(k.spanne, ZWEI_STELLEN) + ' %')],
     tooltip: () => 'Abstand zwischen Tief und Hoch im Zeitraum',
   },
   ```

Die Zeile für die Vergleichsaktie entsteht automatisch.

### Neues Attribut am Chart

Beispiel: ein Attribut `intervall` für Wochenkurse.

1. Den Namen in `observedAttributes` aufnehmen.
2. Den Wert in `aktualisieren()` mit `getAttribute()` lesen und an `ladeKurse()` übergeben.
3. In `aktualisieren()` auch die Prüfung `veraltet` ergänzen. Sonst kann eine langsame alte
   Antwort die neue überschreiben.
4. In `ladeKurse()` in die URL einbauen, hier statt des festen `interval=1day`.
5. Das Attribut in der README dokumentieren.

### Neue Komponente

1. Eine Datei in `components/` anlegen und das Element am Ende mit `customElements.define()`
   registrieren. Der Name braucht einen Bindestrich.
2. Eingaben als Attribut oder Property annehmen, Ergebnisse als Event melden. Andere
   Komponenten nicht direkt ansprechen.
3. Das Skript in `index.html` einbinden und dort mit den anderen Komponenten verbinden.

Braucht die Komponente Kurse, sollte sie auf `kurse-geladen` aufbauen, statt selbst
anzufragen. Das spart Credits.

### Anderer Datenanbieter

Die Adressen stehen in `ladeKurse()` und `ladeFirmenname()` (`stock-chart.js`),
`sucheSymbole()` (`stock-search.js`) und `frageLogoAb()` (`aktien-logo.js`). Behalten diese
Funktionen ihr Rückgabeformat, muss sonst nichts geändert werden.

## Stolperfallen

- **Reihenfolge der Serien:** In `aktualisieren()` immer zuerst `vergleichSerie.setData()`
  und danach `serie.setData()` aufrufen. Andersherum bleibt der Chart nach dem Entfernen
  des Vergleichs leer.
- **Breite 0 beim Start:** Der Chart kennt seine Größe erst kurz nach dem Einfügen. Deshalb
  ruft ein `ResizeObserver` bei jeder Größenänderung `fitContent()` auf.
- **Veraltete Antworten:** Nach jedem `await` prüfen, ob die Antwort noch gebraucht wird.
  Der Chart und das Logo vergleichen dafür die Attribute, die Suche zählt mit `sucheNr` mit.
- **Attribut leeren:** `removeAttribute()` löst nichts aus, wenn das Attribut nie gesetzt
  war. `index.html` leert das Vergleichsfeld deshalb mit `setAttribute('value', '')`.
- **Datum und Zeitzone:** `toISOString()` rechnet in UTC und kann einen Tag danebenliegen.
  Das Datum deshalb aus der lokalen Zeit zusammensetzen.
- **Fehlende `config.js`:** Dann laden `stock-chart.js`, `stock-search.js` und
  `aktien-logo.js` gar nicht, und die Elemente bleiben leer. Der Fehler steht in der Konsole.

## Bekannte Grenzen

- Der API-Key ist im Browser sichtbar. Für einen öffentlichen Einsatz bräuchte es einen
  eigenen Server, der die Anfragen weiterleitet.
- Verworfene Antworten kosten trotzdem Credits, weil laufende Anfragen nicht abgebrochen
  werden. Möglich wäre das mit einem `AbortController`, der aber schon gezählte Credits
  nicht unbedingt zurückbringt.
- Schlägt beim Vergleich eine der beiden Aktien fehl, wird der ganze Chart geleert, weil
  beide zusammen geladen werden.
- Der Chart liest die Farben nur beim Einfügen. Ein Theme-Wechsel zur Laufzeit bräuchte
  einen Aufruf von `applyOptions()` für den Chart und beide Serien.
- Am Monatsende kann das Startdatum einige Tage abweichen: Vom 31. Mai drei Monate zurück
  wäre der 31. Februar, JavaScript macht daraus Anfang März.
- Es gibt keine automatischen Tests.

## Änderungen testen

Nach einer Änderung im Browser mit offener Konsole prüfen:

1. Die Seite lädt, Chart und Kacheln erscheinen ohne Fehler.
2. Symbol über einen Vorschlag wechseln, dann über Enter.
3. Jeden Zeitraum einmal wählen.
4. Vergleich hinzufügen und wieder entfernen: Der Chart darf nicht leer bleiben.
5. Ein ungültiges Symbol eingeben: Die Fehlermeldung erscheint, die Kacheln verschwinden.
6. Das Fenster schmal ziehen: Alles bleibt bedienbar.

Dabei das Limit von 8 Credits pro Minute beachten. Live Server lädt bei jedem Speichern alle
offenen Tabs neu, und jedes Neuladen kostet mindestens einen Credit.

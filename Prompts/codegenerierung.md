# Prompts zur Codegenerierung

Die Abschnitte folgen der Reihenfolge, in der die Funktionen entstanden sind. Hinweise zur
Auswahl und zum Wortlaut stehen in der [README](README.md).

## Projektgerüst und `<stock-chart>`

### 11.11.2026: Rahmen und erstes Gerüst

**Ziel:** Das Projekt in kleinen, kontrollierbaren Schritten aufbauen.

> [Präsentation]
> Das ist die idee aber ich möchte schritt für schritt das ganze bauen und immer die kontrolle haben und kleinteilig das ganze angehen bevor du etwas generierst erstmal fragen

**Meine Entscheidung:** Kein Code ohne vorherige Rückfrage. Auf die Fragen der KI habe ich
festgelegt: kein Build-Tool, Lightweight Charts per CDN, API-Key in `config.js` mit
`.gitignore`, deutsche Kommentare und Texte.

**Ergebnis:** Erstes Gerüst ohne Komponenten und ohne API-Aufrufe.

### 16.11.2026: Komponente mit echten Kursen

**Ziel:** Ein sinnvoller erster Schritt für die nächste Besprechung.

> [Präsentation]
> überlegen wir mal ich möchte gerne schritt für schritt eine web component bauen - sie soll ungefähr nach folgenden vorgaben funktionieren - ich möchte jetzt nicht sofort alles machen sondern schritt für schritt - was lohnt sich jetzt erstmal für einen ersten schritt für die nächste besprechung mit prof zu machen?

**Ergebnis:** Erste Version von `<stock-chart>`, zunächst ohne API-Aufruf.

**Meine Entscheidung:** Aus der Liste möglicher nächster Schritte zuerst nur den Teil bis zur
Besprechung umsetzen.

**Ergebnis:** `<stock-chart>` lädt echte Kurse von Twelve Data. Dazu kamen
`config.example.js` und `.gitignore`.

## Fehler: Chart beim Start leer

**Datum:** 18.11.2026

**Ziel:** Ursache für den leeren Chart finden.

> warum funktioniert bei stockcharts das nicht ganz also ich bekomme nichts angezeigt außer die überschrift

**Kontext:** Die KI fand die Ursache im Browser: Der Chart wurde berechnet, bevor der
Container seine Breite hatte.

**Ergebnis:** `ResizeObserver` in `stock-chart.js`, der bei jeder Größenänderung
`fitContent()` aufruft.

## Vorschläge in `<stock-search>`

**Datum:** 25.11.2026

**Ziel:** Aktien auch über bekannte Markennamen finden.

> wie schwierig ist es marken auf deren ticker zu mappen und vorzuschlagen?

**Kontext:** Die KI plante eine Vorschlagsliste aus der Symbolsuche von Twelve Data und
einer kleinen Markentabelle.

**Ergebnis:** `marken.js` angelegt und `stock-search.js` um Vorschläge erweitert.

## Zwei Aktien im selben Chart

**Datum:** 02.12.2026

**Ziel:** Zwei Aktien auswählen und vergleichen können.

> ich würde gerne eine funktion einbauen bei der man dann zwei aktien auswählen kann und die vergleichen kann

**Kontext:** Die KI schlug mehrere Varianten vor.

> so übereinanderlegen

> jetzt das übereinanderlegen der stockcharts zum vergleich der beiden

**Meine Entscheidung:** Beide Linien in einem Chart übereinander.

**Ergebnis:** Attribut `vergleich` und zweite Linie in `stock-chart.js`, zweites
`<stock-search>` und „Vergleich entfernen“ in `index.html`.

## `<zeitraum-auswahl>`

**Datum:** 02.12.2026

**Ziel:** Den Zeitraum über eine eigene, eingebettete Komponente festlegen.

> ich würde noch eine möglichkeit gerne haben bei der ich eine weitere webcomponente einbette die dann auf dass hier zugreift um das datum festzulegen - was würde sich da anbieten?

**Kontext:** Die KI schlug Varianten vor und empfahl eine Leiste mit Buttons.

**Meine Entscheidung:** Buttons statt Datumsfeldern.

**Ergebnis:** `zeitraum-auswahl.js` angelegt, Attribut `von` in `stock-chart.js`, Leiste in
`index.html` eingebunden.

**Kontext:** Beim Start zeigte der Chart 30 Handelstage, markiert war aber der Button „1M“.
Die KI empfahl, beim Start keinen Button zu markieren.

> wird dann beim start aber direkt etwas angezeigt?

**Ergebnis:** Startwert `value="1M"` aus `index.html` entfernt. Der Chart zeigt beim Start
weiterhin die letzten 30 Handelstage.

## `<stock-kennzahlen>`

**Datum:** 02.12.2026

**Ziel:** Aussagekräftige Kennzahlen in Kacheln anzeigen.

> kannst du noch paar sinnvolle daten herauslesen aus den aktien und die ins so kacheln angeben?

**Kontext:** Die KI schlug Kennzahlen und einen Aufbau vor.

> naja ich will ja dann schon auch die anderen daten vergleichen also maybe eine version in der es trotzdem übersichtlich bleibt

**Meine Entscheidung:** Die Kennzahlen müssen auch den Vergleich abdecken und dabei
übersichtlich bleiben.

**Kontext:** Neue Entwürfe: Variante A mit zwei Zeilen pro Kachel, Variante B als Tabelle.

> ja variante A, zeig mal

**Ergebnis:** `stock-chart.js` meldet die geladenen Kurse per Event `kurse-geladen`,
`stock-kennzahlen.js` berechnet daraus die Kacheln. Beides ist in `index.html` verbunden.

## Seite ohne Scrollen

**Datum:** 02.12.2026

**Ziel:** Die ganze Seite ohne Scrollen sichtbar machen.

> vielleicht noch größe leicht anpassen das alles in einem zu sehen ist ohne scrollen zu müssen

**Kontext:** Die KI maß die Seite nach und schlug vor, unter anderem die Höhe des Charts an
die Fensterhöhe anzupassen.

**Ergebnis:** Höhe über die CSS-Variable `--chart-hoehe`, Layout in `index.html` angepasst.

## `<aktien-logo>` und Titel mit Firmennamen

### 02.12.2026: Logos

**Ziel:** Firmenlogos anzeigen, ohne das API-Limit zu sprengen.

> kanst du noch die logos zeigen lassen?

**Kontext:** Die KI testete drei Quellen und empfahl Financial Modeling Prep, weil das keine
API-Credits kostet.

> also falls du die über die api bekommen kannst

**Meine Entscheidung:** Twelve Data statt der empfohlenen Quelle. Danach habe ich die Kosten beim API-Limit hinterfragt.

> pro minute hab ich 8 credits lohnt sich das? oder ist das okay für die vorführung?

**Ergebnis:** `aktien-logo.js` angelegt und im Titel von `<stock-chart>` verwendet. Die
Logo-Adresse wird im Browser gespeichert, damit jedes Symbol nur einmal einen Credit kostet.

### 02.12.2026: Titel beim Vergleich

**Ziel:** Eine doppelte Anzeige beseitigen, die mir beim Testen aufgefallen ist.

> wenn ich vergleiche kommt auf einmal eine zweite zeile mit beiden aktien und dann noch das obendrüber das sind dann insgesamt 3 und eins davon ist doppelt - ich würde eher in gleciher größe beim vergleich einfach neben dem intial angezeigten das hinschreiben. und vielleicht statt dem ticker den namen des unternehmens anzeigen

**Meine Entscheidung:** Beide Aktien gleich groß nebeneinander, Firmenname statt Ticker.

**Ergebnis:** Beide Aktien stehen im Titel gleich groß nebeneinander, mit Firmennamen statt
nur dem Ticker.

## Verständliche Fehlermeldungen

**Datum:** 16.12.2026

**Ziel:** Vor der Abgabe noch offene Schwachstellen finden.

> gibt es noch etwas was dir allgemein auffällt

**Kontext:** Die KI nannte unter anderem zwei Punkte: Fehler erschienen als englischer Text der
API, und ein falsches Vergleichssymbol leerte den ganzen Chart. Für beides schlug sie eine
Lösung vor und setzte sie nach Zustimmung um. Danach ließ ich mir die Änderung erklären.

> macht es das schwieriger zu erklären?

**Meine Entscheidung:** Die Fehlermeldungen behalten, die Lösung für das Vergleichssymbol wieder
entfernen, weil sie mir für den Nutzen zu kompliziert war.

**Ergebnis:** `fehlerText()` in `stock-chart.js` übersetzt die Fehlercodes der API, und eine
fehlende Verbindung wird gemeldet. Das Verhalten beim Vergleich steht als bekannte Grenze in der
[Implementation.md](../Implementation.md).

# Verständnis- und Rückfragen

Auswahl der Fragen, mit denen ich den erzeugten Code nachvollzogen und Vorschläge geprüft
habe, nach Thema sortiert und nicht in zeitlicher Reihenfolge. Dabei ist kein Code entstanden.

## Architektur und Projektstruktur

> ist die projektstruktur aktuell gut? würde man das so machen? das ist keine suggestiv frage überlege einfach ich will eine ehrlich antwort

> was ist das? https://unpkg.com/lightweight-charts@5.0.8/dist/lightweight-charts.standalone.production.mjs

> was sind es module?

## Aufbau der Komponenten

**Kontext:** Die Stichpunkte stammen aus einem Entwurf der AI.md, den die KI geschrieben hatte.

> - Aufbau einer Web Component: `customElements.define`, Shadow DOM, `observedAttributes`
> - Lebenszyklus: `connectedCallback`, `disconnectedCallback`, `attributeChangedCallback`
> - Warum die Größe eines Elements beim Einfügen noch nicht feststeht und wie man mit
>   `ResizeObserver` darauf reagiert
>
> kannst du mir das nochmal erklären?

> warum ist das in index ein fester wert? `<stock-chart symbol="AAPL"></stock-chart>`

> ist das also der standard bis es von der api überschrieben wird?

> ```js
> this.titel = shadow.querySelector('.titel');
> this.meldung = shadow.querySelector('.meldung');
> this.chartContainer = shadow.querySelector('.chart');
> ```
>
> sind .titel .meldung .chart sachen von twelve data?

> kannst du die einzelnen funktionen und so erklären?

> kannst du bitte den gesamten code erklären den wir seit der sitzung hier hunzugefügt haben?

**Kontext:** Zu den neuen Fehlermeldungen in `stock-chart.js`.

> ja erklär mir die änderung schritt für schritt

## Fehler gezielt testen

> kann ich das fehlerfeld aktuell provoziere?

## Daten und API

> was wäre bei den api calls noch dabei das ich mit reinnehmen könnte fürs nachst

> ist das holen der daten mehr oder weniger vorgegeben also sieh tder code da immer gleich aus?

> musst du die vorher als bild abspeichern? aber holst du die trotzde mvon der api?

> woher holt der sich denn aktuell die kurse? da ist doch gar kein api key?

// Abhängigkeiten: Lightweight Charts (als ES-Modul vom CDN) und der eigene API-Key.
import { createChart, AreaSeries, LineSeries, ColorType, LineStyle, PriceScaleMode } from 'https://unpkg.com/lightweight-charts@5.0.8/dist/lightweight-charts.standalone.production.mjs';
import { API_KEY } from '../config.js';

// Der Chart zeigt im Titel <aktien-logo> an und lädt die Komponente
// deshalb selbst; die Seite muss davon nichts wissen.
import './aktien-logo.js';

// Verständliche Meldung zum Fehlercode von Twelve Data.
function fehlerText(code, symbol) {
  if (code === 429) return 'API-Limit erreicht. Bitte eine Minute warten.';
  if (code === 401) return 'Der API-Key ist ungültig oder darf diese Aktie nicht abrufen.';
  if (code === 400 || code === 404) return `Für „${symbol}“ wurden keine Kurse gefunden.`;
  return 'Die Kurse konnten nicht geladen werden.';
}

// Lädt die Tageskurse für ein Symbol von Twelve Data. Ohne Startdatum sind es
// die letzten 30 Tage, mit Startdatum alle Tage ab diesem Datum.
// Die Kurse werden in das Format umgewandelt, das Lightweight Charts erwartet.
// Für die Flächen-Darstellung reicht der Schlusskurs (close) jedes Tages.
async function ladeKurse(symbol, von) {
  let url = 'https://api.twelvedata.com/time_series'
    + '?symbol=' + encodeURIComponent(symbol)
    + '&interval=1day'
    + '&apikey=' + encodeURIComponent(API_KEY);

  if (von) {
    // 5000 ist das Maximum der API. Begrenzt wird hier über das Startdatum,
    // ein Jahr sind nur rund 250 Handelstage.
    url += '&start_date=' + encodeURIComponent(von) + '&outputsize=5000';
  } else {
    url += '&outputsize=30';
  }

  // fetch schlägt nur fehl, wenn gar keine Antwort kommt, z. B. ohne Internet.
  let antwort;
  try {
    antwort = await fetch(url);
  } catch {
    throw new Error('Keine Verbindung zu Twelve Data.');
  }
  const daten = await antwort.json();

  // Twelve Data meldet Fehler mit status "error" und einem Fehlercode.
  if (daten.status !== 'ok') {
    throw new Error(fehlerText(daten.code, symbol));
  }

  // Die API liefert die neuesten Tage zuerst und die Zahlen als Text.
  // Lightweight Charts braucht aufsteigende Daten und echte Zahlen.
  // Hoch, Tief und Volumen zeichnet der Chart nicht, sie werden aber
  // für die Kennzahlen mitgegeben.
  return daten.values
    .map((tag) => ({
      time: tag.datetime,
      value: parseFloat(tag.close),
      hoch: parseFloat(tag.high),
      tief: parseFloat(tag.low),
      volumen: parseInt(tag.volume, 10),
    }))
    .reverse();
}

// Lightweight Charts bekommt nur Datum und Schlusskurs.
function nurSchlusskurse(kurse) {
  return kurse.map((tag) => ({ time: tag.time, value: tag.value }));
}

// Symbol → Promise mit dem vollen Firmennamen ('' = keiner gefunden).
// Die Symbolsuche von Twelve Data kostet keine API-Credits; der Speicher
// verhindert trotzdem doppelte Anfragen für dasselbe Symbol.
const firmennamen = new Map();

function ladeFirmenname(symbol) {
  if (!firmennamen.has(symbol)) {
    const url = 'https://api.twelvedata.com/symbol_search'
      + '?symbol=' + encodeURIComponent(symbol)
      + '&outputsize=30'
      + '&apikey=' + encodeURIComponent(API_KEY);

    const anfrage = fetch(url)
      .then((antwort) => antwort.json())
      .then((daten) => {
        // Wie in der Suche: nur US-Börsen, und das Symbol muss genau passen.
        const treffer = (daten.data || []).find((eintrag) => eintrag.symbol === symbol
          && eintrag.country === 'United States');
        return treffer ? treffer.instrument_name : '';
      })
      .catch(() => {
        // Beim nächsten Mal neu versuchen; bis dahin bleibt der Ticker stehen.
        firmennamen.delete(symbol);
        return '';
      });
    firmennamen.set(symbol, anfrage);
  }
  return firmennamen.get(symbol);
}

// Zusätze am Ende des Namens, die für die Anzeige nicht nötig sind.
const ZUSAETZE = /[,\s]+(inc\.?|corp\.?|corporation|co\.?|company|ltd\.?|limited|plc|holdings?|group|class [a-z]|common stock|ordinary shares|capital stock|shares)$/i;

// "Apple Inc." → "Apple", "Alphabet Inc. Class A Common Stock" → "Alphabet".
// Kürzere Namen, damit beim Vergleich zwei nebeneinander passen.
function kurzname(name) {
  let kurz = name.trim();
  while (ZUSAETZE.test(kurz)) {
    kurz = kurz.replace(ZUSAETZE, '');
  }
  return kurz || name;
}

// Liest eine CSS-Variable vom Element. So lassen sich die Farben des Charts
// von außen per CSS festlegen, obwohl Lightweight Charts selbst kein CSS kennt.
function cssVariable(element, name, ersatz) {
  return getComputedStyle(element).getPropertyValue(name).trim() || ersatz;
}

// Berechnet, um wie viel Prozent sich der Kurs vom ersten bis zum letzten Tag
// verändert hat. Bei weniger als zwei Tagen gibt es keinen Wert (NaN).
function veraenderung(kurse) {
  if (kurse.length < 2) {
    return NaN;
  }
  return (kurse[kurse.length - 1].value / kurse[0].value - 1) * 100;
}

// Prozentwert als Text, z. B. "+4,2 %" oder "-1,3 %".
function prozentText(wert) {
  return wert.toLocaleString('de-DE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'always',
  }) + ' %';
}

class StockChart extends HTMLElement {
  // Der Browser meldet Änderungen nur für Attribute, die hier aufgeführt sind.
  // "vergleich" ist optional: ist es gesetzt, wird eine zweite Aktie eingezeichnet.
  // "von" ist optional: ein Startdatum wie "2026-09-02". Ohne zeigt der Chart 30 Tage.
  static observedAttributes = ['symbol', 'vergleich', 'von'];

  constructor() {
    super();

    // Shadow DOM: eigener, gekapselter Bereich für HTML und CSS der Komponente.
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        /* Alle Farben kommen aus CSS-Variablen; die Werte nach dem Komma
           sind die Vorgabe, falls die Seite nichts festlegt. */
        :host {
          display: block;
          padding: 1.25rem 1.25rem 0.75rem;
          border-radius: 12px;
          background: var(--chart-hintergrund, #000);
          border: 1px solid var(--chart-rahmen, #1f1f2b);
          color: var(--chart-text, #e5e5ef);
          font-family: system-ui, sans-serif;
        }
        /* Titel: ein Eintrag pro Aktie. Beim Vergleich stehen beide
           gleich groß nebeneinander (auf schmalen Bildschirmen untereinander). */
        .titel {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.4rem 1.5rem;
          margin: 0 0 0.5rem;
          font-size: 1.1rem;
          font-weight: 600;
        }
        .eintrag {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
        }
        .ticker {
          font-size: 0.75rem;
          font-weight: 500;
          letter-spacing: 0.04em;
          color: var(--chart-beschriftung, #a1a1b5);
        }
        .plus {
          color: var(--chart-plus, #4ade80);
        }
        .minus {
          color: var(--chart-minus, #f87171);
        }
        /* Farbiger Punkt nur beim Vergleich, in der Farbe der Linie. */
        .punkt {
          flex: none;
          width: 0.6rem;
          height: 0.6rem;
          border-radius: 50%;
        }
        /* Die Höhe kann die Seite über --chart-hoehe festlegen, z. B. passend
           zur Fensterhöhe. autoSize sorgt dafür, dass der Chart mitwächst. */
        .chart {
          height: var(--chart-hoehe, 400px);
        }
        .meldung {
          margin: 0 0 0.5rem;
          min-height: 1.2em;
          font-size: 0.9rem;
          color: var(--chart-fehler, #f87171);
        }
        /* Ohne Fehler keine leere Zeile über dem Chart. */
        .meldung:empty {
          display: none;
        }
      </style>
      <h2 class="titel"></h2>
      <p class="meldung"></p>
      <div class="chart"></div>
    `;

    this.titel = shadow.querySelector('.titel');
    this.meldung = shadow.querySelector('.meldung');
    this.chartContainer = shadow.querySelector('.chart');
  }

  // Wird aufgerufen, sobald das Element in die Seite eingefügt wurde.
  connectedCallback() {
    // Farben aus den CSS-Variablen der Seite lesen (mit dunklen Vorgaben).
    const farbe = (name, ersatz) => cssVariable(this, name, ersatz);
    const hintergrund = farbe('--chart-hintergrund', '#000');
    const linie = farbe('--chart-linie', '#7c3aed');
    const beschriftung = farbe('--chart-beschriftung', '#a1a1b5');
    const fadenkreuz = farbe('--chart-fadenkreuz', '#4b4b63');

    // Die Linienfarben braucht später auch der Titel (farbige Punkte beim Vergleich).
    this.farbeLinie = linie;
    this.farbeVergleich = farbe('--chart-vergleich', '#22d3ee');

    // Chart im Container erzeugen; autoSize passt ihn an die Größe des Containers an.
    this.chart = createChart(this.chartContainer, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: hintergrund },
        textColor: beschriftung,
        fontFamily: 'system-ui, sans-serif',
        attributionLogo: true,
      },
      // Kein Raster, keine Rahmen: nur die Fläche soll wirken.
      grid: {
        vertLines: { visible: false },
        horzLines: { visible: false },
      },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
      crosshair: {
        vertLine: { color: fadenkreuz, labelBackgroundColor: linie },
        horzLine: { color: fadenkreuz, labelBackgroundColor: linie },
      },
    });

    // Flächen-Serie: Linie oben, darunter ein Verlauf, der nach unten ausblendet.
    // Die gestrichelte Linie mit Preisschild markiert den letzten Kurs.
    this.serie = this.chart.addSeries(AreaSeries, {
      lineColor: linie,
      lineWidth: 2,
      topColor: farbe('--chart-flaeche-oben', 'rgba(124, 58, 237, 0.55)'),
      bottomColor: farbe('--chart-flaeche-unten', 'rgba(124, 58, 237, 0.02)'),
      priceLineColor: linie,
      priceLineStyle: LineStyle.Dotted,
      crosshairMarkerBackgroundColor: linie,
    });

    // Zweite Serie für die Vergleichsaktie: nur eine Linie ohne Fläche,
    // damit sie die erste nicht verdeckt. Ohne Vergleich bleibt sie leer.
    this.vergleichSerie = this.chart.addSeries(LineSeries, {
      color: this.farbeVergleich,
      lineWidth: 2,
      priceLineVisible: false,
      crosshairMarkerBackgroundColor: this.farbeVergleich,
    });

    // autoSize misst den Container erst etwas später. Damit die Linie nicht
    // auf 0 px gestaucht bleibt, bei jeder Größenänderung neu auf die volle Breite verteilen.
    this.beobachter = new ResizeObserver(() => this.chart.timeScale().fitContent());
    this.beobachter.observe(this.chartContainer);

    this.aktualisieren();
  }

  // Wird aufgerufen, wenn das Element aus der Seite entfernt wird: Chart aufräumen.
  disconnectedCallback() {
    this.beobachter.disconnect();
    this.beobachter = null;
    this.chart.remove();
    this.chart = null;
    this.serie = null;
    this.vergleichSerie = null;
  }

  // Wird aufgerufen, wenn sich ein beobachtetes Attribut (symbol oder vergleich) ändert.
  attributeChangedCallback(name, alterWert, neuerWert) {
    // Den Titel sofort umstellen, nicht erst nach dem Laden.
    // Prozente und Vergleich kommen dazu, sobald die Kurse da sind.
    if (name === 'symbol') {
      this.titelZeigen([{ symbol: neuerWert }]);
    }

    // Beim ersten Laden der Seite gibt es den Chart noch nicht,
    // dann übernimmt connectedCallback das Laden.
    if (this.serie) {
      this.aktualisieren();
    }
  }

  // Lädt die Kurse für das Symbol (und ggf. die Vergleichsaktie) und zeigt sie an.
  async aktualisieren() {
    const symbol = this.getAttribute('symbol');
    const vergleich = this.getAttribute('vergleich');
    const von = this.getAttribute('von');
    if (!symbol) {
      return;
    }

    this.meldung.textContent = '';

    // Hat sich während des Ladens ein Attribut geändert oder wurde der Chart
    // entfernt, ist die Antwort veraltet und wird verworfen.
    const veraltet = () => symbol !== this.getAttribute('symbol')
      || vergleich !== this.getAttribute('vergleich')
      || von !== this.getAttribute('von')
      || !this.serie;

    try {
      // Beide Aktien gleichzeitig und über denselben Zeitraum laden;
      // ohne Vergleich bleibt die zweite Liste leer.
      const [kurse, vergleichKurse] = await Promise.all([
        ladeKurse(symbol, von),
        vergleich ? ladeKurse(vergleich, von) : [],
      ]);

      if (veraltet()) {
        return;
      }

      // Reihenfolge wichtig: erst die Vergleichslinie, dann die Hauptlinie.
      // Andersherum verliert Lightweight Charts beim Entfernen des Vergleichs
      // die Zeitachse, und der Chart bleibt leer.
      this.vergleichSerie.setData(nurSchlusskurse(vergleichKurse));
      this.serie.setData(nurSchlusskurse(kurse));

      // Beim Vergleich zeigt die Achse Prozent statt Dollar. Lightweight Charts
      // rechnet jede Linie relativ zu ihrem ersten Wert um, beide starten also bei 0 %.
      this.chart.priceScale('right').applyOptions({
        mode: vergleich ? PriceScaleMode.Percentage : PriceScaleMode.Normal,
      });

      // Ohne Vergleich nur die Aktie; mit Vergleich beide mit Farbe und Prozent.
      if (vergleich) {
        this.titelZeigen([
          { symbol, kurse, farbe: this.farbeLinie },
          { symbol: vergleich, kurse: vergleichKurse, farbe: this.farbeVergleich },
        ]);
      } else {
        this.titelZeigen([{ symbol }]);
      }

      this.chart.timeScale().fitContent();

      // Die geladenen Kurse melden, z. B. für <stock-kennzahlen>.
      // Der Chart weiß nicht, wer zuhört; die Seite entscheidet das.
      this.melden({
        haupt: { symbol, kurse },
        vergleich: vergleich ? { symbol: vergleich, kurse: vergleichKurse } : null,
      });
    } catch (fehler) {
      // Auch eine veraltete Fehlermeldung ignorieren.
      if (veraltet()) {
        return;
      }

      // Chart leeren und die Fehlermeldung anzeigen.
      this.vergleichSerie.setData([]);
      this.serie.setData([]);
      this.titelZeigen([{ symbol }]);
      this.meldung.textContent = fehler.message;

      // Keine gültigen Daten: Zuhörer sollen ihre alten Werte nicht stehen lassen.
      this.melden(null);
    }
  }

  // Löst "kurse-geladen" aus. detail ist null, wenn das Laden fehlgeschlagen ist.
  melden(detail) {
    this.dispatchEvent(new CustomEvent('kurse-geladen', {
      detail,
      bubbles: true,
      composed: true,
    }));
  }

  // Baut den Titel aus einem oder zwei Einträgen neu auf.
  // Jeder Eintrag: { symbol, kurse?, farbe? }. Mit "farbe" gibt es einen
  // farbigen Punkt, mit "kurse" die Veränderung in Prozent.
  titelZeigen(eintraege) {
    this.titel.replaceChildren(...eintraege
      .filter((eintrag) => eintrag.symbol)
      .map((eintrag) => this.titelEintrag(eintrag)));
  }

  // Ein Eintrag im Titel: [Punkt] Logo Name Ticker [Prozent].
  // textContent statt innerHTML: Namen aus der API werden nie als HTML gelesen.
  titelEintrag({ symbol, kurse, farbe }) {
    const eintrag = document.createElement('span');
    eintrag.className = 'eintrag';

    if (farbe) {
      const punkt = document.createElement('span');
      punkt.className = 'punkt';
      punkt.style.background = farbe;
      eintrag.append(punkt);
    }

    const logo = document.createElement('aktien-logo');
    logo.setAttribute('symbol', symbol);

    // Bis der Firmenname da ist, steht der Ticker an seiner Stelle.
    const name = document.createElement('span');
    name.textContent = symbol;

    const ticker = document.createElement('span');
    ticker.className = 'ticker';

    eintrag.append(logo, name, ticker);

    if (kurse) {
      const wert = veraenderung(kurse);
      const prozent = document.createElement('span');
      if (Number.isFinite(wert)) {
        prozent.textContent = prozentText(wert);
        if (wert > 0) prozent.className = 'plus';
        if (wert < 0) prozent.className = 'minus';
      }
      eintrag.append(prozent);
    }

    // Name nachladen. Wurde der Titel inzwischen neu gebaut, hängt dieser
    // Eintrag nicht mehr in der Seite; das Setzen schadet dann nicht.
    ladeFirmenname(symbol).then((vollerName) => {
      if (vollerName) {
        name.textContent = kurzname(vollerName);
        name.title = vollerName;
        ticker.textContent = symbol;
      }
    });

    return eintrag;
  }
}

// Das neue HTML-Element <stock-chart> beim Browser registrieren.
customElements.define('stock-chart', StockChart);

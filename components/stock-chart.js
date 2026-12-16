import { createChart, AreaSeries, LineSeries, ColorType, LineStyle, PriceScaleMode } from 'https://unpkg.com/lightweight-charts@5.0.8/dist/lightweight-charts.standalone.production.mjs';
import { API_KEY } from '../config.js';

// Logo für den Titel
import './aktien-logo.js';

// Fehlercode von Twelve Data als Text
function fehlerText(code, symbol) {
  if (code === 429) return 'API-Limit erreicht. Bitte eine Minute warten.';
  if (code === 401) return 'Der API-Key ist ungültig oder darf diese Aktie nicht abrufen.';
  if (code === 400 || code === 404) return `Für „${symbol}“ wurden keine Kurse gefunden.`;
  return 'Die Kurse konnten nicht geladen werden.';
}

// Tageskurse laden: ab "von", sonst die letzten 30 Tage
async function ladeKurse(symbol, von) {
  let url = 'https://api.twelvedata.com/time_series'
    + '?symbol=' + encodeURIComponent(symbol)
    + '&interval=1day'
    + '&apikey=' + encodeURIComponent(API_KEY);

  if (von) {
    // Maximum der API, begrenzt wird über das Datum
    url += '&start_date=' + encodeURIComponent(von) + '&outputsize=5000';
  } else {
    url += '&outputsize=30';
  }

  // schlägt nur fehl, wenn gar keine Antwort kommt
  let antwort;
  try {
    antwort = await fetch(url);
  } catch {
    throw new Error('Keine Verbindung zu Twelve Data.');
  }
  const daten = await antwort.json();

  if (daten.status !== 'ok') {
    throw new Error(fehlerText(daten.code, symbol));
  }

  // Die API liefert Text und den neuesten Tag zuerst, der Chart braucht Zahlen und den ältesten zuerst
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

function nurSchlusskurse(kurse) {
  return kurse.map((tag) => ({ time: tag.time, value: tag.value }));
}

// Symbol → Firmenname, damit nicht doppelt gefragt wird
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
        // nur US-Börsen, Symbol muss genau passen
        const treffer = (daten.data || []).find((eintrag) => eintrag.symbol === symbol
          && eintrag.country === 'United States');
        return treffer ? treffer.instrument_name : '';
      })
      .catch(() => {
        // beim nächsten Mal neu versuchen
        firmennamen.delete(symbol);
        return '';
      });
    firmennamen.set(symbol, anfrage);
  }
  return firmennamen.get(symbol);
}

const ZUSAETZE = /[,\s]+(inc\.?|corp\.?|corporation|co\.?|company|ltd\.?|limited|plc|holdings?|group|class [a-z]|common stock|ordinary shares|capital stock|shares)$/i;

// "Apple Inc." → "Apple"
function kurzname(name) {
  let kurz = name.trim();
  while (ZUSAETZE.test(kurz)) {
    kurz = kurz.replace(ZUSAETZE, '');
  }
  return kurz || name;
}

// CSS-Variable lesen, Lightweight Charts kann kein CSS
function cssVariable(element, name, ersatz) {
  return getComputedStyle(element).getPropertyValue(name).trim() || ersatz;
}

// Veränderung vom ersten bis zum letzten Tag in Prozent
function veraenderung(kurse) {
  if (kurse.length < 2) {
    return NaN;
  }
  return (kurse[kurse.length - 1].value / kurse[0].value - 1) * 100;
}

// z. B. "+4,2 %"
function prozentText(wert) {
  return wert.toLocaleString('de-DE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'always',
  }) + ' %';
}

class StockChart extends HTMLElement {
  // Bei diesen Attributen ruft der Browser attributeChangedCallback auf
  static observedAttributes = ['symbol', 'vergleich', 'von'];

  constructor() {
    super();

    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host {
          display: block;
          padding: 1.25rem 1.25rem 0.75rem;
          border-radius: 12px;
          background: var(--chart-hintergrund, #000);
          border: 1px solid var(--chart-rahmen, #1f1f2b);
          color: var(--chart-text, #e5e5ef);
          font-family: system-ui, sans-serif;
        }
        /* ein Eintrag pro Aktie */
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
        /* nur beim Vergleich */
        .punkt {
          flex: none;
          width: 0.6rem;
          height: 0.6rem;
          border-radius: 50%;
        }
        .chart {
          height: var(--chart-hoehe, 400px);
        }
        .meldung {
          margin: 0 0 0.5rem;
          min-height: 1.2em;
          font-size: 0.9rem;
          color: var(--chart-fehler, #f87171);
        }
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

  // Element wurde in die Seite eingefügt
  connectedCallback() {
    const farbe = (name, ersatz) => cssVariable(this, name, ersatz);
    const hintergrund = farbe('--chart-hintergrund', '#000');
    const linie = farbe('--chart-linie', '#7c3aed');
    const beschriftung = farbe('--chart-beschriftung', '#a1a1b5');
    const fadenkreuz = farbe('--chart-fadenkreuz', '#4b4b63');

    // braucht später auch der Titel
    this.farbeLinie = linie;
    this.farbeVergleich = farbe('--chart-vergleich', '#22d3ee');

    this.chart = createChart(this.chartContainer, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: hintergrund },
        textColor: beschriftung,
        fontFamily: 'system-ui, sans-serif',
        attributionLogo: true,
      },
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

    // Fläche für die Hauptaktie
    this.serie = this.chart.addSeries(AreaSeries, {
      lineColor: linie,
      lineWidth: 2,
      topColor: farbe('--chart-flaeche-oben', 'rgba(124, 58, 237, 0.55)'),
      bottomColor: farbe('--chart-flaeche-unten', 'rgba(124, 58, 237, 0.02)'),
      priceLineColor: linie,
      priceLineStyle: LineStyle.Dotted,
      crosshairMarkerBackgroundColor: linie,
    });

    // Linie für den Vergleich, sonst leer
    this.vergleichSerie = this.chart.addSeries(LineSeries, {
      color: this.farbeVergleich,
      lineWidth: 2,
      priceLineVisible: false,
      crosshairMarkerBackgroundColor: this.farbeVergleich,
    });

    // Beim Einfügen ist der Container noch 0 px breit, deshalb bei jeder Größenänderung anpassen
    this.beobachter = new ResizeObserver(() => this.chart.timeScale().fitContent());
    this.beobachter.observe(this.chartContainer);

    this.aktualisieren();
  }

  // Element wurde entfernt: aufräumen
  disconnectedCallback() {
    this.beobachter.disconnect();
    this.beobachter = null;
    this.chart.remove();
    this.chart = null;
    this.serie = null;
    this.vergleichSerie = null;
  }

  attributeChangedCallback(name, alterWert, neuerWert) {
    // Titel sofort umstellen, nicht erst nach dem Laden
    if (name === 'symbol') {
      this.titelZeigen([{ symbol: neuerWert }]);
    }

    // Beim Start gibt es den Chart noch nicht, dann lädt connectedCallback
    if (this.serie) {
      this.aktualisieren();
    }
  }

  // Kurse laden und anzeigen
  async aktualisieren() {
    const symbol = this.getAttribute('symbol');
    const vergleich = this.getAttribute('vergleich');
    const von = this.getAttribute('von');
    if (!symbol) {
      return;
    }

    this.meldung.textContent = '';

    // Wurde inzwischen etwas anderes gewählt?
    const veraltet = () => symbol !== this.getAttribute('symbol')
      || vergleich !== this.getAttribute('vergleich')
      || von !== this.getAttribute('von')
      || !this.serie;

    try {
      // beide Aktien gleichzeitig laden
      const [kurse, vergleichKurse] = await Promise.all([
        ladeKurse(symbol, von),
        vergleich ? ladeKurse(vergleich, von) : [],
      ]);

      if (veraltet()) {
        return;
      }

      // Erst die Vergleichslinie setzen! Andersherum bleibt der Chart
      // nach dem Entfernen des Vergleichs leer.
      this.vergleichSerie.setData(nurSchlusskurse(vergleichKurse));
      this.serie.setData(nurSchlusskurse(kurse));

      // Vergleich in Prozent, sonst Dollar
      this.chart.priceScale('right').applyOptions({
        mode: vergleich ? PriceScaleMode.Percentage : PriceScaleMode.Normal,
      });

      if (vergleich) {
        this.titelZeigen([
          { symbol, kurse, farbe: this.farbeLinie },
          { symbol: vergleich, kurse: vergleichKurse, farbe: this.farbeVergleich },
        ]);
      } else {
        this.titelZeigen([{ symbol }]);
      }

      this.chart.timeScale().fitContent();

      // Kurse an die Seite melden
      this.melden({
        haupt: { symbol, kurse },
        vergleich: vergleich ? { symbol: vergleich, kurse: vergleichKurse } : null,
      });
    } catch (fehler) {
      if (veraltet()) {
        return;
      }

      this.vergleichSerie.setData([]);
      this.serie.setData([]);
      this.titelZeigen([{ symbol }]);
      this.meldung.textContent = fehler.message;

      this.melden(null);
    }
  }

  // detail ist null bei einem Fehler
  melden(detail) {
    this.dispatchEvent(new CustomEvent('kurse-geladen', {
      detail,
      bubbles: true,
      composed: true,
    }));
  }

  // Einträge: { symbol, kurse?, farbe? }
  titelZeigen(eintraege) {
    this.titel.replaceChildren(...eintraege
      .filter((eintrag) => eintrag.symbol)
      .map((eintrag) => this.titelEintrag(eintrag)));
  }

  // textContent statt innerHTML, damit API-Texte nie als HTML gelesen werden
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

    // Ticker, bis der Firmenname geladen ist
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

customElements.define('stock-chart', StockChart);

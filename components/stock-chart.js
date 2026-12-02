// Abhängigkeiten: Lightweight Charts (als ES-Modul vom CDN) und der eigene API-Key.
import { createChart, AreaSeries, LineSeries, ColorType, LineStyle, PriceScaleMode } from 'https://unpkg.com/lightweight-charts@5.0.8/dist/lightweight-charts.standalone.production.mjs';
import { API_KEY } from '../config.js';

// Lädt die letzten 30 Tageskurse für ein Symbol von Twelve Data
// und wandelt sie in das Format um, das Lightweight Charts erwartet.
// Für die Flächen-Darstellung reicht der Schlusskurs (close) jedes Tages.
async function ladeKurse(symbol) {
  const url = 'https://api.twelvedata.com/time_series'
    + '?symbol=' + encodeURIComponent(symbol)
    + '&interval=1day'
    + '&outputsize=30'
    + '&apikey=' + encodeURIComponent(API_KEY);

  const antwort = await fetch(url);
  const daten = await antwort.json();

  // Twelve Data meldet Fehler mit status "error" und einer Nachricht.
  if (daten.status !== 'ok') {
    throw new Error(daten.message);
  }

  // Die API liefert die neuesten Kerzen zuerst und die Zahlen als Text.
  // Lightweight Charts braucht aufsteigende Daten und echte Zahlen.
  return daten.values
    .map((tag) => ({
      time: tag.datetime,
      value: parseFloat(tag.close),
    }))
    .reverse();
}

// Liest eine CSS-Variable vom Element. So lassen sich die Farben des Charts
// von außen per CSS festlegen, obwohl Lightweight Charts selbst kein CSS kennt.
function cssVariable(element, name, ersatz) {
  return getComputedStyle(element).getPropertyValue(name).trim() || ersatz;
}

// Berechnet, um wie viel Prozent sich der Kurs vom ersten bis zum letzten Tag
// verändert hat, und gibt das als Text aus, z. B. "+4,2 %" oder "-1,3 %".
function veraenderung(kurse) {
  if (kurse.length < 2) {
    return '';
  }

  const prozent = (kurse[kurse.length - 1].value / kurse[0].value - 1) * 100;
  return prozent.toLocaleString('de-DE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'always',
  }) + ' %';
}

class StockChart extends HTMLElement {
  // Der Browser meldet Änderungen nur für Attribute, die hier aufgeführt sind.
  // "vergleich" ist optional: ist es gesetzt, wird eine zweite Aktie eingezeichnet.
  static observedAttributes = ['symbol', 'vergleich'];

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
        .titel {
          margin: 0 0 0.25rem;
          font-size: 1.1rem;
          font-weight: 600;
          letter-spacing: 0.04em;
        }
        /* Legende: nur sichtbar, wenn zwei Aktien verglichen werden. */
        .legende {
          display: flex;
          gap: 1.25rem;
          margin: 0 0 0.25rem;
          font-size: 0.9rem;
        }
        .legende:empty {
          display: none;
        }
        .punkt {
          display: inline-block;
          width: 0.6rem;
          height: 0.6rem;
          margin-right: 0.4rem;
          border-radius: 50%;
        }
        .chart {
          height: 400px;
        }
        .meldung {
          margin: 0 0 0.5rem;
          min-height: 1.2em;
          font-size: 0.9rem;
          color: var(--chart-fehler, #f87171);
        }
      </style>
      <h2 class="titel"></h2>
      <p class="legende"></p>
      <p class="meldung"></p>
      <div class="chart"></div>
    `;

    this.titel = shadow.querySelector('.titel');
    this.legende = shadow.querySelector('.legende');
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

    // Die Linienfarben braucht später auch die Legende.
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

    // autoSize misst den Container erst etwas später. Damit die Kerzen nicht
    // auf 0 px gestaucht bleiben, bei jeder Größenänderung neu auf die volle Breite verteilen.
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
    if (name === 'symbol') {
      this.titel.textContent = neuerWert;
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
    if (!symbol) {
      return;
    }

    this.meldung.textContent = '';

    // Hat sich während des Ladens ein Attribut geändert oder wurde der Chart
    // entfernt, ist die Antwort veraltet und wird verworfen.
    const veraltet = () => symbol !== this.getAttribute('symbol')
      || vergleich !== this.getAttribute('vergleich')
      || !this.serie;

    try {
      // Beide Aktien gleichzeitig laden; ohne Vergleich bleibt die zweite Liste leer.
      const [kurse, vergleichKurse] = await Promise.all([
        ladeKurse(symbol),
        vergleich ? ladeKurse(vergleich) : [],
      ]);

      if (veraltet()) {
        return;
      }

      // Reihenfolge wichtig: erst die Vergleichslinie, dann die Hauptlinie.
      // Andersherum verliert Lightweight Charts beim Entfernen des Vergleichs
      // die Zeitachse, und der Chart bleibt leer.
      this.vergleichSerie.setData(vergleichKurse);
      this.serie.setData(kurse);

      // Beim Vergleich zeigt die Achse Prozent statt Dollar. Lightweight Charts
      // rechnet jede Linie relativ zu ihrem ersten Wert um, beide starten also bei 0 %.
      this.chart.priceScale('right').applyOptions({
        mode: vergleich ? PriceScaleMode.Percentage : PriceScaleMode.Normal,
      });

      if (vergleich) {
        this.legende.replaceChildren(
          this.legendenEintrag(symbol, kurse, this.farbeLinie),
          this.legendenEintrag(vergleich, vergleichKurse, this.farbeVergleich),
        );
      } else {
        this.legende.replaceChildren();
      }

      this.chart.timeScale().fitContent();
    } catch (fehler) {
      // Auch eine veraltete Fehlermeldung ignorieren.
      if (veraltet()) {
        return;
      }

      // Vorläufige Fehleranzeige; wird später ausgebaut.
      this.vergleichSerie.setData([]);
      this.serie.setData([]);
      this.legende.replaceChildren();
      this.meldung.textContent = 'Fehler: ' + fehler.message;
    }
  }

  // Baut einen Eintrag der Legende: farbiger Punkt, Symbol und Veränderung in Prozent.
  // textContent statt innerHTML: das Symbol wird nie als HTML gelesen.
  legendenEintrag(symbol, kurse, farbe) {
    const punkt = document.createElement('span');
    punkt.className = 'punkt';
    punkt.style.background = farbe;

    const eintrag = document.createElement('span');
    eintrag.append(punkt, symbol + ' ' + veraenderung(kurse));
    return eintrag;
  }
}

// Das neue HTML-Element <stock-chart> beim Browser registrieren.
customElements.define('stock-chart', StockChart);

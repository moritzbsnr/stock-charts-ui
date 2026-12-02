// Web Component <stock-search>: Eingabefeld, über das man ein Aktiensymbol wählt.
//
// Die Komponente kennt <stock-chart> nicht. Sie meldet nur per Event, welches
// Symbol gewählt wurde; die Seite entscheidet, was damit passiert.
//
// Event: "symbol-gewaehlt" mit event.detail.symbol, z. B. "MSFT".
//
// Beim Tippen schlägt sie passende Aktien vor: zuerst bekannte Marken aus
// marken.js, danach Treffer aus der Symbolsuche von Twelve Data.

import { API_KEY } from '../config.js';
import { MARKEN } from './marken.js';

// So viele Vorschläge werden höchstens angezeigt.
const MAX_VORSCHLAEGE = 6;

// Nur diese Arten von Wertpapieren werden vorgeschlagen.
const ERLAUBTE_TYPEN = ['Common Stock', 'ETF', 'Depositary Receipt'];

// Sucht über Twelve Data nach Aktien, deren Symbol oder Firmenname passt.
// Der kostenlose Plan deckt nur US-Börsen ab, deshalb wird danach gefiltert.
async function sucheSymbole(begriff) {
  const url = 'https://api.twelvedata.com/symbol_search'
    + '?symbol=' + encodeURIComponent(begriff)
    + '&outputsize=30'
    + '&apikey=' + encodeURIComponent(API_KEY);

  const antwort = await fetch(url);
  const daten = await antwort.json();

  if (!daten.data) {
    return [];
  }

  return daten.data
    .filter((eintrag) => eintrag.country === 'United States'
      && ERLAUBTE_TYPEN.includes(eintrag.instrument_type))
    .map((eintrag) => ({
      symbol: eintrag.symbol,
      name: eintrag.instrument_name + ' · ' + eintrag.exchange,
    }));
}

// Sucht in der Markentabelle nach Marken, die mit dem Begriff anfangen.
function sucheMarken(begriff) {
  const klein = begriff.toLowerCase();

  return MARKEN
    .filter((eintrag) => eintrag.marke.toLowerCase().startsWith(klein))
    .map((eintrag) => ({
      symbol: eintrag.symbol,
      name: eintrag.marke + ' → ' + eintrag.firma,
    }));
}

class StockSearch extends HTMLElement {
  // Der Browser meldet Änderungen nur für Attribute, die hier aufgeführt sind.
  static observedAttributes = ['value'];

  constructor() {
    super();

    // Shadow DOM: eigener, gekapselter Bereich für HTML und CSS der Komponente.
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        /* Farben aus denselben CSS-Variablen wie <stock-chart>. */
        :host {
          display: block;
          font-family: system-ui, sans-serif;
        }
        form {
          display: flex;
          gap: 0.5rem;
        }
        /* Hält Eingabefeld und Vorschlagsliste zusammen,
           damit die Liste direkt unter dem Feld erscheint. */
        .feld {
          position: relative;
          flex: 1;
          max-width: 16rem;
        }
        input {
          box-sizing: border-box;
          width: 100%;
          padding: 0.55rem 0.8rem;
          border: 1px solid var(--chart-rahmen, #1f1f2b);
          border-radius: 8px;
          background: var(--chart-hintergrund, #000);
          color: var(--chart-text, #e5e5ef);
          font: inherit;
        }
        input::placeholder {
          color: var(--chart-beschriftung, #a1a1b5);
        }
        input:focus {
          outline: none;
          border-color: var(--chart-linie, #7c3aed);
          box-shadow: 0 0 0 3px var(--chart-flaeche-oben, rgba(124, 58, 237, 0.55));
        }
        button[type="submit"] {
          padding: 0.55rem 1.1rem;
          border: none;
          border-radius: 8px;
          background: var(--chart-linie, #7c3aed);
          color: #fff;
          font: inherit;
          font-weight: 600;
          cursor: pointer;
        }
        button[type="submit"]:hover {
          filter: brightness(1.15);
        }
        button:focus-visible {
          outline: 2px solid var(--chart-text, #e5e5ef);
          outline-offset: 2px;
        }

        /* Vorschlagsliste: liegt über dem Chart, direkt unter dem Feld. */
        .vorschlaege {
          position: absolute;
          top: calc(100% + 4px);
          left: 0;
          z-index: 10;
          min-width: 100%;
          width: max-content;
          max-width: 24rem;
          margin: 0;
          padding: 0.25rem;
          list-style: none;
          border: 1px solid var(--chart-rahmen, #1f1f2b);
          border-radius: 8px;
          background: var(--chart-hintergrund, #000);
        }
        .vorschlaege[hidden] {
          display: none;
        }
        .vorschlag {
          display: flex;
          gap: 0.6rem;
          width: 100%;
          padding: 0.45rem 0.6rem;
          border: none;
          border-radius: 6px;
          background: none;
          color: var(--chart-text, #e5e5ef);
          font: inherit;
          text-align: left;
          cursor: pointer;
        }
        .vorschlag:hover,
        .vorschlag:focus-visible {
          background: var(--chart-rahmen, #1f1f2b);
          outline: none;
        }
        .symbol {
          min-width: 3.5rem;
          font-weight: 600;
        }
        .name {
          color: var(--chart-beschriftung, #a1a1b5);
        }
      </style>
      <form>
        <div class="feld">
          <input name="symbol" aria-label="Aktie oder Marke" placeholder="z. B. MSFT oder Apple" autocomplete="off" required>
          <ul class="vorschlaege" hidden></ul>
        </div>
        <button type="submit">Anzeigen</button>
      </form>
    `;

    this.formular = shadow.querySelector('form');
    this.eingabe = shadow.querySelector('input');
    this.liste = shadow.querySelector('.vorschlaege');

    // Zählt die Suchen mit. So erkennt man, ob eine Antwort noch aktuell ist.
    this.sucheNr = 0;

    // Enter im Feld und Klick auf den Button lösen beide "submit" aus.
    this.formular.addEventListener('submit', (event) => {
      // Verhindert, dass der Browser die Seite neu lädt.
      event.preventDefault();
      this.waehlen();
    });

    // Bei jeder Eingabe neue Vorschläge suchen.
    this.eingabe.addEventListener('input', () => this.eingabeGeaendert());

    // Esc schließt die Vorschlagsliste.
    this.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.schliessen();
      }
    });

    // Klick auf einen Vorschlag: Symbol übernehmen und wählen.
    this.liste.addEventListener('click', (event) => {
      const knopf = event.target.closest('button');
      if (knopf) {
        this.eingabe.value = knopf.dataset.symbol;
        this.waehlen();
      }
    });

    // Klick irgendwo außerhalb der Komponente schließt die Liste.
    // composedPath() enthält auch Elemente im Shadow DOM.
    this.klickAussen = (event) => {
      if (!event.composedPath().includes(this)) {
        this.schliessen();
      }
    };
  }

  connectedCallback() {
    document.addEventListener('click', this.klickAussen);
  }

  disconnectedCallback() {
    document.removeEventListener('click', this.klickAussen);
    clearTimeout(this.timer);
  }

  // Wird aufgerufen, wenn sich ein beobachtetes Attribut (hier: value) ändert.
  // So kann die Seite einen Startwert vorgeben: <stock-search value="AAPL">
  attributeChangedCallback(name, alterWert, neuerWert) {
    if (name === 'value') {
      this.eingabe.value = neuerWert ?? '';
    }
  }

  // Wartet nach dem Tippen kurz ab, bevor gesucht wird (Debounce).
  // So wird nicht bei jedem einzelnen Buchstaben eine Anfrage geschickt.
  eingabeGeaendert() {
    clearTimeout(this.timer);
    this.sucheNr++;

    const begriff = this.eingabe.value.trim();
    if (begriff.length < 2) {
      this.liste.hidden = true;
      return;
    }

    const nr = this.sucheNr;
    this.timer = setTimeout(() => this.vorschlagen(begriff, nr), 300);
  }

  // Sucht Marken und Aktien zum Begriff und zeigt sie als Liste an.
  async vorschlagen(begriff, nr) {
    const marken = sucheMarken(begriff);

    // Schlägt die Suche fehl, werden eben nur die Marken angezeigt.
    let aktien = [];
    try {
      aktien = await sucheSymbole(begriff);
    } catch {
      aktien = [];
    }

    // Wurde inzwischen weitergetippt oder die Liste geschlossen,
    // ist diese Antwort veraltet und wird verworfen.
    if (nr !== this.sucheNr) {
      return;
    }

    // Marken zuerst, jedes Symbol nur einmal, höchstens MAX_VORSCHLAEGE.
    const gesehen = new Set();
    const vorschlaege = [];
    for (const vorschlag of [...marken, ...aktien]) {
      if (!gesehen.has(vorschlag.symbol)) {
        gesehen.add(vorschlag.symbol);
        vorschlaege.push(vorschlag);
      }
    }

    this.anzeigen(vorschlaege.slice(0, MAX_VORSCHLAEGE));
  }

  // Baut die Vorschlagsliste neu auf.
  // textContent statt innerHTML: Texte aus der API werden nie als HTML gelesen.
  anzeigen(vorschlaege) {
    if (vorschlaege.length === 0) {
      this.liste.hidden = true;
      return;
    }

    const eintraege = vorschlaege.map((vorschlag) => {
      const symbol = document.createElement('span');
      symbol.className = 'symbol';
      symbol.textContent = vorschlag.symbol;

      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = vorschlag.name;

      const knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'vorschlag';
      knopf.dataset.symbol = vorschlag.symbol;
      knopf.append(symbol, name);

      const eintrag = document.createElement('li');
      eintrag.append(knopf);
      return eintrag;
    });

    this.liste.replaceChildren(...eintraege);
    this.liste.hidden = false;
  }

  // Schließt die Liste und verwirft noch laufende Suchen.
  schliessen() {
    clearTimeout(this.timer);
    this.sucheNr++;
    this.liste.hidden = true;
  }

  // Liest das Symbol aus dem Feld und meldet es per Event.
  waehlen() {
    const begriff = this.eingabe.value.trim();
    if (!begriff) {
      return;
    }

    this.schliessen();

    // Ist der Begriff eine bekannte Marke, deren Symbol nehmen ("google" → GOOGL).
    const marke = MARKEN.find((eintrag) => eintrag.marke.toLowerCase() === begriff.toLowerCase());

    // Symbole werden groß geschrieben.
    const symbol = (marke ? marke.symbol : begriff).toUpperCase();
    this.eingabe.value = symbol;

    // bubbles: das Event steigt im DOM nach oben, man kann es also auch
    // weiter oben abfangen. composed: es verlässt das Shadow DOM.
    this.dispatchEvent(new CustomEvent('symbol-gewaehlt', {
      detail: { symbol },
      bubbles: true,
      composed: true,
    }));
  }
}

// Das neue HTML-Element <stock-search> beim Browser registrieren.
customElements.define('stock-search', StockSearch);

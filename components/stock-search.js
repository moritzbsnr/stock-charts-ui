// <stock-search>: Suchfeld mit Vorschlägen.
// Meldet die Auswahl per Event "symbol-gewaehlt" (event.detail.symbol).

import { API_KEY } from '../config.js';
import { MARKEN } from './marken.js';

const MAX_VORSCHLAEGE = 6;

const ERLAUBTE_TYPEN = ['Common Stock', 'ETF', 'Depositary Receipt'];

// Aktien bei Twelve Data suchen (kostenloser Plan: nur US-Börsen)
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

// Marken, die mit dem Begriff anfangen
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
  static observedAttributes = ['value'];

  constructor() {
    super();

    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: system-ui, sans-serif;
        }
        form {
          display: flex;
          gap: 0.5rem;
        }
        /* damit die Liste direkt unter dem Feld liegt */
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

    // Nummer der letzten Suche, um alte Antworten zu erkennen
    this.sucheNr = 0;

    // Enter oder Klick auf den Button
    this.formular.addEventListener('submit', (event) => {
      // Seite nicht neu laden
      event.preventDefault();
      this.waehlen();
    });

    this.eingabe.addEventListener('input', () => this.eingabeGeaendert());

    this.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.schliessen();
      }
    });

    // Klick auf einen Vorschlag
    this.liste.addEventListener('click', (event) => {
      const knopf = event.target.closest('button');
      if (knopf) {
        this.eingabe.value = knopf.dataset.symbol;
        this.waehlen();
      }
    });

    // Klick außerhalb schließt die Liste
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

  attributeChangedCallback(name, alterWert, neuerWert) {
    if (name === 'value') {
      this.eingabe.value = neuerWert ?? '';
    }
  }

  // Erst 300 ms nach dem letzten Tippen suchen (Debounce)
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

  async vorschlagen(begriff, nr) {
    const marken = sucheMarken(begriff);

    // ohne Antwort nur die Marken zeigen
    let aktien = [];
    try {
      aktien = await sucheSymbole(begriff);
    } catch {
      aktien = [];
    }

    // veraltete Antwort verwerfen
    if (nr !== this.sucheNr) {
      return;
    }

    // Marken zuerst, jedes Symbol nur einmal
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

  schliessen() {
    clearTimeout(this.timer);
    this.sucheNr++;
    this.liste.hidden = true;
  }

  // Symbol aus dem Feld per Event melden
  waehlen() {
    const begriff = this.eingabe.value.trim();
    if (!begriff) {
      return;
    }

    this.schliessen();

    // "google" → GOOGL
    const marke = MARKEN.find((eintrag) => eintrag.marke.toLowerCase() === begriff.toLowerCase());

    const symbol = (marke ? marke.symbol : begriff).toUpperCase();
    this.eingabe.value = symbol;

    // composed: Event verlässt das Shadow DOM
    this.dispatchEvent(new CustomEvent('symbol-gewaehlt', {
      detail: { symbol },
      bubbles: true,
      composed: true,
    }));
  }
}

customElements.define('stock-search', StockSearch);

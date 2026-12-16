// <aktien-logo>: rundes Firmenlogo, ohne Logo der Anfangsbuchstabe.
// Jede Abfrage kostet einen API-Credit, deshalb wird die Adresse gespeichert.

import { API_KEY } from '../config.js';

// Promise speichern, damit gleichzeitige Anfragen nur einmal rausgehen
const zwischenspeicher = new Map();

const SPEICHER_PREFIX = 'aktien-logo:';

// localStorage kann gesperrt sein, z. B. im privaten Modus
function gespeichert(symbol) {
  try {
    return localStorage.getItem(SPEICHER_PREFIX + symbol);
  } catch {
    return null;
  }
}

function speichern(symbol, adresse) {
  try {
    localStorage.setItem(SPEICHER_PREFIX + symbol, adresse);
  } catch {
    // dann eben ohne Speichern
  }
}

// Die API liefert nur die Adresse, das Bild lädt der Browser
async function frageLogoAb(symbol) {
  const url = 'https://api.twelvedata.com/logo'
    + '?symbol=' + encodeURIComponent(symbol)
    + '&apikey=' + encodeURIComponent(API_KEY);

  const antwort = await fetch(url);
  const daten = await antwort.json();

  // Fehler nicht speichern, sonst fehlt das Logo für immer
  if (daten.status === 'error') {
    throw new Error(daten.message);
  }
  return daten.url || '';
}

function logoAdresse(symbol) {
  const bekannt = gespeichert(symbol);
  if (bekannt !== null) {
    return Promise.resolve(bekannt);
  }

  if (!zwischenspeicher.has(symbol)) {
    const anfrage = frageLogoAb(symbol)
      .then((adresse) => {
        speichern(symbol, adresse);
        return adresse;
      })
      .catch(() => {
        // beim nächsten Mal neu versuchen
        zwischenspeicher.delete(symbol);
        return '';
      });
    zwischenspeicher.set(symbol, anfrage);
  }
  return zwischenspeicher.get(symbol);
}

class AktienLogo extends HTMLElement {
  static observedAttributes = ['symbol'];

  constructor() {
    super();

    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host {
          display: inline-flex;
          flex: none;
          width: var(--logo-groesse, 1.5rem);
          height: var(--logo-groesse, 1.5rem);
          vertical-align: middle;
        }
        /* weißer Kreis, weil viele Logos dunkel sind */
        img {
          width: 100%;
          height: 100%;
          box-sizing: border-box;
          padding: 2px;
          border-radius: 50%;
          background: #fff;
          object-fit: contain;
        }
        .buchstabe {
          display: grid;
          place-items: center;
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: var(--chart-rahmen, #1f1f2b);
          color: var(--chart-text, #e5e5ef);
          font: 600 0.7rem system-ui, sans-serif;
        }
        [hidden] {
          display: none;
        }
      </style>
      <span class="buchstabe"></span>
      <img alt="" hidden>
    `;

    this.buchstabe = shadow.querySelector('.buchstabe');
    this.bild = shadow.querySelector('img');

    this.bild.addEventListener('load', () => {
      this.bild.hidden = false;
      this.buchstabe.hidden = true;
    });
  }

  attributeChangedCallback(name, alterWert, neuerWert) {
    if (name === 'symbol') {
      this.laden(neuerWert);
    }
  }

  // erst der Buchstabe, dann das Logo
  async laden(symbol) {
    this.bild.hidden = true;
    this.bild.removeAttribute('src');
    this.buchstabe.hidden = false;
    this.buchstabe.textContent = symbol ? symbol[0] : '';

    if (!symbol) {
      return;
    }

    const adresse = await logoAdresse(symbol);

    // inzwischen ein anderes Symbol?
    if (symbol !== this.getAttribute('symbol') || !adresse) {
      return;
    }
    this.bild.src = adresse;
  }
}

customElements.define('aktien-logo', AktienLogo);

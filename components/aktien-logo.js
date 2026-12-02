// Web Component <aktien-logo>: kleines rundes Firmenlogo zu einem Aktiensymbol.
//
// Das Logo kommt von Twelve Data (/logo). Jede Abfrage kostet einen API-Credit,
// deshalb wird jedes Symbol nur einmal abgefragt und das Ergebnis gemerkt:
// im Speicher (für alle <aktien-logo> der Seite) und im localStorage
// (über das Neuladen der Seite hinweg).
// Solange kein Logo da ist oder es keins gibt, steht der Anfangsbuchstabe da.

import { API_KEY } from '../config.js';

// Symbol → Promise mit der Bild-Adresse ('' = kein Logo vorhanden).
// Ein Promise statt der fertigen Adresse: Fragen Titel und Legende
// gleichzeitig nach demselben Symbol, geht trotzdem nur eine Anfrage raus.
const zwischenspeicher = new Map();

const SPEICHER_PREFIX = 'aktien-logo:';

// localStorage kann fehlen oder gesperrt sein (z. B. privater Modus),
// dann klappt es eben nur ohne Speichern.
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
    // nicht schlimm, dann wird beim nächsten Laden neu gefragt
  }
}

// Fragt Twelve Data nach der Bild-Adresse des Logos.
// Die API liefert nur die Adresse; das Bild selbst lädt der Browser
// danach ganz normal, ohne API-Key und ohne Credit.
async function frageLogoAb(symbol) {
  const url = 'https://api.twelvedata.com/logo'
    + '?symbol=' + encodeURIComponent(symbol)
    + '&apikey=' + encodeURIComponent(API_KEY);

  const antwort = await fetch(url);
  const daten = await antwort.json();

  // Fehler (z. B. Limit erreicht) nicht merken, sonst bliebe das Logo für immer weg.
  if (daten.status === 'error') {
    throw new Error(daten.message);
  }
  return daten.url || '';
}

// Liefert die Bild-Adresse: aus dem localStorage, aus dem Speicher oder neu abgefragt.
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
        // Beim nächsten Mal neu versuchen; bis dahin den Buchstaben zeigen.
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
        /* Größe von außen über --logo-groesse einstellbar. */
        :host {
          display: inline-flex;
          flex: none;
          width: var(--logo-groesse, 1.5rem);
          height: var(--logo-groesse, 1.5rem);
          vertical-align: middle;
        }
        /* Weißer Kreis: Viele Logos sind dunkel (z. B. Apple)
           und wären auf dem schwarzen Hintergrund unsichtbar. */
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

    // Erst wenn das Bild wirklich geladen ist, den Buchstaben ersetzen.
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

  // Zeigt zuerst den Buchstaben und lädt dann das Logo nach.
  async laden(symbol) {
    this.bild.hidden = true;
    this.bild.removeAttribute('src');
    this.buchstabe.hidden = false;
    this.buchstabe.textContent = symbol ? symbol[0] : '';

    if (!symbol) {
      return;
    }

    const adresse = await logoAdresse(symbol);

    // Inzwischen ein anderes Symbol? Dann ist dieses Logo veraltet.
    if (symbol !== this.getAttribute('symbol') || !adresse) {
      return;
    }
    this.bild.src = adresse;
  }
}

customElements.define('aktien-logo', AktienLogo);

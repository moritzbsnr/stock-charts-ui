// Web Component <stock-kennzahlen>: Kacheln mit Kennzahlen zu einer Aktie,
// beim Vergleich zu zwei Aktien (eine Zeile pro Aktie).
//
// Sie lädt nichts selbst. Die Seite übergibt die Kurse, die <stock-chart>
// ohnehin geladen hat, über die Property "daten":
//   kennzahlen.daten = { haupt: { symbol, kurse }, vergleich: { symbol, kurse } | null };
//   kennzahlen.daten = null;   // leert die Kacheln
//
// Property statt Attribut: Attribute können nur Text enthalten,
// hier sind es aber Listen mit bis zu 250 Tagen.

// ---------- Formatieren ----------

// Wird angezeigt, wenn sich ein Wert nicht berechnen lässt.
const KEIN_WERT = '–';

// Zahl deutsch formatieren; NaN oder Infinity werden zu "–".
function zahl(wert, optionen) {
  return Number.isFinite(wert) ? wert.toLocaleString('de-DE', optionen) : KEIN_WERT;
}

// Immer genau zwei Nachkommastellen, damit z. B. "309,90" nicht als "309,9" erscheint.
const ZWEI_STELLEN = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

function dollar(wert) {
  return zahl(wert, ZWEI_STELLEN) + ' $';
}

function prozent(wert) {
  return zahl(wert, { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'always' }) + ' %';
}

// "2026-11-26" → "26.11.2026". Bewusst ohne new Date(), das rechnet
// solche Texte in UTC um und kann einen Tag danebenliegen.
function datum(text) {
  const [jahr, monat, tag] = text.split('-');
  return `${tag}.${monat}.${jahr}`;
}

// ---------- Berechnen ----------

// Durchschnitt; ungültige Werte (z. B. fehlendes Volumen) werden übersprungen.
function durchschnitt(werte) {
  const gueltig = werte.filter(Number.isFinite);
  if (gueltig.length === 0) {
    return NaN;
  }
  return gueltig.reduce((summe, wert) => summe + wert, 0) / gueltig.length;
}

// Berechnet alle Kennzahlen aus den Tageskursen (aufsteigend sortiert).
function berechnen(kurse) {
  if (kurse.length === 0) {
    return null;
  }

  const erster = kurse[0];
  const letzter = kurse[kurse.length - 1];
  const vorletzter = kurse[kurse.length - 2];   // fehlt, wenn es nur einen Tag gibt

  // Den Tag mit dem höchsten Hoch und den mit dem niedrigsten Tief suchen.
  let hoch = erster;
  let tief = erster;
  for (const tag of kurse) {
    if (tag.hoch > hoch.hoch) hoch = tag;
    if (tag.tief < tief.tief) tief = tag;
  }

  // Veränderung von Tag zu Tag in Prozent, ohne Vorzeichen.
  // Ihr Durchschnitt zeigt, wie stark die Aktie typischerweise schwankt.
  const bewegungen = [];
  for (let i = 1; i < kurse.length; i++) {
    bewegungen.push(Math.abs(kurse[i].value / kurse[i - 1].value - 1) * 100);
  }

  return {
    kurs: letzter.value,
    vortag: vorletzter ? (letzter.value / vorletzter.value - 1) * 100 : NaN,
    zeitraum: (letzter.value / erster.value - 1) * 100,
    hoch,
    tief,
    volumen: durchschnitt(kurse.map((tag) => tag.volumen)),
    schwankung: durchschnitt(bewegungen),
  };
}

// ---------- Kacheln ----------

// Text-Knoten für normale Werte.
function text(inhalt) {
  return document.createTextNode(inhalt);
}

// Prozentwert grün (Plus) oder rot (Minus).
function tendenz(wert, klein) {
  const element = document.createElement('span');
  element.textContent = prozent(wert);
  if (wert > 0) element.classList.add('plus');
  if (wert < 0) element.classList.add('minus');
  if (klein) element.classList.add('klein');
  return element;
}

// Welche Kacheln es gibt. Jede hat eine Überschrift und baut aus den
// Kennzahlen einer Aktie den Inhalt einer Zeile (optional mit Tooltip).
// Eine neue Kachel = ein neuer Eintrag hier.
const KACHELN = [
  {
    titel: 'Letzter Kurs',
    inhalt: (k) => [text(dollar(k.kurs)), tendenz(k.vortag, true)],
    tooltip: () => 'Schlusskurs; daneben die Veränderung zum Vortag',
  },
  {
    titel: 'Im Zeitraum',
    inhalt: (k) => [tendenz(k.zeitraum)],
  },
  {
    titel: 'Hoch / Tief',
    inhalt: (k) => [text(zahl(k.hoch.hoch, ZWEI_STELLEN) + ' / ' + zahl(k.tief.tief, ZWEI_STELLEN))],
    tooltip: (k) => `Hoch am ${datum(k.hoch.time)}, Tief am ${datum(k.tief.time)}`,
  },
  {
    titel: 'Ø Volumen',
    // "compact" macht aus 52300000 automatisch "52,3 Mio."
    inhalt: (k) => [text(zahl(k.volumen, { notation: 'compact', maximumFractionDigits: 1 }))],
    tooltip: () => 'Gehandelte Aktien pro Tag im Durchschnitt',
  },
  {
    titel: 'Schwankung',
    inhalt: (k) => [text('± ' + zahl(k.schwankung, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %')],
    tooltip: () => 'Durchschnittliche Veränderung von Tag zu Tag',
  },
];

// ---------- Komponente ----------

class StockKennzahlen extends HTMLElement {
  constructor() {
    super();

    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: system-ui, sans-serif;
        }
        /* So viele Spalten, wie nebeneinander passen; schmale Bildschirme
           bekommen automatisch mehrere Zeilen. */
        .raster {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
          gap: 0.75rem;
          margin-top: 1rem;
        }
        /* Ohne Daten keine Kacheln und kein Abstand. */
        .raster:empty {
          display: none;
        }
        .kachel {
          padding: 0.8rem 1rem;
          border: 1px solid var(--chart-rahmen, #1f1f2b);
          border-radius: 12px;
          background: var(--chart-hintergrund, #000);
          color: var(--chart-text, #e5e5ef);
        }
        .titel {
          margin: 0 0 0.4rem;
          font-size: 0.8rem;
          color: var(--chart-beschriftung, #a1a1b5);
        }
        .zeile {
          display: flex;
          align-items: baseline;
          gap: 0.4rem;
          font-size: 1.05rem;
          font-weight: 600;
          /* Ziffern gleich breit, damit Zahlen untereinander sauber stehen. */
          font-variant-numeric: tabular-nums;
        }
        .klein {
          font-size: 0.8rem;
          font-weight: 500;
        }
        .plus {
          color: var(--chart-plus, #4ade80);
        }
        .minus {
          color: var(--chart-minus, #f87171);
        }
        /* Farbige Punkte nur beim Vergleich, in den Farben der Chart-Linien. */
        .punkt {
          flex: none;
          align-self: center;
          width: 0.55rem;
          height: 0.55rem;
          border-radius: 50%;
        }
        .punkt.haupt {
          background: var(--chart-linie, #7c3aed);
        }
        .punkt.vergleich {
          background: var(--chart-vergleich, #22d3ee);
        }
      </style>
      <div class="raster"></div>
    `;

    this.raster = shadow.querySelector('.raster');
    this._daten = null;
  }

  // Property: Setzt die Seite neue Daten, werden die Kacheln neu gebaut.
  set daten(daten) {
    this._daten = daten;
    this.zeichnen();
  }

  get daten() {
    return this._daten;
  }

  // Baut alle Kacheln neu auf.
  // createElement statt innerHTML: Symbole werden nie als HTML gelesen.
  zeichnen() {
    if (!this._daten) {
      this.raster.replaceChildren();
      return;
    }

    // Eine oder zwei Aktien, jeweils mit ihren berechneten Kennzahlen.
    const aktien = [{ art: 'haupt', ...this._daten.haupt }];
    if (this._daten.vergleich) {
      aktien.push({ art: 'vergleich', ...this._daten.vergleich });
    }
    for (const aktie of aktien) {
      aktie.kennzahlen = berechnen(aktie.kurse);
    }
    const mitVergleich = aktien.length > 1;

    const kacheln = KACHELN.map((kachel) => {
      const titel = document.createElement('p');
      titel.className = 'titel';
      titel.textContent = kachel.titel;

      // Pro Aktie eine Zeile.
      const zeilen = aktien.map((aktie) => {
        const zeile = document.createElement('div');
        zeile.className = 'zeile';

        if (mitVergleich) {
          const punkt = document.createElement('span');
          punkt.className = 'punkt ' + aktie.art;
          punkt.title = aktie.symbol;
          zeile.append(punkt);
        }

        if (aktie.kennzahlen) {
          zeile.append(...kachel.inhalt(aktie.kennzahlen));
          if (kachel.tooltip) {
            zeile.title = kachel.tooltip(aktie.kennzahlen);
          }
        } else {
          zeile.append(KEIN_WERT);
        }
        return zeile;
      });

      const element = document.createElement('div');
      element.className = 'kachel';
      element.append(titel, ...zeilen);
      return element;
    });

    this.raster.replaceChildren(...kacheln);
  }
}

customElements.define('stock-kennzahlen', StockKennzahlen);

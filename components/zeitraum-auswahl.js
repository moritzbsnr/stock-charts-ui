// Web Component <zeitraum-auswahl>: Buttonleiste zum Wählen des Zeitraums.
//
// Wie <stock-search> kennt sie den Chart nicht. Sie meldet nur per Event,
// welcher Zeitraum gewählt wurde; die Seite entscheidet, was damit passiert.
//
// Event: "zeitraum-gewaehlt" mit
//   event.detail.zeitraum  Kürzel, z. B. "3M"
//   event.detail.von       Startdatum, z. B. "2026-09-02"

// Die angebotenen Zeiträume. Monate werden über den Kalender gerechnet,
// damit "1M" einen Kalendermonat zurückgeht und nicht pauschal 30 Tage.
// Am Monatsende kann es um einige Tage abweichen, wenn es den Tag nicht gibt
// (z. B. 31. Februar).
const ZEITRAEUME = [
  { kuerzel: '1W', tage: 7 },
  { kuerzel: '1M', monate: 1 },
  { kuerzel: '3M', monate: 3 },
  { kuerzel: '6M', monate: 6 },
  { kuerzel: '1J', monate: 12 },
];

// Rechnet von heute aus zurück und gibt das Datum als "JJJJ-MM-TT" zurück,
// so wie es die Twelve-Data-API erwartet.
function startDatum(zeitraum) {
  const datum = new Date();
  if (zeitraum.tage) {
    datum.setDate(datum.getDate() - zeitraum.tage);
  }
  if (zeitraum.monate) {
    datum.setMonth(datum.getMonth() - zeitraum.monate);
  }

  // Nicht toISOString(): Das rechnet in UTC und liegt kurz nach Mitternacht
  // einen Tag daneben. Deshalb das Datum selbst aus der lokalen Zeit bauen.
  const jahr = datum.getFullYear();
  const monat = String(datum.getMonth() + 1).padStart(2, '0');
  const tag = String(datum.getDate()).padStart(2, '0');
  return `${jahr}-${monat}-${tag}`;
}

class ZeitraumAuswahl extends HTMLElement {
  // "value" ist das Kürzel des aktiven Zeitraums, z. B. "1M".
  static observedAttributes = ['value'];

  constructor() {
    super();

    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host {
          display: inline-block;
          font-family: system-ui, sans-serif;
        }
        .leiste {
          display: flex;
          gap: 0.25rem;
          padding: 0.25rem;
          border: 1px solid var(--chart-rahmen, #1f1f2b);
          border-radius: 8px;
          background: var(--chart-hintergrund, #000);
        }
        button {
          padding: 0.35rem 0.7rem;
          border: none;
          border-radius: 6px;
          background: none;
          color: var(--chart-beschriftung, #a1a1b5);
          font: inherit;
          font-weight: 600;
          cursor: pointer;
        }
        button:hover {
          color: var(--chart-text, #e5e5ef);
        }
        /* Der aktive Zeitraum wird violett hinterlegt. */
        button[aria-pressed="true"] {
          background: var(--chart-linie, #7c3aed);
          color: #fff;
        }
        button:focus-visible {
          outline: 2px solid var(--chart-text, #e5e5ef);
          outline-offset: 2px;
        }
      </style>
      <div class="leiste" role="group" aria-label="Zeitraum"></div>
    `;

    this.leiste = shadow.querySelector('.leiste');

    // Für jeden Zeitraum einen Button anlegen.
    for (const zeitraum of ZEITRAEUME) {
      const knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.textContent = zeitraum.kuerzel;
      knopf.dataset.kuerzel = zeitraum.kuerzel;
      this.leiste.append(knopf);
    }

    // Ein Klick-Listener für die ganze Leiste statt einem pro Button.
    this.leiste.addEventListener('click', (event) => {
      const knopf = event.target.closest('button');
      if (knopf) {
        this.waehlen(knopf.dataset.kuerzel);
      }
    });
  }

  // Ändert sich "value", wird der passende Button hervorgehoben.
  attributeChangedCallback(name, alterWert, neuerWert) {
    if (name === 'value') {
      // aria-pressed zeigt den aktiven Button auch für Screenreader an.
      for (const knopf of this.leiste.children) {
        knopf.setAttribute('aria-pressed', knopf.dataset.kuerzel === neuerWert);
      }
    }
  }

  // Merkt sich den Zeitraum als Attribut und meldet ihn per Event.
  waehlen(kuerzel) {
    const zeitraum = ZEITRAEUME.find((eintrag) => eintrag.kuerzel === kuerzel);

    // Das Attribut spiegelt den Zustand; das Hervorheben erledigt attributeChangedCallback.
    this.setAttribute('value', kuerzel);

    this.dispatchEvent(new CustomEvent('zeitraum-gewaehlt', {
      detail: { zeitraum: kuerzel, von: startDatum(zeitraum) },
      bubbles: true,
      composed: true,
    }));
  }
}

customElements.define('zeitraum-auswahl', ZeitraumAuswahl);

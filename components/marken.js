// Bekannte Marken und die Aktie der Firma, zu der sie gehören.
//
// Die Suche von Twelve Data findet nur Firmennamen ("Apple" → AAPL).
// Marken heißen oft anders als die Firma an der Börse ("Google" gehört zu
// Alphabet), deshalb gibt es für die bekanntesten diese kleine Tabelle.

export const MARKEN = [
  { marke: 'Google', symbol: 'GOOGL', firma: 'Alphabet' },
  { marke: 'YouTube', symbol: 'GOOGL', firma: 'Alphabet' },
  { marke: 'Facebook', symbol: 'META', firma: 'Meta' },
  { marke: 'Instagram', symbol: 'META', firma: 'Meta' },
  { marke: 'WhatsApp', symbol: 'META', firma: 'Meta' },
  { marke: 'iPhone', symbol: 'AAPL', firma: 'Apple' },
  { marke: 'Windows', symbol: 'MSFT', firma: 'Microsoft' },
  { marke: 'Xbox', symbol: 'MSFT', firma: 'Microsoft' },
  { marke: 'LinkedIn', symbol: 'MSFT', firma: 'Microsoft' },
  { marke: 'Prime Video', symbol: 'AMZN', firma: 'Amazon' },
  { marke: 'AWS', symbol: 'AMZN', firma: 'Amazon' },
  { marke: 'PlayStation', symbol: 'SONY', firma: 'Sony' },
  { marke: 'Disney+', symbol: 'DIS', firma: 'Walt Disney' },
  { marke: 'Marvel', symbol: 'DIS', firma: 'Walt Disney' },
  { marke: 'Coca-Cola', symbol: 'KO', firma: 'The Coca-Cola Company' },
  { marke: 'Pepsi', symbol: 'PEP', firma: 'PepsiCo' },
  { marke: 'Pampers', symbol: 'PG', firma: 'Procter & Gamble' },
  { marke: 'Gillette', symbol: 'PG', firma: 'Procter & Gamble' },
];

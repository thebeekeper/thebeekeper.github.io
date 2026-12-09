// Resistor colour code: value text ("4k7", "4.7k", "220", "1M", "10R") to 4-band colours.
export const COLOURS = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];

export function parseOhms(s: string): number | null {
  const m = s.trim().toLowerCase().replace(/\s|Ω|ohms?/g, '').match(/^(\d*)(?:([.rkm])(\d*))?([rkm])?$/);
  if (!m || (!m[1] && !m[3]) || (m[4] && m[2] && m[2] !== '.')) return null;
  const mult = { r: 1, '.': 1, k: 1e3, m: 1e6 }[m[4] ?? m[2] ?? 'r'] ?? 1;
  const v = parseFloat(`${m[1] || '0'}.${m[3] || '0'}`) * mult;
  return v > 0 && v < 1e11 ? v : null;
}

/** Two significant digits, a multiplier, gold tolerance. Returns null if out of range. */
export function bandsFor(ohms: number): string[] | null {
  let e = Math.floor(Math.log10(ohms)) - 1;
  let sig = Math.round(ohms / 10 ** e);
  if (sig >= 100) { sig = Math.round(sig / 10); e++; }
  if (e < -2 || e > 9) return null;
  const mult = e === -1 ? 'gold' : e === -2 ? 'silver' : COLOURS[e];
  return [COLOURS[Math.floor(sig / 10)], COLOURS[sig % 10], mult, 'gold'];
}

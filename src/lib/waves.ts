// Signal shapes from v0.1: each returns channel values in [-1, 1] for x in [0, 1] at time t (s).
import type { Field } from './site';

const bits = [1,0,1,1,0,1,0,0,0,1,1,0,1,0,1,1,1,0,0,1,0,1,1,0,1,0,0,1,1,1,0,1,0,0,1,0,1,1,0,0];
const bit = (i: number) => bits[((i % 40) + 40) % 40];

export const WAVES: Record<Field, (x: number, t: number) => number[]> = {
  pw: (x, t) => [0, 1, 2].map(k => .75 * Math.sin(2 * Math.PI * (3 * x - t * .6) - k * 2 * Math.PI / 3)),
  em: (x, t) => [bit(Math.floor(x * 40 + t * 5)) ? -.55 : .55],
  dg: (x, t) => [.45 + .3 * Math.sign(Math.sin(2 * Math.PI * (x * 24 - t * 3))), -.45 + .3 * (bit(Math.floor(x * 12 - t * 1.5)) ? 1 : -1)],
  rf: (x, t) => { const p = (x + t * .08) % 1; return [.85 * Math.sin(2 * Math.PI * (3 * p + 14 * p * p)) * (1 - .85 * Math.exp(-((p - .62) ** 2) / .002))]; },
  rb: (x, t) => { const a = x * 7 + t * .7; return [.55 * Math.sin(a) * .6 + .35 * Math.sign(Math.sin(a * 2.3)) * .6 + .12 * Math.sin(a * 19)]; },
  pc: (x, t) => { let y = -.7; for (const [q, v, h] of [[.22, -.45, .25], [.5, -.2, .3], [.74, .1, .15]]) { if (x > q) { const d = x - q; y = v + h * Math.exp(-d * 40) * Math.cos(d * 120 - t * 4); } } return [y]; },
  sw: (x, t) => { const p = (x * 5 - t * .8) % 1; return [((p + 1) % 1) * 1.4 - .7]; },
};

/** Static dot-matrix SVG of a field's signal, rendered at build time (no JS). */
export function dotFig(k: Field, cols = 60, rows = 15): string {
  const w = WAVES[k], c = cols * 4, r = rows * 4;
  let grid = '', lit = '';
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) grid += `M${i * 4 + 2} ${j * 4 + 2}h.01`;
  const seen = new Set<string>();
  const n = w(0, 0).length;
  for (let ch = 0; ch < n; ch++) {
    let prev = -1;
    for (let i = 0; i < cols; i++) {
      const row = Math.round((1 - (w(i / (cols - 1), 0)[ch] + 1) / 2) * (rows - 1));
      const from = prev < 0 ? row : Math.min(prev, row), to = prev < 0 ? row : Math.max(prev, row);
      for (let j = from; j <= to; j++) { const key = `${i},${j},${ch}`; if (!seen.has(key)) { seen.add(key); lit += `M${i * 4 + 2} ${j * 4 + 2}h.01`; } }
      prev = row;
    }
  }
  return `<svg viewBox="0 0 ${c} ${r}" preserveAspectRatio="none" aria-hidden="true" class="dotfig"><path d="${grid}" stroke="var(--dot)" stroke-width="1.3" stroke-linecap="square"/><path d="${lit}" stroke="var(--${k})" stroke-width="2.6" stroke-linecap="square"/></svg>`;
}

// Dot-matrix oscilloscope. Lit dots on a faint grid; morphs between fields.
import { WAVES } from '../lib/waves';
import { FIELDS, FIELD_KEYS, type Field } from '../lib/site';
import { getField } from './field';

let CELL = 8;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

for (const fig of document.querySelectorAll<HTMLElement>('[data-scope]')) {
  const cv = fig.querySelector('canvas')!, cx = cv.getContext('2d')!;
  const label = fig.querySelector('.sig')!, chTag = fig.querySelector('.ch')!, rd = fig.querySelector<HTMLElement>('.rd')!;
  const probe = document.createElement('span'); probe.hidden = true; fig.append(probe);
  const col = (v: string) => { probe.style.color = `var(--${v})`; return getComputedStyle(probe).color; };

  let W = 0, H = 0, colors: Record<string, string> = {}, gridImg: HTMLCanvasElement | null = null;
  let shown: Field = 'pw', from: Field = 'pw', morph0 = -1, cycle = -1, visible = true, raf = 0, cur = -1, lastT = 0;
  const RD = rd.textContent;

  const paintGrid = () => {
    colors = Object.fromEntries([...FIELD_KEYS, 'dot', 'ink', 'red'].map(k => [k, col(k)]));
    const dpr = devicePixelRatio || 1;
    gridImg = document.createElement('canvas'); gridImg.width = cv.width; gridImg.height = cv.height;
    const g = gridImg.getContext('2d')!; g.scale(dpr, dpr); g.fillStyle = colors.dot;
    for (let x = CELL / 2; x < W; x += CELL) for (let y = CELL / 2; y < H; y += CELL) g.fillRect(x - .75, y - .75, 1.5, 1.5);
  };
  const resize = () => {
    const dpr = devicePixelRatio || 1;
    W = cv.clientWidth; H = cv.clientHeight; CELL = W < 600 ? 6 : 8; cv.width = W * dpr; cv.height = H * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); paintGrid(); draw(0);
  };
  const setLabel = (k: Field) => {
    label.textContent = FIELDS[k].sig;
    chTag.textContent = `CH1 · ${FIELDS[k].n}`;
    cv.setAttribute('aria-label', `Dot-matrix trace: ${FIELDS[k].sig}`);
  };
  const show = (k: Field, now: number) => {
    if (k === shown) return;
    from = shown; shown = k; morph0 = reduced ? -1 : now; setLabel(k);
  };

  function draw(t: number) {
    if (!W || !gridImg) return;
    const f = (document.documentElement.dataset.peek as Field | undefined) ?? getField();
    if (f === 'all' && !reduced) { const i = Math.floor(t / 4) % FIELD_KEYS.length; if (i !== cycle) { cycle = i; show(FIELD_KEYS[i], t * 1000); } }
    else if (f !== 'all') show(f, t * 1000);
    cx.clearRect(0, 0, W, H);
    cx.drawImage(gridImg, 0, 0, W, H);
    const cols = Math.floor(W / CELL), rows = Math.floor(H / CELL);
    const m = morph0 < 0 ? 1 : Math.min(1, (t * 1000 - morph0) / 320), e = 1 - (1 - m) ** 3;
    const wa = WAVES[from], wb = WAVES[shown], s = 3;
    const nb = wb(0, t).length;
    for (let ch = 0; ch < nb; ch++) {
      cx.fillStyle = colors[shown]; cx.globalAlpha = ch ? .5 : 1;
      let prev = -1;
      for (let i = 0; i < cols; i++) {
        const x = i / (cols - 1), b = wb(x, t)[ch], a = m < 1 ? (wa(x, t)[ch] ?? wa(x, t)[0]) : b;
        const y = a + (b - a) * e;
        const r = Math.round((1 - (y * .8 + 1) / 2) * (rows - 1));
        const lo = prev < 0 ? r : Math.min(prev, r), hi = prev < 0 ? r : Math.max(prev, r);
        for (let j = lo; j <= hi; j++) cx.fillRect(i * CELL + CELL / 2 - s / 2, j * CELL + CELL / 2 - s / 2, s, s);
        prev = r;
      }
    }
    cx.globalAlpha = 1;
    // Cursor: a dotted crosshair on the trace under the pointer, with a readout in divisions.
    if (cur >= 0) {
      const i = Math.round(cur * (cols - 1)), v = wb(i / (cols - 1), t)[0];
      const r = Math.round((1 - (v * .8 + 1) / 2) * (rows - 1));
      const X = i * CELL + CELL / 2, Y = r * CELL + CELL / 2;
      cx.fillStyle = colors.ink; cx.globalAlpha = .45;
      for (let j = 0; j < rows; j += 2) cx.fillRect(X - 1, j * CELL + CELL / 2 - 1, 2, 2);
      for (let k = 0; k < cols; k += 2) cx.fillRect(k * CELL + CELL / 2 - 1, Y - 1, 2, 2);
      cx.globalAlpha = 1; cx.strokeStyle = colors.red; cx.lineWidth = 1.5;
      cx.strokeRect(X - 5.5, Y - 5.5, 11, 11);
      rd.textContent = `X ${(cur * 10).toFixed(1)} div  Y ${(v * 3.2 >= 0 ? '+' : '') + (v * 3.2).toFixed(1)} div`;
    }
  }
  const loop = (now: number) => { lastT = now / 1000; draw(lastT); raf = visible ? requestAnimationFrame(loop) : 0; };

  new ResizeObserver(resize).observe(cv);
  document.addEventListener('themechange', () => requestAnimationFrame(resize));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(resize));
  document.addEventListener('fieldchange', () => { cycle = -1; if (reduced) draw(0); });
  document.addEventListener('peek', () => { cycle = -1; if (reduced) draw(0); });
  setLabel(shown);
  cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); cur = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)); if (reduced) draw(lastT); });
  cv.addEventListener('pointerleave', () => { cur = -1; rd.textContent = RD; if (reduced) draw(lastT); });
  if (!reduced) new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(cv);
}

// Small site-wide details: theme toggle, KL clock, click-to-copy, magnetic buttons, terminal hotkeys.
import { setTheme } from './theme';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelector('.theme-toggle')?.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
});

// Rulers: a red tick on the left and top edges tracks the pointer, with its position in px.
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const ruler = document.querySelector<HTMLElement>('.ruler'), rx = document.querySelector<HTMLElement>('.rx');
  if (ruler && rx) {
    const ry = ruler.querySelector<HTMLElement>('.ry')!, ryn = ruler.querySelector<HTMLElement>('.ry-n')!;
    const [rxi, rxn] = [rx.querySelector<HTMLElement>('i')!, rx.querySelector<HTMLElement>('span')!];
    let px = 0, py = 0, raf = 0;
    const paint = () => {
      raf = 0;
      const x = px - rx.getBoundingClientRect().left, y = py + scrollY;
      rxi.style.visibility = rxn.style.visibility = x < 0 || x > rx.clientWidth ? 'hidden' : ''; // pointer is off the sheet
      rxi.style.translate = rxn.style.translate = `${x}px 0`;
      ry.style.translate = ryn.style.translate = `0 ${py}px`;
      rxn.textContent = `x ${Math.round(x)}`; ryn.textContent = `y ${Math.round(y)}`;
    };
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; ruler.classList.add('on'); raf ||= requestAnimationFrame(paint); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => ruler.classList.remove('on'));
  }
}

// Menu: underline the section you are looking at.
const spied = [...document.querySelectorAll<HTMLAnchorElement>('.nav nav a[href*="#"]')]
  .map(a => ({ a, el: document.getElementById(a.hash.slice(1)) })).filter(s => s.el);
if (spied.length) {
  const spy = () => {
    const end = innerHeight + scrollY >= root.scrollHeight - 4;
    const now = end ? spied.at(-1) : spied.findLast(s => s.el!.getBoundingClientRect().top < innerHeight * .45);
    for (const s of spied) s === now ? s.a.setAttribute('aria-current', 'true') : s.a.removeAttribute('aria-current');
  };
  addEventListener('scroll', spy, { passive: true }); addEventListener('resize', spy); spy();
}

const clock = document.querySelector<HTMLTimeElement>('.clock');
if (clock) {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 1000);
}

document.addEventListener('click', async e => {
  const b = (e.target as Element).closest<HTMLElement>('[data-copy]');
  if (!b) return;
  const state = b.querySelector('.state');
  const text = b.dataset.copy === 'location' ? location.href : b.dataset.copy!;
  try { await navigator.clipboard.writeText(text); if (state) state.textContent = 'Copied ✓'; b.classList.add('done'); }
  catch { if (state) state.textContent = 'Copy failed'; }
  setTimeout(() => { if (state) state.textContent = b.dataset.label ?? 'Copy'; b.classList.remove('done'); }, 1600);
});

if (!reduced && matchMedia('(pointer: fine)').matches) {
  for (const el of document.querySelectorAll<HTMLElement>('[data-magnetic]')) {
    el.style.transition = 'transform .25s var(--ease)';
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width / 2) / r.width, dy = (e.clientY - r.top - r.height / 2) / r.height;
      el.style.transform = `translate(${dx * 10}px, ${dy * 8}px)`; // at most ~5px / 4px of pull
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  }
}

// Terminal: loaded on first use.
// Open synchronously so early keystrokes land in the input; the command logic loads behind it.
const openTerm = () => {
  const d = document.querySelector<HTMLDialogElement>('dialog.term')!;
  if (!d.open) d.showModal();
  d.querySelector('input')!.focus();
  import('./terminal').then(m => m.openTerminal());
};
// Warm the module when the browser is idle.
('requestIdleCallback' in window ? requestIdleCallback : setTimeout)(() => import('./terminal'));
document.querySelectorAll('.term-open').forEach(b => b.addEventListener('click', openTerm));
document.addEventListener('keydown', e => {
  const t = e.target as HTMLElement;
  const typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
  if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); openTerm(); }
  else if (e.key === '`' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openTerm(); }
});

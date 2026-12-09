// Small site-wide details: theme toggle, KL clock, click-to-copy, magnetic buttons, terminal hotkeys.
import { setTheme } from './theme';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelector('.theme-toggle')?.addEventListener('click', () => {
  const dark = (root.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  setTheme(dark ? 'light' : 'dark');
});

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

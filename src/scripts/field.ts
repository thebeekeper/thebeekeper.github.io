// One shared "field" state per page: drives the scope, the work filter, the terminal and the accent colour.
export type FieldKey = 'all' | 'pc' | 'pw' | 'em' | 'dg' | 'rf' | 'rb' | 'sw';
const root = document.documentElement;

export const getField = () => (root.dataset.field || 'all') as FieldKey;

export function setField(k: FieldKey) {
  root.dataset.field = k;
  root.style.setProperty('--accent', k === 'all' ? 'var(--ink)' : `var(--${k})`);
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-chip]')) b.setAttribute('aria-pressed', String(b.dataset.chip === k));
  document.dispatchEvent(new CustomEvent('fieldchange', { detail: k }));
}

// Chip groups anywhere on the page.
document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-chip]');
  // Clicking the selected field again clears it.
  if (b) setField(b.getAttribute('aria-pressed') === 'true' ? 'all' : b.dataset.chip as FieldKey);
});

const q = new URLSearchParams(location.search).get('field');
// After every module has registered its listeners.
if (q && /^(all|pc|pw|em|dg|rf|rb|sw)$/.test(q)) addEventListener('DOMContentLoaded', () => setField(q as FieldKey));

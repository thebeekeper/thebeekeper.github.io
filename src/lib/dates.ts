const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export type When = { year: number; label: string; key: number }; // label has no year; key sorts by date

// Reads "24 Nov 2026", "November 2026" or "2026", and unquoted YAML dates such as 2026-11-24.
export function parseWhen(v: unknown): When | null {
  const s = v instanceof Date ? `${v.getUTCDate()} ${MONTHS[v.getUTCMonth()]} ${v.getUTCFullYear()}` : String(v ?? '').trim();
  const [, d, name, y] = /^(?:(?:(\d{1,2}) +)?([a-z]{3,9}) +)?(\d{4})$/i.exec(s) ?? [];
  const year = +y, day = +(d ?? 0), month = name ? MONTHS.findIndex(m => m.toLowerCase() === name.slice(0, 3).toLowerCase()) + 1 : 0;
  if (!y || (name && !month) || (d && new Date(Date.UTC(year, month - 1, day)).getUTCDate() !== day)) return null;
  return { year, key: year * 10000 + month * 100 + day, label: [d && day, month && MONTHS[month - 1]].filter(Boolean).join(' ') };
}

// "Jan 2026 – now", "Nov 2026", "Mar – Jun 2026"
export function period(from: When, to?: When | 'now') {
  const full = (w: When) => `${w.label} ${w.year}`.trim();
  if (!to || (to !== 'now' && to.key === from.key)) return full(from);
  return `${to !== 'now' && to.year === from.year && from.label ? from.label : full(from)} – ${to === 'now' ? 'now' : full(to)}`;
}

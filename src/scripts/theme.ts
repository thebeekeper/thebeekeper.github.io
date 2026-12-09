const root = document.documentElement;
export function setTheme(t: 'light' | 'dark' | 'system') {
  if (t === 'system') { delete root.dataset.theme; localStorage.removeItem('theme'); }
  else { root.dataset.theme = t; localStorage.setItem('theme', t); }
  document.dispatchEvent(new CustomEvent('themechange'));
}

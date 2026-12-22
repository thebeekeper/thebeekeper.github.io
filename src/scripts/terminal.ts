// Drop-down terminal layer. Loaded on first open.
import { setField, type FieldKey } from './field';
import { setTheme } from './theme';

type Data = { base: string; links: Record<string, string>; fields: Record<string, string>; projects: { id: string; t: string; f: string[]; s: string }[] };
const data: Data = JSON.parse(document.getElementById('term-data')!.textContent!);
const dlg = document.querySelector<HTMLDialogElement>('dialog.term')!;
const out = dlg.querySelector<HTMLElement>('.out')!;
const input = dlg.querySelector<HTMLInputElement>('input')!;
const form = dlg.querySelector('form')!;

const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const print = (html: string) => { out.insertAdjacentHTML('beforeend', `<div>${html}</div>`); out.scrollTop = out.scrollHeight; };
const go = (path: string) => { location.href = data.base + path; };
const onHome = () => /^\/(index\.html)?$/.test(location.pathname.slice(data.base.length) || '/');

const HKEY = 'term-history';
let hist: string[] = JSON.parse(localStorage.getItem('term-history') ?? '[]');
let hi = hist.length;

const pages = ['home', 'projects', 'timeline', 'demos', 'contact'];
const themes = ['light', 'dark', 'system', 'phosphor'];
const fieldKeys = ['all', ...Object.keys(data.fields)];
const fieldArg = (a = '') => {
  const k = a.toLowerCase();
  return fieldKeys.find(f => f === k) ?? Object.keys(data.fields).find(f => data.fields[f].toLowerCase() === k);
};
const fieldList = () => fieldKeys.map(k => k === 'all' ? 'all' : `${k} (${data.fields[k]})`).join(', ');

const HELP: [string, string][] = [
  ['help', 'this list'],
  ['whoami', 'who I am, in one paragraph'],
  ['ls projects [field]', 'list projects, optionally by field'],
  ['open <project|page>', `go to a project or page (${pages.join(', ')})`],
  ['filter <field>', 'filter the work list and change the scope'],
  ['theme <name>', themes.join(' | ')],
  ['contact', 'how to reach me'],
  ['cv', 'download my CV'],
  ['history', 'commands you have typed'],
  ['clear', 'clear the screen'],
  ['exit', 'close the terminal (or press Esc)'],
];

const CMDS: Record<string, (args: string[]) => void> = {
  help: () => print(`<span class="help">${HELP.map(([c, d]) => `<span class="acc">${esc(c)}</span><span class="dim">${esc(d)}</span>`).join('')}</span><span class="dim">Tab completes. Up and down walk history.</span>`),
  whoami: () => print('Anas Tamer. Second-year electrical engineering student at Monash University Malaysia. Generalist: power electronics and motor control, embedded/CAN, digital design (FPGA), RF, robotics and sensing, PCB design, plus software tools.'),
  ls: ([what, f]) => {
    if (!what) return print('projects/  timeline  demos/  contact  cv.pdf <span class="dim">(not added yet)</span>');
    if (what !== 'projects') return print(`ls: ${esc(what)}: no such directory. Try <span class="acc">ls projects</span>`);
    const k = f && fieldArg(f);
    if (f && !k) return print(`ls: unknown field '${esc(f)}'. Fields: ${fieldList()}`);
    const list = data.projects.filter(p => !k || k === 'all' || p.f.includes(k));
    print(list.map(p => `  <a href="${data.base}/work/${p.id}/">${esc(p.id)}</a>${' '.repeat(Math.max(1, 24 - p.id.length))}<span class="dim">${esc(p.f.join(',').padEnd(7))} ${esc(p.s)}</span>`).join('\n'));
  },
  open: ([a]) => {
    if (!a) return print('usage: open &lt;project|page&gt;. Try <span class="acc">ls projects</span>');
    const p = data.projects.find(p => p.id === a) ?? data.projects.find(p => p.id.startsWith(a));
    if (p) { print(`opening ${esc(p.t)}…`); return go(`/work/${p.id}/`); }
    const routes: Record<string, string> = { home: '/', projects: '/#projects', timeline: '/#timeline', demos: '/craft/', contact: '#contact' };
    if (a in routes) { dlg.close(); return a === 'contact' ? document.getElementById('contact')?.scrollIntoView() : go(routes[a]); }
    print(`open: '${esc(a)}' not found. Try <span class="acc">ls projects</span>`);
  },
  filter: ([a]) => {
    const k = fieldArg(a);
    if (!k) return print(`usage: filter &lt;field&gt;. Fields: ${fieldList()}`);
    if (!onHome()) return go(`/?field=${k}#projects`);
    setField(k as FieldKey);
    print(`filter set to <span class="acc">${k === 'all' ? 'all fields' : esc(data.fields[k])}</span>. The scope and the work list follow it.`);
  },
  theme: ([a]) => {
    if (!a || !themes.includes(a)) return print(`usage: theme &lt;${themes.join('|')}&gt;`);
    const ph = a === 'phosphor';
    dlg.classList.toggle('phosphor', ph); localStorage.setItem('term-phosphor', ph ? '1' : '');
    if (!ph) setTheme(a as 'light' | 'dark' | 'system');
    print(ph ? 'phosphor on. <span class="dim">(terminal only; theme dark|light|system to leave)</span>' : `theme set to ${a}`);
  },
  contact: () => print(`LinkedIn  <a href="${esc(data.links.linkedin)}">${esc(data.links.linkedin)}</a>  <span class="dim">(fastest)</span>\nGitHub    <a href="${esc(data.links.github)}">${esc(data.links.github)}</a>` + (data.links.email ? `\nEmail     ${esc(data.links.email)}` : '')),
  cv: () => data.links.cv ? (print('downloading CV…'), go(data.links.cv)) : print('cv: the PDF is not up yet. <span class="dim">(placeholder)</span> Use <span class="acc">contact</span> for now.'),
  history: () => print(hist.map((h, i) => `  ${String(i + 1).padStart(3)}  ${esc(h)}`).join('\n') || '(empty)'),
  clear: () => { out.innerHTML = ''; },
  exit: () => dlg.close(),
  sudo: () => print('anas is not in the sudoers file. This incident will be reported to the lab technician, who will ask you to wear safety glasses.'),
};
const ALIASES: Record<string, string> = { cd: 'open', '?': 'help', cls: 'clear', man: 'help', scope: 'filter' };

function run(line: string) {
  print(`<span class="cmd">anas@kl:~$ <b>${esc(line)}</b></span>`);
  if (!line.trim()) return;
  hist = [...hist.filter(h => h !== line), line].slice(-50); hi = hist.length;
  localStorage.setItem(HKEY, JSON.stringify(hist));
  const [c, ...args] = line.trim().split(/\s+/);
  const fn = CMDS[ALIASES[c.toLowerCase()] ?? c.toLowerCase()];
  fn ? fn(args) : print(`command not found: ${esc(c)}. Type <span class="acc">help</span>.`);
}

function candidates(words: string[]): string[] {
  if (words.length <= 1) return [...Object.keys(CMDS), ...Object.keys(ALIASES)];
  const c = ALIASES[words[0]] ?? words[0];
  if (c === 'open') return [...data.projects.map(p => p.id), ...pages];
  if (c === 'filter') return fieldKeys;
  if (c === 'theme') return themes;
  if (c === 'ls') return words.length === 2 ? ['projects'] : fieldKeys;
  return [];
}
function complete() {
  const words = input.value.split(/\s+/);
  const last = words[words.length - 1].toLowerCase();
  const hits = candidates(words).filter(c => c.startsWith(last)).sort();
  if (!hits.length) return;
  let pre = hits[0];
  for (const h of hits) while (!h.startsWith(pre)) pre = pre.slice(0, -1);
  words[words.length - 1] = hits.length === 1 ? hits[0] + ' ' : pre;
  input.value = words.join(' ');
  if (hits.length > 1) print(`<span class="dim">${hits.map(esc).join('  ')}</span>`);
}

form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
input.addEventListener('keydown', e => {
  if (e.key === 'Tab') { e.preventDefault(); complete(); }
  else if (e.key === 'ArrowUp' && hi > 0) { e.preventDefault(); input.value = hist[--hi]; }
  else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] ?? ''; }
  else if (e.key === '`' && !input.value) { e.preventDefault(); dlg.close(); }
  else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
});
dlg.querySelector('.x')!.addEventListener('click', () => dlg.close());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

let greeted = false;
export function openTerminal() {
  dlg.classList.toggle('phosphor', !!localStorage.getItem('term-phosphor'));
  if (!greeted) { greeted = true; print('anas.portfolio v1 · type <span class="acc">help</span> to begin, <span class="acc">ls projects</span> to look around.'); }
  if (!dlg.open) dlg.showModal();
  input.focus();
}

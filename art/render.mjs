// node render.mjs <scene> [--draft]   ->  out/<scene>.png (transparent) and out/<scene>-check.png (on the site's tiles)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
const dir = import.meta.dirname, [id, flag] = process.argv.slice(2), draft = flag === '--draft', sleep = ms => new Promise(r => setTimeout(r, ms));
if (!/^[\w-]+$/.test(id ?? '') || !existsSync(join(dir, 'scenes', id + '.js'))) { console.error('No scene called', id); process.exit(1); }
const srv = createServer((q, s) => { const f = join(dir, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!f.startsWith(dir) || !existsSync(f)) return s.writeHead(404).end(); s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const prof = mkdtempSync(join(tmpdir(), 'art-')), chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ch = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--force_high_performance_gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
let code = 1;
try {
  const pf = join(prof, 'DevToolsActivePort'); for (let i = 0; i < 60 && !existsSync(pf); i++) await sleep(150); await sleep(150);
  const port = readFileSync(pf, 'utf8').split('\n')[0], t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) wait.get(d.id)?.(d.result); else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled') console.log('page:', d.params.args.map(a => a.value ?? a.description).join(' ')); else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !d.params.entry.url?.endsWith('favicon.ico')) errs.push(d.params.entry.text + ' ' + (d.params.entry.url ?? '')); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); const t0 = Date.now();
  await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/studio.html?scene=${id}${draft ? '&w=960&n=64' : ''}` });
  let ok; while (!(ok = (await send('Runtime.evaluate', { expression: '!!window.result', returnByValue: true })).result.value) && !errs.length && Date.now() - t0 < 50000) await sleep(200);
  if (!ok) console.error(errs.join('\n') || 'No picture after 50 s'); else {
    const get = async k => (await send('Runtime.evaluate', { expression: `window.result.${k}`, returnByValue: true })).result.value, save = async (k, f) => writeFileSync(join(dir, 'out', f), Buffer.from((await get(k)).split(',')[1], 'base64'));
    mkdirSync(join(dir, 'out'), { recursive: true }); await save('png', id + '.png'); await save('sheet', id + '-check.png');
    console.log(`${id}: ${((Date.now() - t0) / 1000).toFixed(1)} s, ${await get('triangles')} triangles, ${await get('gpu')}`); code = 0;
  }
} finally { ch.kill(); srv.close(); await sleep(400); try { rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} process.exit(code); }

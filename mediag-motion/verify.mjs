// Verificación en tiempo real con Edge (CDP). Uso: node verify.mjs [carpeta-de-salida]
// Recorre las 35 láminas con movimiento, captura a mitad de la entrada y al final, y reporta errores de consola.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const out = resolve(process.argv[2] || '.qa');
mkdirSync(out, { recursive: true });
const profile = join(tmpdir(), 'mediag-motion-verify');
const port = 9333;
const url = pathToFileURL(resolve('index.html')).href;
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1456,819', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); const errors = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value).join(' '));
};
const cmd = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const shot = async name => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, name), Buffer.from(r.result.data, 'base64')); };
const evalJs = async expr => (await cmd('Runtime.evaluate', { expression: expr, returnByValue: true })).result.result.value;

await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1456, height: 819, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: url + '#1' });
await sleep(2500);
const total = await evalJs('window.MEDIAG.length');
const report = [];
for (let n = 1; n <= total; n++) {
  if (n > 1) await evalJs("dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))");
  await sleep(750); await shot(`${String(n).padStart(2, '0')}-mid.png`);
  await sleep(2600); await shot(`${String(n).padStart(2, '0')}-end.png`);
  const st = await evalJs(`(()=>{const s=document.querySelectorAll('#slides .slide');const el=s[s.length-1];const inv=[...el.querySelectorAll('.abs,.title')].filter(e=>getComputedStyle(e).opacity<.5).length;return {id:el.dataset.id,slides:s.length,hidden:inv,counter:document.querySelector('#counter').textContent}})()`);
  report.push({ n, ...st });
}
writeFileSync(join(out, 'results.json'), JSON.stringify({ total, errors, report }, null, 2));
console.log(JSON.stringify({ total, errors, problems: report.filter(r => r.hidden || r.slides !== 1) }, null, 1));
ws.close(); edge.kill(); try { rmSync(profile, { recursive: true, force: true }); } catch {}

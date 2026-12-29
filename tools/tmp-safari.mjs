import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { servePage } from './browser.mjs';
function probe() {
  const t = () => Math.round(performance.now());
  const d = (window.d = { asked: 0, loaded: 0, failed: 0, frames: 0, long: 0, faults: [] });
  window.addEventListener('error', (e) => d.faults.push(`${t()} E ${e.message} ${String(e.error && e.error.stack).slice(0, 500)}`), true);
  window.addEventListener('unhandledrejection', (e) => d.faults.push(`${t()} R ${e.reason} ${String(e.reason && e.reason.stack).slice(0, 500)}`));
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(v) {
    if (String(v).startsWith('blob:')) { d.asked++; this.addEventListener('load', () => d.loaded++); this.addEventListener('error', () => d.failed++); }
    src.set.call(this, v);
  } });
  d.calls = []; d.origin = Math.round(performance.timeOrigin) % 1e6; d.log = [];
  for (const k of ['error', 'warn']) { const f = console[k]; console[k] = (...a) => { d.log.push(`${t()} ${a.map((x) => String((x && x.stack) || x)).join(' ').slice(0, 300)}`); f.apply(console, a); }; }
  try { d.before = sessionStorage.before; } catch {}
  addEventListener('pagehide', () => { try { sessionStorage.before = JSON.stringify({ t: t(), problem: (document.getElementById('problem') || {}).textContent, log: d.log, faults: d.faults, calls: d.calls, asked: d.asked, loaded: d.loaded, failed: d.failed, frames: d.frames, long: d.long }).slice(0, 4000); } catch {} });
  const wrap = (o, k, n) => { const f = o && o[k]; if (!f) return; o[k] = function (...a) { const b = performance.now(); let bad = ''; try { return f.apply(this, a); } catch (e) { bad = String(e); throw e; } finally { const c = performance.now() - b; if ((c > 300 || bad) && d.calls.length < 40) d.calls.push(`${Math.round(b)} ${n} ${a[0]} took ${Math.round(c)} ${bad} ${bad || c > 5000 ? String(new Error().stack).slice(0, 400) : ''}`); } }; };
  for (const k of ['getImageData', 'putImageData', 'createImageData', 'fillRect', 'drawImage']) wrap(CanvasRenderingContext2D.prototype, k, k);
  wrap(HTMLCanvasElement.prototype, 'getContext', 'getContext'); wrap(HTMLCanvasElement.prototype, 'toDataURL', 'toDataURL'); wrap(HTMLMediaElement.prototype, 'canPlayType', 'canPlayType');
  for (const k of ['getParameter', 'getExtension', 'getShaderPrecisionFormat', 'linkProgram', 'getProgramParameter']) wrap(WebGLRenderingContext.prototype, k, k);
  let last = t();
  (function f() { d.frames++; d.long = Math.max(d.long, t() - last); last = t(); requestAnimationFrame(f); })();
  Object.defineProperty(Object.prototype, 'isBooted', { configurable: true, set(v) { delete Object.prototype.isBooted; this.isBooted = v; window.checked = this; } });
}
const server = await servePage(`<script>(${probe})()</script>`);
const begin = Date.now();
for (let n = 0; n < 1 && Date.now() - begin < 420_000; n++) {
  const port = 5000 + n;
  const program = spawn('safaridriver', ['--port', String(port)], { stdio: 'inherit' });
  await wait(1500);
  const ask = async (path, body, method = 'POST') => (await (await fetch(`http://127.0.0.1:${port}/session${path}`, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(60_000) })).json()).value;
  try {
    let s; for (let i = 0; i < 8 && !s?.sessionId; i++) { s = await ask('', { capabilities: { alwaysMatch: { browserName: 'safari' } } }); if (!s?.sessionId) await wait(1500); }
    const at = `/${s.sessionId}`, t0 = Date.now(), lines = [];
    await ask(`${at}/url`, { url: server.address });
    lines.push(`url ${Date.now() - t0}`);
    let fine = false;
    for (let k = 0; k < 12 && !fine; k++) {
      const v = await ask(`${at}/execute/sync`, { script: `const c=window.checked,l=c&&c.scene.getScene('landing');return {t:Math.round(performance.now()),d:window.d,pc:(document.getElementById('loading')||{getAttribute(){}}).getAttribute('aria-valuenow'),tex:c&&c.textures&&Object.keys(c.textures.list).length,loop:c&&c.loop&&c.loop.frame,state:l&&l.state,warm:l&&l.warm,drawn:l&&l.warmUp&&l.warmUp.drawn,parts:l&&l.warmUp&&l.warmUp.parts.length,ready:!!(l&&l.ready),problem:(document.getElementById('problem')||{}).textContent,hid:document.hidden,foc:document.hasFocus(),gl:!!(c&&c.renderer&&c.renderer.gl)}`, args: [] });
      lines.push(JSON.stringify(v)); fine = v?.ready; if (!fine) await wait(2500);
    }
    console.log(`START ${n} ${fine ? 'READY' : 'STUCK'} ${Date.now() - t0} ms`); for (const l of lines) console.log('   ', l);
    await ask(at, undefined, 'DELETE');
  } catch (e) { console.log(`START ${n} ERROR ${e.message}`); }
  program.kill(); await wait(800);
}
server.close(); process.exit(0);

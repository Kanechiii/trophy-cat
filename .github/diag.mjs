import { spawn, execSync } from 'node:child_process';
import { writeFileSync, readFileSync } from 'node:fs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
spawn('node', ['booth/start.ts'], { stdio: 'inherit' });
execSync('sudo safaridriver --enable');
spawn('safaridriver', ['-p', '5555'], { stdio: 'inherit' });
await wait(3000);
const call = async (method, path, body) => { const r = await fetch('http://127.0.0.1:5555' + path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return (await r.json()).value; };
const s = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } });
console.log(JSON.stringify(s));
const id = '/session/' + s.sessionId;
const js = (script) => call('POST', id + '/execute/sync', { script, args: [] });
await call('POST', id + '/url', { url: 'http://localhost:4180/' });
const t0 = Date.now();
for (const at of [2, 5, 10, 20, 40, 60, 90]) {
  await wait(Math.max(0, at * 1000 - (Date.now() - t0)));
  const q = Date.now();
  console.log(at, JSON.stringify(await js(`const g=window.trophyCat;const c=document.querySelector('canvas');let gl=null;try{const x=document.createElement('canvas').getContext('webgl');const e=x.getExtension('WEBGL_debug_renderer_info');gl=x.getParameter(e?e.UNMASKED_RENDERER_WEBGL:x.RENDERER)}catch(e){gl=String(e)};return {data:{...document.documentElement.dataset},text:document.body.innerText.slice(0,200),vis:document.visibilityState,canvas:c&&[c.width,c.height,c.style.cssText,c.getBoundingClientRect().width],gl,trophy:!!g,scenes:g&&g.scene.getScenes(true).map(s=>s.sys.settings.key),frame:g&&g.loop.frame,fps:g&&g.loop.actualFps,type:g&&g.renderer.type,now:performance.now(),res:performance.getEntriesByType('resource').length,ua:navigator.userAgent}`)), 'took', Date.now() - q);
  if ([10, 60].includes(at)) { execSync('screencapture -x /tmp/a.png; sips -Z 900 -s format jpeg -s formatOptions 45 /tmp/a.png --out /tmp/a.jpg'); console.log('PIC-t' + at); console.log(readFileSync('/tmp/a.jpg').toString('base64').replace(/.{1,4000}/g, 'PIC:$&\n') + 'PICEND'); }
}
process.exit(0);

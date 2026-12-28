import { spawn, execSync } from 'node:child_process';
import { writeFileSync, readFileSync } from 'node:fs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hook = `<script>
window.LOG=[];const say=(...a)=>LOG.length<60&&LOG.push(a.map(String).join(' ').slice(0,700));
addEventListener('error',e=>say('error',e.message,e.filename,e.lineno));addEventListener('unhandledrejection',e=>say('reject',e.reason&&e.reason.stack||e.reason));
for(const k of ['error','warn'])console[k]=(...a)=>say(k,...a);
const H=new URLSearchParams(location.hash.slice(1));const P=WebGLRenderingContext.prototype;
const gp=P.getParameter;P.getParameter=function(p){const v=gp.call(this,p);return H.has('tex')&&p===0x8872?+H.get('tex'):v};
const lp=P.linkProgram;let n=0;P.linkProgram=function(p){lp.call(this,p);n++;window.LINKS=n;if(!gl_ok(this,p))say('LINK',this.getProgramInfoLog(p),this.getAttachedShaders(p).map(s=>this.getShaderInfoLog(s)).join('|'))};
const gl_ok=(g,p)=>g.getProgramParameter(p,0x8B82);
window.DRAWS=0;const seen={};for(const f of ['drawElements','drawArrays']){const o=P[f];P[f]=function(...a){DRAWS++;o.apply(this,a);if(H.has('err')){const e=this.getError();if(e&&!seen[e+f]){seen[e+f]=1;say('GLERR',f,e,a,'prog',!!this.getParameter(0x8B8D),'valid',(()=>{const p=this.getParameter(0x8B8D);this.validateProgram(p);return this.getProgramInfoLog(p)})())}}}}
</script>`;
const page = readFileSync('index.html', 'utf8');
writeFileSync('index.html', page.replace('<script>', () => hook + '<script>'));
spawn('npx', ['vite', '--port', '5190', '--strictPort'], { stdio: 'inherit' });
execSync('sudo safaridriver --enable');
spawn('safaridriver', ['-p', '5555'], { stdio: 'inherit' });
await wait(4000);
const call = async (method, path, body) => { const r = await fetch('http://127.0.0.1:5555' + path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return (await r.json()).value; };
const s = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } });
const id = '/session/' + s.sessionId;
const js = (script) => call('POST', id + '/execute/sync', { script, args: [] });
// Does a canvas of WebGL appear at all here, without any of our code?
await call('POST', id + '/url', { url: 'data:text/html,' + encodeURIComponent('<body style="background:gray">2d<canvas id=a width=200 height=200></canvas>webgl<canvas id=b width=200 height=200></canvas>webgl2<canvas id=c width=200 height=200></canvas>pixelated<canvas id=d width=200 height=200 style="image-rendering:pixelated"></canvas><script>a.getContext("2d").fillStyle="red";a.getContext("2d").fillRect(0,0,200,200);[[b,"webgl"],[c,"webgl2"],[d,"webgl"]].forEach(([k,t])=>{const g=k.getContext(t);const f=()=>{g.clearColor(0,1,0,1);g.clear(16384);requestAnimationFrame(f)};f()})</script>') });
await wait(3000);
execSync('screencapture -x /tmp/a.png; sips -Z 700 -s format jpeg -s formatOptions 40 /tmp/a.png --out /tmp/a.jpg');
console.log('PIC-mini'); console.log(readFileSync('/tmp/a.jpg').toString('base64').replace(/.{1,4000}/g, 'PIC:$&\n') + 'PICEND');
for (const v of ['err=1', '', 'tex=8', 'tex=4', 'tex=1']) {
  await call('POST', id + '/url', { url: 'about:blank' });
  await call('POST', id + '/url', { url: 'http://localhost:5190/#' + v });
  for (const at of [9]) {
    await wait(at * 1000);
    console.log(`V ${v || 'plain'}`, JSON.stringify(await js(`const g=window.trophyCat;if(!g)return {LOG,none:1};const r=g.renderer,gl=r.gl;let px=[],big=0;try{g.loop.step(performance.now());const b=new Uint8Array(4*9);for(let i=0;i<9;i++){const q=new Uint8Array(4);gl.readPixels(gl.drawingBufferWidth*(i+.5)/9|0,gl.drawingBufferHeight/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,q);px.push([...q].join())}}catch(e){big=String(e.stack)};return {scenes:g.scene.getScenes(true).map(s=>s.sys.settings.key),frame:g.loop.frame,running:g.loop.running,fps:g.loop.actualFps,type:r.type,lost:r.contextLost,tex:r.renderNodes&&r.renderNodes.maxParallelTextureUnits,max:r.maxTextures,err:gl.getError(),links:window.LINKS,draws:DRAWS,px,big,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],LOG}`)));
  }
  execSync('screencapture -x /tmp/a.png; sips -Z 700 -s format jpeg -s formatOptions 40 /tmp/a.png --out /tmp/a.jpg');
  console.log('PIC-' + (v || 'plain')); console.log(readFileSync('/tmp/a.jpg').toString('base64').replace(/.{1,4000}/g, 'PIC:$&\n') + 'PICEND');
}
process.exit(0);

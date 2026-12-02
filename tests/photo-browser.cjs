// Run from the project root: node tests/photo-browser.cjs (Node 22+, local Chrome).
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');
const ts = require('typescript');

async function cases(compress) {
  const results = [];
  const check = (ok, message) => { if (!ok) throw Error(message); };
  for (const [type, w, h, ow, oh] of [
    ['image/jpeg', 1600, 800, 1000, 500], ['image/png', 600, 1200, 500, 1000], ['image/webp', 32, 16, 32, 16],
  ]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); ctx.fillStyle = 'red'; ctx.fillRect(0, 0, w, h);
    const blob = await new Promise(resolve => c.toBlob(resolve, type));
    const output = await compress(new File([blob], 'item.photo', {type}));
    const image = await createImageBitmap(output);
    check(output instanceof File && output.name === 'item.webp' && output.type === 'image/webp', 'wrong file');
    const header = await output.slice(0, 12).text();
    check(header.startsWith('RIFF') && header.endsWith('WEBP'), 'not WebP bytes');
    check(output.size > 0 && output.size <= 153600 && image.width === ow && image.height === oh, 'wrong bounds');
    results.push(`${type}: ${w}x${h} -> ${image.width}x${image.height}, ${output.size} bytes`);
    image.close();
  }
  for (const [label, data, type] of [
    ['empty', '', 'image/png'], ['spoofed', 'GIF89a', 'image/png'], ['unsupported', 'GIF89a', 'image/gif'],
    ['corrupt', Uint8Array.of(255,216,255,0), 'image/jpeg'], ['oversize', new Uint8Array(10*1024*1024+1), 'image/png'],
  ]) {
    try { await compress(new File([data], 'input', {type})); } catch { results.push(`${label}: rejected`); continue; }
    throw Error(`${label}: unexpectedly accepted`);
  }
  // Random alpha is lossless in WebP, so reducing RGB quality alone cannot fit this fixture.
  const noise = document.createElement('canvas'); noise.width = noise.height = 1000;
  const ctx = noise.getContext('2d'); const pixels = ctx.createImageData(1000, 1000);
  let seed = 1;
  for (let i = 3; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels.data[i] = seed >>> 24;
  }
  ctx.putImageData(pixels, 0, 0);
  const png = await new Promise(resolve => noise.toBlob(resolve, 'image/png'));
  try { await compress(new File([png], 'noise.png', {type:'image/png'})); }
  catch (e) { check(e.message.includes('150 KiB'), 'wrong limit error'); results.push('incompressible alpha: rejected at output cap'); return results; }
  throw Error('Expected output limit rejection');
}

async function main() {
  const source = fs.readFileSync(path.join(__dirname, '../src/lib/images/compressProductPhoto.ts'), 'utf8');
  const code = ts.transpileModule(source, {compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS}}).outputText;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'photo-chrome-'));
  const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless', '--disable-background-networking', '--disable-extensions', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'], {stdio:'ignore'});
  const closed = once(chrome, 'exit');
  let ws;
  try {
    const portFile = path.join(dir,'DevToolsActivePort');
    for (let i=0; !fs.existsSync(portFile) && i<150; i++) await delay(100);
    const port = fs.readFileSync(portFile,'utf8').split('\n')[0].trim();
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    ws = new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
    await once(ws,'open');
    let id=0; const pending=new Map(); const requests=[];
    ws.onmessage = ({data}) => { const m=JSON.parse(data); if(m.method==='Network.requestWillBeSent') requests.push(m.params.request.url); if(pending.has(m.id)){pending.get(m.id)(m); pending.delete(m.id);} };
    async function call(method, params={}) {
      const n=++id; const reply=new Promise(resolve=>pending.set(n,resolve)); ws.send(JSON.stringify({id:n,method,params}));
      const m=await reply; if(m.error) throw Error(m.error.message); return m.result;
    }
    await call('Network.enable');
    await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    const result=await call('Runtime.evaluate',{expression:`(async()=>{const exports={};${code}\nreturn (${cases})(exports.compressProductPhoto)})()`,awaitPromise:true,returnByValue:true,timeout:30000});
    if(result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    if(requests.length) throw Error('Unexpected page requests: '+requests.join(', '));
    console.log((await call('Browser.getVersion')).product, result.result.value, 'page requests:',requests.length);
    await call('Browser.close');
  } finally { ws?.close(); if(chrome.exitCode===null) chrome.kill(); await closed; fs.rmSync(dir,{recursive:true,force:true,maxRetries:8,retryDelay:200}); }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });

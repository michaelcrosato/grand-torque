/**
 * gputime.mjs — what a frame costs the graphics chip itself, by graphics setting, picture size and view.
 * Times every pass with the chip's own clock, frames back to back so that it runs at full speed.
 *   node bench/gputime.mjs --page out/source.html --profile desktop --modes full,fast,lite --pixels 518400,2073600
 *                          [--scenes chase,cockpit,title] [--icd /usr/share/vulkan/icd.d/lvp_icd.json] [--cores 0-15]
 */
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { serve } from './server.mjs';
import { PROFILES, open } from './browser.mjs';

const args = process.argv.slice(2);
const one = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const profile = one('profile', 'desktop'), P = PROFILES[profile];
if (one('icd')) process.env.VK_ICD_FILENAMES = process.env.VK_DRIVER_FILES = one('icd');
const patch = (at, raw) => (/^\/games\//.test(at) && raw.includes('window.pitwall = game;') && !/(make|game\.)[eE]vent = event/.test(raw) ? raw.toString('utf8').replace('window.pitwall = game;', '{ window.pitwall = game; game.event = event; }') : null);
const server = await serve({ pages: { game: path.resolve(one('page', 'out/source.html')) }, patch });
const frames = Number(one('frames', 90));
// The card slows its clock when it has little to do, so each reading comes with the clock it was taken at.
let mhz = [], watching = false;
const watch = () => { if (watching) execFile('nvidia-smi', ['--query-gpu=clocks.gr', '--format=csv,noheader,nounits'], (e, out) => { if (!e) mhz.push(Number(out)); setTimeout(watch, 40); }); };
for (const mode of one('modes', 'full,lite').split(',')) {
  const { browser, context } = await open({ ...P, slow: 1 }, { cores: one('cores', '0-31') });
  const p = await context.newPage();
  p.on('pageerror', (e) => console.log('page error', String(e).slice(0, 300)));
  await p.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: P.hw, memory: P.memory, platform: P.platform })};${readFileSync(new URL('probe.js', import.meta.url), 'utf8')}`);
  await p.addInitScript(() => {
    // Two stamps round every pass; read back once a batch of frames is through.
    const T = window.__stamps = { on: false, used: 0, max: 4096, pixels: 0 };
    const begin = globalThis.GPUCommandEncoder?.prototype.beginRenderPass;
    if (!begin) return;
    // Which picture a pass draws on, for --passes.
    const view = GPUTexture.prototype.createView, ofView = new WeakMap(); T.list = []; T.names = [];
    GPUTexture.prototype.createView = function (d) { const v = view.call(this, d); const m = d?.baseMipLevel ?? 0; ofView.set(v, `${Math.max(1, this.width >> m)}x${Math.max(1, this.height >> m)}${this.depthOrArrayLayers > 1 ? ' layer ' + (d?.baseArrayLayer ?? 0) + '/' + this.depthOrArrayLayers : ''}${m ? ' mip' : ''} ${this.format}${this.sampleCount > 1 ? ' x' + this.sampleCount : ''}`); return v; };
    T.name = (d) => { const c = d.colorAttachments?.[0], z = d.depthStencilAttachment; return (c ? ofView.get(c.view) ?? 'screen' : 'no colour, depth ' + (ofView.get(z?.view) ?? '')).replace(/ layer \d+\//, ' layer n/'); };
    const make = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (d) { const v = await make.call(this, d); T.device = v; T.info = this.info; return v; };
    GPUCommandEncoder.prototype.beginRenderPass = function (d) {
      if (T.on && !d.timestampWrites && T.used + 2 <= T.max && T.device.features.has('timestamp-query')) {
        T.set ??= T.device.createQuerySet({ type: 'timestamp', count: T.max });
        d = { ...d, timestampWrites: { querySet: T.set, beginningOfPassWriteIndex: T.used, endOfPassWriteIndex: T.used + 1 } };
        T.used += 2; T.names.push(T.name(d));
      }
      return begin.call(this, d);
    };
    T.read = async () => {
      if (!T.used) return null;
      const size = T.used * 8, a = T.device.createBuffer({ size, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }), b = T.device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
      const e = T.device.createCommandEncoder(); e.resolveQuerySet(T.set, 0, T.used, a, 0); e.copyBufferToBuffer(a, 0, b, 0, size); T.device.queue.submit([e.finish()]);
      await b.mapAsync(GPUMapMode.READ); const t = new BigInt64Array(b.getMappedRange().slice(0)); b.unmap(); a.destroy(); b.destroy(); T.used = 0;
      let sum = 0; for (let i = 0; i < t.length; i += 2) { const ns = Number(t[i + 1] - t[i]); sum += ns; T.list.push([T.names[i / 2], ns / 1e6]); } T.names.length = 0; return sum / 1e6;
    };
  });
  await p.goto(`http://localhost:${server.port}/games/game.html?inspect&lang=en${mode === 'auto' ? '' : '&graphics=' + mode}`);
  await p.waitForFunction(() => window.boot?.failed || window.__bench.shown && !window.pitwall?.rest, null, { timeout: 600000 });
  const about = await p.evaluate(() => ({ failed: window.boot.failed, r: document.body.dataset.renderer, gpu: window.__stamps.info && [window.__stamps.info.vendor, window.__stamps.info.architecture, window.__stamps.info.description].join(' '), stamps: !!window.__stamps.device?.features.has('timestamp-query') }));
  console.log(`== ${mode}  ${about.r}  ${about.gpu}  stamps ${about.stamps}${about.failed ? '  FAILED' : ''}`);
  await p.evaluate(async () => { await new Promise((r) => setTimeout(r, 1000)); await pitwall.view.r.setAnimationLoop(null); window.__clock = 1e6; pitwall.last = window.__clock; });
  for (const scene of one('scenes', 'chase,cockpit,title').split(',')) for (const px of one('pixels', '518400,2073600').split(',').map(Number)) {
    mhz = []; watching = true; watch();
    const d = await p.evaluate(async ([scene, px, frames]) => {
      const g = pitwall, T = window.__stamps, r = g.view.r, gfx = globalThis.__torqueGraphics;
      gfx.ratio = (w, h) => Math.sqrt(px / (w * h)); g.view.resize();
      const step = () => { g.last = window.__clock; window.__clock += 1000 / 60; g.idle = window.__clock; g.tick(window.__clock); };
      if (scene === 'title') g.title();
      else { g.enter((g.makeEvent ?? g.event)({ id: 'drive' }), g.title); g.world.auto = true; g.count = 0; g.view.cameraMode = scene; for (let i = 0; i < 300; i++) g.advance(1 / 60); g.view.cameraMode = scene; g.view.rig.reset(); }
      const done = () => (T.device ? T.device.queue.onSubmittedWorkDone() : new Promise((f) => { const gl = r.backend.gl; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); f(); }));
      for (let i = 0; i < 40; i++) { step(); if (i % 5 === 4) await done(); }
      await done(); T.on = true; T.used = 0; T.list = []; T.names = [];
      let gpu = 0, cpu = 0, passes = 0; const t0 = performance.now(); let tris = 0, draws = 0;
      for (let i = 0; i < frames; i++) {
        const t = performance.now(); step(); cpu += performance.now() - t; tris += r.info.render.triangles; draws += r.info.render.drawCalls;
        if (i % 6 === 5) { passes += T.used / 2; if (T.device?.features.has('timestamp-query')) gpu += await T.read(); else { T.used = 0; await done(); } }
      }
      await done(); T.on = false;
      const c = r.domElement;
      const by = {}; for (const [n, ms] of T.list) { const e = by[n] ??= [0, 0]; e[0]++; e[1] += ms; }
      return { by: Object.entries(by).map(([n, [k, ms]]) => [n, k / frames, ms / frames]).sort((a, b) => b[2] - a[2]), all: (performance.now() - t0) / frames, gpu: gpu / frames, cpu: cpu / frames, passes: passes / frames, tris: tris / frames, draws: draws / frames, size: [c.width, c.height] };
    }, [scene, px, frames]);
    watching = false; const at = mhz.sort((a, b) => a - b)[mhz.length >> 1] ?? 0;
    console.log(`${mode.padEnd(5)} ${scene.padEnd(8)} ${d.size.join('x').padEnd(10)} gpu ${d.gpu.toFixed(3)} ms at ${at} MHz = ${(d.gpu * at / 1900).toFixed(3)} at 1900  cpu ${d.cpu.toFixed(2)} ms  all ${d.all.toFixed(2)} ms  passes ${d.passes.toFixed(1)}  draws ${d.draws.toFixed(0)}  tris ${(d.tris / 1e3).toFixed(0)}k`);
    if (args.includes('--passes')) for (const [n, k, ms] of d.by) console.log(`        ${ms.toFixed(3)} ms  ${k.toFixed(2).padStart(6)} a frame  ${n}`);
  }
  await browser.close();
}
server.close();

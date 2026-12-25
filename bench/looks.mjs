/**
 * looks.mjs — the same moment in two versions of the game, pixel for pixel.
 * Stops the game's own loop and steps it by hand (one seed, fixed 60 Hz steps, the car driving itself), so a scene is the
 * same frame every time. Saves each picture and says how far apart they are.
 *   node bench/looks.mjs --page before=original.html --page after=out/source.html [--profile phone] [--scenes chase,cockpit]
 *                        [--query graphics=safe] [--dir results/looks] [--list]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from './server.mjs';
import { PROFILES, open } from './browser.mjs';
import { SCENES, hush, stage } from './scenes.mjs';

const args = process.argv.slice(2);
const all = (k) => args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : []));
const one = (k, d) => all(k)[0] ?? d;
const pages = Object.fromEntries(all('page').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), path.resolve(p.slice(i + 1))]; }));
const profile = one('profile', 'phone');
const dir = one('dir', 'results/looks');
const scenes = one('scenes', 'title,club,lift,table,sweep,chase,chase2,cockpit,bonnet,bumper,rear,wet,wetcockpit,ridge,ridgecockpit').split(',');
mkdirSync(dir, { recursive: true });
// The original keeps its event() to itself.
const patch = (at, raw) => (/^\/games\//.test(at) && raw.includes('window.pitwall = game;') && !raw.includes('makeEvent = event') ? raw.toString('utf8').replace('window.pitwall = game;', '{ window.pitwall = game; game.event = event; }') : null);
const server = await serve({ pages, patch });
const P = PROFILES[profile];
const names = Object.keys(pages);
const shots = {};
for (const name of names) {
  const { browser, context } = await open({ ...P, slow: 1 }, { cores: '0-31' });
  const p = await context.newPage();
  p.on('pageerror', (e) => console.log(name, 'page error', String(e).slice(0, 300)));
  p.on('console', (m) => { if (m.type() === 'error' || /WebGPU|GPUV|valid/i.test(m.text())) console.log(name, 'console', m.text().slice(0, 300)); });
  await p.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: P.hw, memory: P.memory, platform: P.platform })};${readFileSync(new URL('probe.js', import.meta.url), 'utf8')}
    ;(() => { let s = 1234567; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; window.__reseed = () => {}; })();`);
  await p.goto(`http://localhost:${server.port}/games/${name}.html?inspect&lang=en${one('query', '') ? '&' + one('query') : ''}`);
  await p.waitForFunction(() => window.boot?.failed || window.__bench.shown && !window.pitwall?.rest, null, { timeout: 240000 });
  await p.evaluate(hush);
  for (const id of scenes) {
    const s = SCENES[id];
    const stopped = await p.evaluate(stage, s).then(() => '', (e) => String(e).slice(0, 300));
    if (stopped) { console.log(name, id, stopped); continue; }
    const data = await p.evaluate(async (s) => {
      const g = pitwall;
      const c = g.view.r.domElement;
      const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
      if (s.rear) g.input.keys.delete('KeyB');
      const b = new Uint8Array(await blob.arrayBuffer());
      let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768));
      return { png: btoa(t), tick: g.world.tick, s: g.player?.s, size: [c.width, c.height] };
    }, s).catch((e) => ({ error: String(e).slice(0, 300) }));
    if (data.error) { console.log(name, id, data.error); continue; }
    const file = path.join(dir, `${id}-${profile}-${name}.png`);
    writeFileSync(file, Buffer.from(data.png, 'base64'));
    (shots[id] ||= {})[name] = { file, tick: data.tick, s: data.s };
  }
  await browser.close();
}
// Compared in a page of its own: mean difference, the share of pixels that changed, and what is left of it after a blur,
// as the eye sees it (an edge a fraction of a pixel away blurs out; a surface of another colour does not).
if (names.length > 1) {
  const { browser, context } = await open({ viewport: [400, 300], dpr: 1 }, { cores: '0-31' });
  const p = await context.newPage();
  await p.goto(`http://localhost:${server.port}/blank`);
  const [a, b] = [names[0], names.at(-1)];
  for (const [id, v] of Object.entries(shots)) {
    if (!v[a] || !v[b]) continue;
    const url = (n) => 'data:image/png;base64,' + readFileSync(v[n].file).toString('base64');
    const r = await p.evaluate(async ([ua, ub]) => {
      const load = async (u) => createImageBitmap(await (await fetch(u)).blob());
      const [A, B] = [await load(ua), await load(ub)];
      if (A.width !== B.width || A.height !== B.height) return { sizes: `${A.width}x${A.height} ${B.width}x${B.height}` };
      const read = (img, blur) => { const c = new OffscreenCanvas(A.width, A.height), x = c.getContext('2d', { willReadFrequently: true }); if (blur) x.filter = `blur(${blur}px)`; x.drawImage(img, 0, 0); return x.getImageData(0, 0, A.width, A.height).data; };
      const cmp = (p1, p2, over) => { const n = p1.length / 4, hist = over.map(() => 0); let sum = 0, max = 0; for (let i = 0; i < p1.length; i += 4) { const d = Math.max(Math.abs(p1[i] - p2[i]), Math.abs(p1[i + 1] - p2[i + 1]), Math.abs(p1[i + 2] - p2[i + 2])); sum += d; if (d > max) max = d; over.forEach((o, k) => { if (d > o) hist[k]++; }); } return { mean: sum / n, max, share: hist.map((h) => (100 * h) / n) }; };
      const d1 = read(A), d2 = read(B), sharp = cmp(d1, d2, [8, 24]), soft = cmp(read(A, 3), read(B, 3), [6]);
      const c = new OffscreenCanvas(A.width, A.height), x = c.getContext('2d'), out = x.createImageData(A.width, A.height);
      for (let i = 0; i < d1.length; i += 4) { for (let k = 0; k < 3; k++) out.data[i + k] = Math.min(255, Math.abs(d1[i + k] - d2[i + k]) * 4); out.data[i + 3] = 255; }
      x.putImageData(out, 0, 0);
      const buf = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
      let t = ''; for (let i = 0; i < buf.length; i += 32768) t += String.fromCharCode(...buf.subarray(i, i + 32768));
      return { sharp, soft, png: btoa(t) };
    }, [url(a), url(b)]);
    if (r.sizes) { console.log(id.padEnd(14), 'sizes differ', r.sizes); continue; }
    writeFileSync(path.join(dir, `${id}-${profile}-diff.png`), Buffer.from(r.png, 'base64'));
    const same = v[a].tick === v[b].tick && v[a].s === v[b].s ? '' : `  NOT THE SAME MOMENT ${v[a].tick}/${v[b].tick} ${v[a].s}/${v[b].s}`;
    console.log(`${id.padEnd(14)} mean ${r.sharp.mean.toFixed(3).padStart(6)}  over 8: ${r.sharp.share[0].toFixed(2).padStart(6)}%  over 24: ${r.sharp.share[1].toFixed(2).padStart(6)}%  blurred: over 6 ${r.soft.share[0].toFixed(2).padStart(6)}%, most ${String(r.soft.max).padStart(3)}${same}`);
  }
  await browser.close();
}
server.close();

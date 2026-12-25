/**
 * bare-looks.mjs — looks.mjs without a browser: the same moments in two builds, drawn in Node by Chrome's own WebGPU code
 * (bare.mjs says what that needs, and what it can't show). Slow, but it runs on any Linux machine, graphics card or not.
 *   node bench/bare-looks.mjs --page before=old.html --page after=out/source.html [--scenes chase,cockpit | --scenes all]
 *                             [--query graphics=full | --query graphics=lite] [--size 960x540] [--dir results/looks] [--hud]
 * Says how far apart the pictures are, and what each scene asks of the graphics chip: draws and triangles. Fails when a
 * picture is missing, not when two differ.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { SCENES, hush, stage } from './scenes.mjs';
import { openPage } from './bare.mjs';

const args = process.argv.slice(2), all = (k) => args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : [])), one = (k, d) => all(k)[0] ?? d;
const dir = one('dir', 'results/looks'), query = one('query', 'graphics=full'), [width, height] = one('size', '960x540').split('x').map(Number);
const scenes = one('scenes', 'title,club,sweep,chase,cockpit,bonnet,rear,wet,wetcockpit,ridge,ridgecockpit') === 'all' ? Object.keys(SCENES) : one('scenes', 'title,club,sweep,chase,cockpit,bonnet,rear,wet,wetcockpit,ridge,ridgecockpit').split(',');
const file = (id, name) => path.join(dir, `${id}-${name}.png`);

if (one('draw')) {
  process.on('disconnect', () => process.exit(1));
  const i = one('draw').indexOf('='), name = one('draw').slice(0, i), page = await openPage(path.resolve(one('draw').slice(i + 1)), {
    query: 'inspect&lang=' + one('lang', 'en') + (query ? '&' + query : ''), width, height,
    before(window) {
      // One seed, so that a scene is the same picture every time.
      let s = 1234567; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      window.__reseed = () => {};
    },
  });
  await page.until(() => boot.failed || document.body.dataset.ready === 'true' && window.pitwall && !pitwall.rest);
  if (boot.failed) throw new Error('the game could not start: ' + page.said.slice(0, 3).join(' | ') + ' (the WebGL half of the game does not run here: ask for graphics=full or graphics=lite)');
  await hush();
  const r = pitwall.view.r, render = r.render;
  let draws = 0, triangles = 0;
  r.render = function (...a) { if (window.__quiet && a[0].fog) return; const v = render.apply(this, a); return v; };
  for (const id of scenes) {
    window.__quiet = true; page.said.length = 0;
    r.info.autoReset = false;
    const t = Date.now(), stopped = await stage(SCENES[id]).then(() => '', (e) => String(e?.stack || e).slice(0, 600));
    window.__quiet = false;
    if (stopped) { process.send({ id, stopped }); continue; }
    // What a frame asks for, everything in it: mirrors, reflections and shadows too.
    r.info.reset(); pitwall.last = window.__clock; window.__clock += 1000 / 60; pitwall.tick(window.__clock); draws = r.info.render.drawCalls; triangles = r.info.render.triangles;
    await page.picture(file(id, name), args.includes('--hud'));
    pitwall.input.keys.delete('KeyB');
    process.send({ id, draws, triangles, tick: pitwall.world.tick, s: pitwall.player?.s, ms: Date.now() - t, said: page.said.slice(0, 3) });
  }
  process.exit(0);
}

mkdirSync(dir, { recursive: true });
const pages = all('page'), shots = {};
if (!pages.length) pages.push('game=out/source.html');
await Promise.all(pages.map((p) => new Promise((done) => {
  const name = p.slice(0, p.indexOf('=')), k = spawn(process.execPath, [import.meta.filename, ...args, '--draw', p], { stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  k.on('message', (m) => { if (m.stopped) console.log(name, m.id, m.stopped); else (shots[m.id] ||= {})[name] = m; for (const s of m.said ?? []) console.log(name, m.id, s.slice(0, 400)); });
  let tail = ''; const hear = (b) => { tail = (tail + b).slice(-3000); }; k.stdout.on('data', hear); k.stderr.on('data', hear);
  k.on('exit', (code, signal) => { if (code !== 0) console.log(name, 'stopped:', signal ?? '', tail); else if (/error|invalid/i.test(tail)) console.log(name, 'said:', tail.split('\n').filter((l) => /error|invalid/i.test(l)).slice(0, 5).join('\n').slice(0, 1500)); done(); });
})));
const { canvas } = await import('./bare.mjs').then((m) => m.pictures());
const read = async (f) => { const img = await canvas.loadImage(readFileSync(f)), c = canvas.createCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); return { width: img.width, height: img.height, data: x.getImageData(0, 0, img.width, img.height).data }; };
const names = pages.map((p) => p.slice(0, p.indexOf('='))), [a, b] = [names[0], names.at(-1)], many = (n) => (n / 1e3).toFixed(0).padStart(5) + 'k';
let apart = 0, missing = 0;
for (const id of scenes) {
  const v = shots[id]; if (!v?.[a] || !v[b]) { apart++; missing++; continue; }
  if (a === b) { console.log(id.padEnd(16), `${v[a].draws} draws, ${many(v[a].triangles)} triangles, ${v[a].ms} ms`); continue; }
  const A = await read(file(id, a)), B = await read(file(id, b)), n = A.width * A.height, out = canvas.createCanvas(A.width, A.height), x = out.getContext('2d'), d = x.createImageData(A.width, A.height);
  let sum = 0, most = 0, over = 0, far = 0;
  for (let i = 0; i < A.data.length; i += 4) { let m = 0; for (let k = 0; k < 3; k++) { const e = Math.abs(A.data[i + k] - B.data[i + k]); if (e > m) m = e; d.data[i + k] = Math.min(255, e * 4); } d.data[i + 3] = 255; sum += m; if (m > most) most = m; if (m > 8) over++; if (m > 24) far++; }
  x.putImageData(d, 0, 0); if (most) writeFileSync(file(id, 'diff'), await out.encode('png'));
  const same = v[a].tick === v[b].tick && v[a].s === v[b].s ? '' : `  NOT THE SAME MOMENT ${v[a].tick}/${v[b].tick} ${v[a].s}/${v[b].s}`;
  if (most) apart++;
  console.log(`${id.padEnd(16)} ${most ? `mean ${(sum / n).toFixed(3).padStart(6)}  most ${String(most).padStart(3)}  over 8: ${(100 * over / n).toFixed(2).padStart(5)}%  over 24: ${(100 * far / n).toFixed(2).padStart(5)}%` : 'the same, to the last pixel'.padEnd(54)}  draws ${v[a].draws} > ${v[b].draws}, triangles ${many(v[a].triangles)} > ${many(v[b].triangles)}${same}`);
}
console.log(a === b ? '' : apart ? `${apart} of ${scenes.length} not the same` : 'all the same');
if (missing) console.log(`${missing} of ${scenes.length} without a picture`);
process.exit(missing ? 1 : 0);

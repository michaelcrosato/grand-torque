/**
 * textures.mjs — the ledger for pre-cooking textures: how long each one the game draws at start-up takes, and how many
 * bytes it would be as a file.
 *   node bench/textures.mjs page.html [profile] [query] [--dump=dir] [--quality=82]
 * Every drawing is timed again five times after the boot, on this computer at full speed, and the quickest counts, so
 * other work here doesn't add to it. `phone` is that times the phone profile's slowdown.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from './server.mjs';
import { PROFILES, open } from './browser.mjs';
const args = process.argv.slice(2), flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [page, profile = 'phone', query = ''] = args.filter((a) => !a.startsWith('--'));
const quality = Number(flags.quality || 82) / 100;
const wrap = `
var __cards = window.__cards = [];
window.__redraw = (c) => fabric0(...c.args);
function fabric(w, h, draw, srgb = true, live = false) {
  const t0 = performance.now(), tex = fabric0(w, h, draw, srgb, live), ms = performance.now() - t0;
  const where = new Error().stack.split('\\n').slice(2, 7).map((l) => (/at (?:new )?([\\w.<>$]+)/.exec(l) || [])[1] || '?').filter((n) => !/^(fabric|sharedTexture|Object|draw|http.*)$/.test(n)).slice(0, 3).join(' < ');
  __cards.push({ where, w, h, W: tex.image.width, H: tex.image.height, srgb, live, ms, draw, tex, args: [w, h, draw, srgb, live] });
  return tex;
}
function fabric0(`;
const patch = (at, raw) => (/^\/games\//.test(at) ? raw.toString('utf8').replace('\nfunction fabric(', '\n' + wrap.trim()) : null);
const server = await serve({ pages: { game: path.resolve(page) }, patch });
const P = PROFILES[profile];
const { browser, context } = await open({ ...P, slow: 1 }, { cores: '0-31' });
const p = await context.newPage();
p.on('pageerror', (e) => console.log('page error', String(e).slice(0, 300)));
await p.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: P.hw, memory: P.memory, platform: P.platform })};${readFileSync(new URL('probe.js', import.meta.url), 'utf8')}`);
await p.goto(`http://localhost:${server.port}/games/game.html?inspect&lang=en${query ? '&' + query : ''}`);
await p.waitForFunction(() => window.boot?.failed || window.__bench.shown, null, { timeout: 280000 });
const cards = await p.evaluate(async (quality) => {
  const out = [];
  await pitwall.view.r.setAnimationLoop(null);
  for (const [i, c] of __cards.entries()) {
    let best = c.ms;
    if (c.ms > 3 && !c.live) for (let k = 0; k < 5; k++) { const t = performance.now(); __redraw(c); best = Math.min(best, performance.now() - t); }
    const { width: w, height: h, data } = c.tex.image, el = document.createElement('canvas'); el.width = w; el.height = h;
    const g = el.getContext('2d'), im = g.createImageData(w, h);
    let alpha = false; for (let j = 3; j < data.length; j += 4) if (data[j] !== 255) { alpha = true; break; }
    for (let y = 0; y < h; y++) im.data.set(data.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(im, 0, 0);
    const size = async (type, q) => { const b = await new Promise((r) => el.toBlob(r, type, q)); return b.type === type ? b : null; };
    const webp = await size('image/webp', quality), near = await size('image/webp', 0.95);
    const bytes = new Uint8Array(await webp.arrayBuffer()); let t = ''; for (let j = 0; j < bytes.length; j += 32768) t += String.fromCharCode(...bytes.subarray(j, j + 32768));
    out.push({ i, where: c.where, size: `${c.w}x${c.h}` + (c.W !== c.w ? `→${c.W}x${c.H}` : ''), srgb: c.srgb, live: c.live, alpha, first: +c.ms.toFixed(1), best: +best.toFixed(2), webp: webp.size, near: near.size, data: btoa(t) });
  }
  return out;
}, quality);
await browser.close(); server.close();
if (flags.dump) { mkdirSync(flags.dump, { recursive: true }); for (const c of cards) writeFileSync(path.join(flags.dump, `${String(c.i).padStart(2, '0')}-${c.where.replace(/[^\w]+/g, '_').slice(0, 40)}.webp`), Buffer.from(c.data, 'base64')); }
const slow = profile === 'desktop' ? 1 : 3.27; // a P-core here is about 3,100 on Geekbench 6 single-core, the phone profile 950
cards.sort((a, b) => b.best / b.webp - a.best / a.webp);
let ms = 0, kb = 0;
console.log(' phone ms   KB (webp)   ms/KB   running total          size                what');
for (const c of cards.filter((c) => !c.live)) { ms += c.best * slow; kb += c.webp / 1024; console.log(`${(c.best * slow).toFixed(1).padStart(9)} ${(c.webp / 1024).toFixed(1).padStart(8)}   ${(c.best * slow / (c.webp / 1024)).toFixed(1).padStart(8)}   ${ms.toFixed(0).padStart(5)} ms ${kb.toFixed(0).padStart(5)} KB   ${c.size.padEnd(20)} ${c.alpha ? 'alpha' : '     '} ${c.srgb ? '    ' : 'data'} ${c.where}`); }

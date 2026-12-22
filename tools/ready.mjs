#!/usr/bin/env node
/**
 * ready.mjs — draws the textures that are worth having ready made, as the game itself draws them on a phone, and packs
 * them as WebP into src/ready/phone.bin and src/ready/desk.bin (the two a desktop draws at the same size).
 *
 * Which ones are worth it comes from bench/textures.mjs: what a phone's processor spends on drawing each, against its
 * bytes. Run this again after changing one of these drawings:  node build.mjs && node tools/ready.mjs && node build.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { serve } from '../bench/server.mjs';
import { PROFILES, open } from '../bench/browser.mjs';
const QUALITY = { spray: 78, scrub: 78, slate: 58, asphalt: 66, gaiter: 70, 'hoop-sera': 80, surf: 70, chips: 60 };
const tmp = process.env.BENCH_TMP || path.join(tmpdir(), 'grand-torque-ready');
mkdirSync(tmp, { recursive: true });
const patch = (at, raw) => {
  if (!/^\/games\//.test(at)) return null;
  const s = raw.toString('utf8'), line = '  pixels(surface, tex);\n';
  if (s.split(line).length !== 2) throw new Error('fabric() has changed: say here where its pixels are');
  return s.replace(line, line + '  if (made) (window.__keep ||= {})[made] = tex.image;\n');
};
const server = await serve({ pages: { game: path.resolve(process.argv[2] || 'out/source.html') }, patch });
const P = PROFILES.phone, { browser, context } = await open({ ...P, slow: 1 }, { cores: '0-31' });
const p = await context.newPage();
await p.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: P.hw, memory: P.memory, platform: P.platform })};${readFileSync(new URL('../bench/probe.js', import.meta.url), 'utf8')};window.__torqueReady={take(){}};Object.defineProperty(window,'__torqueReady',{writable:false});`);
await p.goto(`http://localhost:${server.port}/games/game.html?inspect&lang=en`);
await p.waitForFunction(() => window.boot?.failed || window.__bench.shown, null, { timeout: 280000 });
const drawn = await p.evaluate(() => Object.fromEntries(Object.entries(__keep).map(([k, { width: w, height: h, data }]) => {
  const top = new Uint8Array(data.length); for (let y = 0; y < h; y++) top.set(data.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  let t = ''; for (let i = 0; i < top.length; i += 32768) t += String.fromCharCode(...top.subarray(i, i + 32768));
  return [k, { w, h, data: btoa(t) }];
})));
await browser.close(); server.close();
const files = {};
for (const [k, { w, h, data }] of Object.entries(drawn)) {
  if (!QUALITY[k]) { console.log('not wanted:', k); continue; }
  const raw = path.join(tmp, k + '.rgba'), png = path.join(tmp, k + '.png'), webp = path.join(tmp, k + '.webp');
  writeFileSync(raw, Buffer.from(data, 'base64'));
  execFileSync('convert', ['-size', `${w}x${h}`, '-depth', '8', `rgba:${raw}`, png]);
  // -exact keeps the colour under clear pixels: a leaf's edge takes it up as the picture shrinks with distance.
  execFileSync('cwebp', ['-quiet', '-m', '6', '-q', String(QUALITY[k]), '-alpha_q', '100', '-exact', png, '-o', webp]);
  files[k] = readFileSync(webp);
  console.log(k.padEnd(10), `${w}x${h}`.padEnd(9), (files[k].length / 1024).toFixed(1).padStart(6), 'KB');
}
const missing = Object.keys(QUALITY).filter((k) => !files[k]); if (missing.length) throw new Error('never drawn: ' + missing);
/** Four bytes: how long the list is. The list, as JSON: [name, bytes]. Then the pictures, one after the other. */
const pack = (names) => { const list = Buffer.from(JSON.stringify(names.map((k) => [k, files[k].length]))), n = Buffer.alloc(4); n.writeUInt32LE(list.length); return Buffer.concat([n, list, ...names.map((k) => files[k])]); };
mkdirSync('src/ready', { recursive: true });
for (const [name, names] of [['phone', Object.keys(QUALITY)], ['desk', ['spray', 'scrub']]]) { const b = pack(names); writeFileSync(`src/ready/${name}.bin`, b); console.log(`src/ready/${name}.bin`, (b.length / 1024).toFixed(1), 'KB'); }

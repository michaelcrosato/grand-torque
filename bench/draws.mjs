/**
 * draws.mjs — what one frame draws: draw calls and triangles by what they belong to, the uniform writes, and how much
 * of it moves.   node bench/draws.mjs page.html [profile] [query] [camera] [--at=seconds] [--depth=3]
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from './server.mjs';
import { PROFILES, open } from './browser.mjs';
const args = process.argv.slice(2);
const val = (n, or) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or;
const [page, profile = 'phone', query = '', camera = 'chase'] = args.filter((a) => !a.startsWith('--'));
const server = await serve({ pages: { game: path.resolve(page) } });
const P = PROFILES[profile];
const { browser, context } = await open(P, { cores: '0-31' });
const p = await context.newPage();
p.on('pageerror', (e) => console.log('error', String(e).slice(0, 300)));
await p.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: P.hw, memory: P.memory, platform: P.platform })};${readFileSync(new URL('probe.js', import.meta.url), 'utf8')}`);
await p.goto(`http://localhost:${server.port}/games/game.html?inspect${query ? '&' + query : ''}`);
await p.waitForFunction(() => window.boot?.failed || window.__bench.shown, null, { timeout: 240000 });
await p.keyboard.press('Enter');
await p.waitForFunction(() => window.pitwall?.phase === 'live', null, { timeout: 60000 });
await p.evaluate((c) => { pitwall.world.auto = true; pitwall.view.cameraMode = c; }, camera);
await p.waitForFunction((s) => pitwall.count >= s, Number(val('at', 5)), { timeout: 90000 });
const d = await p.evaluate(async (depth) => {
  const v = pitwall.view, r = v.r, b = r.backend;
  const rows = [], writes = {}; let pass = 0;
  const draw = b.draw, begin = b.beginRender, q = b.device?.queue, wb = q?.writeBuffer;
  const root = (o) => { const path = []; for (let x = o; x; x = x.parent) path.unshift(x.name || (x.isScene ? 'Scene' : x.type) + (x.parent ? '#' + x.parent.children.indexOf(x) : '')); return path; };
  await new Promise((done) => {
    requestAnimationFrame(() => {
      b.beginRender = function (ctx) { pass++; rows.push({ pass, begin: true, w: ctx.width, h: ctx.height, ctx: ctx.id, samples: ctx.sampleCount, tex: ctx.textures?.length }); return begin.apply(this, arguments); };
      b.draw = function (o, info) {
        const before = info.render.triangles, calls = info.render.drawCalls;
        const out = draw.apply(this, arguments);
        rows.push({ pass, path: root(o.object), type: o.object.type, mat: o.material.type, matName: o.material.name, matId: o.material.id, tri: info.render.triangles - before, calls: info.render.drawCalls - calls, count: o.object.count, inst: !!o.object.isInstancedMesh, stat: !o.object.matrixAutoUpdate, transparent: o.material.transparent, geo: o.geometry.id, verts: o.geometry.attributes.position?.count });
        return out;
      };
      let n = 0, bytes = 0;
      if (q) q.writeBuffer = function (...a) { n++; bytes += (a[4] ?? a[2].byteLength); return wb.apply(this, a); };
      requestAnimationFrame(() => { b.draw = draw; b.beginRender = begin; if (q) q.writeBuffer = wb; writes.n = n; writes.bytes = bytes; done(); });
    });
  });
  return { rows, writes, info: { ...r.info.render }, mem: { ...r.info.memory }, kids: v.scene.children.map((c, i) => (c.name || c.type) + '#' + i + ' ' + c.children.length) };
}, Number(val('depth', 3)));
await browser.close(); server.close();
const depth = Number(val('depth', 3));
const draws = d.rows.filter((r) => !r.begin);
console.log('info', d.info, 'memory', d.mem, 'uniform writes', d.writes);
for (const b of d.rows.filter((r) => r.begin)) {
  const l = draws.filter((r) => r.pass === b.pass);
  console.log(`pass ${b.pass}: ${b.w}x${b.h} samples ${b.samples} targets ${b.tex}: ${l.length} draws, ${(l.reduce((s, x) => s + x.tri, 0) / 1000).toFixed(0)}k triangles, ${new Set(l.map((x) => x.matId)).size} materials, ${l.filter((x) => x.inst).length} instanced, ${l.filter((x) => x.transparent).length} transparent`);
}
const g = new Map();
for (const r of draws) { const k = 'p' + r.pass + ' ' + r.path.slice(1, 1 + depth).join(' / '); const e = g.get(k) || g.set(k, { n: 0, tri: 0, mats: new Set() }).get(k); e.n++; e.tri += r.tri; e.mats.add(r.matId); }
for (const [k, e] of [...g].sort((a, b) => b[1].n - a[1].n).slice(0, 60)) console.log(String(e.n).padStart(5), 'draws', String((e.tri / 1000).toFixed(0)).padStart(6) + 'k', String(e.mats.size).padStart(4), 'mats ', k);

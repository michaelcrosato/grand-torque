#!/usr/bin/env node
/**
 * without.mjs — what each part of the picture costs a weak device: the game once as it is, then once without each part.
 *
 *   node bench/without.mjs --page out/source.html [--only mirrors,trees] [--mode lite|full] [--event drive] [--pixels 847896]
 *                          [--shots folder] [--icd /usr/share/vulkan/icd.d/lvp_icd.json] [--out file.jsonl]
 *   node bench/without.mjs --pictures [--bare] --shots folder ...     only the pictures, the same moments in every one, with or without dials
 *   node bench/without.mjs --versus [--against other.html] ...          chip and page both, the two games taking turns every few frames: slower, and right on a busy computer
 *
 * At six places round the lap, from behind and from the driver's seat, it takes: the graphics chip's own time for a frame,
 * the page's time (on a slow core, times 2.6: a cheap phone's speed), triangles, and the memory in use. Parts that belong to
 * the scenery are taken out before it is joined by neighbourhood, so what's left is joined as it would be without them.
 */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from './server.mjs';
import { PROFILES, open, pageThread } from './browser.mjs';

const arg = (name, or) => { const i = process.argv.indexOf('--' + name); return i < 0 ? or : process.argv[i + 1]; };
if (arg('icd')) process.env.VK_ICD_FILENAMES = process.env.VK_DRIVER_FILES = arg('icd');
const mode = arg('mode', 'lite'), only = arg('only')?.split(','), pixels = +arg('pixels', 847896), spots = arg('spots', '3,14,26,38,50,62').split(',').map(Number), shots = arg('shots');

/** Which builder made what: scenery is marked as it goes up, so that one kind can be taken away again. Third: the same line in older builds. */
const TAGS = [
  ['const strips = Math.ceil(t2.L / 4);', (s) => `globalThis.__made = (name) => { for (const o of root.children) o.userData.from ??= name; };\n    ${s}`],
  ['    yield* runoff(root, t2, field2, fast);\n', (s) => `${s}    __made("road");\n`, '    runoff(root, t2, field2, fast);\n'],
  ['      this.quay = new Quay(root, t2, fast);\n', (s) => `${s}      __made("pits");\n`],
  ['    if (fast) mesh(root, g, ground, 0, 0, 0, false);\n    else terrainPatches(root, g, ground, n, m, 67);\n', (s) => `${s}    __made("ground");\n`],
  ['      if (level === 0) plant(root, ridge, fast, rockFace, this.scrub);\n', (s) => `${s}      __made("hillside bushes");\n`],
  ['    yield* this.land.build();\n', (s) => `${s}    __made("mountains");\n`],
  ['    this.foam = this.sea.clock;\n', (s) => `${s}    __made("sea");\n`],
  ['    this.coast = new Coastline(root, t2, this.land, fast, stone);\n', (s) => `${s}    __made("harbour");\n`],
  ['    this.town = new District(root, t2, this.land, fast, trees);\n', (s) => `${s}    __made("town");\n`],
  ['    new Passage(root, t2, this.land, fast, stone);\n', (s) => `${s}    __made("tunnel");\n`],
  ['    this.signs = new Markers(root, t2, this.town, fast);\n', (s) => `${s}    __made("signs");\n`],
  ['    if (!globalThis.__matrixSafe) this.people = new Spectators(root, t2, this.town, fast);\n', (s) => `${s}    __made("people");\n`],
  ['    this.town.cloth.commit();\n', (s) => `${s}    __made("trees");\n`],
  ['    bluff(root, this.land, this.town, stone, fast);\n', (s) => `${s}    __made("cliffs");\n`],
  ['    if (globalThis.__torqueVR) yield* combine2(root, fast);\n', (s) => `    globalThis.__census = {}; for (const o of [...root.children]) { let n = 0; o.traverse((m) => { if (m.geometry && !(m.parent?.isLOD && m.parent.levels[0]?.object !== m)) n += (m.geometry.index?.count ?? m.geometry.attributes.position?.count ?? 0) / 3 * (m.isInstancedMesh ? m.count : 1); }); __census[o.userData.from] = (__census[o.userData.from] ?? 0) + n; if ((globalThis.__cut ?? []).includes(o.userData.from)) o.removeFromParent(); }\n${s}`],
];
const cut = (...names) => ({ cut: names });
const swap = (...pairs) => ({ swap: pairs });
const PARTS = {
  'as it is': {},
  'mirrors': swap(['const glance = inside && (this.odd || this.glanced !== own);', 'const glance = false;']),
  'mirrors, half as often': swap(['const glance = inside && (this.odd || this.glanced !== own);', 'const glance = inside && ((this.turn = (this.turn ?? 0) + 1) % 4 === 0 || this.glanced !== own);']),
  'grandstand crowd': swap(['    this.audience = grandstand(k, k.fast ? 5 : 9);\n', '    this.audience = grandstand(k, k.fast ? 5 : 9);\n    this.audience.choices.removeFromParent();\n']),
  'people beside the track': cut('people'),
  'trees': cut('trees'),
  'hillside bushes': cut('hillside bushes'),
  'town': cut('town'),
  'harbour and ships': cut('harbour'),
  'signs, fences and lamps': cut('signs'),
  'pits and grandstands': cut('pits'),
  'mountains': cut('mountains'),
  'trees and people': cut('trees', 'people', 'hillside bushes'),
  'smoke, spray and rain': swap(['      this.fx.draw(w, this.rig.rear, i, true, true);\n', ''], ['    this.fx.draw(w, cam, i, inside, false, !mirror);\n  }\n  frame(w', '  }\n  frame(w']),
  'waves': { run: () => { const p = pitwall.view.road.coast.sea.plane, T = pitwall.__three; p.material = new T.MeshBasicMaterial({ color: 0x3f7d90 }); } },
  'clouds': { run: () => { const v = pitwall.view, T = pitwall.__three, N = pitwall.__tsl, m = new T.MeshBasicNodeMaterial({ side: T.BackSide, fog: false, toneMapped: false, depthWrite: false }), a = v.light.air, ray = N.normalize(N.positionWorld.sub(N.cameraPosition)); m.colorNode = N.mix(a.haze, a.zenith, N.smoothstep(0, 0.6, ray.y)); v.light.sky.material = m; } },
  'fine road surface': { run: () => { const v = pitwall.view, T = pitwall.__three; for (const o of v.road.wetPavement) { const map = o.material.map; o.material = new T.MeshLambertMaterial({ map }); } } },
  'clear coat on the paint': swap(['  const paint2 = new T53.MeshPhysicalNodeMaterial({\n', '  const paint2 = new T53.MeshStandardNodeMaterial({\n']),
  'shine on the scenery': swap(['  const m = new T64S.MeshStandardNodeMaterial({ side: side2 });\n', '  const m = new T64S.MeshLambertNodeMaterial({ side: side2 });\n']),
  'small things far away': swap(['const least = (globalThis.__matrixLite ? 1.3 : 0.7) * 2 * far', 'const least = (globalThis.__matrixLite ? 3.6 : 2) * 2 * far']),
  'three of the rivals': swap(['o.grid ?? e2?.grid ?? 8;', '(o.grid ?? e2?.grid ?? 8) - 3;']),
  'your car as simple as a rival': swap(['    return i === this.home || !this.session && c.entry.seat >= 0;\n', '    return false;\n']),
  'every car (to see their share)': swap(['      const car2 = this.cars[i];\n      car2.root.visible = c.active;\n', '      const car2 = this.cars[i];\n      car2.root.visible = false;\n']),
  'every rival (to see their share)': swap(['      const car2 = this.cars[i];\n      car2.root.visible = c.active;\n', '      const car2 = this.cars[i];\n      car2.root.visible = c.active && !i;\n']),
  'the instruments on screen': swap(['if (!window.boot.noui && this.hud.due(this.count)) {', 'if (false) {']),
  'recording for replays': swap(['      this.review.capture(w);\n', '']),
  'sound': swap(['      this.sound.update(w, [0], rig.mode === "cockpit");\n    }\n  }\n', '    }\n  }\n']),
  'a quarter of the pixels': { pixels: 0.75 },
  'half of the pixels': { pixels: 0.5 },
};
/** Several of them at once. */
const together = (...names) => { const all = names.map((n) => PARTS[n]), runs = all.map((o) => o.run).filter(Boolean); return { cut: all.flatMap((o) => o.cut ?? []), swap: all.flatMap((o) => o.swap ?? []), pixels: Math.min(...all.map((o) => o.pixels ?? 1)), ...(runs.length ? { run: `() => { ${runs.map((f) => `(${f})();`).join(' ')} }` } : {}) }; };
PARTS['everybody watching'] = together('grandstand crowd', 'people beside the track');
PARTS['what hardly shows'] = together('hillside bushes', 'shine on the scenery', 'small things far away', 'clear coat on the paint', 'your car as simple as a rival');
PARTS['what hardly shows, and the mirrors'] = together('what hardly shows', 'mirrors');
PARTS['the whole list'] = together('what hardly shows', 'mirrors', 'everybody watching', 'trees', 'harbour and ships', 'waves', 'clouds', 'fine road surface');
const STAMPS = () => {
  const T = window.__stamps = { on: false, used: 0, max: 4096, bytes: 0, kinds: { textures: 0, buffers: 0 } }, begin = globalThis.GPUCommandEncoder?.prototype.beginRenderPass; if (!begin) return;
  const make = GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice = async function (d) { const v = await make.call(this, d); T.device = v; return v; };
  GPUCommandEncoder.prototype.beginRenderPass = function (d) { if (T.on && !d.timestampWrites && T.used + 2 <= T.max && T.device.features.has('timestamp-query')) { T.set ??= T.device.createQuerySet({ type: 'timestamp', count: T.max }); d = { ...d, timestampWrites: { querySet: T.set, beginningOfPassWriteIndex: T.used, endOfPassWriteIndex: T.used + 1 } }; T.used += 2; } return begin.call(this, d); };
  T.read = async () => { if (!T.used) return 0; const size = T.used * 8, a = T.device.createBuffer({ size, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }), b = T.device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), e = T.device.createCommandEncoder(); e.resolveQuerySet(T.set, 0, T.used, a, 0); e.copyBufferToBuffer(a, 0, b, 0, size); T.device.queue.submit([e.finish()]); await b.mapAsync(GPUMapMode.READ); const t = new BigInt64Array(b.getMappedRange().slice(0)); b.unmap(); a.destroy(); b.destroy(); T.used = 0; let sum = 0; for (let i = 0; i < t.length; i += 2) sum += Number(t[i + 1] - t[i]); return sum / 1e6; };
  // The card slows its clock when it has little to do. This keeps it warm between two frames, and out of their readings.
  T.heat = async () => { if (!T.device || window.__cool) return; if (!T.stove) { const module = T.device.createShaderModule({ code: '@group(0) @binding(0) var<storage, read_write> o: array<f32>; @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) { var x = f32(id.x); for (var i = 0; i < 900; i++) { x = fract(sin(x + f32(i)) * 43758.5); } o[id.x % 64] = x; }' }); const pipe = T.device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } }), out = T.device.createBuffer({ size: 256, usage: GPUBufferUsage.STORAGE }); T.stove = { pipe, group: T.device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: out } }] }), n: 6000 }; }
    const { pipe, group, n } = T.stove, e = T.device.createCommandEncoder(), c = e.beginComputePass(); c.setPipeline(pipe); c.setBindGroup(0, group); c.dispatchWorkgroups(n); c.end(); T.device.queue.submit([e.finish()]); const t = performance.now(); await T.device.queue.onSubmittedWorkDone(); const took = performance.now() - t; T.stove.n = Math.round(Math.max(500, Math.min(60000, n * Math.max(0.5, Math.min(2, 12 / took))))); };
  // What's in the graphics memory.
  const deep = { r8unorm: 1, rg8unorm: 2, rgba16float: 8, rgba32float: 16, r16float: 2, rg16float: 4, depth24plus: 4, 'depth24plus-stencil8': 4, depth32float: 4 }, count = (kind, o, n) => { T.bytes += n; T.kinds[kind] += n; const gone = o.destroy; o.destroy = function () { if (n) { T.bytes -= n; T.kinds[kind] -= n; n = 0; } return gone.call(this); }; return o; };
  const tex = GPUDevice.prototype.createTexture, buf = GPUDevice.prototype.createBuffer;
  GPUDevice.prototype.createTexture = function (d) { const [w, h = 1, n = 1] = Array.isArray(d.size) ? d.size : [d.size.width, d.size.height, d.size.depthOrArrayLayers]; let sum = 0; for (let m = 0; m < (d.mipLevelCount ?? 1); m++) sum += Math.max(1, w >> m) * Math.max(1, h >> m) * n; return count('textures', tex.call(this, d), sum * (deep[d.format] ?? 4) * (d.sampleCount ?? 1)); };
  GPUDevice.prototype.createBuffer = function (d) { return count('buffers', buf.call(this, d), d.size); };
};
const page = path.resolve(arg('page', 'out/source.html'));
/** The game without one part, open and at its title. */
async function opened(name, part, file = page) {
  const patch = (at, raw) => { if (!/^\/games\//.test(at)) return null; let text = raw.toString('utf8'); const put = (from, to) => { if (text.split(from).length !== 2) throw new Error(`${name}: not in the page once: ${from.trim().slice(0, 90)}`); text = text.replace(from, () => to); }; for (const [now, to, was] of TAGS) { const from = was && text.includes(was) ? was : now; put(from, to(from)); } for (const [from, to] of part.swap ?? []) put(from, to); put('window.pitwall = game;', '{ window.pitwall = game; Object.assign(game, { __three: __webgpu, __tsl }); }'); return text; };
  const server = await serve({ pages: { game: file }, patch }), P = PROFILES.budget, { browser, context, mark } = await open({ ...P, slow: 1 }, { cores: arg('cores', '16-23') });
  try {
    const p = await context.newPage(), errors = []; p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await p.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: P.hw, memory: P.memory, platform: P.platform })};window.__cut=${JSON.stringify(part.cut ?? [])};window.__cool=${!!arg('icd')};${readFileSync(new URL('probe.js', import.meta.url), 'utf8')}`); await p.addInitScript(STAMPS);
    await p.goto(`http://localhost:${server.port}/games/game.html?inspect&lang=en&graphics=${mode}`);
    await p.waitForFunction(() => window.boot?.failed || window.__bench.shown && !window.pitwall?.rest, null, { timeout: 600000 });
    if (await p.evaluate(() => window.boot.failed)) throw new Error(name + ': the game failed ' + errors[0]);
    return { p, browser, server, context, mark, errors, close: async () => { await browser.close(); server.close(); } };
  } catch (e) { await browser.close(); server.close(); throw e; }
}
const race = (p, part, camera) => p.evaluate(([id, camera, px]) => { const g = pitwall; globalThis.__torqueGraphics.ratio = (w, h) => Math.sqrt(px / (w * h)); g.view.resize(); g.enter((g.makeEvent ?? g.event)({ id }), g.title); g.world.auto = true; g.count = 0; g.view.cameraMode = camera; }, [arg('event', 'drive'), camera, pixels * (part.pixels ?? 1)]);
/** Frames only when they're asked for, and no demo film while it waits its turn. */
const still = (p) => p.evaluate(async () => { pitwall.films.idle = () => false; await new Promise((r) => setTimeout(r, 500)); await pitwall.view.r.setAnimationLoop(null); window.__clock = 1e6; pitwall.last = window.__clock; });
async function pictures(name, part) {
  const { p, errors, close } = await opened(name, part);
  try {
    await still(p); if (part.run) await p.evaluate(`(${part.run})()`); mkdirSync(shots, { recursive: true });
    if (process.argv.includes('--bare')) await p.addStyleTag({ content: 'body * { visibility: hidden !important } #game { visibility: visible !important }' });
    for (const camera of arg('cameras', 'chase,cockpit').split(',')) {
      await race(p, part, camera); if (part.run) await p.evaluate(`(${part.run})()`);
      for (const at of spots) {
        await p.evaluate(async ([at, camera]) => { const g = pitwall, T = __stamps; for (; g.world.time < at;) g.advance(1 / 60); g.view.cameraMode = camera; g.view.rig.reset(); g.world.over = false; for (let i = 0; i < 12; i++) { g.last = window.__clock; window.__clock += 1000 / 60; g.idle = window.__clock; g.tick(window.__clock); await T.device?.queue.onSubmittedWorkDone(); } }, [at, camera]);
        await p.screenshot({ path: path.join(shots, `${name.replace(/[^a-z0-9]+/g, '-')}-${camera}-${at}.jpg`), type: 'jpeg', quality: 88 });
      }
    }
    console.log(name, 'done', errors[0] ?? '');
  } finally { await close(); }
}
async function reading(name, part) {
  const { p, context, mark, errors, close } = await opened(name, part);
  try {
    const cdp = await context.newCDPSession(p); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.collectGarbage');
    const title = await p.evaluate(() => ({ ...__stamps.kinds }));
    await still(p);
    if (part.run) await p.evaluate(`(${part.run})()`);
    const cams = {};
    for (const camera of arg('cameras', 'chase,cockpit').split(',')) {
      const all = [];
      await race(p, part, camera);
      if (part.run) await p.evaluate(`(${part.run})()`);
      for (const at of spots) {
        all.push(await p.evaluate(async ([at, camera]) => {
          const g = pitwall, T = __stamps, r = g.view.r, step = () => { g.last = window.__clock; window.__clock += 1000 / 60; g.idle = window.__clock; g.tick(window.__clock); }, done = () => (T.device ? T.device.queue.onSubmittedWorkDone() : Promise.resolve());
          for (; g.world.time < at;) g.advance(1 / 60); g.view.cameraMode = camera; g.view.rig.reset();
          for (let i = 0; i < 24; i++) { step(); await done(); await T.heat(); }
          // Every other frame draws the mirrors, so an even number of them.
          const gpu = []; let tris = 0, draws = 0; const n = 20; for (let i = 0; i < n; i++) { T.on = true; r.info.reset(); step(); T.on = false; tris += r.info.render.triangles; draws += r.info.render.drawCalls; await done(); gpu.push(await T.read()); await T.heat(); }
          const mid = (a) => { const b = a.sort((x, y) => x - y).slice(Math.floor(a.length * 0.2), Math.ceil(a.length * 0.8)); return b.reduce((x, y) => x + y, 0) / b.length; }, two = (a) => (mid(a.filter((_, i) => i % 4 < 2)) + mid(a.filter((_, i) => i % 4 > 1))) / 2;
          return { gpu: two(gpu), tris: tris / n, draws: draws / n };
        }, [at, camera]));
        // The page's own thread: the time it was on a core, whatever else this computer is doing.
        const before = pageThread(mark).ran, frames = 48; await p.evaluate(async (frames) => { const g = pitwall, T = __stamps; for (let i = 0; i < frames; i++) { g.last = window.__clock; window.__clock += 1000 / 60; g.idle = window.__clock; g.tick(window.__clock); if (i % 6 === 5 && T.device) await T.device.queue.onSubmittedWorkDone(); } }, frames);
        all.at(-1).cpu = (pageThread(mark).ran - before) / frames;
        if (shots) { mkdirSync(shots, { recursive: true }); await p.screenshot({ path: path.join(shots, `${name.replace(/[^a-z0-9]+/g, '-')}-${camera}-${at}.jpg`), type: 'jpeg', quality: 88 }); }
      }
      cams[camera] = Object.fromEntries(['gpu', 'cpu', 'tris', 'draws'].map((k) => [k, all.reduce((n, a) => n + a[k], 0) / all.length])); cams[camera].cpu *= 2.6; cams[camera].each = all.map((a) => [+a.gpu.toFixed(3), Math.round(a.tris / 1000)]);
    }
    await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    return { name, mode, ...cams, heap: Math.round(m.JSHeapUsedSize / 1e6), title, race: await p.evaluate(() => ({ ...__stamps.kinds })), census: await p.evaluate(() => globalThis.__census), errors };
  } finally { await close(); }
}
/** Two games open at once on the same cores and the same chip, eight frames each in turn: whatever else this computer does hits both alike. */
async function versus() {
  // Or this game against another build of it.
  const plain = await opened('as it is', {}, path.resolve(arg('against', page))); await still(plain.p);
  const middle = (a) => { const b = [...a].sort((x, y) => x - y), k = b.length >> 1; return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2; }, mean = (l) => l.reduce((n, x) => n + x, 0) / l.length;
  const frames = (g) => g.p.evaluate(async () => {
    const g = pitwall, T = __stamps, info = g.view.r.info, cpu = [], gpu = []; let tris = 0, draws = 0;
    for (let i = 0; i < 8; i++) { T.on = true; info.reset(); const t = performance.now(); g.last = window.__clock; window.__clock += 1000 / 60; g.idle = window.__clock; g.tick(window.__clock); cpu.push(performance.now() - t); T.on = false; tris += info.render.triangles / 8; draws += info.render.drawCalls / 8; await T.device?.queue.onSubmittedWorkDone(); gpu.push(await T.read?.() ?? 0); await T.heat?.(); }
    // The mirrors are drawn every other frame, or every fourth: the mean of the calmer half of each kind.
    const calm = (a) => [0, 1, 2, 3].map((k) => Math.min(a[k], a[k + 4])).reduce((x, y) => x + y) / 4; return { cpu: calm(cpu) * 2.6, gpu: calm(gpu), tris: tris / 1000, draws };
  });
  // Each copy of the game has a few percent of its own, wherever it lies in the chip's memory: the unchanged one comes round again and again.
  const list = Object.keys(PARTS).filter((n) => !only || only.some((o) => n.includes(o))).flatMap((n, i) => i && i % 6 === 0 ? ['as it is', n] : [n]); if (list.length > 6) list.push('as it is');
  for (const name of list) {
    const part = PARTS[name]; let other;
    try {
      other = await opened(name, part); await still(other.p); if (part.run) await other.p.evaluate(`(${part.run})()`); const out = {};
      for (const camera of arg('cameras', 'chase,cockpit').split(',')) {
        for (const [g, q] of [[plain, {}], [other, part]]) { await race(g.p, q, camera); if (q.run) await g.p.evaluate(`(${q.run})()`); }
        // The browser compiles what has run for a while: both get their run-up first.
        for (const g of [plain, other]) await g.p.evaluate(async () => { const g = pitwall, T = __stamps; for (let i = 0; i < 200; i++) { g.last = window.__clock; window.__clock += 1000 / 60; g.idle = window.__clock; g.tick(window.__clock); if (i % 5 === 4) await T.device?.queue.onSubmittedWorkDone(); } });
        const all = [];
        for (const at of spots) {
          for (const g of [plain, other]) { await g.p.evaluate(([at, camera]) => { const g = pitwall; for (; g.world.time < at;) g.advance(1 / 60); g.view.cameraMode = camera; g.view.rig.reset(); }, [at, camera]); await frames(g); await frames(g); }
          const a = [], b = []; for (let k = 0; k < +arg('rounds', 6); k++) if (k % 2) { b.push(await frames(other)); a.push(await frames(plain)); } else { a.push(await frames(plain)); b.push(await frames(other)); }
          all.push(Object.fromEntries(['cpu', 'gpu', 'tris', 'draws'].map((k) => [k, { was: middle(a.map((x) => x[k])), now: middle(b.map((x) => x[k])), share: middle(a.map((x, i) => b[i][k] / x[k])) - 1 }])));
        }
        out[camera] = Object.fromEntries(['cpu', 'gpu', 'tris', 'draws'].map((k) => [k, { was: +mean(all.map((x) => x[k].was)).toFixed(3), now: +mean(all.map((x) => x[k].now)).toFixed(3), share: +mean(all.map((x) => x[k].share)).toFixed(4), each: all.map((x) => +x[k].share.toFixed(3)) }]));
      }
      const pc = (x) => `${(x.share * 100).toFixed(0)}%`; console.log(`${name.padEnd(30)} ` + Object.entries(out).map(([c, o]) => `${c}: chip ${o.gpu.was.toFixed(3)} > ${o.gpu.now.toFixed(3)} ms (${pc(o.gpu)}), page ${o.cpu.was.toFixed(1)} > ${o.cpu.now.toFixed(1)} ms (${pc(o.cpu)}), triangles ${Math.round(o.tris.was)}k > ${Math.round(o.tris.now)}k, draws ${Math.round(o.draws.was)} > ${Math.round(o.draws.now)}`).join(' | ') + (other.errors.length ? ' ERRORS ' + other.errors[0] : ''));
      if (arg('out')) appendFileSync(arg('out'), JSON.stringify({ name, mode, event: arg('event', 'drive'), ...out }) + '\n');
    } catch (e) { console.log(name, 'FAILED', String(e).slice(0, 300)); } finally { await other?.close(); }
  }
  await plain.close();
}
if (process.argv.includes('--pictures')) { const list = Object.keys(PARTS).filter((n) => !only || only.some((o) => n.includes(o))); await Promise.all([0, 1, 2].map(async (k) => { for (const name of list.filter((_, i) => i % 3 === k)) try { await pictures(name, PARTS[name]); } catch (e) { console.log(name, 'FAILED', String(e).slice(0, 300)); } })); process.exit(0); }
if (process.argv.includes('--versus')) { await versus(); process.exit(0); }
let base; const names = Object.keys(PARTS).filter((n) => !only || only.some((o) => n.includes(o)));
const say = (r) => { const d = (k, cam, f = 1, u = '') => { const now = r[cam]?.[k], was = base[cam]?.[k]; return now === undefined ? '' : `${(now / f).toFixed(k === 'tris' ? 0 : 2)}${u} (${((now / was - 1) * 100).toFixed(0)}%)`; }; console.log(`${r.name.padEnd(30)} ` + ['chase', 'cockpit'].filter((c) => r[c]).map((c) => `${c}: chip ${d('gpu', c)} ms, page ${d('cpu', c)} ms, ${d('tris', c, 1000, 'k')} triangles, ${Math.round(r[c].draws)} draws`).join(' | ') + ` | heap ${r.heap} MB, graphics memory ${Math.round((r.race.textures + r.race.buffers) / 1e6)} MB${r.errors.length ? ' ERRORS ' + r.errors[0] : ''}`); };
// The card's clock wanders: the game as it is comes round again after every five, and each reading is held against its nearest.
let since = 0; for (const name of ['as it is', ...names.filter((n) => n !== 'as it is')]) {
  if (since === 5) { const again = await reading('as it is', {}); for (const c of ['chase', 'cockpit']) if (again[c]) base[c].gpu = again[c].gpu, base[c].cpu = again[c].cpu; since = 0; console.log(`   (as it is, again: ${again.chase?.gpu.toFixed(3)} / ${again.cockpit?.gpu.toFixed(3)} ms)`); }
  try { const r = await reading(name, PARTS[name]); base ??= structuredClone(r); say(r); since++; if (arg('out')) appendFileSync(arg('out'), JSON.stringify({ ...r, base: { chase: base.chase, cockpit: base.cockpit } }) + '\n'); if (name === 'as it is') console.log('   triangles built: ' + Object.entries(r.census).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${Math.round(n / 1000)}k`).join(', ')); } catch (e) { console.log(name, 'FAILED', String(e).slice(0, 300)); }
}

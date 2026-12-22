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

const args = process.argv.slice(2);
const all = (k) => args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : []));
const one = (k, d) => all(k)[0] ?? d;
const pages = Object.fromEntries(all('page').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), path.resolve(p.slice(i + 1))]; }));
const profile = one('profile', 'phone');
const dir = one('dir', 'results/looks');
// [what to race, seconds in, camera, look behind]
export const SCENES = {
  title: { menu: 'title' },
  club: { menu: 'club' },
  lift: { menu: 'clubLift' },
  table: { menu: 'clubTable' },
  sweep: { event: { id: 'drive' }, count: -4, seconds: 0, camera: 'chase' },
  grid: { event: { id: 'drive' }, count: -1, seconds: 0, camera: 'chase' },
  chase: { event: { id: 'drive' }, seconds: 6, camera: 'chase' },
  chase2: { event: { id: 'drive' }, seconds: 24, camera: 'chase' },
  chase3: { event: { id: 'drive' }, seconds: 55, camera: 'chase' },
  cockpit: { event: { id: 'drive' }, seconds: 9, camera: 'cockpit' },
  cockpit2: { event: { id: 'drive' }, seconds: 40, camera: 'cockpit' },
  bonnet: { event: { id: 'drive' }, seconds: 12, camera: 'bonnet' },
  bumper: { event: { id: 'drive' }, seconds: 14, camera: 'bumper' },
  rear: { event: { id: 'drive' }, seconds: 10, camera: 'chase', rear: true },
  wet: { event: { id: 'drive', model: 'brina', weather: 'wet', light: 'dusk' }, seconds: 15, camera: 'chase' },
  wetcockpit: { event: { id: 'drive', model: 'vela', weather: 'wet', light: 'night' }, seconds: 12, camera: 'cockpit' },
  ridge: { event: { id: 'custom', route: 'ridge', grid: 12, laps: 2, model: 'miro', light: 'sunset', weather: 'clear' }, seconds: 12, camera: 'chase' },
  ridgecockpit: { event: { id: 'custom', route: 'ridge', grid: 6, laps: 2, model: 'leto', light: 'noon', weather: 'damp' }, seconds: 20, camera: 'cockpit' },
  pits: { event: { id: 'drive', service: true }, seconds: 3, camera: 'chase', box: true },
  boxstop: { event: { id: 'drive', service: true }, seconds: 7.5, camera: 'chase', box: true },
  stand: { event: { id: 'drive' }, seconds: 2, camera: 'chase', from: [-9, 7.6, -2, -14, 7.8, -20] },
  people: { event: { id: 'drive' }, seconds: 2, camera: 'chase', from: [150, 7.4, 6, 170, 6.8, 16] },
  ...Object.fromEntries(['pedals', 'lever', 'gauges', 'blades', 'steering', 'signals'].map((id) => ['near' + id, { menu: 'club', part: id }])),
  inside: { menu: 'club', bay: 'inside' },
  // The films, a moment of each shot.
  ...Object.fromEntries([['doors', 1.2], ['doors', 6.5], ['launch', 2.2], ['launch', 6.5], ['school', 2], ['school', 6], ['ridge', 4], ['squall', 3], ['squall', 6.5], ['service', 3.2], ['service', 6.5], ['duel', 2], ['duel', 5.5], ['return', 2], ['return', 5.2]].map(([id, at]) => [`film-${id}-${at}`, { film: id, at }])),
  // Every car, from behind and from its seat.
  ...Object.fromEntries(['leto', 'miro', 'vela', 'brina', 'sera'].flatMap((model) => ['chase', 'cockpit'].map((camera) => [`${model}-${camera}`, { event: { id: 'custom', route: 'coast', grid: 4, laps: 2, model, light: 'noon', weather: 'clear' }, seconds: 7, camera }]))),
  inbox: { event: { id: 'drive', service: true }, camera: 'chase', box: true, until: 2.2 },
  inboxcockpit: { event: { id: 'drive', service: true }, camera: 'cockpit', box: true, until: 4 },
  yard: { event: { id: 'custom', route: 'yard', grid: 4, laps: 3, model: 'leto', light: 'noon', weather: 'clear' }, seconds: 6, camera: 'chase' },
  reverse: { event: { id: 'custom', route: 'coast', reverse: true, grid: 6, laps: 2, model: 'vela', light: 'dusk', weather: 'clear' }, seconds: 9, camera: 'chase' },
  night: { event: { id: 'custom', route: 'ridge', grid: 6, laps: 2, model: 'brina', light: 'night', weather: 'wet' }, seconds: 10, camera: 'chase' },
  lesson: { call: 'school', seconds: 4 },
  split2: { call: 'split', seats: 2, seconds: 6 },
  split4: { call: 'split', seats: 4, seconds: 6 },
  photogarage: { call: 'photogarage' },
  photorace: { event: { id: 'drive' }, seconds: 8, camera: 'chase', then: 'photo' },
};
const scenes = one('scenes', 'title,club,lift,table,sweep,chase,chase2,cockpit,bonnet,bumper,rear,wet,wetcockpit,ridge,ridgecockpit').split(',');
mkdirSync(dir, { recursive: true });
// The original keeps its event() to itself.
const patch = (at, raw) => (/^\/games\//.test(at) && raw.includes('window.pitwall = game;') ? raw.toString('utf8').replace('window.pitwall = game;', '{ window.pitwall = game; game.event = event; }') : null);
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
  await p.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 1200));
    await pitwall.view.r.setAnimationLoop(null);
    window.__clock = 1e6;
    pitwall.last = window.__clock;
  });
  for (const id of scenes) {
    const s = SCENES[id];
    const data = await p.evaluate(async (s) => {
      const g = pitwall, clock = (n) => { for (let i = 0; i < n; i++) { g.last = window.__clock; window.__clock += 1000 / 60; g.idle = window.__clock; g.tick(window.__clock); } };
      const settle = () => new Promise((r) => setTimeout(r, 60));
      window.__reseed();
      g.time = 100;
      const real = (ms) => new Promise((r) => setTimeout(r, ms));
      if (g.films.run) g.films.stop();
      if (g.photo.frame && g.phase === 'photo') g.photo.close?.();
      if (s.film) {
        g.title(); clock(20); await settle();
        g.films.start(s.film, false);
        for (let i = 0; i < 1500 && g.films.run && g.films.run.last < s.at; i++) { clock(1); if (i % 12 === 11) await real(4); }
        await real(150);
      } else if (s.call) {
        if (s.call === 'school') g.school.start(0);
        if (s.call === 'photogarage') { g.club(); clock(30); g.photo.new(); }
        if (s.call === 'split') { g.local.open(); g.local.seats = ['keys1', 'keys2', 'touch1', 'touch2'].slice(0, s.seats).map((id) => ({ id, team: 0 })); g.local.start(); }
        if (g.world && s.call !== 'photogarage') g.world.auto = true;
        for (let i = 0; i < (s.seconds ?? 1.5) * 60; i++) { if (g.count < 0) g.count = 0; clock(1); if (i % 30 === 29) await settle(); }
      } else if (s.menu) {
        g.store.leave?.();
        g[s.menu]();
        if (s.part) { g.view.garage.focus('closeup', true); g.view.garage.inspection = { id: s.part, zoom: 1, seconds: 1.2 }; }
        if (s.bay) g.view.garage.focus(s.bay, true);
        for (let i = 0; i < 4; i++) { clock(40); if (s.part) g.view.garage.inspection = { id: s.part, zoom: 1, seconds: 1.2 }; await settle(); }
      } else {
        const event = g.event(s.event);
        g.enter(event, g.title);
        g.world.auto = true;
        g.count = s.count ?? 0;
        // Move the race on without drawing it, then draw the last second so the camera settles as it does in play.
        g.view.cameraMode = s.camera;
        if (s.seconds > 1) { const n = Math.round((s.seconds - 1) * 60); for (let i = 0; i < n; i++) g.advance(1 / 60); }
        if (s.box) g.dev.service?.();
        if (s.until) for (let i = 0; i < 9000 && !(g.world.cars[0].service.state === 'box' && g.world.cars[0].service.elapsed >= s.until - 1); i++) g.advance(1 / 60);
        g.view.cameraMode = s.camera;
        g.view.rig.reset();
        if (s.rear) g.input.keys.add('KeyB'); else g.input.keys.delete('KeyB');
        for (let i = 0; i < 4; i++) { if (s.count !== undefined) { g.count = s.count; g.acc = 0; } clock(15); await settle(); }
      }
      if (s.then === 'photo') { g.pause(); clock(4); g.photo.atPause(); for (let i = 0; i < 6; i++) { clock(20); await settle(); } }
      if (s.count !== undefined) g.count = s.count;
      clock(1);
      if (s.from) { const [x, y, z, tx, ty, tz] = s.from; g.view.frame(g.world, 0, g.timeline, 0, { direct: (cam) => { cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.fov = 52; } }); }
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

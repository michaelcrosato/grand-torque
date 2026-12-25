#!/usr/bin/env node
/**
 * rivals.mjs — do the rivals keep going, whoever they share the road with? Runs whole races through the game's own
 * simulation, in Node and without drawing them (about a second each), and counts pile-ups, cars held up and knocks.
 *
 *   node bench/rivals.mjs [--sets 1] [--jobs 8] [--only wrongway,ridge] [--worst] [--src src/game]
 *
 * One set is 13 races (the career's five and eight others) with each kind of player: one who looks where they're going, one
 * who doesn't, a beginner who hits everything, somebody crawling, parked on the grid, standing across the road in a bend,
 * ramming, or driving the wrong way; and races without a player. Then 480 cars are left standing anywhere, at any angle.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beside } from './beside.mjs';

const arg = (name, or) => { const i = process.argv.indexOf('--' + name); return i < 0 ? or : process.argv[i + 1]; };
/** The simulation by itself: its files joined as the build joins them, with three.js's own curve. */
async function simulation(src) {
  const wanted = /^0(01|0[3-9]|1[1-9]|2[01]|3[4-7]|4[89]|5[01])[a-z]?_/, dir = mkdtempSync(path.join(tmpdir(), 'grand-torque-sim-'));
  const three = path.join(process.env.HUB || beside('52in1'), 'lib/vendor/three/0.180.0/build/three.module.js');
  const code = readdirSync(src).filter((f) => wanted.test(f)).sort().map((f) => readFileSync(path.join(src, f), 'utf8')).join('');
  writeFileSync(`${dir}/sim.mjs`, `import * as __webgpu from ${JSON.stringify(three)};\n${code}\nexport { event, makeWorld, step, neutral, DT, angle, clamp, wrap, guided };\n`);
  try { return await import(`${dir}/sim.mjs`); } finally { rmSync(dir, { recursive: true, force: true }); }
}
const PLAYERS = ['nobody', 'fair', 'blind', 'novice', 'crawler', 'parked', 'across', 'rammer', 'wrongway'];
function races(sets) {
  const list = [], add = (spec) => { for (const player of PLAYERS) list.push({ player, spec }); };
  for (const seed of [788127, 11, 222, 3333, 44444, 5, 66, 777].slice(0, sets)) {
    for (const id of ['drive', 'quay', 'ridge', 'final1', 'final2']) add({ id, seed });
    for (const [route, reverse, grid, weather, start, model] of [['coast', false, 8, 'clear', 'standing', 'leto'], ['coast', true, 12, 'wet', 'standing', 'sera'], ['ridge', false, 12, 'wet', 'rolling', 'brina'], ['ridge', true, 8, 'clear', 'standing', 'miro'],
      ['coast', false, 12, 'shower', 'rolling', 'vela'], ['yard', false, 6, 'clear', 'standing', 'leto'], ['yard', true, 4, 'wet', 'standing', 'leto'], ['ridge', true, 12, 'shower', 'standing', 'vela']]) add({ id: 'custom', route, reverse, grid, weather, start, model, laps: route === 'yard' ? 4 : 2, light: 'noon', seed });
  }
  return list;
}
const label = ({ player, spec: s }) => `${player} ${s.id === 'custom' ? `${s.route}${s.reverse ? '-r' : ''} ${s.grid} ${s.weather} ${s.start} ${s.model}` : s.id} #${s.seed}`;

/** Somebody at the wheel: what they do at each step. */
function hands(kind, g, w, rnd) {
  const { neutral, angle, clamp } = g, r = w.track, me = w.cars[0], yard = r.id === 'yard', line = () => r.at(me.s + 8 + me.speed * 0.4).line;
  let still = 0, hold = 0, until = 0, noise = 0, mode = 0, side = 0, passing = 0;
  const steer = (lane, top, share = 0.78) => {
    const at = r.pos(me.s + (yard ? 3.5 : 6) + me.speed * 0.42, lane), cmd = neutral(), most = Math.min(top, share * Math.min(...[0, 8, 18, 32, 48].map((a) => Math.sqrt(r.nearest(me.s + a).limit ** 2 + 8 * a))));
    cmd.steer = clamp(angle(Math.atan2(at.z - me.z, at.x - me.x) - me.yaw) * 2.6 - me.yawRate * 0.12, -1, 1); cmd.gas = me.speed < most ? 0.9 : 0; cmd.brake = me.speed > most + 2 ? 0.6 : 0; return cmd;
  };
  // Whoever gets nowhere holds the reset key, as people do.
  const free = (cmd) => { still = me.speed < 0.7 && w.time > 6 ? still + g.DT : 0; if (still > 2.5) hold = w.time + 1; cmd.reset = w.time < hold; return cmd; };
  if (kind === 'blind') return () => free(steer(line(), 80, 0.93));
  if (kind === 'crawler') return () => free(steer(0.6, yard ? 5 : 9));
  if (kind === 'novice') return () => { if (w.time > until) { until = w.time + 0.4 + rnd() * 1.6; noise = (rnd() - 0.5) * 1.1; mode = rnd(); } const cmd = steer(noise * 6, 40, 1.05); cmd.steer = clamp(cmd.steer + noise * 0.55, -1, 1); if (mode > 0.93) { cmd.gas = 0; cmd.brake = 1; } if (mode < 0.05) cmd.hand = true; return free(cmd); };
  if (kind === 'fair') return () => {
    if (w.time > until) { until = w.time + 0.8 + rnd() * 2; noise = (rnd() - 0.5) * 1.6; }
    const lim = me.p.half - 1.4, near = w.cars.filter((o) => o !== me && o.active && !o.shield).map((o) => ({ s: g.wrap(o.s - me.s, r.L), d: o.d, v: o.vx * o.p.fx + o.vz * o.p.fz })).filter((o) => o.s > -6 && o.s < 45);
    let want = clamp(line() * 0.8 + noise, -lim, lim), slow = Infinity;
    for (const o of near) { const gap = o.s - 4.6; if (gap <= 0 || Math.abs(o.d - me.d) > 2.3 || me.speed < o.v - 1 || gap > 6 + (me.speed - o.v) * 2.2) continue; slow = Math.min(slow, Math.sqrt(Math.max(0, o.v * o.v + 8 * Math.max(0, gap - 2)))); if (w.time > passing) { side = [o.d - 2.6, o.d + 2.6].filter((d) => Math.abs(d) < lim + 0.3 && !near.some((q) => q !== o && Math.abs(q.d - d) < 2.2 && q.s < o.s + 8)).sort((a, b) => Math.abs(a - me.d) - Math.abs(b - me.d))[0] ?? 0; passing = w.time + 1.5; } }
    if (w.time < passing && side) want = side; for (const o of near) if (Math.abs(o.s) < 5) want = o.d > me.d ? Math.min(want, o.d - 2.4) : Math.max(want, o.d + 2.4);
    const cmd = steer(clamp(want, -lim, lim), 60, 0.8); if (me.speed > slow + 0.5) { cmd.gas = 0; cmd.brake = Math.min(1, (me.speed - slow) * 0.25); } return free(cmd);
  };
  // Stops sideways across the road in three places a lap, for 45 seconds each.
  if (kind === 'across') { let k = 0, since = -1; return () => { if (since < 0) { if (me.s < ([0.18, 0.52, 0.8][k % 3] + Math.floor(k / 3)) * r.L) return free(steer(0, 26)); since = w.time; } if (w.time - since > 45) { since = -1; k++; return neutral(); } const cmd = neutral(); cmd.hand = true; if (me.speed > 4) { cmd.steer = 1; cmd.brake = 0.5; } else cmd.brake = me.speed > 0.4 ? 1 : 0.2; return cmd; }; }
  if (kind === 'rammer') return () => { const near = w.cars.slice(1).map((o) => [g.wrap(o.s - me.s, r.L), o]).filter(([s]) => s > -2 && s < 60).sort((a, b) => a[0] - b[0])[0]?.[1]; if (!near) return free(steer(0, 34, 1)); const cmd = neutral(); cmd.steer = clamp(angle(Math.atan2(near.z - me.z, near.x - me.x) - me.yaw) * 2.6, -1, 1); cmd.gas = 1; return free(cmd); };
  if (kind === 'wrongway') return () => { if (w.time < 12) return steer(0, 24); const s = me.s - 6 - me.speed * 0.4, at = r.pos(s, r.at(s).line), e = angle(Math.atan2(at.z - me.z, at.x - me.x) - me.yaw), cmd = neutral(), top = Math.abs(e) > 1 ? 5 : 16; cmd.steer = clamp(e * 2.6 - me.yawRate * 0.12, -1, 1); cmd.gas = me.speed < top ? 0.8 : 0; cmd.brake = me.speed > top + 2 ? 0.6 : 0; return free(cmd); };
  return () => neutral();
}
function dice(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function race(g, job) {
  const { player, spec } = job, w = g.makeWorld(g.event(spec)); w.auto = player === 'nobody';
  const input = hands(player, g, w, dice(spec.seed)), rivals = w.cars.filter((c) => w.auto || c.entry.seat < 0), of = new Map(rivals.map((c) => [c.entry.id, { s: c.s, t: 0 }]));
  const out = { job, km: 0, rivals: rivals.length, done: 0, held: [], piles: [], knocks: 0, resets: 0, walls: 0 }; let pile = null;
  const at = (s) => Math.round(((s % w.track.L) + w.track.L) % w.track.L);
  // A race ends fourteen seconds after its player; here everybody gets to finish. Rivals keep to a slow player's pace, so give them time.
  for (let i = 0; w.time < 900 && !(rivals.every((c) => c.timing.finish >= 0)); i++) {
    g.step(w, [input()]); if (w.over) { w.over = false; w.grace = Infinity; }
    for (const e of w.events) { if (e.kind === 'contact') out.knocks++; if (of.has(e.actor)) { if (e.kind === 'reset') out.resets++; if (e.kind === 'rail') out.walls++; } } w.events.length = 0;
    if (i % 12) continue; const slow = [];
    for (const c of rivals) { const a = of.get(c.entry.id); if (c.timing.finish >= 0 || g.guided(c)) { a.s = c.s; a.t = w.time; continue; } if (c.speed < 2.5 && w.time > 3) slow.push(c); if (c.s > a.s + 6) { if (w.time - a.t > 3) out.held.push([+(w.time - a.t).toFixed(1), at(a.s)]); a.s = c.s; a.t = w.time; } }
    // Three or more standing within a stone's throw of each other is a pile-up.
    const big = Math.max(0, ...slow.map((c) => slow.filter((o) => Math.abs(g.wrap(o.s - c.s, w.track.L)) < 14).length));
    if (big > 2) pile ??= w.time; else { if (pile && w.time - pile > 4) out.piles.push(+(w.time - pile).toFixed(1)); pile = null; }
  }
  if (pile) out.piles.push(+(w.time - pile).toFixed(1));
  for (const c of rivals) { out.km += Math.max(0, c.s) / 1000; if (c.timing.finish >= 0) out.done++; else out.held.push([+(w.time - of.get(c.entry.id).t).toFixed(1), at(c.s)]); }
  return out;
}
/** A car left standing `d` metres from the middle of the road at `deg` degrees to it: seconds until it's under way. */
function standing(g, { route, reverse, model, seed }) {
  const rnd = dice(seed); for (let i = 0; i < 9; i++) rnd();
  const w = g.makeWorld(g.event({ id: 'custom', route, reverse, grid: 1, laps: 3, model, weather: 'clear', light: 'noon' })), c = w.cars[0], s = rnd() * w.track.L, p = w.track.at(s), b = w.track.bounds(p); w.auto = true; w.time = 5; w.tick = 600;
  const d = 1.1 - b.left + rnd() * (b.left + b.right - 2.2), at = w.track.pos(s, d); Object.assign(c, { x: at.x, z: at.z, yaw: p.yaw + (rnd() * 2 - 1) * Math.PI, s, d }); c.p = w.track.project(c.x, c.z, s); Object.assign(c.timing, { safe: s, credit: s, gateS: s });
  for (let i = 0; i < 3600; i++) { g.step(w, [g.neutral()]); w.events.length = 0; if (c.s > s + 6 && Math.abs(g.angle(c.yaw - c.p.yaw)) < 0.5) return w.time - 5; }
  return 30;
}

if (!isMainThread) {
  const g = await simulation(workerData.src);
  parentPort.on('message', (m) => { if (!m) process.exit(0); parentPort.postMessage({ i: m.i, r: m.job.seed === undefined ? race(g, m.job) : standing(g, m.job) }); });
  parentPort.postMessage({});
} else {
  const src = path.resolve(arg('src', path.join(import.meta.dirname, '../src/game'))), only = arg('only', '').split(',');
  const list = races(+arg('sets', 1)).filter((j) => only.every((o) => label(j).includes(o))), cars = [];
  for (let n = 0; n < 480; n++) cars.push({ route: ['coast', 'ridge', 'ridge', 'yard'][n % 4], reverse: n % 4 === 2, model: ['leto', 'vela', 'brina'][n % 3], seed: 1000 + n * 7919 });
  if (!list.length) { console.log('no race called ' + only.join(', ')); process.exit(1); }
  const jobs = [...list, ...cars], out = []; let next = 0;
  await Promise.all(Array.from({ length: +arg('jobs', 8) }, () => new Promise((done, fail) => { const k = new Worker(new URL(import.meta.url), { workerData: { src } }); k.on('error', fail); k.on('exit', done); k.on('message', (m) => { if (m.r !== undefined) out[m.i] = m.r; k.postMessage(next < jobs.length ? { i: next, job: jobs[next++] } : null); }); })));
  const rows = out.slice(0, list.length), times = out.slice(list.length).sort((a, b) => a - b), sum = (l, f) => l.reduce((n, r) => n + f(r), 0);
  const say = (name, l) => { const held = l.flatMap((r) => r.held.map((h) => h[0])), per = (f) => (100 * sum(l, f) / sum(l, (r) => r.km)).toFixed(1).padStart(5); console.log(`${name.padEnd(9)} ${String(l.length).padStart(3)} races, ${String(Math.round(sum(l, (r) => r.km))).padStart(5)} km: ${sum(l, (r) => r.piles.length)} pile-ups, ${sum(l, (r) => r.done)} of ${sum(l, (r) => r.rivals)} rivals finished, held up over 3 s ${String(held.length).padStart(3)} times (longest ${Math.max(0, ...held).toFixed(0)} s); per 100 km ${per((r) => r.knocks)} knocks, ${per((r) => r.walls)} walls, ${per((r) => r.resets)} put back`); };
  for (const kind of PLAYERS) { const l = rows.filter((r) => r.job.player === kind); if (l.length) say(kind, l); }
  say('all', rows);
  console.log(`left standing anywhere: half under way after ${times[times.length >> 1].toFixed(1)} s, 19 of 20 after ${times[Math.floor(times.length * 0.95)].toFixed(1)} s, all after ${times.at(-1).toFixed(1)} s`);
  if (process.argv.includes('--worst')) for (const r of rows.filter((r) => r.piles.length || r.done < r.rivals || r.held.some((h) => h[0] > 10))) console.log(`${label(r.job)}: finished ${r.done} of ${r.rivals}, piles ${r.piles.join(' ')}, held ${r.held.filter((h) => h[0] > 6).map(([t, s]) => `${t} s at ${s} m`).join(', ')}`);
  const bad = rows.filter((r) => r.piles.some((t) => t > 10) || r.done < r.rivals || r.held.some((h) => h[0] > 30)).length + (times.at(-1) >= 20);
  console.log(bad ? `${bad} wrong` : 'nobody left standing'); process.exit(bad ? 1 : 0);
}

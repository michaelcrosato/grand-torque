/**
 * rules.mjs — drives races and lessons through the game's own simulation, without drawing them, and checks its rules:
 * a line counts on the grass as on the road, walls and resets cost only time, and everyone gets to the flag.
 *   node bench/rules.mjs out/source.html
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from './server.mjs';
import { PROFILES, open } from './browser.mjs';
const patch = (at, raw) => (/^\/games\//.test(at) ? raw.toString('utf8').replace('window.pitwall = game;', '{ window.pitwall = game; Object.assign(game, { event, step, makeWorld, course, neutral, reset, tests_default, DT, angle, clamp }); }') : null);
const server = await serve({ pages: { game: path.resolve(process.argv[2] ?? 'out/source.html') }, patch });
const { browser, context } = await open(PROFILES.hd, { cores: '0-31' });
const p = await context.newPage(); let bad = 0;
p.on('pageerror', (e) => { bad++; console.log('page error', String(e).slice(0, 300)); });
await p.addInitScript(readFileSync(new URL('probe.js', import.meta.url), 'utf8'));
await p.goto(`http://localhost:${server.port}/games/game.html?inspect&lang=en&graphics=lite`);
await p.waitForFunction(() => window.boot?.failed || window.__bench.shown && !window.pitwall?.rest, null, { timeout: 90000 });
const results = await p.evaluate(async () => {
  const g = pitwall, { event, step, makeWorld, neutral, DT, angle, clamp } = g, out = [];
  /** A driver who holds the car `lane` metres from the middle of the road. */
  const drive = (w, lane, top) => { const c = w.cars[0], r = w.track, look = 6 + c.speed * 0.42, at = r.pos(c.s + look, lane(c)), cmd = neutral(); const e = angle(Math.atan2(at.z - c.z, at.x - c.x) - c.yaw); cmd.steer = clamp(e * 2.6 - c.yawRate * 0.12, -1, 1); const v = Math.min(top, 0.78 * Math.min(...[0, 8, 18, 32, 48].map((a) => Math.sqrt(r.nearest(c.s + a).limit ** 2 + 2 * 4 * a)))); cmd.gas = c.speed < v ? 0.8 : 0; cmd.brake = c.speed > v + 2 ? 0.6 : 0; return cmd; };
  const race = async (name, spec, input, check, most = 420, watch = null) => {
    const w = makeWorld(event(spec)), kinds = {}; if (!input) w.auto = true;
    let i = 0; for (; !w.over && w.time < most; i++) { step(w, [input ? input(w) : neutral()]); for (const e of w.events) if (e.actor === w.cars[0].entry.id) kinds[e.kind] = (kinds[e.kind] ?? 0) + 1; w.events.length = 0; if (watch && i % 12 === 0) watch(w); if (i % 6000 === 0) await new Promise((r) => setTimeout(r, 0)); }
    const a = w.cars[0].timing, said = check(w, a, kinds); out.push([said === true ? 'ok  ' : 'BAD ', name, said === true ? '' : said, `over ${w.over} at ${w.time.toFixed(1)} s, lap ${a.lap}, place ${a.rank}, clean ${a.clean}, laps ${a.laps.map((l) => l.time.toFixed(1) + (l.legal ? '' : '!')).join(' ')}, penalty ${a.penalty}, off ${a.off.toFixed(1)}, ${JSON.stringify(kinds)}`].join(' '));
  };
  const all = (...tests) => { const bad = tests.filter(([ok]) => !ok).map(([, why]) => why); return bad.length ? 'FAILED: ' + bad.join(', ') : true; };
  // Eight cars that all drive themselves: a race ends soon after its winner, so what counts is that nobody was held up for long.
  for (const [route, reverse, weather, grid] of [['coast', false, 'clear', 8], ['coast', true, 'wet', 8], ['ridge', false, 'wet', 10], ['ridge', true, 'clear', 10]]) {
    const at = new Map(), held = new Map();
    const watch = (w) => { for (const c of w.cars) { const m = at.get(c) ?? { s: c.s, t: 0 }; if (c.s > m.s + 6 || c.timing.finish >= 0 || !['out', 'request'].includes(c.service.state)) at.set(c, { s: c.s, t: w.time }); else { at.set(c, m); held.set(c, Math.max(held.get(c) ?? 0, w.time - m.t)); } } };
    await race(`${grid} cars, ${route}${reverse ? ' reversed' : ''}, ${weather}`, { id: 'custom', route, reverse, grid, laps: 3, model: 'leto', weather, light: 'noon' }, null, (w) => {
      const first = Math.max(...w.cars.map((c) => c.s)), last = Math.min(...w.cars.map((c) => c.s)), worst = Math.max(...held.values());
      return all([w.over, 'never ended'], [last > first * 0.35, `the last car got ${Math.round(last)} of ${Math.round(first)} m`], [worst < 26, `a car stood still for ${worst.toFixed(0)} s`]);
    }, 900, watch);
  }
  const grass = (c) => (c.p.half + 1.7);
  for (const side of [1, -1]) await race(`two laps on the grass, ${side > 0 ? 'right' : 'left'}`, { id: 'custom', route: 'ridge', grid: 1, laps: 2, model: 'brina', weather: 'clear', light: 'noon' }, (w) => drive(w, (c) => side * grass(c), 22), (w, a, k) => all([a.finish >= 0, 'no finish'], [a.laps.length === 2 && a.laps.every((l) => l.legal), 'laps not counted'], [a.penalty === 0, 'penalty'], [a.clean, 'not clean'], [!k.cut, 'cut'], [Number.isFinite(a.best), 'no best']));
  let resets = 0; await race('reset three times', { id: 'custom', route: 'coast', grid: 1, laps: 1, model: 'leto', weather: 'clear', light: 'noon' }, (w) => { const c = drive(w, () => 0, 30), t = w.time % 14; c.reset = w.time < 44 && t > 12 && t < 13.2; return c; }, (w, a, k) => all([a.finish >= 0, 'no finish'], [k.reset === 3, `${k.reset} resets`], [a.penalty === 0, 'penalty'], [Math.abs(a.finish - a.laps[0]?.end) < 1e-6, 'time added'], [a.laps[0]?.legal, 'lap lost'], [a.clean, 'not clean']));
  // Scrapes along the barrier, and holds the reset key whenever that has stopped it.
  let stood = 0; await race('along the wall', { id: 'custom', route: 'ridge', grid: 1, laps: 1, model: 'leto', weather: 'clear', light: 'noon' }, (w) => { const c = drive(w, (c) => 1 - c.p.left, 18); stood = w.cars[0].speed < 0.6 && w.time > 4 ? stood + DT : w.cars[0].reset > 0 ? stood : 0; c.reset = stood > 1.5; return c; }, (w, a, k) => all([k.rail > 0, 'never touched it'], [a.finish >= 0, 'no finish'], [a.laps[0]?.legal, 'lap lost'], [a.clean, 'not clean']));
  await race('time trial on the grass', { id: 'trial', route: 'ridge', model: 'leto', weather: 'clear', light: 'noon' }, (w) => drive(w, (c) => grass(c), 24), (w, a) => all([a.laps.length >= 2, 'laps missing'], [a.laps.every((l) => l.legal), 'laps not counted'], [Number.isFinite(a.best), 'no best']), 420);
  // Lessons: off the road and back on is not the end of one.
  for (const t of g.tests_default) { const w = makeWorld(event({ id: 'test', goal: t.id, stock: true })); let k = 0; for (; !w.over && k < 120 * 40; k++) { const s = w.cars[0].s; step(w, [t.id === 'box' ? { ...drive(w, () => 0, 60), gas: 0, brake: s > 24 ? 1 : 0 } : drive(w, (c) => (['summit', 'launch', 'apex'].includes(t.id) && w.time > 2 && w.time < 4.5 ? c.p.half + 0.9 : 0), 60)]); w.events.length = 0; } const j = w.goal; const fair = !['track', 'lane'].includes(j.reason); out.push(`${fair ? 'ok  ' : 'BAD '} lesson ${t.id}: ${j.won ? 'won' : 'not won'}, ${j.reason}, ${j.time.toFixed(1)} s`); }
  return out;
});
for (const r of results) { console.log(r); if (r.startsWith('BAD')) bad++; }
console.log(bad ? `${bad} wrong` : 'all as they should be');
await browser.close(); server.close(); process.exit(bad ? 1 : 0);

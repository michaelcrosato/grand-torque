/**
 * wearer.mjs — a visit with a headset on by somebody who does anything at any moment, without a headset or a browser
 * (bare-headset.mjs says how): points and pulls wherever, squeezes, pushes sticks, lays controllers down, swaps them, uses
 * bare hands, turns round, opens the headset's menu, takes it off and puts it on, while the first race loads too. In
 * between, with both controllers in hand again, the visit has to go on: lights on, one room, a board that answers or a
 * race that moves. Fails on that, on anything thrown, a visit that ends by itself, and a race paused by nobody.
 *   node bench/wearer.mjs [out/source.html] [--wearers 3] [--from 1] [--seconds 50] [--only 7] [--say]
 * The same number throws the same dice, but how far a computer gets between two of them differs. --only runs one alone.
 */
import { spawn } from 'node:child_process';
import v8 from 'node:v8';
import vm from 'node:vm';

const args = process.argv.slice(2), one = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const file = args[0] && !args[0].startsWith('--') ? args[0] : 'out/source.html', seed = +one('only', 0), seconds = +one('seconds', 50), say = args.includes('--say');

if (!seed) {
  let bad = 0;
  await Promise.all(Array.from({ length: +one('wearers', 3) }, (_, n) => new Promise((done) => {
    const k = spawn(process.execPath, [import.meta.filename, file, '--only', +one('from', 1) + n, '--seconds', seconds, ...say ? ['--say'] : []], { stdio: ['ignore', 'pipe', 'ignore'] });
    let said = ''; k.stdout.on('data', (b) => said += b); k.on('exit', (code, signal) => { if (code !== 0) bad++; console.log(said.trim() + (signal ? `\nBAD  stopped: ${signal}` : '')); done(); });
  })));
  console.log(bad ? `${bad} visits went wrong` : 'the visits go on, whatever they do'); process.exit(bad ? 1 : 0);
}

const { wear } = await import('./bare-headset.mjs');
v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc');
const dice = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const rnd = dice(seed * 7919), pick = (a) => a[Math.floor(rnd() * a.length)], maybe = (p) => rnd() < p, between = (a, b) => a + rnd() * (b - a), began = performance.now(), log = [];
/** `reason`: until when a pause has one. */
let k, bad = 0, leaving = false, reason = 0; const why = (ms = 900) => { reason = performance.now() + ms; };
const note = (s) => { log.push(`${((performance.now() - began) / 1000).toFixed(1)} ${s}`); if (say) console.log('     ' + log.at(-1)); };
const fault = (s) => { bad++; console.log(`BAD  ${seed}: ${s} ${JSON.stringify(k ? k.state() : {})}\n     after: ${log.slice(-12).join(' | ')}`); if (bad > 6) process.exit(1); };
const early = maybe(0.6), later = between(0, 2500);
k = await wear(file, { layers: maybe(0.5), offer: maybe(0.3), lang: pick(['en', 'en', 'de', 'ar', 'ja']), before(G) {
  G.Math.random = dice(seed + 5);
  const wait = setInterval(() => {
    const v = G.pitwall?.vr; if (!v?.ready || !v.supported) return; clearInterval(wait);
    const { leave } = v; v.leave = () => { leaving = true; note('leaves VR'); leave(); };
    if (early) setTimeout(() => v.enter(), later);
  }, 5);
} });
const { X, sleep } = k, g = pitwall, v = g.vr, hands = X.controllers, sides = ['left', 'right'];
// The game's seconds go four times as fast as ours.
X.auto = false; let time = performance.now(), last = time;
(function beat() { const now = performance.now(); if (X.now && X.now.visibilityState !== 'hidden') { time += Math.min(95, (now - last) * 4); X.now.draw(time); } last = now; setTimeout(beat, 1000 / 72); })();
const { pause } = g; g.pause = function (...a) { if (this.phase === 'live' && performance.now() > reason) fault('paused by nobody'); return pause.apply(this, a); };
const moving = () => v.loading || v.here !== v.wanted, door = async () => { for (let i = 0; i < 400 && !v.active; i++) { if (g.phase === 'vrpage') g.menu.choices.find((c) => c.key === 'enterVR')?.run(); else v.enter(); await sleep(25); } if (!v.active) fault('no way back in'); };
const until = async (test, ms, what) => { const t = performance.now(); while (!test()) { if (performance.now() - t > ms) { fault('waited for ' + what); return false; } await sleep(10); } return true; };
const lines = () => [v.menu.list, v.menu.sheet].filter((b) => b.mesh.visible).flatMap((b) => b.zones.map((z) => [b, z])), named = (z) => z.row === undefined ? 'back' : g.menu.choices[z.row]?.key;
const point = () => { const all = lines(), side = maybe(0.8) ? 'right' : 'left'; if (!all.length || !v.here) return null; const [b, z] = pick(all); k.aim(b, z.x + z.w * between(0.1, 0.9), z.y + z.h * between(0.2, 0.8), side); return [side, named(z)]; };
const look = (p, deg) => { X.head.p = p; X.head.q = [0, Math.sin(deg / 2), 0, Math.cos(deg / 2)]; };

/** What somebody does, and how often. */
const acts = {
  press: [14, async () => { const at = point(); if (!at) return; await sleep(40); if (at[1] === 'leaveVR' && maybe(0.7)) return; note(`${g.menu.name}: ${at[1]}`); await k.press(at[0], 'trigger', 25); }],
  tap: [2, async () => { const at = point(); if (!at || at[1] === 'leaveVR' || !X.now || !hands[at[0]].source) return; note('taps ' + at[1]); for (const kind of ['selectstart', 'select', 'selectend']) X.now.fire(kind, at[0]); }],
  wave: [3, async () => { const h = hands[pick(sides)], a = between(-3, 3), b = between(-1.5, 1.5); h.p = [between(-1, 1), between(0, 2), between(-1, 1)]; h.q = [Math.sin(b / 2) * Math.cos(a / 2), Math.cos(b / 2) * Math.sin(a / 2), 0, Math.cos(b / 2) * Math.cos(a / 2)]; }],
  button: [6, async () => { const side = pick(sides), b = pick(['trigger', 'squeeze', 'a', 'a', 'b', 'stick']); if (g.menu.panel && g.menu.current?.key === 'leaveVR') return; if (b === 'b') why(); note(`${side} ${b}`); await k.press(side, b, pick([15, 40, 120, 700])); why(200); }],
  hold: [6, async () => { const side = pick(sides), b = pick(['trigger', 'trigger', 'squeeze', 'a']); note(`holds ${side} ${b}`); k.hold(side, b, pick([0, 0.3, 1, 1])); }],
  let: [3, async () => { note('lets go'); for (const s of sides) for (const b of ['trigger', 'squeeze', 'a']) k.hold(s, b, 0); }],
  stick: [5, async () => { const side = pick(sides); k.stick(side, pick([0, -1, 1, between(-1, 1)]), pick([0, -1, 1, between(-1, 1)])); await sleep(pick([20, 100, 500])); if (maybe(0.7)) k.stick(side, 0, 0); }],
  wheel: [3, async () => { if (v.here) for (const [s, z] of [['left', -0.17], ['right', 0.17]]) k.place(s, [z + between(-0.1, 0.1), -0.45 + between(-0.15, 0.15), -0.25]); }],
  asleep: [2, async () => { const h = hands[pick(sides)]; h.connected = maybe(0.4); note(`${h.side} ${h.connected ? 'awake' : 'asleep'}`); }],
  unseen: [2, async () => { const h = hands[pick(sides)]; h.tracked = maybe(0.5); h.guess = maybe(0.3); }],
  bare: [2, async () => { const kind = pick([false, false, true, 'plain']); note('hands: ' + (kind || 'controllers')); for (const s of sides) if (maybe(0.8)) hands[s].hand = kind; }],
  swap: [1, async () => { note('swaps them'); const { left: l, right: r } = hands; [l.side, r.side] = [r.side, l.side]; l.source = r.source = null; }],
  menu: [2, async () => { if (!X.now) return; why(1500); const to = pick(['hidden', 'visible-blurred']); note(to); X.now.show(to); await sleep(pick([5, 100, 600])); X.now?.show('visible'); why(600); }],
  turn: [2, async () => { look([between(-0.4, 0.4), between(1.1, 1.8), between(-0.4, 0.4)], between(-1, 1)); }],
  recentre: [1, async () => { if (!X.now?.local) return; note('recentres'); look([between(-1, 1), between(0.8, 1.9), between(-1, 1)], between(-3, 3)); X.recenter(); }],
  lost: [1, async () => { why(3000); note('out of sight'); X.lost = true; await sleep(pick([30, 300, 900])); X.lost = false; why(800); }],
  off: [1.2, async () => { if (!X.now) return; why(4000); note('takes it off'); X.slowSet = pick([0, 0, 40, 250]); await X.now.end().catch(() => {}); await sleep(pick([0, 5, 60, 400])); if (maybe(0.15)) { X.refuse = 'NotAllowedError'; if (g.phase === 'vrpage') g.menu.choices[0].run(); else v.enter(); await sleep(60); X.refuse = null; } await door(); X.slowSet = 0; why(1500); note('and on'); }],
  race: [1.2, async () => { if (moving() || !v.active) return; const spec = { id: 'custom', route: pick(['coast', 'ridge', 'yard']), reverse: maybe(0.4), grid: pick([1, 2, 4, 8, 12]), laps: pick([1, 2, 4]), model: pick(Object.keys(g.profile.cars)), weather: pick(['clear', 'damp', 'wet', 'shower']), light: pick(['morning', 'noon', 'sunset', 'dusk', 'night']) }; why(1500); note('race ' + Object.values(spec).join(' ')); g.enter(g.makeEvent(spec), g.title); }],
  lesson: [0.8, async () => { if (moving() || !v.active) return; const n = Math.floor(rnd() * 9); why(1500); note('lesson ' + n); g.title(); g.school.start(n); }],
  pit: [1.5, async () => { if (g.phase === 'live') { note('pit call'); await k.press('left', 'x', 30); } }],
  auto: [2, async () => { g.world.auto = maybe(0.7); }],
  drive: [1.5, async () => { if (g.phase !== 'live' || moving()) return; v.waiting = false; g.world.auto = true; const n = pick([300, 2000, 12000]); note(`drives for ${Math.round(n / 60)} s`); for (let i = 0; i < n && g.phase === 'live'; i++) { g.advance(1 / 60); if (i % 200 === 199) await sleep(0); } v.quiet = performance.now() + 100; }],
  rest: [6, async () => { await sleep(pick([10, 60, 250])); }],
};
const total = Object.values(acts).reduce((n, [often]) => n + often, 0), next = () => { let r = rnd() * total; for (const [name, [often, act]] of Object.entries(acts)) if ((r -= often) < 0) return [name, act]; return ['rest', acts.rest[1]]; };

/** With the headset on, both controllers in hand and nothing pressed: does it all still work? */
async function works() {
  why(2000); X.lost = false;
  for (const s of sides) { const h = hands[s]; if (h.side !== s) { h.side = s; h.source = null; } Object.assign(h, { connected: true, tracked: true, guess: false, hand: false, p: [s === 'left' ? -0.2 : 0.2, 1.2, 0], q: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] }); for (const b of h.buttons) Object.assign(b, { value: 0, pressed: false }); h.axes.fill(0); }
  if (X.now && X.now.visibilityState !== 'visible') X.now.show('visible');
  if (!v.active) { if (!leaving) fault('the visit ended by itself'); await door(); why(2000); } leaving = false;
  if (!await until(() => v.active && !moving() && v.shade === 0, 45000, 'the lights')) return; await sleep(120);
  if (v.menu.root.parent !== v.here.seat) fault('the boards stand in another room'); if (![v.here.head.x, v.here.origin.position.x, v.here.origin.quaternion.w].every(Number.isFinite)) fault('nowhere');
  if (g.phase === 'live') {
    if (v.waiting) { await k.press('right', 'trigger', 40); await sleep(80); if (v.waiting) fault('the grid waits for ever'); }
    const was = g.count + g.world.time; await sleep(400); if (g.phase === 'live' && g.count + g.world.time <= was) fault('the race stands still');
    if (g.phase === 'live' && maybe(0.5)) { why(); await k.press('right', 'b', 40); await sleep(100); if (g.phase === 'live') fault('B does not pause'); if (g.menu.name === 'paused') { await k.press('right', 'b', 40); await sleep(200); if (g.phase === 'pause') fault('B does not go on'); } }
    return;
  }
  if (!v.menu.open || !v.menu.list.mesh.visible) return fault('no board'); if (v.menu.plate) return; if (!lines().length) return fault('a board with nothing to press');
  const z = v.menu.list.zones.find((o) => o.row !== undefined && !g.menu.choices[o.row].disabled);
  if (z) { await until(() => performance.now() > v.quiet, 2000, 'an answer'); for (const s of sides) k.aim(v.menu.list, z.x + 60, z.y + 20, s); await sleep(250); const now = v.menu.list.zones.find((o) => o.row === z.row); if (now && Math.abs(now.y - z.y) < 1 && g.menu.current?.key !== named(z)) fault(`pointing at ${named(z)} chooses ${g.menu.current?.key}`); }
}

if (early) await until(() => v.active, 20000, 'the way in'); else await k.enter();
why(3000); const from = performance.now(); let n = 0, most = 0;
while (performance.now() - from < seconds * 1000) {
  const [name, act] = next(); n++;
  try { if (v.active || name === 'off') await act(); else await sleep(10); } catch (e) { fault('threw ' + String(e.stack).split('\n').slice(0, 4).join(' ')); }
  for (const s of [...k.page.said.splice(0), ...k.complaints]) if (!/VR did not start (NotAllowedError: no|InvalidStateError: ended)/.test(s)) fault(s); k.complaints.clear(); for (const s of k.unknown) fault('no line ' + s); k.unknown.clear();
  if (boot.failed) { fault('the game stopped'); break; }
  if (!v.active && !v.pending) { if (!leaving) fault('the visit ended by itself'); await sleep(50); why(3000); await door(); leaving = false; }
  if (n % 25 === 0) await works();
  if (n % 100 === 0) { gc(); const { bytes, count } = k.gl.__ledger; most = Math.max(most, (bytes.texture + bytes.renderbuffer + bytes.buffer) / 1e6); if (most > 400 || count.texture > 400) fault(`${most.toFixed(0)} MB and ${count.texture} textures on the graphics chip`); }
}
await works(); console.log(`${bad ? 'BAD ' : 'ok  '} ${seed}: ${n} things done in ${X.requests} visits and ${X.pictures} pictures; at most ${most.toFixed(0)} MB on the graphics chip`); process.exit(bad ? 1 : 0);

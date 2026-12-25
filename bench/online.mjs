#!/usr/bin/env node
/**
 * online.mjs — do rounds on 52in1 end the same for everybody, whatever the line between them does? Plays them in Node, on
 * a clock of its own: 52in1's own hub (round.js, bridge.js), its client in every page and the game's round code, with
 * drivers at the wheel and nothing drawn. The dice give each round its mode, players, computers and network (late, lost,
 * doubled and overtaken messages), and what goes wrong: silences, hidden pages, pages that hang, players who leave or
 * load the page again. The same seed is the same round.
 *
 *   node bench/online.mjs [--rounds 90] [--from 1] [--jobs 3] [--only ghost,versus] [--whole] [--against ../older] [--say]
 *
 * Fails on: an exception, a result never told or told twice, places or times that differ from the host's, a car that's no
 * number, or one shown far from where it is though nothing's wrong with the line. --whole: rounds go on to their finish,
 * not for a minute (ten times as long). --against: another checkout; some of the players have its code. --say: every round.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { beside } from './beside.mjs';

const args = process.argv.slice(2), one = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const HUB = process.env.HUB || beside('52in1'), first = +one('from', 1), rounds = +one('rounds', 90), jobs = +one('jobs', 3), share = +one('share', -1);

if (share < 0) {
  let bad = 0;
  await Promise.all(Array.from({ length: jobs }, (_, n) => new Promise((done) => { const k = spawn(process.execPath, [import.meta.filename, ...args, '--share', n], { stdio: 'inherit' }); k.on('exit', (code) => { if (code !== 0) bad++; done(); }); })));
  console.log(bad ? 'some rounds went wrong' : `${rounds} rounds, all as they should be`); process.exit(bad ? 1 : 0);
}

const { createRound, limitFor } = await import(pathToFileURL(path.join(HUB, 'lib/hub/round.js'))), { createBridge } = await import(pathToFileURL(path.join(HUB, 'lib/hub/bridge.js')));
/** The page whose turn it is: the round code sees its clock and its timers. */
const page = globalThis.__page = { now: 0, hidden: false, timeout: null, clear: null };
/** A checkout's round code, its files joined as the build joins them, and its client. */
async function game(root) {
  const src = path.join(root, 'src/game'), wanted = /^(0(01|0[3-9]|1[1-9]|2[014]|3[4-7]|4[89]|5[01])|24[2-6])[a-z]?_/, dir = mkdtempSync(path.join(tmpdir(), 'grand-torque-online-'));
  const code = readdirSync(src).filter((f) => wanted.test(f)).sort().map((f) => readFileSync(path.join(src, f), 'utf8')).join('');
  writeFileSync(`${dir}/round.mjs`, `import * as __webgpu from ${JSON.stringify(path.join(HUB, 'lib/vendor/three/0.180.0/build/three.module.js'))};\nconst __page = globalThis.__page, performance = { now: () => __page.now }, document = { get hidden() { return __page.hidden; } }, window = { setTimeout: (f, ms) => __page.timeout(f, ms) }, clearTimeout = (i) => __page.clear(i);\n${code}\nexport { Round, neutral, DT, angle, clamp };\n`);
  try { return { ...await import(`${dir}/round.mjs`), client: readFileSync(path.join(root, 'src/page/session.js'), 'utf8') }; } finally { rmSync(dir, { recursive: true, force: true }); }
}
const own = await game(path.join(import.meta.dirname, '..')), other = one('against') ? await game(path.resolve(one('against'))) : null;
const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** What's to come, by the moment it's due: a heap. */
class Clock {
  now = 1000; #all = []; #n = 0;
  at(when, f) { const e = { when: Math.max(this.now, when), n: ++this.#n, f }, a = this.#all; let i = a.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (Clock.first(a[p], e)) break; a[i] = a[p]; i = p; } a[i] = e; return e; }
  static first(a, b) { return a.when < b.when || a.when === b.when && a.n < b.n; }
  next() { const a = this.#all, top = a[0], e = a.pop(); if (!top) return false; if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && Clock.first(a[c + 1], a[c])) c++; if (Clock.first(e, a[c])) break; a[i] = a[c]; i = c; } a[i] = e; } if (!top.off) { this.now = Math.max(this.now, top.when); top.f(); } return true; }
}
/** A page's thread: busy while it works, a hidden one's timers once a second, and nothing at all while it hangs. */
class Page {
  busy = 0; hangs = 0; hidden = false; gone = false; #timers = new Set();
  constructor(clock) { this.clock = clock; }
  run(f) {
    const { clock } = this, free = Math.max(this.busy, this.hangs); if (this.gone) return; if (free > clock.now) return void clock.at(free, () => this.run(f));
    Object.assign(page, { now: clock.now, hidden: this.hidden, timeout: this.timeout, clear: this.clear }); f(); this.busy = page.now;
  }
  timeout = (f, ms) => { const t = { due: this.clock.now + Math.max(0.2, ms || 0), f }; this.#set(t); return t; };
  clear = (t) => { if (t) { t.done = t.e.off = true; this.#timers.delete(t); } };
  #set(t) { this.#timers.add(t); t.e = this.clock.at(this.hidden ? Math.ceil(t.due / 1000) * 1000 : t.due, () => this.run(() => { if (!t.done) { this.clear(t); t.f(); } })); }
  hide(on) { this.hidden = on; if (!on) for (const t of [...this.#timers]) { t.e.off = true; this.#set(t); } }
}

/** Somebody at the wheel. */
function driver({ neutral, angle, clamp, DT }, r, kind, rnd) {
  const { w } = r; let still = 0, hold = 0, until = 0, noise = 0;
  return () => {
    const me = r.home, t = w.track; if (!me || kind === 'idle' && w.time > 20 && w.time < 45) return neutral();
    if (w.time > until) { until = w.time + 0.5 + rnd() * 2; noise = (rnd() - 0.5) * (kind === 'wild' ? 2.5 : 1); }
    const ahead = me.s + 6 + me.speed * 0.42, lim = me.p.half - 1.4, at = t.pos(ahead, clamp(t.at(ahead).line * 0.8 + noise * 2, -lim, lim)), cmd = neutral();
    const top = Math.min(kind === 'slow' ? 17 : 90, (kind === 'wild' ? 1.05 : 0.85) * Math.min(...[0, 8, 18, 32, 48].map((a) => Math.sqrt(t.nearest(me.s + a).limit ** 2 + 8 * a))));
    cmd.steer = clamp(angle(Math.atan2(at.z - me.z, at.x - me.x) - me.yaw) * 2.6 - me.yawRate * 0.12, -1, 1); cmd.gas = me.speed < top ? 0.9 : 0; cmd.brake = me.speed > top + 2 ? 0.6 : 0;
    // Whoever gets nowhere holds the reset key, as people do.
    still = me.speed < 0.7 && w.time > 6 ? still + DT : 0; if (still > 2) hold = w.time + 1.2; cmd.reset = w.time < hold;
    if (kind === 'wild') { if (rnd() < 0.002) cmd.shift = rnd() < 0.5 ? 1 : -1; if (rnd() < 0.0012) cmd.pit = 1 + Math.floor(rnd() * 5); if (rnd() < 0.0002) hold = w.time + 1.2; cmd.hand = noise > 1.2; }
    return cmd;
  };
}

async function play(seed) {
  const rnd = dice(seed * 7919 + 13), pick = (a) => a[Math.floor(rnd() * a.length)], between = (a, b) => a + rnd() * (b - a), clock = new Clock(), faults = [];
  const mode = pick(one('only', 'versus,versus,co-op,co-op,ghost,ghost,parallel,moments').split(',')), shared = mode === 'versus' || mode === 'co-op', where = shared ? 'shared-world' : mode, count = shared || mode === 'ghost' ? 2 + Math.floor(rnd() * 3) : 1 + Math.floor(rnd() * 4);
  const limitMs = mode === 'moments' ? 32000 : args.includes('--whole') ? limitFor(shared ? 5 : 3) : between(8000, 75000), rough = pick([0, 1, 1, 2]);
  const line = { lost: [0, 0.03, 0.12][rough], late: pick(rough ? [10, 40, 90, 180, 300] : [10, 40, 90]), more: pick(rough ? [0, 10, 40, 150] : [0, 10]), twice: rough ? pick([0, 0.05, 0.3]) : 0 };
  const keys = Array.from({ length: count }, (_, i) => 'p' + i), lead = pick(keys), server = shared && rnd() < 0.1 ? 'server' : null, host = server ?? lead;
  let goAt = 0, record = null, ended = 0, ends = 0;
  const bad = (s) => { if (faults.length < 12) faults.push(`${goAt ? ((clock.now - goAt) / 1000).toFixed(1) : 'before'} s: ${s}`); };
  // ---- The line: whatever isn't sent the sure way may be lost, doubled or overtaken ----
  const hear = new Map(), queues = new Map(), cuts = [], calm = new Map(), trouble = (key, ms) => calm.set(key, Math.max(calm.get(key) ?? 0, clock.now + ms + 3000)), quiet = (...who) => who.every((k) => (calm.get(k) ?? 0) < clock.now);
  const send = (from, to, what, { reliable = true } = {}) => {
    const text = JSON.stringify(what), go = (at) => clock.at(at, () => hear.get(to)?.(from, JSON.parse(text))), lag = () => Math.max(0.5, line.late + (rnd() * 2 - 1) * line.more); if (from === to) return void go(clock.now);
    const cut = cuts.find(([a, b, k]) => clock.now >= a && clock.now < b && (k === from || k === to))?.[1] ?? 0;
    if (!reliable) { if (cut || rnd() < line.lost) return; go(clock.now + lag()); if (rnd() < line.twice) go(clock.now + lag() + rnd() * 60); return; }
    let at = Math.max(clock.now, cut) + lag(); while (rnd() < line.lost) at += 250 + 2 * line.late; at = Math.max(at, queues.get(from + to) ?? 0); queues.set(from + to, at); go(at);
  };
  const round = createRound({
    round: 1, players: keys.map((key, slot) => ({ key, name: key, slot })), hostKey: lead, mode: where, play: shared ? mode : null, seed: (rnd() * 4294967296) >>> 0, limitMs, gate: true, serverKey: server,
    moment: mode === 'moments' ? { id: pick(['launch', 'box', 'weave', 'apex', 'draft', 'pass', 'rain', 'summit', 'pulse']) } : null, clock: { now: () => clock.now, setTimeout: (f, ms) => clock.at(clock.now + ms, f), clearTimeout: (e) => { if (e) e.off = true; } },
    deliver: (key, m) => send(lead, key, { k: 'h', r: 1, m }), onStatus: (s) => { goAt = s.goAt ?? goAt; }, onEnd: (r) => { ends++; record = r; ended = clock.now; },
  });
  // ---- The players ----
  const seats = new Map(), all = [];
  const sit = (key, code = other && rnd() < 0.33 ? other : own) => {
    const thread = new Page(clock), n = all.length, kind = pick(['fair', 'fair', 'slow', 'wild', 'idle']), cost = pick([0.02, 0.05, 0.2, 0.6]), hop = 1000 / pick([30, 60, 90]), skew = between(-15, 15), load = between(200, 6000), told = { result: 0, finish: 0 }, heard = [];
    const seat = { key, code, thread, kind, told, heard, game: null }, root = { location: { search: '?aihub=1' }, performance: { now: () => page.now }, console: { warn() {} }, addEventListener: (_, f) => { seat.hear = f; } };
    const bridge = seat.bridge = createBridge({ key, round: 1, coordinator: lead, clock: { now: () => clock.now + skew }, net: { send: (to, e, o) => send(key, to, e, o) }, post: (m) => { const text = JSON.stringify(m.type === 'start' ? { ...m, posted: clock.now } : m); clock.at(clock.now + 0.3, () => thread.run(() => seat.hear?.({ source: root.parent, origin: 'http://hub', data: JSON.parse(text) }))); } });
    root.parent = { postMessage: (m) => { const text = JSON.stringify(m); clock.at(clock.now + 0.3, () => { if (!thread.gone) bridge.fromGame(JSON.parse(text)); }); } };
    hear.set(key, (from, e) => { if (key === lead && e.k === 'c') round.receive(from, e.m); else bridge.fromNet(from, e); });
    /** What this page shows now. */
    const look = (r, ms) => {
      for (const c of r.w.cars) {
        if (!c.active) continue; if (![c.now.x, c.now.y, c.now.z, c.now.yaw, c.speed, c.s, c.timing.credit].every(Number.isFinite)) { if (!seat.lost) bad(`${key}: car ${c.entry.id} is not a number`); seat.lost = true; continue; }
        const from = shared ? host : mode === 'ghost' && c !== r.home ? keys[c.entry.id] : null, there = from && from !== key && seats.get(from)?.game; if (!there || there.ended || ms < 4000 || !quiet(key, from)) continue;
        const real = shared ? there.w.cars.find((o) => o.entry.id === c.entry.id) : there.home; if (real.serial % 1024 !== c.now.serial % 1024) seat.jumped = clock.now;
        const off = Math.abs(real.s - c.s), fair = 14 + Math.max(real.speed, c.speed, 12) * (0.9 + (line.late * 2 + line.more) / 1000);
        if (off > fair && real.active && clock.now - (seat.jumped ?? 0) > 700 && clock.now - (seat.said ?? 0) > 5000) { seat.said = clock.now; if (code === own || !all.some((o) => o.again)) bad(`${key} shows car ${c.entry.id} ${off.toFixed(0)} m from where it is`); }
      }
    };
    clock.at(clock.now + load * 0.4, () => thread.run(() => {
      new Function('window', 'setTimeout', 'clearTimeout', 'Date', code.client)(root, thread.timeout, thread.clear, { now: () => page.now });
      const hub = root.AIHub; for (const k of ['result', 'finish']) { const f = hub[k]; hub[k] = (o) => { told[k]++; seat.says = o; return f(o); }; } hub.fail = (m) => bad(`${key} failed: ${m}`);
      hub.connect({ mode: ['parallel', 'ghost', 'shared-world', 'moments'], seats: [1, 4] }).then((info) => clock.at(clock.now + load * 0.6, () => thread.run(() => {
        if (!info) return bad(key + ' was not welcome'); const r = new code.Round(info.moment ? { ...info, moment: info.moment.id } : info, hub), hands = driver(code, r, kind, dice(seed * 31 + n * 7)); let last = 0;
        r.pointsLabel = 'Points'; r.timeLabel = 'Time'; r.onEvent = (e) => { if ((e.kind === 'lap' || e.kind === 'finish') && e.actor === info.me) heard.push(e.kind + e.value); }; r.read = () => { page.now += cost; return hands(); };
        const picture = () => { const ms = hub.time(); if (r.started && ms >= 0) { const dt = Math.min(0.1, Math.max(0.001, (clock.now - last) / 1000)); last = clock.now; for (const s of r.ghosts.values()) s.show(ms, dt); r.prediction?.correct(dt); look(r, ms); } next(); }, next = () => { if (!r.ended && !thread.gone) clock.at(Math.max(clock.now, thread.busy) + (thread.hidden ? 200 : hop), () => thread.hidden ? next() : thread.run(picture)); };
        r.attach(); r.ready(); seat.game = r; next();
      })));
    }));
    seats.set(key, seat); all.push(seat); return seat;
  };
  for (const key of server ? [...keys, server] : keys) sit(key);
  clock.at(clock.now + between(0, 6000), () => round.release());
  // ---- What goes wrong ----
  const mishap = () => {
    if (record) return; const seat = seats.get(pick([...seats.keys()])), { key, thread } = seat, what = rnd(), ms = pick([200, 600, 1500, 4000, 9000, 15000]), mayGo = key !== lead && key !== host && !seat.gone;
    if (goAt && clock.now > goAt && !seat.gone) {
      if (what < 0.35) { trouble(key, ms); cuts.push([clock.now, clock.now + ms, key]); }
      else if (what < 0.6) { trouble(key, ms + 2000); thread.hide(true); seat.bridge.visibility(true); clock.at(clock.now + ms, () => { thread.hide(false); if (!thread.gone) seat.bridge.visibility(false); }); }
      else if (what < 0.75) { trouble(key, ms / 2); thread.hangs = clock.now + ms / 3; }
      else if (what < 0.82 && mayGo) { thread.gone = seat.gone = true; hear.delete(key); clock.at(clock.now + between(100, 4000), () => round.leave(key, 'left')); }
      else if (mode === 'ghost' && mayGo && !seat.again && !seat.game?.terminal) { trouble(key, 16000); thread.gone = seat.gone = true; clock.at(clock.now + 500, () => { sit(key, seat.code).again = true; }); }
    }
    clock.at(clock.now + between(1500, rough === 2 ? 9000 : 25000), mishap);
  };
  if (rough) clock.at(clock.now + 4000, mishap);
  const most = clock.now + 90000 + limitMs; let going = true;
  // The client says who's there by a promise: until everybody has a game, promises get their turn.
  while (going && !(record && clock.now > ended + 18000) && clock.now < most) { try { going = clock.next(); } catch (e) { bad('threw ' + String(e.stack).split('\n').slice(0, 3).join(' ')); if (faults.length > 5) break; } if (all.some((s) => !s.game)) for (let i = 0; i < 3; i++) await null; }
  // ---- What everybody has seen ----
  if (!record) bad('the round never ended'); if (ends > 1) bad('the round ended twice'); if (record?.reason === 'no-result' && [host, lead].every((k) => (calm.get(k) ?? 0) < ended - 5500)) bad('nobody told the result');
  for (const { key, told, gone, game: r, heard, says } of all) {
    if (told.result > 1 || told.finish > 1) bad(`${key} told its result twice`); if (new Set(heard).size !== heard.length) bad(`${key} heard of a lap or its finish twice`);
    if (gone || !r) continue; const theirs = record?.results?.[keys.indexOf(key)], reached = Math.max(calm.get(key) ?? 0, calm.get(lead) ?? 0) < ended - 5500;
    if (record && !r.ended) bad(`${key} never heard the end`);
    if (record?.status === 'played' && !shared && reached && (!theirs || says?.time !== undefined && Math.abs(says.time - theirs.time) > 1)) bad(`${key} said ${JSON.stringify(says)}, the hub has ${JSON.stringify(theirs)}`);
    if (record?.status === 'played' && shared && key !== host && seats.get(host).code === own && reached) {
      const w = seats.get(host).game.w, places = (o) => o.order.filter((c) => c.active).map((c) => c.entry.id).join(), late = r.w.cars.filter((c) => c.active && w.over && Math.abs(c.timing.finish - w.cars.find((o) => o.entry.id === c.entry.id).timing.finish) > 0.01);
      if (w.over && places(r.w) !== places(w)) bad(`${key} has the places ${places(r.w)}, the host ${places(w)}`); if (late.length) bad(`${key} has another finish for ${late.map((c) => c.entry.id)}`);
    }
  }
  return { faults, text: `${mode} of ${count}, host ${host}, ${[...seats.values()].map((s) => (s.code === own ? '' : 'older ') + s.kind).join(', ')}; ${line.late}±${line.more} ms, ${line.lost * 100} % lost: ${record ? `${record.reason} after ${((ended - goAt) / 1000).toFixed(0)} s ${JSON.stringify(record.standings)}` : 'no end'}` };
}

let wrong = 0;
for (let seed = first; seed < first + rounds; seed++) {
  if (process.ppid === 1) process.exit(1); // Whoever started this is gone.
  if (seed % jobs !== share) continue; const { faults, text } = await play(seed); if (faults.length) wrong++;
  if (faults.length || args.includes('--say')) console.log([`${faults.length ? 'BAD ' : 'ok  '} ${seed}: ${text}`, ...faults.map((f) => '     ' + f)].join('\n'));
}
process.exit(wrong ? 1 : 0);

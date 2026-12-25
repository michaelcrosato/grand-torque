/**
 * monkey.mjs — somebody who tries everything, at random and at the worst moment: any choice in any menu by key, mouse, finger
 * or pad, races driven, left, finished and restarted, pads pulled out, the page turned, hidden and shown while something
 * loads or a question is open, a disk that's full or gone, a save from another tab, photos, films, split screen. After every
 * step it looks at what must always hold (see `look`). Needs no browser (bare.mjs says what it does need).
 *   node bench/monkey.mjs [out/source.html] [--seeds 1-4] [--seconds 45]    several players at once, about a minute
 *   node bench/monkey.mjs out/source.html --seed 7 [--steps 200] [--say]    one of them again, step by step
 *   node bench/monkey.mjs out/source.html --seed 7 --shrink                 which of its steps it takes to go wrong
 * --query graphics=full, --lang ar, --shape phone|desk, --career none|some|all, --start title|rain|film: otherwise the seed
 * chooses, all but the graphics (lite). --only 3,8-12: only these steps. --draw 0.2: how many of a step's last frames are
 * really drawn; all: every frame there is, slowly, to see whether a fault of the graphics is the game's own. --visits 2: then
 * the page is opened once more, with what the first visit left on the disk; --steps 80,20 is how far each goes. --often tab,resize: these far more often
 * than the rest (their names are in `doing`).
 * Time is the test's own and every step has its own dice, so a seed does the same again, also with steps left out.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import v8 from 'node:v8';
import { openPage, pictures } from './bare.mjs';

const args = process.argv.slice(2), one = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const file = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : 'out/source.html');
const spread = (text) => text.split(',').flatMap((s) => { const [a, b = a] = s.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
/** 3,8,9,10 as 3,8-10. */
const ranges = (list) => list.reduce((all, n) => { const last = all.at(-1); if (last && last[1] === n - 1) last[1] = n; else all.push([n, n]); return all; }, []).map(([a, b]) => a === b ? a : a + '-' + b).join();
const pass = ['query', 'lang', 'shape', 'career', 'start', 'draw', 'often'].flatMap((o) => one(o) ? ['--' + o, one(o)] : []);
/** A player of its own process, and what it said. */
const child = (more) => new Promise((done) => {
  const k = spawn(process.execPath, ['--expose-gc', '--max-semi-space-size=64', import.meta.filename, file, ...pass, ...more]);
  // Far over its time it isn't coming back: --seed and --say show the step it was at.
  const over = setTimeout(() => k.kill('SIGKILL'), 1000 * (Number(more[more.indexOf('--seconds') + 1]) * Number(one('visits', '1')) + 240));
  let said = ''; k.stdout.on('data', (b) => said += b); k.stderr.on('data', (b) => said += b);
  k.on('exit', (code, signal) => clearTimeout(over) ?? done({ code, said: (signal ? `BAD  ${more.join(' ')} was stopped: ${signal}\n` : '') + said.split('\n').filter((l) => l.trim() && !/index count of 0 is unusual|^Warning: max/.test(l)).join('\n') }));
});

if (args.includes('--shrink')) {
  // Steps are left out, half of them first, then ever fewer at a time, for as long as the same thing still goes wrong.
  const seed = one('seed', '1'), kind = (said) => /^BAD  (?:step \d+[^:]*: )?(.*)$/m.exec(said)?.[1].replace(/"[^"]*"|[\d.]+/g, '#').slice(0, 60);
  const first = await child(['--seed', seed, '--steps', one('steps', '400'), '--seconds', '600']), fault = kind(first.said);
  if (!fault) { console.log(first.said + '\nnothing goes wrong'); process.exit(0); }
  const all = one('only') ? spread(one('only')) : Array.from({ length: Number(/^BAD  step (\d+)/m.exec(first.said)?.[1] ?? one('steps', '400')) + 1 }, (_, i) => i);
  let steps = all, size = Math.ceil(steps.length / 2); const until = Date.now() + 1000 * Number(one('seconds', '600'));
  console.log(`${steps.length} steps to: ${fault}`);
  while (size && steps.length > 1 && Date.now() < until) {
    const cuts = []; for (let i = 0; i < steps.length - 1; i += size) cuts.push(steps.filter((_, j) => j < i || j >= i + size || j === steps.length - 1));
    let shorter; const jobs = cuts.reverse();
    while (jobs.length && !shorter && Date.now() < until) await Promise.all(jobs.splice(0, 3).map(async (c) => { const { said } = await child(['--seed', seed, '--only', ranges(c), '--seconds', '600']); if (kind(said) === fault && (!shorter || c.length < shorter.length)) shorter = c; }));
    if (shorter) { steps = shorter; size = Math.min(size, Math.ceil(steps.length / 2)); console.log(`${steps.length} steps do as well: --only ${ranges(steps)}`); } else size = size === 1 ? 0 : Math.ceil(size / 2);
  }
  console.log((await child(['--seed', seed, '--only', ranges(steps), '--seconds', '600'])).said); process.exit(1);
}
if (one('seed') === undefined) {
  const jobs = spread(one('seeds', '1-4')); let bad = 0;
  await Promise.all(Array.from({ length: Number(one('jobs', '4')) }, async () => { while (jobs.length) { const { code, said } = await child(['--seed', String(jobs.shift()), '--seconds', one('seconds', '45'), ...['steps', 'visits'].flatMap((o) => one(o) ? ['--' + o, one(o)] : [])]); if (code !== 0) bad++; console.log(said); } }));
  console.log(bad ? `${bad} of the players found something` : 'nobody could break it'); process.exit(bad ? 1 : 0);
}

// ---- One player ----
const visits = Number(one('visits', '1')), left = one('left') && v8.deserialize(readFileSync(one('left'))), visit = left ? left.visit + 1 : 1;
const seed = Number(one('seed')), sent = one('steps', '100000').split(',').map(Number), most = sent[visit - 1] ?? sent.at(-1), only = one('only') && new Set(spread(one('only'))), limit = 1000 * Number(one('seconds', '90')), within = 1000 * Number(one('within', '100000')), began = Date.now(), tell = args.includes('--say');
const dice = (a, b = 0) => { let s = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b); return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
let roll = dice(seed + (visit - 1) * 7919, 1e6);
const chance = (p) => roll() < p, any = (list) => list[Math.floor(roll() * list.length)], upTo = (n) => Math.floor(roll() * (n + 1)), from = (a, b) => a + roll() * (b - a);
const shape = one('shape') ?? any(['desk', 'desk', 'phone']), phone = shape === 'phone', career = one('career') ?? any(['none', 'some', 'some', 'all']), language = one('lang') ?? any(['en', 'en', 'de', 'ar', 'ja', 'th']), extras = chance(0.3), start = one('start') ?? any(['title', 'title', 'title', 'title', 'rain', 'film']);
let size = phone ? [270, 480] : [640, 360];

// ---- Time, frames and everything that's waited for are the test's own ----
const real = { turn: setImmediate, wait: setTimeout, now: performance.now.bind(performance) };
let quiet = true, now = 1000, nth = 0, timers = [], frames = new Map(), pending = 0, arrived = [], hidden = false, drawnAt;
const later = (f, ms = 0, ...more) => { const id = ++nth; timers.push({ id, at: now + Math.max(0, ms || 0), f: () => f(...more) }); return { id, ref() { return this; }, unref() { return this; }, [Symbol.toPrimitive]: () => id }; };
const never = (h) => { const id = Number(h); timers = timers.filter((t) => t.id !== id); };
const odd = /\bNaN\b|undefined|Infinity|\[object|\{\w+\}/, problems = [], warned = new Set(), unknown = new Set(), refused = [];
const thrown = (e) => refused.push('thrown: ' + String(e?.stack || e).slice(0, 700));
const guarded = (f, ...more) => { try { return f(...more); } catch (e) { thrown(e); } };
/** Answers from the graphics chip and the decoders come when they come: here always at the next turn, once they're all in. */
const answer = (promise) => { pending++; return new Promise((done, fail) => promise.then((v) => { arrived.push(() => done(v)); pending--; }, (e) => { arrived.push(() => fail(e)); pending--; })); };
async function turn() {
  await new Promise(real.turn);
  for (let n = 0; pending; n++) await new Promise(n < 50 ? real.turn : (next) => real.wait(next, 1));
  for (const f of arrived.splice(0)) f();
  const due = timers.filter((t) => t.at <= now).sort((a, b) => a.at - b.at || a.id - b.id);
  for (const t of due) if (timers.includes(t)) { if (!t.every) timers = timers.filter((x) => x !== t); else t.at = now + t.every; guarded(t.f); }
  await new Promise(real.turn);
}
/** One picture's time. A page nobody sees gets none. */
async function frame(ms = 1000 / 60) {
  now += ms;
  // After a new size something has to be drawn: the old pictures are gone.
  const c = globalThis.pitwall?.view.r.domElement, was = quiet, size = c && c.width + 'x' + c.height; if (size && size !== drawnAt && !hidden) { drawnAt = size; quiet = false; }
  if (!hidden) { const all = frames; frames = new Map(); for (const f of all.values()) guarded(f, now); }
  quiet = was; await turn();
}

// ---- What the page finds in its browser ----
const PROFILE = 'grand-tour-de-torque:v1:profile', kept = new Map();
let disk = 'fine', missed = true;
const full = () => { throw new DOMException('no room', 'QuotaExceededError'); }, gone = () => { throw new DOMException('not allowed', 'SecurityError'); };
const storage = { getItem: (k) => disk === 'gone' ? gone() : kept.get(k) ?? null, setItem: (k, v) => disk === 'fine' ? void (kept.set(k, String(v)), missed = missed && k !== PROFILE) : (missed = true, disk === 'full') ? full() : gone(), removeItem: (k) => disk === 'gone' ? gone() : void kept.delete(k) };
/** IndexedDB, as much of it as the game asks for. `cut()` is what a phone does to a page that's put away. */
const drawer = (() => {
  const all = new Map(); let open = [];
  return { all, cut() { for (const db of open) db.gone = true; open = []; }, deleteDatabase: (name) => (all.delete(name), {}), open(name) {
    if (disk === 'gone') gone();
    const r = {};
    later(() => {
      const fresh = !all.has(name), stores = all.get(name) ?? new Map(); let no = false;
      const db = r.result = { objectStoreNames: { contains: (s) => stores.has(s) }, createObjectStore: (s) => stores.set(s, new Map()), close() { db.gone = true; }, transaction(s, mode) {
        if (db.gone || !stores.has(s)) throw new DOMException('no connection', 'InvalidStateError');
        const rows = stores.get(s), tx = {}, bad = mode === 'readwrite' && disk !== 'fine', ask = (work) => { const q = {}; later(() => { if (bad) return q.onerror?.({}); q.result = work(); q.onsuccess?.({}); }); return q; };
        tx.objectStore = () => ({ get: (k) => ask(() => structuredClone(rows.get(k))), put(v, k) { const copy = structuredClone(v); return ask(() => rows.set(k, copy)); }, delete: (k) => ask(() => rows.delete(k)) });
        if (mode === 'readwrite') later(() => bad ? tx.onabort?.({}) : tx.oncomplete?.({}), 2);
        return tx;
      } };
      r.transaction = { abort: () => { no = true; } };
      if (fresh) { r.onupgradeneeded?.({}); if (no) return later(() => r.onerror?.({})); all.set(name, stores); }
      open.push(db); r.onsuccess?.({});
    });
    return r;
  } };
})();
/** Web Audio that only counts: what's started, what never stops, and what it would refuse. */
const heard = { live: new Set(), most: 0, loops: new Set(), says: 0 };
class Param { constructor(v) { this.value = v; } hit(v, t = 0, k = 0) { if (!Number.isFinite(v) || !(t >= 0) || !(k >= 0)) throw new TypeError(`a sound was given ${v} at ${t}`); this.value = v; return this; } setTargetAtTime(v, t, k) { return this.hit(v, t, k); } setValueAtTime(v, t) { return this.hit(v, t); } linearRampToValueAtTime(v, t) { return this.hit(v, t); } exponentialRampToValueAtTime(v, t) { return this.hit(v, t); } cancelScheduledValues() { return this; } }
class Node { constructor(ctx) { this.context = ctx; for (const k of ['gain', 'frequency', 'Q', 'pan', 'delayTime', 'playbackRate', 'detune']) this[k] = new Param(k === 'gain' ? 1 : 0); } connect(n) { return n; } disconnect() {} }
class Source extends Node { setPeriodicWave() {} start(t = 0) { if (!(t >= 0)) throw new RangeError('start ' + t); if (this.context.state === 'closed') throw new Error('a sound on a closed player'); heard.live.add(this); heard.most = Math.max(heard.most, heard.live.size); } stop(t = 0) { later(() => { if (heard.live.delete(this)) this.onended?.(); }, Math.max(0, t - this.context.currentTime) * 1000); } }
class OscillatorNode extends Source {} class AudioBufferSourceNode extends Source {}
class AudioContext extends EventTarget {
  state = 'suspended'; sampleRate = 44100; destination = new Node(this); get currentTime() { return now / 1000; }
  createGain() { return new Node(this); } createBiquadFilter() { return new Node(this); } createStereoPanner() { return new Node(this); } createDelay() { return new Node(this); } createWaveShaper() { return new Node(this); } createOscillator() { return new OscillatorNode(this); } createBufferSource() { return new AudioBufferSourceNode(this); } createPeriodicWave() { return {}; }
  createBuffer(n, length, sampleRate) { const d = new Float32Array(length); return { length, sampleRate, duration: length / sampleRate, numberOfChannels: n, getChannelData: () => d, copyToChannel() {} }; }
  async resume() { if (this.state === 'closed') throw new Error('closed'); this.state = 'running'; } async suspend() { this.state = 'suspended'; } async close() { this.state = 'closed'; }
}
const player = ({ context }) => {
  const volumes = {}, bus = {}, done = new Set();
  const sfx = (name, { volume = 1, loop = false } = {}) => { if (!Number.isFinite(volume)) throw new TypeError(`${name} at volume ${volume}`); const s = { name, set() {}, stop() { heard.loops.delete(s); } }; if (loop) heard.loops.add(s); return s; };
  const p = { cur: null, pos: 0, bus: (n) => bus[n] ??= new Node(context), define() {}, preload: async () => {}, prepare: async (song) => { await new Promise((next) => later(next, 900)); done.add(song); }, ready: (song) => done.has(song), async music(song) { p.cur = { song }; }, stop() { p.cur = null; }, sfx, async say() { heard.says++; await new Promise((next) => later(next, 60)); return { stop() {} }; }, volume(n, v) { if (v !== undefined) volumes[n] = v; return volumes[n] ?? 1; }, duck() {}, mute() {}, layer() {}, unlock: () => context.resume(), dispose() {} };
  return p;
};
const pads = [null, null, null, null], pulse = { playEffect: async () => 'complete', async reset() {} };
const makePad = (index, wheel = false) => chance(0.1) ? { index, connected: true, id: 'Old Joystick', mapping: '', axes: [0, 1], buttons: Array.from({ length: 4 }, () => ({ pressed: false, value: 0 })) } : ({ index, connected: true, id: wheel ? 'G29 Driving Force Racing Wheel' : any(['Xbox 360 Controller (045e)', 'DualSense Wireless Controller (054c)']), mapping: wheel ? '' : 'standard', axes: Array(wheel ? 6 : 4).fill(0), buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: pulse });

const down = new Set(), focused = () => document.activeElement ?? document.body; let under = null, finger = 10;
const listeners = { n: 0 }; let page, inside = 0;
/** Before the first menu there's a loading screen, and somebody who can't wait. */
let booting = true;
const boot0 = (async () => { while (booting) { await frame(16); await new Promise((next) => real.wait(next, 0)); if (globalThis.window?.boot && !hidden && chance(0.02) && globalThis.document?.body) guarded(() => any([() => press(any(['Enter', 'Escape', 'Space', 'ArrowDown'])), () => resize(), () => pointer('pointerdown', document.body), () => dispatchEvent(new Event('blur'))])()); } })();
console.warn = (...all) => { const s = all.map((x) => x?.stack || x).join(' '); if (!/THREE\.|index count of 0/.test(s)) refused.push('warned: ' + s.slice(0, 500)); else if (tell && !warned.has(s)) { warned.add(s); console.log('three.js: ' + s.slice(0, 300)); } };
console.error = (...all) => { refused.push('error: ' + all.map((x) => x?.stack || x).join(' ').slice(0, 700)); };
{
  const cars = Object.fromEntries(['leto', 'miro', 'vela', 'brina', 'sera'].map((m) => [m, { owned: true }]));
  if (career === 'all') kept.set(PROFILE, JSON.stringify({ version: 1, credits: 250000, tour: 4, complete: true, cars, selected: 'vela', settings: { hud: 1 }, points: [], medals: { launch: 3, box: 2, weave: 1, apex: 1, draft: 1, pass: 1, rain: 1, summit: 1, pulse: 1 }, season: [{ id: 'quay', model: 'leto', time: 201.5, place: 2 }, { id: 'ridge', model: 'sera', time: 260, place: 1 }] }));
  if (left) { kept.clear(); for (const [k, v] of left.kept) kept.set(k, v); for (const [k, v] of left.disk) drawer.all.set(k, v); }
  else if (career === 'some') kept.set(PROFILE, JSON.stringify({ version: 1, credits: 60000, tour: upTo(3), cars: { sera: { owned: true, parts: { gears: true } }, leto: { owned: true, starts: 1, lastPlace: 2, last: { id: 'quay', time: 201.5, best: 99.2, starting: { tyre: 'sport', final: 3.4, bias: 0.6 }, finish: 'sport', clean: true, earned: 900 } } }, selected: 'sera', medals: { launch: 2 }, season: [{ id: 'quay', model: 'leto', time: 201.5, place: 2 }], settings: { throttle: chance(0.5), assists: { auto: chance(0.5) } } }));
}
page = await openPage(file, { query: `${start === 'rain' ? 'first-race=rain&' : ''}inspect&lang=${language}&${one('query', 'graphics=lite')}`, width: size[0], height: size[1], dpr: /full/.test(one('query', '')) ? 0.4 : 1, touch: phone, before(w) {
  Object.assign(w, { requestAnimationFrame: (f) => { frames.set(++nth, f); return nth; }, cancelAnimationFrame: (i) => { frames.delete(i); }, setTimeout: later, clearTimeout: never, setInterval: (f, ms) => { const h = later(f, ms); timers.find((t) => t.id === h.id).every = ms; return h; }, clearInterval: never, AudioContext, OscillatorNode, AudioBufferSourceNode, AbortController: w.document.defaultView.AbortController, indexedDB: drawer, localStorage: storage });
  // A clock that goes on by itself, very slowly: whatever gives itself so many milliseconds gets to an end.
  performance.now = () => now += 0.05;
  Math.random = dice(seed, 2e6);
  let lib; Object.defineProperty(w, 'MyGameAudio', { configurable: true, get: () => lib, set(v) { lib = { ...v, createPlayer: player }; } });
  if (extras) w.AIHubSettings = Object.assign(w.document.createElement('i'), { music: 1, effects: 1, mic: true, dualsense: { connected: true, lightbar: true, triggers: true, motion: true, touchpad: true, speaker: true, aim: false, accel: { x: 0, y: 1, z: 0 }, gyro: { x: 0, y: 0, z: 0 }, touches: [], light() {}, trigger() {}, async openSpeaker(ctx) { return new Node(ctx); } } });
  navigator.getGamepads = () => pads.slice();
  const view = w.document.defaultView, add = view.addEventListener.bind(view), remove = view.removeEventListener.bind(view);
  // How many listen to the window: a menu that forgets to stop listening shows here.
  const on = new Map(); const key = (t, f, o) => t + (o === true || !!o?.capture); w.addEventListener = (t, f, o) => { if (f) { const k = key(t, f, o), s = on.get(k) ?? new Set(); on.set(k, s); if (!s.has(f)) { s.add(f); listeners.n++; const off = () => { if (s.delete(f)) listeners.n--; }; o?.signal?.addEventListener('abort', off); if (o?.once) add(t, off, o); } } return add(t, f, o); };
  w.removeEventListener = (t, f, o) => { if (on.get(key(t, f, o))?.delete(f)) listeners.n--; return remove(t, f, o); };
  Object.defineProperty(w.document, 'hidden', { configurable: true, get: () => hidden });
  // No layout here: everything is somewhere, and as large as a button.
  view.Element.prototype.getBoundingClientRect = function () { return { left: 20, top: 40, right: 220, bottom: 80, x: 20, y: 40, width: 200, height: 40 }; };
  for (const [k, v] of Object.entries({ clientWidth: 200, clientHeight: 40, offsetWidth: 200, offsetHeight: 40, scrollHeight: 300 })) Object.defineProperty(view.HTMLElement.prototype, k, { configurable: true, get() { return seen(this) ? v : 0; } });
  w.getComputedStyle = () => ({ fontSize: '16px', transform: 'none', overflowY: 'auto', minHeight: '20px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingLeft: '0px', paddingRight: '0px', getPropertyValue: () => '' });
  w.document.elementFromPoint = () => under?.isConnected ? under : w.document.body;
  const { canvas } = pictures(), pen = Object.getPrototypeOf(canvas.createCanvas(1, 1).getContext('2d')), write = pen.fillText;
  pen.fillText = function (text, ...more) { if (odd.test(text)) refused.push(`the instruments say "${text}"`); return write.call(this, text, ...more); };
  w.Image = class { naturalWidth = 0; naturalHeight = 0; get src() { return this.from; } set src(v) { this.from = v; this.decode().then(() => this.onload?.(), () => this.onerror?.()); } async decode() { const i = await answer(canvas.loadImage(Buffer.from(this.from.split(',')[1], 'base64'))); this.__bitmap = i; this.width = this.naturalWidth = i.width; this.height = this.naturalHeight = i.height; } };
  const fetched = w.fetch; w.fetch = async (url) => String(url).startsWith('data:') ? { ok: true, blob: async () => new Blob([Buffer.from(String(url).split(',')[1], 'base64')]) } : fetched(url);
  view.HTMLAnchorElement.prototype.click = () => {};
  for (const [type, names] of [[w.GPUDevice, ['createRenderPipelineAsync', 'createComputePipelineAsync', 'popErrorScope']], [w.GPUBuffer, ['mapAsync']], [w.GPUQueue, ['onSubmittedWorkDone']]]) for (const n of names) { const own = type?.prototype[n]; if (own) type.prototype[n] = function (...a) { return answer(own.apply(this, a)); }; }
  // Most pictures are never drawn: it takes software far longer than all the rest.
  let game, asSafe = false; Object.defineProperty(w, 'pitwall', { configurable: true, get: () => game, set(v) { game = v; const { r } = v.view, draw = r.render; r.render = function (...a) { if (!quiet || one('draw') === 'all') return draw.apply(this, a); }; } });
  // The landing page's race in the rain; or somebody has asked for a film before there was anything to show.
  if (start === 'rain') w.parent = {};
  if (start === 'film') { let films; Object.defineProperty(w, 'attract', { configurable: true, get: () => films, set(v) { films = v; v.play(any(v.clips)).catch(thrown); } }); }
  // The safest graphics are the lightest too, and those can be tried here. Their WebGL can't.
  Object.defineProperty(w, '__matrixSafe', { configurable: true, get: () => asSafe && !/new View/.test(new Error().stack), set(v) { asSafe = v; } });
  let words; Object.defineProperty(w, 'L', { configurable: true, get: () => words, set(all) { const t = all.t; all.t = (id, ...more) => { if (!all.has(id)) unknown.add(id); return t(id, ...more); }; words = all; } });
} });
page.stop(); booting = false; await boot0;
const g = pitwall, r = g.view.r; let polls = 0;
{ const poll = g.input.poll; g.input.poll = function () { polls++; return poll.call(this); }; }
/** The race asked for last, by whatever way. */
let asked; { const enter = g.enter; g.enter = function (spec, ...more) { asked = structuredClone(spec); return enter.call(this, spec, ...more); }; }

/** What the graphics chip refused. Shadows that nobody drew for a while are its own confusion about this test. */
const overheard = () => { for (const s of page.said.splice(0)) if (one('draw') === 'all' || !/Destroyed texture \[Texture "Shadow/.test(s)) refused.push(s.slice(0, 700)); };

const draws = one('draw') === 'all' ? 1 : Number(one('draw', '0.2'));

// ---- Hands ----
const last = [], note = (s) => last.at(-1) && (last[last.length - 1] += s);
function press(code, up = true) {
  const at = focused(), e = new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true, repeat: down.has(code), shiftKey: false }); at.dispatchEvent(e); down.add(code);
  if (!e.defaultPrevented && code === 'Enter' && at.tagName === 'BUTTON') at.click();
  if (up) release(code);
}
function release(code) { const at = focused(), e = new KeyboardEvent('keyup', { code, key: code, bubbles: true, cancelable: true }); down.delete(code); at.dispatchEvent(e); if (!e.defaultPrevented && code === 'Space' && at.tagName === 'BUTTON') at.click(); }
function pointer(type, el, o = {}) { const e = new PointerEvent(type, { bubbles: true, cancelable: true, clientX: 60, clientY: 60, pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0, ...o }); for (const k of ['movementX', 'movementY']) Object.defineProperty(e, k, { value: o[k] ?? 0 }); el.dispatchEvent(e); return e; }
/** A tap or a click, with the click the browser sends after it: to whatever is there by then. */
function tap(el, { touch = phone, button = 0, x = 20 + upTo(200), hold } = {}) {
  under = el; const o = { pointerType: touch ? 'touch' : 'mouse', pointerId: touch ? ++finger : 1, button, clientX: x, clientY: 60 };
  if (!touch) pointer('pointermove', el, { ...o, movementX: 2 });
  pointer('pointerdown', el, o);
  if (hold) return () => { pointer('pointerup', el.isConnected ? el : document.body, o); };
  pointer('pointerup', el.isConnected ? el : document.body, o);
  if (button) return;
  const spot = el.isConnected ? el : any([...g.menu.items, document.body]);
  if (spot && !spot.disabled) spot.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: 60 }));
}
function seen(el) { for (let n = el; n && n !== document; n = n.parentNode) if (n.hidden) return false; return el.isConnected; }
function resize(to) { const [a, b] = to ?? any([[640, 360], [270, 480], [480, 270], [360, 640], [900, 300], [300, 300], [1, 1], [1024, 768]]); size = [a, b]; Object.assign(window, { innerWidth: a, innerHeight: b }); if (chance(0.2)) window.devicePixelRatio = any([1, 1.5, 2]) * (/full/.test(one('query', '')) ? 0.4 : 1); dispatchEvent(new Event('resize')); }
const show = (on) => { hidden = !on; document.dispatchEvent(new Event('visibilitychange')); };
const go = async (n, ms, drawn = false) => { for (let i = 0; i < n; i++) { quiet = !(drawn && i === n - 1); await frame(ms); quiet = true; overheard(); if (refused.length) break; } };
const busy = () => !!(g.next || g.input.disabled || g.rehearsal);
/** Until whatever is being put together is there: nobody should have to wait forever. */
async function settle(why = 'loading') {
  const was = now; if (hidden) show(true);
  for (let n = 0; (busy() || g.rest) && !boot.failed; n++) { await frame(4); if (n > 20000) { problems.push(`a loading screen that stays (${why}): ${document.getElementById('stage')?.textContent}`); return; } overheard(); if (refused.length) return; }
  if (now !== was) { now = Math.max(now, was + 60000); g.idle = g.last = now; await go(1, undefined, chance(2 * draws)); }
}

// ---- What must hold ----
const menus = new Set(), tried = new Map(); let stood = null, wished = null, wealth = null, swapped = false, savedAs = '', oldReal = null, waits = 0, title0 = null;
const passing = new Set(['archiving', 'portraitExposure', 'mediaRead', 'exposing']);
const bad = (s) => { if (!problems.includes(s)) problems.push(s); };
function money(p, whose) { if (!Number.isInteger(p.credits) || p.credits < 0 || p.credits > 1e10) bad(`${whose} credits are ${p.credits}`); if (!p.cars[p.selected]?.owned) bad(`${whose} selected car ${p.selected} isn't owned`); for (const [m, c] of Object.entries(p.cars)) for (const k of ['final', 'bias']) if (!Number.isFinite(c.setup[k])) bad(`${whose} ${m} has ${k} ${c.setup[k]}`); }
function look() {
  overheard();
  for (const s of refused.splice(0)) bad(s);
  for (const id of unknown) bad('no line ' + id); unknown.clear();
  if (boot.failed) return bad('the game stopped: ' + document.getElementById('future')?.textContent);
  const m = g.menu, w = g.world, live = g.phase === 'live';
  money(g.store.real, 'the career\'s'); if (g.store.sandbox) money(g.store.sandbox, 'the practice copy\'s');
  // A race, or a menu: never neither, never both.
  if (busy()) { if ((g.next || g.input.disabled) && document.getElementById('loader').hidden) bad('waiting without a loading screen'); }
  else {
    if (!document.getElementById('loader').hidden) bad('the loading screen is still there');
    if (live && m.panel) bad(`a race with the menu "${m.name}" over it`);
    if (!live && !m.panel) bad(`no menu and no race: ${g.phase}`);
    if (live !== !!g.input.drive && !(g.phase === 'dev')) bad(`${g.phase}, but the controls are ${g.input.drive ? 'the car\'s' : 'the menu\'s'}`);
    if (live && g.sound.paused) bad('a race without its sound');
    if (!g.films.run && document.getElementById('ui').hidden) bad('everything on the screen is hidden');
  }
  // What the settings say is what goes on.
  if (!busy()) {
    const s = g.settings, root = document.documentElement.classList;
    if (g.input.auto !== s.throttle) bad(`the throttle is ${g.input.auto ? 'automatic' : 'by hand'}, the settings say otherwise`);
    if (g.hud.minimal !== !!s.hud) bad('the instruments aren\'t what the settings say'); if (root.contains('large') !== s.large || root.contains('contrast') !== s.contrast) bad('large text or contrast isn\'t what the settings say');
    if (g.sound.settings !== s) bad('the sound goes by other settings'); if (document.getElementById('practice').hidden !== !g.store.sandbox) bad('the practice sign is wrong');
    if (live && !g.films.run && (document.getElementById('touch').childElementCount > 0) !== (g.local.active ? g.local.touch : g.input.device === 'touch')) bad(`a race by ${g.input.device} with ${document.getElementById('touch').childElementCount ? 'the' : 'no'} touch controls`);
    if (!live && document.getElementById('touch').childElementCount) bad('touch controls over a menu'); if (!live && g.phase !== 'dev' && !g.hud.root.hidden) bad(`instruments over "${m.name}"`);
    if (document.getElementById('notices').childElementCount > 1) bad('two notices at once');
  }
  if (m.panel) {
    menus.add(m.name); if (m.name === 'replay' && disk === 'fine' && drawer.all.get('grand-tour-de-torque:v1:archive')?.get('media')?.get('replay')) bad('a replay that\'s kept can\'t be shown');
    if (!m.panel.back && !['title', 'archiving', 'portraitExposure', 'vrpage'].includes(m.name)) bad(`no way back from "${m.name}"`);
    if (!m.choices.length && !passing.has(m.name)) bad(`nothing to choose in "${m.name}"`);
    if (m.choices.length) {
      const chosen = m.items.filter((b) => b.classList.contains('chosen'));
      if (chosen.length !== 1 || chosen[0] !== m.items[m.index]) bad(`"${m.name}": ${chosen.length} lines chosen, number ${m.index} of ${m.items.length}`);
      if (m.items.length !== m.choices.length) bad(`"${m.name}": ${m.items.length} lines for ${m.choices.length} choices`);
      if (g.input.device !== 'touch' && !m.root.hidden && !g.films.run && document.activeElement !== document.body && document.activeElement !== m.items[m.index]) bad(`"${m.name}": the focus is on ${document.activeElement?.className}, not on "${m.current?.key}"`);
    }
    for (const c of m.choices) { const v = c.value?.(); if (v !== undefined && /NaN|undefined|Infinity/.test(String(v))) bad(`"${m.name}" > ${c.key} reads ${v}`); }
  }
  const text = document.getElementById('ui').textContent, at = text.search(odd); if (at >= 0) bad(`"${m.name || g.phase}" says ${text.slice(Math.max(0, at - 30), at + 30)}`);
  if (m.name === 'title' && g.store.sandbox && !busy()) bad('practice goes on in the title');
  waits = passing.has(m.name) && !hidden ? waits + 1 : 0; if (waits > 60) bad(`"${m.name}" never ends`);
  // The race.
  if (!Number.isFinite(g.count)) bad(`the countdown is at ${g.count}`);
  if (g.phase === 'pause' && stood && stood.w === w && stood.tick !== w.tick) bad('the race goes on in the pause menu'); stood = g.phase === 'pause' ? { w, tick: w.tick } : null;
  if (live && g.player.timing.finish >= 0 && w.time - g.player.timing.finish > 60) bad('over the line for a minute, and no results');
  if (w) {
    const players = w.cars.filter((c) => c.entry.seat >= 0), n = w.cars.length, ranked = w.cars.filter((c) => !c.ghost);
    if (w.spec.id !== 'local' ? players.length !== 1 : g.local.active ? players.length !== g.local.players : players.length < 2) bad(`${players.length} players' cars in ${w.spec.id}`);
    if (new Set(w.cars.map((c) => c.entry.id)).size !== n) bad('two cars with one number');
    if (w.order.length && (new Set(w.order).size !== w.order.length || w.order.length !== ranked.length)) bad(`${w.order.length} places for ${ranked.length} cars`);
    if (w.tick > 1 && w.order.length) { const ranks = ranked.map((c) => c.timing.rank).sort((a, b) => a - b).join(); if (ranks !== ranked.map((_, i) => i + 1).join()) bad(`places ${ranks}`); }
    for (const c of w.cars) {
      const { x, y, z } = c.now; if (![x, y, z, c.yaw, c.speed, c.s, c.d, c.rpm].every(Number.isFinite)) bad(`car ${c.entry.id} is at ${[x, y, z, c.yaw, c.speed, c.s, c.d, c.rpm]}`);
      else if (Math.abs(c.d) > 60 || Math.abs(y) > 400) bad(`car ${c.entry.id} is off the map: d ${c.d.toFixed(1)}, y ${y.toFixed(1)}`);
      else if (Math.abs(c.speed) > 140) bad(`car ${c.entry.id} does ${c.speed.toFixed(0)} m/s`);
      if (c.timing.finish === undefined || Number.isNaN(c.timing.finish)) bad(`car ${c.entry.id} finished at ${c.timing.finish}`);
    }
    if (live && !busy() && asked) for (const k of ['id', 'route', 'reverse', 'laps', 'rule', 'weather', 'light', 'goal']) if (JSON.stringify(g.spec[k]) !== JSON.stringify(asked[k]) && !g.store.sandbox) bad(`asked for ${k} ${asked[k]}, got ${g.spec[k]}`);
    if (live && !busy() && !g.films.run && w.tick > 2) {
      if (g.view.active !== w) bad('another race is drawn than the one that\'s driven');
      else if (g.view.cars.length !== n || g.view.cars.some((c, i) => c.e.model !== w.cars[i].entry.model)) bad('other cars are drawn than the ones that race');
      if (g.view.road?.track !== w.track) bad('another course is drawn than the one that\'s driven');
    }
  }
  if (wished && live && !busy()) { for (const k of ['id', 'route', 'reverse', 'weather', 'light', 'start', 'stock']) if (wished[k] !== undefined && g.spec[k] !== wished[k]) bad(`chose ${k} ${wished[k]}, got ${g.spec[k]}`); if (w.cars[0].entry.model !== wished.model) bad(`chose the ${wished.model}, got the ${w.cars[0].entry.model}`); if (wished.id === 'custom' && (w.cars.length !== wished.grid || w.spec.laps !== wished.laps)) bad(`chose ${wished.grid} cars and ${wished.laps} laps, got ${w.cars.length} and ${w.spec.laps}`); }
  if (!busy()) wished = null;
  if (g.phase === 'results' && !busy() && ['quay', 'ridge', 'final1', 'final2'].includes(w.spec.id) && !w.modified && !g.store.sandbox && !g.review.award && w.cars[0].timing.finish >= 0) bad('a race of the Tour without its prize');
  if (g.phase === 'results' && !w.modified && !g.store.sandbox && w.spec.id !== 'loan' && g.review.archive !== g.review.tape) bad('the race isn\'t kept for a replay');
  const eye = g.view.camera.position; if (![eye.x, eye.y, eye.z, g.view.camera.fov].every(Number.isFinite)) bad(`the camera is at ${eye.x}, ${eye.y}, ${eye.z}`);
  // Sound.
  if (heard.live.size > 6 * 24) bad(`${heard.live.size} sounds at once`);
  if (heard.loops.size > 2) bad(`${heard.loops.size} endless sounds: ${[...heard.loops].map((s) => s.name)}`);
  if (g.phase === 'pause' && !busy() && !g.films.run && (g.sound.motors.size || heard.loops.size)) bad(`${g.sound.motors.size} engines and ${heard.loops.size} endless sounds in the pause menu`);
  if (['title', 'club', 'garage', 'options', 'media'].includes(g.phase) && !busy() && !g.films.run && g.sound.motors.size) bad(`engines in "${m.name}"`);
  // What's kept.
  const raw = kept.get(PROFILE);
  if (raw && raw !== savedAs && !raw.startsWith('!')) {
    savedAs = raw; let saved; try { saved = JSON.parse(raw); } catch { bad('the saved career can\'t be read'); }
    if (saved) {
      const again = { real: structuredClone(g.store.real), onShared() {} }; g.store.constructor.prototype.share.call(again, { key: PROFILE, newValue: raw });
      const lost = differ(saved, JSON.parse(JSON.stringify(again.real))).filter((k) => !/^\/(active|settings\/|portrait$|complete$)|\/(gears|brakes|aero)$/.test(k)); if (saved.runs !== undefined && lost.length) bad(`the saved career comes back without ${lost.slice(0, 4)}`);
    }
  }
  // Something bought costs money once; what's won stays won.
  const p = g.store.real, owns = Object.values(p.cars).reduce((n, c) => n + c.owned + c.parts.gears + c.parts.brakes + c.parts.aero, 0);
  if (wealth && !swapped) {
    if (p.credits < wealth.credits && owns !== wealth.owns + 1) bad(`${wealth.credits - p.credits} credits spent on ${owns - wealth.owns} things`);
    if (owns > wealth.owns && p.credits >= wealth.credits && p.runs === wealth.runs) bad('something for nothing'); if (owns < wealth.owns) bad('something owned is gone');
    for (const [k, v] of Object.entries(wealth.medals)) if (!(p.medals[k] >= v)) bad(`the medal for ${k} went from ${v} to ${p.medals[k]}`);
    for (const [k, v] of Object.entries(wealth.trials)) if (!(p.trials[k] <= v)) bad(`the best time ${k} went from ${v} to ${p.trials[k]}`);
    if (p.tour < wealth.tour) bad('a stage of the Tour is gone');
  }
  swapped = false; wealth = { credits: p.credits, owns, runs: p.runs, tour: p.tour, medals: { ...p.medals }, trials: { ...p.trials } };
  // Nothing done in practice changes the career.
  const mine = JSON.stringify(g.store.real); if (g.store.sandbox && oldReal && oldReal !== mine) bad('practice changed the career'); oldReal = g.store.sandbox ? mine : null;
  // Nothing piles up.
  if (frames.size > 60) bad(`${frames.size} things wait for the next frame`); if (timers.length > 200) bad(`${timers.length} timers`);
  title0 ??= listeners.n; if (listeners.n > title0 + 12) bad(`${listeners.n} listeners on the window, ${title0} at first`);
  const nodes = document.querySelectorAll('*').length; if (nodes > 6000) bad(`${nodes} elements on the page`);
}
const leaves = (o, at = '', all = new Map()) => { if (o && typeof o === 'object') { all.set(at, Array.isArray(o) ? '[]' : '{}'); for (const k of Object.keys(o)) leaves(o[k], at + '/' + k, all); } else all.set(at, o); return all; };
const differ = (a, b) => { const x = leaves(a), y = leaves(b); return [...x].filter(([k, v]) => !Object.is(v, y.get(k))).map(([k]) => k); };
/** The loop is alive, and a race that's on goes on. */
async function alive() {
  if (busy() || boot.failed) return; if (hidden) show(true);
  if (g.phase === 'live' && !down.size && !pads.some((p) => p) && g.input.device !== 'touch' && !g.local.active) { const c = g.input.read(0, false); if (c.gas || c.brake || c.steer || c.hand || c.reset) bad(`nobody holds anything, but the car gets ${JSON.stringify(c)}`); }
  const was = polls, w = g.world, tick = w?.tick, on = g.phase === 'live' && g.count >= 0 && !w.over && !g.films.run;
  await go(4); if (busy()) return;
  if (polls === was) bad('the loop has stopped'); if (on && g.world === w && g.phase === 'live' && !w.over && w.tick === tick) bad('the race stands still');
}
/** Back, and back again, until the title: there's a way from everywhere. */
async function home() {
  for (const k of [...down]) release(k); pads.fill(null); await settle('on the way home'); await go(3);
  const way = []; let same = 0, answered;
  for (let i = 0; i < 40; i++) {
    if (boot.failed || problems.length || refused.length) return;
    if (g.films.run) { press('Escape'); await go(3); continue; }
    if (g.phase === 'live') { press('Escape'); await go(2); await settle('the pause'); continue; }
    const m = g.menu; way.push(m.name); if (m.name === 'title') { if (disk === 'fine' && !missed) for (const k of differ(JSON.parse(JSON.stringify(g.store.real)), JSON.parse(kept.get(PROFILE) ?? 'null')).slice(0, 3)) bad(`never saved: ${k}`); return; }
    if (passing.has(m.name)) { if (m.name === 'exposing') press('Escape'); await go(30); if (++same > 60) break; i--; continue; }
    const quit = m.name === 'confirm' ? 'confirm' : m.name === 'paused' ? 'leave' : null, at = m.choices.findIndex((c) => c.key === quit);
    // Other graphics would load the page again. Here nothing comes of it.
    if (quit && at >= 0 && m.panel !== answered) { answered = m.panel; m.focus(at); press('Enter'); } else press('Escape');
    await go(2); await settle('the way home');
  }
  bad('no way to the title: ' + way.slice(-14).join(' > '));
}
async function follow(keys) { await home(); for (const key of keys) { const i = g.menu.choices.findIndex((c) => c.key === key); if (i < 0) return; if (key === 'play' && g.menu.name === 'raceoptions') wished = structuredClone(g.config); g.menu.focus(i); press('Enter'); await go(2); await settle(key); } }

// ---- What there is to do ----
const KEYS = ['Enter', 'Escape', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'KeyC', 'KeyH', 'KeyR', 'KeyV', 'KeyP', 'KeyB', 'Backspace', 'Digit1', 'Digit2', 'Tab', 'PageDown', 'PageUp', 'End', 'ShiftRight', 'Slash', 'Comma', 'Period', 'F5', 'NumpadEnter'];
const LEAVES = new Set(['language']); // Languages reload the page: nothing to see here.
const PLACES = [['drive'], ...['quay', 'ridge', 'final1', 'final2'].map((id) => ['club', 'routes', 'tour', id, 'entry']), ...['trial', 'custom', 'practice'].map((id) => ['club', 'routes', id, 'play']), ...['launch', 'box', 'pulse', 'draft'].map((id) => ['club', 'routes', 'test', id, 'play']), ['club', 'lift', 'dealer', 'miro', 'loan'], ['club', 'lift', 'dealer', 'miro', 'buy', 'confirm'], ['club', 'lift', 'dealer', 'vela', 'buy', 'confirm'], ['club', 'lift', 'setup', 'parts', 'gears', 'confirm'], ...['inspect', 'finishshop', 'clubcard', 'photo', 'practice'].map((id) => ['club', 'lift', 'garage', 'leto', id]), ['club', 'routes', 'tour', 'season', 'fleet'], ['club', 'routes', 'tour'], ['club', 'routes', 'test'], ['club', 'routes', 'trial'], ['club', 'routes', 'custom'], ['club', 'routes', 'practice'], ['club', 'lift', 'garage'], ['club', 'lift', 'dealer'], ['club', 'lift', 'setup'], ['club', 'table', 'replay'], ['club', 'table', 'album'], ['club', 'table', 'photo'], ['multi'], ['settings', 'display'], ['settings', 'controls'], ['settings', 'controller'], ['settings', 'sound'], ['settings', 'assists'], ['about']];
const pad = () => pads.find((p) => p) ?? (() => { const i = upTo(3); return pads[i] = makePad(i, chance(0.2)); })();
const doing = {
  wait: [6, async () => go(1 + upTo(chance(0.3) ? 200 : 25), chance(0.2) ? from(20, 400) : undefined, chance(draws))],
  key: [10, async () => { const k = any(KEYS); note(' ' + k); if (down.has(k)) release(k); else press(k, chance(0.85)); }],
  letgo: [2, async () => { for (const k of [...down]) release(k); }],
  pick: [45, async () => {
    if (g.films.run) { const { panel } = g.menu, { phase } = g; const k = any(['Enter', 'Escape', 'KeyR']); if (down.has(k)) release(k); press(k); if (g.menu.panel !== panel || g.phase !== phase || g.films.run) bad('the key that ends a film does something else as well'); return; }
    const m = g.menu; if (!m.panel || !m.items.length) return doing.drive[1]();
    // What hasn't been tried yet is the more tempting: otherwise nobody gets far from the title.
    const tempting = m.choices.map((c) => 1 / (1 + (tried.get(m.name + c.key) ?? 0)) ** 2 * (/^(back|return|cancel|done|next|club|hide)$/.test(c.key) ? 0.4 : 1)); let at = roll() * tempting.reduce((a, b) => a + b, 0), i = tempting.findIndex((n) => (at -= n) < 0); if (i < 0) i = 0;
    const c = m.choices[i], el = m.items[i]; tried.set(m.name + c.key, (tried.get(m.name + c.key) ?? 0) + 1); if (LEAVES.has(c.key) || m.name === 'language') return; note(` ${m.name} > ${c.key}`); if (m.name === 'raceoptions' && c.key === 'play') wished = structuredClone(g.config);
    const way = any(['Enter', 'mouse', 'touch', 'pad']); note(' by ' + way);
    if (way === 'Enter') { m.focus(i); press('Enter'); if (chance(0.15)) { press('Enter'); note(' twice'); } }
    else if (way === 'pad') { const p = pad(); if (p.mapping !== 'standard') return; await go(2); if (g.menu !== m || m.items[i] !== el) return; m.focus(i); p.buttons[0] = { pressed: true, value: 1 }; await go(1); p.buttons[0] = { pressed: false, value: 0 }; }
    else { tap(el, { touch: way === 'touch' }); if (chance(0.15)) { const e2 = g.menu.items[Math.min(i, g.menu.items.length - 1)]; if (e2) tap(e2, { touch: way === 'touch' }); note(' twice'); } }
  }],
  adjust: [9, async () => { const m = g.menu, all = m.choices.flatMap((c, i) => c.adjust ? [i] : []); if (!all.length) return; const i = any(all); note(` ${m.name} > ${m.choices[i].key}`); m.focus(i); const k = any(['ArrowLeft', 'ArrowRight']); for (let n = upTo(chance(0.1) ? 60 : 4); n >= 0 && g.menu === m; n--) press(k); const track = m.items[i]?.querySelector('.track'); if (track && chance(0.5)) { pointer('pointerdown', track, { clientX: from(-50, 400) }); track.hasPointerCapture = () => true; pointer('pointermove', track, { clientX: from(-50, 400) }); } }],
  button: [5, async () => { const all = [...document.querySelectorAll('#ui button, #ui .control, #ui .track, #ui .rail, #ui .contactProof, .note')].filter(seen); if (!all.length) return; const el = any(all); note(' ' + (el.dataset.key ?? el.className)); if (chance(0.25)) { const up = tap(el, { touch: true, hold: true }); await go(upTo(20)); pointer('pointermove', el, { pointerType: 'touch', pointerId: finger, clientX: upTo(300), clientY: upTo(200) }); await go(upTo(20)); if (chance(0.2)) pointer('pointercancel', el, { pointerType: 'touch', pointerId: finger }); else up(); } else tap(el, { touch: chance(0.6), button: chance(0.05) ? 2 : 0 }); }],
  back: [7, async () => { any([() => press('Escape'), () => press('Escape'), () => tap(document.querySelector('.back') ?? document.body), () => tap(document.body, { touch: false, button: 2 }), () => { const p = pad(); p.buttons[1] = { pressed: true, value: 1 }; }])(); await go(1); for (const p of pads) if (p) p.buttons[1] = { pressed: false, value: 0 }; }],
  drive: [10, async () => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'KeyR', 'ArrowUp', 'ArrowLeft', 'ArrowRight']) if (chance(k === 'KeyW' ? 0.7 : 0.2) !== down.has(k)) { if (down.has(k)) release(k); else press(k, false); } await go(20 + upTo(120), chance(0.4) ? 50 : undefined, chance(draws)); }],
  autopilot: [6, async () => { if (g.phase !== 'live') return; g.world.auto = chance(0.8); await go(50 + upTo(250), 100, chance(draws)); }],
  flag: [6, async () => {
    // A lap from its end: nobody waits for whole races here.
    const w = g.world, c = g.player; if (g.phase !== 'live' || busy() || w.goal || w.over || c.timing.finish >= 0 || w.track.id === 'yard') return; note(' ' + w.spec.id);
    const { sandbox } = g.store, was = w.modified; g.dev.spawn(2, w.spec.laps > 0 ? w.spec.laps - 1 : c.timing.lap); if (!was) w.modified = false; if (!sandbox) { g.store.sandbox = null; g.apply(); } Object.assign(c.timing, { valid: true, clean: true });
    const laps = c.timing.laps.length; w.auto = true; for (let i = 0; i < 900 && g.world === w && g.phase === 'live' && c.timing.finish < 0 && c.timing.laps.length === laps; i++) await go(1, 100); rush = chance(0.5); if (!rush) await go(200, 100);
  }],
  pads: [6, async () => {
    const i = upTo(3), p = pads[i]; if (!p) { pads[i] = makePad(i, chance(0.25)); note(' in ' + i); if (chance(0.3)) pads[i].buttons[any([0, 1, 7, 9])] = { pressed: true, value: 1 }; } else if (chance(0.3)) { if (chance(0.5)) p.connected = false; pads[i] = null; note(' out ' + i); }
    else { const b = any([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16]); if (!p.buttons[b]) return; note(` ${i} button ${b}`); p.buttons[b] = { pressed: true, value: 1 }; p.axes = p.axes.map(() => chance(0.3) ? from(-1, 1) : 0); await go(1 + upTo(40), undefined, false); if (chance(0.8)) { p.buttons = p.buttons.map(() => ({ pressed: false, value: 0 })); p.axes.fill(0); } }
  }],
  resize: [4, async () => { resize(); note(' ' + size); await go(upTo(3), undefined, chance(draws)); if (chance(0.5) || size[0] < 200) resize(phone ? [270, 480] : [640, 360]); }],
  hide: [5, async () => { show(false); note(any(['', ' long'])); await go(upTo(6), chance(0.3) ? 6000 : 300); if (chance(0.3)) drawer.cut(); show(true); if (chance(0.2)) dispatchEvent(new Event(any(['blur', 'focus', 'pagehide']))); }],
  blur: [2, async () => { dispatchEvent(new Event('blur')); await go(upTo(4)); if (chance(0.7)) dispatchEvent(new Event('focus')); }],
  disk: [3, async () => { disk = any(['fine', 'fine', 'full', 'gone']); note(' ' + disk); if (chance(0.3)) drawer.cut(); }],
  tab: [4, async () => {
    const what = any(['more', 'less', 'junk', 'nothing', 'older', 'back']); note(' ' + what); if (disk === 'gone') return; swapped = true;
    let raw = JSON.stringify(g.store.real); const p = JSON.parse(raw), car = any(Object.keys(p.cars));
    if (what === 'more') { p.credits += 5000; p.cars[car].owned = true; p.selected = car; p.settings.view = upTo(3); p.settings.music = roll(); if (chance(0.3)) p.active = null; if (chance(0.3)) { p.tour = Math.min(4, p.tour + 1); p.complete = p.tour === 4; for (const [i, m] of ['leto', 'sera', 'brina', 'brina', 'vela'].entries()) if (p.tour >= i) p.cars[m].owned = true; } raw = JSON.stringify(p); }
    if (what === 'less') { p.credits = 0; p.settings.large = !p.settings.large; p.settings.throttle = !p.settings.throttle; raw = JSON.stringify(p); }
    if (what === 'junk') raw = any(['{', 'null', '[]', '{"version":1}', '{"version":2}']);
    if (what === 'older') raw = JSON.stringify({ version: 1, credits: 3000 });
    if (what === 'nothing') { kept.delete(PROFILE); oldReal = null; missed = true; return void dispatchEvent(Object.assign(new Event('storage'), { key: chance(0.5) ? PROFILE : null, newValue: null })); }
    kept.set(PROFILE, raw); oldReal = null; missed = true;
    if (what === 'junk') savedAs = raw;
    if (what === 'back') dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })); else dispatchEvent(Object.assign(new Event('storage'), { key: PROFILE, newValue: raw }));
  }],
  wheel: [3, async () => { const el = any([document.body, g.menu.root, document.querySelector('#stage3d') ?? document.body]); el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: any([-120, 120, 3, -900]) })); }],
  drag: [4, async () => { const el = chance(0.6) || !g.menu.panel ? r.domElement : any([g.menu.root, g.menu.body, ...g.menu.items]), touch = chance(0.5), o = { pointerType: touch ? 'touch' : 'mouse', pointerId: ++finger }, to = [upTo(600), upTo(300)]; under = el; if (el !== r.domElement) note(' over the menu'); pointer('pointerdown', el, o); const two = touch && chance(0.4); if (two) pointer('pointerdown', el, { ...o, pointerId: 99, clientX: 200, isPrimary: false }); for (let n = upTo(6); n >= 0; n--) { pointer('pointermove', el, { ...o, clientX: upTo(600), clientY: upTo(300), movementX: 5 }); await go(1); } if (chance(0.9)) pointer('pointerup', el, { ...o, clientX: to[0], clientY: to[1] }); if (two) pointer('pointerup', el, { ...o, pointerId: 99 }); }],
  film: [1.5, async () => { const id = any(['doors', 'launch', 'school', 'ridge', 'squall', 'service', 'duel', 'return']); note(' ' + id); if (chance(0.5)) attract.play(id).catch(thrown); else if (['title', 'club'].includes(g.phase)) await go(4, 6000); await go(upTo(60), 90, chance(draws)); }],
  place: [10, async () => { const to = any(PLACES); note(' ' + to.join(' > ')); await follow(to); }],
  split: [2, async () => {
    note(' screen'); await follow(['multi']); if (g.menu.name !== 'multi') return; g.menu.focus(upTo(3)); press('Enter'); await go(2); g.menu.focus(0); press('Enter'); await go(2);
    pads[0] ??= makePad(0); if (chance(0.5)) pads[1] ??= makePad(1); await go(3); press('Space'); press('ShiftRight'); await go(2);
    for (let i = 0; i < 12 && g.menu.name === 'join' && !g.local.ready; i++) { const k = g.menu.choices.findIndex((c) => c.tag && !g.local.seats.some((s) => s.ready && c.key === (typeof s.id === 'number' ? 'pad' + s.id : s.id))); if (k < 0) break; g.menu.focus(k); press('Enter'); await go(1); }
    if (g.local.ready) { const k = g.menu.choices.findIndex((c) => c.key === 'start'); g.menu.focus(k); press('Enter'); }
  }],
  laps: [1.5, async () => {
    // Two laps against the clock, and what there is to compare then.
    await follow(['club', 'routes', chance(0.7) ? 'trial' : 'practice', 'play']); for (let i = 0; i < 3 && g.phase === 'live'; i++) { await doing.flag[1](); await go(40, 100); } if (g.phase !== 'live') return; press('Escape'); await go(2);
    const i = g.menu.choices.findIndex((c) => c.key === any(['compare', 'times', 'replay', 'sectorbook'])); if (i >= 0) { note(' ' + g.menu.choices[i].key); g.menu.focus(i); press('Enter'); await go(3); }
  }],
  photo: [2, async () => { const at = () => g.menu.choices.findIndex((c) => ['shoot', 'photo', 'save', 'slot' + upTo(5), 'edit'].includes(c.key)); for (let n = 1 + upTo(3); n > 0; n--) { const i = at(); if (i < 0) return; note(' ' + g.menu.choices[i].key); g.menu.focus(i); press('Enter'); await go(20 + upTo(120)); await settle('a photo'); } }],
  hub: [extras ? 2 : 0, async () => { const h = window.AIHubSettings, d = h.dualsense, k = any(['connected', 'lightbar', 'triggers', 'motion', 'touchpad', 'speaker', 'aim']); d[k] = !d[k]; note(` ${k} ${d[k]}`); h.music = any([0, 1, 0.5]); d.accel = any([{ x: 0.7, y: 0.7, z: 0 }, null, { x: NaN }]); d.gyro = { z: from(-90, 90) }; d.touches = chance(0.5) ? [{ x: roll(), y: roll(), id: upTo(2) }] : []; h.dispatchEvent(new Event('change')); }],
  clock: [1, async () => { g.count = chance(0.5) ? -0.02 : g.count; await go(1, 5000); }]
};
for (const name of one('often', '').split(',').filter(Boolean)) doing[name][0] = 40;
const total = Object.values(doing).reduce((n, [w]) => n + w, 0);
let done = 0, count = 0, rush = false;
if (left && !left.real) savedAs = kept.get(PROFILE);
await settle('the first'); await go(2, undefined, true); look();
if (left) {
  // What was there when the page was closed is there again.
  if (left.real) for (const k of differ(left.real, JSON.parse(JSON.stringify(g.store.real))).filter((k) => !/^\/active\//.test(k)).slice(0, 4)) bad(`after a reload ${k} is another`);
  await go(20); const shots = [...drawer.all.get('grand-tour-de-torque:v1:archive')?.get('media') ?? []].filter(([k, v]) => /^album-\d$/.test(k) && v).length, hung = g.photo.album.real.filter(Boolean).length; if (shots !== hung) bad(`${shots} photos on the disk, ${hung} in the album`);
}
const opened = Date.now();
for (let i = 0; i < most && Date.now() - opened < limit && Date.now() - began < within && !problems.length; i++) {
  count = i + 1;
  if (only && !only.has(i)) { if (i > Math.max(...only)) break; continue; }
  roll = dice(seed + (visit - 1) * 7919, i); done++;
  let at = roll() * total; let name = Object.keys(doing).find((k) => (at -= doing[k][0]) < 0) ?? 'wait';
  if (g.phase !== 'live' && ['autopilot', 'flag', 'drive'].includes(name) && (name !== 'drive' || chance(0.7))) name = 'pick';
  // A race wants an end now and then, and whoever got as far as a replay or a photo stays a while.
  if (g.phase === 'live' && name === 'pick') name = any(['drive', 'autopilot', 'flag', 'back']);
  if (['results', 'replay', 'photo', 'media', 'dev', 'pause', 'localResult', 'assessment'].includes(g.phase) && ['place', 'split', 'back', 'film'].includes(name) && chance(0.6)) name = 'pick';
  last.push(`${i} ${g.phase}/${g.menu.name}${busy() ? ' (loading)' : ''}: ${name}`); if (last.length > 30) last.shift();
  try { await doing[name][1](); } catch (e) { thrown(e); }
  // Often the next thing comes before the page could even draw, or half-way through what's being put together.
  const hurry = rush ? 0 : roll(); rush = false;
  if (hurry < 0.25) note(' !'); else if (busy() && hurry < 0.6) { const n = upTo(40); note(` +${n}`); await go(n, 4); }
  else { await settle('step ' + i); await go(1 + upTo(2), undefined, chance(draws)); }
  if (tell) console.log(last.at(-1) + `   [${((Date.now() - began) / 1000).toFixed(0)} s]`);
  look();
  if (!problems.length && i % 10 === 9) { await alive(); look(); }
  if (!problems.length && i % 40 === 39) { last.push(i + ' the way home'); await home(); look(); }
}
if (!problems.length) { last.push('the end'); await home(); look(); }
const about = `seed ${seed}${visit > 1 ? ', visit ' + visit : ''} (${shape}, ${language}, career ${career}, start ${start}${extras ? ', DualSense' : ''})`;
if (problems.length) {
  console.log(`${about}: went wrong\n  ` + last.join('\n  '));
  for (const p of problems.slice(0, 6)) console.log(`BAD  step ${/^\d+/.exec(last.at(-1)) ?? done}: ${p}`);
  console.log(`again: node bench/monkey.mjs ${path.relative(process.cwd(), file)} --seed ${seed}${pass.map((s) => ' ' + s).join('')}${visits > 1 ? ' --visits ' + visits : ''} --steps ${[...left?.steps ?? [], Number(/^\d+/.exec(last.at(-1)) ?? done) + 1]}`);
} else { globalThis.gc?.(); const { heapUsed, rss } = process.memoryUsage(), { geometries, textures } = r.info.memory; console.log(`${about}: ${done} steps, fine. ${Math.round(heapUsed / 1e6)} MB kept, ${Math.round(rss / 1e6)} in all; ${geometries} shapes, ${textures} pictures, ${listeners.n} listeners, ${heard.most} sounds at most. ${menus.size} menus${tell ? ': ' + [...menus].join(' ') : ''}`); }
if (!problems.length && visit < visits) {
  const dir = mkdtempSync(path.join(tmpdir(), 'grand-torque-monkey-')), disk = path.join(dir, 'left');
  writeFileSync(disk, v8.serialize({ visit, kept, disk: drawer.all, real: missed ? null : JSON.parse(kept.get(PROFILE) ?? 'null'), steps: [...left?.steps ?? [], count] }));
  const { code, said } = await new Promise((next) => { const own = args.slice(), at = own.indexOf('--left'); if (at >= 0) own.splice(at, 2); const k = spawn(process.execPath, [...process.execArgv, import.meta.filename, ...own, '--left', disk], { stdio: ['ignore', 'pipe', 'pipe'] }); let said = ''; k.stdout.on('data', (b) => said += b); k.stderr.on('data', (b) => said += b); k.on('exit', (code) => next({ code, said })); });
  rmSync(dir, { recursive: true }); console.log(said.trim()); process.exit(code ?? 1);
}
process.exit(problems.length ? 1 : 0);

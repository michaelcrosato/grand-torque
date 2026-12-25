/**
 * profiles.mjs — does the game start with whatever a visitor's browser has kept, and is everything good in it still there?
 * Plays the beginning of a career in one build, goes on with it in another, then does the same with thousands of damaged
 * copies: fields gone, halved, of the wrong kind, huge, not a number. Needs no browser (bare.mjs says what it does need).
 *   node bench/profiles.mjs [out/source.html] [--from original.html] [--count 4000] [--walks 40] [--archive 60] [--seed 1]
 * --count: careers damaged and read again. --walks: how many of them are taken through the menus and onto a grid.
 * --archive: damaged replays, best laps and photos, each opened. Another --seed is other damage.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';
import { openPage, pictures } from './bare.mjs';

const args = process.argv.slice(2), one = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const file = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : 'out/source.html'), from = path.resolve(one('from', 'original.html'));
const PROFILE = 'grand-tour-de-torque:v1:profile', ARCHIVE = 'grand-tour-de-torque:v1:archive';

/** IndexedDB, as much of it as the game asks for, on a Map. `cut()` is what a phone does to a page that's put away. */
function drawer(disk = new Map()) {
  let open = [];
  const soon = (f) => setTimeout(f, 0);
  return { disk, cut() { for (const db of open) db.gone = true; open = []; }, deleteDatabase: (name) => (disk.delete(name), {}), open(name) {
    const r = {};
    soon(() => {
      const fresh = !disk.has(name), stores = disk.get(name) ?? new Map(); let refused = false;
      const db = r.result = { objectStoreNames: { contains: (s) => stores.has(s) }, createObjectStore: (s) => stores.set(s, new Map()), close() { db.gone = true; }, transaction(s, mode) {
        if (db.gone || !stores.has(s)) throw new DOMException('no connection', 'InvalidStateError');
        const all = stores.get(s), tx = {}, ask = (work) => { const q = {}; soon(() => { q.result = work(); q.onsuccess?.({}); }); return q; };
        tx.objectStore = () => ({ get: (k) => ask(() => structuredClone(all.get(k))), put(v, k) { const copy = structuredClone(v); return ask(() => all.set(k, copy)); }, delete: (k) => ask(() => all.delete(k)) });
        if (mode === 'readwrite') setTimeout(() => tx.oncomplete?.({}), 2);
        return tx;
      } };
      r.transaction = { abort: () => { refused = true; } };
      if (fresh) { r.onupgradeneeded?.({}); if (refused) return soon(() => r.onerror?.({})); disk.set(name, stores); }
      open.push(db); r.onsuccess?.({});
    });
    return r;
  } };
}
// bare.mjs listens for what's thrown, so that a page goes on as in a browser: here it's the end.
const said = [], stop = (e) => { console.log('stopped: ' + (e?.stack || e)); process.exit(1); };
/** The page with this in its drawers, its loop stopped, and a clock of our own. */
async function start(page, { kept = new Map(), disk } = {}) {
  const { canvas } = pictures(), db = drawer(disk);
  for (const k of ['error', 'warn']) console[k] = (...all) => said.push(all.map((x) => x?.stack || x).join(' '));
  const p = await openPage(page, { query: 'inspect&lang=en&graphics=lite', before(w) {
    w.indexedDB = db;
    w.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, String(v)), removeItem: (k) => void kept.delete(k) };
    // Pictures out of the album: what jsdom has none of.
    w.Image = class { naturalWidth = 0; naturalHeight = 0; get src() { return this.from; } set src(v) { this.from = v; this.decode().then(() => this.onload?.(), () => this.onerror?.()); } async decode() { const i = await canvas.loadImage(Buffer.from(this.from.split(',')[1], 'base64')); this.__bitmap = i; this.width = this.naturalWidth = i.width; this.height = this.naturalHeight = i.height; } };
  } });
  await p.until(() => boot.failed || document.body.dataset.ready === 'true' && window.pitwall && !pitwall.rest);
  if (boot.failed) throw new Error('the game could not start: ' + said.concat(p.said).slice(0, 3).join(' | '));
  const g = pitwall, r = g.view.r, draw = r.render; let clock = 1e6, quiet = true;
  await r.setAnimationLoop(null);
  r.render = function (...a) { if (!quiet) return draw.apply(this, a); };
  const turn = (ms = 0) => new Promise((next) => setTimeout(next, ms));
  const run = async (n = 1, drawn = false) => { g.last = clock; for (let i = 0; i < n; i++) { quiet = !drawn; clock += 1000 / 60; g.idle = clock; g.tick(clock); } quiet = true; await turn(); };
  const settled = () => p.until(() => boot.failed || !g.rest && !g.rehearsal && !g.input.disabled, 30000);
  /** Whoever drives, `until` something has happened. */
  const drive = async (until) => { await settled(); g.world.auto = true; g.count = 0; for (let i = 0; i < 900 * 60 && g.phase === 'live' && !until?.(); i++) g.advance(1 / 60); await run(2); };
  const pick = (key) => { const c = g.menu.choices.find((x) => x.key === key); c?.run(); return !!c; };
  /** A time trial with the player's own Sera on the coast. */
  const trial = () => { g.options('trial'); Object.assign(g.config, { model: 'sera', route: 'coast', stock: false }); pick('play'); };
  return { p, g, db, kept, run, turn, settled, drive, pick, trial };
}

if (one('play')) try {
  // The career's first three races, the fourth begun, a car bought and set up, a lap of a time trial, a lesson and a photo.
  const { g, db, kept, run, turn, settled, drive, pick, trial } = await start(from);
  // Over the line after ten seconds: how a race ends is written the same way however long it took.
  const flag = async () => { await drive(() => g.world.time > 10); g.world.auto = false; g.player.timing.finish = g.world.time; g.world.over = true; g.advance(1 / 60); await run(2); };
  Object.assign(g.settings, { music: 0.3, sensitivity: 1.4, view: 2, hints: false, large: true }); g.settings.assists.abs = 2; g.store.save();
  for (const id of ['quay', 'ridge', 'final1']) { g.title(); g.tour.open(); g.tour.enter(id); await flag(); }
  const p = g.profile, sera = p.cars.sera;
  p.credits += 2e5; g.workshop.offer('miro'); pick('buy'); pick('confirm'); await run(1);
  Object.assign(sera, { parts: { gears: true, brakes: false, aero: true } }); sera.setup.gears = true; sera.look.paint = '#123456'; sera.slots[0] = { ...sera.setup }; g.store.save();
  g.title(); trial(); await drive(() => g.player.timing.laps.length > 1); await turn(20);
  g.title(); g.school.start(0); await drive(); p.medals.weave = 2; g.store.save();
  g.title(); pick('drive'); await drive(() => g.world.time > 6); g.pause(); g.photo.atPause(); await run(3, true); pick('shoot');
  for (let i = 0; i < 80 && g.menu.name !== 'lightbox'; i++) { await run(1, true); await turn(5); }
  pick('save'); await turn(50); pick('slot1'); await turn(80);
  // No setting left as it comes, so that one that gets lost is missed.
  for (const [k, v] of Object.entries(g.settings)) if (typeof v === 'boolean') g.settings[k] = !v;
  Object.assign(g.settings, { voice: 0.5, effects: 0.6, hud: 1 }); g.store.save();
  g.title(); g.tour.open(); g.tour.enter('final2'); await settled(); await run(2); await turn(20);
  writeFileSync(one('play'), v8.serialize({ kept, disk: db.disk })); process.exit(0);
} catch (e) { stop(e); }

const dir = mkdtempSync(path.join(tmpdir(), 'grand-torque-profiles-')), store = path.join(dir, 'kept.bin');
const played = spawnSync(process.execPath, [import.meta.filename, file, '--from', from, '--play', store], { encoding: 'utf8', maxBuffer: 1 << 28 });
if (played.status) { console.log('the career could not be played:', (played.stdout + played.stderr).slice(-1500)); process.exit(1); }
const saved = v8.deserialize(readFileSync(store)); rmSync(dir, { recursive: true, force: true });
const good = JSON.parse(saved.kept.get(PROFILE)), whole = saved.disk.get(ARCHIVE).get('media');
const { p: page, g, db, kept, run, turn, settled, pick, trial } = await start(file, saved).catch(stop);
let guarded = false; process.on('uncaughtException', (e) => guarded || stop(e));

const problems = new Map(), wrong = (what, why) => { const e = problems.get(what); if (e) e.n++; else problems.set(what, { n: 1, why }); };
const plain = (o) => JSON.parse(JSON.stringify(o));
const leaves = (o, at = '', all = new Map()) => { if (o && typeof o === 'object') { all.set(at, Array.isArray(o) ? '[]' : '{}'); for (const k of Object.keys(o)) leaves(o[k], at + '/' + k, all); } else all.set(at, o); return all; };
const differ = (a, b) => { const x = leaves(a), y = leaves(b); return [...x].filter(([k, v]) => !Object.is(v, y.get(k))).map(([k]) => k); };
const short = (k) => k.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/, '*');

let seed = Number(one('seed', '1')) >>> 0;
const chance = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, any = (list) => list[Math.floor(chance() * list.length)];
const odd = [null, true, false, 0, -1, 1, 0.5, 1e308, Infinity, -Infinity, NaN, 3e9, '', 'x', '0', 'leto', '__proto__', '#ffffff', [], [null], [[]], {}, { a: 1 }, { length: 3 }, { toString: 1 }];
/** One thing in it put wrong, a level at a time, so that a long list doesn't get it all. Says what. */
const damage = (o) => {
  for (let v = o, at = ''; ;) {
    const list = ArrayBuffer.isView(v), k = list ? Math.floor(chance() * v.length) : any(Object.keys(v)), x = v[k];
    if (k === undefined || list && !v.length) return at + ' (empty)';
    at += '/' + k;
    if (x && typeof x === 'object' && chance() < 0.8) { v = x; continue; }
    if (!list && chance() < 0.25) { if (Array.isArray(v)) v.splice(k, 1); else delete v[k]; return at + ' gone'; }
    if (ArrayBuffer.isView(x) && chance() < 0.5) { v[k] = x.slice(0, Math.floor(chance() * x.length)); return at + ' cut short'; }
    v[k] = typeof x === 'number' && chance() < 0.4 ? any([x + 1, x - 1, -x, x + 0.5, x * 1e4]) : list ? any([0, -1, 1e9, NaN, 32767]) : structuredClone(any(odd));
    return `${at} = ${typeof v[k] === 'object' ? JSON.stringify(v[k]) : v[k]}`;
  }
};
const spoil = (o) => { const copy = structuredClone(o), what = [damage(copy)]; while (chance() < 0.25) what.push(damage(copy)); return [copy, what]; };
/** As the browser would have it: what's too big for a number is still written like one. */
const written = (o) => JSON.stringify(o, (k, v) => v === Infinity ? '\u0001' : v === -Infinity ? '\u0002' : v).replaceAll('"\\u0001"', '1e999').replaceAll('"\\u0002"', '-1e999');

// ---- A career from the other build: all of it is there ----
for (const k of differ(good, plain(g.store.real))) wrong('coming from the other build, lost: ' + short(k), '');
for (const kind of ['replay', 'album']) if (![...whole.keys()].some((k) => k.startsWith(kind))) wrong('the other build kept no ' + kind, '');
if (![...whole.keys()].some((k) => k.startsWith('best-'))) console.log('\nno best lap: the other build\'s own driver never got round. --from a newer one has it');

// ---- Damaged ones ----
const Store = g.store.constructor, listen = window.addEventListener;
/** A store that has just read this, and leaves the page's own alone. */
const read = (text) => { kept.set(PROFILE, text); window.addEventListener = () => {}; const { open, savePreferences } = Store.prototype; Object.assign(Store.prototype, { open: async () => null, savePreferences: async () => {} }); try { return new Store(); } finally { Object.assign(Store.prototype, { open, savePreferences }); window.addEventListener = listen; } };
// What may change along with a field: a career's stage hands out cars and races, a car is in the collection's picture.
const along = { version: /./, tour: /^(cars|complete|plate|portrait|collection|points|active|activeModel|selected)$/, cars: /^(selected|activeModel|portrait|collection|active)$/, points: /^active$/, results: /^active$/, settings: /^active$/, activeModel: /^active$/, selected: /^activeModel$/, active: /^$/ };
const base = plain(read(JSON.stringify(good)).real), kinds = leaves(base), broken = [];
for (let i = 0, n = Number(one('count', '4000')); i < n; i++) {
  const [o, what] = spoil(good), why = what.map(short).join('; ').slice(0, 200); let s;
  try { s = read(written(o)); } catch (e) { wrong('stops the game: ' + String(e?.stack || e).slice(0, 200), why); continue; }
  if (s.warning) wrong('says that storage does not work', why);
  const real = plain(s.real), again = plain(read(JSON.stringify(real)).real);
  for (const [k, v] of leaves(s.real)) if (typeof v === 'number' && !Number.isFinite(v)) wrong('lets through a number that is none: ' + short(k), why);
  for (const [k, v] of leaves(real)) if (/number|boolean/.test(typeof kinds.get(k)) && typeof v !== typeof kinds.get(k)) wrong('lets through something of another kind: ' + short(k), why);
  for (const k of differ(real, again)) if (!k.startsWith('/medals/')) wrong('not the same when saved and read again: ' + short(k), why);
  if (what.length === 1) { const top = what[0].split(/[/ ]/)[1]; for (const k of differ(base, real)) { const other = k.split('/')[1]; if (other !== top && !along[top]?.test(other)) wrong(`${top} was damaged, ${other} is gone`, why); } }
  if (broken.length < Number(one('walks', '40')) && what.length > 1) broken.push([s.real, why]);
}

// ---- Into the menus with them, and onto a grid ----
const guard = async (where, why, work) => {
  said.length = page.said.length = 0; guarded = true;
  try { await work(); } catch (e) { wrong(where + ': ' + String(e?.stack || e).slice(0, 300), why); }
  guarded = false; for (const s of [...said, ...page.said]) wrong(where + ': ' + s.slice(0, 300), why);
  const text = /.{0,24}(NaN|undefined|Infinity|∞|\[object).{0,24}/.exec(document.getElementById('ui').textContent); if (text) wrong(`${where} shows "${text[0]}"`, why);
  if (boot.failed) { wrong(where + ': the game stopped', why); tell(); }
};
g.store.save = () => {};
for (const [real, why] of broken) {
  g.store.real = real; const w = g.workshop, m = real.selected;
  for (const [where, open] of Object.entries({ title: g.title, club: g.club, 'the lift': g.clubLift, 'the table': g.clubTable, garage: w.garage, dealer: w.dealer, car: () => w.vehicle(m), card: () => w.record(m), 'last race': () => w.lastRace(m), 'set-up': () => w.setup(m), tour: g.tour.open, season: g.tour.record, points: () => real.points.length && g.tour.points(g.title), school: g.school.open, trial: () => g.options('trial'), settings: () => g.prefs.open(g.title), assists: () => g.prefs.assists(g.title), sound: () => g.prefs.audio(g.title), display: () => g.prefs.display(g.title) })) await guard(where, why, async () => { open(); await run(1); for (let i = 0; i < g.menu.choices.length; i++) g.menu.focus(i); });
  await guard('the grid', why, async () => { g.title(); g.tour.enter(g.tour.next); pick('confirm'); await settled(); g.world.auto = true; g.count = 0; await run(20); if (g.phase !== 'live') wrong('the race did not start', why); g.pause(); await run(1); });
}

// ---- Damaged replays, best laps and photos ----
const times = Number(one('archive', '60')), tally = {};
g.store.real = read(JSON.stringify(good)).real;
for (const [key, item] of whole) for (let i = 0; i < times; i++) {
  const kind = /^[a-z]+/.exec(key)[0], [o, what] = i ? spoil(item) : [structuredClone(item), []], why = what.join('; ').slice(0, 200);
  let opened = false; g.store.mem.set(key, o);
  if (kind === 'replay') await guard(kind, why, async () => { g.title(); g.review.archive = undefined; await g.review.watch(); opened = g.phase === 'replay'; for (const at of opened ? [0, 0.1, 0.5, 0.97] : []) { g.review.film.seek(at * g.review.film.tape.length / 20); await run(2, at === 0.5 && i % 10 === 0); } });
  if (kind === 'best') await guard(kind, why, async () => { trial(); await settled(); await g.trial.loading; opened = !!g.trial.best; g.world.auto = true; g.count = 0; await run(20, i % 10 === 0); g.pause(); g.trial.table(); await run(1); });
  if (kind === 'album') await guard(kind, why, async () => { const a = g.photo.album, n = Number(key.slice(6)); g.title(); a.real[n] = null; a.load(); await a.ready; opened = !!a.real[n]; a.browse(); await turn(3); await run(1); if (opened) { await a.inspect(a.real[n], n); await run(1); if (pick('details')) await run(1); if (i % 10 === 0 && pick('edit')) await run(2, true); } });
  if (!i && !opened) wrong(`${kind}: the other build's isn't shown`, key);
  (tally[kind] ??= [0, 0])[+opened]++; g.store.mem.delete(key);
}

// ---- Cut off, two pages at once, and back with the browser's button ----
delete g.store.save;
g.store.real = read(JSON.stringify(good)).real; g.store.save();
db.cut(); await guard('a cut connection', '', async () => { if (await g.store.put('test', 1) !== true || await g.store.read('test') !== 1 || g.store.warning) wrong('nothing is kept once the connection to the archive was cut', ''); });
const later = plain(g.store.real); later.credits += 777; kept.set(PROFILE, JSON.stringify(later));
dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })); if (g.store.real.credits !== later.credits) wrong('back from the browser\'s history, the page saves over what came after it', '');

// ---- What page/graphics.js keeps: whatever it is, there's a picture ----
const graphics = [...page.dom.window.document.scripts].length && /\/\/ iPadOS can request[\s\S]*?__torqueGraphics\.decided = decide\(\);\n\}\)\(\);/.exec(readFileSync(file, 'utf8'))?.[0], at = 'grand-tour-de-torque:graphics:/game.html';
if (!graphics) wrong('graphics.js is not in the page any more as this test knows it', '');
else for (let i = 0; i < 2000; i++) {
  const [test] = spoil({ version: 1, screen: '960x540@2', at: Date.now() - 1e6, lite: true, pixels: 600000, shapes: 2, paint: 2, thread: 1, took: 30 }), [set] = spoil({ mode: any(['auto', 'lite', 'full']), size: any(['auto', 'high']) }), its = new Map([[at + ':test', written(test)], ...chance() < 0.4 ? [[at, written(set)]] : []]), storage = { getItem: (k) => its.get(k) ?? null, setItem: (k, v) => its.set(k, v), removeItem: (k) => its.delete(k) };
  const w = { location: { search: '', pathname: '/game.html', href: 'http://x/game.html' }, navigator: { userAgent: any(['X11', 'Android']), platform: '', hardwareConcurrency: 8 }, screen: { width: 960, height: 540 }, devicePixelRatio: 2, localStorage: storage, sessionStorage: { getItem: () => null }, document: {}, URLSearchParams, URL, setTimeout, Event, dispatchEvent() {}, addEventListener() {}, removeEventListener() {}, __torqueShakedown: { open: async () => null, run: async () => ({ shapes: 2, paint: 2, thread: 1, took: 20 }) } };
  w.globalThis = w; const why = [...its.values()].join(' ').slice(0, 200); vm.runInContext(graphics, vm.createContext(w)); await w.__torqueGraphics.decided;
  try { for (const [x, y] of [[960, 540], [390, 844]]) { const r = w.__torqueGraphics.ratio(x, y); if (!(r > 0.2 && r <= 2)) wrong('a picture nobody can see: ' + (r > 0 ? 'a few pixels' : r), why); } } catch (e) { wrong('graphics.js: ' + e, why); }
}

function tell() {
  console.log(`\n${one('count', '4000')} careers damaged, ${broken.length} of them played on; ${Object.entries(tally).map(([k, [no, yes]]) => `${k}: ${yes} opened, ${no} left out`).join('; ')}`);
  for (const [what, { n, why }] of [...problems].sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log('BAD ', String(n).padStart(5), what.replace(/file:\S*game\.mjs/g, 'game'), why && `(${why})`);
  console.log(problems.size ? `${problems.size} things wrong` : 'every one of them starts, and nothing good is lost'); process.exit(problems.size ? 1 : 0);
}
tell();

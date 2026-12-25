/**
 * flows.mjs — walks through the game without a browser (bare.mjs says what that needs): every menu there is, a race and a
 * lesson, a replay, photos, split screen, and the rainy first race of the landing page. Fails on anything thrown, on
 * graphics the chip would refuse, on a line there isn't, and on a menu without a way back.
 *   node bench/flows.mjs [out/source.html] [--part menus,race,rain,split] [--share 0/5] [--lang de] [--query graphics=lite]
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { openPage } from './bare.mjs';

const args = process.argv.slice(2), one = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const file = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : 'out/source.html'), parts = one('part', 'menus,race,rain,split').split(',');

if (parts.length > 1) {
  let bad = 0;
  // The menus take as long as the rest together: five walks through them, each its own share.
  const jobs = parts.flatMap((part) => part === 'menus' ? [0, 1, 2, 3, 4].map((n) => [part, '--share', n + '/5']) : [[part]]);
  const run = (job) => new Promise((done) => {
    const k = spawn(process.execPath, [import.meta.filename, file, '--part', ...job, ...['lang', 'query'].flatMap((o) => one(o) ? ['--' + o, one(o)] : [])]);
    let said = ''; k.stdout.on('data', (b) => said += b); k.stderr.on('data', (b) => said += b);
    k.on('exit', (code, signal) => { if (code !== 0) bad++; if (signal) said += `BAD  ${job[0]} was stopped: ${signal}`; console.log(said.replace(/warning:\s*Calling \[\w+ \([^)]*\)\]\.Draw with an index count of 0 is unusual\./g, '').replace(/^Warning: max.*$/gm, '').replace(/\n\s*\n+/g, '\n').trim()); done(); });
  });
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await run(jobs.shift()); }));
  console.log(bad ? `${bad} parts went wrong` : 'every way through works'); process.exit(bad ? 1 : 0);
}

process.on('exit', (code) => { if (code === 0 && !finished) process.exitCode = 1; });
let finished = false;
const part = parts[0], rain = part === 'rain';
if (!['menus', 'race', 'rain', 'split'].includes(part)) { console.log('no part called ' + part); process.exit(1); }
const unknown = new Set();
const page = await openPage(file, {
  ...(part === 'split' ? { width: 1366, height: 768 } : { width: 960, height: 540 }), query: `${rain ? 'first-race=rain&' : ''}inspect&${one('query', 'graphics=lite')}${one('lang') ? '&lang=' + one('lang') : ''}`,
  before(window) {
    if (rain) window.parent = {};
    // Whatever the game asks to say has to be a line there is.
    let words; Object.defineProperty(window, 'L', { configurable: true, get: () => words, set(all) { const t = all.t; all.t = (id, ...more) => { if (!all.has(id)) unknown.add(id); return t(id, ...more); }; words = all; } });
  },
});
const problems = [], seen = new Set();
const check = (where) => { for (const s of page.said.splice(0)) problems.push(where + ': ' + s.slice(0, 500)); if (boot.failed) problems.push(where + ': the game stopped'); for (const id of unknown) problems.push(where + ': no line ' + id); unknown.clear(); };
await page.until(() => boot.failed || document.body.dataset.ready === 'true' && window.pitwall && !pitwall.rest);
check('start');
const g = pitwall, r = g.view.r, draw = r.render;
await r.setAnimationLoop(null);
let clock = 1e6, quiet = false;
r.render = function (...a) { if (!quiet) return draw.apply(this, a); };
const turn = () => new Promise((next) => setTimeout(next, 0));
/** `n` frames of the game, of which only the last is drawn. */
const run = async (n = 2, drawn = true) => { g.last = clock; for (let i = 0; i < n; i++) { quiet = !drawn || i < n - 1; clock += 1000 / 60; g.idle = clock; g.tick(clock); if (i % 20 === 19) await turn(); } quiet = false; await turn(); };
const settled = () => page.until(() => boot.failed || !g.rest && !g.rehearsal && !g.input.disabled);
const guard = async (where, work) => { try { await work(); } catch (e) { problems.push(where + ': ' + String(e?.stack || e).slice(0, 500)); } check(where); };

if (part === 'menus') {
  // Everything that can be chosen, from the title down. Menus go by name: each is walked through once.
  const leave = new Set(['language', 'leave', 'restart', 'playVR', 'enterVR', 'screen', 'drive', 'play', 'dev']);
  // Each menu is reached anew from the title, as a player would, so that nothing depends on what was tried before.
  const go = async (keys) => {
    if (g.films.run) g.films.stop();
    g.title(); await settled(); await run(1, false);
    for (const key of keys) {
      const i = g.menu.choices.findIndex((c) => c.key === key); if (i < 0) return false;
      g.menu.focus(i); g.menu.action('ok', true); await settled(); await run(2, false);
      if (g.phase === 'live') { await run(20, false); g.pause(); await run(1, false); }
    }
    return true;
  };
  const mute = (c) => c.label === undefined && L.t('menu.' + c.key) === 'menu.' + c.key, todo = [[]], [mine, shares] = one('share', '0/1').split('/').map(Number), branches = [];
  while (todo.length && problems.length < 30) {
    const keys = todo.shift(), way = ['title', ...keys].join(' > ');
    let there; await guard(way, async () => { there = await go(keys); await run(2); }); if (!there) continue;
    const { name, choices, panel } = g.menu, id = name + ':' + choices.map((c) => c.key).join(); if (seen.has(id) || keys.length > 8 || [...seen].filter((s) => s.startsWith(name + ':')).length > 1) continue;
    seen.add(id); if (args.includes('--say')) console.log(`${((performance.now()) / 1000).toFixed(0)} s, ${todo.length} to go: ${way} = ${name}`);
    if (!panel?.back && !['title', 'vrpage'].includes(name)) problems.push(`${way}: no way back from "${name}"`);
    if (choices.some(mute)) problems.push(`${way}: a line without words: ${choices.filter(mute).map((c) => c.key)}`);
    for (let i = 0; i < choices.length && g.menu.panel === panel; i++) await guard(`${way} (${choices[i].key})`, async () => { g.menu.focus(i); if (choices[i].adjust) for (const way2 of [1, -1]) for (let n = 0; n < 8; n++) g.menu.adjust(way2); await run(1, false); });
    for (const { key, disabled, adjust } of choices) if (!leave.has(key) && !disabled && !adjust && (keys.length !== 1 || branches.push(key) % shares === mine)) todo.push([...keys, key]);
  }
  console.log(`menus: ${seen.size} of them opened (${[...new Set([...seen].map((s) => s.split(':')[0]))].join(' ')})`);
}
if (part === 'race') {
  const drive = async (where, spec, seconds, camera = 'chase') => guard(where, async () => {
    g.enter((g.makeEvent ?? g.event)(spec), g.title); await settled(); g.world.auto = true; g.count = 0; g.view.cameraMode = camera;
    for (let i = 0; i < seconds * 60 && g.phase === 'live'; i++) g.advance(1 / 60); await run(4);
    if (g.phase === 'live') { g.pause(); await run(2); g.resume(); await run(2); }
  });
  await drive('one dry lap', { id: 'drive' }, 12);
  await drive('a pit stop in the rain', { id: 'custom', route: 'ridge', grid: 12, laps: 2, model: 'leto', weather: 'shower', light: 'night' }, 100, 'cockpit');
  await drive('a whole race', { id: 'custom', route: 'yard', grid: 4, laps: 1, model: 'miro', weather: 'clear', light: 'dusk' }, 200);
  console.log('race: ended in', g.phase, g.menu.name, 'with', g.menu.choices.map((c) => c.key).join(' '));
  if (g.phase !== 'results') problems.push('a whole race: never got to its results');
  for (const key of g.menu.choices.map((c) => c.key).filter((k) => ['compare', 'replay', 'photo', 'details'].includes(k))) await guard('results > ' + key, async () => { const i = g.menu.choices.findIndex((c) => c.key === key); if (i < 0) return; const back = g.menu.panel; g.menu.focus(i); g.menu.action('ok', true); await settled(); await run(30); g.menu.panel?.back?.(); await run(2); if (g.menu.panel !== back && !g.menu.choices.some((c) => c.key === 'replay')) g.menu.open(back); });
  await guard('photo from the pause', async () => { g.enter((g.makeEvent ?? g.event)({ id: 'drive' }), g.title); await settled(); g.world.auto = true; g.count = 0; await run(90); g.pause(); await run(2); g.photo.atPause(); await run(30); });
  for (let i = 0; i < 9; i++) await guard('lesson ' + i, async () => { g.title(); g.school.start(i); await settled(); await run(150); g.pause(); await run(1); });
}
if (rain) {
  if (g.phase !== 'live') problems.push('the landing page\'s race did not start by itself');
  if (g.view.furnished) problems.push('the garage was built before the first race');
  await guard('first race', async () => { g.world.auto = true; g.count = 0; await run(60); for (let i = 0; i < 400 * 60 && g.phase === 'live'; i++) g.advance(1 / 60); await run(3); });
  console.log('rain: ended in', g.phase, 'with', g.menu.choices.map((c) => c.key).join(' '));
  await guard('results > next', async () => { g.menu.action('ok', true); if (!g.rest) problems.push('the garage was built in one go'); await settled(); await run(3); });
  console.log('rain: then', g.phase, g.menu.name);
}
if (part === 'split') for (const seats of [2, 3, 4]) await guard(seats + ' seats', async () => {
  g.title(); g.local.open(); Object.assign(g.local, { yard: false, team: seats === 4 }); g.local.seats = ['keys1', 'keys2', 'touch1', 'touch2'].slice(0, seats).map((id) => ({ id, team: 0, ready: true })); g.local.start(); await settled(); g.world.auto = true; g.count = 0; await run(60);
  const rects = g.local.split?.rects;
  if (!rects) problems.push(`${seats} seats: no race, but ${g.phase} ${g.menu.name}`);
  for (const [i, b] of (rects ?? []).entries()) if (b.x < -1 || b.y < -1 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1 || b.w * b.h * seats < innerWidth * innerHeight * 0.7) problems.push(`${seats} seats: player ${i + 1}'s instruments are at ${JSON.stringify(b)} on a page of ${innerWidth}x${innerHeight}`);
  console.log(`split: ${seats} seats at ${(rects ?? []).map((b) => [b.x, b.y, b.w, b.h].map(Math.round).join(',')).join(' ')}`);
});
for (const p of problems.slice(0, 30)) console.log('BAD ', part, p);
console.log(part + (problems.length ? `: ${problems.length} wrong` : ': fine')); finished = true; process.exit(problems.length ? 1 : 0);

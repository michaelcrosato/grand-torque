/**
 * bare-vr.mjs — the VR visit without a headset or a browser (bare-headset.mjs says how). It shows no pictures and says nothing
 * of speed: vr.mjs does, with Meta's emulator in Chrome.
 *   node bench/bare-vr.mjs [out/source.html] [--part menus,visits,loading,hands,ends,memory]
 */
import { spawn } from 'node:child_process';
import v8 from 'node:v8';
import vm from 'node:vm';
import { wear } from './bare-headset.mjs';

const args = process.argv.slice(2), one = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const file = args[0] && !args[0].startsWith('--') ? args[0] : 'out/source.html', parts = one('part', 'menus,visits,loading,hands,ends,memory').split(',');

if (parts.length > 1) {
  let bad = 0; const queue = [...parts];
  const run = (part) => new Promise((done) => {
    const k = spawn(process.execPath, [import.meta.filename, file, '--part', part], { stdio: ['ignore', 'pipe', 'inherit'] });
    let said = ''; k.stdout.on('data', (b) => said += b); k.on('exit', (code, signal) => { if (code !== 0) bad++; console.log(`${part}\n${said.trim()}${signal ? `\nBAD  stopped: ${signal}` : ''}`); done(); });
  });
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await run(queue.shift()); }));
  console.log(bad ? `${bad} parts went wrong` : 'the visit works'); process.exit(bad ? 1 : 0);
}

const k = await wear(file), { X, sleep, state, check, settled, until, press, hold, stick, aim, place, choose, skip } = k, g = pitwall, v = g.vr, m = v.menu;
const chosen = () => g.menu.current?.key, garage = async () => { g.title(); await settled(); await sleep(150); };
const rows = () => [...new Set(m.list.zones.filter((z) => z.row !== undefined).map((z) => z.row))];
const line = (key) => { const i = g.menu.choices.findIndex((c) => c.key === key); return m.list.zones.find((z) => z.row === i); };
const point = (z, x = 80, y = 34) => aim(m.list, z.x + x, z.y + y);
/** Both hands on the rim, the wheel turned by so many degrees. */
const both = (deg, [x, y, z] = [0, -0.45, -0.25], r = 0.17) => { const a = deg * Math.PI / 180; for (const [side, s] of [['left', -1], ['right', 1]]) place(side, [x + s * r * Math.cos(a), y - s * r * Math.sin(a), z]); };
const turn = async (from, to) => { const n = Math.ceil(Math.abs(to - from) / 6); for (let i = 1; i <= n; i++) { both(from + (to - from) * i / n); await sleep(16); } await sleep(50); };
const elsewhere = () => ({ ...structuredClone(g.world.spec), id: 'custom', route: g.world.track.id === 'ridge' ? 'coast' : 'ridge' });
const out = async () => { await X.now.end(); await until(() => !v.active); await sleep(60); };
const door = () => g.menu.choices[0].run();

const all = {
  async menus() {
    await sleep(150); point(line('drive')); await sleep(200); check('pointing chooses', chosen() === 'drive');
    stick('left', 0, 1); await sleep(80); stick('left', 0, 0); await sleep(300); check('then the stick has the say', ['continue', 'club'].includes(chosen()), chosen());
    point(line('settings')); await sleep(200); check('until the pointer moves', chosen() === 'settings', chosen());
    await garage(); await choose('club'); await choose('routes'); await choose('custom'); await sleep(150);
    for (const at of [-1, 0]) {
      if (at === 0) { X.controllers.right.p = [0.2, 1.2, 3]; g.menu.focus(g.menu.items.length - 1); await sleep(150); }
      const z = m.list.zones.find((o) => o.row === rows().at(at)), key = g.menu.choices[z.row].key; point(z); await sleep(700);
      check(`the ${at ? 'last' : 'first'} line in sight stays under the pointer`, chosen() === key, [key, chosen(), m.top]);
    }
    await garage(); await choose('settings'); await choose('vroptions'); await sleep(150);
    const s = m.list.zones.find((z) => z.drag), was = v.likes.raise; aim(m.list, s.x + s.w * 0.8, s.y + 30); await sleep(100); hold('right', 'trigger', 1); await sleep(80); aim(m.list, s.x + s.w * 0.2, s.y + 30); await sleep(80); hold('right', 'trigger', 0); await sleep(80); check('a slider goes along with the hand', v.likes.raise !== was, v.likes.raise); v.likes.raise = was;
  },
  async visits() {
    check('starts in the garage', state().menu === 'title');
    await choose('drive'); check('the grid waits for the player', v.waiting); await press('right', 'trigger'); await sleep(300); check('then counts', g.count > -3 && g.count < 0);
    X.now.show('visible-blurred'); await sleep(100); const at = g.count; await sleep(200); check('the system menu pauses it', g.phase === 'pause' && g.count === at); X.now.show('visible'); await sleep(100); check('and it stays paused', g.phase === 'pause');
    await press('right', 'b'); await sleep(50); check('B goes on', g.phase === 'live'); await until(() => g.world.time > 1);
    X.now.show('hidden'); await sleep(200); check('taken off: paused', g.phase === 'pause'); X.now.show('visible'); await sleep(50); await press('right', 'b'); check('and on', g.phase === 'live');
    X.lost = true; await sleep(900); check('the room out of sight: paused', g.phase === 'pause'); X.lost = false; await sleep(60); await press('right', 'b'); check('and on', g.phase === 'live');
    const t = g.world.time; await out(); check('out: the page holds the race', g.phase === 'vrpage' && v.halted); door(); await settled(); check('in: where it was, paused', g.phase === 'pause' && state().place === 'seat' && Math.abs(g.world.time - t) < 0.2);
    await press('right', 'b'); g.pause(); await choose('settings'); await choose('vroptions'); await out(); check('out from the settings: held too', v.halted); door(); await settled(); check('in: paused', g.menu.name === 'paused'); g.resume();
    await skip(); await sleep(200); await settled(); check('the results', g.menu.name === 'results'); await out(); check('out from them: nothing held', !v.halted); door(); await settled(); check('in: the garage', g.menu.name === 'title');
    for (let i = 0; i < 6; i++) { await out(); door(); await settled(); } check('six more visits', v.active);
  },
  async loading() {
    const again = async () => { if (g.phase === 'vrpage') door(); else v.enter(); await until(() => v.active); await settled(); X.slowSet = 0; await sleep(120); };
    for (const wait of [0, 120, 400]) { g.enter(elsewhere(), g.title); await until(() => v.here === v.dark); await sleep(wait / 4); await out(); await sleep(wait); X.slowSet = 60; await again(); check(`out and in as a race loads, after ${wait} ms`, state().place === 'seat' && ['live', 'pause'].includes(g.phase)); }
    for (let i = 0; i < 6; i++) { await garage(); g.enter(elsewhere(), g.title); await until(() => v.here === v.dark); await X.now.end(); X.slowSet = 250; await until(() => !v.active); await until(() => boot.done > 60 + i * 6 || !v.loading); await again(); check('it ends as the door opens, ' + i, state().place === 'seat'); }
  },
  async hands() {
    const { left: L, right: R } = X.controllers;
    await choose('drive'); await sleep(200); both(0); await press('right', 'trigger'); await until(() => g.count > 0.1);
    hold('left', 'squeeze'); hold('right', 'squeeze'); hold('right', 'trigger', 0.6); await sleep(150); await turn(0, 40); check('both hands turn the wheel', Math.abs(Math.abs(state().wheel) - 40) < 6 && state().holds === '11' && state().gas > 0.2);
    hold('left', 'squeeze', 0); hold('right', 'squeeze', 0); await sleep(500); check('letting go never pauses', g.phase === 'live'); check('and the wheel comes back', Math.abs(state().wheel) < 25);
    L.connected = false; await sleep(200); check('one asleep: the dash says so', state().dash.includes(L10n('vr.wake')), state().dash); L.connected = true; await sleep(100);
    both(0); hold('left', 'squeeze'); hold('right', 'squeeze'); await sleep(150); const as = state().wheel; g.pause(); await sleep(100); place('right', [0.3, 0.1, -0.5]); await sleep(150); g.resume(); await sleep(160); check('hands moved in a pause turn no wheel', Math.abs(state().wheel - as) < 5, [as, state().wheel]); hold('left', 'squeeze', 0); hold('right', 'squeeze', 0); hold('right', 'trigger', 0); await sleep(100);
    g.pause(); await sleep(80); hold('left', 'y', 1); await sleep(300); check('Y out of the menu resets no car', g.phase === 'live' && !v.hands.command.reset); hold('left', 'y', 0);
    g.pause(); await sleep(80); hold('right', 'a', 1); await sleep(300); check('A out of the menu pulls no handbrake', g.phase === 'live' && !v.hands.command.hand); hold('right', 'a', 0); await sleep(60); hold('right', 'a', 1); await sleep(80); check('pressed anew it does', v.hands.command.hand); hold('right', 'a', 0);
    for (const c of [L, R]) c.hand = true; await sleep(300); check('bare hands: asks for the controllers', state().dash.includes(L10n('vr.wake')), state().dash); for (const c of [L, R]) c.hand = false; await sleep(100);
    X.head.q = [0, Math.sin(0.4), 0, Math.cos(0.4)]; X.head.p = [0.5, 1.2, 0.4]; X.recenter(); await sleep(100); check('recentred, and on', g.phase === 'live');
  },
  async ends() {
    for (const [what, act] of [['the trigger', async () => { hold('right', 'trigger', 1); await sleep(80); hold('right', 'trigger', 0); }], ['the stick', async () => { stick('left', 0, 0.9); await sleep(300); }], ['A', async () => press('right', 'a', 60)]]) {
      await garage(); for (const key of ['club', 'routes', 'test', 'box', 'play']) await choose(key); await sleep(100); v.waiting = false; v.greeted = true; await until(() => g.count > 0.2);
      g.world.auto = true; await until(() => g.phase !== 'live', 25000); await sleep(60); const z = m.list.zones.find((o) => o.row === 1); if (z) point(z, 60, 30); const was = [g.menu.name, chosen()]; await sleep(20); await act(); await sleep(150); check(what + ' as a lesson ends answers nothing', g.menu.name === was[0] && (what !== 'the stick' || chosen() === was[1]), [was, g.menu.name, chosen()]); stick('left', 0, 0); await sleep(700); await settled();
    }
  },
  async memory() {
    v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc');
    const models = Object.keys(g.profile.cars), weather = ['clear', 'damp', 'wet', 'shower'], light = ['morning', 'noon', 'sunset', 'dusk', 'night'], book = async () => { for (let i = 0; i < 4; i++) { gc(); await sleep(30); } return process.memoryUsage().arrayBuffers / 1e6; }, sizes = [];
    for (let i = 1; i <= 12; i++) { const s = elsewhere(); s.weather = weather[i % 4]; s.light = s.time = light[i % 5]; s.grid[0].model = models[i % models.length]; g.enter(s, g.title); await sleep(80); await settled(); v.waiting = false; g.count = 0; g.world.auto = true; await sleep(500); await garage(); if (i % 4 === 0) sizes.push(await book()); }
    check('twelve races take no more memory than eight', sizes[2] - sizes[1] < 8, sizes); console.log('     MB of arrays after 4, 8 and 12 races:', sizes.map((n) => n.toFixed(0)).join(', '));
  },
};
const L10n = (id) => window.L.t(id);
await k.enter();
let threw = 0;
try { await all[parts[0]](); } catch (e) { threw = 1; console.log('threw', e.stack.split('\n').slice(0, 4).join('\n'), JSON.stringify(state())); }
process.exit(k.report() || threw ? 1 : 0);

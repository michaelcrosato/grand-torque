/**
 * vr.mjs — plays the game with a headset on, in Meta's emulator, and checks what a player would trip over.
 *   node bench/vr.mjs --iwer iwer.js [--page out/source.html] [--part hands,visit,...] [--dir results/looks/vr] [--slow-timers]
 *
 *   hands    what the controllers do to the car: hold, turn, let go, stick, pedals, reset, pause
 *   visit    garage, race, results, once more, the second course, out in the middle of it, back in, and out for good
 *   menus    the menus a player meets, by pointing at them
 *   crawl    every menu that can be reached at all, with everything unlocked: does one lead nowhere? (six minutes)
 *   events   the Tour, driving tests, time trial, sector practice, a wet night with a pit stop
 *   odd      leaving at bad moments, the headset's own menu, a headset that says no, ten visits in a row
 *   ways     a Quest's own browser, a keyboard, a gamepad, bare hands
 *   smooth   how long the picture ever stands still, on a processor of a phone's speed
 *   memory   what's left behind by twelve races, course after course
 * Parts can run at the same time, each as its own command. Pictures of the left eye go to --dir. --slow-timers: the
 * page's timers only go off once a second while somebody is in VR, as if the browser took it for hidden.
 */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { QUEST, back, both, door, enter, hold, leave, look, pick, place, point, press, rim, settled, skip, state, stick, until, wear } from './headset.mjs';

const args = process.argv.slice(2), opt = (k, or) => { const i = args.indexOf('--' + k); return i < 0 ? or : args[i + 1]; };
const page = path.resolve(opt('page', 'out/source.html')), iwer = path.resolve(opt('iwer', 'iwer.js')), dir = opt('dir', 'results/looks/vr'); mkdirSync(dir, { recursive: true });
let bad = 0;
const check = (what, good, more) => { if (!good) bad++; console.log(good ? 'ok  ' : 'BAD ', what, good ? '' : JSON.stringify(more)); };
const wait = (p, ms) => p.waitForTimeout(ms), snap = async (p, name) => { await wait(p, 200); await look(p, path.join(dir, name + '.jpg')); };
const start = async (p) => { if ((await state(p)).waiting) await press(p, 'right', 'a-button'); };

const parts = {
  async hands(k) {
    const p = await k.visit(), is = async (what, ok) => { const s = await state(p); check(what, ok(s), s); };
    const turn = async (from, to, n = Math.ceil(Math.abs(to - from) / 9)) => { for (let i = 1; i <= n; i++) { await both(p, from + (to - from) * i / n); await wait(p, 26); } await wait(p, 60); };
    const grips = async (v) => { await hold(p, 'left', 'squeeze', v); await hold(p, 'right', 'squeeze', v); };
    await enter(p); await pick(p, 'drive'); await both(p, 0); await wait(p, 200);
    await is('the first grid waits for the driver', (s) => s.waiting && s.count === -3); await snap(p, 'hands-grid');
    const card = () => p.evaluate(() => !!pitwall.vr.menu.plate); await press(p, 'right', 'b-button'); await wait(p, 200); check('a pause there takes the card\'s place', !await card() && (await state(p)).menu === 'paused', await state(p)); await press(p, 'right', 'b-button'); await wait(p, 200); check('and the card is back after it', await card() && (await state(p)).waiting, await state(p));
    await hold(p, 'right', 'trigger', 1); await wait(p, 400); await is('a pulled trigger starts the count', (s) => !s.waiting && s.count < 0);
    await until(p, () => pitwall.count > 2.7); await is('kept pulled, it is the gas as the lights go out', (s) => s.gas === 1 && s.kmh > 15); await is('the dash says how to steer', (s) => /Grips/.test(s.dash)); await snap(p, 'hands-hint');
    await grips(1); await wait(p, 250); await is('hands in the lap take the wheel', (s) => s.holds === '11' && Math.abs(s.wheel) < 1);
    await turn(0, 45); await is('turned by 45 degrees: half lock', (s) => Math.abs(s.wheel - 45) < 4 && s.steer > 0.4 && s.steer < 0.55); await snap(p, 'hands-45');
    await turn(45, -45); await is('and the other way', (s) => Math.abs(s.wheel + 45) < 4 && s.steer < -0.4); await turn(-45, 0); await hold(p, 'right', 'trigger', 0.3);
    await turn(0, 135); await is('past the end of the wheel: full lock', (s) => s.wheel === 90 && s.steer === 1); await turn(135, 0); await is('level hands are still straight ahead', (s) => Math.abs(s.wheel) < 3);
    await turn(0, 30); await grips(0); await wait(p, 900); await is('let go: it straightens, and the race goes on', (s) => s.phase === 'live' && s.holds === '00' && Math.abs(s.wheel) < 6);
    await rim(p, 'right', 90); await wait(p, 60); await hold(p, 'right', 'squeeze', 1); await wait(p, 200); const way = () => p.evaluate(() => { const { wheel, right } = pitwall.vr.hands; return [wheel.around(right.place).angle * 57.3, wheel.turn * 57.3]; }), [hand0, wheel0] = await way(); for (let d = 90; d <= 145; d += 5) { await rim(p, 'right', d); await wait(p, 26); } await wait(p, 80); const [hand1, wheel1] = await way(); check('one hand pulls it round, exactly as far as it goes', hand1 - hand0 > 35 && Math.abs(wheel1 - wheel0 - hand1 + hand0) < 1.5, [hand0, hand1, wheel0, wheel1]); await snap(p, 'hands-one');
    await p.evaluate(() => { window.__guess = true; }); await wait(p, 1500); await is('a hand out of sight for long: straight, and the race goes on', (s) => s.phase === 'live' && Math.abs(s.wheel) < 4); await p.evaluate(() => { window.__guess = false; }); await hold(p, 'right', 'squeeze', 0); await both(p, 0); await wait(p, 600);
    await stick(p, 'left', 0.8, 0); await wait(p, 300); await is('the left stick steers, and the wheel goes along', (s) => s.steer > 0.5 && s.wheel > 10); await stick(p, 'left', 0, 0); await wait(p, 600); await is('and springs back', (s) => Math.abs(s.steer) < 0.05);
    await hold(p, 'right', 'a-button', 1); await wait(p, 120); await is('A is the handbrake', (s) => s.handbrake); await hold(p, 'right', 'a-button', 0);
    await hold(p, 'right', 'trigger', 0); await hold(p, 'left', 'trigger', 1); await wait(p, 300); await is('the left trigger brakes', (s) => s.brake === 1 && s.gas === 0); await hold(p, 'left', 'trigger', 0);
    const serial = await p.evaluate(() => pitwall.player.serial); await hold(p, 'left', 'y-button', 1); await wait(p, 1200); await hold(p, 'left', 'y-button', 0); check('Y held puts the car back on the road', await p.evaluate((n) => pitwall.player.serial > n, serial)); await wait(p, 900);
    await press(p, 'right', 'b-button'); await wait(p, 200); await is('B pauses', (s) => s.menu === 'paused'); await snap(p, 'hands-pause'); await press(p, 'right', 'b-button'); await wait(p, 200); await is('and goes on', (s) => s.phase === 'live');
    await press(p, 'right', 'b-button'); await wait(p, 250); await point(p, 'resume'); await hold(p, 'right', 'trigger', 1); await wait(p, 150); await is('Resume is not the gas', (s) => s.gas === 0); await wait(p, 600); await is('unless it stays pulled', (s) => s.phase === 'live' && s.gas === 1); await hold(p, 'right', 'trigger', 0);
    await p.evaluate(() => testXRDevice.quaternion.set(0, Math.sin(0.175), 0, Math.cos(0.175))); await hold(p, 'left', 'thumbstick', 1); await wait(p, 900); await hold(p, 'left', 'thumbstick', 0); await wait(p, 300); const yaw = await p.evaluate(() => 2 * Math.acos(Math.min(1, Math.abs(pitwall.vr.space.quaternion.w))) * 57.3); check('a stick held down looks straight ahead anew', Math.abs(yaw - 20) < 2, yaw);
    await p.evaluate(() => { for (const c of Object.values(testXRDevice.controllers)) c.connected = false; }); await wait(p, 500); await is('controllers asleep: the race goes on, and the dash says it', (s) => s.phase === 'live' && /Wake/.test(s.dash));
  },
  async visit(k) {
    const p = await k.visit(), at = async (what, ok) => { const s = await state(p); check(what, ok(s), s); };
    await enter(p); await at('the garage, with the menu', (s) => s.menu === 'title' && s.place === 'lobby' && /leaveVR/.test(s.choices)); await snap(p, 'visit-garage');
    await pick(p, 'drive'); await press(p, 'right', 'trigger'); await until(p, () => pitwall.count > 1); await at('a race', (s) => s.phase === 'live' && s.place === 'seat'); await skip(p); await wait(p, 300); await settled(p); await at('its results, at the wheel', (s) => s.menu === 'results' && s.place === 'seat'); await snap(p, 'visit-results');
    await pick(p, 'againrace'); await until(p, () => pitwall.count > 0.5); await at('once more, without the greeting', (s) => s.phase === 'live'); await back(p); await pick(p, 'leave'); await pick(p, 'confirm'); await at('leaving a race leads to the garage, not out of VR', (s) => s.menu === 'title' && s.place === 'lobby');
    await pick(p, 'club'); await pick(p, 'routes'); await pick(p, 'custom'); await p.evaluate(() => { const m = pitwall.menu; m.focus(m.choices.findIndex((c) => c.key === 'route')); m.adjust(1); }); await pick(p, 'play'); await until(p, () => pitwall.count > 1); check('the second course', await p.evaluate(() => pitwall.world.track.id === 'ridge')); await snap(p, 'visit-ridge');
    await leave(p); await wait(p, 300); await at('out in the middle of it: the page holds the race', (s) => s.menu === 'vrpage' && s.title === 'Paused'); await p.click('#menu [data-key=enterVR]'); await settled(p); await at('back in: paused, where it was', (s) => s.menu === 'paused' && s.place === 'seat'); await pick(p, 'resume'); await at('and on', (s) => s.phase === 'live');
    await back(p); await pick(p, 'leave'); await pick(p, 'confirm'); for (let i = 0; i < 4 && (await state(p)).menu !== 'title'; i++) await back(p); await pick(p, 'leaveVR').catch(() => {}); await until(p, () => !pitwall.vr.active); await at('Leave VR leaves VR', (s) => s.menu === 'vrpage');
  },
  async menus(k) {
    const p = await k.visit(); await enter(p);
    const walk = [['club'], ['routes'], ['tour'], ['quay', 'tourbrief'], '<', '<', ['test', 'tests'], ['weave', 'testbrief'], '<', '<', ['trial', 'raceoptions'], '<', ['practice', 'raceoptions'], '<', ['custom', 'raceoptions'], '<', '<', ['lift'], ['garage'], ['leto', 'vehicle'], ['finishshop'], '<', '<', '<', ['dealer'], '<', ['setup'], '<', '<', '<', ['settings'], ['vroptions'], '<', ['assists'], '<', ['controls'], '<', ['sound'], '<', '<'];
    for (const step of walk) { if (step === '<') { await back(p); continue; } const [key, name = key] = step; await pick(p, key); const s = await state(p); check(`${key} opens`, s.menu === name && s.place === 'lobby', s); await snap(p, 'menu-' + key); }
    const s = await state(p); check('and back at the title', s.menu === 'title', s);
    // The last car: on a screen its purchase takes a portrait of all five.
    await p.evaluate(() => { const q = pitwall.profile; for (const m of Object.keys(q.cars)) q.cars[m].owned = m !== 'miro'; q.credits = 60000; }); await pick(p, 'club'); await pick(p, 'lift'); await pick(p, 'dealer'); await pick(p, 'miro'); await pick(p, 'buy'); await pick(p, 'confirm'); const b = await state(p); check('buying the last car leads on', b.menu === 'acquisition', b); await pick(p, 'next'); const c = await state(p); check('and back to the dealer', c.menu === 'offer' && c.place === 'lobby', c);
  },
  async crawl(k) {
    const p = await k.visit(); await enter(p);
    await p.evaluate(() => { const g = pitwall, q = g.profile, all = Object.keys(q.cars); for (const m of all) q.cars[m].owned = true; Object.assign(q, { credits: 60000, tour: 4, complete: true, plate: true, portrait: true, collection: all.map((model) => ({ model, look: structuredClone(q.cars[model].look), setup: structuredClone(q.cars[model].setup) })), season: [{ id: 'final2', place: 1, time: 300, model: 'vela' }] }); window.__races = 0; g.enter = () => { window.__races++; }; });
    const see = () => p.evaluate(() => { const g = pitwall, v = g.vr, m = g.menu; return { id: m.name + ' ' + (document.querySelector('#menu .heading')?.textContent ?? ''), next: m.choices.filter((c) => !c.disabled && !c.adjust && c.key !== 'leaveVR').map((c) => c.key), ways: m.choices.length + !!m.panel?.back, fine: v.active && !!m.name && v.here === v.lobby && v.menu.list.mesh.visible && !v.menu.plate, races: window.__races }; });
    const go = async (key) => { await p.evaluate((key) => { const m = pitwall.menu; m.focus(m.choices.findIndex((c) => c.key === key), false, false); m.action('ok'); }, key); await wait(p, 160); await settled(p); };
    const seen = new Set(), queue = [[]];
    while (queue.length) {
      const way = queue.shift(); await p.evaluate(() => { pitwall.token++; pitwall.title(); window.__races = 0; }); await wait(p, 60); await settled(p); let s = await see();
      for (const key of way) if (s.next.includes(key)) { await go(key); s = await see(); }
      if (s.races) continue;
      if (!s.fine || !s.ways) check(`${way.join(' > ')} leads somewhere`, false, s);
      if (seen.has(s.id)) continue; seen.add(s.id); if (way.length < 7) for (const key of s.next) queue.push([...way, key]);
    }
    check(`${seen.size} menus, each with a way on or back`, seen.size > 50, [...seen]);
  },
  async events(k) {
    const p = await k.visit(), s = () => state(p); await enter(p); await pick(p, 'club'); await pick(p, 'routes'); await pick(p, 'tour');
    for (const id of ['quay', 'ridge', 'final1']) { if ((await s()).menu === 'tour') await pick(p, id); await pick(p, 'entry'); await start(p); await skip(p); await wait(p, 250); const r = await s(); check(`the Tour's ${id} ends in its results`, r.menu === 'results', r); await snap(p, 'tour-' + id); await pick(p, 'next'); if ((await s()).menu === 'acquisition') { await snap(p, `tour-${id}-prize`); await pick(p, 'next'); } const n = await s(); check('and leads to the next event', n.menu === 'tourbrief', n); }
    await p.evaluate(() => pitwall.club()); await settled(p); await pick(p, 'routes'); await pick(p, 'test');
    for (const id of await p.evaluate(() => pitwall.menu.choices.map((c) => c.key).slice(0, 4))) { await pick(p, id); await pick(p, 'play'); await start(p); await until(p, () => pitwall.count > 1.2); await snap(p, 'test-' + id); await skip(p); await wait(p, 250); const r = await s(); check(`driving test ${id}`, r.menu === 'assessment', r); await pick(p, 'test'); }
    await back(p); await pick(p, 'trial'); await pick(p, 'play'); await start(p); await skip(p, 'g.player.timing.laps.length > 0'); await hold(p, 'left', 'trigger', 0.8); await until(p, () => { const q = pitwall.view.pacer; return q?.pose && Math.hypot(q.pose.x - pitwall.player.x, q.pose.z - pitwall.player.z) > 14; }); await hold(p, 'left', 'trigger', 0); check('a time trial brings its ghost', await p.evaluate(() => pitwall.view.pacer.car.root.visible)); await snap(p, 'trial-ghost'); await back(p); await pick(p, 'leave'); await pick(p, 'confirm'); await back(p);
    while ((await s()).menu !== 'title') await back(p);
    await pick(p, 'drive'); await p.evaluate(() => { const g = pitwall; g.enter({ ...structuredClone(g.world.spec), id: 'custom', weather: 'wet', light: 'night', time: 'night', service: true, laps: 3 }, g.title); }); await wait(p, 300); await settled(p); await start(p); await until(p, () => pitwall.count > 1); await press(p, 'left', 'x-button'); await wait(p, 200); check('a wet night: X asks for new tyres', /Pit/.test((await s()).dash), await s()); await snap(p, 'wet-night');
    await skip(p, "g.player.service.state === 'in'"); await until(p, () => pitwall.player.service.state === 'box', 40000); await wait(p, 500); check('the crew changes them', /Release/.test((await s()).dash), await s()); await snap(p, 'pit-box'); await until(p, () => pitwall.player.service.state === 'out', 40000); check('and it goes on', (await s()).phase === 'live', await s());
  },
  async odd(k) {
    const at = async (p) => { const s = await state(p); return [s.phase, s.menu, s.place].join('/'); }, home = 'title/title/lobby';
    const cases = {
      'leaves while the garage loads, and comes back': async (p) => { await door(p); await p.click('#preloadVR'); await until(p, () => pitwall.vr.active && pitwall.vr.here); await wait(p, 500); await leave(p); await until(p, () => pitwall.phase === 'vrpage', 60000); await p.click('#menu [data-key=enterVR]'); await settled(p); return await at(p) === home; },
      'leaves while a race loads: it waits': async (p) => { await enter(p); await p.evaluate(() => { const g = pitwall; g.enter({ ...structuredClone(g.world.spec), id: 'custom', route: 'ridge' }, g.title); }); await until(p, () => pitwall.vr.here === pitwall.vr.dark); await leave(p); await until(p, () => !pitwall.vr.loading, 60000); await wait(p, 300); await p.click('#menu [data-key=enterVR]'); await settled(p); return await at(p) === 'pause/paused/seat'; },
      'leaves from the results: the garage is next': async (p) => { await enter(p); await pick(p, 'drive'); await start(p); await skip(p); await wait(p, 200); await leave(p); await wait(p, 200); await p.click('#menu [data-key=enterVR]'); await settled(p); return await at(p) === home; },
      'the headset\'s own menu pauses the race': async (p) => { await enter(p); await pick(p, 'drive'); await start(p); await until(p, () => pitwall.count > 1); await p.evaluate(() => testXRDevice.updateVisibilityState('visible-blurred')); await wait(p, 400); const t = await p.evaluate(() => pitwall.world.time); await wait(p, 400); const still = t === await p.evaluate(() => pitwall.world.time); await p.evaluate(() => testXRDevice.updateVisibilityState('visible')); await wait(p, 300); return still && await at(p) === 'pause/paused/seat'; },
      'a headset that says no: the page says so, and offers it again': async (p) => { await door(p); await until(p, () => pitwall.phase === 'vrpage', 60000); await p.evaluate(() => { const x = navigator.xr, was = x.requestSession.bind(x); window.__no = true; Object.defineProperty(x, 'requestSession', { configurable: true, value: (...a) => window.__no ? Promise.reject(new DOMException('no', 'NotAllowedError')) : was(...a) }); }); await p.click('#menu [data-key=enterVR]'); await wait(p, 400); const said = await p.evaluate(() => document.querySelector('#menu .detail')?.textContent); await p.evaluate(() => { window.__no = false; }); await p.click('#menu [data-key=enterVR]'); await settled(p); return /did not start/.test(said) && await at(p) === home; },
      'ten times in and out': async (p) => { await door(p); await until(p, () => pitwall.phase === 'vrpage', 60000); for (let i = 0; i < 10; i++) { await p.click('#menu [data-key=enterVR]'); await settled(p); await leave(p); await wait(p, 80); } await p.click('#menu [data-key=enterVR]'); await settled(p); return await at(p) === home; },
    };
    for (const [what, run] of Object.entries(cases)) { const p = await k.visit(); try { const ok = await run(p); check(what, ok, await state(p)); } catch (e) { check(what, false, String(e).split('\n')[0] + ' ' + JSON.stringify(await state(p).catch(() => null))); } await p.close(); }
  },
  async ways(k) {
    let p = await k.visit('&vr=0'); await until(p, () => window.pitwall?.menu.name === 'title' && !pitwall.rest, 90000); check('vr=0 is the flat game, with a way into VR', /playVR/.test((await state(p)).choices), await state(p)); await p.close();
    p = await k.visit(''); await enter(p); check('a Quest\'s browser gets VR by itself, and the garage', (await state(p)).menu === 'title');
    await p.keyboard.press('ArrowDown'); await wait(p, 200); check('arrow keys move through the menu', (await state(p)).at === 'club', await state(p)); await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); await wait(p, 300); await settled(p); await p.keyboard.press('Enter'); await p.keyboard.down('ArrowUp'); await until(p, () => pitwall.count > 2); await p.keyboard.down('ArrowLeft'); await wait(p, 400); const key = await p.evaluate(() => [pitwall.player.speed > 4, pitwall.player.steer < -0.1, pitwall.vr.hands.pose() === null]); check('a keyboard drives, and the driver holds the wheel', key.every(Boolean), key); await p.keyboard.up('ArrowLeft'); await p.keyboard.up('ArrowUp'); await hold(p, 'right', 'trigger', 1); await wait(p, 600); check('a pulled trigger takes over again', (await state(p)).gas === 1, await state(p)); await hold(p, 'right', 'trigger', 0); await back(p); await pick(p, 'leave'); await pick(p, 'confirm');
    await p.evaluate(() => window.__plug()); await wait(p, 300); const button = async (i, v) => { await p.evaluate(([i, v]) => { const q = window.__pad; q.buttons[i].value = v; q.buttons[i].pressed = v > 0.5; q.timestamp++; }, [i, v]); await wait(p, 120); }; await button(0, 1); await button(0, 0); await wait(p, 300); await settled(p); await start(p); await button(7, 1); await until(p, () => pitwall.count > 2.4); await p.evaluate(() => { window.__pad.axes[0] = 0.8; window.__pad.timestamp++; }); await wait(p, 400); const pad = await p.evaluate(() => [pitwall.player.speed > 4, pitwall.player.steer > 0.1, !pitwall.vr.hands.driving]); check('a gamepad chooses and drives', pad.every(Boolean), pad); await p.close();
    p = await k.visit(); await door(p); await p.evaluate(() => { testXRDevice.primaryInputMode = 'hand'; }); await p.click('#preloadVR'); await settled(p); await wait(p, 400);
    await p.evaluate(() => { const v = pitwall.vr, { list } = v.menu, z = list.zones.find((o) => o.row === 0), b = list.mesh, V = b.position.constructor, Q = b.quaternion.constructor, to = new V(((z.x + z.w * 0.3) / list.pen.w - 0.5) * list.wide * b.scale.x, (0.5 - (z.y + z.h / 2) / list.pen.h) * list.tall * b.scale.y, 0).applyQuaternion(b.quaternion).add(b.position), from = new V(0.2, -0.3, -0.3), q = new Q().setFromUnitVectors(new V(0, 0, -1), to.sub(from).normalize()), h = testXRDevice.hands.right; h.position.set(from.x, from.y + 1.6, from.z); h.quaternion.set(q.x, q.y, q.z, q.w); });
    const pinch = async () => { for (const v of [1, 0]) { await p.evaluate((v) => testXRDevice.hands.right.updatePinchValue(v), v); await wait(p, 200); } }; await pinch(); await wait(p, 300); await settled(p); check('a pinch chooses', (await state(p)).phase === 'live', await state(p)); await pinch(); await until(p, () => pitwall.count > 1); await wait(p, 200); check('and the dash asks for a controller', /Wake/.test((await state(p)).dash), await state(p));
  },
  async smooth(k) {
    const p = await k.visit(); await door(p); await p.evaluate(() => { window.__gaps = []; const v = pitwall.vr, was = v.frame.bind(v); let last = 0; v.frame = (...a) => { const t = performance.now(); if (last) window.__gaps.push(t - last); last = t; return was(...a); }; });
    const worst = async (what, most) => { const g = await p.evaluate(() => window.__gaps.splice(0)); const w = Math.max(0, ...g); check(`${what}: the longest standstill is ${Math.round(w)} ms`, w < most, g.filter((x) => x > 60).map(Math.round)); };
    const t = Date.now(); await p.click('#preloadVR'); await settled(p); console.log('     in the garage', Date.now() - t, 'ms after the click'); await worst('loading', 400); await wait(p, 800); await worst('the garage', 80);
    await pick(p, 'drive'); await start(p); await until(p, () => pitwall.count > 0.2, 60000); await worst('to the grid', 250); await p.evaluate(() => { pitwall.world.auto = true; }); await until(p, () => pitwall.world.time > 20, 60000); await worst('twenty seconds of a race', 120); await p.evaluate(() => pitwall.club()); await settled(p); await wait(p, 600); await worst('back to the garage, with another car in it', 400);
  },
  async memory(k) {
    const p = await k.visit(); await enter(p); const count = () => p.evaluate(() => ({ ...window.__gl })), go = async (i) => { await p.evaluate((i) => { const g = pitwall; g.enter({ ...structuredClone(g.world.spec), id: 'custom', route: i % 2 ? 'ridge' : 'coast' }, g.title); }, i); await wait(p, 250); await settled(p); await wait(p, 300); };
    for (let i = 1; i <= 4; i++) await go(i); const a = await count(); for (let i = 5; i <= 12; i++) await go(i); const b = await count(); console.log('     after 4 races', JSON.stringify(a), '\n     after 12     ', JSON.stringify(b)); check('twelve races leave nothing big behind', b.renderbuffers <= a.renderbuffers && b.framebuffers <= a.framebuffers && b.textures <= a.textures + 2 && b.vaos <= a.vaos + 20 && b.megabytes <= a.megabytes + 4, b);
  },
};
/** Counts what the page asks of WebGL and gives back. */
const ledger = `{ const P = WebGL2RenderingContext.prototype, C = window.__gl = { textures: 0, framebuffers: 0, renderbuffers: 0, vaos: 0, programs: 0, megabytes: 0 }, size = new WeakMap(), bound = {}; for (const [k, n] of [['Texture', 'textures'], ['Framebuffer', 'framebuffers'], ['Renderbuffer', 'renderbuffers'], ['VertexArray', 'vaos'], ['Program', 'programs'], ['Buffer', '']]) { const c = P['create' + k], d = P['delete' + k]; P['create' + k] = function () { if (n) C[n]++; return c.call(this); }; P['delete' + k] = function (o) { if (o) { if (n) C[n]--; C.megabytes -= size.get(o) ?? 0; size.delete(o); } return d.call(this, o); }; } const bind = P.bindBuffer, fill = P.bufferData; P.bindBuffer = function (t, b) { bound[t] = b; return bind.call(this, t, b); }; P.bufferData = function (t, x, ...r) { const b = bound[t], mb = (typeof x === 'number' ? x : x?.byteLength ?? 0) / 1e6; if (b) { C.megabytes += mb - (size.get(b) ?? 0); size.set(b, mb); } return fill.call(this, t, x, ...r); }; }`;
const how = { ways: { ua: QUEST }, smooth: { cores: '16-19', slow: 1.65 }, memory: { before: ledger } };
for (const name of opt('part', Object.keys(parts).join(',')).split(',')) {
  const k = await wear(page, iwer, { ...how[name], slowTimers: args.includes('--slow-timers') }), t = Date.now(); console.log('==', name);
  try { await parts[name](k); } catch (e) { check(name + ' goes through', false, String(e.stack ?? e).split('\n').slice(0, 3).join(' ')); }
  for (const s of await k.close()) check('nothing goes wrong on the page', /VR did not start NotAllowedError/.test(s), s);
  console.log('    ', ((Date.now() - t) / 1000).toFixed(0), 's');
}
console.log(bad ? `${bad} BAD` : 'all as it should be'); process.exit(bad ? 1 : 0);

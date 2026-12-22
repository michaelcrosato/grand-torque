/**
 * headset.mjs — a headset for tests: Meta's WebXR emulator, its two controllers, and pictures of what an eye sees.
 *
 * `iwer`: the emulator (iwer, bundled as an init script), followed by review-layer.js from game-performance-log, which
 * gives its layer the framebuffer that three.js asks for. Three things are put right here, so that it behaves like a
 * headset: it doesn't wipe what was drawn, it knows where the controllers are, and the page's own clock
 * (requestAnimationFrame) stands still while somebody is in VR. `slowTimers` holds the page's timers back as well.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from './server.mjs';
import { PROFILES, open } from './browser.mjs';

const probe = readFileSync(new URL('probe.js', import.meta.url), 'utf8').replace(/^.*getGamepads.*$/m, '');
/** Runs in the page before anything else: a gamepad to plug in, and a clock that stops. */
function before(slowTimers) {
  window.__pad = null;
  Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, writable: true, value: () => window.__pad ? [window.__pad] : [] });
  window.__plug = () => {
    window.__pad = { id: 'Test Pad (Vendor: 045e Product: 028e)', index: 0, connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: window.__pad }));
  };
  const real = window.requestAnimationFrame.bind(window), later = window.setTimeout.bind(window), held = [];
  window.__ownFrame = real; window.__worn = false;
  window.requestAnimationFrame = (f) => real(function step(t) { if (window.__worn) held.push(step); else f(t); });
  if (slowTimers) window.setTimeout = (f, ms = 0, ...a) => later(f, window.__worn ? Math.max(1000, ms) : ms, ...a);
  window.__wear = (on) => { window.__worn = on; if (!on) for (const step of held.splice(0)) real(step); };
}
/** And after the emulator is in place. */
function after() {
  testXRDevice.frameClearEnabled = false;
  window.__guess = false;
  Object.defineProperty(XRPose.prototype, 'emulatedPosition', { configurable: true, get: () => window.__guess });
  const x = navigator.xr, ask = x.requestSession.bind(x);
  Object.defineProperty(x, 'requestSession', { configurable: true, value: async (...a) => { const s = await ask(...a); window.__wear(true); s.addEventListener('end', () => window.__wear(false)); return s; } });
}

export const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/41.2.0.0.0 Chrome/140.0.0.0 VR Safari/537.36';
/** `first`: a script to run in the page ahead of everything else. */
export async function wear(page, iwer, { ua = '', slowTimers = false, cores = '0-31', slow = 1, before: first = '' } = {}) {
  const P = PROFILES.desktop, server = await serve({ pages: { game: page } }), said = new Set();
  const { browser, context } = await open({ ...P, slow, ...(ua ? { ua } : {}) }, { cores });
  const emulator = readFileSync(iwer, 'utf8').replaceAll('globalThis.requestAnimationFrame(', 'globalThis.__ownFrame(');
  const visit = async (query = '&vr=1', lang = 'en') => {
    const p = await context.newPage();
    p.on('pageerror', (e) => said.add('page error ' + String(e.stack || e).slice(0, 500)));
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall|index count of 0/.test(m.text())) said.add(m.type() + ' ' + m.text().slice(0, 300)); });
    if (first) await p.addInitScript(first);
    await p.addInitScript(before, slowTimers);
    await p.addInitScript(emulator);
    await p.addInitScript(after);
    await p.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: P.hw, memory: P.memory, platform: P.platform })};${probe}`);
    await p.goto(`http://localhost:${server.port}/games/game.html?inspect&lang=${lang}${query}`);
    return p;
  };
  const close = async () => {
    for (const p of context.pages()) { const e = await p.evaluate(() => window.pitwall?.view.r.getContext?.().getError?.()).catch(() => 0); if (e) said.add('WebGL error ' + e); }
    await browser.close(); server.close();
    return [...said];
  };
  return { context, visit, said, close };
}

// ---- The way in ----------------------------------------------------------------------------------------------------
export const until = (p, test, ms = 20000) => p.waitForFunction(test, null, { timeout: ms, polling: 50 });
/** In a place, with open eyes, and nothing left to load. */
export const settled = (p, ms = 60000) => until(p, () => { const v = pitwall.vr; return v.active && !v.loading && v.here === v.wanted && v.shade === 0; }, ms);
export const door = (p) => p.waitForSelector('#preloadVR.door:not([hidden])', { timeout: 60000 });
export const enter = async (p) => { await door(p); await p.click('#preloadVR'); await settled(p); await p.waitForTimeout(300); };
export const leave = async (p) => { await p.evaluate(() => pitwall.vr.session.end()); await until(p, () => !pitwall.vr.active); };

// ---- The controllers -----------------------------------------------------------------------------------------------
export const hold = (p, hand, button, v = 1) => p.evaluate(([h, b, v]) => testXRDevice.controllers[h].updateButtonValue(b, v), [hand, button, v]);
/** Down and up again, each long enough for a picture to see it. */
export const press = async (p, hand, button, ms = 90) => { for (const v of [1, 0]) { await hold(p, hand, button, v); await p.waitForTimeout(ms); } };
export const stick = (p, hand, x, y) => p.evaluate(([h, x, y]) => testXRDevice.controllers[h].updateAxes('thumbstick', x, y), [hand, x, y]);
/** Holds a controller somewhere, as seen from the eyes: metres to the right, up and back; degrees up, to the left and over. */
export const place = (p, side, [x, y, z], [pitch = 0, yaw = 0, roll = 0] = []) => p.evaluate(([side, x, y, z, ...turn]) => {
  const { origin } = pitwall.vr.here, V = origin.position.constructor, Q = origin.quaternion.constructor, back = origin.quaternion.clone().invert(), [a, b, c] = turn.map((d) => d * Math.PI / 180);
  const at = new V(x, y, z).sub(origin.position).applyQuaternion(back), q = back.multiply(new Q().setFromAxisAngle(new V(0, 1, 0), b)).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), a)).multiply(new Q().setFromAxisAngle(new V(0, 0, 1), c));
  const hand = testXRDevice.controllers[side]; hand.position.set(at.x, at.y + 1.6, at.z); hand.quaternion.set(q.x, q.y, q.z, q.w);
}, [side, x, y, z, pitch, yaw, roll]);
/** Both hands held in front of the player like on a wheel of their own, turned by `deg`. */
export const both = async (p, deg, [x, y, z] = [0, -0.45, -0.25], r = 0.17) => { const a = deg * Math.PI / 180; for (const [side, s] of [['left', -1], ['right', 1]]) await place(p, side, [x + s * r * Math.cos(a), y - s * r * Math.sin(a), z], [20, 0, -deg]); };
/** A hand on the car's wheel: `deg` clockwise from its top. */
export const rim = async (p, side, deg) => {
  const at = await p.evaluate((deg) => { const { hub } = pitwall.vr.hands.wheel, V = hub.constructor, a = deg * Math.PI / 180, car = new V(0, 0.172 * Math.cos(a), 0.172 * Math.sin(a)).applyAxisAngle(new V(0, 0, 1), -0.207).add(hub); return [car.z, car.y, -car.x]; }, deg);
  await place(p, side, at, [20, 0, 0]);
};
/** Points a controller at a line of the menu, by its key. Long lists are gone through with the stick, as a player would. */
export async function point(p, key, hand = 'right') {
  for (let i = 0; i < 40; i++) {
    const at = await p.evaluate(([key, hand]) => {
      const g = pitwall, { list } = g.vr.menu, row = g.menu.choices.findIndex((c) => c.key === key);
      if (row < 0) return { none: g.menu.name + ': ' + g.menu.choices.map((c) => c.key).join(' ') };
      // The board is painted a moment after the menu opens.
      if (g.vr.menu.stale || g.vr.menu.about !== g.menu.panel) return {};
      const zone = list.zones.find((z) => z.row === row); if (!zone) return { way: row > g.menu.index ? 1 : -1 };
      const b = list.mesh, V = b.position.constructor, Q = b.quaternion.constructor, { origin } = g.vr.here, back = origin.quaternion.clone().invert();
      const spot = (v) => v.sub(origin.position).applyQuaternion(back), to = spot(new V(((zone.x + zone.w * 0.3) / list.pen.w - 0.5) * list.wide * b.scale.x, (0.5 - (zone.y + zone.h / 2) / list.pen.h) * list.tall * b.scale.y, 0).applyQuaternion(b.quaternion).add(b.position));
      const from = spot(new V(hand === 'left' ? -0.2 : 0.2, -0.35, -0.3)), q = new Q().setFromUnitVectors(new V(0, 0, -1), to.sub(from).normalize()), c = testXRDevice.controllers[hand];
      c.position.set(from.x, from.y + 1.6, from.z); c.quaternion.set(q.x, q.y, q.z, q.w); return { ok: true };
    }, [key, hand]);
    if (at.none) throw new Error(`no "${key}" in ${at.none}`);
    if (at.ok) return p.waitForTimeout(170);
    if (!at.way) { await p.waitForTimeout(50); continue; }
    await stick(p, 'left', 0, at.way); await p.waitForTimeout(60); await stick(p, 'left', 0, 0); await p.waitForTimeout(90);
  }
  throw new Error(`never saw "${key}"`);
}
/** Points at a line and pulls the trigger. */
export const pick = async (p, key) => { await point(p, key); await press(p, 'right', 'trigger'); await p.waitForTimeout(220); await settled(p); };
export const back = async (p) => { await press(p, 'right', 'b-button'); await p.waitForTimeout(200); await settled(p); };

// ---- What's going on -----------------------------------------------------------------------------------------------
export const state = (p) => p.evaluate(() => {
  const g = window.pitwall, v = g?.vr, w = v?.hands.wheel, c = g?.player, o = v?.hands.command; if (!g) return null;
  return { phase: g.phase, menu: g.menu.name, at: g.menu.current?.key, place: ['', 'lobby', 'seat', 'dark'].find((k) => k && v.here && v[k] === v.here) ?? '', title: document.querySelector('#menu .heading')?.textContent, choices: g.menu.choices.map((x) => x.key).join(' '), waiting: v.waiting, count: +g.count.toFixed(1), time: +(g.world?.time ?? 0).toFixed(2), kmh: Math.round((c?.speed ?? 0) * 3.6), wheel: +(w.turn * 57.3).toFixed(1), reach: +(w.reach * 57.3).toFixed(1), holds: w.holds.map((x) => +!!x).join(''), steer: +o.steer.toFixed(3), gas: +o.gas.toFixed(2), brake: +o.brake.toFixed(2), handbrake: o.hand, dash: v.seat?.dash.key ?? '' };
});
/** The game's own driver takes the car on, faster than life, until `test` (of the game) holds or the race is over. */
export const skip = (p, test = 'false') => p.evaluate(async (test) => { const g = pitwall, there = new Function('g', `return ${test}`); g.vr.waiting = false; g.world.auto = true; for (let i = 0; i < 60 * 900 && g.phase === 'live' && !there(g); i++) { g.advance(1 / 60); if (i % 240 === 0) await new Promise((r) => setTimeout(r, 0)); } g.world.auto = false; }, test);
/** What the eyes see, as a jpeg: 'left', 'right' or 'both'. */
export async function look(p, file, eye = 'left') {
  const jpg = await p.evaluate(async (eye) => {
    const g = pitwall, s = g.vr.session, layer = s.renderState.baseLayer, gl = g.view.r.getContext(), w = layer.framebufferWidth, h = layer.framebufferHeight;
    const px = await new Promise((done) => s.requestAnimationFrame(() => s.requestAnimationFrame(() => { const b = new Uint8Array(w * h * 4), old = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, layer.framebuffer); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old); done(b); })));
    const x0 = eye === 'right' ? w >> 1 : 0, cw = eye === 'both' ? w : w >> 1, c = new OffscreenCanvas(cw, h), x = c.getContext('2d'), d = x.createImageData(cw, h);
    for (let y = 0; y < h; y++) d.data.set(px.subarray(((h - 1 - y) * w + x0) * 4, ((h - 1 - y) * w + x0 + cw) * 4), y * cw * 4);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255;
    x.putImageData(d, 0, 0); const b = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768));
    return btoa(t);
  }, eye);
  writeFileSync(path.resolve(file), Buffer.from(jpg, 'base64'));
}

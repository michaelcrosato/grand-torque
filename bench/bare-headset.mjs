/**
 * bare-headset.mjs — a visit with a headset on, without a headset, a browser or a graphics card: bare.mjs's page with a
 * stand-in for WebXR (sessions, frames, two controllers) and a WebGL2 that draws nothing but keeps books: what's made and
 * freed, and use of what's gone. The game and three.js's own XR code run as they are. bare-vr.mjs has the checks.
 */
import path from 'node:path';
import { openPage } from './bare.mjs';

const say = console.log.bind(console);

/** Opens the page with a headset at hand. What it gives moves hands, presses buttons and points at boards. */
export async function wear(file, { lang = 'en', query = '', store = {}, ...o } = {}) {
  const complaints = new Set(); let X, gl; const unknown = new Set();
  const page = await openPage(path.resolve(file), { query: `inspect&lang=${lang}${query}`, store, before(G) {
    X = headset(G, { ua: QUEST, ...o });
    const H = G.HTMLCanvasElement.prototype, was = H.getContext;
    H.getContext = function (kind, ...a) { if (kind === 'webgl2') return this.__gl ??= gl = fakeGL(this, complaints); return was.call(this, kind, ...a); };
    // The page's own clock stands still in a headset.
    const real = G.requestAnimationFrame, held = []; G.requestAnimationFrame = (f) => real(function step(t) { if (G.__worn) { held.push(step); return; } f(t); });
    const iv = setInterval(() => { if (!G.__worn) for (const s of held.splice(0)) real(s); }, 10); iv.unref?.();
    let words; Object.defineProperty(G, 'L', { configurable: true, get: () => words, set(all) { const t = all.t; all.t = (id, ...m) => { if (!all.has(id)) unknown.add(id); return t(id, ...m); }; words = all; } });
    const warn = console.warn; console.warn = (...a) => { const s = a.map((x) => x?.stack ?? String(x)).join(' '); if (/GLSL|Multiple instances|THREE\.WebGPURenderer: WebGPU is not/.test(s)) return; complaints.add('warn ' + s.slice(0, 700)); };
    const error = console.error; console.error = (...a) => complaints.add('error ' + a.map((x) => x?.stack ?? String(x)).join(' ').slice(0, 700));
    o.before?.(G, X);
  } });
  const g = () => pitwall, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (test, ms = 60000, what = '') => { const t = Date.now(); while (!test()) { if (boot.failed) throw new Error('boot failed ' + document.querySelector('#future')?.textContent); if (Date.now() - t > ms) throw new Error('waited for ' + (what || test) + ' ' + JSON.stringify(state())); await sleep(8); } };
  const settled = (ms) => until(() => { const v = pitwall.vr; return v.active && !v.loading && v.here && v.here === v.wanted && v.shade === 0; }, ms, 'settled');
  const enter = async () => { await until(() => !document.querySelector('#preloadVR').hidden && document.querySelector('#preloadVR').onclick || pitwall.phase === 'vrpage'); if (pitwall.phase === 'vrpage') pitwall.vr.enter(); else document.querySelector('#preloadVR').onclick(); await settled(); };
  const btn = { trigger: 0, squeeze: 1, stick: 3, a: 4, b: 5, x: 4, y: 5 };
  const hold = (side, b, v = 1) => { const c = X.controllers[side], q = c.buttons[btn[b]], was = q.pressed; q.value = v; q.pressed = v > 0.5; const s = X.now; if (s && c.source && (b === 'trigger' || b === 'squeeze')) { const n = b === 'trigger' ? 'select' : 'squeeze'; if (q.pressed && !was) s.fire(n + 'start', side); if (!q.pressed && was) { s.fire(n, side); s.fire(n + 'end', side); } } };
  const press = async (side, b, ms = 50) => { hold(side, b, 1); await sleep(ms); hold(side, b, 0); await sleep(ms); };
  const stick = (side, x, y) => { const a = X.controllers[side].axes; a[2] = x; a[3] = y; };
  /** Points a hand's ray at a spot of a board (its picture's pixels). */
  const aim = (board, x, y, side = 'right') => { const { origin } = pitwall.vr.here, m = board.mesh, V = m.position.constructor, Q = m.quaternion.constructor, back = origin.quaternion.clone().invert(), at = (v) => v.sub(origin.position).applyQuaternion(back);
    const to = at(new V((x / board.pen.w - 0.5) * board.wide * m.scale.x, (0.5 - y / board.pen.h) * board.tall * m.scale.y, 0).applyQuaternion(m.quaternion).add(m.position)), from = at(new V(side === 'left' ? -0.2 : 0.2, -0.35, -0.3)), q = new Q().setFromUnitVectors(new V(0, 0, -1), to.sub(from).normalize()), c = X.controllers[side]; c.p = [from.x, from.y, from.z]; c.q = [q.x, q.y, q.z, q.w]; };
  const place = (side, [x, y, z]) => { const { origin } = pitwall.vr.here, V = origin.position.constructor, v = new V(x, y, z).sub(origin.position).applyQuaternion(origin.quaternion.clone().invert()); X.controllers[side].p = [v.x, v.y, v.z]; };
  const keys = () => pitwall.menu.choices.map((c) => c.key);
  const choose = async (key) => { const m = pitwall.menu, i = m.choices.findIndex((c) => c.key === key); if (i < 0) throw new Error(`no ${key} in ${m.name}: ${keys().join(' ')}`); m.focus(i, false, true); m.action('ok'); await sleep(30); await settled(); };
  const state = () => { const p = pitwall, v = p.vr, w = v.hands.wheel, o = v.hands.command, c = p.player; return { phase: p.phase, menu: p.menu.name, place: ['lobby', 'seat', 'dark'].find((k) => v.here && v[k] === v.here) ?? '', active: v.active, loading: v.loading, waiting: v.waiting, count: +p.count.toFixed(2), time: +(p.world?.time ?? 0).toFixed(2), kmh: Math.round((c?.speed ?? 0) * 3.6), wheel: +(w.turn * 57.3).toFixed(1), holds: w.holds.map((h) => +!!h).join(''), steer: +o.steer.toFixed(3), gas: +o.gas.toFixed(2), brake: +o.brake.toFixed(2), dash: v.seat?.dash.key ?? '', plate: !!v.menu?.plate }; };
  const skip = async (test = () => false) => { const p = pitwall; p.vr.waiting = false; p.world.auto = true; for (let i = 0; i < 60 * 900 && p.phase === 'live' && !test(p); i++) { p.advance(1 / 60); if (i % 240 === 0) await sleep(0); } p.world.auto = false; };
  let bad = 0; const check = (what, ok, more) => { if (!ok) bad++; say(ok ? 'ok  ' : 'BAD ', what, ok ? '' : JSON.stringify(more ?? state())); };
  const report = () => { for (const s of [...complaints, ...page.said]) say('SAID', s); for (const u of unknown) say('NO LINE', u); say(bad ? bad + ' BAD' : 'fine'); return bad + complaints.size + page.said.length + unknown.size; };
  return { page, X, get gl() { return gl; }, complaints, sleep, until, settled, enter, hold, press, stick, aim, place, keys, choose, state, skip, check, report, unknown };
}

/** A stand-in headset: navigator.xr with sessions, frames, two controllers and spaces. Draws nothing. */
const NET = globalThis.EventTarget, NE = globalThis.Event;
export function headset(G, { ua = '', layers = false, offer = false } = {}) {
  const X = { controllers: {}, sources: [], head: { p: [0, 1.6, 0], q: [0, 0, 0, 1] }, lost: false, now: null, offered: null, requests: 0, refuse: null, supported: true, slowSet: 0, hz: 72, auto: true, clock: true, beat: 0 };
  const rot = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
  const matrix = ([px, py, pz], [x, y, z, w]) => { const m = new Float32Array(16); const a = rot([x, y, z, w], [1, 0, 0]), b = rot([x, y, z, w], [0, 1, 0]), c = rot([x, y, z, w], [0, 0, 1]); m.set([...a, 0, ...b, 0, ...c, 0, px, py, pz, 1]); return m; };
  const xform = (p, q) => ({ position: { x: p[0], y: p[1], z: p[2], w: 1 }, orientation: { x: q[0], y: q[1], z: q[2], w: q[3] }, get matrix() { return matrix(p, q); }, get inverse() { return xform([0, 0, 0], [0, 0, 0, 1]); } });
  const proj = (() => { const n = 0.038, f = 2400, t = 1.1; return new Float32Array([1 / t, 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]); })();
  class Space extends NET { constructor(kind, of) { super(); this.kind = kind; this.of = of; } }
  const make = (side) => ({ side, connected: true, tracked: true, guess: false, p: [side === 'left' ? -0.2 : 0.2, 1.2, -0.3], q: [0, 0, 0, 1], rayQ: null, source: null, hand: false, buttons: Array.from({ length: 6 }, () => ({ pressed: false, touched: false, value: 0 })), axes: [0, 0, 0, 0] });
  const sourceOf = (c) => { const s = { handedness: c.side, targetRayMode: 'tracked-pointer', profiles: c.hand ? ['generic-hand-select', 'generic-hand'] : ['meta-quest-touch-plus', 'generic-trigger-squeeze-thumbstick'], gamepad: c.hand === 'plain' ? null : { mapping: 'xr-standard', buttons: c.hand ? c.buttons.slice(0, 1) : c.buttons, axes: c.hand ? [] : c.axes, hapticActuators: [{ pulse: async (v, ms) => { (c.pulses ??= []).push([v, ms]); return true; } }] }, hand: c.hand ? new Map() : null }; s.targetRaySpace = new Space('ray', c); s.gripSpace = new Space('grip', c); return s; };
  for (const side of ['left', 'right']) X.controllers[side] = make(side);
  class Session extends NET {
    constructor(o) { super(); this.visibilityState = 'visible'; this.renderState = { depthNear: 0.1, depthFar: 1000, baseLayer: null, layers: [] }; this.inputSources = []; this.enabledFeatures = ['viewer', 'local', ...(layers ? ['layers'] : [])]; this.supportedFrameRates = new Float32Array([72, 80, 90]); this.frameRate = X.hz; this.frames = new Map(); this.k = 0; this.ended = false; this.sources(); this.pump(); }
    sources() { const now = []; for (const c of Object.values(X.controllers)) { const kind = c.hand || 'pad'; if (c.connected) { if (!c.source || c.kind !== kind) { c.source = sourceOf(c); c.kind = kind; } now.push(c.source); } else c.source = null; } const old = this.inputSources, added = now.filter((s) => !old.includes(s)), removed = old.filter((s) => !now.includes(s)); this.inputSources = now; if (added.length || removed.length) this.dispatchEvent(Object.assign(new NE('inputsourceschange'), { added, removed, session: this })); }
    updateRenderState(s) { if (this.ended) throw new G.DOMException('ended', 'InvalidStateError'); Object.assign(this.renderState, s); }
    async updateTargetFrameRate(v) { this.frameRate = v; }
    async requestReferenceSpace(kind) { if (X.slowSet) await new Promise((r) => setTimeout(r, X.slowSet)); if (this.ended) throw new G.DOMException('ended', 'InvalidStateError'); return this.local = new Space(kind); }
    requestAnimationFrame(f) { if (this.ended) return 0; this.frames.set(++this.k, f); return this.k; }
    cancelAnimationFrame(i) { this.frames.delete(i); }
    pump() { let next = performance.now(); const go = () => { if (this.ended) return; if (X.auto && this.visibilityState !== 'hidden') this.draw(performance.now()); setTimeout(go, 1000 / X.hz * (X.pace ?? 1)); }; setTimeout(go, 1); }
    draw(t = performance.now()) { this.sources(); const f = this.frames; this.frames = new Map(); const frame = new Frame(this); X.pictures = (X.pictures ?? 0) + 1; for (const x of f.values()) x(t, frame); frame.active = false; }
    show(v) { this.visibilityState = v; this.dispatchEvent(Object.assign(new NE('visibilitychange'), { session: this })); }
    async end() { if (this.ended) throw new G.DOMException('ended', 'InvalidStateError'); this.ended = true; await 0; X.now = null; G.__worn = false; this.dispatchEvent(Object.assign(new NE('end'), { session: this })); }
    fire(kind, side) { const c = X.controllers[side]; this.dispatchEvent(Object.assign(new NE(kind), { inputSource: c.source, frame: new Frame(this) })); }
  }
  class Frame { constructor(s) { this.session = s; this.active = true; }
    getViewerPose() { if (X.lost) return null; const { p, q } = X.head, eye = (s) => { const d = rot(q, [s * 0.032, 0, 0]); return { eye: s < 0 ? 'left' : 'right', projectionMatrix: proj, transform: xform([p[0] + d[0], p[1] + d[1], p[2] + d[2]], q) }; }; return { transform: xform(p, q), views: [eye(-1), eye(1)] }; }
    getPose(space) { const c = space.of; if (!c?.tracked) return null; return { transform: xform(c.p, space.kind === 'ray' && c.rayQ || c.q), emulatedPosition: c.guess }; } }
  G.XRWebGLLayer = class { constructor() { this.framebufferWidth = 3360; this.framebufferHeight = 1760; this.framebuffer = { opaque: true }; this.fixedFoveation = 0; } getViewport(v) { return { x: v.eye === 'left' ? 0 : 1680, y: 0, width: 1680, height: 1760 }; } };
  if (layers) G.XRWebGLBinding = class { constructor(s, gl) { this.gl = gl; X.bindings = (X.bindings ?? 0) + 1; } createProjectionLayer(o) { return { textureWidth: 3360, textureHeight: 1760, ignoreDepthValues: false, fixedFoveation: 0, tex: this.gl.createTexture(), dep: this.gl.createTexture() }; } getViewSubImage(l, v) { return { colorTexture: l.tex, depthStencilTexture: l.dep, viewport: { x: v.eye === 'left' ? 0 : 1680, y: 0, width: 1680, height: 1760 } }; } };
  class System extends NET {
    async isSessionSupported() { return X.supported; }
    async requestSession() { X.requests++; if (X.refuse) throw new G.DOMException('no', X.refuse); await new Promise((r) => setTimeout(r, 5)); G.__worn = true; return X.now = new Session(); }
  }
  if (offer) System.prototype.offerSession = function () { return new Promise((yes, no) => { X.offered = { take: () => { X.offered = null; G.__worn = true; yes(X.now = new Session()); }, drop: () => { X.offered = null; no(new G.DOMException('no', 'AbortError')); } }; }); };
  G.navigator.xr = new System(); if (ua) G.navigator.userAgent = ua;
  X.rot = rot; X.recenter = () => X.now.local.dispatchEvent(new NE('reset'));
  return X;
}
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/41.2.0.0.0 Chrome/140.0.0.0 VR Safari/537.36';

// A WebGL2 context that draws nothing but keeps books: what's made and freed, and use of what's gone.
function fakeGL(canvas, said) {
  const N = { VENDOR: 0x1F00, RENDERER: 0x1F01, VERSION: 0x1F02, DEPTH_BUFFER_BIT: 256, STENCIL_BUFFER_BIT: 1024, COLOR_BUFFER_BIT: 16384, NO_ERROR: 0, FRAMEBUFFER_COMPLETE: 0x8CD5, SYNC_FLUSH_COMMANDS_BIT: 1, TEXTURE0: 0x84C0, COLOR_ATTACHMENT0: 0x8CE0, TRIANGLES: 4, POINTS: 0, LINES: 1, LINE_STRIP: 3, LINE_LOOP: 2, TRIANGLE_STRIP: 5, TRIANGLE_FAN: 6, INVALID_INDEX: 0xFFFFFFFF, NONE: 0, ZERO: 0, ONE: 1, ALREADY_SIGNALED: 0x911A, CONDITION_SATISFIED: 0x911C, TIMEOUT_EXPIRED: 0x911B, WAIT_FAILED: 0x911D, MAX_TEXTURE_IMAGE_UNITS: 0x8872, SCISSOR_BOX: 0xC10, VIEWPORT: 0xBA2, FRAMEBUFFER: 0x8D40, READ_FRAMEBUFFER: 0x8CA8, DRAW_FRAMEBUFFER: 0x8CA9, RENDERBUFFER: 0x8D41, ARRAY_BUFFER: 0x8892, ELEMENT_ARRAY_BUFFER: 0x8893, UNIFORM_BUFFER: 0x8A11, TEXTURE_2D: 0xDE1, TEXTURE_CUBE_MAP: 0x8513, TEXTURE_2D_ARRAY: 0x8C1A, TEXTURE_3D: 0x806F };
  let next = 0x20000; const names = {};
  for (const k in N) names[N[k]] ??= k;
  const count = { texture: 0, framebuffer: 0, renderbuffer: 0, vao: 0, program: 0, shader: 0, buffer: 0 }, bytes = { texture: 0, renderbuffer: 0, buffer: 0 };
  const calls = { draws: 0, indices: 0 };
  const bound = {}; let unit = 0, vaoNow = null, prog = null;
  const bpp = (name) => /32F/.test(name) ? (/RGBA/.test(name) ? 16 : /RG3/.test(name) ? 8 : 4) : /16F/.test(name) ? (/RGBA/.test(name) ? 8 : /RG1/.test(name) ? 4 : 2) : /^R8|LUMIN/.test(name) ? 1 : /RG8/.test(name) ? 2 : 4;
  const lost = {}, reg = new FinalizationRegistry((q) => { if (!q.gone) { count[q.kind]--; lost[q.kind] = (lost[q.kind] ?? 0) + 1; } });
  const mk = (kind) => { count[kind]++; const o = { kind, gone: false, bytes: 0, id: ++next, q: { kind, gone: false } }; reg.register(o, o.q); return o; };
  const rm = (o) => { if (!o || o.gone) return; o.gone = o.q.gone = true; count[o.kind]--; if (o.kind in bytes) bytes[o.kind] -= o.bytes; };
  const size = (o, n) => { if (!o) return; bytes[o.kind] += n - o.bytes; o.bytes = n; };
  const use = (o, where) => { if (o?.gone) said.add('uses a deleted ' + o.kind + ' in ' + where); return o; };
  const own = {
    canvas, drawingBufferWidth: 300, drawingBufferHeight: 150, drawingBufferColorSpace: 'srgb',
    getContextAttributes: () => ({ antialias: false, alpha: true, depth: true, stencil: false, xrCompatible: true }),
    getExtension: (n) => {
      if (n === 'KHR_parallel_shader_compile') return { COMPLETION_STATUS_KHR: 0x91B1 };
      if (n === 'EXT_texture_filter_anisotropic') return { MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84FF, TEXTURE_MAX_ANISOTROPY_EXT: 0x84FE };
      if (/^(EXT_color_buffer|OES_texture_float_linear)/.test(n)) return {};
      return null;
    },
    getSupportedExtensions: () => ['KHR_parallel_shader_compile', 'EXT_texture_filter_anisotropic', 'EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear'],
    getParameter: (p) => { const n = names[p]; if (n === 'SCISSOR_BOX' || n === 'VIEWPORT') return new Int32Array([0, 0, 300, 150]); if (/^(VENDOR|RENDERER|VERSION)$/.test(n)) return 'WebGL 2.0 fake'; if (p === 0x84FF) return 16; if (/FRAMEBUFFER_BINDING/.test(n)) return bound[N.FRAMEBUFFER] ?? null; return 16; },
    getError: () => 0, isContextLost: () => false, makeXRCompatible: async () => {},
    getShaderParameter: () => true, getProgramParameter: (p, k) => true, getShaderInfoLog: () => '', getProgramInfoLog: () => '', getShaderSource: (s) => s.source ?? '',
    shaderSource: (s, t) => { s.source = t; },
    getUniformBlockIndex: (p, n) => { const m = p.blocks ??= new Map(); if (!m.has(n)) m.set(n, m.size); return m.get(n); }, getUniformLocation: (p, n) => ({ n }), getAttribLocation: () => 0,
    checkFramebufferStatus: () => N.FRAMEBUFFER_COMPLETE,
    fenceSync: () => ({}), clientWaitSync: () => N.ALREADY_SIGNALED, getSyncParameter: () => true, deleteSync() {},
    createTexture: () => mk('texture'), createFramebuffer: () => mk('framebuffer'), createRenderbuffer: () => mk('renderbuffer'), createVertexArray: () => mk('vao'), createProgram: () => mk('program'), createShader: () => mk('shader'), createBuffer: () => mk('buffer'),
    deleteTexture: rm, deleteFramebuffer: rm, deleteRenderbuffer: rm, deleteVertexArray: rm, deleteProgram: rm, deleteShader: rm, deleteBuffer: rm,
    createQuery: () => ({}), createSampler: () => ({}), createTransformFeedback: () => ({}),
    activeTexture: (u) => { unit = u; },
    bindTexture: (t, o) => { bound['t' + t] = use(o, 'bindTexture'); }, bindBuffer: (t, o) => { bound[t] = use(o, 'bindBuffer'); if (t === N.ELEMENT_ARRAY_BUFFER && vaoNow) vaoNow.index = o; }, bindFramebuffer: (t, o) => { bound[t] = use(o, 'bindFramebuffer'); }, bindRenderbuffer: (t, o) => { bound[t] = use(o, 'bindRenderbuffer'); },
    bindBufferBase: (t, i, o) => use(o, 'bindBufferBase'), bindVertexArray: (o) => { vaoNow = use(o, 'bindVertexArray'); }, useProgram: (o) => { prog = use(o, 'useProgram'); },
    vertexAttribPointer: () => { if (vaoNow) (vaoNow.buffers ??= new Set()).add(bound[N.ARRAY_BUFFER]); }, vertexAttribIPointer: () => { if (vaoNow) (vaoNow.buffers ??= new Set()).add(bound[N.ARRAY_BUFFER]); },
    bufferData: (t, d) => { const n = typeof d === 'number' ? d : d.byteLength; if (!n) said.add('a buffer of nothing'); size(bound[t], n); },
    texStorage2D: (t, l, f, w, h) => { let n = 0; for (let i = 0; i < l; i++) n += Math.max(1, w >> i) * Math.max(1, h >> i); size(bound['t' + t], n * bpp(names[f] ?? '') * (t === N.TEXTURE_CUBE_MAP ? 6 : 1)); },
    texStorage3D: (t, l, f, w, h, d) => size(bound['t' + t], w * h * d * bpp(names[f] ?? '')),
    texImage2D: (t, l, f, w, h) => { if (typeof h === 'number' && l === 0) size(bound['t' + t], w * h * bpp(names[f] ?? '')); },
    texSubImage2D: (...a) => { const d = a.at(-1); if (d === null || d === undefined) said.add('texSubImage2D without a picture'); if (ArrayBuffer.isView(d) && !d.length) said.add('a picture of nothing'); },
    renderbufferStorage: (t, f, w, h) => size(bound[t], w * h * 4), renderbufferStorageMultisample: (t, s, f, w, h) => size(bound[t], w * h * 4 * Math.max(1, s)),
    readPixels() {}, getBufferSubData() {},
  };
  const draw = (n) => { calls.draws++; calls.indices += n; use(prog, 'draw'); if (vaoNow) { use(vaoNow, 'draw'); use(vaoNow.index, 'draw, index'); for (const b of vaoNow.buffers ?? []) { use(b, 'draw, attribute'); if (b && !b.bytes) said.add('draws from an empty buffer'); } } };
  own.drawElements = (m, n) => draw(n); own.drawArrays = (m, f, n) => draw(n); own.drawElementsInstanced = (m, n, t, o, k) => draw(n * k); own.drawArraysInstanced = (m, f, n, k) => draw(n * k);
  own.__ledger = { lost, count, bytes, calls };
  return new Proxy(own, {
    get(o, k) {
      if (k in o) return o[k];
      if (typeof k !== 'string') return undefined;
      if (/^[A-Z][A-Z0-9_]*$/.test(k)) { let v = N[k]; if (v === undefined) { const m = /^(TEXTURE|COLOR_ATTACHMENT)(\d+)$/.exec(k); v = N[k] = m ? N[m[1] + '0'] + +m[2] : ++next; names[v] = k; } return v; }
      if (/^[a-z]/.test(k) && !['then', 'toJSON', 'context', 'isWebGLRenderTarget'].includes(k)) return o[k] = () => {};
    }, set(o, k, v) { o[k] = v; return true; },
  });
}

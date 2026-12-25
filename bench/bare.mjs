/**
 * bare.mjs — the whole game in Node, without a browser: the page's own scripts on a stand-in page (jsdom), its 2D drawing
 * on @napi-rs/canvas, and its 3D picture through Dawn, Chrome's own WebGPU, as a Node module (webgpu). With Mesa's
 * software driver (mesa-vulkan-drivers) no graphics card is needed either.
 *
 * Opens out/source.html as well as the page players get, out/<name>.html with its folder.
 *
 * What it can't show: layout and CSS, sound, WebGL, VR, and how fast anything is on a real device.
 *
 *   BARE=<folder with node_modules/{webgpu,jsdom,@napi-rs/canvas}>
 */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { beside } from './beside.mjs';

const need = createRequire(path.join(process.env.BARE || process.cwd(), 'x.js'));
const HUB = process.env.HUB || beside('52in1');
export const pictures = () => ({ canvas: need('@napi-rs/canvas') });

/** @param {{ query?: string, width?: number, height?: number, dpr?: number, touch?: boolean, clock?: boolean }} o */
export async function openPage(file, { query = 'inspect&lang=en', width = 960, height = 540, dpr = 1, touch = false, store = {}, before } = {}) {
  const { create, globals } = await import(pathToFileURL(need.resolve('webgpu')));
  const { JSDOM, VirtualConsole } = need('jsdom');
  const canvasLib = need('@napi-rs/canvas');
  const html = readFileSync(file, 'utf8');
  const said = [];
  // The page without its scripts: they run here, in order, in this very realm, as a page's scripts share one.
  const scripts = [];
  const bare = html.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g, (all, attrs, code) => {
    if (/application\/json|importmap/.test(attrs)) return all;
    // The built page has its game and its sound in files beside it.
    const src = /\bsrc="([^"?]+)/.exec(attrs)?.[1];
    scripts.push({ attrs, code: src ? readFileSync(path.join(path.dirname(file), src), 'utf8') : code });
    return `<script data-n="${scripts.length - 1}" type="text/plain" ${(attrs.match(/\b(id|src|data-[\w-]+)="[^"]*"/g) ?? []).join(' ')}></script>`;
  });
  const dom = new JSDOM(bare, { url: 'http://localhost/games/game.html?' + query, pretendToBeVisual: false, virtualConsole: new VirtualConsole() });
  const w = dom.window, doc = w.document;

  // ---- This realm as the page's window ----
  const G = globalThis;
  const own = new Set(['globalThis', 'window', 'self', 'performance', 'console', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'queueMicrotask', 'structuredClone', 'fetch', 'atob', 'btoa', 'Blob', 'URL', 'URLSearchParams', 'EventTarget', 'TextEncoder', 'TextDecoder', 'AbortController', 'AbortSignal', 'crypto', 'process', 'Buffer', 'localStorage', 'sessionStorage', 'Intl', 'JSON', 'Math', 'Reflect', 'Atomics', 'WebAssembly']);
  for (const k of Object.getOwnPropertyNames(w)) {
    if (own.has(k) || k in Object.prototype || /^(Object|Function|Array|Number|String|Boolean|Symbol|BigInt|Date|Promise|RegExp|.*Error|.*Array|ArrayBuffer|SharedArrayBuffer|DataView|Map|Set|WeakMap|WeakSet|WeakRef|Proxy|FinalizationRegistry|eval|is(NaN|Finite)|parse(Int|Float)|(en|de)codeURI(Component)?|(un)?escape|undefined|NaN|Infinity|Iterator)$/.test(k)) continue;
    const d = Object.getOwnPropertyDescriptor(w, k);
    if (typeof d.value === 'function' && !/^[A-Z]/.test(k)) d.value = d.value.bind(w);
    try { Object.defineProperty(G, k, d.get ? { configurable: true, get: () => w[k], set: (v) => Object.defineProperty(G, k, { value: v, writable: true, configurable: true }) } : { ...d, configurable: true, writable: true }); } catch {}
  }
  const put = (o, all) => { for (const [k, value] of Object.entries(all)) Object.defineProperty(o, k, { value, writable: true, configurable: true }); };
  const bound = (o, k) => o[k].bind(o);
  put(G, { window: G, self: G, parent: G, top: G, document: doc, addEventListener: bound(w, 'addEventListener'), removeEventListener: bound(w, 'removeEventListener'), dispatchEvent: bound(w, 'dispatchEvent'), innerWidth: width, innerHeight: height, devicePixelRatio: dpr, isSecureContext: true, Event: w.Event, CustomEvent: w.CustomEvent, DOMException: w.DOMException });
  put(G, { screen: { width, height, orientation: { type: 'landscape-primary', addEventListener() {} } }, matchMedia: (q) => ({ matches: touch && /coarse/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {} }) });
  const kept = (seed) => { const m = new Map(Object.entries(seed)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
  put(G, { localStorage: kept(store), sessionStorage: kept({}) });
  Object.defineProperty(doc.documentElement, 'clientWidth', { get: () => G.innerWidth });
  Object.defineProperty(doc.documentElement, 'clientHeight', { get: () => G.innerHeight });
  class Watcher { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
  put(G, { ResizeObserver: Watcher, IntersectionObserver: Watcher });

  w.Element.prototype.scrollIntoView = w.Element.prototype.scrollTo = w.Element.prototype.scrollBy = () => {};
  w.Element.prototype.setPointerCapture = w.Element.prototype.releasePointerCapture = () => {}; w.Element.prototype.hasPointerCapture = () => false;

  // ---- The graphics ----
  Object.assign(G, globals);
  const gpu = create([]);
  const { GPUQueue, GPUDevice, GPUAdapter } = G;
  const nav = { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36', platform: 'Linux x86_64', language: 'en', languages: ['en'], maxTouchPoints: touch ? 5 : 0, hardwareConcurrency: 8, deviceMemory: 8, getGamepads: () => [], vibrate: () => false, onLine: true, clipboard: {}, gpu: { requestAdapter: async () => { const a = await gpu.requestAdapter(), ask = a.requestDevice.bind(a); a.requestDevice = async (o) => { const d = await ask(o); d.addEventListener('uncapturederror', (e) => said.push('WebGPU: ' + e.error.message)); return d; }; return a; }, getPreferredCanvasFormat: () => 'bgra8unorm', wgslLanguageFeatures: gpu.wgslLanguageFeatures ?? new Set() } };
  Object.defineProperty(G, 'navigator', { value: nav, configurable: true });
  const HC = w.HTMLCanvasElement.prototype, backs = new WeakMap(), kinds = new WeakMap();
  const backOf = (c) => {
    if (c instanceof Offscreen) return c.back;
    let b = backs.get(c); if (!b) backs.set(c, b = canvasLib.createCanvas(c.width || 1, c.height || 1));
    if (b.width !== c.width || b.height !== c.height) { b.width = Math.max(1, c.width); b.height = Math.max(1, c.height); }
    return b;
  };
  const plain = (o) => o instanceof w.HTMLCanvasElement || o instanceof Offscreen ? (kinds.get(o)?.read ? kinds.get(o).read() : backOf(o)) : o?.__bitmap ?? o;
  const context2d = (el) => {
    let own = backOf(el), ctx = own.getContext('2d');
    const over = { drawImage: (img, ...a) => ctx.drawImage(plain(img), ...a), createPattern: (img, r) => ctx.createPattern(plain(img), r || 'repeat') };
    return new Proxy({}, {
      get(_, k) { if (k === 'canvas') return el; backOf(el); if (k in over) return over[k]; const v = ctx[k]; return typeof v === 'function' ? v.bind(ctx) : v; },
      set(_, k, v) { backOf(el); try { ctx[k] = v; } catch { /* a value it doesn't take is ignored, as in a browser */ } return true; },
      has: (_, k) => k in ctx,
    });
  };
  class Offscreen { constructor(width, height) { this.back = canvasLib.createCanvas(Math.max(1, width), Math.max(1, height)); } get width() { return this.back.width; } set width(v) { this.back.width = v; } get height() { return this.back.height; } set height(v) { this.back.height = v; } getContext(kind) { return getContext.call(this, kind); } async convertToBlob({ type = 'image/png', quality } = {}) { return new Blob([await this.back.encode(type.split('/')[1], quality === undefined ? undefined : Math.round(quality * 100))], { type }); } }
  function getContext(kind) {
    if (kind !== '2d' && kind !== 'webgpu') return null;
    let c = kinds.get(this);
    if (!c) kinds.set(this, c = kind === '2d' ? context2d(this) : surface(this));
    return c;
  }
  /** What a canvas shows of the graphics chip's work: a texture of its size, read back when somebody asks. */
  function surface(el) {
    let conf = null, tex = null;
    const ctx = {
      canvas: el,
      configure(c) { conf = c; tex?.destroy(); tex = null; }, unconfigure() { conf = null; }, getConfiguration: () => conf,
      getCurrentTexture() { const width = Math.max(1, el.width), height = Math.max(1, el.height); if (!tex || tex.width !== width || tex.height !== height) { tex?.destroy(); tex = conf.device.createTexture({ size: [width, height], format: conf.format, usage: (conf.usage ?? 16) | 1 | 4 | 16, viewFormats: conf.viewFormats ?? [] }); } return tex; },
      async pixels() {
        const { device, format } = conf, t = ctx.getCurrentTexture(), row = Math.ceil(t.width * 4 / 256) * 256, b = device.createBuffer({ size: row * t.height, usage: 9 });
        const e = device.createCommandEncoder(); e.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: row }, [t.width, t.height]); device.queue.submit([e.finish()]);
        await b.mapAsync(1); const from = new Uint8Array(b.getMappedRange()), out = new Uint8ClampedArray(t.width * t.height * 4), swap = format.startsWith('bgra');
        for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) { const i = y * row + x * 4, o = (y * t.width + x) * 4; out[o] = from[i + (swap ? 2 : 0)]; out[o + 1] = from[i + 1]; out[o + 2] = from[i + (swap ? 0 : 2)]; out[o + 3] = 255; }
        b.unmap(); b.destroy(); return { width: t.width, height: t.height, data: out };
      },
    };
    return ctx;
  }
  HC.getContext = getContext;
  HC.toDataURL = function (type) { return backOf(this).toDataURL(type); };
  const asBlob = async (el, type = 'image/png', q) => { const c = kinds.get(el); let b = backOf(el); if (c?.pixels) { const p = await c.pixels(); b = canvasLib.createCanvas(p.width, p.height); const x = b.getContext('2d'), d = x.createImageData(p.width, p.height); d.data.set(p.data); x.putImageData(d, 0, 0); } return new Blob([await b.encode(type.split('/')[1], q === undefined ? undefined : Math.round(q * 100))], { type }); };
  HC.toBlob = function (done, type, q) { asBlob(this, type, q).then(done); };
  put(G, { OffscreenCanvas: Offscreen, Path2D: canvasLib.Path2D, ImageData: canvasLib.ImageData, DOMMatrix: canvasLib.DOMMatrix, HTMLCanvasElement: w.HTMLCanvasElement });
  class ImageBitmap { constructor(c) { this.__bitmap = c; this.width = c.width; this.height = c.height; } close() {} }
  G.ImageBitmap = ImageBitmap; G.VideoFrame ??= class {}; G.HTMLVideoElement ??= w.HTMLVideoElement; G.HTMLImageElement ??= w.HTMLImageElement;
  G.createImageBitmap = async (src, a, b, cw, ch, o) => {
    const opts = typeof a === 'object' ? a : o ?? {};
    let img = src instanceof Blob ? await canvasLib.loadImage(Buffer.from(await src.arrayBuffer())) : src.data ? (() => { const c = canvasLib.createCanvas(src.width, src.height); c.getContext('2d').putImageData(src, 0, 0); return c; })() : plain(src);
    if (kinds.get(src)?.pixels) { const p = await kinds.get(src).pixels(); img = canvasLib.createCanvas(p.width, p.height); const x = img.getContext('2d'), d = x.createImageData(p.width, p.height); d.data.set(p.data); x.putImageData(d, 0, 0); }
    const c = canvasLib.createCanvas(cw ?? img.width, ch ?? img.height), x = c.getContext('2d');
    if (opts.imageOrientation === 'flipY') { x.translate(0, c.height); x.scale(1, -1); }
    if (cw) x.drawImage(img, a, b, cw, ch, 0, 0, cw, ch); else x.drawImage(img, 0, 0);
    return new ImageBitmap(c);
  };
  // Dawn alone has no pictures to copy from: their pixels are written instead.
  const queues = Object.getPrototypeOf((await (await gpu.requestAdapter()).requestDevice()).queue);
  queues.copyExternalImageToTexture = function ({ source, flipY }, dest, size) {
    const img = plain(source), [cw, ch] = Array.isArray(size) ? size : [size.width, size.height ?? 1];
    const { data } = img.getContext ? img.getContext('2d').getImageData(0, 0, cw, ch) : img.data ? img : (() => { const c = canvasLib.createCanvas(cw, ch), x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, cw, ch); })();
    const out = new Uint8Array(cw * ch * 4);
    for (let y = 0; y < ch; y++) out.set(data.subarray((flipY ? ch - 1 - y : y) * cw * 4, (flipY ? ch - y : y + 1) * cw * 4), y * cw * 4);
    if (dest.premultipliedAlpha) for (let i = 0; i < out.length; i += 4) for (let k = 0; k < 3; k++) out[i + k] = Math.round(out[i + k] * out[i + 3] / 255);
    this.writeTexture({ texture: dest.texture, origin: dest.origin, mipLevel: dest.mipLevel, aspect: dest.aspect }, out, { bytesPerRow: cw * 4 }, [cw, ch]);
  };

  // ---- Files, frames, the site's own client ----
  G.fetch = async (url) => { const f = String(url).replace(/\?.*/, '').replace(/^http:\/\/localhost/, ''); try { const data = readFileSync(f.startsWith('/lib/') ? HUB + f : path.join(path.dirname(file), f.replace(/^\/?(games\/)?/, ''))); return { ok: true, status: 200, arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.length), text: async () => data.toString('utf8'), json: async () => JSON.parse(data), blob: async () => new Blob([data]) }; } catch { return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) }; } };
  let frames = new Map(), n = 0;
  G.requestAnimationFrame = (f) => { frames.set(++n, f); return n; };
  G.cancelAnimationFrame = (i) => { frames.delete(i); };
  const pump = setInterval(() => { const now = frames; frames = new Map(); for (const f of now.values()) f(performance.now()); }, 4);
  G.PerformanceObserver = class { observe() {} disconnect() {} };
  process.on('uncaughtException', (e) => { said.push('uncaught ' + (e.stack || e)); console.error('uncaught', e); });
  process.on('unhandledRejection', (e) => { said.push('unhandled ' + (e?.stack || e)); console.error('unhandled', e); });
  const three = path.join(HUB, 'lib/vendor/three/0.180.0/build/');
  const at = { three: three + 'three.webgpu.js', 'three/webgpu': three + 'three.webgpu.js', 'three/tsl': three + 'three.tsl.js' };
  registerHooks({ resolve(id, ctx, next) { return at[id] ? { url: pathToFileURL(at[id]).href, shortCircuit: true } : id.startsWith('three/addons/') ? { url: pathToFileURL(path.join(three, '../examples/jsm', id.slice(13))).href, shortCircuit: true } : next(id, ctx); } });
  before?.(G);
  // A language of its own file is written into the page as it's being read: it comes right after the script that asked for it.
  const written = [];
  doc.write = (text) => { for (const [, src] of text.matchAll(/<script src="([^"?]+)/g)) written.push(src); };
  const dir = mkdtempSync(path.join(tmpdir(), 'grand-torque-bare-'));
  try {
    for (const [i, { attrs, code }] of scripts.entries()) {
      if (/type="module"/.test(attrs)) { const f = path.join(dir, 'game.mjs'); writeFileSync(f, code); await import(pathToFileURL(f)); continue; }
      if (!code.trim()) continue;
      Object.defineProperty(doc, 'currentScript', { configurable: true, value: doc.querySelector(`script[data-n="${i}"]`) });
      vm.runInThisContext(code, { filename: `page-${i}.js` });
      for (const src of written.splice(0)) vm.runInThisContext(readFileSync(path.join(path.dirname(file), src), 'utf8'), { filename: src });
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const until = async (test, ms = 240000) => { const t = Date.now(); while (!test()) { if (Date.now() - t > ms) throw new Error('waited too long for ' + test); await new Promise((r) => setTimeout(r, 20)); } };
  /** The 3D picture as a PNG, with the instruments over it if asked. */
  const picture = async (out, hud = false) => {
    const el = G.pitwall.view.r.domElement, p = await kinds.get(el).pixels(), c = canvasLib.createCanvas(p.width, p.height), x = c.getContext('2d'), d = x.createImageData(p.width, p.height);
    d.data.set(p.data); x.putImageData(d, 0, 0);
    if (hud) for (const h of doc.querySelectorAll('#ui canvas')) x.drawImage(backOf(h), 0, 0, p.width, p.height);
    if (out) writeFileSync(out, await c.encode('png'));
    return p;
  };
  return { window: G, dom, said, until, picture, stop: () => clearInterval(pump), canvasLib };
}

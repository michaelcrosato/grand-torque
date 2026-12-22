// Runs before anything in the page. Watches the loader through the game's own boot calls and times each frame's work.
// Nothing here is in the page players get.
(() => {
  const cfg = window.__benchConfig || {};
  const now = () => performance.now();
  const T = window.__bench = { boot: [], long: [], gaps: [], frames: [], drive: 0, ready: 0, shown: 0, live: 0, failed: null, adapters: [], paints: {}, chosen: null };
  Object.defineProperty(navigator, 'getGamepads', { value: () => [] });
  if (cfg.cores) Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => cfg.cores });
  if (cfg.memory === 0) delete Navigator.prototype.deviceMemory;
  else if (cfg.memory) Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => cfg.memory });
  if (cfg.platform) Object.defineProperty(Navigator.prototype, 'platform', { get: () => cfg.platform });
  if (cfg.noGPU) Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) T.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) T.paints[e.name] = Math.round(e.startTime); }).observe({ type: 'paint', buffered: true });
  } catch {}
  if (navigator.gpu) {
    const get = navigator.gpu.requestAdapter.bind(navigator.gpu);
    navigator.gpu.requestAdapter = async (o) => {
      const a = await get(o);
      if (a) T.adapters.push([a.info.vendor, a.info.architecture, !!a.info.isFallbackAdapter]);
      return a;
    };
  }
  // The loader's own calls: stage(n), detail(task, done, words, next), mark(done), offerDrive(), ready(), fail().
  let boot;
  Object.defineProperty(window, 'boot', {
    configurable: true, get: () => boot,
    set(v) {
      boot = v;
      const wrap = (name, note) => {
        const own = v[name];
        if (typeof own !== 'function') return;
        v[name] = function (...a) { note(...a); return own.apply(this, a); };
      };
      wrap('stage', (n) => T.boot.push([Math.round(now()), 'stage ' + n]));
      wrap('detail', (task, done, words) => T.boot.push([Math.round(now()), task + ' ' + (+done).toFixed(1) + ' ' + (words || '')]));
      wrap('offerDrive', () => { T.drive ||= now(); T.boot.push([Math.round(now()), 'Drive offered']); });
      wrap('ready', () => {
        T.ready ||= now(); T.boot.push([Math.round(now()), 'ready']);
        requestAnimationFrame(() => requestAnimationFrame(() => { T.shown ||= now(); }));
      });
      wrap('fail', (e, kind) => { T.failed = String(e?.stack || e?.message || e) + ' ' + (kind || ''); });
    },
  });
  // Main-thread time spent in animation callbacks, per frame, and when each frame came.
  const raf = window.requestAnimationFrame.bind(window);
  let at = -1, busy = 0;
  T.calls = 0;
  window.requestAnimationFrame = (cb) => raf((t) => {
    const a = now();
    if (t !== at) { if (at >= 0 && T.on) T.frames.push([at, busy]); at = t; busy = 0; }
    try { return cb(t); } finally { busy += now() - a; }
  });
  T.begin = () => { T.frames.length = 0; T.on = true; };
  T.end = () => { T.on = false; return T.frames; };
})();

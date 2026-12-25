
// iPadOS can request a desktop site and identify itself as a Mac.
(() => {
  const query = new URLSearchParams(location.search);
  const tablet = /iPad|iPhone|iPod|Android/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 0 && /Mac/.test(navigator.platform + " " + navigator.userAgent));
  const limited = (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4) ||
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4);
  const autoLite = tablet || limited;
  const screenSize = [screen.width, screen.height].sort((a, b) => b - a).join("x") + "@" + (devicePixelRatio || 1);
  // Device settings belong to this game's URL, separate from the player's
  // garage, synced controls and timed multiplayer sessions.
  const key = "grand-tour-de-torque:graphics:" + location.pathname;
  const session = query.has("aihub") || globalThis.AIHub?.active;
  // Ask in the actual game frame. A blocked policy must never prevent flat play.
  globalThis.__torqueXR = false;
  try {
    const policy = globalThis.document?.permissionsPolicy || globalThis.document?.featurePolicy;
    globalThis.__torqueXR = !!(!session && !query.has("matrixTest") && !query.has("noui") &&
      globalThis.isSecureContext && navigator.xr && (!policy?.allowsFeature || policy.allowsFeature("xr-spatial-tracking")));
  } catch {}
  // The page is made either for a screen or for a headset: ?vr=1 and ?vr=0 say which. On a headset's own browser it's
  // the headset, unless the page is asked for its flat one.
  const worn = /OculusBrowser|PicoBrowser|Wolvic|\bQuest\b/i.test(navigator.userAgent), asked = query.get("vr");
  globalThis.__torqueVR = globalThis.__torqueXR && (asked === "1" || worn && asked !== "0");
  const checkVR = async () => {
    try {
      return globalThis.__torqueXR && await navigator.xr.isSessionSupported("immersive-vr");
    } catch { return false; }
  };
  const support = checkVR();
  const modes = ["auto", "lite", "full", "safe"];
  const sizes = ["low", "auto", "high", "full"];
  const requested = query.get("graphics");
  const explicit = modes.includes(requested) || requested === "fast";
  let saved, trial;
  if (!session && !explicit) {
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    try {
      const next = sessionStorage.getItem(key);
      if (!globalThis.__torqueVR && modes.includes(next)) {
        sessionStorage.removeItem(key);
        trial = next;
      }
    } catch {}
  }
  const mode = explicit ? requested : trial || (modes.includes(saved?.mode) ? saved.mode : "auto");
  // Automatic goes by a shakedown run (page/shakedown.js), made while the game downloads and good for 45 days.
  const testKey = key + ":test", version = 1;
  const plain = !session && !globalThis.__torqueVR && !query.has("matrixTest") && !query.has("noui");
  let tested = null, tries = 0;
  if (plain) try {
    const last = JSON.parse(localStorage.getItem(testKey));
    if (last?.version === version && last.screen === screenSize && Date.now() - last.at < 45 * 864e5 && last.at <= Date.now()) {
      if (last.took) tested = last;
      else tries = last.tries;
    }
  } catch {}
  let flatLite;
  const settle = () => {
    globalThis.__matrixSafe = mode === "safe" || mode === "auto" && !!tested?.safe;
    flatLite = globalThis.__matrixSafe || mode === "lite" || mode !== "full" && (autoLite || mode === "auto" && !!tested?.lite);
    globalThis.__matrixLite = globalThis.__torqueVR || flatLite;
    globalThis.__matrixFast = globalThis.__matrixLite || mode === "fast";
  };
  settle();
  const store = (value) => { if (plain) try { localStorage.setItem(testKey, JSON.stringify(value)); } catch {} };
  /**
   * What a frame of a race asks of the graphics chip, in ms, by picture size in megapixels. The game was timed on the
   * card the shakedown compares with, in the view that costs the most, with full graphics and with lite.
   */
  const frame = { full: { shapes: 1.63, paint: 1.1 }, lite: { shapes: 0.38, paint: 0.29 } };
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  const fits = (kind, run, ms) => (ms - frame[kind].shapes * run.shapes) / (frame[kind].paint * run.paint);
  const judge = (run) => {
    const css = screen.width * screen.height / 1e6, native = css * (devicePixelRatio || 1) ** 2;
    if (run.software) return { lite: true, safe: true, pixels: 230400, top: false };
    // Full graphics, in a slightly smaller picture if need be, as long as the chip and the page's own thread keep up.
    const full = fits("full", run, 13.5);
    // The thread needs 3.4 ms a frame for it where the shakedown's sums take 1, in Chrome, Safari and Firefox alike.
    if (!autoLite && run.thread < 3.7 && full >= Math.min(native, css * 0.55)) return { lite: false, pixels: full < native ? Math.round(full * 1e6) : 0, top: full >= native };
    if (!tablet) {
      const most = Math.max(0.5184, Math.min(native, 3.7)), pixels = clamp(fits("lite", run, 12.5), 0.4, most);
      return { lite: true, pixels: Math.round(pixels * 1e6), top: limited && pixels === most };
    }
    // A phone with power to spare gets a sharper picture than it used to, a slow one a softer one.
    const most = Math.max(0.5184, Math.min(css * 2.25, 0.92)), easy = fits("lite", run, 6.5);
    const pixels = easy > 0.5184 ? Math.min(easy, most) : clamp(fits("lite", run, 14), 0.2304, 0.5184);
    return { lite: true, pixels: Math.round(pixels * 1e6), top: pixels === most };
  };
  let started = false;
  const shakedown = async () => {
    // Twice at most, should the browser not survive it.
    if (tries > 1) return;
    store({ version, screen: screenSize, at: Date.now(), tries: tries + 1 });
    // Whoever leaves or reloads meanwhile did that themselves: it doesn't count.
    const left = () => store({ version, screen: screenSize, at: Date.now(), tries });
    globalThis.addEventListener?.("pagehide", left);
    const result = await globalThis.__torqueShakedown.run({ processor: !autoLite, within: autoLite ? 90 : 160, enough: (r) => judge(r).top });
    globalThis.removeEventListener?.("pagehide", left);
    if (!result) return;
    const { shapes, paint, thread, gpu, api, took } = result, short = (n) => Number(n.toPrecision(3)), { top, ...choice } = judge(result);
    tested = { version, screen: screenSize, at: Date.now(), ...choice, shapes: short(shapes), paint: short(paint), thread: short(thread), gpu, api, took };
    store(tested);
    // The picture's size can still follow when the rest has begun.
    if (started) dispatchEvent(new Event("resize"));
  };
  const decide = async () => {
    // The game's own WebGPU device is what's tested. It's opened now either way: the browser takes its time over it.
    if (!globalThis.__matrixSafe && !globalThis.__torqueVR) globalThis.__torqueShakedown.open();
    // Nothing to find out when the player has chosen, or when this device was tested before.
    if (plain && mode === "auto" && !tested) {
      const run = shakedown().catch(() => {});
      // A phone's graphics are lite whatever comes out: only the picture's size waits for it. The rest wait, but not for long.
      if (!autoLite) await Promise.race([run, new Promise((done) => setTimeout(done, 900))]);
      settle();
    }
    started = true;
  };
  const flatSize = !trial && sizes.includes(saved?.size) ? saved.size : "auto";
  globalThis.__torqueGraphics = {
    mode, sizes, checkVR, support,
    get tested() { return tested; },
    /** The WebGPU device the shakedown ran on, for the game to go on with. */
    async device() {
      return globalThis.__matrixSafe || globalThis.__torqueVR ? null : (await globalThis.__torqueShakedown?.open())?.device;
    },
    /** Automatic settings may still be corrected by how the race really runs: see view/pace.ts. */
    get steers() { return plain && mode === "auto" && this.size === "auto"; },
    steer({ pixels, slow = 0 }) {
      if (!tested) return;
      if (pixels) tested.pixels = this.pixels = pixels;
      // Too slow with full graphics on two visits: lite from the next one on.
      if (slow && (tested.slow = (tested.slow || 0) + slow) > 1) Object.assign(tested, { lite: true, pixels: 0 });
      store(tested);
    },
    pixels: 0,
    size: globalThis.__torqueVR ? "auto" : flatSize,
    async selectBackend() {
      if (!globalThis.__torqueVR) return;
      // Never strand the loading screen on a stalled browser device query.
      let timer;
      const timeout = new Promise(done => timer = setTimeout(() => done(false), 1500));
      const available = await Promise.race([support, timeout]);
      clearTimeout(timer);
      if (available) return;
      globalThis.__torqueVR = false;
      globalThis.__matrixLite = flatLite;
      globalThis.__matrixFast = flatLite || mode === "fast";
      this.size = flatSize;
    },
    ratio(w, h) {
      // Only the 3D image changes. Keep the HUD and touch targets in CSS pixels.
      const native = globalThis.devicePixelRatio || 1;
      if (this.size === "high") return Math.min(native, Math.sqrt(1440000 / (w * h)));
      if (this.size === "full") return native;
      // What the shakedown found, or the race since. It speaks for the preset it was made for only.
      const found = this.size === "auto" && mode !== "full" && mode !== "safe" && (this.pixels || !!tested?.lite === !!flatLite && tested?.pixels || 0);
      if (this.size === "auto" && !globalThis.__matrixFast) return found ? Math.min(native, Math.sqrt(found / (w * h))) : native;
      const pixels = found || (globalThis.__matrixSafe ? 230400 : 518400);
      return Math.min(pixels > 518400 ? native : 1, native, Math.sqrt(pixels / (w * h)));
    },
    save() {
      if (session || explicit || globalThis.__torqueVR) return;
      try {
        if (mode === "auto" && this.size === "auto") localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify({ mode, size: this.size }));
      } catch {
        return false;
      }
    },
    ready() {
      // A heavier preset is a one-boot trial until the title or grid is ready.
      if (!trial) return;
      trial = null;
      return this.save();
    },
    reload(next) {
      // Choosing Automatic is asking for a new run.
      if (next === "auto") try { localStorage.removeItem(testKey); } catch {}
      const url = new URL(location.href);
      url.searchParams.set("vr", "0");
      url.searchParams.delete("graphics");
      try {
        sessionStorage.setItem(key, next);
      } catch {
        // Private frames may have no storage. The URL still works for this launch.
        url.searchParams.set("graphics", next);
      }
      if (url.href === location.href) location.reload();
      else location.replace(url.href);
    },
    recover() {
      // Never repeat a saved setting that just lost the graphics device.
      if (!explicit && !trial && !session && !globalThis.__torqueVR) {
        try { localStorage.removeItem(key); } catch {}
      }
    }
  };
  globalThis.__torqueGraphics.decided = decide();
})();
{
  const imports = JSON.parse(document.querySelector('script[type=importmap]').textContent).imports;
  const gpu = new URL(imports['three/webgpu'], document.baseURI);
  for (const url of [gpu, new URL('three.core.min.js', gpu), imports['three/tsl']]) {
    const link = document.createElement('link');
    link.rel = 'modulepreload';
    link.href = url;
    document.head.append(link);
  }
}

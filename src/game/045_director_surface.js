// src/director/surface.ts
var within = (v, low, high) => Number.isFinite(v) && v >= low && v <= high;
function validSurface(key2, cells, frames, cars3) {
  const { weather, surface: surface4 } = key2;
  if (weather?.length !== cells) return false;
  if (surface4 === void 0) return weather instanceof Uint8Array;
  if (!surface4 || surface4.model !== 1 || typeof surface4.fixed !== "boolean" || !within(surface4.air, -80, 80) || !within(surface4.dry, 0, 6) || !Array.isArray(surface4.steps) || surface4.steps.length >= frames) return false;
  if (surface4.fixed) return weather instanceof Uint8Array && !surface4.steps.length;
  if (!(weather instanceof Float32Array) || !weather.every((v) => within(v, 0, 1))) return false;
  let last = 0;
  for (const s of surface4.steps) {
    if (!s || !Number.isInteger(s.frame) || s.frame <= last || s.frame >= frames || !within(s.rain, 0, 1) || !within(s.cloud, 0, 1) || !(s.path instanceof Float64Array) || s.path.length % 5 || s.path.length > 5 * cars3) return false;
    for (let k = 0; k < s.path.length; k++) {
      const n = s.path[k];
      if (k % 5 ? !Number.isInteger(n) || n < 0 || n >= cells : !within(n, 8e-3, 0.052)) return false;
    }
    last = s.frame;
  }
  return true;
}
var SurfaceWriter = class {
  previous;
  version = -1;
  cut(w, key2) {
    const a = w.weather;
    return this.previous !== a || a.version !== this.version && (!a.advanced || a.version !== this.version + 1) || key2.forecast !== a.kind || key2.offset !== a.offset || key2.strength !== w.tune.rain || key2.surface?.dry !== w.tune.dry;
  }
  key(w) {
    const a = this.previous = w.weather;
    this.version = a.version;
    return {
      forecast: a.kind,
      offset: a.offset,
      strength: w.tune.rain,
      weather: a.fixed ? Uint8Array.from(a.field, (x) => Math.round(x * 255)) : a.field.slice(),
      rain: a.rain,
      cloud: a.cloud,
      water: a.average,
      surface: { model: 1, fixed: a.fixed, air: a.air, dry: w.tune.dry, steps: [] }
    };
  }
  append(w, key2, frame2) {
    const a = w.weather;
    if (a.version === this.version) return;
    key2.surface.steps.push({ frame: frame2, rain: a.rain, cloud: a.cloud, path: Float64Array.from(a.paths) });
    this.version = a.version;
  }
};
var SurfaceReader = class {
  current;
  cursor = 0;
  read(w, key2, frame2) {
    const a = w.weather, changes = key2.surface;
    const steps2 = changes.steps;
    if (this.current !== key2 || this.cursor > 0 && steps2[this.cursor - 1].frame > frame2) {
      this.current = key2;
      this.cursor = 0;
      a.fixed = changes.fixed;
      a.air = changes.air;
      w.tune.dry = changes.dry;
      a.cloud = key2.cloud;
      a.rain = key2.rain;
      a.average = key2.water;
      if (a.fixed) a.field.fill(key2.water);
      else a.field.set(key2.weather);
      a.version++;
    }
    while (this.cursor < steps2.length && steps2[this.cursor].frame <= frame2) {
      const move = steps2[this.cursor++];
      a.apply(move.rain, move.cloud, changes.dry, move.path);
    }
  }
};


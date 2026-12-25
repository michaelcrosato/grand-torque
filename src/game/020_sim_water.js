// src/sim/water.ts
function weatherAt(type, s) {
  const curve = conditions_default.forecast[type];
  return { rain: table(curve, s, 1), cloud: table(curve, s, 2), wet: table(curve, s, 3) };
}
function recommended(water) {
  return water > 0.51 ? "wet" : water > 0.24 ? "road" : "sport";
}
var Water = class {
  n;
  field;
  exposed;
  drain;
  L;
  kind;
  paths = [];
  advanced = false;
  offset = 0;
  rain = 0;
  cloud = 0;
  average = 0;
  version = 0;
  air = 24;
  fixed;
  constructor(track, kind, online = false) {
    this.L = track.L;
    this.n = Math.ceil(track.L / 4);
    this.kind = kind;
    this.fixed = online || kind === "clear";
    this.field = new Float32Array(this.n * 7);
    this.drain = this.field.slice();
    this.exposed = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) {
      this.exposed[i] = 1 - (track.id === "ridge" ? 0.962 : 0.862) * shelter(track, i * this.L / this.n);
      const p = track.nearest(i * this.L / this.n);
      for (let j = 0; j < 7; j++) this.drain[i * 7 + j] = clamp(p.drain + 0.065 * Math.abs(j - 3) + 0.056 * p.drainSide * (j - 3));
    }
    this.scrub(0);
  }
  scrub(t2) {
    const a = weatherAt(this.kind, t2);
    this.rain = a.rain;
    this.cloud = a.cloud;
    this.average = a.wet;
    this.field.fill(a.wet);
    if (!this.fixed) {
      let total = 0;
      for (let i = 0; i < this.field.length; i++) {
        this.field[i] *= this.exposed[Math.floor(i / 7)];
        total += this.field[i];
      }
      this.average = total / this.field.length;
    }
    this.paths.length = 0;
    this.advanced = false;
    this.version++;
  }
  at(s, d) {
    if (this.fixed) return this.average;
    const q2 = mod(s, this.L) * this.n / this.L, i = Math.floor(q2), u = q2 - i;
    const z = clamp(3 + d * 0.455, 0, 5.9999), j = Math.floor(z), v = z - j;
    const a = i * 7 + j, b = (i + 1) % this.n * 7 + j, f = this.field;
    return lerp(lerp(f[a], f[a + 1], v), lerp(f[b], f[b + 1], v), u);
  }
  step(s, cars3, tune) {
    if (this.fixed) return;
    const a = weatherAt(this.kind, s + this.offset);
    const path2 = this.paths;
    path2.length = 0;
    if (this.average > 0 || a.rain > 0) {
      for (const c of cars3) if (!c.ghost && c.active && c.speed > 2) {
        path2.push(clamp(c.speed * 2e-3, 8e-3, 0.052));
        for (const w of c.wheels) {
          const i = Math.round(mod(w.s, this.L) / this.L * this.n) % this.n;
          const j = clamp(Math.round(3 + w.d * 0.455), 0, 6);
          path2.push(i * 7 + j);
        }
      }
    }
    this.apply(clamp(a.rain * tune.rain), a.cloud, tune.dry, path2);
  }
  // One water step is shared by driving and random-access film playback.
  apply(rain, cloud, dry2, paths) {
    this.rain = rain;
    this.cloud = cloud;
    this.air = 25 - cloud * 8;
    const evap = (28e-5 + (1 - cloud) * 73e-5) * dry2;
    let total = 0;
    const f = this.field;
    const { drain, exposed, n } = this;
    if (!(rain <= 0 && this.average === 0)) for (let row2 = 0, i = 0; row2 < n; row2++) {
      const open = exposed[row2];
      for (const end2 = i + 7; i < end2; i++) {
        const old = f[i], now = old + rain * (51e-4 - 36e-4 * old) * open - evap - drain[i] * (34e-5 + 18e-5 * old) * dry2;
        f[i] = now < 0 ? 0 : now > 1 ? 1 : now;
        total += f[i];
      }
    }
    for (let k = 0; k < paths.length; k += 5) {
      const amount = paths[k];
      for (let j = k + 1; j < k + 5; j++) {
        const a = paths[j], b = (a + 7) % f.length;
        const before = f[a] + f[b];
        f[a] *= 1 - amount;
        f[b] *= 1 - amount * 0.43;
        total += f[a] + f[b] - before;
      }
    }
    this.advanced = true;
    this.average = total / this.field.length;
    this.version++;
  }
};


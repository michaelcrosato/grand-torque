// src/view/roadnoise.ts
var textures = ["kerb", "grass", "gravel"];
var dry = { kerb: { level: 0, pan: 0 }, grass: { level: 0, pan: 0 }, gravel: { level: 0, pan: 0 }, hz: 0, loose: 0 };
function contacts(r, p, wheels) {
  if (r.id === "yard" || p.jack > 0 || p.speed < 0.15 || Math.abs(p.d) < 2.4) return dry;
  const a = Math.cos(p.yaw), b = Math.sin(p.yaw), yaw = p.yawRate ?? 0;
  const m = { kerb: { level: 0, pan: 0 }, grass: { level: 0, pan: 0 }, gravel: { level: 0, pan: 0 }, hz: 0, loose: 0 };
  for (const w of wheels) {
    const x = w.x * a - w.z * b, z = w.x * b + w.z * a, q2 = r.project(p.x + x, p.z + z, p.s, 7);
    const kind = surface(q2, q2.d, r.rel(q2.s), r.dir);
    if (kind !== "kerb" && kind !== "gravel" && kind !== "grass") continue;
    const v = m[kind];
    v.level++;
    v.pan += Math.sign(w.z);
    if (kind === "kerb") {
      const vx = (p.vx ?? a * p.speed) - yaw * z, vz = (p.vz ?? b * p.speed) + yaw * x;
      const ds = Math.abs(q2.fx * vx + q2.fz * vz) * Math.sqrt(1 + sq(q2.slope)) / Math.max(0.51, 1 - q2.d * q2.k);
      m.hz += ds / ribSpacing;
    } else m.loose += 0.25;
  }
  if (m.kerb.level) m.hz /= m.kerb.level;
  for (const k of textures) {
    const v = m[k];
    if (!v.level) continue;
    const speed = k === "kerb" ? m.hz * ribSpacing : p.speed;
    v.pan /= v.level;
    v.level = smooth(0.22, 4, speed) * Math.sqrt(clamp(speed / 36)) * Math.sqrt(v.level) * 0.5;
  }
  return m;
}
var noise4 = /* @__PURE__ */ new WeakMap();
function scatter(ctx, kind) {
  let bank = noise4.get(ctx);
  if (!bank) {
    bank = {};
    noise4.set(ctx, bank);
  }
  const cached = bank[kind];
  if (cached) return cached;
  const stones = kind === "gravel", rng = new Random(5708, kind), sr = ctx.sampleRate;
  const n = Math.round((stones ? 3.847 : 4.237) * sr), buf = ctx.createBuffer(1, n, sr), a = buf.getChannelData(0);
  for (let j = 0; j < (stones ? 625 : 168); j++) {
    const start2 = Math.floor(rng.next() * n), len = sr * (stones ? rng.range(3e-3, 0.019) : rng.range(0.048, 0.203));
    const f = TAU * (stones ? rng.range(545, 3760) : rng.range(65, 215)) / sr;
    const gain = (stones ? 0.6 : 1) * rng.range(0.14, 0.87);
    let low = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len, x = rng.range(-1, 1);
      low += 0.16 * (x - low);
      const v = stones ? u * 9 * Math.exp(-u * 7) * (1 - u) * (0.66 * Math.sin(f * i) + x) : sq(Math.sin(Math.PI * u)) * (0.68 * low + 0.21 * x + 0.084 * Math.sin(f * i));
      a[(i + start2) % n] += v * gain;
    }
  }
  let peak = 0.01, squares = 0;
  for (const v of a) {
    peak = Math.max(peak, Math.abs(v));
    squares += v * v;
  }
  const scale2 = Math.min(0.97 / peak, 0.147 / Math.sqrt(squares / n));
  for (let i = 0; i < n; i++) a[i] *= scale2;
  bank[kind] = buf;
  return buf;
}


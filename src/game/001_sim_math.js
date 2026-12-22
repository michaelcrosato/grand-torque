// src/sim/math.ts
var TAU = Math.PI * 2;
var G = 9.80665;
var HZ = 120;
var DT = 1 / HZ;
var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Two remainders of a fraction are slow, and nearly every value is already between -m and m. To the last bit, the
// same as (v % m + m) % m: replays and ghosts depend on it.
var mod = (v, m) => {
  if (v < m && v > -m) {
    const s = v + m, d = s - m;
    return s < m ? s : d < m ? d : d - m;
  }
  return (v % m + m) % m;
};
var wrap = (v, m) => mod(v + m * 0.5, m) - m * 0.5;
var lerp = (a, b, k) => a + (b - a) * k;
var unlerp = (a, b, v) => clamp((v - a) / (b - a));
function smooth(a, b, v) {
  const t2 = unlerp(a, b, v);
  return t2 * t2 * (3 - 2 * t2);
}
var approach = (a, b, delta) => a + clamp(b - a, -delta, delta);
var damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
var angle = (v) => Math.atan2(Math.sin(v), Math.cos(v));
var mixAngle = (a, b, k) => a + angle(b - a) * k;
var sq = (v) => v * v;
function table(curve, n, col = 1) {
  if (n <= curve[0][0]) return curve[0][col];
  for (let i = 1; i < curve.length; i++) {
    const a = curve[i - 1], b = curve[i];
    if (n <= b[0]) return lerp(a[col], b[col], (n - a[0]) / (b[0] - a[0]));
  }
  return curve[curve.length - 1][col];
}
var Random = class {
  state;
  constructor(seed, label2 = "") {
    this.state = seed | 0;
    for (const c of label2) this.state = Math.imul(this.state ^ c.charCodeAt(0), 16777619);
  }
  next = () => {
    let t2 = this.state = this.state + 1831565813 | 0;
    t2 = Math.imul(t2 ^ t2 >>> 15, t2 | 1);
    t2 ^= t2 + Math.imul(t2 ^ t2 >>> 7, t2 | 61);
    return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296;
  };
  range(a, b) {
    return lerp(a, b, this.next());
  }
  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }
};
function formatTime(t2, ms2 = 3) {
  if (!Number.isFinite(t2) || t2 < 0) return "–:––.–––";
  const n = Math.round(t2 * 1e3);
  return Math.floor(n / 6e4) + ":" + String(Math.floor(n / 1e3) % 60).padStart(2, "0") + (ms2 ? "." + String(n % 1e3).padStart(3, "0").slice(0, ms2) : "");
}


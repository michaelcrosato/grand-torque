// src/sim/course.ts
var pit = courses_default.pit;
var quayWalls = { stand: -10.021, divider: 9.211, rim: 0.434, standsTo: 178.6, separateTo: 116 };
function height(p, d) {
  return p.y + Math.tan(p.bank) * d - Math.min(1, sq(d / p.half)) * p.crown;
}
function xyz(p, d = 0, h = 0) {
  return { x: p.x - p.fz * d, y: height(p, d) + h, z: p.z + p.fx * d };
}
function inPitSpan(s) {
  return s >= pit.entry && s <= pit.exit;
}
var ribSpacing = 0.54;
function kerbHeight(s) {
  return 0.033 + 0.011 * Math.cos(s * Math.PI * 2 / ribSpacing);
}
function surface(p, d, rel, dir3) {
  const edge3 = Math.abs(d) - p.half;
  if (Math.abs(edge3 + 0.16) < 0.095) return "paint";
  if (edge3 <= 0) return "road";
  if (p.yard) return "paved";
  if (d * dir3 > 0 && inPitSpan(rel)) return Math.abs(d * dir3 - 9.2) < 0.125 ? "paint" : "pit";
  if (p.kerb * d > 0 && edge3 < 0.85) return "kerb";
  if (p.gravel * d > 0 && edge3 > 1.05) return "gravel";
  if (edge3 < 1.4 || Math.abs(rel) < 225) return "paved";
  return "grass";
}
var routes = /* @__PURE__ */ new Map();
function course(id, reverse = false) {
  const key2 = id + (reverse ? "-" : "+");
  if (!routes.has(key2)) routes.set(key2, new Course(id, reverse));
  return routes.get(key2);
}
var nearestFrac = 0, nearestBest = 0;
var ground = { s: 0, d: 0, y: 0, bank: 0, half: 0, crown: 0, kerb: 0, gravel: 0, yard: false };
var Course = class {
  id;
  dir;
  L;
  n;
  ds;
  sections;
  gates = [];
  points = [];
  grid = /* @__PURE__ */ new Map();
  bends = [];
  constructor(id, reverse = false) {
    this.id = id;
    this.dir = reverse ? -1 : 1;
    const layout = courses_default.layouts[id];
    const coords = layout.points.flatMap((group7) => courses_default.anchors[group7]);
    const spline = new T.CatmullRomCurve3(coords.map(([x, z, y]) => new T.Vector3(x, y ?? 6, z)), true, "centripetal");
    spline.arcLengthDivisions = 8e3;
    this.L = spline.getLength();
    this.n = Math.ceil(this.L);
    this.ds = this.L / this.n;
    this.sections = layout.sectors.map((s) => reverse ? this.L - s : s).sort((a, b) => a - b);
    for (let sec = 0; sec < 3; sec++) {
      const a = sec ? this.sections[sec - 1] : 0, b = sec < 2 ? this.sections[sec] : this.L;
      const count2 = Math.round((b - a) / (id === "yard" ? 24 : 42));
      for (let k = 1; k <= count2; k++) this.gates.push(k === count2 ? b : lerp(a, b, k / count2));
    }
    const pos = Array.from({ length: this.n }, (_, i) => spline.getPointAt(mod(this.dir * i, this.n) / this.n));
    const get = (i) => pos[mod(i, this.n)];
    const headings = pos.map((_, i) => Math.atan2(get(i + 1).z - get(i - 1).z, get(i + 1).x - get(i - 1).x));
    const hd = (i) => headings[mod(i, this.n)];
    const yard = id === "yard";
    for (let i = 0; i < this.n; i++) {
      const s = i * this.ds, rel = this.rel(s), d = Math.abs(rel), yaw = hd(i), fx2 = Math.cos(yaw), fz = Math.sin(yaw);
      const { x, y, z } = pos[i], k = angle(hd(i + 3) - hd(i - 3)) / (6 * this.ds);
      const slope2 = (get(i + 1).y - get(i - 1).y) / (2 * this.ds);
      const broadK = angle(hd(i + 14) - hd(i - 14)) / (28 * this.ds);
      const inGrid = yard ? 0 : smooth(264, 160, d);
      const bank = yard ? 0 : -clamp(broadK * 3.75, -0.1047, 0.1047) * (1 - inGrid);
      const half2 = layout.width / 2 + inGrid * 1.5, crown = (yard ? 0.015 : 0.043) * (1 - inGrid);
      const outside = -Math.sign(broadK), curve = smooth(18e-4, 0.014, Math.abs(broadK));
      const run = smooth(2e-3, 0.014, Math.abs(angle(hd(i + 60) - hd(i)) / (60 * this.ds)));
      const shoulder2 = yard ? 2.9 : 2.75;
      const left2 = half2 + shoulder2 + (!yard && outside < 0 ? Math.max(run, curve) * 4 : 0);
      const right2 = half2 + shoulder2 + (!yard && outside > 0 ? Math.max(run, curve) * 4 : 0);
      const cb = Math.cos(bank), sb = Math.sin(bank), cs = 1 / Math.sqrt(1 + slope2 * slope2), ss = slope2 * cs;
      const sector = s < this.sections[0] ? 0 : s < this.sections[1] ? 1 : 2;
      const p = {
        s,
        x,
        y,
        z,
        fx: fx2,
        fz,
        yaw,
        k,
        slope: slope2,
        bank,
        half: half2,
        left: left2,
        right: right2,
        yard,
        drain: 0.45 + 0.16 * Math.sin(0.043 * x + 0.078 * z) + 0.25 * Math.abs(bank / 0.105),
        sector,
        gravel: !yard && Math.max(run, curve) > 0.62 && d > 246 ? outside : 0,
        kerb: curve > 0.23 && inGrid < 0.1 ? -outside : 0,
        drainSide: Math.sign(bank),
        crown,
        rx: -fz * cb - fx2 * ss * sb,
        ry: cs * sb,
        rz: fx2 * cb - fz * ss * sb,
        ux: fz * sb - fx2 * ss * cb,
        uy: cs * cb,
        uz: -fx2 * sb - fz * ss * cb,
        line: 0,
        lineK: k,
        limit: 80,
        apex: 0,
        near: [],
        safe: s
      };
      this.points.push(p);
      const key2 = this.gridKey(x, z), bucket2 = this.grid.get(key2) || [];
      bucket2.push(i);
      this.grid.set(key2, bucket2);
    }
    if (!yard) this.shoulders();
    this.racingLine();
  }
  // Widening before a bend must not switch across the road in a single
  // metre at the inflection. Blend the two edges separately, preserving
  // the flat apron and the control points of the timed road.
  shoulders() {
    const widths = this.points.map((p) => [p.left - p.half, p.right - p.half]);
    const span5 = 14;
    this.points.forEach((p, i) => {
      let left2 = 0, right2 = 0;
      for (let j = 1 - span5; j < span5; j++) {
        const w = (span5 - Math.abs(j)) / (span5 * span5), u = widths[mod(i + j, this.n)];
        left2 += u[0] * w;
        right2 += u[1] * w;
      }
      const d = Math.abs(this.rel(p.s)), lane = lerp(3, 18.5 - p.half, smooth(242, 196, d));
      p.left = p.half + (this.dir < 0 ? Math.max(lane, left2) : left2);
      p.right = p.half + (this.dir > 0 ? Math.max(lane, right2) : right2);
      if (p.gravel && (p.gravel > 0 ? right2 : left2) < 4.4) p.gravel = 0;
    });
  }
  // Limits relative to the centreline normal. A guided car runs on
  // the far side of the concrete divider, including in reverse.
  bounds(p, service2 = false) {
    const d = Math.abs(this.rel(p.s));
    if (this.id === "yard" || d >= 255) return p;
    const left2 = this.dir > 0 ? p.left : p.right, right2 = this.dir > 0 ? p.right : p.left;
    const a = quayWalls;
    const inner = (p.z - a.stand - a.rim) / Math.max(0.65, Math.abs(p.fx));
    let l = lerp(Math.min(left2, inner), left2, smooth(a.standsTo + 2, 214, d));
    let r = right2;
    if (service2) l = lerp(-a.divider - a.rim, l, smooth(a.separateTo, 144, d));
    else {
      const shoulder2 = a.divider - a.rim + smooth(a.separateTo, 157, d) * 1.625;
      r = lerp(Math.min(right2, shoulder2), right2, smooth(213, 255, d));
    }
    return this.dir > 0 ? { left: l, right: r } : { left: r, right: l };
  }
  rel(s) {
    return wrap(s, this.L);
  }
  world(s) {
    return mod(s * this.dir, this.L);
  }
  sample(i) {
    return this.points[mod(i, this.n)];
  }
  nearest(s) {
    return this.sample(Math.round(s / this.ds));
  }
  at(dist) {
    const s = mod(dist, this.L), q2 = s / this.ds, i = Math.floor(q2), t2 = q2 - i, a = this.sample(i), b = this.sample(i + 1);
    return {
      ...a,
      s,
      x: lerp(a.x, b.x, t2),
      y: lerp(a.y, b.y, t2),
      z: lerp(a.z, b.z, t2),
      yaw: mixAngle(a.yaw, b.yaw, t2),
      fx: lerp(a.fx, b.fx, t2),
      fz: lerp(a.fz, b.fz, t2),
      k: lerp(a.k, b.k, t2),
      slope: lerp(a.slope, b.slope, t2),
      bank: lerp(a.bank, b.bank, t2),
      half: lerp(a.half, b.half, t2),
      left: lerp(a.left, b.left, t2),
      right: lerp(a.right, b.right, t2),
      line: lerp(a.line, b.line, t2),
      limit: lerp(a.limit, b.limit, t2)
    };
  }
  pos(s, d = 0, h = 0) {
    return xyz(this.at(s), d, h);
  }
  gridKey(x, z) {
    return Math.floor(x / 25) * 8192 + Math.floor(z / 25);
  }
  project(x, z, hint, span5 = 9) {
    const found = this.find(x, z, hint, span5), a = this.at((found + nearestFrac) * this.ds);
    return Object.assign(a, { d: (z - a.z) * a.fx - (x - a.x) * a.fz, dist: Math.sqrt(nearestBest) });
  }
  find(x, z, hint, span5) {
    let best = Infinity, index2 = -1, frac = 0;
    const { points, n } = this;
    if (hint !== void 0) {
      let i = Math.round(mod(hint, this.L) / this.ds) - span5;
      i = mod(i, n);
      let a2 = points[i];
      for (let left = 2 * span5 + 1; left > 0; left--) {
        const j = i + 1 === n ? 0 : i + 1, b = points[j], u = b.x - a2.x, v = b.z - a2.z;
        const dx2 = x - a2.x, dz = z - a2.z, q = (dx2 * u + dz * v) / (u * u + v * v), k = q < 0 ? 0 : q > 1 ? 1 : q;
        const ex = dx2 - k * u, ez = dz - k * v, dist = ex * ex + ez * ez;
        if (dist < best) {
          best = dist;
          index2 = i;
          frac = k;
        }
        i = j;
        a2 = b;
      }
      if (best <= 400) {
        nearestFrac = frac;
        nearestBest = best;
        return index2;
      }
    }
    const test = (i) => {
      const a2 = this.points[i], b = this.points[(i + 1) % this.n], u = b.x - a2.x, v = b.z - a2.z;
      const dx2 = x - a2.x, dz = z - a2.z, k = clamp((dx2 * u + dz * v) / (u * u + v * v));
      const dist = sq(dx2 - k * u) + sq(dz - k * v);
      if (dist < best) {
        best = dist;
        index2 = i;
        frac = k;
      }
    };
    if (best > 400) {
      const key2 = this.gridKey(x, z);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const bucket2 = this.grid.get(key2 + i * 8192 + j);
        if (bucket2) for (const id of bucket2) test(id);
      }
      if (best > 625) for (let i = 0; i < this.n; i++) test(i);
    }
    nearestFrac = frac;
    nearestBest = best;
    return index2;
  }
  /** What a wheel needs to know of the road under it, written into `out`: project() without making anything. */
  under(x, z, hint, span5, out) {
    const at3 = this.find(x, z, hint, span5), s = mod((at3 + nearestFrac) * this.ds, this.L), q2 = s / this.ds, i = Math.floor(q2), t2 = q2 - i, a = this.sample(i), b = this.sample(i + 1);
    const px = lerp(a.x, b.x, t2), pz = lerp(a.z, b.z, t2);
    out.s = s;
    out.y = lerp(a.y, b.y, t2);
    out.bank = lerp(a.bank, b.bank, t2);
    out.half = lerp(a.half, b.half, t2);
    out.crown = a.crown;
    out.kerb = a.kerb;
    out.gravel = a.gravel;
    out.yard = a.yard;
    out.d = (z - pz) * lerp(a.fx, b.fx, t2) - (x - px) * lerp(a.fz, b.fz, t2);
    return out;
  }
  racingLine() {
    const n = this.n, yard = this.id === "yard", stride = yard ? 3 : 6;
    const path2 = this.points.map((p) => ({ x: p.x, z: p.z }));
    // Plain numbers side by side: this loop goes round the course some eighty times.
    const X = new Float64Array(n), Z = new Float64Array(n), FX = new Float64Array(n), FZ = new Float64Array(n), most = new Float64Array(n), at3 = new Float64Array(n);
    this.points.forEach((p, i) => {
      X[i] = p.x;
      Z[i] = p.z;
      FX[i] = p.fx;
      FZ[i] = p.fz;
      most[i] = p.half - (yard ? 1.5 : 1.62);
    });
    const PX = X.slice(), PZ = Z.slice();
    for (const hop of [stride * 4, stride * 2, stride, Math.ceil(stride / 2), 1]) {
      for (let pass = 0; pass < (hop === 1 ? 28 : 12); pass++) {
        for (let j = 0; j < n; j++) {
          const i = pass % 2 ? j : n - 1 - j, a = i < hop ? i - hop + n : i - hop, b = i + hop >= n ? i + hop - n : i + hop, max11 = most[i];
          const projected = ((PZ[a] + PZ[b]) / 2 - Z[i]) * FX[i] - ((PX[a] + PX[b]) / 2 - X[i]) * FZ[i];
          const line5 = at3[i] += (Math.min(max11, Math.max(-max11, projected)) - at3[i]) * 0.58;
          PX[i] = X[i] - FZ[i] * line5;
          PZ[i] = Z[i] + FX[i] * line5;
        }
      }
    }
    this.points.forEach((p, i) => p.line = at3[i]);
    const lines = this.points.map((p) => p.line);
    const span5 = yard ? 6 : 14;
    for (let i = 0; i < n; i++) {
      const p = this.points[i];
      let sum = 0;
      for (let j = -span5; j <= span5; j++) sum += lines[mod(i + j - (yard ? 1 : 4), n)] * (span5 + 1 - Math.abs(j));
      p.line = clamp(sum / sq(span5 + 1), 1.6 - p.half, p.half - 1.6);
      path2[i] = xyz(p, p.line);
    }
    const h = yard ? 4 : 9;
    for (let i = 0; i < n; i++) {
      const a = path2[mod(i - h, n)], b = path2[i], c = path2[mod(i + h, n)], p = this.points[i];
      const ax = b.x - a.x, az = b.z - a.z, bx = c.x - b.x, bz = c.z - b.z;
      p.lineK = 2 * (ax * bz - az * bx) / (Math.hypot(ax, az) * Math.hypot(bx, bz) * Math.hypot(ax + bx, az + bz));
      p.limit = Math.min(82, Math.sqrt(G / Math.max(1e-4, Math.abs(p.lineK))));
    }
    for (let j = 0; j < 2; j++) {
      for (let i = n - 1; i >= 0; i--) {
        const p = this.points[i], q2 = this.sample(i + 1);
        p.limit = Math.min(p.limit, Math.sqrt(sq(q2.limit) + 2 * (7.7 + p.slope * G) * this.ds));
      }
      for (let i = 0; i < n; i++) {
        const q2 = this.sample(i - 1), p = this.points[i];
        p.limit = Math.min(p.limit, Math.sqrt(sq(q2.limit) + 2 * (4.4 - p.slope * G) * this.ds));
      }
    }
    for (let i = 0; i < n; i++) {
      const p = this.points[i], k = Math.abs(p.k);
      if (k < (yard ? 0.05 : 7e-3)) continue;
      let peak = true;
      for (let j = 1; j < (yard ? 12 : 48); j++) if (Math.max(Math.abs(this.sample(i - j).k), Math.abs(this.sample(i + j).k)) > k) {
        peak = false;
        break;
      }
      if (peak) {
        p.apex = Math.sign(p.k);
        this.bends.push({ s: p.s, k: p.k, limit: p.limit });
      }
    }
  }
};
var tunnel = { a: 2024, b: 2174 };
var arcade = { a: 839, b: 939 };
function shelter(r, s) {
  const x = r.world(s);
  if (r.id === "ridge") return smooth(tunnel.a - 3, tunnel.a + 2, x) * smooth(tunnel.b + 3, tunnel.b - 2, x);
  if (r.id === "coast") return smooth(arcade.a - 2, arcade.a + 2, x) * smooth(arcade.b + 2, arcade.b - 2, x);
  return 0;
}


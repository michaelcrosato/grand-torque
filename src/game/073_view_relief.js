// src/view/relief.ts
var chart = {
  x: -560,
  z: -662.5,
  n: 168,
  m: 122,
  step: 6.25,
  scale: 384e-5,
  elevation: 242e-5,
  base: 0.087
};
var boardWidth = chart.n * chart.step * chart.scale;
var boardHeight = chart.m * chart.step * chart.scale;
var horiz = (x) => (x - chart.x) * chart.scale - boardWidth * 0.5;
var vert = (z) => boardHeight * 0.5 - (z - chart.z) * chart.scale;
var branch = [752, 2322];
var Relief = class {
  heights = new Float32Array((chart.n + 1) * (chart.m + 1));
  gaps = new Float32Array(this.heights.length).fill(500);
  water = new Float32Array(this.heights.length);
  constructor() {
    const { n, m, step: step6 } = chart;
    const h = this.heights, g = this.gaps;
    const blend = new Float32Array(h.length);
    const grade2 = (road) => {
      const limits2 = Math.ceil(80 / step6);
      for (let j = 0; j < road.n; j += 3) {
        const p = road.points[j], v = (p.x - chart.x) / step6, u = (p.z - chart.z) / step6;
        const a = Math.round(v), b = Math.round(u);
        const s = Math.abs(road.rel(p.s));
        const port = smooth(270, 193, s);
        const head = smooth(238, 342, p.s) * smooth(677, 527, p.s);
        const bay2 = road.id === "ridge" ? smooth(1203, 1302, p.s) * smooth(1812, 1692, p.s) : 0;
        for (let ix = Math.max(0, a - limits2); ix <= Math.min(n, a + limits2); ix++) {
          const base2 = ix * (m + 1), east2 = sq(v - ix);
          for (let iz = Math.max(0, b - limits2); iz <= Math.min(m, b + limits2); iz++) {
            const k = base2 + iz, d = (east2 + sq(u - iz)) * sq(step6);
            if (d >= sq(g[k])) continue;
            g[k] = Math.sqrt(d);
            h[k] = p.y;
            const outward = (iz - u) * p.fx - (ix - v) * p.fz > 0;
            blend[k] = outward ? Math.max(port, head, bay2) : 0;
          }
        }
      }
    };
    grade2(course("coast"));
    grade2(course("ridge"));
    for (let ix = 0; ix <= n; ix++) for (let iz = 0; iz <= m; iz++) {
      const k = ix * (m + 1) + iz, x = chart.x + ix * step6, z = chart.z + iz * step6;
      let natural = headlandAt(x, z).h;
      const port = smooth(272, 210, Math.abs(x)) * smooth(42, 24, z);
      natural = lerp(natural, -8, smooth(-515, -606, z) * smooth(-337, -207, x) * smooth(31, -38, x));
      natural = lerp(natural, -12, blend[k]);
      natural = lerp(natural, -8, smooth(46, 84, z));
      const raw = lerp(h[k], natural, smooth(19, lerp(72, 42, blend[k]), g[k]));
      h[k] = lerp(raw, 5.5, Math.max(port * smooth(-24, -7, z), smooth(26, 15, Math.hypot(x - 458, z + 15))));
    }
    for (let j = 0; j < 3; j++) {
      const prev = h.slice(), stride = m + 1;
      for (let i = 1; i < n; i++) for (let b = 1; b < m; b++) {
        const k = i * stride + b;
        const avg = 0.25 * (prev[k - stride] + prev[k + stride] + prev[k - 1] + prev[k + 1]);
        h[k] = lerp(h[k], avg, smooth(12, 26, g[k]) * 0.64);
      }
    }
    const r = this.water;
    for (let i = 0; i < r.length; i++) r[i] = h[i] >= 0 ? 0 : 145;
    for (const s of [1, -1]) for (let x = 0; x <= n; x++) for (let z = 0; z <= m; z++) {
      const k = (s < 0 ? n - x : x) * (m + 1) + (s < 0 ? m - z : z), d = k - s * (m + 1);
      if (z) r[k] = Math.min(r[k], r[k - s] + step6);
      if (x) r[k] = Math.min(
        r[k],
        r[d] + step6,
        z ? r[d - s] + step6 * Math.SQRT2 : 145,
        z < m ? r[d + s] + step6 * Math.SQRT2 : 145
      );
    }
  }
  sample(field2, i, j) {
    const u = clamp(i, 0, chart.n - 1e-5), v = clamp(j, 0, chart.m - 1e-5);
    const a = Math.floor(u), b = Math.floor(v), k = a * (chart.m + 1) + b, l = k + chart.m + 1;
    return lerp(lerp(field2[k], field2[l], u - a), lerp(field2[k + 1], field2[l + 1], u - a), v - b);
  }
  surface(i, j) {
    return this.sample(this.heights, i, j);
  }
  sounding(i, j) {
    return this.sample(this.water, i, j);
  }
  gap(x, z) {
    return this.sample(this.gaps, (x - chart.x) / chart.step, (z - chart.z) / chart.step);
  }
  // One buried support under the inlaid roads, a shallow stepped shoulder
  // at each contour and a flat lacquered sea.
  rise(i, j) {
    const h = Math.max(0, this.surface(i, j)), v = h / 6, l = Math.floor(v);
    const carve = lerp(h, 6 * (l + smooth(0.32, 0.666, v - l)), 0.68);
    const rim3 = smooth(0, 5, Math.min(i, j, chart.n - i, chart.m - j));
    const slot3 = smooth(118, 124, i) * smooth(43, 36, j);
    return chart.base + chart.elevation * rim3 * lerp(carve, Math.min(34, carve), slot3);
  }
  at(x, z) {
    return this.rise((x - chart.x) / chart.step, (z - chart.z) / chart.step);
  }
  ribbon(x, z, ridge) {
    return this.at(x, z) + (ridge ? 0.021 : 0.033);
  }
};


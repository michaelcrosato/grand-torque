// src/view/landscape.ts
var Landscape = class {
  constructor(root, track, fast) {
    this.root = root;
    this.track = track;
    this.fast = fast;
    this.step = fast ? 7 : 4;
    const n = this.n = Math.ceil(1390 / this.step), m = this.m = Math.ceil(1065 / this.step), stride = m + 1;
    const count2 = (n + 1) * stride;
    this.heights = new Float32Array(count2);
    this.gap = new Float32Array(count2).fill(999);
  }
  root;
  track;
  fast;
  x0 = -715;
  z0 = -839;
  n = 0;
  m = 0;
  step = 4;
  spurs = [];
  heights;
  gap;
  scrub = scrub();
  groundshade;
  earth;
  occlusion;
  *build() {
    const { track, root, fast, n, m } = this, stride = m + 1, count2 = this.heights.length;
    const yard = track.id === "yard";
    const field2 = this.heights, dist = this.gap, ids = new Uint16Array(count2);
    for (let j = 0; j < track.n; j += 2) {
      const p = track.sample(j);
      const ix = Math.round((p.x - this.x0) / this.step), iz = Math.round((p.z - this.z0) / this.step), r = Math.ceil(82 / this.step);
      for (let x = ix - r; x <= ix + r; x++) for (let z = iz - r; z <= iz + r; z++) {
        const i = x * stride + z;
        if (x < 0 || z < 0 || x > n || z > m) continue;
        const dx2 = this.x0 + x * this.step - p.x, dz = this.z0 + z * this.step - p.z;
        const delta = sq(dx2) + sq(dz);
        if (delta < dist[i] * dist[i]) {
          dist[i] = Math.sqrt(delta);
          ids[i] = j;
        }
      }
    }
    yield;
    const color5 = new T11.Color(), rock = new T11.Color(9733492), green2 = new T11.Color(6648902), ochre6 = new T11.Color(11707758);
    const colors2 = this.earth = new Float32Array(count2 * 3);
    this.occlusion = new Float32Array(count2).fill(1);
    for (let u = 0; u <= n; u++) for (let v = 0; v <= m; v++) {
      const i = u * stride + v, p = track.points[ids[i]], x = u * this.step + this.x0, z = v * this.step + this.z0;
      let { noise1, micro, headland, h } = headlandAt(x, z, yard);
      const ds = dist[i], d = (z - p.z) * p.fx - (x - p.x) * p.fz;
      const s = track.world(p.s), mid2 = s > 275 && s < 775, dir3 = track.dir;
      const grid7 = Math.abs(track.rel(s));
      const near = grid7 < 232 ? 21.8 : Math.max(p.left, p.right) + 0.31;
      const local2 = height(p, clamp(d, -p.left, p.right)) - 0.36 - 0.55 * smooth(near - 5, near + 1, ds);
      const head = dir3 * d > 0 && mid2 ? smooth(245, 340, s) * smooth(669, 525, s) : 0;
      const bay2 = dir3 * d > 0 && track.id === "ridge" ? smooth(1225, 1310, s) * smooth(1805, 1671, s) : 0;
      const port = smooth(258, 212, grid7) * smooth(-0.4, 1, dir3 * d);
      const dropoff = Math.max(head, bay2, port);
      h = lerp(h, -9, dropoff);
      field2[i] = lerp(local2, h, smooth(near, lerp(74, bay2 > 0 ? 46 : 33, dropoff), ds));
      color5.copy(green2).lerp(ochre6, clamp(0.03 + (noise1 - 0.24) * 1.5)).lerp(rock, clamp((micro - 0.4) * 2.4 + 0.15 * headland));
      color5.multiplyScalar(0.59 + 0.72 * micro).toArray(colors2, i * 3);
    }
    for (let pass = 0; pass < 4; pass++) {
      const prev = field2.slice();
      for (let i = stride + 1; i < count2 - stride - 1; i++) if (dist[i] > 12) field2[i] = lerp(prev[i], 0.25 * (prev[i - stride] + prev[i + stride] + prev[i - 1] + prev[i + 1]), 0.58);
    }
    if (track.id === "ridge") {
      const level = 55.8;
      for (let u = 0; u <= n; u++) for (let v = 0; v <= m; v++) {
        const x = this.x0 + u * this.step, z = this.z0 + v * this.step;
        const delta = Math.hypot(x - 182, z + 560), i = u * stride + v;
        const pool = smooth(-243, -214, x) * smooth(36, 9, x) * smooth(-522, -545, z) * smooth(-732, -694, z);
        if (pool > 0 && dist[i] > 19) field2[i] = lerp(field2[i], Math.min(field2[i], -4.72), pool * smooth(19, 31, dist[i]));
        if (delta < 52 && dist[i] > 13) {
          const strength = smooth(50, 16, delta) * smooth(13, 20, dist[i]);
          field2[i] = lerp(field2[i], level, strength);
        }
      }
    }
    if (!yard) for (const out of [true, false]) {
      const spur = junction(track, out);
      this.spurs.push(spur);
      clearBranch(field2, n, m, this.x0, this.z0, this.step, spur);
    }
    for (let i = 0; i < count2; i++) if (dist[i] < 16) {
      const p = track.points[ids[i]];
      const d = (i % stride * this.step + this.z0 - p.z) * p.fx - (Math.floor(i / stride) * this.step + this.x0 - p.x) * p.fz;
      field2[i] = Math.min(field2[i], height(p, clamp(d, -p.left, p.right)) - 0.295);
    }
    for (const p of track.points) {
      const span5 = p.left + p.right, steps2 = Math.ceil(span5 / 0.802);
      for (let j = 0; j <= steps2; j++) {
        const d = span5 * j / steps2 - p.left, x = p.x - p.fz * d, z = p.z + p.fx * d;
        const excess = this.at(x, z) - height(p, d) + 0.19;
        if (excess <= 0) continue;
        const u = (x - this.x0) / this.step, v = (z - this.z0) / this.step;
        const ix = Math.floor(u), iz = Math.floor(v), i = ix * stride + iz;
        field2[i] -= excess;
        field2[i + 1 + stride] -= excess;
        field2[i + (u - ix > v - iz ? stride : 1)] -= excess;
      }
    }
    yield;
    const g = gridGeo(n, m, (u, v) => [u * this.step + this.x0, field2[u * stride + v], v * this.step + this.z0], true, (u, v) => [u * this.step / 21.2, v * this.step / 21.2]);
    g.setAttribute("color", new T11.BufferAttribute(colors2, 3));
    const mineral2 = new T11.Color(11772808), pine = new T11.Color(4610866);
    const normal = g.attributes.normal;
    for (let u = 1; u < n; u++) for (let v = 1; v < m; v++) {
      const i = u * stride + v, y = field2[i];
      if (dist[i] < 19 || y < -0.4) continue;
      const x = u * this.step + this.x0, z = v * this.step + this.z0;
      const moss = noise(x / 24 + 63, z / 24);
      const grade2 = 1 - normal.getY(i);
      const hollow = (field2[i + stride] + field2[i - stride] + field2[i + 1] + field2[i - 1] - 4 * y) / this.step;
      const cut2 = smooth(0.056, 0.312, grade2 + 0.17 * (0.58 - moss)) * 0.89;
      const bank = smooth(20, 47, dist[i]);
      color5.fromArray(colors2, i * 3);
      color5.lerp(pine, bank * 0.78 * smooth(0.24, 0.829, moss + 0.48 * hollow));
      color5.lerp(mineral2, bank * clamp(cut2 + 0.55 * smooth(4, 0.38, y)));
      color5.multiplyScalar(1 - bank * clamp(0.776 * hollow, -0.181, 0.441)).toArray(colors2, i * 3);
    }
    const sw = fast ? 1024 : 2048, sh = sw * 3 / 4;
    const ao = this.groundshade = new T11.DataTexture(new Uint8Array(sw * sh).fill(255), sw, sh, T11.RedFormat);
    ao.minFilter = T11.LinearMipmapLinearFilter;
    ao.magFilter = T11.LinearFilter;
    ao.generateMipmaps = true;
    ao.channel = 1;
    ao.needsUpdate = true;
    const uv8 = new T11.BufferAttribute(new Float32Array(count2 * 2), 2);
    for (let u = 0; u <= n; u++) for (let v = 0; v <= m; v++) uv8.setXY(u * stride + v, u / n, v / m);
    g.setAttribute("uv1", uv8);
    yield;
    const ground = mat(16777215, 0.978, 0, { vertexColors: true, map: sharedTexture(root, "hills/" + fast, () => groundCover(fast, true)), aoMap: ao });
    if (fast) mesh(root, g, ground, 0, 0, 0, false);
    else terrainPatches(root, g, ground, n, m, 67);
    yield;
    let stone;
    const surface4 = () => stone ??= flutes(544);
    const rockFace = mat(16777215, 0.976, 0, { vertexColors: true, side: T11.DoubleSide, ...fast ? {} : {
      map: sharedTexture(root, "cliff", () => surface4().map),
      normalMap: sharedTexture(root, "cliffNormals", () => surface4().normalMap)
    } });
    for (let level = 0; level < 3; level++) {
      yield;
      const ridge = highlands(level, fast), { geo, steps: steps2, layers } = ridge;
      if (level === 0) plant(root, ridge, fast, rockFace, this.scrub);
      terrainPatches(root, geo, rockFace, steps2, layers, fast ? 144 : 176);
    }
  }
  at(x, z) {
    const u = clamp((x - this.x0) / this.step, 0, this.n - 1e-3), v = clamp((z - this.z0) / this.step, 0, this.m - 1e-3);
    const ix = Math.floor(u), iz = Math.floor(v), i = ix * (this.m + 1) + iz, j = i + this.m + 1;
    const h = this.heights;
    const a = u - ix, b = v - iz;
    return a > b ? h[i] * (1 - a) + h[j] * (a - b) + h[j + 1] * b : h[i] * (1 - b) + h[i + 1] * (b - a) + h[j + 1] * a;
  }
  // Bake ambient occlusion beneath stands and walls. It remains in the
  // terrain outside the small area covered by the moving shadow camera.
  shade(x, z, r, amount = 0.58) {
    const radius2 = Math.max(1.24, r / this.step);
    const u = (x - this.x0) / this.step, v = (z - this.z0) / this.step;
    const { width: w, height: h, data } = this.groundshade.image;
    const tx = u * w / this.n - 0.5, ty = v * h / this.m - 0.5;
    const extent = Math.max(1.05, r * 0.744);
    const rw = extent * w / (this.n * this.step), rh = extent * h / (this.m * this.step);
    for (let i = Math.max(0, Math.ceil(tx - rw)); i <= Math.min(w - 1, tx + rw); i++) {
      for (let j = Math.max(0, Math.ceil(ty - rh)); j <= Math.min(h - 1, ty + rh); j++) {
        const d = sq((i - tx) / rw) + sq((j - ty) / rh);
        if (d >= 1) continue;
        const k = j * w + i;
        data[k] = Math.max(28, data[k] * (1 - smooth(1, 6e-3, d) * Math.min(0.941, amount * 1.32)));
      }
    }
    for (let i = Math.max(0, Math.floor(u - radius2)); i <= Math.min(this.n, u + radius2); i++) {
      for (let j = Math.max(0, Math.floor(v - radius2)); j <= Math.min(this.m, v + radius2); j++) {
        const q2 = smooth(1, 0.04, (sq(i - u) + sq(j - v)) / sq(radius2));
        if (q2 <= 0) continue;
        const k = i * (this.m + 1) + j, old = this.occlusion[k];
        const next = Math.max(0.36, old * (1 - q2 * amount * 0.697)), ratio2 = next / old;
        this.occlusion[k] = next;
        const color5 = k * 3;
        this.earth[color5] *= ratio2;
        this.earth[color5 + 1] *= ratio2 ** 0.84;
        this.earth[color5 + 2] *= ratio2 ** 0.612;
      }
    }
  }
  clear(x, z, r) {
    const u = Math.round((x - this.x0) / this.step), v = Math.round((z - this.z0) / this.step);
    if (u < 1 || v < 1 || u >= this.n || v >= this.m) return false;
    return this.gap[u * (this.m + 1) + v] > r + this.step * 0.71;
  }
};
function grain(size4, seed, opacity) {
  const rng = new Random(seed, "grain");
  return tile(fabric(size4, size4, (ctx, w, h) => {
    const data = ctx.createImageData(w, h);
    for (let i = 0, n = 0; i < w * h; i++, n += 4) {
      const v = 255 - opacity * ((rng.next() + rng.next()) * 63);
      data.data[n] = v;
      data.data[n + 1] = v;
      data.data[n + 2] = v;
      data.data[n + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
  }));
}
function groundCover(fast, hill = false) {
  const size4 = fast ? 256 : 512;
  const m = tile(fabric(size4, size4, (g, w, h) => {
    const pixels2 = g.createImageData(w, h), data = pixels2.data;
    const lattices = {};
    const field2 = (u, v, n) => {
      const known = lattices[n] ??= hashes(n, n);
      const x = u * n, z = v * n, a = Math.floor(x) % n, b = Math.floor(z) % n;
      const c = (a + 1) % n, d = (b + 1) % n * n, e2 = b * n;
      const s = smooth(0, 1, x - a), t2 = smooth(0, 1, z - b);
      return lerp(lerp(known[e2 + a], known[e2 + c], s), lerp(known[d + a], known[d + c], s), t2);
    };
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      const u = i / w, v = j / h, k = (j * w + i) * 4;
      const coarse = field2(u, v, 7), slope2 = field2(u, v, 18);
      const grass = field2(u, v, 42), sand = field2(u, v, 91), grain5 = hash(i, j);
      const color5 = 121 + coarse * 58 + grass * 42 + grain5 * 46 + sand * 43;
      const yellow2 = hill ? (slope2 - 0.46) * 26 + grain5 * 7 : (slope2 - 0.51) * 75 + grain5 * 31;
      data[k] = color5 + yellow2;
      data[k + 1] = color5 + 3;
      data[k + 2] = color5 - 0.57 * yellow2;
      data[k + 3] = 255;
    }
    g.putImageData(pixels2, 0, 0);
  }));
  m.anisotropy = 4;
  return m;
}
function flutes(n) {
  const height3 = new Float32Array(n * n);
  const albedo = new Uint8Array(4 * n * n), normal = new Uint8Array(4 * n * n);
  const lattices = {};
  const field2 = (x, y, w, h) => {
    const known = lattices[w] ??= hashes(w, h, 741);
    const i = Math.floor(x), j = Math.floor(y);
    const a = (i + w) % w, b = (j + h) % h, c = (a + 1) % w, d = (b + 1) % h * w, e2 = b * w;
    const u = smooth(0, 1, x - i);
    return lerp(lerp(known[e2 + a], known[e2 + c], u), lerp(known[d + a], known[d + c], u), smooth(0, 1, y - j));
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const u = i / n, v = j / n, k = j * n + i;
    const warp = field2(4 * u, 4 * v, 4, 4), rock = field2(17 * u, 18 * v, 17, 18);
    const crest = field2(45 * u, 55 * v, 45, 55);
    const offset = u + 0.11 * warp + 0.021 * rock + 33e-4 * crest;
    const gully = field2(19 * offset, v * 4, 19, 4);
    const crack = field2(56 * offset + rock, v * 12, 56, 12);
    const talus = field2(173 * u + gully, 123 * v + rock, 173, 123);
    const flow = 1 - Math.abs(gully * 2 - 1);
    const groove = smooth(0.04, 0.36, Math.abs(crack - 0.49));
    const base2 = 14 * (v + 0.063 * warp + 0.012 * rock + 7e-3 * crest + 13e-4 * talus);
    const bed = smooth(0.477, 0.497, Math.abs(base2 - Math.floor(base2) - 0.5));
    const ledge = 1 - Math.abs(field2(42 * offset + gully * 0.8, v * 23 + crest, 42, 23) - 0.47) * 1.98;
    const joints = smooth(0.36, 0.01, Math.abs(crack - 0.465)) * (0.14 + 0.74 * ledge);
    const veins = field2(109 * offset + gully, v * 37 + rock, 109, 37);
    const shape = flow * 0.466 + groove * 0.151 + 0.132 * rock + talus * 0.071 + 0.065 * crest - bed * 0.105 * rock + 0.139 * ledge;
    height3[k] = shape + veins * 0.043;
    const surface4 = clamp(0.106 + 0.716 * shape + 0.31 * warp + 0.16 * hash(i, j) - 0.276 * joints - 0.102 * bed);
    const limestone2 = smooth(0.48, 0.8, crest * 0.36 + rock * 0.44 + warp * 0.2);
    albedo[k * 4] = 255 * clamp(surface4 + 0.071 * limestone2);
    albedo[k * 4 + 1] = 255 * clamp(surface4 + 0.017 - 7e-3 * limestone2);
    albedo[k * 4 + 2] = 255 * clamp(surface4 + 0.01 - 0.051 * limestone2);
    albedo[k * 4 + 3] = 255;
  }
  const surf = V();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const u = height3[n * j + (i + n - 1) % n] - height3[n * j + (i + 1) % n];
    const v = height3[n * ((j + n - 1) % n) + i] - height3[n * ((j + 1) % n) + i];
    surf.set(4.11 * u, 2.82 * v, 1).normalize();
    const k = (j * n + i) * 4;
    normal[k] = Math.round(127.5 * (1 + surf.x));
    normal[k + 1] = Math.round(127.5 * (1 + surf.y));
    normal[k + 2] = Math.round(127.5 * (1 + surf.z));
    normal[k + 3] = 255;
  }
  function bake(channels) {
    const t2 = new T11.DataTexture(channels, n, n);
    t2.generateMipmaps = true;
    t2.minFilter = T11.LinearMipmapLinearFilter;
    t2.magFilter = T11.LinearFilter;
    t2.anisotropy = 4;
    t2.needsUpdate = true;
    return tile(t2);
  }
  const map = bake(albedo);
  map.colorSpace = T11.SRGBColorSpace;
  return { map, normalMap: bake(normal) };
}


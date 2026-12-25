// src/view/strata.ts
const T81=__webgpu;
function mineral(n) {
  const seed = 4901;
  const lattices = {};
  function field2(x, y, w, h) {
    const known = lattices[w] ??= hashes(w, h, seed);
    const a = Math.floor(x), b = Math.floor(y);
    const i = (a + w) % w, j = (b + h) % h * w, u = (i + 1) % w, v = (b + h + 1) % h * w;
    const t3 = smooth(0, 1, x - a);
    return lerp(lerp(known[j + i], known[j + u], t3), lerp(known[v + i], known[v + u], t3), smooth(0, 1, y - b));
  }
  const map = new Uint8Array(n * n * 4);
  for (let y = 0, j = 0; y < n; y++) for (let x = 0; x < n; x++, j += 4) {
    const u = x / n, v = y / n;
    const w = field2(u * 3, v * 4, 3, 4);
    const b = field2(u * 18, v * 30, 18, 30);
    const chip = field2(u * 56, v * 134, 56, 134);
    const texture10 = field2(u * 203, v * 279, 203, 279);
    const layer2 = v + 0.111 * (w - 0.5) + 0.018 * (b - 0.5) + 9e-3 * (chip - 0.5) + 3e-3 * (texture10 - 0.5);
    const wave = Math.cos(TAU * 10 * layer2);
    const edge3 = smooth(0.771, 0.991, wave);
    const rift = field2(u * 7 + b * 0.18 + chip * 0.083, v * 4, 7, 4);
    const crack = smooth(0.026, 3e-3, Math.abs(rift - 0.453));
    const base2 = 0.51 + 0.309 * w + 0.112 * b + 0.109 * chip + 0.157 * texture10 - 0.024 * wave;
    const l = base2 - edge3 * (0.138 + 0.237 * b) - 0.32 * crack * (0.34 + chip) - 0.28 * smooth(0.13, 0, texture10);
    const grain5 = 0.071 * hash(x, y);
    map[j] = 255 * clamp(l + grain5);
    map[j + 1] = 255 * clamp(l - 0.017 + grain5);
    map[j + 2] = 255 * clamp(l - 0.051 + 0.03 * b + grain5);
    map[j + 3] = 255;
  }
  const t2 = new T81.DataTexture(map, n, n);
  t2.minFilter = T81.LinearMipmapLinearFilter;
  t2.magFilter = T81.LinearFilter;
  t2.generateMipmaps = true;
  t2.needsUpdate = true;
  t2.anisotropy = 4;
  return tile(t2);
}
function outcrop(form2, detail = 2) {
  const geometry = new T81.IcosahedronGeometry(0.51, detail);
  const p = geometry.getAttribute("position"), uv8 = geometry.getAttribute("uv");
  const colors2 = new Float32Array(p.count * 3);
  const weld = /* @__PURE__ */ new Map();
  const q2 = V();
  const unit = new T81.Color();
  for (let i = 0; i < p.count; i++) {
    q2.fromBufferAttribute(p, i);
    const key2 = [q2.x, q2.y, q2.z].map((a) => Math.round(a * 8192)).join(",");
    const list = weld.get(key2) ?? [];
    list.push(i);
    weld.set(key2, list);
    const { x, y, z } = q2;
    const face4 = noise(2.65 * x + 1.21 * y + 4.3 * form2 + 119, z * 3.68 + y * 0.68 + 444);
    const chip = noise(z * 4.1 - x * 1.3 - form2 * 27, y * 4.41 + 9.17 * form2);
    const split = noise(6 * x + y * 4 + form2 - 0.2, z * 4.5 + y * 7);
    q2.multiplyScalar(0.822 + 0.174 * face4 + 0.219 * chip);
    q2.y = clamp(q2.y, -0.409, 0.338 + 0.138 * form2) + x * 0.116 + z * (form2 === 0 ? -0.19 : 0.123);
    q2.x += 0.122 * q2.y + 0.181 * (chip - 0.5);
    q2.z = clamp(q2.z, -0.408, 0.481) + 0.173 * (face4 - 0.5);
    const stratum = Math.trunc((q2.y + 1) * 9);
    q2.x += 0.028 * Math.sin(stratum * 2.4);
    q2.z += 0.032 * (split - 0.5);
    p.setXYZ(i, q2.x, q2.y, q2.z);
    uv8.setXY(i, q2.x + 0.63 * q2.z + 0.057 * form2, 0.39 * q2.z + q2.y + 0.039 * form2);
    const warmth = hash(form2, stratum) * 0.144;
    const shade2 = (0.84 + 0.145 * chip + 0.157 * split) * (0.52 + 0.49 * smooth(-0.38, 0.19, q2.y));
    unit.setRGB(shade2, shade2 * (1 - 0.32 * warmth), shade2 * (1 - 0.68 * warmth)).toArray(colors2, i * 3);
  }
  geometry.computeVertexNormals();
  const norm = geometry.getAttribute("normal"), avg = V();
  for (const ids of weld.values()) {
    avg.set(0, 0, 0);
    for (const i of ids) avg.add(q2.fromBufferAttribute(norm, i));
    avg.normalize();
    for (const i of ids) {
      q2.fromBufferAttribute(norm, i).lerp(avg, 0.427).normalize();
      norm.setXYZ(i, q2.x, q2.y, q2.z);
    }
  }
  geometry.setAttribute("color", new T81.BufferAttribute(colors2, 3));
  geometry.computeBoundingSphere();
  return geometry;
}
var Limestone = class {
  constructor(fast, root) {
    this.fast = fast;
    const map = sharedTexture(root, "mineral/" + fast, () => mineral(fast ? 256 : 512));
    this.surface = mat(16777215, 0.947, 0.017, { vertexColors: true, side: T81.DoubleSide, map });
    if (!fast) {
      this.surface.bumpMap = map;
      this.surface.bumpScale = 0.082;
    }
    for (let i = 0; i < 3; i++) this.shapes.push(outcrop(i, fast ? 1 : 2));
  }
  fast;
  surface;
  shapes = [];
  rand = new Random(1197, "broken ridge");
  rotation = new T81.Quaternion();
  euler = new T81.Euler();
  place(k, tint2, x, y, z, sx, sy, sz, cast2 = true) {
    if (!k.materials.has("mineral")) {
      k.materials.set("mineral", this.surface);
      for (let i = 0; i < this.shapes.length; i++) k.shapes.set("shale" + i, this.shapes[i]);
    }
    const form2 = Math.floor(this.rand.next() * this.shapes.length);
    this.rotation.setFromEuler(this.euler.set(this.rand.range(-0.182, 0.182), this.rand.range(-0.276, 0.276) + (form2 === 1 ? Math.PI : 0), this.rand.range(-0.297, 0.297)));
    k.unit("shale" + form2, tint2, x, y, z, sx, sy, sz, "mineral", this.rotation, cast2);
  }
};


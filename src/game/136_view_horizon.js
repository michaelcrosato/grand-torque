// src/view/horizon.ts
const T55=__webgpu;
var side = 52;
var blocks = [0, 1, 2, 1, 3, 2, 4, 6, 5, 5, 6, 7, 0, 4, 1, 1, 4, 5, 2, 3, 6, 3, 7, 6, 0, 2, 4, 2, 6, 4, 1, 5, 3, 3, 5, 7];
var prism = [0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5];
var box7 = Array.from({ length: 8 }, (_, i) => V((i & 1) - 0.5, (i >> 1 & 1) - 0.5, (i >> 2) - 0.5));
var clump = [V(-0.59, 0, 0), V(0.589, 0, 0), V(0, 0, 0.618), V(0, 0, -0.618), V(0, 0.632, 0), V(0, -0.59, 0)];
var flat = [V(-0.5, -0.5, 0), V(0.5, -0.5, 0), V(0.5, 0.5, 0), V(-0.5, 0.5, 0)];
var decal = { wall0: 14504762, wall1: 15526095, wall2: 2637912, wall3: 2709316, header: 3492697, bays: 4215129, chevron: 12098634 };
var quad = [0, 1, 2, 0, 2, 3];
var Patch = class {
  position = [];
  ink = [];
  faces = [];
  point(x, y, z, c, l = 0) {
    this.position.push(x, y, z);
    this.ink.push(c.r, c.g, c.b, l);
  }
  indices(f) {
    const at3 = this.position.length / 3;
    for (const i of f) this.faces.push(at3 + i);
  }
  plane(p, c, l = 0) {
    this.indices(quad);
    for (const v of p) this.point(...v, c, l);
  }
  geometry() {
    const g = new T55.BufferGeometry();
    g.setAttribute("position", new T55.Float32BufferAttribute(this.position, 3));
    g.setAttribute("dye", new T55.Float32BufferAttribute(this.ink, 4));
    g.setIndex(this.faces);
    g.computeBoundingSphere();
    return g;
  }
};
var Horizon = class {
  root = new T55.Group();
  shader;
  stats = { props: 0, trees: 0, lights: 0, panels: 0, faces: 0, chunks: 0 };
  constructor(root, land, t2, material, ship2) {
    this.shader = material.clone();
    const patches = /* @__PURE__ */ new Map();
    const patch3 = (x, z) => {
      const key2 = 1024 * Math.floor(x / side) + Math.floor(z / side);
      let p = patches.get(key2);
      if (!p) {
        p = new Patch();
        patches.set(key2, p);
      }
      return p;
    };
    const matrix = new T55.Matrix4(), color5 = new T55.Color(), v = V();
    root.updateWorldMatrix(true, true);
    const visit = (o) => {
      if (o === ship2 || o.userData.mobile || !o.visible) return;
      if (o instanceof T55.InstancedMesh && o.instanceColor && o.instanceMatrix.usage === T55.StaticDrawUsage) {
        const m = o.material;
        const type = o.geometry.type, plane = type === "PlaneGeometry", leaf2 = type === "IcosahedronGeometry" || type === "SphereGeometry";
        const flatColor = decal[m.name], lamp = m.name === "light";
        if (m.transparent || plane && !flatColor || !plane && !leaf2 && type !== "BoxGeometry" && type !== "CylinderGeometry" && type !== "ConeGeometry") return;
        const pool = plane ? flat : leaf2 ? clump : box7;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, matrix);
          const e2 = matrix.elements;
          const a = e2[0] ** 2 + e2[1] ** 2 + e2[2] ** 2, b = e2[4] ** 2 + e2[5] ** 2 + e2[6] ** 2, d = plane ? 0 : e2[8] ** 2 + e2[9] ** 2 + e2[10] ** 2;
          if (Math.max(a, b, d) < (lamp ? 0.12 : 0.372) || a * b + b * d + d * a < (lamp ? 4e-3 : 0.193)) continue;
          matrix.premultiply(o.matrixWorld);
          const x = e2[12], y = e2[13], z = e2[14];
          if (y < -6 || Math.abs(x) > 784 || z < -929 || z > 287) continue;
          o.getColorAt(i, color5);
          if (flatColor) color5.set(flatColor);
          if (lamp) this.stats.lights++;
          if (plane) this.stats.panels++;
          if (leaf2) this.stats.trees++;
          this.stats.props++;
          const p = patch3(x, z);
          p.indices(plane ? quad : leaf2 ? prism : blocks);
          for (const point of pool) {
            v.copy(point).applyMatrix4(matrix);
            p.point(v.x, v.y, v.z, color5, lamp ? 1 : m.name === "glass" ? 0.4 : 0);
          }
        }
      } else if (o instanceof T55.Mesh && o.userData.masonry) {
        const g = o.geometry, a = g.attributes.position, ix = g.index;
        const lit = o.material.isMeshBasicMaterial ? 1 : 0;
        color5.copy(o.material.color);
        if (!lit && color5.r > 0.92 && color5.g > 0.92 && color5.b > 0.92) color5.setHex(11049085);
        for (let i = 0; i < (ix?.count ?? a.count); i += 3) {
          v.fromBufferAttribute(a, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
          const p = patch3(v.x, v.z), j = p.position.length / 3;
          p.faces.push(j, j + 1, j + 2);
          for (let k = 0; k < 3; k++) {
            v.fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld);
            p.point(v.x, v.y, v.z, color5, lit);
          }
        }
      }
      for (const child of o.children) visit(child);
    };
    visit(root);
    const at3 = (a, d, h = 0) => {
      const p = xyz(a, d, h);
      return [p.x, p.y, p.z];
    };
    const road = new T55.Color(5132632), line5 = new T55.Color(11777185), rail = new T55.Color(9606551);
    const verge = new T55.Color(7700809), gravel = new T55.Color(12886905);
    const n = Math.ceil(t2.L / 3);
    for (let i = 0; i < n; i++) {
      const a = t2.at(i * t2.L / n), b = t2.at((i + 1) * t2.L / n), p = patch3(a.x, a.z);
      p.plane([at3(a, -a.half), at3(a, a.half), at3(b, b.half), at3(b, -b.half)], road);
      for (const sign of [-1, 1]) {
        const x = sign === 1 ? a.right : -a.left, y = sign === 1 ? b.right : -b.left;
        const m = sign * a.half, u = sign * b.half;
        p.plane([at3(a, m, 8e-3), at3(a, m - 0.25 * sign, 8e-3), at3(b, u - 0.25 * sign, 8e-3), at3(b, u, 8e-3)], line5);
        p.plane([at3(a, m), at3(a, x), at3(b, y), at3(b, u)], Math.abs(t2.rel(a.s)) < 230 ? road : a.gravel === sign ? gravel : verge);
        if (sign !== t2.dir || Math.abs(t2.rel(a.s)) > 78.42)
          p.plane([at3(a, x, 0.244), at3(a, x, 0.862), at3(b, y, 0.862), at3(b, y, 0.244)], rail);
      }
    }
    const step6 = 2 * land.step;
    for (let i = 0; i < land.n - 1; i += 2) for (let j = 0; j < land.m - 1; j += 2) {
      if (land.gap[i * (land.m + 1) + j] > 140) continue;
      const x = land.x0 + i * land.step, z = land.z0 + j * land.step;
      const mark = (a, b) => [a, land.at(a, b), b];
      const top3 = mark(x, z);
      color5.setHex(top3[1] > 14 ? 8552529 : 6778689);
      patch3(x, z).plane([top3, mark(x + step6, z), mark(x + step6, z + step6), mark(x, z + step6)], color5);
    }
    for (const p of patches.values()) {
      this.stats.faces += p.faces.length / 3;
      this.stats.chunks++;
      this.root.add(new T55.Mesh(p.geometry(), this.shader));
    }
  }
  dispose() {
    this.root.removeFromParent();
    for (const mesh10 of this.root.children) mesh10.geometry.dispose();
    this.root.clear();
    this.shader.dispose();
  }
};


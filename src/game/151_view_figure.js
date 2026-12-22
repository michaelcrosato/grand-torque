// src/view/figure.ts
const T65=__webgpu;
var up3 = V(0, 1, 0);
var Figure = class {
  vertices = [];
  colors = [];
  indices = [];
  wave = [];
  features = [];
  head = 0;
  /** On a phone, the smallest lump worth its triangles, in metres. */
  least = 0.034;
  cloth = -1;
  /** Fewer sides and no small lumps, as on a phone: for further away. */
  slim = !!globalThis.__matrixLite;
  pivot;
  point = V();
  loft(tint2, sides2, rows2, q2, origin) {
    if (this.slim) sides2 = sides2 > 9 ? 6 : sides2 > 7 ? 5 : 4;
    const first = this.vertices.length / 3, tone = new T65.Color(tint2);
    for (let j = 0; j < rows2.length; j++) {
      const [x, y, z, u, v] = rows2[j];
      for (let i = 0; i < sides2; i++) {
        const t2 = TAU * i / sides2;
        const p = this.point.set(x + u * Math.cos(t2), y, z + v * Math.sin(t2));
        if (q2 && origin) p.applyQuaternion(q2).add(origin);
        this.vertices.push(p.x, p.y, p.z);
        const factor = 0.71 + 0.32 * j / (rows2.length - 1);
        this.colors.push(tone.r * factor, tone.g * factor, tone.b * factor);
        this.features.push(this.head, tint2 === this.cloth ? 1 : 0);
        this.wave.push(this.pivot ? this.pivot[0] : 0, this.pivot ? this.pivot[1] : -1);
        const a = first + j * sides2 + i, b = first + j * sides2 + (i + 1) % sides2;
        if (j) this.indices.push(a - sides2, a, b - sides2, b - sides2, a, b);
        if (i > 1 && j === 0) this.indices.push(first, a - 1, a);
        if (i > 1 && j === rows2.length - 1) this.indices.push(a - i, a, a - 1);
      }
    }
  }
  joint(c, a, b, w, v = w, sides2 = 5) {
    const start2 = V(...a), axis = V(...b).sub(start2);
    const len = axis.length(), rot2 = new T65.Quaternion().setFromUnitVectors(up3, axis.normalize());
    this.loft(c, sides2, [[0, -w * 0.119, 0, w, w], [0, len + v * 0.097, 0, v, v]], rot2, start2);
  }
  bevel(c, x, y, z, w, h, d, n = 7) {
    if (this.slim && Math.max(w, h, d) < this.least) return;
    this.loft(c, n, [[x, y - h, z, w * 0.41, d * 0.49], [x, y - 0.18 * h, z, w, d], [x, y + 0.53 * h, z, 0.85 * w, 0.94 * d], [x, y + h, z, w * 0.45, 0.48 * d]]);
  }
  finish(name2, seated = false) {
    const g = new T65.BufferGeometry();
    g.setAttribute("position", new T65.Float32BufferAttribute(this.vertices, 3));
    g.setAttribute("color", new T65.Float32BufferAttribute(this.colors, 3));
    if (seated) {
      g.setAttribute("pivot", new T65.Float32BufferAttribute(this.wave, 2));
      g.setAttribute("features", new T65.Float32BufferAttribute(this.features, 2));
    }
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    g.name = name2;
    return g;
  }
};


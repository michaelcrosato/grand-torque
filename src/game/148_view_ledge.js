// src/view/ledge.ts
const T63=__webgpu;
var profile = [
  [-0.633, -0.31, 0.24],
  [-0.444, 0.133, 0.81],
  [-0.139, 0.332, 1.09],
  [0.136, 0.686, 1.21],
  [0.193, 0.629, 1],
  [0.206, 0.334, 0.73],
  [0.298, 0.295, 0.56],
  [0.347, 0.383, 0.964],
  [0.379, 0.118, 0.68],
  [0.68, -0.35, 0.23]
];
var Ledges = class {
  constructor(land, seed, fast) {
    this.land = land;
    this.seed = seed;
    this.fast = fast;
  }
  land;
  seed;
  fast;
  pos = [];
  uv = [];
  colors = [];
  idx = [];
  append(cx, cz, angle2, w, h, d, col) {
    const co = Math.cos(angle2), si = Math.sin(angle2), s = profile.length;
    const base2 = this.pos.length / 3, c = new T63.Color(col);
    const shade2 = new T63.Color(), rng = this.seed;
    const n = this.fast ? 6 : 10;
    const tilt3 = rng.range(-0.318, 0.234);
    const seam = 0.214 * Math.sin(0.029 * cx) + 0.061;
    for (let i = 0; i <= n; i++) {
      const t2 = i / n;
      const u = (t2 - 0.5) * w;
      const end2 = smooth(0, 0.252, Math.min(t2, 1 - t2));
      const slope2 = tilt3 * u / w + rng.range(-0.086, 0.087);
      const shape = rng.range(0.803, 1.226);
      const ridge = rng.range(0.84, 1.114);
      for (let j = 0; j < s; j++) {
        const [line5, height3, light4] = profile[j];
        const v = d * (line5 + slope2 + rng.range(-5e-3, 5e-3));
        const x = cx + u * co - v * si, z = cz + u * si + v * co;
        const y = this.land.at(x, z) + h * (height3 * end2 * shape + rng.range(-0.044, 0.041)) - (1 - end2) * 1.052;
        shade2.copy(c).multiplyScalar(light4 * ridge * (0.213 + end2 * 0.787));
        this.pos.push(x, y, z);
        this.colors.push(shade2.r, shade2.g, shade2.b);
        this.uv.push((x + 0.732 * z + 0.127 * v) / 6.643, (y + seam * x + 0.079 * z - 0.181 * v) / 4.859);
        if (i === n || j === s - 1) continue;
        const a = base2 + i * s + j, b = a + s;
        this.idx.push(a, b + 1, b, a, a + 1, b + 1);
      }
    }
  }
  finish(root, rock) {
    if (!this.idx.length) return;
    const g = new T63.BufferGeometry();
    g.setAttribute("position", new T63.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new T63.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new T63.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const face4 = mesh(root, g, rock, 0, 0, 0, false);
    face4.name = "Limestone shelf";
  }
};


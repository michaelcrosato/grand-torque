// src/view/treadplate.ts
const T37=__webgpu;
var steel2 = 12700110;
var rim2 = 7503237;
var shine = 15726072;
var dark2 = 1448737;
var seal = 2567474;
var edge = 4212555;
var rubber = 1053465;
var tones = /* @__PURE__ */ new Map();
function tint(n) {
  let c = tones.get(n);
  if (!c) {
    c = new T37.Color(n);
    tones.set(n, c);
  }
  return c;
}
var Stamping = class {
  position = [];
  color = [];
  indices = [];
  vertex(x, y, z, hex, gain = 1) {
    const c = tint(hex), i = this.position.length / 3;
    this.position.push(-x * 1e-3, y * 1e-3, z * 1e-3);
    this.color.push(c.r * gain, c.g * gain, c.b * gain);
    return i;
  }
  // Use matching vertices across each pair of rolled edges. A negative
  // radius asks for a round section, including the hexagonal wrench socket.
  form(y, z, levels, steps2 = 4, close = true) {
    steps2 = few(steps2, levels[0][3] < 0 ? Math.max(6, steps2 >> 1) : 2);
    const n = levels[0][3] < 0 ? steps2 : 4 * (steps2 + 1);
    const loop = ([x, w, h, r, color5]) => {
      const start2 = this.position.length / 3;
      for (let j = 0; j < n; j++) {
        const side2 = Math.floor(j / (steps2 + 1));
        const a = r < 0 ? TAU * j / n : (side2 + j % (steps2 + 1) / steps2) * TAU * 0.25;
        const yc = r < 0 ? h * 0.5 * Math.sin(a) : (h * 0.5 - r) * (side2 < 2 ? 1 : -1) + r * Math.sin(a);
        const zc = r < 0 ? w * 0.5 * Math.cos(a) : (w * 0.5 - r) * (side2 === 0 || side2 === 3 ? 1 : -1) + r * Math.cos(a);
        const glint = 0.97 + 0.39 * Math.cos(a - 1.91) + 0.107 * Math.cos(2 * a + 0.7);
        this.vertex(x, y + yc, z + zc, color5, glint);
      }
      return start2;
    };
    const cap = (at3, [x, , , r, color5], front) => {
      const c = this.vertex(x, y, z, color5);
      for (let j = 0; j < n; j++) {
        const a = at3 + j, b = at3 + (j + 1) % n;
        if (front) this.indices.push(c, a, b);
        else this.indices.push(c, b, a);
      }
    };
    for (let i = 1; i < levels.length; i++) {
      const a = loop(levels[i - 1]), b = loop(levels[i]);
      if (i === 1) cap(a, levels[0], false);
      if (close && i === levels.length - 1) cap(b, levels[i], true);
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        this.indices.push(a + j, a + k, b + k, a + j, b + k, b + j);
      }
    }
  }
  // Closely spaced rows bake the horizontal grain of the metal. Each
  // boot rubs a slightly different path through the centre of its pad.
  face(w, h, rad, c, key2) {
    const n = few(18, 5), m = Math.round(h * few(1.15, 0.14));
    for (let i = 0; i <= m; i++) {
      const y = h * (i / m - 0.5);
      const span5 = w / 2 - rad + Math.sqrt(Math.max(0, rad * rad - Math.max(0, Math.abs(y) - h * 0.5 + rad) ** 2));
      const scratch = 0.963 + 0.057 * Math.sin(i * 19.14 + key2) + 0.019 * Math.sin(i * 2.335);
      for (let j = 0; j <= n; j++) {
        const z = (2 * j / n - 1) * span5;
        const light4 = 0.837 + 0.247 * y / h + 0.126 * Math.sin(5 * z / w - 1.744 * y / h + 0.341 * key2);
        const wear2 = 0.136 * clamp(1 - 14e-4 * (z * z + 0.36 * y * y));
        const detail = 0.032 * Math.sin(621.55 * y + z * 1.8);
        const k = this.vertex(6, y, z, c, (light4 + wear2 + detail) * scratch);
        if (i && j) {
          const v = k - n - 2;
          this.indices.push(v, v + 1, k, v, k, k - 1);
        }
      }
    }
  }
  screw(y, z) {
    this.form(y, z, [
      [5.2, 9.2, 9.2, -1, dark2],
      [6.11, 9.2, 9.2, -1, edge],
      [6.25, 8.72, 8.72, -1, shine],
      [6.26, 7.9, 7.9, -1, rim2],
      [6.15, 7.7, 7.7, -1, dark2],
      [6.82, 7.55, 7.55, -1, steel2],
      [7.16, 6.63, 6.63, -1, shine]
    ], 16);
    this.form(y, z, [[7.115, 4.52, 4.52, -1, steel2], [7.41, 4.07, 4.07, -1, rim2], [7.226, 3.52, 3.52, -1, rubber]], 6);
  }
  stud(y, z, d, hollow) {
    if (hollow) {
      this.form(y, z, [
        [5.4, d + 2, d + 2, -1, dark2],
        [6.32, d + 2, d + 2, -1, steel2],
        [6.92, d + 1, d + 1, -1, shine],
        [6.95, d - 0.39, d - 0.39, -1, rim2],
        [6.5, d - 1.89, d - 1.89, -1, dark2],
        [6.25, d - 2.25, d - 2.25, -1, 527376]
      ], 16);
      return;
    }
    this.form(y, z, [
      [5.21, d + 2.44, d + 2.44, -1, dark2],
      [6.135, d + 2.44, d + 2.44, -1, edge],
      [6.222, d + 0.87, d + 0.87, -1, seal],
      [7.4, d + 0.67, d + 0.67, -1, dark2],
      [9.2, d, d, -1, edge],
      [9.89, d - 1.55, d - 1.55, -1, seal],
      [9.93, d - 3.41, d - 3.41, -1, 2699059],
      [9.44, d - 4.31, d - 4.31, -1, dark2]
    ], 14);
  }
  // Crosswise grooves on the road and competition rubber inserts.
  tread(y, z, w, h, lip2, full = false) {
    const r = h * 0.453;
    this.form(y, z, [
      [5.2, w, h, r, seal],
      [6.31, w, h, r, lip2],
      [6.46, w - 0.9, h - 0.86, r - 0.55, dark2],
      [9.65, w - 1.4, h - 1.36, r - 0.84, edge],
      [10.31, w - 2.72, h - 2.57, r - 1.43, seal]
    ], 3);
    if (full) this.form(y, z, [[10, w - 6, h * 0.26, 0.53, rubber], [10.74, w - 6.92, h * 0.215, 0.4, edge]], 2);
  }
  attach(p, metal2) {
    const g = new T37.BufferGeometry();
    g.setAttribute("position", new T37.Float32BufferAttribute(this.position, 3));
    g.setAttribute("color", new T37.Float32BufferAttribute(this.color, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    const surface4 = mat(16777215, metal2 ? 0.416 : 0.637, metal2 ? 0.42 : 0.067, { vertexColors: true });
    mesh(p, g, surface4);
  }
};
function pedalHead(p, model2, k) {
  const s = new Stamping(), gas = k === 2;
  const rubberFace = model2 === "leto" || model2 === "miro";
  const w = gas ? 54 : k === 1 ? 71 : 68, h = gas ? 115 : 83;
  const cap = model2 === "miro" ? 2565413 : model2 === "leto" ? 3423298 : model2 === "brina" ? 10596540 : model2 === "vela" ? 8685968 : 13620950;
  const lip2 = model2 === "miro" ? steel2 : rubberFace ? edge : rim2;
  s.form(0, 0, [[-12.2, w - 17, h - 17, 6, dark2], [-9, w - 9, h - 10, 8, seal], [-2, w - 8, h - 7, 9, dark2]], 5);
  s.form(0, 0, [
    [-4.6, w - 3, h - 3, 9, seal],
    [-3, w + 2, h + 2, 10, lip2],
    [1.25, w + 2, h + 2, 10, lip2],
    [2.51, w - 1, h - 1, 9, dark2],
    [3.88, w, h, 9, cap],
    [5.05, w - 0.92, h - 1, 8.42, rubberFace ? edge : shine],
    [6, w - 3, h - 3, 7.4, cap]
  ], 8, false);
  s.face(w - 2.76, h - 2.83, 7.41, cap, 3 * k + model2.length);
  if (model2 === "miro") {
    for (let j = -3; j <= 3; j++) s.tread(h * 0.106 * j, 0, w - 10, h * 0.089, dark2, true);
  } else if (model2 === "leto") {
    for (let j = -4; j <= 4; j++) s.tread(h * 0.087 * j, 0, w - 12 + j % 2 * 3, h * 0.067, dark2);
    for (const side2 of [-1, 1]) s.form(0, side2 * (w / 2 - 5), [[5, 2.3, h - 18, 0.84, dark2], [8.1, 2, h - 18.9, 0.77, edge]], 3);
  } else {
    for (const side2 of [-1, 1]) s.screw(side2 * (h / 2 - 8), 0);
    if (model2 === "brina") {
      const n = gas ? 6 : 4;
      for (let j = 0; j < n; j++) {
        const wide = w * 0.405;
        for (const side2 of [-1, 1]) s.tread((j - (n - 1) / 2) * 14, side2 * (w * 0.218 + 1.28), wide, 9.5, steel2, true);
      }
    } else if (model2 === "sera") {
      const n = gas ? 6 : 4;
      for (let j = 0; j < n; j++) for (const side2 of [-1, 0, 1]) s.stud((j - (n - 1) / 2) * 14.46, side2 * w * 0.272, 9.77, false);
    } else {
      const n = gas ? 7 : 5;
      for (let j = 0; j < n; j++) {
        const count2 = (gas ? 4 : 5) - j % 2;
        for (let i = 0; i < count2; i++) s.stud((j - (n - 1) / 2) * 11.35, (i - (count2 - 1) * 0.5) * 12.24, 8.31, true);
      }
    }
  }
  s.attach(p, !rubberFace);
}


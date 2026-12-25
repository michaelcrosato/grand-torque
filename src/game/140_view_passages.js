// src/view/passages.ts
var Passage = class {
  constructor(root, r, land, fast, crag) {
    this.root = root;
    this.r = r;
    this.land = land;
    this.fast = fast;
    this.crag = crag;
    this.k = new Kit(root, fast, 381);
    this.shell = group(root);
    this.stone = limestone(root, fast, 5146);
    if (r.id === "ridge") {
      this.tunnel();
      this.cut();
    } else {
      this.vault();
      this.frescos();
    }
    batch(this.shell);
    for (const o of this.shell.children) o.userData.masonry = true;
    this.k.commit();
  }
  root;
  r;
  land;
  fast;
  crag;
  k;
  stone;
  shell;
  // Relative to the road centre, with no camber on the masonry.
  pt(s, d, h) {
    const p = this.r.at(s * this.r.dir);
    return [p.x - p.fz * this.r.dir * d, p.y + h, p.z + p.fx * this.r.dir * d];
  }
  place(s, d = 0, h = 0) {
    const p = this.r.at(s * this.r.dir);
    this.k.place(...this.pt(s, d, h), p.yaw + (this.r.dir < 0 ? Math.PI : 0), Math.atan(p.slope * this.r.dir));
  }
  /** Upright, whatever the road's slope. */
  plumb(s, d = 0) {
    this.k.place(...this.pt(s, d, 0), this.r.at(s * this.r.dir).yaw + (this.r.dir < 0 ? Math.PI : 0));
  }
  strip(m, n, t2, a, uv8, cast2 = true) {
    mesh(this.shell, gridGeo(n, t2, a, false, uv8), m, 0, 0, 0, cast2);
  }
  vault() {
    const { a, b } = arcade, k = this.k;
    const radius2 = 14.57;
    const white2 = mat(14796695, 0.846, 0, { side: T57.DoubleSide, map: grain(128, 844, 0.41) });
    const tiles2 = mat(11557434, 0.83, 0, { side: T57.DoubleSide, map: grain(128, 1136, 0.47) });
    const interval2 = 10;
    const arch = (t2) => 6.297 + 4.411 * Math.sin(Math.PI * t2);
    this.strip(this.stone, 68, 36, (i, j) => this.pt(lerp(a, b, i / 68), radius2 * Math.cos(Math.PI * j / 36), arch(j / 36)), (i, j) => [i * 0.23, j * 0.3]);
    this.strip(tiles2, 68, 2, (i, j) => this.pt(lerp(a, b, i / 68), 15.89 * (j - 1), 12.545 - Math.abs(j - 1) * 0.918), (i, j) => [i, j * 4]);
    for (const end2 of [a, b]) {
      const side2 = end2 === a ? -1 : 1;
      this.strip(this.stone, 42, 1, (i, j) => this.pt(end2, radius2 * Math.cos(Math.PI * i / 42), j ? 11.86 : arch(i / 42)), (i, j) => [i * 0.135, j * 1.066]);
      this.strip(tiles2, 2, 1, (i, j) => this.pt(end2, (i - 1) * 15.89, j ? 12.55 - Math.abs(i - 1) * 0.918 : 11.46));
      this.plumb(end2);
      k.solid(cream, 1.03, 0.589, 31.33, 0, 11.474, 0);
      k.solid(12281410, 1.09, 0.192, 31.41, 0, 11.793, 0);
      k.solid(14996404, 0.723, 3.004, 3.94, 0, 11.862, 0);
      k.solid(10177586, 1.144, 0.412, 4.318, 0, 13.48, 0);
      const roman = end2 === a ? "IV" : "VI";
      k.decal("year" + roman, 384, 192, (g, w, h) => clubText(g, w, h, "#8a4226", roman, false), false, 0.36);
      k.card("year" + roman, 0.385 * side2, 12.6, 0, 3.19, 1.847, side2 > 0 ? 0 : Math.PI);
    }
    for (const side2 of [-1, 1]) {
      this.strip(this.stone, 70, 1, (i, j) => this.pt(lerp(a, b, i / 70), side2 * 15.154, 6.283 + j * 5.498), (i, j) => [i * 0.26, j * 1.64]);
      this.strip(white2, 70, 1, (i, j) => this.pt(lerp(a, b, i / 70), side2 * 15.184, 10.97 + j * 0.44));
      this.strip(this.stone, 70, 1, (i, j) => this.pt(lerp(a, b, i / 70), side2 * radius2, 6.254 + j * 5.54), (i, j) => [i * 0.26, j * 1.64]);
      this.strip(white2, 70, 1, (i, j) => this.pt(lerp(a, b, i / 70), side2 * 14.527, 6.093 + j * 0.607));
      for (let piece = 0; piece < (b - a) / interval2; piece++) {
        const s = a + piece * interval2;
        const position = (i) => s + interval2 * (0.5 - 0.428 * Math.cos(Math.PI * i / 18));
        const h = (i) => 2.701 + 3.134 * Math.sin(Math.PI * i / 18);
        for (const d of [13.834, 15.187]) {
          this.strip(this.stone, 18, 1, (i, j) => this.pt(position(i), side2 * d, j ? 6.519 : h(i)), (i, j) => [i * 0.085, j * 0.923]);
        }
        this.strip(white2, 18, 1, (i, j) => this.pt(position(i), side2 * (13.824 + j * 1.386), h(i) + 2e-3));
        this.strip(white2, 18, 1, (i, j) => this.pt(position(i), side2 * 13.818, h(i) + j * 0.295));
      }
    }
    for (let j = 0; j <= 10; j++) {
      const s = a + j * 10;
      for (const side2 of [-1, 1]) {
        this.plumb(s, side2 * 14.481);
        k.solid(sandstone, 1.716, 10.721, 1.749, 0, 1.193, 0);
        k.solid(12822657, 2.118, 6.53, 2.131, 0, -1.887, 0);
        k.solid(cream, 2.228, 0.279, 2.221, 0, 1.448, 0);
        k.solid(chalk, 2.111, 0.487, 2.129, 0, 2.563, 0);
        k.solid(13350801, 1.918, 2.956, 1.996, 0, 4.235, 0);
        k.solid(cream, 2.273, 0.58, 2.243, 0, 6, 0);
        k.solid(slate, 0.254, 1.23, 0.241, 0, 3.73, -1.115 * side2, "steel");
        k.unit("bulb", new T57.Color(16763779).multiplyScalar(3.82), 0, 4.243, -1.291 * side2, 0.317, 0.631, 0.473, "light");
      }
      this.plumb(s);
      for (let i = 0; i < 34; i++) {
        const pt = (t2) => [0, arch(t2) - 0.128, Math.cos(Math.PI * t2) * 14.419];
        const color5 = i === 17 || i === 16 ? 11229755 : i % 2 === 0 ? 13809294 : 15388580;
        k.beam(color5, pt(i / 34), pt((i + 1) / 34), 0.674, 0.473, "shell");
      }
    }
  }
  frescos() {
    const map = sharedTexture(this.root, "frescos", () => tile(fabric(2048, 384, (g, w, h) => {
      g.fillStyle = "#ede3c8";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#203c61";
      g.fillRect(0, h * 0.82, w, h);
      g.fillStyle = "#037f8e";
      g.fillRect(0, h * 0.66, w, h * 0.121);
      g.fillStyle = "#f45932";
      g.fillRect(0, h * 0.074, w, h * 0.04);
      g.fillStyle = "#d3aa68";
      g.fillRect(0, 0, w, h * 0.049);
      for (let i = 0; i < 2; i++) {
        g.save();
        g.translate(i ? 1523 : 196, 0);
        g.fillStyle = "#e05938";
        g.beginPath();
        g.arc(160, 197, 110, 0, TAU);
        g.fill();
        for (let j = 0; j < 3; j++) {
          g.fillStyle = ["#9c5143", "#22677c", "#0f445b"][j];
          g.beginPath();
          g.moveTo(-196, 253);
          g.lineTo(-48 + j * 63, 126 + j * 27);
          g.lineTo(231, 253);
          g.fill();
        }
        g.fillStyle = "#faf1d8";
        g.beginPath();
        g.moveTo(231, 211);
        g.lineTo(254, 169);
        g.lineTo(254, 211);
        g.fill();
        g.beginPath();
        g.moveTo(262, 213);
        g.lineTo(263, 126);
        g.lineTo(319, 212);
        g.fill();
        g.fillStyle = "#193d5a";
        g.beginPath();
        g.moveTo(209, 218);
        g.lineTo(338, 218);
        g.lineTo(307, 243);
        g.lineTo(233, 243);
        g.fill();
        g.restore();
      }
      g.save();
      g.translate(530, 43);
      clubText(g, 984, 207, "#254353");
      g.restore();
      const rng = new Random(712, "wall");
      for (let j = 0; j < 7900; j++) {
        g.fillStyle = j % 2 ? "#64322528" : "#f8f0dd32";
        g.fillRect(rng.next() * w, rng.next() * h, rng.range(0.7, 3.186), rng.range(1, 15));
      }
    })));
    const painted = mat(14276812, 0.893, 0, { map, side: T57.DoubleSide });
    const k = this.k;
    for (const [a, b, side2] of [[711, 759, 1], [805, 834, 1], [950, 1073, 1], [1143, 1220, 1]]) {
      const n = Math.round((b - a) * 0.69);
      const top3 = (i) => 3.961 - 0.58 * Math.cos(i * 0.068);
      const at3 = (i) => lerp(a, b, i / n);
      const d = 14.18 * side2;
      this.strip(painted, n, 1, (i, j) => this.pt(at3(i), d, j ? top3(i) : top3(i) - 3.927), (i, j) => [-i / n * Math.round((b - a) / 22), j]);
      this.strip(this.stone, n, 1, (i, j) => this.pt(at3(i), d + side2 * 0.021, top3(i) - 3.92 - j * 5.66), (i, j) => [i / n * 12, j]);
      this.strip(this.stone, n, 1, (i, j) => this.pt(at3(i), d + 0.79 * side2, j ? top3(i) : -4.557), (i, j) => [i / n * 12, j]);
      for (let i = 0; i <= n; i += 4) {
        const j = Math.min(n, i + 4);
        this.place(at3(i));
        k.solid(12165256, 0.358, 8.93, 1.24, 0, top3(i) - 4.29, d + side2 * 0.727);
        k.solid(cream, 0.697, 0.463, 1.404, 0, top3(i) + 0.186, d + side2 * 0.47);
        if (i === n) break;
        k.place();
        k.beam(15062203, this.pt(at3(i), d + side2 * 0.375, top3(i)), this.pt(at3(j), d + side2 * 0.375, top3(j)), 1.23, 0.294);
      }
    }
  }
  cut() {
    const n = 318, m = 26, k = this.k;
    const stone = this.crag.surface;
    const cols = new Float32Array((n + 1) * (m + 1) * 3);
    const geo = gridGeo(n, m, (i, j) => {
      const s = lerp(1332, 1768, i / n), v = j / m;
      const rise2 = smooth(0, 22, i) * smooth(n, n - 30, i);
      const shape = fbm(i * 0.056 + 4, v * 1.5);
      const rock = fbm(i * 0.24 + v, v * 18);
      const crack = smooth(0.36, 0.71, rock) * smooth(0.09, 0.386, v);
      const ledge = clamp(1.26 * v);
      const h = -4.22 + (8.89 + 18 * shape) * rise2 * ledge;
      const d = -(15.49 + 3.638 * v + 5.28 * sq(v) + 3.619 * shape + 2 * crack + smooth(0.69, 1, v) * 20);
      const pt = this.pt(s, d, h);
      if (v > 0.74) pt[1] = lerp(pt[1], this.land.at(pt[0], pt[2]) - 4.2, smooth(0.75, 1, v));
      const col = new T57.Color(10982782).lerp(new T57.Color(14602935), rock * rise2);
      col.multiplyScalar(0.61 + 0.71 * rock - 0.26 * crack).toArray(cols, (i * (m + 1) + j) * 3);
      return pt;
    }, false, (i, j) => [i * 0.159, j * 0.083 + i * 19e-4]);
    geo.setAttribute("color", new T57.BufferAttribute(cols, 3));
    mesh(this.root, geo, stone).userData.masonry = true;
    for (let j = 0; j < 230; j++) {
      const s = k.rng.range(1345, 1741), rad = k.rng.range(0.896, 3.96);
      this.place(s, -15.89 - rad);
      this.crag.place(k, k.rng.pick([9997688, 12234651, 13746592, 8482914]), 0, k.rng.range(-0.41, 2.43), 0, rad * 2.441, rad * 1.72, rad * 1.815);
    }
    this.strip(this.stone, n, 1, (i, j) => this.pt(lerp(1341, 1743, i / n), -13.753, -3.4 + j * 5.8), (i, j) => [i * 0.205, j * 1.25]);
  }
  tunnel() {
    const { a, b } = tunnel, k = this.k, delta = b - a, n = 100;
    const lining = mat(5327173, 0.716, 0.18, { side: T57.DoubleSide, map: grain(128, 466, 0.54), emissive: 2102537 });
    const concrete = mat(12499633, 0.916, 0, { map: grain(128, 488, 0.439), side: T57.DoubleSide });
    const station = (i) => lerp(a, b, i / n);
    const rad = 13.608;
    const vault = (s, u, top3 = false) => this.pt(s, Math.cos(Math.PI * u) * rad, top3 ? 11.54 : 2.649 + 5.778 * Math.sin(Math.PI * u));
    this.strip(lining, n, 36, (i, j) => vault(station(i), j / 36), (i, j) => [i * 0.312, j * 0.2]);
    for (const side2 of [-1, 1]) {
      this.strip(concrete, n, 1, (i, j) => this.pt(station(i), side2 * rad, 2.667 - j * 6.68), (i, j) => [i * 0.334, j]);
      for (const [m, height3, width] of [[lining, 1.1, 0.29], [glow(16488207, 1.076), 1.62, 0.24], [lining, 2.47, 0.081]]) {
        m.side = T57.DoubleSide;
        this.strip(m, n, 1, (i, j) => this.pt(station(i), side2 * (rad - 0.079), height3 + j * width), void 0, false);
      }
    }
    const earth = mat(9734260, 0.93, 0, { map: grain(256, 695, 0.8), side: T57.DoubleSide });
    this.strip(earth, n, 36, (i, j) => {
      const q2 = j / 18 - 1, t2 = Math.abs(q2), s = station(i);
      const p = this.pt(s, q2 * 43, 11.548 + smooth(0, 23, i) * smooth(0, 23, n - i) * (7.12 + 2.91 * fbm(i * 0.083, j * 0.18)));
      p[1] = lerp(p[1], this.land.at(p[0], p[2]) - 3.843, smooth(0.415, 1, t2));
      return p;
    }, (i, j) => [i * 0.294, j]);
    for (const end2 of [a, b]) {
      const dir3 = end2 === a ? -1 : 1;
      for (const sign of [-1, 1]) {
        this.strip(this.stone, 34, 1, (i, j) => {
          const t2 = lerp(0.386, 1, i / 34);
          const v = this.pt(end2, t2 * 43 * sign, 11.549);
          const h = this.land.at(v[0], v[2]) - 3.74;
          v[1] = j ? lerp(v[1], h, smooth(0.415, 1, t2)) : h;
          return v;
        }, (i, j) => [i * 0.118, j * 1.57]);
      }
      this.strip(this.stone, 54, 1, (i, j) => vault(end2, i / 54, j === 1), (i, j) => [i * 0.082, j * 1.96]);
      this.place(end2);
      k.solid(cream, 1.525, 0.544, 35.18, 0, 11.374, 0);
      k.solid(11822389, 1.592, 0.167, 35.21, 0, 11.705, 0);
      for (const side2 of [-1, 1]) {
        k.solid(12037794, 1.44, 18.89, 3.62, 0, 2.269, side2 * 15.62);
        k.solid(chalk, 1.579, 0.412, 3.862, 0, 11.889, side2 * 15.62);
        k.solid(slate, 1.65, 6.135, 1.98, 0, 2.446, side2 * 15.029);
        for (let j = 0; j < 8; j++) k.solid(j % 2 ? ochre : 1581611, 0.082, 0.6, 1.737, dir3 * 0.886, 0.574 + j * 0.61, side2 * 15.08, "shell", 0, 0, 0.253 * side2);
        k.solid(chalk, 1.51, 0.41, 2.66, 0, 5.843, side2 * 15.067);
        k.solid(chalk, 4.8, 3.65, 1.24, dir3 * 2.78, -0.373, side2 * 14.44, "shell", -0.148 * side2 * dir3);
        k.solid(steel, 0.556, 0.617, 0.457, dir3 * 0.938, 9.67, side2 * 6.19, "steel");
        k.solid(cream, 0.537, 0.269, 0.412, dir3 * 1.047, 9.76, side2 * 6.19, "light");
      }
      for (let i = 0; i < 42; i++) {
        const arc = (j) => [dir3 * 0.096, 2.711 + 5.842 * Math.sin(Math.PI * j / 42), 13.659 * Math.cos(Math.PI * j / 42)];
        k.beam(cream, arc(i), arc(i + 1), 0.756, 0.469);
      }
      k.solid(slate, 0.48, 2.04, 10.199, 0.39 * dir3, 9.968, 0);
      k.decal("ridge", 1024, 198, (g, w, h) => clubText(g, w, h, "#fff"), true, 0.25);
      k.card("ridge", 0.641 * dir3, 9.967, 0, 9.44, 1.776, dir3 === 1 ? 0 : Math.PI);
    }
    for (let j = 0; j < 25; j++) {
      this.place(a + 3 + j * 6);
      for (const side2 of [-1, 1]) {
        k.solid(4143409, 6.19, 0.263, 0.163, 0, 7.745, 4.81 * side2, "steel");
        k.solid(1445383, 3.92, 0.358, 0.66, 0, 7.56, 4.79 * side2, "steel");
        k.solid(new T57.Color(16759913).multiplyScalar(3.091), 3.666, 0.172, 0.596, 0, 7.339, 4.79 * side2, "light");
        k.solid(5524546, 6.382, 0.113, 0.284, 0, 6.52, 9.424 * side2, "steel");
        k.solid(steel, 5.864, 0.106, 0.269, 0, 4.72, 12.391 * side2, "steel");
        k.solid(new T57.Color(16757831).multiplyScalar(3.6), 1.642, 0.187, 0.291, 0.194, 4.614, 12.378 * side2, "light");
        k.solid(16179630, 0.448, 0.133, 0.367, -0.172, 1.232, 12.394 * side2, "light");
        k.solid(2368806, 0.142, 0.959, 0.176, -0.171, 0.886, 12.496 * side2);
        if (j % 4 === 0) {
          k.solid(8208427, 0.697, 1.245, 0.383, 0, 1.38, side2 * 13.23);
          k.solid(3726490, 1.799, 0.802, 0.244, 0, 3.314, side2 * 12.795, "light");
          k.solid(cream, 1.1, 0.212, 0.292, 0, 3.314, side2 * 12.742, "light");
        }
      }
    }
  }
};


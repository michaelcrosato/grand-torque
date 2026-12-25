// src/view/ridge.ts
var silver = 12962758;
var Ridge = class {
  constructor(parent, r, land, fast, crag, trees) {
    this.r = r;
    this.land = land;
    const root = this.root = group(parent);
    this.vines(fast, trees);
    const k = trees.install(new Kit(root, fast, 11100));
    const x = 179, z = -558, y = land.at(x, z);
    k.place(x, y, z, -0.449);
    for (const s of [-1, 1]) {
      k.solid(sandstone, 4.6, 3.44, 4.5, 0, -1.57, 0);
      for (const q2 of [-1, 1]) {
        for (let j = 0; j < 7; j++) {
          const a = lerp(1.791, 0.745, j / 7), b = lerp(1.791, 0.745, (j + 1) / 7);
          const col = j % 2 ? signal : chalk;
          k.beam(col, [s * a, j * 3, q2 * a], [s * b, j * 3 + 3, q2 * b], 0.184, 0.184, "shell", true);
          k.beam(col, [s * a, j * 3, q2 * a], [-s * b, j * 3 + 3, q2 * b], 0.066, 0.066, "shell", true);
          k.beam(col, [s * a, j * 3, q2 * a], [s * b, j * 3 + 3, -q2 * b], 0.066, 0.066, "shell", true);
          if (q2 > 0) k.beam(col, [s * b, j * 3 + 3, b], [s * b, j * 3 + 3, -b], 0.099, 0.099, "shell", true);
          if (s > 0) k.beam(col, [b, j * 3 + 3, q2 * b], [-b, j * 3 + 3, q2 * b], 0.099, 0.099, "shell", true);
        }
      }
      k.solid(silver, 0.057, 21.63, 0.065, s * 0.28, 10.84, 0, "steel");
    }
    if (!fast) for (let i = 0; i < 72; i++) k.solid(silver, 0.59, 0.042, 0.051, 0, 0.3 * i, 0, "steel");
    k.solid(slate, 3.06, 0.299, 3.06, 0, 21, 0, "steel");
    k.pole(chalk, 0.196, 5, 0, 23.332, 0, "shell", true);
    k.unit("bulb", signal, 0, 25.93, 0, 0.29, 0.327, 0.294, "light");
    k.solid(silver, 4.08, 0.095, 0.092, 0.274, 23.69, 0, "steel");
    for (let i = -1; i <= 1; i++) for (const j of [-1, 1]) {
      k.pole(signal, 0.034, 1.04, 1.438 * i, 21.66, 1.439 * j, "shell");
      k.pole(signal, 0.034, 1.04, 1.438 * j, 21.66, 1.439 * i, "shell");
    }
    for (const j of [-1, 1]) {
      k.solid(chalk, 2.9, 0.06, 0.06, 0, 22.184, 1.439 * j);
      k.solid(chalk, 0.06, 0.06, 2.9, 1.439 * j, 22.184, 0);
    }
    k.solid(15328719, 8, 7.6, 5, 7.88, -0.19, -2.23);
    k.solid(slate, 7.43, 1.562, 5.076, 7.88, 2.56, -2.238, "glass");
    k.solid(signal, 8.75, 0.294, 5.84, 7.88, 3.71, -2.235);
    k.pole(steel, 0.073, 6.74, 4.96, 5.7, -3.47);
    k.unit("bulb", chalk, 8.025, 4.52, -2.91, 2.72, 3, 2.72);
    k.pole(silver, 0.112, 9.732, -5.449, 3.72, 5.387);
    k.pole(signal, 0.162, 1.71, -5.449, 7.85, 5.387, "shell");
    k.pole(chalk, 0.142, 1.713, -5.449, 6.18, 5.387, "shell");
    const foot2 = V(-5.449, 8.316, 5.387).applyMatrix4(k.frame);
    const spot = V(2.13, 23.69, 0).applyMatrix4(k.frame);
    this.cups = group(root, ...spot.toArray());
    this.cups.userData.moves = true;
    const brass3 = mat(14070382, 0.251, 0.695);
    cyl(this.cups, brass3, 0.079, 0.91, 0, 0.406, 0);
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3, c = Math.cos(a), d = Math.sin(a);
      rod(this.cups, brass3, [0, 0.779, 0], [c * 0.628, 0.779, d * 0.628], 0.024);
      mesh(this.cups, new T84.SphereGeometry(0.158, 10, 8, 0, Math.PI), brass3, c * 0.628, 0.779, d * 0.628).rotation.y = -a;
    }
    batch(this.cups);
    this.sock = group(root, ...foot2.toArray());
    this.sock.userData.moves = true;
    const line5 = mat(5525315, 0.76);
    for (let j = 0; j < 6; j++) {
      const a = TAU * j / 6;
      rod(this.sock, line5, [0, 0, 0], [0.87, 0.42 * Math.sin(a), 0.42 * Math.cos(a)], 0.014);
    }
    ring(this.sock, line5, 0.421, 0.022, 0.87, 0, 0, "x", 16);
    for (let i = 0; i < 7; i++) {
      const g = gridGeo(4, 16, () => [0, 0, 0]);
      this.fabric.push(g);
      mesh(this.sock, g, mat(i % 2 ? 16313299 : 16265995, 0.635, 0, { side: T84.DoubleSide })).userData.live = true;
    }
    k.place();
    const wall = limestone(root, fast, 845);
    mesh(root, gridGeo(75, 1, (i, j) => {
      const q2 = r.pos((1108 + i * 2) * r.dir, r.dir * (16 - j * 0.55));
      return [q2.x, land.at(q2.x, q2.z) - 3 + j * (4.8 + 0.333 * Math.sin(i * 0.81)), q2.z];
    }, false, (i, j) => [i * 0.292, 1.262 * j]), wall);
    for (let s = 1110; s < 1257; s += 6.56) {
      const q2 = r.pos(s * r.dir, 15.88 * r.dir), a = r.at(s * r.dir);
      const h = land.at(q2.x, q2.z);
      k.place(q2.x, h, q2.z, a.yaw);
      for (let j = 0; j < 6; j++) crag.place(k, k.rng.next() > 0.6 ? 9338731 : 12233360, k.rng.range(-4, 4), k.rng.range(-1, 1.26), r.dir * 3.113, k.rng.range(3, 7), k.rng.range(3, 6), k.rng.range(2, 5));
    }
    k.place();
    for (const [s, d] of [[1171, 23], [1176, 24], [1212, 24], [1234, 29], [1240, 26], [1248, 29], [1198, 51], [1207, 55], [1118, 29], [1118, 33], [1132, 32]]) {
      const { x: x2, z: z2 } = r.pos(s * r.dir, d * r.dir);
      cypress(k, x2, land.at(x2, z2) - 0.9, z2, k.rng.range(6.37, 11.2));
    }
    k.commit();
    for (const part of [this.cups, this.sock]) part.traverse((o) => {
      if (o.isMesh) o.onBeforeRender = () => this.shown = true;
    });
    this.update(0);
  }
  shown = false;
  r;
  land;
  root;
  cups;
  sock;
  fabric = [];
  vines(fast, trees) {
    const root = group(this.root), k = trees.install(new Kit(root, fast, 193)), r = this.r, land = this.land;
    tendrils(k);
    const rows2 = new Random(3869, "vines");
    const stone = limestone(root, fast), earth = mat(10915417, 0.978, 0, { map: grain(128, 76, 0.78), side: T84.DoubleSide });
    const point = (s, d, h = 0) => {
      const p = r.at(s * r.dir), a = xyz(p, -d * r.dir);
      return [a.x, p.y + h, a.z];
    };
    for (let j = 0; j < 5; j++) {
      const start2 = 850 + j * 7, end2 = 1086 - j * 5, offset = 14.61 + j * 6.1, rise2 = j * 2.797 + 2.716;
      const n = Math.ceil((end2 - start2) / 2);
      const width = 6.125;
      mesh(root, gridGeo(n, 1, (i, v) => point(lerp(start2, end2, i / n), offset + v * 0.122, rise2 + (v - 1) * 6.65), false, (i, v) => [i * 0.258, 0.874 - 1.637 * v]), stone);
      mesh(root, gridGeo(n, 1, (i, v) => point(lerp(start2, end2, i / n), offset + 0.122 + v * width, rise2 - 0.02), false, (i, v) => [i * 0.491, v * 1.569]), earth);
      for (const edge3 of [start2, end2]) {
        mesh(root, gridGeo(3, 1, (i, v) => point(edge3, offset + i / 3 * width + 0.122 * v, rise2 - 10.9 * (1 - v)), false, (i, v) => [i * 0.4, 2.7 * v]), stone);
      }
      for (let s = start2 + 0.361; s < end2; s += fast ? 4 : 2.49) {
        const [x, y, z] = point(s, offset, rise2), a = r.at(s * r.dir), heading = a.yaw + (r.dir < 0 ? Math.PI : 0);
        k.place(x, y, z, heading, Math.atan(a.slope * r.dir));
        const length7 = (fast ? 4 : 2.49) * (1 + offset * a.k * r.dir) + 0.093;
        k.solid(13286552, length7, 0.154, 0.58, length7 / 2 - 0.35, 0, -0.134);
        k.solid(9075812, 0.173, 3.064, 0.41, 0, -1.523, -0.032);
      }
      for (const line5 of [1.332, 4.138]) {
        const d = offset + line5, h = rise2 - 0.089;
        const interval2 = fast ? 2.924 : 1.546;
        let index2 = 0;
        for (let s = start2 + 1; s < end2; s += interval2) {
          const [x, y, z] = point(s, d, h), a = r.at(s * r.dir), heading = a.yaw + (r.dir < 0 ? Math.PI : 0);
          const stride = interval2 * (1 + d * a.k * r.dir);
          k.place(x, y, z, heading, Math.atan(a.slope * r.dir));
          espalier(k, rows2, stride, index2++, 2 * j + (line5 > 2 ? 1 : 0), s);
        }
      }
    }
    k.place();
    for (const s of [864, 881, 948, 976, 998, 1008, 1031, 1047, 1067, 1077, 1096, 1104, 1112]) {
      const [x, y, z] = point(s, 16.5);
      cypress(k, x, Math.max(y + (s > 1086 ? -0.25 : 2.39), land.at(x, z)) - 0.95, z, k.rng.range(6.34, 12.04));
    }
    for (const [s, d, variant] of [[945, 62, 1], [1021, 58, 2], [1080, 52, 0], [1158, -63, 1]]) {
      const [x, y, z] = point(s, d);
      const l = land.at(x, z);
      k.place(x, l, z, r.at(s * r.dir).yaw + (r.dir < 0 ? Math.PI : 0));
      villa(k, variant);
    }
    k.commit();
  }
  update(t2) {
    // Fourteen buffers a frame for a windsock: only while it's on screen.
    if (t2 && !this.shown) return;
    this.shown = false;
    this.cups.rotation.y = t2 * 8.952;
    this.sock.rotation.y = 2.669 + Math.sin(t2 * 0.763) * 0.23 + Math.sin(t2 * 1.74) * 0.073;
    for (let j = 0; j < this.fabric.length; j++) {
      const g = this.fabric[j], p = g.attributes.position;
      for (let i = 0; i <= 4; i++) {
        const u = (j + i / 4) / 7, q2 = u * 11.54 - t2 * 7.1, r = lerp(0.418, 0.171, u);
        const lift = 0.088 * u * Math.sin(q2) - u * u * (0.538 + 0.3 * Math.cos(t2 * 2.033)), slip2 = 0.092 * u * Math.cos(q2);
        for (let a = 0; a <= 16; a++) {
          const th = a * TAU / 16;
          p.setXYZ(i * 17 + a, 0.87 + 3.62 * u, lift + r * Math.sin(th), slip2 + r * Math.cos(th));
        }
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    }
  }
};


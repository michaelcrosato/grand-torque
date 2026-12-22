// src/view/harbor.ts
function ship(parent, fast = false, port) {
  const root = group(parent);
  root.userData.moves = true;
  const k = new Kit(root, fast, 415);
  const navy2 = 2176075, pearl = 15986660;
  const hull = (top3, bottom2, x0, x1, beam2, material) => {
    const point = (u, v) => {
      const p = Math.sin(v * Math.PI);
      const narrow = 1 - 0.948 * smooth(0.792, 1, u) ** 2 - 0.147 * smooth(0.102, 0, u);
      const x = lerp(x0, x1, u);
      return [x - p * 2.25, lerp(top3, bottom2, p ** 0.41), Math.cos(v * Math.PI) * beam2 * narrow];
    };
    const skin2 = mat(material, 0.6, 0.3, { side: T12.DoubleSide });
    mesh(root, gridGeo(48, 14, (i, j) => point(i / 48, j / 14)), skin2, 0, 0, 0, false);
    for (const u of [0, 1]) {
      const panel5 = new T12.BufferGeometry();
      const verts = [[lerp(x0, x1, u) - 0.639, top3 - (top3 - bottom2) * 0.652, 0]];
      const ix = [];
      for (let i = 0; i <= 14; i++) {
        verts.push(point(u, i / 14));
        ix.push(0, i + 1, (i + 1) % 15 + 1);
      }
      panel5.setAttribute("position", new T12.Float32BufferAttribute(verts.flat(), 3));
      panel5.setIndex(ix);
      panel5.computeVertexNormals();
      mesh(root, panel5, skin2, 0, 0, 0, false);
    }
    if (top3 > 5.4) {
      mesh(root, gridGeo(48, 1, (i, j) => point(i / 48, j)), mat(8885146, 0.71, 0.21), 0, 0, 0, false);
      for (const s of [0, 1]) for (let i = 0; i < 16; i++) {
        const a = point(i / 16, s), b = point((i + 1) / 16, s);
        const post = [a[0], top3 + 1, a[2]];
        k.beam(pearl, a, post, 0.089);
        k.beam(pearl, post, [b[0], top3 + 1, b[2]], 0.097);
        if (!fast) k.beam(steel, [a[0], top3 + 0.46, a[2]], [b[0], top3 + 0.46, b[2]], 0.064);
      }
    }
  };
  hull(5.21, -1.7, -33, 35, 8.5, navy2);
  hull(5.7, 4.8, -32.8, 35.15, 8.56, signal);
  k.solid(navy2, 55, 1.6, 16, -4, 4, 0);
  k.solid(pearl, 53, 5, 15, -4, 7.5, 0);
  k.solid(pearl, 40, 2.8, 14, 0, 11, 0);
  k.solid(pearl, 7.4, 2.5, 16.7, 17, 12.93, 0, "steel");
  k.solid(pearl, 9.7, 0.38, 17.5, 17, 14.19, 0, "steel");
  k.solid(ochre, 4.7, 6, 7.9, -13, 14.2, 0, "steel", 0, 0.22);
  k.solid(navy2, 4.9, 1.16, 8, -13.66, 16.89, 0, "steel", 0, 0.22);
  k.pole(navy2, 0.115, 7.64, 9, 16, 0);
  k.pole(pearl, 0.27, 5.3, -24, 12, 0);
  for (let i = 0; i < 4; i++) k.solid(pearl, 3.2 - i * 0.4, 0.24, 4 - i * 0.6, 9, 15.9 + i * 1.1, 0);
  k.decal("crest", 512, 116, (g, w, h) => clubText(g, w, h, "#15304a"), false, 0.2);
  for (const side2 of [-1, 1]) {
    const z = side2 * 7.54;
    k.card("crest", -3.3, 7.683, z + 0.023 * side2, 11.644, 2.07, side2 * Math.PI / 2);
    k.solid(navy2, 52, 0.91, 0.12, -4.2, 9.2, z, "glass");
    k.solid(1915204, 38, 1.03, 0.21, 0, 11.32, side2 * 6.997, "glass");
    k.solid(navy2, 7, 1, 0.21, 17, 13.24, side2 * 8.37, "glass");
    k.solid(pearl, 52, 0.24, 0.44, -4, 10.11, z, "steel");
    for (let j = 0; j < 34; j++) {
      k.solid(pearl, 0.125, 1.2, 0.21, -29 + j * 1.5, 9.12, z, "steel");
      if (j < 12 || j > 23) k.solid(navy2, 0.9, 0.72, 0.14, -29 + j * 1.5, 6.9, z, "glass");
      if (j < 25) k.solid(pearl, 0.196, 1.25, 0.18, -18 + j * 1.51, 11.22, side2 * 7.071);
      if (!fast) {
        k.solid(steel, 0.057, 0.98, 0.06, -30 + j * 1.539, 10.7, z);
        k.solid(chalk, 0.41, 0.29, 0.21, -29 + j * 1.5, 3.86, z * 1.124);
      }
    }
    k.solid(pearl, 52, 0.091, 0.091, -4.61, 11.14, z);
    for (let j = 0; j < 4; j++) {
      k.unit("bulb", signal, j * 4 - 14, 10.76, z, 3.79, 1.32, 1.53);
      k.solid(chalk, 3.39, 0.48, 1.4, j * 4 - 14, 11.13, z);
    }
    k.beam(steel, [17, 14.4, 0], [10, 18.4, 0], 0.086);
  }
  k.solid(navy2, 0.61, 5.26, 13.19, -32.98, 6.057, 0, "steel");
  k.solid(6386042, 0.21, 4.46, 11.48, -33.41, 6.188, 0, "steel");
  k.solid(pearl, 0.32, 0.368, 11.48, -33.513, 8.745, 0, "steel");
  for (let i = -6; i <= 6; i++) {
    k.solid(i % 2 ? slate : steel, 0.24, 4.2, 0.24, -33.58, 6.19, i * 0.918, "steel");
    k.solid(tire, 0.25, 1.36, 0.39, -33.69, 4.77, i * 0.91, "steel");
  }
  for (const s of [-1, 1]) {
    k.beam(pearl, [-33.37, 3.31, s * 6.4], [-31.74, 10.49, s * 6.51], 0.481);
    k.beam(slate, [-32.37, 6.31, s * 6.16], [-29.41, 10.29, s * 5.73], 0.234);
    k.solid(signal, 1.07, 0.96, 1.11, -31.73, 10.48, s * 6.53);
    k.solid(slate, 6.08, 0.556, 0.48, 15.48, 14.51, s * 7.1);
    k.unit("bulb", new T12.Color(s > 0 ? 3666592 : 16732483).multiplyScalar(1.36), 18.68, 14.82, s * 7.13, 0.46, 0.47, 0.517, "light");
    k.pole(slate, 0.441, 0.831, 24, 6.113, s * 3.68);
    k.pole(steel, 0.554, 0.158, 24, 6.55, s * 3.68);
    k.unit("bulb", cream, 3.15, 14.3, s * 3.994, 1.87, 2.06, 1.87);
    k.pole(slate, 0.396, 1.35, 3.15, 13.06, s * 3.994);
    for (let i = 0; i < 4; i++) k.solid(slate, 1.27, 0.63, 0.59, 1 - i * 2, 12.891, s * 4.71);
    for (let j = 0; j < 6; j++) {
      k.solid(pearl, 0.107, 1.02, 0.328, 14.3 + j * 1.04, 13.18, s * 8.483);
      k.solid(steel, 0.307, 0.591, 0.84, -30.67, 6.839, s * (0.54 + j));
    }
    for (let j = 0; j < 8; j++) k.solid(5002849, 2.54, 0.19, 0.61, -26.1, 10.238, s * (0.68 + j * 0.79));
  }
  for (let j = 0; j < 8; j++) {
    k.solid(navy2, 0.184, 1.23, 1.744, 20.68, 13.2, j * 2 - 7, "glass");
    k.solid(navy2, 0.138, 1.1, 1.397, -20.031, 11.041, (j - 3.5) * 1.67, "glass");
    k.solid(navy2, 0.17, 1.06, 1.46, 22.502, 9.2, (j - 3.5) * 1.829, "glass");
    k.solid(navy2, 0.138, 0.85, 1.49, -30.556, 9.43, (j - 3.5) * 1.807, "glass");
  }
  for (const x of [-8, -4, 5]) {
    k.solid(steel, 2.691, 0.357, 4.34, x, 12.59, 0, "steel");
    for (let j = -3; j <= 3; j++) k.solid(slate, 0.106, 0.17, 3.8, x + j * 0.324, 12.76, 0);
  }
  k.pole(navy2, 0.194, 3.97, 28.82, 7.59, 0);
  k.pole(cream, 0.231, 0.688, 28.82, 9.485, 0, "light");
  k.unit("bulb", new T12.Color(cream).multiplyScalar(1.6), 9, 19.93, 0, 0.376, 0.412, 0.397, "light");
  k.commit();
  port?.ship(root);
  return root;
}
function lighthouse(parent, x, y, z, fast, port) {
  const base2 = group(parent, x, y, z), k = new Kit(base2, fast, 4242);
  const stone = mat(15526103, 0.84), rust = mat(13516839, 0.65, 0.2), iron3 = mat(3357505, 0.5, 0.5);
  cyl(base2, mat(8943981, 0.924), 9.81, 3.61, -1, -1.713, 0, "y", 19, 11.152);
  cyl(base2, stone, 3.9, 0.58, 0, 0.29, 0, "y", 27, 4.04);
  const radius2 = (y2) => 3.12 - 0.051 * y2;
  for (const [lo, hi, m] of [[0, 12.19, stone], [12.19, 15.49, rust], [15.49, 20, stone]]) {
    cyl(base2, m, radius2(hi), hi - lo, 0, (hi + lo) * 0.5, 0, "y", 28, radius2(lo), true);
  }
  for (const h of [1.12, 9.72, 18.97]) cyl(base2, stone, radius2(h) + 0.099, 0.14, 0, h, 0, "y", 28);
  cyl(base2, iron3, 2.96, 0.44, 0, 19.55, 0, "y", 24, 2.38);
  cyl(base2, stone, 3.12, 0.52, 0, 20, 0, "y", 24, 3.02);
  cyl(base2, iron3, 1.7, 1.1, 0, 20.8, 0);
  port.tower(base2, iron3, fast);
  cyl(base2, rust, 0.06, 1.68, 0, 24.17, 0, "y", 16, 2.12);
  ring(base2, iron3, 3.02, 0.05, 0, 21.28, 0, "y");
  k.pole(slate, 0.06, 4, 0, 24.82, 0);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU;
    k.pole(slate, 0.063, 1.29, 3 * Math.sin(a), 20.71, 3 * Math.cos(a));
    k.pole(slate, 0.087, 2.1, 1.4 * Math.sin(a), 22.34, 1.4 * Math.cos(a));
  }
  for (let i = 0; i < 3; i++) k.solid(slate, 0.71, 1.58, 0.77, 0, 5.96 + 5.05 * i, -2.62 + i * 0.22);
  k.solid(chalk, 8, 4.4, 6, -5, 2, 1);
  for (const side2 of [-1, 1]) k.solid(11951163, 8.5, 0.41, 3.76, -5, 4.56, 1 + side2 * 1.62, "land", 0, 0, -side2 * 0.35);
  k.solid(4216162, 1.53, 2.672, 0.55, -5.85, 1.432, -1.994);
  k.solid(9872033, 1.9, 0.24, 0.746, -5.85, 2.94, -2.148);
  for (const side2 of [-1, 1]) {
    k.solid(3294547, 0.26, 1.37, 1.145, -9, 2.44, 1 + side2 * 1.433);
    k.solid(14607326, 0.34, 0.139, 1.33, -9, 1.72, 1 + side2 * 1.433);
    k.solid(3691360, 1.32, 1.46, 0.34, -5.66 + side2 * 1.97, 2.38, 4);
  }
  k.solid(sandstone, 0.838, 2.51, 0.764, -7.67, 5.41, 1.214);
  k.solid(rust.color, 0.95, 0.19, 0.91, -7.67, 6.601, 1.214);
  for (let i = 0; i < 64; i++) {
    const a = k.rng.next() * TAU, r = k.rng.range(9.2, 11.15), size4 = k.rng.range(1.85, 4.2);
    k.unit(fast ? "stone" : "crown", k.rng.pick([4871512, 6250587, 4470839, 7824978, 5722700]), Math.cos(a) * r - 1, k.rng.range(-1.32, -0.25), Math.sin(a) * r, size4 * 1.187, size4 * 0.862, size4);
  }
  k.commit();
  return base2;
}
function headlands(parent, seed = 505) {
  const cliff = unlit(16777215, { vertexColors: true, side: T12.DoubleSide });
  cliff.userData.live = true;
  for (let layer2 = 0; layer2 < 3; layer2++) {
    // Far hills: a phone has a couple of pixels to a step. The shape is the same, read at fewer places.
    const n = few(721, 241), m = few(14, 7), fine = 721 / n, tall = 14 / m, alb = new Float32Array((n + 1) * (m + 1) * 3);
    const geo = gridGeo(n, m, (i, j) => {
      const t2 = lerp(-1.48, 1.48, i / n), u = j / m, x = Math.sin(t2), z = Math.cos(t2);
      const depth = 457 + layer2 * 218, relief = fbm(x * 9 + 18 + layer2 * 13, z * 6 + 8, 6), b = fbm(i * fine * 0.023, layer2 + 4.68, 6), rock = fbm(i * fine * 0.142, j * tall * 0.54, 5);
      const gap = smooth(0.038, 0.358 + 0.19 * layer2, Math.abs(t2 + 0.207 - layer2 * 0.025));
      const spine = fbm(31.8 * t2 + 14.47 * layer2, 10.3 + layer2 * 0.62, 5);
      const ledge = Math.max(0, Math.cos(21 * t2 + layer2 * 4.68)) ** 2;
      const low = layer2 === 0 ? 4 * spine : 4 + spine * 17 + ledge * (layer2 === 1 ? 11 : 6);
      const h = lerp(low, 16 + b * 26 + relief ** 1.6 * 91 + rock * 7, gap) + layer2 * 13;
      const dist = depth * (1 + (b - 0.5) * 0.345) + u * 60 + rock * 27;
      const col = new T12.Color([2178646, 3561336, 4416649][layer2]).multiplyScalar(0.54 + 0.53 * rock + 0.225 * b);
      col.toArray(alb, (i * (m + 1) + j) * 3);
      return [x * dist, -8 + h * u, z * dist];
    }, true);
    geo.setAttribute("color", new T12.BufferAttribute(alb, 3));
    mesh(parent, geo, cliff, 0, 0, 0, false);
  }
  const light4 = village(parent, seed);
  return (key2) => {
    light4(key2);
    cliff.color.set(key2 === "night" ? 6847385 : key2 === "dusk" ? 13614026 : 16777215);
  };
}


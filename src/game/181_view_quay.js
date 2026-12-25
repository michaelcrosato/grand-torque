// src/view/quay.ts
const T88=__webgpu;
function pitBuilding(k, t2) {
  bayFinish(k, t2);
  const warm2 = 12432807, frame2 = 6846338, paint2 = 15788758;
  k.solid(10461345, 309, 0.272, 54, 0, -0.15, 38);
  k.solid(8485232, 160, 0.044, 5, 0, 9e-3, 18.93);
  k.solid(chalk, 159, 0.023, 0.128, 0, 0.039, 17.875);
  k.solid(12104871, 153, 3.88, 3.18, 1, 1.94, 30.94);
  k.solid(slate, 157, 0.382, 12.98, 1, 4.02, 25.64);
  k.solid(paint2, 157.25, 0.32, 13, 1, 4.27, 25.64);
  k.solid(slate, 147, 3.29, 9.5, 0, 5.971, 25.5);
  k.solid(chalk, 153, 0.82, 14.54, 1, 8, 24.93);
  k.solid(slate, 153.22, 0.109, 14.72, 1, 8.03, 24.909);
  k.solid(signal, 153.08, 0.213, 14.61, 1, 8.33, 24.916);
  k.solid(warm2, 153, 0.13, 10, 1, 8.53, 25);
  k.solid(chalk, 154, 1.85, 0.21, 0, 5.084, 19.784);
  for (let i = 0; i < 14; i++) {
    const x = -71.5 + i * 11;
    k.solid(frame2, 0.31, 4, 0.48, x - 5.13, 2, 19.61, "steel");
    k.solid(signal, 0.415, 0.444, 0.535, x - 5.13, 0.24, 19.61);
    k.solid(steel, 10.76, 0.19, 2.46, x, 3.961, 20.25, "steel");
    k.solid(slate, 10.96, 0.356, 0.55, x, 3.602, 22.08);
    const lift = i === 0 || i === 13 ? 2.82 : i % 3 === 0 && i !== 12 ? 1.416 : 0.54;
    equipment(k, x, i, lift);
    for (let j = 0; j < lift * 6; j++) k.solid(j % 2 ? 10069414 : 12107712, 10.42, 0.157, 0.112, x, 3.44 - j * 0.166, 22.031, "steel");
    for (const s of [-1, 1]) {
      k.solid(chalk, 0.562, 3.872, 2.38, x + s * 5.464, 1.928, 21.921);
      k.solid(signal, 0.6, 0.705, 2.45, x + s * 5.464, 0.383, 21.917);
      k.solid(cream, 4.26, 0.031, 0.073, x + s * 2.41, 3.541, 20.06, "light");
      k.solid(4615037, 5.24, 2.26, 0.064, x + s * 2.65, 6.435, 20.586, "glass", 0, 0, -0.12);
      for (let j = 0; j < 3; j++) k.solid(2569539, 0.09, 2.505, 0.116, x + s * (0.115 + j * 1.821), 6.42, 20.55, "steel", 0, 0, -0.119);
    }
    k.solid(chalk, 0.42, 3.114, 0.28, x - 5.51, 6.187, 20.49);
    k.solid(steel, 10.99, 0.09, 0.126, x, 6.94, 20.438, "steel");
    k.solid(slate, 10.99, 0.154, 0.318, x, 5.558, 19.643, "steel");
    k.card("bay" + (i + 1), x - 4.46, 4.782, 19.638, 1.557, 0.927, -Math.PI / 2);
    k.card("wall" + (i % 2 ? 1 : 2), x + 0.818, 4.851, 19.659, 7.787, 1.251, -Math.PI / 2);
    for (let j = 0; j < 4; j++) {
      const ex = x - 3.8 + j * 2.25;
      k.pole(frame2, 0.037, 1.12, ex, 9.059, 18.402);
      k.solid(chalk, 0.24, 0.13, 2.086, ex, 8.707, 24.2);
    }
    k.solid(steel, 11, 0.083, 0.097, x, 9.594, 18.407, "steel");
    k.solid(steel, 11, 0.051, 0.061, x, 9.08, 18.407, "steel");
    k.solid(8947073, 3.02, 1.24, 2.122, x, 9.186, 25.19);
    k.solid(chalk, 3.21, 0.176, 2.24, x, 9.844, 25.19);
    k.solid(slate, 2.747, 0.716, 0.052, x, 9.202, 24.09);
    for (let j = 0; j < 2; j++) {
      const ex = x + (j ? -0.4 : 2.47), z = 20.819;
      k.solid(j ? signal : blue, 1.486, 1.077, 0.644, ex, 0.572, z, "steel");
      k.solid(4015176, 1.53, 0.131, 0.691, ex, 1.1, z, "steel");
      for (let y = 0.26; y < 1; y += 0.183) k.solid(steel, 1.259, 0.034, 0.032, ex, y, z - 0.346, "steel");
    }
    k.solid(chalk, 0.116, 7e-3, 3.92, x - 4.302, 0.041, 15.343, "shell", 0, 0, 0, false);
    k.solid(ochre, 7.552, 6e-3, 0.186, x, 0.019, 13.877, "shell", 0, 0, 0, false);
    for (let t3 = 0; t3 < 4; t3++) k.pole(tire, 0.388, 0.248, x + 4.129, 0.134 + t3 * 0.246, 20.726, "shell");
    if (i % 2) {
      k.pole(steel, 0.051, 4.632, x, 10.304, 20.1);
      k.solid(i % 3 ? signal : blue, 1.928, 0.944, 0.055, x + 1, 12.029, 20.1);
    }
  }
  k.solid(chalk, 8, 13, 9.9, 82, 6.5, 24.11);
  for (let i = 0; i < 12; i++) k.solid(steel, 0.098, 11.79, 0.167, 78.24 + i * 0.661, 6.56, 19.126);
  k.solid(slate, 11.87, 0.71, 12, 82, 10.26, 23.689);
  k.solid(4285556, 11.59, 3.035, 11.344, 82, 12.076, 23.65, "glass");
  for (let i = 0; i < 8; i++) k.solid(slate, 0.131, 3.106, 11.479, 76.661 + i * 1.522, 12.006, 23.665, "steel");
  k.solid(chalk, 13.248, 0.661, 13.011, 82, 13.76, 23.286);
  k.solid(signal, 13.26, 0.138, 13.048, 82, 13.944, 23.283);
  k.pole(steel, 0.1, 9, 82, 18.2, 23.4, "steel", true);
  for (let j = 0; j < 6; j++) k.solid(slate, 2, 0.054, 0.073, 82, 19.453 + j * 0.582, 23.4);
  for (let j = 0; j < 4; j++) k.card("header", 77.967, 3.89 + j * 1.4, 23.4, 6.64, 1.26, Math.PI);
}
function lattice(k, z1, z2, w, y, height3, x, d = 1.32) {
  const a = 10001824;
  for (const dx2 of [-d * 0.5, d * 0.5]) {
    for (const dy2 of [0, height3]) k.solid(a, w, w, z2 - z1, x + dx2, y + dy2, (z1 + z2) / 2, "steel");
    const count2 = Math.ceil((z2 - z1) / 1.19);
    for (let j = 0; j < count2; j++) {
      const z = z1 + j * (z2 - z1) / count2, end2 = z1 + (j + 1) * (z2 - z1) / count2;
      k.beam(a, [x + dx2, y + (j % 2 ? 0 : height3), z], [x + dx2, y + (j % 2 ? height3 : 0), end2], w * 0.653, w * 0.523);
      if (dx2 > 0) k.solid(a, d, w * 0.75, w * 0.75, x, y, z, "steel");
    }
  }
}
function timingArch(k, dir3) {
  const stand = dir3 === 1 ? quayWalls.stand : -quayWalls.divider;
  const divider = dir3 === 1 ? quayWalls.divider : -quayWalls.stand;
  const middle = (stand + divider) / 2;
  for (const z of [stand, divider]) {
    k.solid(slate, 1.87, 1.65, 0.62, 0, 0.815, z);
    k.solid(signal, 1.9, 0.281, 0.67, 0, 1.47, z);
    for (const dx2 of [-0.66, 0.66]) k.solid(steel, 0.207, 6.966, 0.305, dx2, 4.037, z, "steel");
    for (let j = 0; j < 5; j++) k.beam(steel, [j % 2 ? -0.63 : 0.63, 1.41 + j * 1.167, z], [j % 2 ? 0.63 : -0.63, 2.577 + j * 1.167, z], 0.121, 0.091);
  }
  lattice(k, stand - 0.378, divider + 0.378, 0.16, 6.022, 1.664, 0);
  k.solid(slate, 0.76, 1.823, 19.96, 0, 6.918, middle);
  k.solid(steel, 1.87, 0.143, 20.12, 0, 7.885, middle);
  k.solid(slate, 1.85, 0.083, 20.16, 0, 5.991, middle);
  for (const side2 of [-1, 1]) {
    k.card("header", side2 * 0.797, 6.94, middle, 19.96, 1.813, side2 < 0 ? Math.PI : 0);
    k.solid(tire, 0.57, 1.073, 3.526, 0, 5.419, 0);
    for (let j = -1; j <= 1; j++) k.unit("rod", 1251355, 0.306 * side2, 5.427, j * 0.987, 0.822, 0.137, 0.822, "shell", new T88.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2));
  }
}
function fence(k, a, b, z, height3 = 3.85, normal = 1) {
  const rng = k.rng;
  const n = Math.ceil((b - a) / 5.95), dx2 = (b - a) / n;
  k.common("net", 192, 192, (g, w, h) => {
    g.strokeStyle = "#697175";
    g.lineWidth = 1.7;
    for (let j = -1; j < 2; j += 0.0625) for (const dir3 of [-1, 1]) {
      g.beginPath();
      g.moveTo(j * w, 0);
      g.lineTo((j + dir3) * w, h);
      g.stroke();
    }
  }, false, 0.32);
  for (let j = 0; j <= n; j++) {
    const x = a + dx2 * j;
    k.solid(steel, 0.105, height3, 0.119, x, height3 * 0.5, z, "steel");
    k.beam(steel, [x, height3, z], [x, height3 + 0.783, z + normal * 0.67], 0.095, 0.074);
    if (j === n) break;
    k.card("net", x + dx2 / 2, height3 * 0.5, z, dx2, height3, Math.PI / 2);
    k.card("net", x + dx2 / 2, height3 + 0.39, z + normal * 0.335, dx2, 1.035, Math.PI / 2, 0.708 * normal);
  }
  for (const [h, o] of [[height3, 8e-3], [height3 + 0.776, normal * 0.664], [2, 0]]) k.solid(steel, b - a, 0.043, 0.04, (a + b) * 0.5, h, z + o, "steel");
}
function grandstand(k, blocks2 = 7) {
  const assembly = new Audience(k.root, k.fast);
  const bones = 15130320, roof = 7899025;
  for (let n = 0; n < blocks2; n++) {
    const x = (n - (blocks2 - 1) / 2) * 16;
    k.solid(9869207, 15.88, 4.82, 8.883, x, 2.407, -21.18);
    k.solid(bones, 15.94, 1.931, 12.2, x, 0.968, -18.56);
    k.solid(12369334, 15.83, 1.238, 12.395, x, 1.882, -18.578);
    k.solid(slate, 15.984, 0.723, 0.2, x, 2.316, -12.394);
    for (const d of [-7.78, 7.78]) {
      k.beam(bones, [x + d, 0, -13], [x + d, 9.6, -22.4], 0.28, 0.38);
      k.beam(bones, [x + d, 0, -24.1], [x + d, 10.82, -25.884], 0.481, 0.565);
      k.beam(steel, [x + d, 8.312, -25.497], [x + d, 11.123, -11.495], 0.179, 0.184);
      k.beam(steel, [x + d, 10.315, -25.811], [x + d, 9.662, -17.556], 0.14, 0.147);
      k.beam(steel, [x + d, 9.46, -25.73], [x + d, 11.355, -14], 0.123, 0.162);
      k.beam(steel, [x + d, 9.626, -22], [x + d, 11.265, -14], 0.096, 0.145);
    }
    k.solid(roof, 15.991, 0.316, 15.81, x, 10.94, -18.607, "steel", 0, 0, 0.073);
    for (let j = 0; j < 8; j++) k.solid(bones, 15.983, 0.221, 0.192, x, 10.173 + j * 0.151, -25.498 + j * 2.038, "steel");
    k.solid(chalk, 15.99, 0.683, 0.34, x, 11.42, -10.76);
    k.solid(signal, 15.99, 0.196, 0.37, x, 11.576, -10.722);
    k.solid(14019579, 13, 0.087, 0.091, x, 11, -11.37, "light");
    for (let j = 0; j < 10; j++) {
      const y = 2.726 + j * 0.456, z = -13.016 - j * 0.921;
      k.solid(8486521, 15.84, 0.471, 0.96, x, y - 0.26, z);
      assembly.row(x, y, z, j);
    }
    for (let j = 0; j < 9; j++) k.pole(steel, 0.027, 1.11, x + j * 1.86 - 7.43, 3.22, -12.23);
    k.solid(steel, 15.95, 0.058, 0.038, x, 3.775, -12.23);
  }
  assembly.finish();
  return assembly;
}
var Quay = class {
  constructor(parent, t2, fast) {
    this.t = t2;
    const root = this.root = group(parent), k = new Kit(root, fast);
    signage(k);
    const dir3 = t2.dir;
    const a = t2.at(30);
    k.place(a.x, a.y, a.z, a.yaw);
    timingArch(k, dir3);
    for (let j = -1; j <= 1; j++) {
      const m = glow(4395025, 1);
      m.userData.live = true;
      this.lights.push(m);
      cyl(root, m, 0.314, 0.093, a.x - 0.417 * dir3, a.y + 5.415, a.z + j * 0.985, "x", 28);
    }
    k.place(0, 6, 0);
    pitBuilding(k, t2);
    apron(k, t2);
    this.audience = grandstand(k, k.fast ? 5 : 9);
    fence(k, -181, 186, -10.796);
    for (const side2 of [-1, 1]) {
      const s = side2 < 0 ? quayWalls.stand : quayWalls.divider;
      const n = side2 < 0 ? 38 : 18;
      const width = side2 < 0 ? 9.4 : 12.42;
      for (let j = 0; j < n; j++) {
        const x = (j - (n - 1) / 2) * width;
        k.solid(11644066, width - 0.023, 1.107, 0.828, x, 0.543, s);
        k.solid(chalk, width - 0.023, 0.143, 0.862, x, 1.061, s);
        k.solid(j % 6 < 3 ? chalk : signal, width - 0.022, 0.167, 0.868, x, 0.21, s);
        k.card("wall" + j % 4, x, 0.672, s - 0.425 * side2, width - 0.137, 0.661, -side2 * Math.PI / 2);
        if (j % 4 === 1) {
          k.pole(slate, 0.061, 4.77, x, 2.54, s + 0.42 * side2);
          k.solid(j % 8 > 3 ? blue : signal, 0.129, 0.771, 1.417, x, 4.579, s + 0.483 * side2);
        }
      }
      for (const { foot: foot2, side: sign, quay } of lamps(t2)) {
        if (!quay || side2 !== sign) continue;
        const { x: px2, z } = foot2;
        k.pole(steel, 0.172, 14.4, px2, 5.757, z, "steel", true);
        k.beam(steel, [px2, 12.603, z], [px2, 13.452, z - 5 * side2], 0.134, 0.159);
        k.solid(slate, 0.696, 0.24, 1.744, px2, 13.404, z - 5 * side2, "steel");
        k.solid(16446930, 0.623, 0.038, 1.65, px2, 13.273, z - 5 * side2, "light");
      }
    }
    k.solid(3754071, 223, 0.031, 0.851, 0, 0.022, 10.11);
    k.solid(chalk, 228, 0.015, 0.144, 0, 0.04, 8.369);
    k.solid(13872201, 187, 0.017, 0.088, 0, 0.039, 10.697);
    k.solid(chalk, 206, 0.014, 0.137, 0, 0.04, 17.972);
    for (let j = -18; j <= 18; j++) k.solid(chalk, 2.486, 4e-3, 0.114, j * 6, 0.019, 12.351, "shell", 0, 0, 0, false);
    for (let j = -6; j <= 6; j++) {
      k.solid(slate, 0.104, 4e-3, 0.735, j * 11, 0.041, 17.185, "shell", 0, 0, 0, false);
      k.solid(chalk, 0.104, 4e-3, 0.953, j * 11, 0.016, 13.207, "shell", 0, 0, 0, false);
    }
    for (let j = 0; j < 46; j++) {
      const u = 20 + j * 4.35, px2 = dir3 * u, p = t2.at(u), v = xyz(p, dir3 * (p.half - 0.445), 0.029);
      k.solid(chalk, 0.533, 0.037, 0.119, v.x, v.y - 6, v.z, "shell", p.yaw);
      if (j % 6 === 0) {
        const z = -10.127;
        k.pole(steel, 0.073, 8.6, px2, 3.076, z);
        k.solid(j % 12 ? signal : blue, 1.718, 0.926, 0.034, px2 + 0.844, 6.687, z);
      }
    }
    for (let j = 0; j < 12; j++) {
      const px2 = dir3 * (-4 - 4.85 * j), z = dir3 * (j % 2 ? 1 : -1) * 2.15;
      const rot2 = new T88.Quaternion().setFromEuler(new T88.Euler(-Math.PI * 0.5, 0, -Math.PI / 2 * dir3, "YXZ"));
      k.unit("panel", 16777215, px2, 0.047, z + dir3 * 1.86, 0.673, 0.42, 1, "bay" + (j + 1), rot2, false);
    }
    k.commit();
  }
  t;
  audience;
  lights = [];
  root;
  update(count2) {
    this.lights.forEach((m, i) => m.color.set(count2 < 0 && count2 >= i - 3 ? 16712705 : 3872277).multiplyScalar(count2 < 0 && count2 >= i - 3 ? 3 : 1));
  }
};


// src/view/sera.ts
const T51=__webgpu;
function fastback(p, s) {
  const { m, tail: tail2, hw, high } = s;
  const metal2 = mat(6448754, 0.276, 0.81);
  const shade2 = mat(1382686, 0.247, 0.458);
  const alloy = mat(12633286, 0.179, 0.815);
  const darkGlass = mat(1313551, 0.104, 0.268);
  const arctic = mat(14412010, 0.158, 0.55);
  const yr = s.section(tail2).top;
  const coating = new T51.MeshPhysicalNodeMaterial({
    color: 10225937,
    clearcoat: 1,
    clearcoatRoughness: 0.071,
    roughness: 0.116,
    metalness: 0.147,
    transparent: true,
    opacity: 0.237,
    depthWrite: false
  });
  const base2 = yr - 0.129;
  const rows2 = high ? few(88, 48) : 37;
  const across = (u, y, out) => {
    const a = Math.abs(u), z = u * hw;
    const taper = smooth(0.79, 0.951, a);
    const shoulder2 = 0.061 * sq(a) + 0.113 * smooth(0.648, 0.945, a) + 0.302 * sq(taper);
    const fold = smooth(0.842, 0.939, a) * (0.088 + 0.046 * smooth(0.61, 0.204, y));
    return [tail2 + shoulder2 - out, y, z * (1 - fold)];
  };
  const section2 = (material, curve, ext, fn) => {
    mesh(p, gridGeo(rows2, curve.length - 1, (i, j) => {
      const [h, d] = curve[j];
      return fn(ext * (i / rows2 * 2 - 1), h, d);
    }), material);
  };
  const moulding = (material, a, b, r, point) => {
    const count2 = high ? few(36, 20) : 14;
    line(p, material, Array.from({ length: count2 + 1 }, (_, i) => point(lerp(a, b, i / count2))), r, high ? 7 : 5, count2);
  };
  const guard = (u, y, d) => {
    const t2 = Math.abs(u), pocket2 = 1 - smooth(0.25, 0.342, t2);
    const flare = 0.038 * smooth(0.41, 0.848, t2);
    const k = smooth(0.292, 0.381, y) * smooth(0.534, 0.486, y);
    const raised2 = 0.048 * smooth(0.23, 0.68, t2) * smooth(0.466, 0.214, y);
    return across(u, y + raised2 - 0.015 * sq(t2), d + flare - 0.052 * k * pocket2 - 0.014 * sq(t2));
  };
  section2(m.paint, [
    [0.187, -0.16],
    [0.173, 0.016],
    [0.182, 0.065],
    [0.208, 0.092],
    [0.261, 0.104],
    [0.289, 0.105],
    [0.321, 0.102],
    [0.344, 0.101],
    [0.377, 0.094],
    [0.429, 0.092],
    [0.465, 0.096],
    [0.489, 0.101],
    [0.5, 0.104],
    [0.513, 0.105],
    [0.519, 0.101],
    [0.532, 0.072],
    [0.542, 0.043],
    [0.559, 0.028],
    [0.572, -0.065]
  ], 0.937, guard);
  moulding(m.trim, -0.932, 0.932, 37e-4, (u) => guard(u, 0.533, 0.073));
  const carrier = (u, y, d) => {
    const k = smooth(0.29, 0.486, Math.abs(u)), fade = smooth(0.711, 0.924, Math.abs(u));
    const border = y > base2 ? 1 : -1;
    return across(u, y + k * 9e-3 - border * 0.051 * fade, d + 0.018 * k - 0.026 * fade);
  };
  section2(shade2, [
    [base2 - 0.112, -0.1],
    [base2 - 0.108, 0.016],
    [base2 - 0.103, 0.038],
    [base2 - 0.092, 0.046],
    [base2 - 0.076, 0.049],
    [base2 + 0.067, 0.047],
    [base2 + 0.082, 0.041],
    [base2 + 0.092, 0.033],
    [base2 + 0.097, 0.016],
    [base2 + 0.097, -0.081]
  ], 0.919, carrier);
  moulding(m.trim, -0.867, 0.867, 52e-4, (u) => carrier(u, base2 + 0.088, 0.038));
  moulding(m.dark, -0.819, 0.819, 46e-4, (u) => carrier(u, base2 - 0.097, 0.043));
  if (high) {
    const cut2 = (x, z) => s.surface(x, z, 24e-4);
    for (const side2 of [-1, 1]) {
      const join = [];
      for (let i = 0; i <= 27; i++) {
        const v = i / 27;
        join.push(cut2(tail2 + 0.089 + 0.498 * v, side2 * hw * (0.772 - 0.091 * v - 0.16 * sq(1 - v))));
      }
      line(p, m.rubber, join, 36e-4);
      const seam = Array.from({ length: 36 }, (_, i) => {
        const a = i / 35, x = tail2 + 0.089 + 0.448 * a;
        return s.side(x, 0.521 - 0.027 * a - 0.369 * a ** 5, side2, 24e-4);
      });
      line(p, m.trim, seam, 355e-5, 6, 42);
    }
  }
  const deck2 = s.d.glass[3], glass12 = s.section(deck2).top;
  box(p, m.rubber, 0.056, 0.044, 0.38, deck2 + 0.033, glass12 + 6e-3, 0, 0.015);
  box(p, m.stop, 0.016, 0.018, 0.336, deck2 + 5e-3, glass12 + 9e-3, 0, 5e-3);
  const tray = (u, y, d) => {
    const q2 = smooth(0.317, 0.675, Math.abs(u));
    const v = y + 0.064 * q2 - 0.032 * smooth(0.74, 0.94, Math.abs(u));
    const fold = Math.max(0, -d - 0.039) * 0.854 * smooth(0.545, 0.864, Math.abs(u));
    return across(u, v, d + 0.023 * q2 + fold);
  };
  section2(m.carbon, [
    [0.134, -0.331],
    [0.145, -0.032],
    [0.147, 0.112],
    [0.153, 0.135],
    [0.17, 0.138],
    [0.189, 0.131],
    [0.223, 0.113],
    [0.246, 0.111],
    [0.258, 0.11],
    [0.264, 0.094],
    [0.26, -0.157]
  ], 0.937, tray);
  moulding(m.trim, -0.891, 0.891, 6e-3, (u) => tray(u, 0.249, 0.114));
  for (let i = -3; i <= 3; i++) {
    const z = i * 0.119;
    const fin = group(p, tail2 - 0.142, 0.139, z);
    fin.rotation.y = -i * 0.037;
    const shape = [[-0.012, 0.064], [0.258, 0.059], [0.34, 0.017], [0.21, -0.036], [0.035, -0.027], [-0.013, 0.021]];
    for (const sign of [-1, 1]) {
      mesh(fin, gridGeo(shape.length, 1, (i2, j) => {
        const [x, y] = shape[i2 % shape.length];
        return [lerp(0.15, x, j), y * j, 6e-3 * sign];
      }, sign < 0), m.carbon);
    }
    mesh(fin, gridGeo(shape.length, 1, (i2, j) => {
      const [x, y] = shape[i2 % shape.length];
      return [x, y, 6e-3 * (2 * j - 1)];
    }, true), m.trim);
    batch(fin);
  }
  box(p, m.rubber, 0.023, 0.173, 0.456, tail2 - 0.059, 0.426, 0, 0.01);
  box(p, metal2, 0.018, 0.144, 0.431, tail2 - 0.076, 0.426, 0, 9e-3);
  badging(p, s, 0.426, 0.0874);
  for (const sign of [-1, 1]) {
    cyl(p, metal2, 47e-4, 0.012, tail2 - 0.087, 0.473, 0.186 * sign, "x", 8);
    const z = 0.476 * sign;
    box(p, m.rubber, 0.031, 0.059, 0.193, tail2 - 0.107, 0.391, z, 0.014);
    box(p, m.red, 0.029, 0.042, 0.172, tail2 - 0.112, 0.392, z, 0.013);
    box(p, m.reverse, 0.027, 0.023, 0.098, tail2 - 0.116, 0.396, z - sign * 0.017, 7e-3);
    for (let j = 0; j < 2; j++) {
      const u = j ? 0.699 : 0.493, r = j ? 0.087 : 0.08;
      const at3 = carrier(sign * u, base2, 0.051);
      const light4 = group(p, at3[0], base2 + 6e-3 + j * 0.01, at3[2]);
      light4.rotation.y = sign * (j ? 0.172 : 0.077);
      const loops = high ? few(44, 26) : 21;
      cyl(light4, m.dark, r * 1.163, 0.124, 0.049, 0, 0, "x", loops);
      cyl(light4, m.trim, r * 1.088, 0.066, 6e-3, 0, 0, "x", loops);
      ring(light4, metal2, r * 1.04, 45e-4, -0.026, 0, 0, "x", loops);
      cyl(light4, m.red, r, 0.019, -0.024, 0, 0, "x", loops);
      ring(light4, m.brake, r * 0.774, 0.0104, -0.034, 0, 0, "x", loops);
      cyl(light4, darkGlass, r * 0.598, 0.014, -0.0314, 0, 0, "x", loops);
      ring(light4, m.red, r * 0.477, 47e-4, -0.04, 0, 0, "x", loops);
      cyl(light4, m.stop, r * 0.424, 8e-3, -0.044, 0, 0, "x", loops);
      if (high) {
        ring(light4, alloy, r * 0.915, 154e-5, -0.038, 0, 0, "x", loops);
        for (let k = 0; k < 18; k++) {
          const a = k / 18 * TAU;
          const pt = box(light4, m.red, 4e-3, 0.0125, 3e-3, -0.045, r * 0.771 * Math.cos(a), r * 0.771 * Math.sin(a));
          pt.rotation.x = a;
        }
        cyl(light4, m.trim, r * 0.226, 0.012, -0.043, 0, 0, "x", 24);
        sphere(light4, coating, 0.017, r * 0.97, r * 0.97, -0.035, 0, 0, 24);
      }
      batch(light4);
    }
  }
  cyl(p, arctic, 0.04, 0.019, tail2 - 0.054, base2, 0, "x", 24);
  cyl(p, m.dark, 0.034, 0.022, tail2 - 0.055, base2, 0, "x", 24);
  box(p, m.chrome, 0.025, 6e-3, 0.052, tail2 - 0.056, base2, 0, 2e-3).rotation.x = -0.54;
}


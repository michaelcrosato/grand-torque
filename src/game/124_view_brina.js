// src/view/brina.ts
const T50=__webgpu;
function raised(s, u, v) {
  const y = v * 2 - 1, x = lerp(0.91, 1.591, u) - sq(y) * 0.047;
  const a = s.surface(x, y * (0.328 - 0.05 * u));
  a[1] += 3e-3 + (0.092 - 0.036 * sq(y)) * smooth(0, 0.86, u);
  return a;
}
function scoopTop(s) {
  return gridGeo(20, 16, (i, j) => raised(s, i / 20, j / 16), true);
}
function brina(p, s) {
  const { nose, tail: tail2, hw, m } = s;
  const nickel = mat(7041911, 0.285, 0.795), caps = mat(1317149, 0.177, 0.52);
  const lens = new T50.MeshPhysicalNodeMaterial({ color: 11189193, roughness: 0.096, metalness: 0.64, clearcoat: 1, transparent: true, opacity: 0.22, depthWrite: false });
  const crown = (u, v) => raised(s, u, v);
  for (const v of [0, 1]) grid(p, m.paint, 18, 1, (u, k) => {
    const a = crown(u, v);
    return k ? [a[0], s.surface(a[0], a[2])[1] - 9e-3, a[2] * 1.145] : a;
  }, !!v);
  grid(p, m.dark, 16, 1, (v, k) => {
    const [x, y, z] = crown(1, v);
    return [x - 6e-3 * k, k ? s.surface(x, z)[1] : y, z];
  }, false);
  line(p, m.paint, Array.from({ length: 17 }, (_, j) => crown(1, j / 16)), 0.012, 7, 18);
  line(p, caps, Array.from({ length: 17 }, (_, j) => {
    const [x, y, z] = crown(1, j / 16);
    return [x + 1e-3, y - 0.018, z];
  }), 7e-3);
  for (let i = -4; i <= 4; i++) {
    const q2 = crown(1, 0.5 + i * 0.101);
    box(p, nickel, 6e-3, 0.05, 4e-3, q2[0] + 2e-3, q2[1] - 0.038, q2[2]);
  }
  const xf = (v) => nose + 0.026 - 0.112 * Math.pow(Math.abs(v), 6);
  const open = grid(p, m.dark, 32, 4, (u, v) => {
    const k = (2 * u - 1) * lerp(0.57 + 0.106 * v, 0.488, smooth(0.583, 0.713, v));
    return [xf(k) + Math.sin(Math.PI * v) * 9e-3, 0.234 + v * 0.517, k * hw];
  }, true);
  for (const y of [0.242, 0.495, 0.64, 0.722]) {
    const a = Array.from({ length: 21 }, (_, i) => {
      const u = (i * 0.1 - 1) * (y > 0.6 ? 0.483 : 0.568 + (y - 0.22) * 0.218);
      return [xf(u) + 0.033, y - 0.015 * u * u, u * hw];
    });
    line(p, m.carbon, a, 0.021, 6, 20);
    if (y > 0.6) line(p, nickel, a.map(([x, y2, z]) => [x + 0.017, y2 + 0.012, z]), 6e-3, 5, 20);
  }
  for (let i = 0; i < 9; i++) box(p, nickel, 9e-3, 0.011, 1.032, nose + 0.051, 0.269 + i * 0.023, 0);
  for (let i = -9; i <= 9; i++) box(p, m.trim, 0.016, 0.21, 9e-3, nose + 0.057, 0.363, 0.053 * i);
  const fore = corners(p, s, 1), aft = corners(p, s, -1);
  fore.round(m.paint, 0.506, 0.578, 0.069, 0.014, -0.011, 0.122);
  fore.rim(m.trim, -0.958, 0.958, 35e-4, (u) => fore.point(u, 0.506 - 0.011 * smooth(0.32, 0.918, Math.abs(u)), 0.042 - 9e-3 * sq(u), -1e-3), 96);
  fore.round(m.paint, 0.16, 0.268, 0.023, 0.011, -0.012);
  fore.round(caps, 0.126, 0.195, 0.061, 0.018, -0.015);
  fore.rim(m.trim, -0.99, 0.99, 77e-4, (u) => fore.point(u, 0.142, 0.064, 0.019), 64);
  for (const sign of [-1, 1]) {
    const edge3 = sign * 0.676;
    fore.rim(caps, edge3, sign * 0.99, 36e-4, (u) => fore.point(u, 0.399 + 0.07 * smooth(0.86, 0.98, Math.abs(u)), 0.019, 3e-3), 19);
  }
  const bridge = (u, d, v) => {
    const t2 = u * 2 - 1, z = t2 * 0.479, x = xf(z / hw) + d;
    const lift = 7e-3 * Math.cos(t2 * 1.42) + 0.029 * smooth(0.42, 0.977, Math.abs(t2));
    return [x, v + lift, z];
  };
  const bend = [[7e-3, 0.719], [9e-3, 0.748], [7e-3, 0.755], [2e-3, 0.76], [-5e-3, 0.762], [-0.023, 0.763], [-0.051, 0.758], [-0.083, 0.742]];
  mesh(p, gridGeo(48, bend.length - 1, (i, j) => bridge(i / 48, bend[j][0], bend[j][1]), true), m.paint);
  line(p, caps, Array.from({ length: 33 }, (_, i) => bridge(i / 32, 0.011, 0.747)), 5e-3);
  for (const sign of [-1, 1]) {
    const corner = group(p, nose - 0.109, 0.688, 0.652 * sign);
    corner.rotation.y = -0.332 * sign;
    corner.updateMatrix();
    const mouth = [
      [0.076, 0.205, 0.067],
      [0.077, 0.216, 0.075],
      [0.073, 0.225, 0.084],
      [0.066, 0.23, 0.09],
      [0.048, 0.233, 0.094],
      [0.024, 0.236, 0.097],
      [0, 0.239, 0.099],
      [-0.04, 0.243, 0.102],
      [-0.082, 0.246, 0.103],
      [-0.127, 0.249, 0.104],
      [-0.167, 0.252, 0.105],
      [-0.197, 0.254, 0.106],
      [-0.221, 0.256, 0.107]
    ];
    const count2 = s.high ? few(72, 40) : 40;
    mesh(p, surroundGeo(count2, mouth.length, (i, j) => {
      const [d, w, h] = mouth[j];
      const [y, z2] = rimPoint2(TAU * (i % count2) / count2, w, h, 0.28, 0.32);
      const sweep = smooth(0.056, -0.056, d) * smooth(0.016, 0.077, y) * smooth(-0.12, -0.22, z2 * sign);
      const q2 = V(d, y + 2e-3 - 0.028 * sweep, z2 + 0.017 * sign * sweep).applyMatrix4(corner.matrix);
      return seat(s, q2, smooth(0.016, -0.213, d), smooth(0.034, -0.125, d));
    }, true), m.paint);
    box(corner, caps, 0.097, 0.154, 0.453, 0.0395, -3e-3, 0, 0.031);
    box(corner, nickel, 0.063, 0.149, 0.429, 0.071, 2e-3, 0, 0.018);
    box(corner, m.dark, 0.068, 0.142, 0.422, 0.0823, 2e-3, 0, 0.018);
    const n = s.high ? few(64, 36) : 32, steps2 = s.high ? few(17, 10) : 10;
    grid(corner, caps, n, 1, (u, v) => {
      const [y, z2] = rimPoint2(u * TAU, 0.208, 0.07, 0.28, 0.32);
      return [0.1 + 0.046 * v, y + 2e-3, z2];
    });
    mesh(corner, bowedLens(0.016, 0.208, 0.07, 0.28, 0.32, n, steps2), lens, 0.146, 2e-3, 0);
    for (let j = 0; j < 3; j++) {
      const z2 = (j * 0.101 - 0.106) * sign;
      cyl(corner, nickel, 0.049, 0.012, 0.118, 9e-3, z2, "x", 32);
      cyl(corner, m.dark, 0.046, 0.012, 0.119, 9e-3, z2, "x", 32);
      ring(corner, nickel, 0.046, 186e-5, 0.124, 9e-3, z2, "x", 32);
      box(corner, m.chrome, 0.011, 0.059, 0.077, 0.121, 9e-3, z2, 5e-3);
      box(corner, m.trim, 0.012, 0.054, 0.074, 0.122, 9e-3, z2, 4e-3);
      mesh(corner, bowedLens(9e-3, 0.034, 0.024, 0.43, 0.44, s.high ? 36 : 24, s.high ? 8 : 5), m.optic, 0.1288, 9e-3, z2);
      box(corner, m.chrome, 4e-3, 22e-4, 0.068, 0.137, 9e-3, z2, 11e-4);
    }
    box(corner, m.white, 0.011, 9e-3, 0.337, 0.131, -0.051, -0.016 * sign, 4e-3);
    box(corner, m.white, 0.012, 0.091, 0.013, 0.131, -0.011, 0.15 * sign, 4e-3);
    box(corner, m.amber, 0.023, 0.073, 0.015, 0.123, 3e-3, 0.188 * sign, 6e-3);
    for (let j = 0; j < 6; j++) box(corner, nickel, 5e-3, 166e-5, 0.019, 0.134, 0.026 - j * 9e-3, 0.188 * sign);
    batch(corner);
    const fog2 = group(p, nose - 0.058, 0.352, sign * 0.702);
    fog2.rotation.y = -0.388 * sign;
    box(fog2, m.paint, 0.186, 0.266, 0.298, -0.05, -0.019, 0, 0.055);
    box(fog2, m.dark, 0.063, 0.238, 0.265, 0.023, 0, 0, 0.031);
    box(fog2, caps, 0.024, 0.173, 0.222, 0.061, 0, 0, 0.011);
    ring(fog2, nickel, 0.068, 0.012, 0.079, 0, sign * 0.026, "x", 17);
    cyl(fog2, m.dark, 0.055, 0.032, 0.068, 0, sign * 0.026, "x", 24);
    sphere(fog2, m.amber, 0.016, 0.048, 0.048, 0.086, 0, sign * 0.026, 14);
    for (const x of [-1, 1]) box(fog2, m.trim, 0.022, 0.187, 0.014, 0.079, 0, x * 0.106);
    batch(fog2);
    for (const cx of s.wheels) {
      const flare = (u, v) => {
        const t2 = u * Math.PI, x = cx + Math.cos(t2) * s.arch, q2 = s.section(x);
        return [x + Math.cos(t2) * v * 0.038, q2.arch + 0.052 * v * Math.sin(t2), sign * (q2.width + 0.023 - 0.014 * v)];
      };
      grid(p, m.paint, 36, 2, flare, sign > 0);
      line(p, caps, Array.from({ length: 40 }, (_, i) => flare(i / 39, 0)), 8e-3);
      for (const side2 of [-1, 1]) {
        const ix = cx + side2 * s.arch;
        line(p, caps, [s.side(ix + 0.016 * side2, 0.154, sign, 8e-3), flare(side2 < 0 ? 1 : 0, 0)], 8e-3);
      }
    }
    const from = tail2 + 0.04, z = 0.568 * sign;
    box(p, caps, 0.138, 0.214, 0.508, from, 0.736, z, 0.042);
    box(p, m.red, 0.107, 0.185, 0.47, tail2 - 1e-3, 0.747, z, 0.032);
    box(p, m.rubber, 0.025, 0.113, 0.428, tail2 - 0.053, 0.741, z, 0.012);
    for (const y of [0.681, 0.737, 0.793]) {
      box(p, m.brake, 0.028, 0.018, 0.391, tail2 - 0.063, y, z, 8e-3);
      for (const j of [-1, 1]) box(p, m.red, 0.011, 0.036, 8e-3, tail2 - 0.082, y, z + 0.074 * j);
    }
    box(p, m.brake, 0.024, 0.126, 0.018, tail2 - 0.069, 0.737, z + sign * 0.202, 8e-3);
    box(p, m.reverse, 0.033, 0.046, 0.113, tail2 - 0.026, 0.588, z + sign * 0.073, 0.013);
    box(p, m.amber, 0.029, 0.037, 0.092, tail2 - 0.03, 0.586, z - sign * 0.051, 0.011);
    box(p, m.rubber, 0.021, 0.066, 0.271, tail2 - 0.016, 0.589, z + sign * 0.014, 0.01);
    box(p, m.rubber, 0.157, 0.143, 0.339, tail2 + 4e-3, 0.223, sign * 0.621, 0.056);
    box(p, m.trim, 0.157, 0.13, 0.329, tail2, 0.22, sign * 0.621, 0.045);
    box(p, m.dark, 0.044, 0.113, 0.308, tail2 - 0.058, 0.22, sign * 0.621, 0.021);
    if (s.high) {
      const seam = Array.from({ length: 26 }, (_, i) => {
        const u = i / 25, x = tail2 + 0.036 + 0.583 * u, z2 = (0.498 + 0.086 * u) * sign;
        return s.surface(x, z2, 39e-4);
      });
      line(p, m.rubber, seam, 4e-3);
      const join = Array.from({ length: 18 }, (_, i) => s.side(lerp(tail2 + 0.32, tail2 + 0.432, i / 17), 0.571 - 0.439 * (i / 17) ** 2, sign, 3e-3));
      line(p, m.rubber, join, 35e-4);
    }
    grid(p, m.paint, 5, 5, (u, v) => [tail2 + 5e-3 + (0.193 - 0.045 * v) * u + 0.048 * v, 0.903 + 0.191 * v, sign * (0.693 - 0.026 * v)], sign === 1);
    box(p, m.carbon, 0.166, 0.238, 0.024, tail2 + 0.085, 0.962, sign * 0.68, 8e-3).rotation.z = -0.1;
  }
  for (const under of [0, 6e-3]) grid(p, m.paint, 28, 12, (u, v) => {
    const z = 2 * u - 1, arch = 0.062 * Math.pow(Math.abs(z), 3);
    return [tail2 + 0.01 + v * 0.198 - arch, 1.083 - 0.028 * v + arch * 0.694 - under * Math.sin(Math.PI * v), hw * 0.871 * z];
  }, under > 0);
  line(p, m.paint, Array.from({ length: 23 }, (_, i) => {
    const z = i / 11 - 1, a = 0.062 * Math.abs(z) ** 3;
    return [tail2 + 0.014 - a, 1.075 + a * 0.694, z * 0.87 * hw];
  }), 0.018, 8, 24);
  box(p, m.stop, 0.022, 0.018, 0.37, tail2 - 6e-3, 1.073, 0, 8e-3);
  const valance = (u, y, d, f) => {
    const k = Math.abs(u);
    const vent2 = smooth(0.283, 0.347, k) * smooth(0.692, 0.584, k);
    return aft.point(u, y + vent2 * 0.061 * smooth(0.29, 0.23, y) + 7e-3 * k, d - 0.021 * vent2 - 0.013 * sq(k), f);
  };
  aft.draw(m.carbon, [
    [0.144, -0.066, -0.041],
    [0.109, 0.022, 0.011],
    [0.128, 0.059, 0.015],
    [0.151, 0.068, 0.013],
    [0.23, 0.066, 0.015],
    [0.264, 0.064, 0.014],
    [0.307, 0.055, 0.017],
    [0.335, 0.05, 0.011],
    [0.328, 1e-3, -0.018]
  ], valance);
  for (let i = -2; i <= 2; i++) {
    const z = i * 0.154;
    box(p, caps, 0.222, 0.069, 0.016, tail2, 0.134, z, 7e-3).rotation.z = 0.116;
  }
  const press = (u, y, d, f) => {
    const k = Math.abs(u);
    const pocket2 = smooth(0.298, 0.175, k) * smooth(0.306, 0.35, y) * smooth(0.537, 0.498, y);
    const corner = smooth(0.2, 0.504, k) * smooth(0.749, 0.544, k);
    return aft.point(u, y + 9e-3 * corner - 0.024 * smooth(0.663, 1, k), d + 0.013 * corner - 0.048 * pocket2 - 0.016 * sq(k), f);
  };
  aft.draw(m.paint, [
    [0.271, -0.034, -0.028],
    [0.276, 0.057, 0.01],
    [0.28, 0.081, 0.018],
    [0.291, 0.09, 0.024],
    [0.319, 0.094, 0.023],
    [0.343, 0.092, 0.018],
    [0.362, 0.089, 0.014],
    [0.392, 0.086, 0.013],
    [0.452, 0.082, 0.015],
    [0.489, 0.082, 0.014],
    [0.513, 0.084, 0.014],
    [0.535, 0.07, 8e-3],
    [0.54, 0.046, 6e-3],
    [0.549, 0.034, 1e-3],
    [0.55, -0.011, -0.017]
  ], press);
  aft.rim(caps, -0.993, 0.993, 41e-4, (u) => press(u, 0.537, 0.07, 0.012), 74);
  aft.rim(m.trim, -0.973, 0.973, 55e-4, (u) => press(u, 0.293, 0.091, 0.023), 72);
  for (const sign of [-1, 1]) {
    const a = sign * 0.42, h = sign * 0.555;
    aft.rim(caps, a, h, 0.018, (u) => press(u, 0.39, 0.088, 0.019), 15);
    aft.rim(m.red, a, h, 0.011, (u) => press(u, 0.39, 0.102, 0.021), 15);
    line(p, caps, [
      [tail2 - 0.01, 0.84, sign * 0.299],
      [tail2 - 0.025, 0.696, sign * 0.291],
      [tail2 - 0.027, 0.587, sign * 0.277],
      [tail2 - 0.04, 0.553, sign * 0.205],
      [tail2 - 0.038, 0.549, 0]
    ], 38e-4, 5, 24);
    for (let i = 0; i < 3; i++) {
      const x = tail2 + 0.181 + i * 0.044;
      const path2 = Array.from({ length: 9 }, (_, j) => s.side(x + 0.015 * j / 8, 0.697 - 0.112 * j / 8, sign, 5e-3));
      line(p, caps, path2, 7e-3, 6, 9);
    }
  }
  box(p, m.dark, 0.038, 0.154, 0.45, tail2 - 0.047, 0.424, 0, 0.016);
  box(p, m.chrome, 0.012, 0.015, 0.403, tail2 - 0.018, 0.818, 0, 4e-3);
  badging(p, s, 0.424, 0.069);
  for (const [x, y] of [[nose + 0.066, 0.63], [tail2 - 0.025, 0.74]]) {
    cyl(p, caps, 0.045, 0.023, x, y, 0, "x", 18);
    ring(p, nickel, 0.046, 4e-3, x + (x > 0 ? 0.02 : -0.018), y, 0, "x", 20);
    box(p, m.chrome, 0.045, 9e-3, 0.067, x, y, 0).rotation.x = -0.49;
  }
}


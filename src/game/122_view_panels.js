// src/view/panels.ts
const T48=__webgpu;
function endSurface(p, s, direction) {
  const { hw, tail: tail2, nose, m } = s;
  const dir3 = direction > 0 ? 1 : -1, x = dir3 === 1 ? nose : tail2;
  const width = s.section(x).width / hw;
  const contour = Array.from({ length: 75 }, (_, i) => {
    const z = i / 75 * 0.97;
    if (z < width - 0.05) return 0;
    let back = 0;
    for (; back < 0.845; back += 8e-3) if (s.section(x - dir3 * back).width / hw > z + 0.016) break;
    return Math.min(0.85, Math.max(0, back));
  });
  const coord = (u, y, out = 0.022) => {
    const a = clamp(Math.abs(u) / 0.97, 0, 0.975) * 75, i = Math.floor(a);
    const depth = lerp(contour[i], contour[i + 1], a - i);
    return [x + dir3 * (out - depth), y, hw * u];
  };
  const face4 = (mat7, points, h = 0.026, lip2, r = 8e-3) => {
    const a = points.map(([u, y]) => coord(u, y, h));
    if (lip2) {
      const edge3 = mould(p, lip2, a, r).geometry;
      const { path: path2, tubularSegments } = edge3.parameters;
      const data = path2.getSpacedPoints(tubularSegments).slice(0, -1);
      panel3(p, mat7, data.map((v) => v.toArray()), 0, 3, dir3);
    } else panel3(p, mat7, a, 0.195, 3, dir3);
  };
  const pipe = (mat7, points, r = 45e-4, h = 0.029) => line(p, mat7, points.map(([u, y]) => coord(u, y, h)), r, 6, Math.max(16, points.length * 4));
  const strip2 = (mat7, from, to, lower2, upper3, offset = 0.026) => {
    const f = (u, v) => coord(lerp(from, to, u), lerp(lower2(u), upper3(u), v), offset);
    grid(p, mat7, s.high ? 32 : 12, 2, f, (to - from) * dir3 > 0);
  };
  const band2 = (material, low, high, ext, offset, sag2 = 0) => {
    const segments = s.high ? few(53, 32) : 23;
    const path2 = [[-0.163, high - 7e-3], [-0.026, high], [offset - 0.017, high], [offset - 3e-3, high - 8e-3], [offset, high - 0.021], [offset, low + 0.022], [offset - 5e-3, low + 6e-3], [offset - 0.016, low], [-0.176, low + 2e-3]];
    mesh(p, gridGeo(segments, path2.length - 1, (i, j) => {
      const u = ext * (2 * i / segments - 1), [h, y] = path2[j];
      return coord(u, y + sag2 * (u / ext) ** 2, h - 0.016 * sq(u));
    }, dir3 < 0), material);
  };
  return { coord, face: face4, pipe, strip: strip2, band: band2 };
}
function emblem(p, m, x, y, r = 0.04) {
  cyl(p, m.chrome, r, 0.014, x, y, 0, "x", 28);
  cyl(p, m.dark, r * 0.8, 0.016, x, y, 0, "x", 28);
  box(p, m.chrome, 0.018, r * 0.226, r * 1.292, x, y, 0, 2e-3).rotation.x = -0.57;
}
function grille(p, s, x, y, w, h, n = 12) {
  const m = s.m;
  for (let j = -n; j <= n; j++) {
    const z = j / n * w * 0.49;
    box(p, m.trim, 0.012, h * (0.986 - 0.156 * sq(j / n)), 7e-3, x, y, z);
  }
  for (let i = 0; i < 7; i++) {
    box(p, m.trim, 9e-3, 5e-3, w * (0.99 - 0.04 * sq((i - 3) / 3)), x + 5e-3, y + h * 0.144 * (i - 3), 0);
  }
}
function reflector2(p, m, x, y, z, r, reflector4 = m.white) {
  const n = 24;
  cyl(p, m.chrome, r, 0.038, x, y, z, "x", n);
  cyl(p, m.trim, r * 0.891, 0.043, x, y, z, "x", n);
  ring(p, m.chrome, r * 0.764, r * 0.091, x + 0.021, y, z, "x", n);
  if (reflector4 === m.white) objective(p, m.optic, x + 0.022, y, z, r * 0.674, 0.015);
  else sphere(p, reflector4, 0.016, r * 0.659, r * 0.661, x + 0.025, y, z, 18);
}
function lip(p, s, material, width, depth, y, offset = 0, sign = 1) {
  const { hw, tail: tail2, nose } = s;
  const def = (u, v) => {
    const a = (u - 0.5) * 2;
    return [(sign > 0 ? nose : tail2) + sign * (depth - 0.273 * sq(a) - 0.39 * v), y + offset * sq(a) - 4e-3 * v, a * hw * width];
  };
  grid(p, material, 32, 2, def, sign < 0);
  grid(p, material, 32, 2, (u, v) => {
    const a = def(u, 0);
    a[1] -= 0.029 * v;
    return a;
  }, sign < 0);
}
function cowlLamp(p, s, light4, sign) {
  const finish = s.m, hi = s.high;
  const profiles2 = [
    [0.086, 0.157, 0.058],
    [0.107, 0.164, 0.069],
    [0.109, 0.173, 0.078],
    [0.105, 0.178, 0.083],
    [0.098, 0.18, 0.086],
    [0.096, 0.184, 0.09],
    [0.089, 0.188, 0.094],
    [0.075, 0.194, 0.098],
    [0.04, 0.204, 0.109],
    [2e-3, 0.209, 0.124],
    [-0.069, 0.219, 0.146],
    [-0.184, 0.241, 0.165],
    [-0.242, 0.252, 0.186]
  ];
  const n = hi ? 56 : 24, q2 = (x, p2) => Math.sign(x) * Math.abs(x) ** p2;
  light4.updateMatrix();
  const skin2 = (i, j) => {
    const a = TAU * i / n, u = q2(Math.cos(a), 0.64), v = q2(Math.sin(a), 0.72);
    const [depth, w, h] = profiles2[j];
    const pos = V(depth, h * v + 3e-3, sign * w * u).applyMatrix4(light4.matrix);
    const t2 = smooth(7.2, 12, j);
    pos.lerp(V(s.nose - 0.318, 0.587 + 0.168 * v + 0.021 * u, sign * (0.555 + 0.225 * u)), t2);
    return [pos.x, pos.y, pos.z];
  };
  mesh(p, gridGeo(n, 4, skin2, sign < 0), finish.dark);
  mesh(p, gridGeo(n, 8, (i, j) => skin2(i, j + 4), sign < 0), finish.paint);
}
function hatch(p, s) {
  const { m, hw, nose, tail: tail2, d } = s;
  const f = endSurface(p, s, 1), b = endSurface(p, s, -1);
  const front = corners(p, s, 1), rear = corners(p, s, -1);
  front.round(m.paint, 0.144, 0.242, 0.048, 0.012, 6e-3);
  front.round(m.rubber, 0.128, 0.154, 0.053, 0.013, 4e-3);
  f.face(m.dark, [[-0.449, 0.501], [0.449, 0.501], [0.521, 0.247], [0.47, 0.214], [-0.475, 0.214], [-0.521, 0.247]], 0.071, m.trim, 0.012);
  grille(p, s, nose + 0.079, 0.351, 0.782, 0.246);
  f.face(m.trim, [[-0.519, 0.591], [-0.31, 0.59], [0, 0.583], [0.31, 0.59], [0.519, 0.591], [0.524, 0.582], [0.467, 0.519], [0.45, 0.511], [0, 0.511], [-0.45, 0.511], [-0.467, 0.519], [-0.524, 0.582]], 0.034, m.dark, 5e-3);
  f.pipe(m.chrome, [[-0.519, 0.582], [-0.256, 0.578], [0, 0.566], [0.256, 0.578], [0.519, 0.582]], 6e-3, 0.051);
  emblem(p, m, nose + 0.059, 0.556, 0.047);
  const [cowl, a, roof, base2, height3] = d.glass;
  const lamp = mat(2308424, 0.132, 0.48);
  const coverGlass = new T48.MeshPhysicalNodeMaterial({ color: 10597822, metalness: 0.287, roughness: 0.076, clearcoat: 1, opacity: 0.196, transparent: true, depthWrite: false });
  for (const sign of [-1, 1]) {
    const light4 = group(p, nose - 0.129, 0.644, hw * 0.686 * sign);
    light4.rotation.y = -sign * 0.604;
    light4.rotation.x = -sign * 0.205;
    cowlLamp(p, s, light4, sign);
    box(light4, m.dark, 0.064, 0.15, 0.343, 0.063, 4e-3, 0, 0.029);
    box(light4, m.chrome, 0.124, 0.143, 0.341, 0.043, 0, 0, 0.059);
    box(light4, lamp, 0.12, 0.132, 0.324, 0.051, 2e-3, 0, 0.054);
    mesh(light4, bowedLens(0.017, 0.171, 0.077, 0.64, 0.72, s.high ? few(56, 32) : 24, s.high ? few(11, 7) : 6), lamp, 0.102, 3e-3, 0);
    reflector2(light4, m, 0.109, -4e-3, sign * 0.046, 0.056);
    reflector2(light4, m, 0.109, -8e-3, -sign * 0.062, 0.038, m.chrome);
    box(light4, m.white, 0.012, 0.012, 0.252, 0.123, 0.049, 0, 5e-3);
    mesh(light4, bowedLens(0.059, 0.173, 0.078, 0.64, 0.72, s.high ? few(56, 32) : 24, s.high ? few(17, 10) : 9), coverGlass, 0.109, 3e-3, 0);
    box(light4, m.amber, 0.014, 0.048, 0.019, 0.113, 2e-3, sign * 0.135, 8e-3);
    batch(light4, true);
    const slot3 = (u, v, out) => {
      const b2 = 0.622 - 0.033 * v + 9e-3 * sq(2 * v - 1);
      const z = lerp(b2, 0.834 - 0.037 * v - 0.02 * sq(2 * v - 1), u);
      return f.coord(z * sign, 0.253 + 0.171 * v + 0.033 * u + 7e-3 * Math.sin(Math.PI * u), out);
    };
    const aperture = [];
    for (const side2 of [0, 1]) {
      const j = side2 ? 1 : -1;
      for (let i = 0; i < 13; i++) aperture.push(slot3(side2 - j * i / 13, side2, 0.066));
      for (let i = 0; i < 10; i++) aperture.push(slot3(1 - side2, side2 - j * i / 10, 0.066));
    }
    mesh(p, gridGeo(aperture.length, 2, (i, j) => {
      const [x, y, z] = aperture[i % aperture.length], a2 = j / 2;
      return [x - 0.153 * a2, y + 0.036 * (y < 0.33 ? 1 : -1) * a2, z * (1 - 0.11 * a2)];
    }, sign < 0), m.rubber);
    grid(p, m.dark, 13, 9, (u, v) => slot3(u, v, 0.064), sign > 0);
    mould(p, m.trim, aperture, 8e-3);
    for (let j = 0; j < 3; j++) line(p, m.trim, Array.from({ length: 12 }, (_, i) => slot3(i / 11, 0.173 + j * 0.182, 0.07)), 71e-4, 6, 12);
    line(p, m.white, Array.from({ length: 12 }, (_, i) => slot3(0.074 + 0.071 * i, 0.832 - 0.063 * sq(2 * i / 11 - 1), 0.076)), 9e-3, 7, 14);
    if (s.high) {
      const seam = Array.from({ length: 27 }, (_, i) => {
        const k = i / 26, x = lerp(nose - 0.179, nose - 0.378, k);
        return s.side(x, 0.472 + 0.019 * k + 0.118 * k ** 4, sign, 3e-3);
      });
      line(p, m.rubber, [slot3(0.982, 1, 0.062), ...seam], 365e-5, 5, 27);
    }
    const shoulder2 = group(p, tail2 + 0.029, 0.959, 0.697 * sign * hw);
    shoulder2.rotation.z = -0.277;
    shoulder2.rotation.y = sign * 0.251;
    box(shoulder2, m.rubber, 0.145, 0.537, 0.162, 0.012, 6e-3, 0, 0.073);
    box(shoulder2, m.red, 0.108, 0.51, 0.134, -0.021, 0.012, 0, 0.048);
    for (let i = 0; i < 6; i++) {
      const y = -0.157 + i * 0.067;
      box(shoulder2, i === 1 ? m.amber : i === 0 ? m.reverse : m.brake, 0.015, 0.032, 0.097, -0.076, y, 0, 9e-3);
      box(shoulder2, m.chrome, 4e-3, 6e-3, 0.089, -0.079, y - 0.023, 0, 1e-3);
    }
    box(shoulder2, m.brake, 0.022, 0.361, 0.014, -0.066, 0.044, sign * 0.052, 6e-3);
    batch(shoulder2, true);
    b.pipe(m.trim, [[0.567 * sign, 0.949], [0.581 * sign, 0.69], [0.518 * sign, 0.603], [0.277 * sign, 0.596], [0, 0.596]], 38e-4, 0.022);
    b.face(m.red, [[0.622 * sign, 0.297], [0.819 * sign, 0.325], [0.831 * sign, 0.274], [0.631 * sign, 0.255]], 0.074, m.dark, 7e-3);
    for (const ax of d.axles) {
      const points = Array.from({ length: 34 }, (_, i) => {
        const x = ax + s.arch * Math.cos(i * Math.PI / 33);
        const q2 = s.section(x), [h, r] = q2.ring.at(-3);
        return [x, h - 9e-3, sign * q2.width * r];
      });
      line(p, m.dark, points, 0.0115, 5, 36);
    }
    line(p, m.trim, Array.from({ length: 24 }, (_, i) => s.side(lerp(-0.832, 0.778, i / 23), 0.25, sign, 5e-3)), 0.012);
  }
  const sculpt = (u, y, d2, f2) => {
    const t2 = Math.abs(u);
    const corner = smooth(0.29, 0.762, t2);
    const rise2 = 0.028 * corner - 0.045 * smooth(0.74, 1, t2);
    return rear.point(u, y + rise2, d2 - 0.013 * t2 * t2, f2);
  };
  rear.draw(m.trim, [
    [0.152, -0.046, -0.018],
    [0.144, 0.03, 1e-3],
    [0.161, 0.056, 0.012],
    [0.229, 0.062, 0.015],
    [0.302, 0.063, 0.017],
    [0.339, 0.062, 0.016],
    [0.349, 0.056, 0.014],
    [0.358, 0.044, 0.01],
    [0.35, -0.014, -0.029]
  ], sculpt);
  rear.draw(m.paint, [
    [0.331, -0.027, -0.018],
    [0.348, 0.047, 0.014],
    [0.353, 0.056, 0.018],
    [0.359, 0.057, 0.018],
    [0.404, 0.061, 0.019],
    [0.473, 0.058, 0.021],
    [0.538, 0.056, 0.019],
    [0.555, 0.052, 0.016],
    [0.565, 0.031, 9e-3],
    [0.57, -0.014, -9e-3]
  ], sculpt);
  rear.rim(m.rubber, -0.998, 0.998, 0.0112, (u) => sculpt(u, 0.495, 0.061, 0.022), 68);
  for (const sign of [-1, 1]) {
    rear.rim(m.rubber, 0.633 * sign, 0.998 * sign, 35e-4, (u) => sculpt(u, 0.565, 0.032, 0.011), 24);
  }
  rear.rim(m.carbon, -0.45, 0.45, 56e-4, (u) => sculpt(u, 0.192, 0.06, 9e-3), 28);
  for (const x of [-1, 0, 1]) {
    const z = x * 0.287;
    box(p, m.carbon, 0.102, 0.021, 0.014, tail2 - 0.027, 0.161, z, 6e-3).rotation.z = 0.086;
  }
  badging(p, s, 0.723, 0.042);
  box(p, m.trim, 0.024, 0.148, 0.449, tail2 - 0.026, 0.722, 0, 0.012);
  emblem(p, m, tail2 - 0.036, 0.884, 0.038);
  const spoiler = group(p, roof - 0.085, height3 - 0.012, 0);
  spoiler.rotation.z = 0.045;
  box(spoiler, m.rubber, 0.321, 0.047, d.width * 0.75, 0, 0, 0, 0.026);
  box(spoiler, m.paint, 0.336, 0.037, d.width * 0.767, -0.036, 0.024, 0, 0.013);
  box(spoiler, m.stop, 0.02, 0.019, 0.434, -0.172, -0.017, 0, 8e-3);
  batch(spoiler);
  for (let i = 0; i < 5; i++) {
    const q2 = i / 4, t2 = lerp(1.09, 1.341, q2);
    const v = -(1.769 - q2 * 0.254);
    line(p, m.trim, [[v + 0.041, t2 - 0.016, -0.465], [v, t2, 0], [v + 0.041, t2 - 0.016, 0.465]], 16e-4, 4, 12);
  }
  rod(p, m.dark, [base2 + 0.044, 1.068, -0.21], [base2 + 0.14, 1.154, 0.418], 9e-3);
  box(p, m.dark, 0.037, 0.024, 0.405, base2 + 0.098, 1.133, 0.231, 7e-3).rotation.x = -0.064;
}
function vintage(p, s) {
  const { d, hw, nose, tail: tail2, m, high } = s;
  const f = endSurface(p, s, 1), b = endSurface(p, s, -1);
  const oval = (rx, ry, y, depth, t2) => [nose + depth - 0.018 * sq(Math.sin(t2)), y + ry * Math.cos(t2), rx * Math.sin(t2)];
  const contour = (rx, ry, y, depth) => Array.from({ length: 51 }, (_, i) => oval(rx, ry, y, depth, i / 51 * TAU));
  const edge3 = contour(0.395, 0.136, 0.397, 0.047);
  panel3(p, m.dark, edge3);
  mould(p, m.chrome, edge3, 0.016);
  mould(p, m.trim, contour(0.372, 0.116, 0.397, 0.057), 6e-3);
  const count2 = high ? 14 : 8;
  for (let i = -count2; i <= count2; i++) {
    const u = i / (count2 + 0.68);
    const x = nose + 0.053 - 0.016 * sq(u);
    box(p, i % 2 ? m.chrome : m.trim, 0.011, 0.222 * Math.sqrt(1 - u * u), 9e-3, x, 0.397, u * 0.369);
  }
  for (let i = -3; i <= 3; i++) {
    const y = 0.395 + i * 0.033, r = 0.377 * Math.sqrt(1 - sq(i / 3.41));
    line(p, m.chrome, [[nose + 0.043, y, -r], [nose + 0.057, y, 0], [nose + 0.043, y, r]], 36e-4, 5, 18);
  }
  const front = corners(p, s, 1), aft = corners(p, s, -1);
  front.round(m.chrome, 0.197, 0.246, 0.077, 0.031, 0.012);
  front.round(m.rubber, 0.194, 0.208, 0.08, 0.033, 0.012);
  aft.round(m.chrome, 0.218, 0.284, 0.082, 0.037, 0.018);
  aft.round(m.trim, 0.232, 0.251, 0.091, 0.043, 0.019);
  line(p, m.chrome, Array.from({ length: 37 }, (_, i) => s.surface(0.619 + 1.218 * i / 36, 0, 53e-4)), 45e-4);
  const cover = new T48.MeshPhysicalNodeMaterial({ color: 13623014, metalness: 0.19, roughness: 0.183, transparent: true, opacity: 0.243, depthWrite: false, clearcoat: 1 });
  for (const sign of [-1, 1]) {
    const z = sign * 0.527;
    const housing2 = group(p, nose - 0.127, 0.697, z);
    housing2.rotation.y = -sign * 0.135;
    housing2.rotation.z = 0.222;
    const rim3 = [[-0.414, 1e-3], [-0.388, 0.058], [-0.333, 0.109], [-0.252, 0.146], [-0.13, 0.151], [-0.018, 0.148], [0.051, 0.131], [0.061, 0.119]];
    grid(housing2, m.paint, rim3.length - 1, 42, (u, v) => {
      const [x, r] = rim3[Math.round(u * (rim3.length - 1))];
      return [x, 0.028 * -x + Math.cos(v * TAU) * r, Math.sin(v * TAU) * r];
    }, true);
    cyl(housing2, m.chrome, 0.125, 0.038, 0.056, 0, 0, "x", 40);
    cyl(housing2, m.dark, 0.111, 0.04, 0.059, 0, 0, "x", 40);
    ring(housing2, m.chrome, 0.112, 0.012, 0.074, 0, 0, "x", 36);
    ring(housing2, m.chrome, 0.092, 0.01, 0.071, 0, 0, "x", 36);
    objective(housing2, m.optic, 0.0793, 0, 0, 0.086, 0.021, high ? few(56, 32) : 28);
    mesh(housing2, pressedLens(high), cover, 0.091, 0, 0);
    batch(housing2, true);
    const lamp = group(p, nose - 0.011, 0.39, sign * 0.485);
    lamp.rotation.y = -sign * 0.253;
    reflector2(lamp, m, 0, 0, 0, 0.05, m.amber);
    batch(lamp);
    box(p, m.chrome, 0.109, 0.142, 0.041, nose + 0.075, 0.249, 0.316 * sign, 0.021).rotation.z = 0.182;
    box(p, m.rubber, 0.055, 0.127, 0.031, nose + 0.112, 0.243, 0.316 * sign, 0.015).rotation.z = 0.182;
    box(p, m.chrome, 0.109, 0.142, 0.052, tail2 - 0.077, 0.276, 0.274 * sign, 0.022).rotation.z = -0.181;
    box(p, m.rubber, 0.055, 0.13, 0.037, tail2 - 0.118, 0.27, 0.274 * sign, 0.014).rotation.z = -0.181;
    const bezel = group(p, tail2 + 0.033, 0.545, 0.519 * sign);
    bezel.rotation.y = sign * 0.174;
    box(bezel, m.chrome, 0.155, 0.291, 0.164, 0, 0, 0, 0.067);
    box(bezel, m.rubber, 0.126, 0.266, 0.143, -0.027, 0, 0, 0.062);
    for (let j = 0; j < 2; j++) {
      const y = 0.065 - 0.123 * j;
      cyl(bezel, m.chrome, 0.061, 0.049, -0.09, y, 0, "x");
      cyl(bezel, j ? m.amber : m.red, 0.054, 0.027, -0.109, y, 0, "x");
      if (!j) ring(bezel, m.brake, 0.045, 8e-3, -0.126, y, 0, "x", 24);
      sphere(bezel, j ? m.amber : m.stop, 0.018, 0.033, 0.033, -0.119, y, 0);
    }
    batch(bezel, true);
    line(p, m.chrome, Array.from({ length: 48 }, (_, i) => {
      const x = lerp(-1.801, 1.738, i / 47);
      const a = s.section(x);
      return s.side(x, a.shoulder - 0.084, sign, 4e-3);
    }), 76e-4, 6, 52);
    for (const axle of d.axles) {
      line(p, m.chrome, Array.from({ length: 35 }, (_, i) => {
        const x = axle + Math.cos(Math.PI * i / 34) * s.arch, a = s.section(x);
        return [x, a.arch + 7e-3, sign * a.width * (0.989 + a.flare)];
      }), 64e-4, 6, 40);
    }
    for (let j = 0; j < 4; j++) {
      const x = 0.579 - 0.045 * j;
      line(p, m.trim, [s.side(x, 0.642, sign, 5e-3), s.side(x - 0.016, 0.58, sign, 4e-3), s.side(x - 0.037, 0.513, sign, 4e-3)], 8e-3);
    }
    line(p, m.chrome, [s.side(-0.668, 0.273, sign, 5e-3), s.side(0.112, 0.268, sign, 5e-3), s.side(0.734, 0.272, sign, 4e-3)], 0.012);
    box(p, m.chrome, 0.016, 0.041, 0.11, tail2 - 0.021, 0.362, sign * 0.323, 0.011);
    box(p, m.reverse, 0.018, 0.028, 0.09, tail2 - 0.031, 0.362, sign * 0.323, 8e-3);
  }
  b.pipe(m.chrome, [[-0.536, 0.492], [-0.402, 0.468], [0, 0.471], [0.402, 0.468], [0.536, 0.492]], 9e-3, 0.022);
  for (let j = 0; j < 5; j++) {
    const x = -1.617 - 0.035 * j;
    line(p, m.trim, Array.from({ length: 17 }, (_, i) => s.surface(x, (i - 8) * 0.042, 5e-3)), 45e-4, 4, 18);
  }
  badging(p, s, 0.385, 0.046);
  box(p, m.chrome, 0.041, 0.14, 0.436, tail2 - 0.019, 0.385, 0, 0.024);
  emblem(p, m, tail2 - 0.039, 0.558, 0.043);
  emblem(p, m, nose + 0.067, 0.405, 0.033);
}


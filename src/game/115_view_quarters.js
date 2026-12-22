// src/view/quarters.ts
const T44=__webgpu;
function closures(p, s, sign) {
  const { m, high, e: e2, arch, front, rear } = s;
  const hatch2 = e2.model === "leto", turbo = e2.model === "brina";
  const mi = e2.model === "miro", v8 = e2.model === "vela";
  const fit = (x3, y2, h) => s.side(x3, Math.min(s.section(x3).shoulder - 0.024, y2), sign, h);
  const handle = (x3, y2, width = 0.164) => {
    const chrome = mi || hatch2;
    const lever = (u, v, h) => {
      const q2 = 2 * u - 1, t2 = v * TAU;
      const scale2 = 0.46 + 0.54 * smooth(1, 0.78, Math.abs(q2));
      return fit(
        x3 + q2 * width * 0.5,
        y2 + scale2 * 0.012 * Math.cos(t2),
        h + scale2 * 0.014 * Math.sin(t2) + 0.014 * (1 - q2 * q2)
      );
    };
    grid(p, chrome ? m.chrome : m.trim, high ? 16 : 7, high ? 10 : 6, (u, v) => lever(u, v, 2e-3), sign > 0);
    for (const edge3 of [0, 1]) grid(p, m.trim, high ? 10 : 6, 1, (u, k) => {
      const a = lever(edge3, u, 2e-3);
      return k ? [a[0], a[1], a[2] - sign * 0.021] : a;
    }, edge3 > 0);
    if (!high) return;
    const well = (q2, r, a, b, h) => {
      const t2 = q2 * TAU;
      return fit(x3 + a * r * Math.cos(t2), y2 - 2e-3 + b * r * Math.sin(t2), h);
    };
    if (!mi) {
      grid(p, m.trim, 22, 3, (q2, r) => well(q2, r, 0.078, 0.021, 4e-3), sign > 0);
      grid(p, m.paint, 22, 2, (q2, r) => well(q2, r, 0.074, 0.018, 5e-3), sign > 0);
    } else {
      const a = fit(x3 - 0.044, y2 - 0.032, 6e-3);
      cyl(p, m.chrome, 0.012, 0.013, ...a, "z", 14);
      cyl(p, m.dark, 8e-3, 0.016, ...a, "z", 12);
    }
  };
  if (hatch2) {
    handle(-0.194, 0.787, 0.146);
    handle(-0.801, 0.801, 0.146);
  } else if (turbo) {
    handle(-0.155, 0.752);
    handle(-0.765, 0.758);
  } else if (mi) handle(-0.484, 0.719, 0.149);
  else if (v8) handle(-0.48, 0.652, 0.131);
  else handle(-0.568, 0.706, 0.162);
  if (!high) return;
  const seam = (points, r = 361e-5) => {
    const a = new T44.CatmullRomCurve3(points.map(([x3, y2]) => V(x3, y2, 0)));
    const n = 7 * points.length;
    const path2 = a.getPoints(n).map(({ x: x3, y: y2 }) => fit(x3, y2, 26e-4));
    line(p, mi ? m.chrome : m.rubber, path2, r, 5, n);
  };
  const x1 = rear + arch + 0.087, x2 = front - arch - (e2.model === "sera" ? 0.168 : 0.097);
  const top3 = hatch2 ? [[-1.162, 0.945], [-1.019, 0.918], [-0.926, 0.84], [-0.887, 0.72], [x1 - 0.038, 0.61]] : turbo ? [[-1.042, 0.89], [-0.968, 0.848], [-0.908, 0.718], [x1 - 0.029, 0.55]] : [[x1 + 0.066, 0.85], [x1 + 0.043, 0.632]];
  seam([...top3, [x1, 0.383], [x1 + 0.035, 0.245], [x1 + 0.153, 0.207], [x2 - 0.105, 0.207], [x2 - 0.026, 0.237], [x2, 0.312], [x2 + 0.02, 0.565], [x2, 0.722], [x2 - 0.06, 0.881]]);
  if (hatch2 || turbo) {
    const pillar = hatch2 ? -0.323 : -0.292;
    seam([[pillar, 0.888], [pillar - 0.011, 0.656], [pillar - 0.027, 0.436], [pillar - 0.012, 0.21]]);
  }
  if (sign === 1) return;
  const cap = mi || v8;
  const x = hatch2 ? -1.642 : turbo ? -1.907 : mi ? -1.609 : v8 ? -1.802 : -1.788;
  const y = hatch2 ? 0.737 : turbo ? 0.719 : mi ? 0.596 : v8 ? 0.668 : 0.673;
  const rad = mi ? 0.058 : 0.074;
  if (cap) {
    const g = group(p, ...fit(x, y, 0.013));
    const dx2 = fit(x + 0.01, y, 0)[2] - fit(x - 0.01, y, 0)[2];
    const dy2 = fit(x, y + 0.01, 0)[2] - fit(x, y - 0.01, 0)[2];
    g.rotation.y = -Math.atan(dx2 / 0.02);
    g.rotation.x = Math.atan(dy2 / 0.02);
    cyl(g, m.dark, rad, 0.022, 0, 0, 0, "z", 32);
    ring(g, m.chrome, rad * 0.875, 6e-3, 0, 0, -0.011, "z", 32);
    cyl(g, mi ? m.chrome : m.trim, rad * 0.764, 0.031, 0, 0, -4e-3, "z", 32);
    if (mi) box(g, m.chrome, 0.084, 0.019, 0.014, 0, 0, -0.023, 6e-3);
    else for (let i = 0; i < 6; i++) {
      const a = TAU * i / 6;
      cyl(g, m.chrome, 41e-4, 8e-3, Math.cos(a) * 0.041, Math.sin(a) * 0.041, -0.018, "z", 8);
    }
    batch(g);
  } else {
    const path2 = Array.from({ length: 40 }, (_, i) => {
      const t2 = i / 40 * TAU;
      const f = (q2) => Math.sign(q2) * Math.pow(Math.abs(q2), turbo ? 0.4 : hatch2 ? 0.775 : 1);
      return fit(x + f(Math.cos(t2)) * rad * (turbo ? 1.24 : 1), y + f(Math.sin(t2)) * rad, 23e-4);
    });
    line(p, m.trim, path2, 303e-5, 5, 41, true);
  }
}
function corners(p, s, dir3) {
  const { tail: tail2, nose, front, rear, arch, high, hw } = s;
  const end2 = dir3 < 0 ? tail2 : nose, clear = Math.abs(end2 - (dir3 < 0 ? rear : front)) - arch * 1.062;
  const join = Math.min(0.242, clear * 0.59);
  const edge3 = hw * (s.e.model === "miro" ? 0.476 : s.e.model === "brina" ? 0.657 : 0.56);
  const point = (u, y, depth, flare) => {
    const t2 = Math.abs(u), a = clamp((t2 - 0.445) / 0.347), turn = Math.PI * 0.5 * a;
    const v = clamp((t2 - 0.792) / 0.208), c = Math.cos(turn), o = Math.sin(turn);
    const x = end2 + dir3 * (depth * c - join * (1 - c) ** 1.62 - (clear - join) * v);
    const sign = u < 0 ? -1 : 1;
    if (t2 <= 0.445) return [x, y, edge3 * u / 0.445];
    const sideX = t2 >= 0.792 ? x : end2 - dir3 * join;
    const z = Math.abs(s.side(sideX, Math.max(s.section(sideX).arch + 2e-3, y), sign)[2]) + flare;
    return [x, y, sign * (lerp(edge3, z, o) + 0.029 * o * c - 0.039 * smooth(0.761, 1, v))];
  };
  const draw = (material, profile2, fn = point) => {
    const steps2 = high ? few(86, 48) : 38;
    mesh(p, gridGeo(steps2, profile2.length - 1, (i, j) => fn(i * 2 / steps2 - 1, ...profile2[j]), dir3 > 0), material);
  };
  const rim3 = (material, u1, u2, r, fn, n = 28) => {
    line(p, material, Array.from({ length: n + 1 }, (_, i) => fn(lerp(u1, u2, i / n))), r, 5, n);
  };
  const round2 = (material, low, top3, depth, f, rise2, back = 0.034) => {
    const fillet = Math.min(0.016, (top3 - low) * 0.22);
    const profile2 = [
      [low + 9e-3, -back, -0.059],
      [low, depth - fillet, -3e-3],
      [low + 4e-3, depth - 4e-3, f - 3e-3],
      [low + fillet, depth, f],
      [top3 - fillet, depth, f],
      [top3 - 3e-3, depth - 4e-3, f - 2e-3],
      [top3, depth - fillet, f - 9e-3],
      [top3 - 1e-3, -back, -0.062]
    ];
    draw(material, profile2, (u, y, d, o) => point(u, y + rise2 * smooth(0.32, 0.918, Math.abs(u)), d - 9e-3 * sq(u), o));
  };
  return { point, draw, rim: rim3, round: round2, clear };
}


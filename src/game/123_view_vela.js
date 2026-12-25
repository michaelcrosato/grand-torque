// src/view/vela.ts
function berlinetta(p, s) {
  const { m, tail: tail2, nose, d, hw, high } = s;
  const carbon = m.carbon, black4 = m.rubber;
  const f = endSurface(p, s, 1), b = endSurface(p, s, -1);
  lip(p, s, carbon, 0.931, 0.089, 0.119, 0.018);
  const front = corners(p, s, 1), rear = corners(p, s, -1);
  front.round(m.paint, 0.166, 0.249, 0.037, 0.013, -7e-3);
  front.round(carbon, 0.128, 0.174, 0.065, 0.021, -7e-3);
  f.face(black4, [[-0.479, 0.19], [-0.323, 0.355], [0.323, 0.355], [0.479, 0.19], [0, 0.155]], 0.065, m.trim, 8e-3);
  for (let j = 0; j < 4; j++) {
    const u = 0.428 - j * 0.041;
    f.pipe(m.trim, [[-u, 0.205 + j * 0.037], [0, 0.183 + j * 0.041], [u, 0.205 + j * 0.037]], 6e-3, 0.079);
  }
  const lamp = mat(1385265, 0.176, 0.518, { side: T49.DoubleSide });
  const glint = new T49.MeshPhysicalNodeMaterial({ color: 2240831, opacity: 0.15, roughness: 0.08, metalness: 0.21, clearcoat: 1, transparent: true, depthWrite: false, side: T49.DoubleSide });
  const silver3 = mat(10267571, 0.244, 0.639, { side: T49.DoubleSide });
  const red = mat(13839900, 0.267, 0.441);
  const skin2 = m.paint;
  for (const sign of [-1, 1]) {
    const side2 = (v) => v.map(([x, y]) => [x * sign, y]);
    f.face(black4, side2([[0.462, 0.33], [0.542, 0.46], [0.785, 0.475], [0.832, 0.253], [0.737, 0.18], [0.553, 0.184]]), 0.065, m.chrome, 0.011);
    for (let j = 0; j < 3; j++) {
      const y = 0.226 + 0.059 * j;
      f.pipe(m.trim, side2([[0.559, y], [0.68, y + 0.033], [0.793, y + 0.04]]), 9e-3, 0.077);
    }
    sweptLamp(p, s, sign, lamp, silver3, glint);
    const vent2 = (u, v, h = 0) => {
      const x = lerp(1.338, 1.894, u), z = 0.139 + 0.232 * v + 0.037 * u;
      return s.surface(x, z * sign, 6e-3 + h);
    };
    grid(p, black4, 18, 8, vent2);
    for (let i = 0; i < 6; i++) line(p, m.trim, Array.from({ length: 8 }, (_, j) => vent2(0.086 + 0.156 * i, j / 7, 6e-3)), 8e-3, 5, 8);
    const slot3 = (u, v, h = 0) => {
      const x = lerp(-0.834 + v * 0.12, 0.051 - v * 0.634, u);
      const y = lerp(0.221 + u * 0.028, 0.674 - 0.157 * u, v);
      return s.side(x, y, sign, 0.014 + h + 0.057 * (1 - u));
    };
    grid(p, black4, 16, 9, slot3);
    for (let j = 1; j <= 4; j++) line(p, m.trim, Array.from({ length: 13 }, (_, i) => slot3(0.051 + i / 12 * 0.612, j * 0.162, 5e-3)), 7e-3, 5, 12);
    for (const v of [0, 1]) line(p, m.paint, Array.from({ length: 23 }, (_, i) => slot3(i / 22, v, 1e-3 - 0.042 * smooth(0.6, 1, i / 22))), 0.02, 9, 23);
    line(p, m.paint, Array.from({ length: 18 }, (_, i) => slot3(0, i / 17, 2e-3)), 0.033, 10, 18);
    line(p, carbon, [[-0.915, 0.143, sign * 0.949], [-0.446, 0.128, sign * 0.932], [0.109, 0.119, sign * 0.895], [0.818, 0.126, sign * 0.921]], 0.029, 8, 31);
    const spine = (u, v) => {
      const x = lerp(-0.335, -1.906, u), z = lerp(0.676, 0.798, u) + Math.sin(u * Math.PI) * 0.073;
      const y = lerp(1.109, 0.815, u) + Math.sin(u * Math.PI) * 0.034 - 0.09 * smooth(0.8, 1, u);
      const burst = Math.pow(Math.sin(u * Math.PI), 2.7);
      const dy2 = (0.069 - 0.029 * burst + 0.023 * u) * Math.cos(v * TAU);
      const dz = (0.097 - 0.058 * burst + 0.023 * u) * Math.sin(v * TAU);
      return [x, y + dy2 + 0.185 * dz, (z + dz) * sign];
    };
    grid(p, m.paint, high ? few(44, 28) : 18, high ? few(16, 11) : 9, spine, sign < 0);
    line(p, black4, Array.from({ length: 28 }, (_, j) => spine(0.089 + j * 0.829 / 27, 0.684)), 8e-3, 5, 26);
    for (let j = 0; j < 5; j++) {
      const x = -1.321 - 0.104 * j;
      line(p, m.dark, Array.from({ length: 9 }, (_, k) => s.surface(x, (0.732 + k * 0.019) * sign, 8e-3)), 9e-3, 5, 10);
    }
    const rear2 = group(p, tail2 - 9e-3, 0.637, 0.596 * sign);
    rear2.rotation.y = sign * 0.155;
    box(rear2, m.trim, 0.076, 0.121, 0.608, 0, 0, 0, 0.041);
    box(rear2, m.dark, 0.059, 0.104, 0.598, -0.021, 0, 0, 0.039);
    for (let j = 0; j < 3; j++) {
      const offset = (j - 1) * 0.165 * sign;
      const q2 = (z, y) => [-0.064, y, offset + z * sign];
      const arc = [q2(-0.063, 0.028), q2(-0.045, -0.031), q2(0.058, -0.026), q2(0.078, 0.035), q2(-0.02, 0.028)];
      mould(rear2, m.red, arc, 0.014);
      mould(rear2, m.brake, arc.map(([x, y, z]) => [x - 94e-4, y, z]), 8e-3);
    }
    box(rear2, m.amber, 0.015, 0.052, 0.012, -0.048, 2e-3, sign * 0.27, 7e-3);
    batch(rear2, true);
  }
  grid(p, black4, 21, 19, (u, v) => s.surface(lerp(-2.014, -1.25, u), lerp(-0.588, 0.588, v), 0.014));
  for (const sign of [-1, 1]) {
    const head = group(p, -1.615, 0.846, sign * 0.253);
    head.rotation.x = -sign * 0.182;
    box(head, m.trim, 0.647, 0.064, 0.273, 0, 0, 0, 0.026);
    box(head, red, 0.589, 0.035, 0.188, 0, 0.041, 0, 0.016);
    for (let k = 0; k < 4; k++) {
      const x = k * 0.126 - 0.187;
      box(head, silver3, 0.02, 0.029, 0.138, x, 0.052, 0, 7e-3);
      const z = sign * 0.092;
      line(head, silver3, [[x, 9e-3, -z], [x, 0.07, -1.38 * z], [x, 0.05, -2.08 * z], [x, 5e-3, -2.64 * z]], 0.017, 9, 11);
    }
    batch(head, true);
    rod(p, m.trim, [-1.978, 0.861, 0.497 * sign], [-1.153, 0.914, -0.426 * sign], 0.019);
  }
  grid(p, glint, 14, 23, (u, v) => {
    const x = lerp(-1.999, -1.241, u);
    return [x, 0.899 + 0.054 * Math.sin(u * Math.PI) + 0.022 * u - 0.036 * sq(2 * v - 1), lerp(-0.601, 0.601, v)];
  }, true);
  for (let j = 0; j < 7; j++) {
    const u = j / 6;
    line(p, m.trim, [[-1.931 + u * 0.571, 0.863, -0.587], [-1.931 + u * 0.571, 0.923 + 0.04 * Math.sin(Math.PI * u), 0], [-1.931 + u * 0.571, 0.863, 0.587]], 0.011, 6, 17);
  }
  const prow = (u, y, d2, f2) => {
    const t2 = Math.abs(u);
    const rise2 = 0.038 * smooth(0.285, 0.619, t2) - 0.071 * smooth(0.723, 0.996, t2);
    return rear.point(u, y + rise2, d2 - 0.012 * sq(u), f2);
  };
  rear.draw(m.paint, [
    [0.407, -0.044, -0.041],
    [0.413, 0.051, 0.011],
    [0.427, 0.058, 0.018],
    [0.513, 0.057, 0.021],
    [0.543, 0.055, 0.016],
    [0.557, 0.042, 5e-3],
    [0.559, -0.021, -0.025]
  ], prow);
  rear.draw(m.carbon, [
    [0.148, -0.063, -0.038],
    [0.142, 0.032, 1e-3],
    [0.163, 0.068, 0.013],
    [0.245, 0.069, 0.022],
    [0.337, 0.07, 0.023],
    [0.395, 0.064, 0.021],
    [0.431, 0.062, 0.014],
    [0.415, -0.03, -0.014]
  ], (u, y, d2, f2) => prow(u, y, d2 - 0.032 * smooth(0.13, 0.654, Math.abs(u)), f2));
  for (const sign of [-1, 1]) {
    const slot3 = (u, v, d2) => {
      const start2 = 0.669 + 0.046 * v, end2 = 0.99 - 0.162 * v;
      return prow(lerp(start2, end2, u) * sign, 0.201 + 0.196 * v + 0.04 * (1 - u) ** 3, 0.053 + d2, 0.025 + d2);
    };
    grid(p, m.dark, 17, 5, (u, v) => slot3(u, v, 0), sign < 0);
    for (let i = 1; i <= 3; i++) line(p, m.trim, Array.from({ length: 19 }, (_, j) => slot3(j / 18, 0.214 * i, 4e-3)), 7e-3, 5, 18);
    for (const y of [0, 1]) line(p, m.trim, Array.from({ length: 17 }, (_, i) => slot3(i / 16, y, 3e-3)), 7e-3, 6, 16);
    rear.rim(m.trim, 0.615 * sign, sign * 0.991, 42e-4, (u) => prow(u, 0.553, 0.051, 0.018), 22);
  }
  b.face(m.dark, [[-0.811, 0.386], [-0.638, 0.206], [0.638, 0.206], [0.811, 0.386], [0.321, 0.408], [-0.321, 0.408]], 0.067, m.trim, 8e-3);
  b.band(m.trim, 0.582, 0.686, 0.881, 0.048, 0.028);
  b.pipe(m.stop, [[-0.385, 0.654], [-0.2, 0.645], [0.2, 0.645], [0.385, 0.654]], 8e-3, 0.053);
  b.pipe(black4, [[-0.913, 0.783], [-0.729, 0.771], [-0.427, 0.716], [0, 0.699], [0.427, 0.716], [0.729, 0.771], [0.913, 0.783]], 0.03, 0.047);
  for (let j = -6; j <= 6; j++) {
    if (Math.abs(j) < 2) continue;
    box(p, m.carbon, 0.284, 0.146, 0.019, tail2 - 7e-3, 0.202, j * 0.116, 7e-3).rotation.z = 0.105;
  }
  for (const sign of [-1, 1]) {
    box(p, m.reverse, 0.064, 0.027, 0.125, tail2 - 0.028, 0.464, sign * 0.669, 8e-3);
    box(p, m.red, 0.078, 0.017, 0.143, tail2 - 0.03, 0.503, sign * 0.672, 7e-3);
  }
  badging(p, s, 0.497, 0.097);
  box(p, black4, 0.066, 0.152, 0.453, tail2 - 0.06, 0.5, 0, 0.025);
  emblem(p, m, tail2 - 0.072, 0.644, 0.039);
  emblem(p, m, nose + 0.023, 0.405, 0.027);
}


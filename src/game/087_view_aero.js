// src/view/aero.ts
const T27=__webgpu;
const N9=__tsl;
function laminate() {
  const m = new T27.MeshPhysicalNodeMaterial({
    color: 3554114,
    metalness: 0.452,
    roughness: 0.301,
    clearcoat: 0.69,
    clearcoatRoughness: 0.224
  });
  const p = N9.positionLocal;
  const uv8 = N9.vec2(p.z.add(p.y.mul(0.63)), p.x.sub(p.y.mul(0.48))).mul(169);
  const height3 = N9.fract(N9.floor(uv8.x).add(N9.floor(uv8.y)).mul(0.25));
  const twill = N9.step(0.5, height3);
  const cross2 = N9.mix(uv8.y, uv8.x, twill);
  const cord = N9.abs(N9.fract(cross2).sub(0.5));
  const cloth = N9.smoothstep(0.26, 0.5, cord).mul(-0.42).add(twill.mul(0.469)).sub(0.117);
  const filter = N9.oneMinus(N9.smoothstep(0.29, 1.63, N9.length(N9.fwidth(uv8))));
  m.colorNode = N9.materialColor.rgb.mul(cloth.mul(filter).add(1));
  m.roughnessNode = N9.materialRoughness.add(cloth.mul(filter).mul(0.117));
  return m;
}
function loft(root, m, name2, n, at3, axis = 2) {
  const xyz3 = [], index2 = [], profile2 = at3(0), k = profile2.length;
  const flat3 = (p) => axis === 2 ? new T27.Vector2(p[0], p[1]) : new T27.Vector2(p[1], p[2]);
  const clockwise = T27.ShapeUtils.isClockWise(profile2.map(flat3));
  const tri = (a, b, c, reverse) => {
    if (reverse) index2.push(a, c, b);
    else index2.push(a, b, c);
  };
  for (let i = 0; i <= n; i++) {
    for (const v of at3(i / n)) xyz3.push(...v);
    if (!i) continue;
    for (let j = 0; j < k; j++) {
      const a = (i - 1) * k + j, d = (i - 1) * k + (j + 1) % k;
      tri(a, a + k, d + k, !clockwise);
      tri(a, d + k, d, !clockwise);
    }
  }
  for (const side2 of [0, 1]) {
    const start2 = xyz3.length / 3, section2 = at3(side2);
    for (const v of section2) xyz3.push(...v);
    for (const [a, b, c] of T27.ShapeUtils.triangulateShape(section2.map(flat3), [])) tri(a + start2, b + start2, c + start2, !side2);
  }
  const g = new T27.BufferGeometry();
  g.setAttribute("position", new T27.Float32BufferAttribute(xyz3, 3));
  g.setIndex(index2);
  g.computeVertexNormals();
  const object = mesh(root, g, m);
  object.name = name2;
  return object;
}
var noses = {
  // Foot height, outer rise, air dam height, width and sweep.
  miro: [0.116, 0.015, 0.207, 0.906, 0.272],
  leto: [0.094, 0.01, 0.156, 0.936, 0.254],
  sera: [0.087, 0.013, 0.145, 0.957, 0.273],
  vela: [0.086, 0.01, 0.142, 0.955, 0.282],
  brina: [0.09, 6e-3, 0.158, 0.965, 0.275]
};
function frontMould(p, s) {
  const { e: e2, d, m, hw, nose, high } = s;
  const [bottom2, rise2, top3, span5, sweep] = noses[e2.model];
  const start2 = s.front + s.arch * 1.071 + 0.021;
  const x0 = d.contact[1] - 45e-4;
  const height3 = (q2) => bottom2 + rise2 * sq(q2);
  const edge3 = (q2) => x0 - 0.037 * sq(q2) - sweep * q2 ** 6;
  loft(p, m.carbon, "splitter", high ? 54 : 26, (u) => {
    const q2 = 2 * u - 1, t2 = Math.abs(q2), z = hw * q2 * span5;
    const y = height3(q2), x = edge3(q2), back = Math.max(start2, nose - 0.336 - 0.091 * t2);
    const lower2 = lerp(x, back, 0.247), upper3 = lerp(x, back, 0.362);
    const h = top3 + (e2.model === "sera" ? 0.054 : 0.013) * sq(q2);
    return [
      [back, h - 9e-3, z],
      [upper3 - 0.026, h - 1e-3, z],
      [upper3, h, z],
      [lower2, y + 0.028, z],
      [lower2 + 0.011, y + 0.023, z],
      [x - 8e-3, y + 0.022, z],
      [x - 2e-3, y + 0.019, z],
      [x, y + 0.013, z],
      [x - 3e-3, y + 4e-3, z],
      [x - 9e-3, y, z],
      [back + 9e-3, y, z],
      [back, y + 6e-3, z]
    ];
  });
  for (const sign of [-1, 1]) {
    const z = sign * (hw * span5 - 0.012), y = height3(1), x = edge3(1);
    const inner = Math.max(start2, nose - 0.427);
    loft(p, m.carbon, "splitter tip", 1, (u) => {
      const a = z + 0.014 * (u - 0.5);
      return [
        [inner, y + 0.011, a],
        [inner + 8e-3, y + 0.066, a],
        [x - 0.022, y + 0.046, a],
        [x + 0.056, y + 0.032, a],
        [x + 0.073, y + 0.022, a],
        [x + 0.066, y + 0.012, a]
      ];
    });
    if (e2.model === "miro") {
      const q2 = 0.462;
      rod(p, m.chrome, [nose + 0.07, 0.204, sign * 0.315], [edge3(q2) - 0.018, height3(q2) + 0.018, sign * hw * span5 * q2], 6e-3, 55e-4);
      if (high) cyl(p, m.chrome, 0.012, 7e-3, edge3(q2) - 0.018, height3(q2) + 0.024, sign * hw * span5 * q2, "y", 14);
    }
  }
}
function sideMould(p, s, sign) {
  const { d, m, hw, arch } = s;
  const a = s.rear + arch + 0.061, b = s.front - arch - 0.069;
  loft(p, m.carbon, "sill", s.high ? 28 : 14, (u) => {
    const x = lerp(a, b, u), v = 2 * u - 1;
    const z = Math.min(hw * 1.016, d.contact[2] - 3e-3) - 0.015 * (1 - v * v);
    const h = 0.132 + 0.043 * smooth(0.66, 1, Math.abs(v)) + 0.033 * smooth(0.72, 1, -v);
    const at3 = (y, w) => [x, y, w * sign];
    return [
      at3(0.105, hw * 0.908),
      at3(0.104, z - 9e-3),
      at3(0.107, z - 3e-3),
      at3(0.113, z),
      at3(0.125, z),
      at3(0.131, z - 5e-3),
      at3(h, z - 0.012),
      at3(h + 1e-3, z - 0.025),
      at3(0.144, hw * 0.947),
      at3(0.144, hw * 0.908)
    ];
  }, 0);
}
function rearMould(p, s) {
  const { m, hw, tail: tail2, e: e2, d, high } = s;
  if (e2.model === "leto") {
    const [, , x, , y] = d.glass;
    loft(p, m.carbon, "hatch vane", high ? 38 : 16, (u) => {
      const t2 = 2 * u - 1, z = hw * 0.809 * t2, h = y + 0.025 + sq(t2) * 8e-3;
      const a = x - 0.287 + 0.043 * t2 ** 4;
      return [
        [a - 0.103, h + 0.032, z],
        [a - 0.092, h + 0.035, z],
        [a - 0.066, h + 0.026, z],
        [a + 0.089, h + 0.014, z],
        [a + 0.101, h + 8e-3, z],
        [a + 0.093, h - 6e-3, z],
        [a - 7e-3, h - 0.01, z],
        [a - 0.082, h + 0.011, z],
        [a - 0.104, h + 0.023, z]
      ];
    });
    return;
  }
  if (e2.model === "miro") {
    loft(p, m.carbon, "boot lip", high ? 42 : 18, (u) => {
      const t2 = 2 * u - 1, z = hw * 0.768 * t2, a = tail2 + 0.031 + 0.074 * t2 ** 6;
      const top3 = (x, dy2) => s.surface(x, z, dy2);
      const h = s.surface(a + 0.132, z)[1] + 0.053 - 0.019 * sq(t2);
      return [
        [a, h - 9e-3, z],
        [a + 8e-3, h, z],
        [a + 0.021, h + 1e-3, z],
        top3(a + 0.125, 0.014),
        top3(a + 0.149, 5e-3),
        top3(a + 0.143, -0.015),
        top3(a + 0.034, -0.014),
        top3(a + 0.018, 9e-3)
      ];
    });
    return;
  }
  if (e2.model === "brina") {
    loft(p, m.carbon, "wing tab", high ? 44 : 20, (u) => {
      const q2 = u * 2 - 1, r = 0.062 * Math.abs(q2) ** 3, z = hw * 0.87 * q2;
      const x = tail2 + 0.016 - r, h = 1.083 + r * 0.694;
      return [
        [x - 9e-3, h + 2e-3, z],
        [x - 7e-3, h + 0.028, z],
        [x, h + 0.029, z],
        [x + 5e-3, h + 9e-3, z],
        [x + 0.029, h + 2e-3, z],
        [x + 0.031, h - 7e-3, z],
        [x - 1e-3, h - 9e-3, z]
      ];
    });
    return;
  }
  const v8 = e2.model === "vela", span5 = hw * (v8 ? 0.914 : 0.876);
  const peak = s.section(tail2 + 0.146).top + (v8 ? 0.201 : 0.144);
  const rail = (t2) => ({ x: tail2 + 0.081 - 0.052 * t2 * t2, y: peak + 0.027 * t2 * t2, z: span5 * t2 });
  loft(p, m.carbon, "rear wing", high ? 52 : 24, (u) => {
    const { x, y, z } = rail(2 * u - 1);
    return [
      [x - 0.115, y + 0.018, z],
      [x - 0.112, y + 0.029, z],
      [x - 0.082, y + 0.026, z],
      [x + 0.012, y + 9e-3, z],
      [x + 0.095, y + 4e-3, z],
      [x + 0.11, y - 2e-3, z],
      [x + 0.119, y - 9e-3, z],
      [x + 0.114, y - 0.017, z],
      [x + 0.094, y - 0.023, z],
      [x + 0.017, y - 0.026, z],
      [x - 0.051, y - 0.017, z],
      [x - 0.104, y + 9e-3, z]
    ];
  });
  for (const sign of [-1, 1]) {
    const t2 = sign * (v8 ? 0.706 : 0.618);
    const { x, y, z } = rail(t2);
    const seat2 = tail2 + (v8 ? 0.105 : 0.127);
    loft(p, m.trim, "wing support", 1, (u) => {
      const w = z + 0.023 * (u - 0.5);
      return [
        s.surface(seat2 - 0.061, w, -0.019),
        s.surface(seat2 - 0.061, w, 0.018),
        [x - 0.029, y - 5e-3, w],
        [x + 0.045, y - 5e-3, w],
        s.surface(seat2 + 0.038, w, 0.018),
        s.surface(seat2 + 0.069, w, 0.012),
        s.surface(seat2 + 0.069, w, -0.017)
      ];
    });
    const r = rail(sign);
    loft(p, m.carbon, "end plate", 1, (u) => {
      const w = r.z + 0.013 * (u - 0.5);
      return [
        [r.x - 0.133, r.y - 0.014, w],
        [r.x - 0.133, r.y + 0.066, w],
        [r.x - 0.119, r.y + 0.072, w],
        [r.x + 0.086, r.y + 0.039, w],
        [r.x + 0.129, r.y + 5e-3, w],
        [r.x + 0.141, r.y - 0.031, w],
        [r.x + 0.138, r.y - 0.043, w],
        [r.x - 0.103, r.y - 0.047, w]
      ];
    });
    if (high) for (const hook of [-0.093, 0.079]) {
      const at3 = r.y + (hook > 0 ? -9e-3 : 0.015);
      cyl(p, m.chrome, 5e-3, 9e-3, r.x + hook, at3, r.z + 6e-3 * sign, "z", 9);
      cyl(p, m.dark, 2e-3, 0.012, r.x + hook, at3, r.z + 6e-3 * sign, "z", 7);
    }
  }
}
function bodyKit(p, s) {
  frontMould(p, s);
  for (const sign of [-1, 1]) sideMould(p, s, sign);
  rearMould(p, s);
}


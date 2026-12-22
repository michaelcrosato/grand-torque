// src/view/coachwork.ts
const T47=__webgpu;
function panel3(p, m, vertices, radius2 = 0, n = 3, dir3 = 1) {
  let v = vertices.map((q2) => V(...q2));
  if (radius2 > 0) {
    const path2 = [];
    for (let i = 0; i < v.length; i++) {
      const q2 = v[i], a = q2.clone().lerp(v[(i + v.length - 1) % v.length], radius2), b = q2.clone().lerp(v[(i + 1) % v.length], radius2);
      for (let j = 0; j <= n; j++) path2.push(new T47.QuadraticBezierCurve3(a, q2, b).getPoint(j / n));
    }
    v = path2;
  }
  const center = v.reduce((a, b) => a.add(b), V()).divideScalar(v.length);
  const flip = v[1].clone().sub(v[0]).cross(v[0].clone().sub(center)).x * dir3 < 0;
  const geom = gridGeo(v.length, 2, (i, j) => center.clone().lerp(v[i % v.length], j * 0.5).toArray(), flip);
  return mesh(p, geom, m);
}
function mould(p, m, vertices, r = 9e-3) {
  const pts = vertices.map((a) => V(...a));
  const curve = new T47.CatmullRomCurve3(pts, true, "catmullrom", 0.21);
  const g = new T47.TubeGeometry(curve, vertices.length * few(4, 2), r, few(6, 4), true);
  return mesh(p, g, m);
}
function faceX(s, u) {
  const a = Math.abs(u);
  if (a < 0.52) return s.nose + 0.014;
  return s.nose + 0.014 - 0.088 * Math.pow((a - 0.52) / 0.275, 1.4) - 0.074 * smooth(0.8, 0.96, a);
}
function seat(s, q2, t2, r = t2) {
  const width = s.section(q2.x).width;
  const z = lerp(q2.z, clamp(q2.z, -width * 0.934, width * 0.934), t2);
  const h = s.surface(q2.x, z)[1];
  const lip2 = smooth(-0.061, -0.016, q2.y - h);
  return [q2.x, lerp(q2.y, h - 0.011, lip2 * r), z];
}
function surroundGeo(n, rows2, point, flip) {
  const g = gridGeo(n, rows2 - 1, point, flip), normal = g.attributes.normal;
  for (let i = 0; i < rows2; i++) {
    const j = i + n * rows2;
    const a = V().fromBufferAttribute(normal, i).add(V().fromBufferAttribute(normal, j)).normalize();
    normal.setXYZ(i, a.x, a.y, a.z);
    normal.setXYZ(j, a.x, a.y, a.z);
  }
  return g;
}
function recessLight(s, rim3, side2) {
  const path2 = rim3.map(([x, y, z]) => V(x, y, z * side2)), n = path2.length;
  const outward = path2.map((p, i) => {
    const v = V();
    for (let k = 1; k <= 3; k++) {
      v.addScaledVector(p.clone().sub(path2[(i + n - k) % n]).normalize(), 4 - k);
      v.addScaledVector(path2[(i + k) % n].clone().sub(p).normalize(), 4 - k);
    }
    return V(0, -v.z, v.y).normalize();
  });
  const profile2 = [
    [1e-3, 4e-3],
    [2e-3, 0.012],
    [4e-3, 0.014],
    [7e-3, 0.016],
    [0.011, 0.0176],
    [0.016, 0.019],
    [0.023, 0.02],
    [0.032, 0.021],
    [0.043, 0.022],
    [0.054, 0.023],
    [0.067, 0.025],
    [0.081, 0.027],
    [0.098, 0.03],
    [0.125, 0.034],
    [0.156, 0.038],
    [0.176, 0.04],
    [0.196, 0.042]
  ];
  const rows2 = path2.map((p, i) => profile2.map(([retreat, edge3]) => {
    const q2 = p.clone().addScaledVector(outward[i], edge3);
    const back = smooth(0.012, 0.084, retreat);
    const taper = back * smooth(0.58, 0.655, p.y) * smooth(0.582, 0.469, p.z);
    q2.z += 0.018 * taper;
    q2.y -= 0.049 * taper;
    q2.x -= retreat;
    q2.z *= side2;
    return seat(s, q2, smooth(0.014, 0.19, retreat), smooth(0.012, 0.109 + 0.074 * smooth(0.49, 0.68, p.z), retreat));
  }));
  return surroundGeo(n, profile2.length, (i, j) => rows2[i % n][j], side2 < 0);
}
function fascia(p, s) {
  const { m, hw, nose } = s;
  const ctr = s.section(nose).top;
  const front = (u, y, offset = 0) => [faceX(s, u) + offset, y, u * hw];
  const frontPlate = (material, ps, delta, r) => {
    const v = ps.map(([u, y]) => front(u, y, delta));
    panel3(p, material, v, 0.13);
    mould(p, m.trim, v, r);
  };
  const visor = [[-0.538, 0.454], [-0.48, 0.489], [0.48, 0.489], [0.538, 0.454], [0.422, 0.218], [0.31, 0.202], [-0.31, 0.202], [-0.422, 0.218]];
  frontPlate(m.dark, visor, 9e-3, 0.013);
  const graphite2 = mat(2369065, 0.37, 0.56);
  const shade2 = mat(461582, 0.36, 0.1);
  const gasket = mat(1447706, 0.39, 0.22, { side: T47.DoubleSide });
  const lens = new T47.MeshPhysicalNodeMaterial({ color: 10072261, roughness: 0.049, metalness: 0.45, clearcoat: 1, transparent: true, opacity: 0.235, depthWrite: false });
  const ice = glow(15924223, 4.45);
  ice.name = "Diode";
  for (let j = 0; j < 9; j++) {
    const y = 0.229 + j * 0.028;
    const u = 0.392 + j * 0.014;
    box(p, graphite2, 9e-3, 52e-4, 2 * u * hw, nose + 0.029, y, 0);
  }
  for (let j = -13; j <= 13; j++) {
    const bottom2 = 0.218 + 0.23 * smooth(10, 14, Math.abs(j));
    box(p, graphite2, 9e-3, 4e-3 + 0.465 - bottom2, 5e-3, nose + 0.027, (bottom2 + 0.465) / 2, j * 0.034);
  }
  for (const sign of [-1, 1]) {
    const v = [[0.548, 0.439], [0.84, 0.487], [0.857, 0.458], [0.827, 0.232], [0.785, 0.194], [0.502, 0.215], [0.48, 0.255]];
    const points = v.map(([u, y]) => front(u * sign, y, 0.027));
    panel3(p, shade2, points, 0.145);
    mould(p, graphite2, points, 0.0125);
    const seal2 = points.map(([x, y, z]) => [x - 0.089, y + 8e-3, z * 0.907]);
    mesh(p, gridGeo(points.length, 2, (i, j) => {
      const a = points[i % points.length], b = seal2[i % points.length];
      return [lerp(a[0], b[0], j / 2), lerp(a[1], b[1], j / 2), lerp(a[2], b[2], j / 2)];
    }, sign < 0), m.rubber);
    const f = (u, y, off = 0) => front(u * sign, y, off);
    for (let j = 0; j < 3; j++) {
      const y = 0.257 + 0.051 * j;
      const lip2 = Array.from({ length: 11 }, (_, k) => f(lerp(0.523 + j * 0.014, 0.825, k / 10), y + sq(k / 10) * 0.018, 0.04));
      line(p, m.trim, lip2, 0.0115, 6, 12);
      line(p, graphite2, lip2.map(([x, y2, z]) => [x + 4e-3, y2 + 7e-3, z]), 64e-4, 5, 12);
    }
    line(p, m.white, Array.from({ length: 11 }, (_, k) => f(lerp(0.602, 0.805, k / 10), 0.405 + sq(k / 10) * 0.021, 0.045)), 6e-3, 7, 11);
    const lamp = (u, v2, offset = 0) => {
      const outer = 0.932 - 0.034 * sq(2 * v2 - 1), inner = 0.46 + 0.03 * sq(2 * v2 - 1) + 0.044 * (1 - v2);
      const q2 = lerp(inner, outer, u);
      const h = ctr - 0.081 + 0.119 * sq(u) + lerp(0, 0.138 - 0.048 * sq(u), v2);
      return [nose + 0.054 - 0.23 * sq(u) - v2 * (0.026 + 0.033 * u) + offset, h, sign * hw * q2];
    };
    const n = s.high ? few(33, 22) : 22, nv = few(14, 8);
    const cover = (u, v2) => {
      const clearance = 0.01 * smooth(0.108, 0.394, u) * smooth(1.26, 0.72, u);
      const rise2 = 0.023 + Math.sin(v2 * Math.PI) * 0.028 - 56e-4 * smooth(0.24, 0, u);
      return lamp(u, v2, rise2 + clearance + 0.011 * smooth(0.22, 0.87, u) * smooth(0.479, 0.922, v2));
    };
    const border = [];
    for (let i = 0; i < n; i++) border.push([i / n, 0]);
    for (let j = 0; j < nv; j++) border.push([1, j / nv]);
    for (let i = n; i > 0; i--) border.push([i / n, 1]);
    for (let j = nv; j > 0; j--) border.push([0, j / nv]);
    const rim3 = border.map(([u, v2]) => lamp(u, v2)), edge3 = border.map(([u, v2]) => cover(u, v2));
    mesh(p, gridGeo(border.length, 1, (i, j) => (j ? edge3 : rim3)[i % rim3.length], sign > 0), gasket);
    mould(p, gasket, edge3, 34e-4);
    mesh(p, recessLight(s, rim3, sign), m.paint);
    grid(p, shade2, 18, 6, (u, v2) => lamp(u, v2), sign > 0);
    mould(p, gasket, rim3, 0.013);
    const tape = (v2, start2, finish, t2, r, h = 0) => {
      const pts = Array.from({ length: 19 }, (_, k) => lamp(lerp(start2, finish, k / 18), v2, 0.012 + h));
      line(p, t2, pts, r, 8, 25);
      for (const a of [pts[0], pts[18]]) sphere(p, t2, r, r, r, ...a, 10);
    };
    tape(0.055, 0.06, 0.94, m.chrome, 55e-4);
    tape(0.882, 0.052, 0.952, m.chrome, 92e-4, -4e-3);
    tape(0.882, 0.061, 0.941, ice, 65e-4, 73e-4);
    tape(0.155, 0.056, 0.35, m.white, 41e-4, 0.011);
    for (let j = 0; j < 2; j++) {
      const u = 0.203 + j * 0.257;
      const [x, y, z] = lamp(u, 0.483, 0.0122);
      const module = group(p, x, y, z);
      module.rotation.y = -sign * (0.19 + j * 0.24);
      module.rotation.z = 0.069;
      const r = j ? 0.04 : 0.0435;
      cyl(module, m.dark, r + 6e-3, 0.044, -9e-3, 0, 0, "x", 28);
      ring(module, m.chrome, r, 44e-4, 0.013, 0, 0, "x");
      ring(module, m.trim, r * 0.808, 5e-3, 0.014, 0, 0, "x");
      ring(module, ice, r * 0.676, 33e-4, 0.018, 0, 0, "x");
      objective(module, m.optic, 0.014, 0, 0, r * 0.609, 96e-4, s.high ? few(40, 24) : 20);
      batch(module);
    }
    for (let i = 0; i < 4; i++) {
      const u = 0.651 + i * 0.067;
      const blinker = i === 3 ? m.amber : ice;
      const points2 = [lamp(u - 0.044, 0.223, 0.021), lamp(u, 0.694, 0.021)];
      line(p, blinker, points2, 55e-4, 8, 4);
      for (const q2 of points2) sphere(p, blinker, 55e-4, 55e-4, 55e-4, ...q2, 8);
    }
    grid(p, lens, n, nv, cover, sign > 0);
    const splitter = (u, v2) => {
      const q2 = u * 0.951;
      const x = faceX(s, q2) + 0.068 - v2 * 0.16 - 0.21 * smooth(0.844, 1, u);
      return [x, 0.139 + 0.058 * sq(u) + 8e-3 * v2, sign * q2 * hw];
    };
    grid(p, m.carbon, 26, 1, splitter, sign < 0);
    grid(p, graphite2, 26, 1, (u, v2) => {
      const [x, y, z] = splitter(u, 0);
      return [x, y - 0.041 * v2, z];
    }, sign < 0);
    line(p, m.trim, Array.from({ length: 27 }, (_, j) => splitter(j / 26, 0)), 9e-3);
    line(p, m.paint, Array.from({ length: 26 }, (_, j) => {
      const v2 = splitter(j / 26, 0.29);
      v2[1] += 0.017;
      return v2;
    }), 0.021, 8, 36);
    const side2 = sign;
    for (let k = 0; k < 3; k++) {
      const x = s.front - s.arch - 0.032 - k * 0.043;
      const pts = Array.from({ length: 8 }, (_, j) => s.side(x + 0.026 * j / 7, 0.498 + j * 0.02, side2, 5e-3));
      line(p, m.trim, pts, 9e-3, 7, 9);
    }
  }
  const px2 = nose + 0.042, py = 0.395, pz = -0.284;
  box(p, graphite2, 0.018, 0.049, 0.126, px2, py, pz, 6e-3);
  for (const [i, ink7] of [m.paint, m.chrome].entries()) {
    box(p, ink7, 6e-3, 0.032, 0.013, px2 + 0.011, py, pz + 0.041 - i * 0.018, 16e-4).rotation.x = -0.32;
  }
  for (const [digit, rows2] of [[0, "abdeg"], [1, "acdefg"]]) {
    const z = pz - 5e-3 - digit * 0.031;
    for (let k = 0; k < 7; k++) {
      if (!rows2.includes("abcdefg"[k])) continue;
      const h = k === 0 || k === 3 || k === 6;
      const y = py + [2, 1, -1, -2, -1, 1, 0][k] * 7e-3;
      box(p, m.chrome, 4e-3, h ? 4e-3 : 0.014, h ? 0.022 : 4e-3, px2 + 0.012, y, z + (h ? 0 : k < 3 ? -95e-4 : 95e-4));
    }
  }
}
function badging(p, s, y = 0.419, depth = 0.073) {
  const { tail: tail2, e: e2 } = s;
  const emblem2 = sharedTexture(p, `badge/${e2.model}`, () => fabric(512, 156, (ctx, w, h) => {
    ctx.fillStyle = "#151c22";
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#ced3d3";
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = "#dae1dc";
    ctx.font = "italic 900 87px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s.d.name.toUpperCase(), w / 2, h * 0.53, w * 0.853);
    ctx.fillStyle = "#d64426";
    ctx.fillRect(0, 0, 16, h);
  }));
  const plate3 = mat(16777215, 0.41, 0.178, { map: emblem2 });
  const v = mesh(p, new T47.PlaneGeometry(0.413, 0.126), plate3, tail2 - depth, y, 0);
  v.rotation.y = -Math.PI / 2;
}


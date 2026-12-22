// src/view/forge.ts
const T29=__webgpu;
function spokes(rim3, hero) {
  return [8, 5, hero ? 32 : 16, 7, 5][rim3];
}
var ridges = [
  [-1, -0.225],
  [-0.981, -0.073],
  [-0.924, -5e-3],
  [-0.776, 0.048],
  [-0.482, 0.113],
  [-0.237, 0.148],
  [-0.188, 0.127],
  [-0.131, 0.067],
  [0, 0.075],
  [0.131, 0.067],
  [0.188, 0.127],
  [0.237, 0.148],
  [0.482, 0.113],
  [0.776, 0.048],
  [0.924, -5e-3],
  [0.981, -0.073],
  [1, -0.225],
  [0.934, -0.867],
  [0.827, -0.966],
  [0.694, -1],
  [-0.694, -1],
  [-0.827, -0.966],
  [-0.934, -0.867]
];
var field = [[-1, -0.15], [-0.762, 0.039], [0, 0.135], [0.762, 0.039], [1, -0.15], [0.835, -1], [-0.835, -1]];
function forging(style, R, f, side2, high) {
  const section2 = high ? ridges : field, k = section2.length, n = high ? few(22, 9) : 6;
  const angle2 = Math.PI / spokes(style, high) - 0.053;
  const cuts = [[], [], []];
  const xyz3 = [], tex = [];
  const depth = Math.min(0.034, f * 0.268);
  const tip = [0.175, 0.124, 0, 0.195, 0.117][style];
  function point(u, v, h) {
    const r = R * lerp(0.249, 0.955, v);
    const width = R * tip * (1 + 0.29 * sq(v) + 0.236 * sq(1 - v) - 0.27 * Math.sin(Math.PI * v));
    const half2 = Math.min(width * 0.5 / r, angle2 * (side2 ? 0.469 : 1));
    const turn = style === 0 ? 0.109 * smooth(0.09, 1, v) : 0;
    const open = style === 1 ? smooth(0.32, 0.934, v) : smooth(0.08, 0.94, v);
    const fork = lerp(half2 + 73e-4, style === 1 ? 0.177 : 0.307, open);
    const arc = side2 ? side2 * Math.min(angle2 - half2, Math.max(half2 + 73e-4, fork)) : Math.min(turn, angle2 - half2);
    const a = arc + half2 * u;
    const z = f * lerp(0.818, 0.946, v) + Math.sin(Math.PI * v) * 0.0143;
    const recess2 = style === 3 && h > 0 && Math.abs(u) < 0.2 ? 0.149 - 0.057 * sq(u) : h;
    xyz3.push(Math.sin(a) * r, Math.cos(a) * r, z + depth * recess2);
    tex.push(0.5 + 0.5 * u, v);
  }
  for (let row2 = 0; row2 <= n; row2++) {
    const v = row2 / n;
    for (const [u, h] of section2) point(u, v, h);
    if (!row2) continue;
    for (let i = 0; i < k; i++) {
      const a = (row2 - 1) * k + i, b = (row2 - 1) * k + (i + 1) % k;
      const top3 = high ? i >= 2 && i <= 13 : i <= 3;
      const line5 = high && style !== 3 && i >= 6 && i <= 9 && row2 >= 3 && row2 <= n - 2;
      const key2 = line5 ? 2 : top3 ? 1 : 0;
      cuts[key2].push(a, b, b + k, a, b + k, a + k);
    }
  }
  for (const end2 of [0, 1]) {
    const start2 = end2 * n * k, mid2 = xyz3.length / 3;
    point(0, end2, -0.463);
    for (let i = 0; i < k; i++) {
      const a = start2 + i, b = start2 + (i + 1) % k;
      if (end2) cuts[0].push(mid2, a, b);
      else cuts[0].push(mid2, b, a);
    }
  }
  const g = new T29.BufferGeometry();
  g.setAttribute("position", new T29.Float32BufferAttribute(xyz3, 3));
  g.setAttribute("uv", new T29.Float32BufferAttribute(tex, 2));
  g.setIndex(cuts.flat());
  g.computeVertexNormals();
  return { g, cuts };
}
function blade(p, style, R, f, side2, high, finish) {
  const { g, cuts } = forging(style, R, f, side2, high);
  for (const [i, ids] of cuts.entries()) if (ids.length) {
    const part = new T29.BufferGeometry();
    for (const [key2, att] of Object.entries(g.attributes)) part.setAttribute(key2, att);
    part.setIndex(ids);
    mesh(p, part, finish[i]);
  }
}
function lacing(R, f, pitch2, rear) {
  const a = rear ? 0.5 * pitch2 : 0;
  const at3 = (s, r, z) => [-Math.sin(s) * r * R, Math.cos(s) * r * R, z * f];
  const heel3 = at3(a + (rear ? 0.498 : -0.498), 0.261, rear ? 0.711 : 0.913);
  const toe = at3(a, 0.948, rear ? 0.715 : 0.937);
  const nipple = V(...toe).lerp(V(...heel3), 0.068).toArray();
  return { heel: heel3, toe, nipple };
}
function stem(R, f, style) {
  const a = Math.PI / spokes(style, true), seat2 = f * (style === 2 ? 0.902 : 0.868);
  const at3 = (radius2, z) => [-Math.sin(a) * radius2 * R, Math.cos(a) * radius2 * R, z];
  return [at3(0.943, seat2), at3(0.902, seat2 + 56e-4), at3(0.861, seat2 + 0.0115), at3(0.839, seat2 + 0.0145)];
}
function valve(p, m, R, f, style) {
  const [seat2, seal2, barrel2, cap] = stem(R, f, style);
  rod(p, m.dark, seat2, seal2, 72e-4, 66e-4, 18);
  rod(p, m.chrome, seal2, barrel2, 41e-4, 4e-3, 12);
  rod(p, m.dark, barrel2, cap, 5e-3, 46e-4, 8);
}
function flange(p, m, R, f, high) {
  const a = f * 0.58 + 55e-4, b = f * 0.953;
  if (high) {
    const shape = new T29.Shape();
    shape.absarc(0, 0, R * 0.284, 0, TAU, false);
    const hole2 = (x, y, r) => {
      const q2 = new T29.Path();
      q2.absarc(x, y, r, 0, TAU, true);
      shape.holes.push(q2);
    };
    hole2(0, 0, R * 0.143);
    for (let i = 0; i < 5; i++) {
      const theta = TAU * i / 5, x = R * 0.214 * Math.cos(theta), y = R * 0.214 * Math.sin(theta);
      hole2(x, y, 89e-4);
      cyl(p, m.dark, 0.013, 29e-4, x, y, b + 15e-4, "z", 20);
      cyl(p, m.chrome, 0.0101, 99e-4, x, y, b + 6e-3, "z", 6);
      cyl(p, m.trim, 63e-4, 27e-4, x, y, b + 0.01005, "z", 6);
      cyl(p, m.dark, 47e-4, 24e-4, x, y, b + 0.01036, "z", 12);
    }
    const bevel2 = 137e-5;
    const g = new T29.ExtrudeGeometry(shape, { depth: b - a - 2 * bevel2, bevelThickness: bevel2, bevelSize: bevel2, bevelSegments: few(2, 1), curveSegments: few(18, 8) });
    mesh(p, g, m.trim, 0, 0, a + bevel2);
    ring(p, m.chrome, R * 0.284, 16e-4, 0, 0, b - 15e-4, "z", 64);
  } else cyl(p, m.trim, R * 0.287, b - a, 0, 0, (b + a) * 0.5, "z", 22);
  const tip = f + 0.012;
  cyl(p, m.chrome, R * 0.159, tip - b - 5e-4, 0, 0, (tip + b) * 0.5 - 13e-4, "z", 36);
  cyl(p, m.dark, R * 0.137, tip - b - 15e-4, 0, 0, (tip + b) * 0.5 - 75e-5, "z", 36);
  if (high) {
    ring(p, m.trim, R * 0.126, 165e-5, 0, 0, tip - 14e-4, "z", 44);
    for (const k of [-1, 0, 1]) {
      box(p, m.white, 0.025, 39e-4, 16e-4, k * 37e-4, -k * 59e-4, tip - 14e-5, 6e-4).rotation.z = 0.56;
    }
  }
}
function channel(p, m, R, f, high) {
  const path2 = high ? [
    [1, -0.97],
    [1, 1.004],
    [0.987, 1.043],
    [0.966, 1.031],
    [0.947, 0.994],
    [0.929, 0.943],
    [0.929, 0.812],
    [0.939, 0.738],
    [0.939, 0.195],
    [0.924, 0.146],
    [0.924, -0.344],
    [0.94, -0.408],
    [0.94, -0.831],
    [0.927, -0.858],
    [0.927, -0.945],
    [0.958, -0.97],
    [1, -0.97]
  ] : [[1, -0.959], [1, 1.025], [0.924, 0.96], [0.924, -0.945], [1, -0.959]];
  const count2 = high ? few(96, 48) : 30;
  const g = gridGeo(count2, path2.length - 1, (i, k) => {
    const [r, z] = path2[k];
    const a = TAU * i / count2;
    return [R * r * Math.cos(a), R * r * Math.sin(a), f * z];
  });
  const normal = g.attributes.normal;
  for (let j = 0; j < path2.length; j++) {
    const other = count2 * path2.length + j;
    const u = V().fromBufferAttribute(normal, j).add(V().fromBufferAttribute(normal, other)).normalize();
    for (const k of [j, other]) normal.setXYZ(k, u.x, u.y, u.z);
  }
  mesh(p, g, m.trim);
  ring(p, m.chrome, R * 0.978, high ? 57e-4 : 78e-4, 0, 0, f * 1.021, "z", high ? 96 : 28);
  if (high) {
    ring(p, m.chrome, R * 0.933, 172e-5, 0, 0, f * 0.946, "z", 96);
    ring(p, m.dark, R * 0.924, 163e-5, 0, 0, f * 0.859, "z", 96);
  }
}
function rim(p, m, style, R, f, high) {
  channel(p, m, R, f, high);
  flange(p, m, R, f, high);
  const count2 = spokes(style, high), pitch2 = TAU / count2;
  const base2 = group(p);
  if (style === 2) {
    for (const rear of [false, true]) {
      const { heel: heel3, toe, nipple } = lacing(R, f, pitch2, rear);
      rod(base2, m.chrome, heel3, toe, high ? 273e-5 : 356e-5, high ? 209e-5 : 31e-4, high ? 9 : 4);
      if (high) rod(base2, m.trim, nipple, toe, 347e-5, 45e-4, 8);
    }
  } else {
    const red = style === 3 ? mat(12853011, 0.316, 0.439) : m.trim;
    const cut2 = mat(13357527, 0.248, 0.793);
    const paired = style === 1 || style === 4;
    const finish = [red, style === 3 || style === 4 ? red : cut2, style === 4 ? cut2 : m.trim];
    for (const side2 of paired ? [-1, 1] : [0]) blade(base2, style, R, f, side2, high, finish);
  }
  for (let i = 1; i < count2; i++) {
    const copy = base2.clone();
    copy.rotation.z = i * pitch2;
    p.add(copy);
  }
  if (high) valve(p, m, R, f, style);
}


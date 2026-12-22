// src/view/vessels.ts
const T76=__webgpu;
function sheer(x) {
  const k = (x + 5.07) / 10.38;
  return 1.014 + 0.099 * (1 - smooth(0, 0.28, k)) + 0.393 * k ** 4;
}
function beam(x, type) {
  const k = (x + 5.07) / 10.38;
  const aft = [0.183, 0.086, 0.111][type], fore = [0.617, 0.687, 0.731][type];
  return [1.747, 1.859, 1.719][type] * (1 - aft * (1 - smooth(-0.158, 0.36, k)) - 0.969 * Math.pow(clamp((k - 0.38) / 0.62), 1.22 + fore));
}
var paint = 16777215;
function launch(type, fast) {
  const yacht = type === 0, fishing = type === 1, open = type === 2;
  const y = mast[type], n = fast ? 14 : 26;
  const body = new T76.Group(), trim4 = group(body), deck2 = group(body), cabin = group(body);
  const ink7 = (color6) => mat(color6);
  const steel6 = ink7(11515822), light4 = ink7(15526884), glass12 = ink7(2507859), rail = ink7(3686215);
  const chalk6 = ink7(15131097), teak = ink7(12225119), sofa = ink7(12695203), canvas = ink7(3166314), hatch2 = ink7(1584446);
  const black4 = ink7(1911086), rust = ink7(10372398), color5 = ink7(paint);
  const xf = (t2) => lerp(-5.07, 5.31, t2);
  const edge3 = (t2, h, d, sign) => {
    const x = xf(t2), height3 = sheer(x), a = clamp(1 - d);
    const point = Math.max(0, 0.99 - (1 - d) * 0.84);
    return [x + (0.5 - t2) * 2 * 0.6 * a, lerp(-0.797, height3, h), sign * beam(x, type) * d * lerp(1, point, smooth(0.76, 1, t2))];
  };
  const hull = (t2) => {
    const m = 1 + 0.124 * (t2 - 0.5);
    const r = [
      [1, 1],
      [0.955, 0.998],
      [0.922, 0.992],
      [0.802, 0.976],
      [0.529, 0.93],
      [0.378, 0.882],
      [0.344, 0.841],
      [0.257, 0.68],
      [0.11, 0.431 * m],
      [0, 0.028]
    ];
    const contour = r.map(([h, d]) => edge3(t2, h, d, 1));
    return [...contour, ...contour.slice().reverse().map(([x, y2, z]) => [x, y2, -z])];
  };
  const frames = Array.from({ length: n + 1 }, (_, i) => hull(i / n));
  const count2 = frames[0].length;
  for (let j = 0; j < count2; j++) {
    const k = Math.min(j, count2 - 2 - j);
    const panel5 = k > 1 && k < 5;
    const finish = panel5 ? color5 : k < 0 ? light4 : k === 0 ? rail : k === 1 ? chalk6 : k === 5 ? rust : black4;
    mesh(panel5 ? trim4 : deck2, gridGeo(n, 1, (i, h) => frames[i][(j + h) % count2], true), finish);
  }
  for (const side2 of [0, 1]) {
    const frame2 = frames[n * side2], p = V();
    for (const a of frame2) p.add(V(...a));
    const vertices = [p.multiplyScalar(1 / count2).toArray(), ...frame2];
    const g = new T76.BufferGeometry(), f = [];
    g.setAttribute("position", new T76.Float32BufferAttribute(vertices.flat(), 3));
    for (let j = 1; j <= count2; j++) {
      const b = j % count2 + 1;
      if (side2) f.push(0, j, b);
      else f.push(0, b, j);
    }
    g.setIndex(f);
    g.computeVertexNormals();
    mesh(trim4, g, color5);
  }
  const tube = (m, a, b, d, n2 = fast ? 4 : 6) => rod(deck2, m, a, b, d, d, n2);
  function block(m, w, h, d, x, y2, z = 0) {
    return box(m === glass12 ? cabin : deck2, m, w, h, d, x, y2, z);
  }
  const roof = (m, x0, x1, y0, y1, w, rear, nose, top3) => {
    const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const row2 = (i, j) => {
      const x = p[i][0] === 1 ? x1 - j * nose : x0 + j * rear;
      return [x, j ? y1 : y0, (j ? top3 : w) * p[i][1]];
    };
    const wall = m === glass12 ? cabin : deck2;
    for (let s = 0; s < 4; s++) mesh(wall, gridGeo(1, 1, (i, j) => row2((s + i) % 4, j), true), m);
    mesh(wall, gridGeo(1, 1, (i, j) => row2(j ? 3 - i : i, 1), true), m);
  };
  block(teak, 2.954, 0.089, yacht ? 2.23 : 2.42, -3.143, 1.089);
  block(steel6, 0.5, 0.077, 2.19, -5.162, 0.504);
  block(teak, 0.481, 0.044, 2.161, -5.181, 0.556);
  for (const c of [cleats[0], cleats[1], cleats[2], cleats[2].clone().setZ(-cleats[2].z)]) {
    block(steel6, 0.31, 0.087, 0.111, c.x, c.y, c.z);
    block(rail, 0.116, 0.181, 0.12, c.x, c.y - 0.067, c.z);
  }
  for (const s of [-1, 1]) {
    const h = open ? 0.447 : fishing ? 0.77 : 0.592;
    const steps2 = fast ? 5 : 9;
    let last;
    for (let j = 0; j <= steps2; j++) {
      const t2 = 0.025 + j * 0.945 / steps2, x = xf(t2), z = s * beam(x, type) * 0.953;
      const top3 = [x, sheer(x) + h, z];
      if (!fast || j % 2 === 0 || j === steps2) tube(steel6, [x, sheer(x) - 0.041, z], top3, 0.028);
      if (last) tube(steel6, last, top3, 0.027);
      last = top3;
    }
    for (let j = 0; j < 3; j++) {
      const x = -3.476 + j * 2.17, z = s * (beam(x, type) + 0.17), lo = 0.447 + j % 2 * 0.13;
      if (!fast) tube(rail, [x, sheer(x) + h, z - s * 0.222], [x, lo + 0.214, z], 0.015);
      cyl(deck2, j === 2 ? canvas : chalk6, 0.146, 0.514, x, lo + 0.187, z, "y", 7);
      cyl(deck2, rail, 0.13, 0.109, x, lo + 0.444, z, "y", 7);
    }
  }
  if (!fast) {
    for (let i = 0; i < 5; i++) block(steel6, 0.057, 0.443, 0.031, -5.193, 0.704 + i * 0.072, 0.598 + i * 0.071);
    for (let i = 0; i < 12; i++) block(sofa, 2.934, 0.025, 0.025, -3.15, 1.134, (i - 5.5) * 0.162);
  }
  if (yacht) {
    roof(chalk6, -2.079, 3.07, 0.974, 1.553, 1.23, 0.176, 0.447, 1.083);
    roof(glass12, -1.903, 2.62, 1.553, 1.941, 1.095, 0.214, 0.617, 0.94);
    roof(light4, -1.75, 2.119, 1.941, 2.043, 1.039, 0.04, 0.043, 1.038);
    block(hatch2, 0.87, 0.057, 0.714, -0.63, 2.071);
    tube(light4, [0.736, 1.175, 0], [0.736, y, 0], 0.067, 8);
    tube(steel6, [0.736, 2.812, 0], [-3.518, 2.842, 0], 0.082);
    for (let j = 0; j < 3; j++) {
      const h = j === 1 ? 0.135 : 0.114;
      sphere(trim4, color5, 2.141, h, 0.128, -1.36, 2.92 + j * 0.11, j === 2 ? 0 : j === 1 ? -0.084 : 0.083, fast ? 8 : 13);
    }
    block(steel6, 0.108, 0.124, 3.047, 0.736, y * 0.586);
    block(chalk6, 0.068, 0.097, 2.356, 0.736, y * 0.817);
    tube(steel6, [0.736, y, 0], [4.911, 1.476, 0], 0.028);
    tube(light4, [0.776, y - 0.547, 0], [4.766, 1.47, 0], 0.063);
    for (const s of [-1, 1]) {
      tube(rail, [0.736, y, 0], [-4.92, 1.159, 1.16 * s], 0.024);
      tube(steel6, [0.736, y * 0.586, 1.501 * s], [1.321, 1.044, 1.477 * s], 0.026);
      tube(steel6, [0.736, y * 0.586, 1.501 * s], [0.736, y * 0.817, s * 1.156], 0.022);
      tube(steel6, [0.736, y * 0.817, s * 1.156], [0.736, y, 0], 0.022);
      block(teak, 2.64, 0.343, 0.416, -3.493, 1.265, s * 0.877);
      tube(chalk6, [-1.704, 1.422, s * 1.099], [-1.576, 1.981, s * 0.969], 0.072);
      tube(chalk6, [0.431, 1.49, s * 1.118], [0.456, 1.95, s * 0.947], 0.058);
      block(glass12, 0.169, 0.275, 0.076, -3.25, 1.367, s * 1.076);
    }
    if (!fast) for (let j = 0; j < 5; j++) block(sofa, 0.069, 0.47, 0.486, -2.98 + j * 0.74, 2.986);
    cyl(deck2, steel6, 0.103, 0.65, -3.071, 1.455, 0);
    const wheel2 = new T76.TorusGeometry(0.4, 0.03, 4, 15).rotateY(Math.PI / 2);
    mesh(deck2, wheel2, steel6, -3.196, 1.797, 0);
    for (const a of [-1, 1]) tube(steel6, [-3.194, 1.505, -a * 0.286], [-3.194, 2.084, a * 0.286], 0.026);
  } else if (fishing) {
    roof(chalk6, -1.07, 2.921, 0.91, 1.97, 1.449, 0.03, 0.506, 1.196);
    roof(glass12, -1.04, 2.415, 1.97, 2.896, 1.196, 0.035, 0.216, 1.182);
    roof(light4, -1.291, 2.553, 2.89, 3.093, 1.399, 0, 0.044, 1.374);
    block(canvas, 3.924, 0.086, 2.812, 0.57, 3.094);
    for (const s of [-1, 1]) {
      tube(light4, [-1.034, 1.958, s * 1.195], [-1.031, 2.931, s * 1.178], 0.077);
      tube(light4, [2.389, 1.925, s * 1.22], [2.171, 2.911, s * 1.151], 0.094);
      for (let i = 0; i < 2; i++) block(rail, 0.111, 1.092, 0.113, 0.17 + i * 0.991, 2.457, s * 1.185);
      block(chalk6, 0.138, 0.913, 0.176, -3.962, 1.591, s * 1.139);
      block(rail, 0.971, 0.148, 0.201, -3.864, 2.006, s * 1.142);
      tube(steel6, [-1.19, 3.073, s * 1.149], [-3.522, 2.66, s * 1.369], 0.059);
      tube(steel6, [-3.541, 2.678, s * 1.37], [-3.541, 1.023, s * 1.37], 0.041);
      for (let j = 0; j < 3; j++) block(j === 0 ? steel6 : j === 2 ? canvas : teak, 0.723, 0.321, 0.684, -2.251, 1.292 + j * 0.338, s * 0.67);
    }
    tube(light4, [0.34, 2.972, 0], [0.34, y, 0], 0.079);
    block(chalk6, 0.39, 0.197, 1.697, 0.34, 4.6);
    sphere(deck2, light4, 0.349, 0.357, 0.349, 1.521, 3.41, 0, 8);
    tube(steel6, [-0.61, 3.063, 0.861], [-1.5, 5.041, 0.861], 0.031);
    tube(light4, [2.386, 1.927, 0], [2.211, 2.897, 0], 0.061);
    tube(steel6, [-3.53, 2.66, 1.396], [-3.53, 2.66, -1.396], 0.057);
    const hoop2 = mesh(deck2, new T76.TorusGeometry(0.337, 0.091, 5, 17), ink7(16142367), -1.13, 2.317, -0.57);
    hoop2.rotation.y = Math.PI / 2;
  } else {
    roof(light4, -0.202, 3.421, 0.953, 1.43, 1.33, 0.061, 0.474, 1.259);
    roof(glass12, -1.981, 1.698, 1.42, 2.249, 1.352, 0.44, 0.882, 1.207);
    block(teak, 0.941, 0.106, 2.71, -5.029, 0.714);
    block(sofa, 0.66, 0.42, 2.582, -4.507, 1.354);
    block(canvas, 0.425, 0.268, 2.487, -4.561, 1.622);
    block(sofa, 1.549, 0.143, 1.353, 2.131, 1.496);
    block(chalk6, 3.876, 0.136, 2.691, -0.856, 2.585);
    block(canvas, 3.947, 0.108, 2.756, -0.854, 2.701);
    block(chalk6, 1.128, 0.196, 0.72, -1.04, 2.844);
    cyl(deck2, steel6, 0.074, 0.489, -1.04, 3.156, 0);
    block(light4, 0.369, 0.168, 1.116, -1.04, 3.428);
    for (const s of [-1, 1]) {
      block(chalk6, 2.311, 0.529, 0.301, -0.885, 1.256, s * 1.284);
      tube(steel6, [1.717, 1.367, s * 1.371], [0.544, 2.541, s * 1.131], 0.061);
      tube(light4, [-2.425, 1.103, s * 1.306], [-1.934, 2.529, s * 1.261], 0.142);
      tube(steel6, [-2.42, 1.28, s * 1.214], [-2.573, 2.543, s * 1.254], 0.037);
      block(canvas, 0.486, 0.157, 1.061, -2.925, 1.571, s * 0.78);
    }
  }
  for (const s of [-1, 1]) {
    cyl(deck2, steel6, 0.157, 0.107, 4.086, 1.347, s * 0.46, "y", 7);
    if (!fast) for (let i = 0; i < 4; i++) {
      const x = -3.267 + i * 1.62;
      cyl(cabin, glass12, 0.127, 0.056, x, 0.717, s * beam(x, type) * 0.971, "z", 9);
    }
  }
  const lit = group(body);
  sphere(lit, light4, 0.126, 0.147, 0.126, yacht ? 0.736 : fishing ? 0.34 : -1.04, y, 0, 7);
  function merge(g) {
    const finish = mat(16777215, 0.44, 0.1, { vertexColors: true });
    batch(g, false, () => finish);
    return g.children[0].geometry;
  }
  return { coat: merge(trim4), parts: merge(deck2), glass: merge(cabin), light: merge(lit) };
}


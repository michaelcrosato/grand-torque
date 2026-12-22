// src/view/pitkit.ts
const T34=__webgpu;
function uniforms() {
  return {
    red: mat(14103577),
    signal: mat(16736295),
    blue: mat(2240317),
    navy: mat(1251618),
    piping: mat(11910850),
    leather: mat(1053465, 0.75),
    zip: mat(15704087),
    alloy: mat(12104874, 0.28, 0.79),
    white: mat(16118764),
    visor: mat(1585219, 0.117, 0.713),
    shell: mat(16249832, 0.284, 0.37),
    pack: mat(16777215, 0.77, 0.015, { vertexColors: true, side: T34.DoubleSide })
  };
}
var combine = (m) => (a) => a === m.visor || a === m.alloy || a === m.shell ? a : m.pack;
function surface3(data, fold = 0, power = 1) {
  const sign = (n) => Math.sign(n) * Math.abs(n) ** power;
  return (a, y, lift = 0) => {
    const shape = (col) => smoothLookup(data, y, col);
    const r = lift + fold * (Math.sin(84 * y + 1.54 * Math.sin(3 * a)) + 0.41 * Math.sin(161 * y - 3.55 * a) + 0.68 * Math.sin(5 * a + 14 * y));
    return [sign(Math.sin(a)) * (shape(1) + r), y, sign(Math.cos(a)) * (shape(2) + r) + shape(3)];
  };
}
function panel2(p, m, at3, min5, max11, from, to, lift = 0, n = 26, k = 8) {
  if (globalThis.__matrixLite) {
    n = n > 14 ? Math.ceil(n * 0.6) : n;
    k = k > 14 ? Math.ceil(k * 0.6) : k;
  }
  return mesh(p, gridGeo(n, k, (i, j) => at3(min5 + (max11 - min5) * i / n, from + (to - from) * j / k, lift)), m);
}
function stitch(p, m, at3, a, b, x, y, r = 156e-5, lift = 35e-4, steps2 = 10) {
  const pts = [];
  for (let n = 0; n <= steps2; n++) pts.push(at3(a + (b - a) * n / steps2, x + (y - x) * n / steps2, lift));
  return line(p, m, pts, r, 5, steps2 + 3);
}
function jacket(m) {
  const root = new T34.Group();
  const body = surface3([
    [-0.063, 0.135, 0.102, 0],
    [0.021, 0.174, 0.128, 0],
    [0.094, 0.158, 0.112, -4e-3],
    [0.14, 0.17, 0.126, -3e-3],
    [0.198, 0.168, 0.126, -3e-3],
    [0.266, 0.177, 0.13, 0],
    [0.376, 0.205, 0.132, -0.014],
    [0.447, 0.214, 0.115, -0.02],
    [0.492, 0.185, 0.102, -9e-3],
    [0.526, 0.108, 0.092, -7e-3],
    [0.55, 0.081, 0.071, 0]
  ], 242e-5, 0.87);
  panel2(root, m.red, body, 0, TAU, -0.063, 0.55, 0, 40, 32);
  panel2(root, m.navy, body, 0, TAU, 0.063, 0.117, 6e-3, 28, 3);
  panel2(root, m.blue, body, 0, TAU, 0.448, 0.546, 4e-3, 30, 4);
  panel2(root, m.signal, body, 0, TAU, 0.413, 0.448, 52e-4, 34, 3);
  panel2(root, m.white, body, 0, TAU, 0.389, 0.416, 5e-3, 34, 2);
  stitch(root, m.piping, body, Math.PI, Math.PI, 0.121, 0.494, 38e-4);
  const neck2 = cyl(root, m.navy, 0.103, 0.12, 0, 0.543, -9e-3, "y", 20, 0.092);
  neck2.scale.z = 0.878;
  ring(root, m.piping, 0.103, 24e-4, 0, 0.557, -9e-3, "y", 26).scale.y = 0.878;
  for (const d of [-1, 1]) {
    panel2(root, m.blue, body, d * Math.PI * 0.466 - 0.438, d * Math.PI * 0.466 + 0.438, 0.121, 0.405, 4e-3, 7, 16);
    stitch(root, m.piping, body, 1.028 * d, 1.028 * d, 0.127, 0.392);
    stitch(root, m.navy, body, 0.754 * d, 0.895 * d, 0.186, 0.378, 18e-4);
    stitch(root, m.white, body, 2.16 * d, 2.16 * d, 0.192, 0.389);
    box(root, m.leather, 0.063, 0.093, 0.049, d * 0.16, 0.091, 0.066, 0.012).rotation.y = d * 1.22;
    box(root, m.red, 0.019, 0.056, 0.035, d * 0.177, 0.11, 0.073, 6e-3);
  }
  panel2(root, m.blue, body, -0.675, 0.675, 0.206, 0.372, 64e-4, 14, 8);
  for (const h of [0.213, 0.365]) stitch(root, m.piping, body, -0.614, 0.614, h, h, 148e-5, 81e-4);
  for (const a of [-0.29, -0.014]) {
    mesh(root, gridGeo(5, 7, (i, j) => body(a + 0.047 * i + 0.029 * j, 0.233 + 0.0159 * j, 89e-4)), a < -0.1 ? m.white : m.signal);
  }
  box(root, m.leather, 0.104, 0.127, 0.05, 0.128, 0.173, 0.12, 0.014).rotation.y = 0.475;
  box(root, m.blue, 0.089, 0.087, 0.019, 0.139, 0.174, 0.146, 6e-3).rotation.y = 0.475;
  box(root, m.signal, 0.022, 0.012, 0.012, 0.152, 0.208, 0.152, 4e-3);
  line(root, m.leather, [[0.125, 0.221, 0.128], [0.155, 0.349, 0.102], [0.19, 0.444, 0.083], [0.136, 0.503, 0.068], [0.105, 0.534, 0.014]], 8e-3, 7, 12);
  batch(root, true, combine(m));
  return root;
}
function helmet(m) {
  const r = new T34.Group();
  const head = surface3([
    [-0.146, 0.067, 0.082, -7e-3],
    [-0.12, 0.121, 0.151, -0.026],
    [-0.083, 0.136, 0.174, -0.025],
    [-0.023, 0.144, 0.175, -9e-3],
    [0.041, 0.142, 0.168, -3e-3],
    [0.097, 0.122, 0.138, 4e-3],
    [0.139, 0.086, 0.095, 8e-3],
    [0.155, 0.048, 0.059, 8e-3],
    [0.162, 1e-3, 1e-3, 8e-3]
  ], 0, 0.963);
  panel2(r, m.shell, head, 0, TAU, -0.143, 0.162, 0, 40, 21);
  panel2(r, m.blue, head, 0, TAU, -0.133, -0.109, 16e-4, 32, 3);
  for (let k = 0; k < 2; k++) {
    const glass12 = gridGeo(30, 8, (i, j) => {
      const x = (i / 15 - 1) * (1.457 - k * 0.057);
      const lo = -0.062 + 0.041 * smooth(0.32, 1.48, Math.abs(x)) + 8e-3 * k, hi = 0.057 - 0.026 * smooth(0.5, 1.48, Math.abs(x)) - 8e-3 * k;
      return head(Math.PI + x, lo + (hi - lo) * j / 8, 36e-4 + 34e-4 * k);
    });
    mesh(r, glass12, k ? m.visor : m.navy);
  }
  stitch(r, m.white, head, 2.418, 3.864, 0.061, 0.061, 66e-4, 9e-3);
  for (const d of [-1, 1]) {
    const x = 1.43 * d;
    cyl(r, m.navy, 0.058, 0.024, 0.139 * d, 2e-3, 0.013, "x", 23);
    cyl(r, m.red, 0.047, 0.028, 0.14 * d, 2e-3, 0.013, "x", 21);
    cyl(r, m.blue, 0.037, 0.034, 0.141 * d, 2e-3, 0.013, "x", 20);
    cyl(r, m.alloy, 0.015, 0.037, 0.142 * d, 2e-3, 0.013, "x", 16);
    panel2(r, m.navy, head, x - 0.32, x + 0.32, -0.099, -0.075, 3e-3, 8, 2);
    stitch(r, m.white, head, x - 0.168, x + 0.168, -0.087, -0.087, 2e-3, 4e-3);
    panel2(r, m.blue, head, d * 0.271 - 0.113, d * 0.271 + 0.113, -0.105, 0.161, 21e-4, 4, 22);
    panel2(r, m.red, head, d * 0.082 - 0.056, d * 0.082 + 0.056, -0.104, 0.161, 22e-4, 4, 22);
    for (const v of [0.081, 0.095, 0.109]) stitch(r, m.blue, head, d * 0.513, d * 0.813, v, v - 3e-3, 36e-4);
  }
  box(r, m.navy, 0.09, 0.031, 0.019, 0, -0.092, 0.143, 9e-3);
  for (let k = -1; k <= 1; k++) box(r, m.piping, 0.014, 8e-3, 2e-3, k * 0.021, -0.091, 0.153);
  line(r, m.navy, [[0.155, 0.011, 8e-3], [0.13, -0.043, 0.121], [0.104, -0.12, 0.128], [0.064, -0.161, 0.084], [0.049, -0.146, 0.041]], 74e-4, 7, 14);
  batch(r, true, combine(m));
  return r;
}
function trousers(m) {
  const r = new T34.Group();
  const belt = surface3([[0.284, 0.059, 0.064, 0.041], [0.31, 0.142, 0.105, 0.015], [0.359, 0.19, 0.131, 0.011], [0.421, 0.209, 0.144, 4e-3], [0.469, 0.186, 0.129, 0], [0.512, 0.16, 0.116, 0]], 28e-4, 0.871);
  panel2(r, m.blue, belt, 0, TAU, 0.284, 0.512, 0, 28, 15);
  panel2(r, m.navy, belt, -1.13, 1.13, 0.322, 0.435, 3e-3, 18, 8);
  stitch(r, m.leather, belt, 0, 0, 0.308, 0.466, 26e-4);
  stitch(r, m.piping, belt, -1.13, 1.13, 0.435, 0.435, 13e-4, 6e-3);
  for (const d of [-1, 1]) {
    panel2(r, m.blue, belt, d * 0.69 - 0.315, d * 0.69 + 0.315, 0.339, 0.412, 61e-4, 7, 4);
    stitch(r, m.leather, belt, d * 0.691 - 0.32, d * 0.691 + 0.32, 0.393, 0.393, 36e-4, 73e-4);
  }
  for (const side2 of [-1, 1]) {
    const leg = group(r, side2 * 0.137, 0.434, 0);
    const front = side2 > 0;
    const knee = V(side2 * 0.055, front ? -0.081 : -0.326, front ? -0.296 : -0.177);
    const ankle = V(side2 * 0.042, -0.336, front ? -0.215 : 0.175);
    const thigh = surface3([[0, 0.091, 0.108, 0], [0.17, 0.106, 0.112, 0], [0.47, 0.088, 0.094, 0], [0.8, 0.072, 0.079, 0], [0.98, 0.07, 0.074, 0]], 29e-4, 0.906);
    const trousers2 = group(leg);
    trousers2.scale.y = knee.length();
    trousers2.quaternion.setFromUnitVectors(V(0, 1, 0), knee.clone().normalize());
    panel2(trousers2, m.blue, thigh, 0, TAU, 0, 0.985, 0, 20, 18);
    stitch(trousers2, m.red, thigh, Math.PI * 0.53 * side2, Math.PI * 0.45 * side2, 0.136, 0.932, 5e-3, 3e-3, 17);
    const shin = group(leg, ...knee.toArray());
    const b = ankle.clone().sub(knee);
    shin.scale.y = b.length();
    shin.quaternion.setFromUnitVectors(V(0, 1, 0), b.normalize());
    const calf = surface3([[0, 0.076, 0.073, 0], [0.26, 0.078, 0.083, 0], [0.53, 0.067, 0.069, 0], [0.8, 0.054, 0.057, 0], [0.99, 0.057, 0.057, 0]], 23e-4, 0.88);
    panel2(shin, m.red, calf, 0, TAU, 0, 0.99, 0, 17, 16);
    panel2(shin, m.navy, calf, 0, TAU, 0.593, 0.902, 4e-3, 16, 5);
    panel2(shin, m.white, calf, 0, TAU, 0.655, 0.721, 5e-3, 16, 3);
    const cap = group(leg, ...knee.toArray());
    cap.rotation.x = front ? 0 : -1.07;
    sphere(cap, m.blue, 0.084, 0.084, 0.081);
    sphere(cap, m.leather, 0.082, 0.087, 0.053, 0, 2e-3, -0.043);
    for (let k = -1; k <= 1; k++) box(cap, m.blue, 0.098, 0.016, 0.012, 0, 0.025 * k, -0.091 + 3e-3 * Math.abs(k), 6e-3);
    const boot = group(leg, ...ankle.toArray());
    boot.rotation.y = front ? -0.112 : Math.PI - 0.092;
    box(boot, m.leather, 0.129, 0.14, 0.145, 0, -0.013, 0, 0.049);
    box(boot, m.leather, 0.136, 0.091, 0.24, 0, -0.034, -0.051, 0.043);
    box(boot, m.blue, 0.136, 0.041, 0.077, 0, -0.038, -0.138, 0.018);
    box(boot, m.leather, 0.141, 0.026, 0.249, 0, -0.082, -0.054, 0.011);
    box(boot, m.white, 0.135, 9e-3, 0.202, 0, -0.072, -0.062, 4e-3);
    for (let k = -1; k <= 1; k++) box(boot, m.piping, 0.084, 7e-3, 0.011, 0, 0.013 - k * 7e-3, -0.084 - k * 0.018, 3e-3);
  }
  box(r, m.navy, 0.582, 0.017, 0.754, 0, -4e-3, 0.012, 8e-3);
  for (const dx2 of [-1, 1]) {
    box(r, m.zip, 0.018, 0.014, 0.699, dx2 * 0.28, 4e-3, 0.012, 6e-3);
    for (let n = -1; n <= 1; n++) cyl(r, m.leather, 0.012, 0.032, dx2 * 0.239, -6e-3, n * 0.295, "x", 9);
  }
  batch(r, true, combine(m));
  return r;
}
function arm2(m, fore) {
  const r = new T34.Group();
  const form2 = surface3(fore ? [[-0.5, 0.062, 0.06, 0], [-0.24, 0.067, 0.065, 0], [0.218, 0.046, 0.053, 0], [0.436, 0.048, 0.051, 0], [0.5, 0.043, 0.046, 0]] : [[-0.641, 0.026, 0.029, 0], [-0.532, 0.083, 0.085, 0], [-0.38, 0.092, 0.094, 0], [-0.263, 0.09, 0.085, 0], [0.211, 0.068, 0.077, 0], [0.5, 0.061, 0.067, 0]], 141e-5, 0.951);
  panel2(r, fore ? m.blue : m.red, form2, 0, TAU, fore ? -0.5 : -0.641, 0.5, 0, 24, 25);
  if (fore) {
    panel2(r, m.leather, form2, 0, TAU, 0.179, 0.495, 33e-4, 19, 5);
    panel2(r, m.signal, form2, 0, TAU, 0.195, 0.247, 46e-4, 20, 2);
    panel2(r, m.piping, form2, 0, TAU, -0.338, -0.307, 4e-3, 20, 2);
  } else {
    panel2(r, m.navy, form2, 0, TAU, -0.372, -0.18, 39e-4, 24, 8);
    for (const y of [-0.307, -0.234]) panel2(r, m.white, form2, 0, TAU, y - 0.021, y + 0.014, 63e-4, 24, 3);
  }
  batch(r, true, combine(m));
  return r;
}
function hand(m, d) {
  const r = new T34.Group();
  sphere(r, m.leather, 0.049, 0.042, 0.066, 0, 0, 0.016, 14);
  for (let k = -1; k <= 1; k++) box(r, m.blue, 0.018, 0.012, 0.058, k * 0.021, 0.037, 7e-3, 6e-3);
  for (let k = 0; k < 4; k++) {
    const x = (k - 1.5) * 0.021;
    const tip = -0.069 - 0.017 * Math.sin(k * Math.PI / 3);
    rod(r, m.leather, [x, 5e-3, -9e-3], [x, 1e-3, tip], 0.014, 0.012);
    rod(r, m.leather, [x, 1e-3, tip], [x, -0.032, tip - 0.014], 0.012, 0.011);
    box(r, m.piping, 0.013, 8e-3, 0.019, x, 0.012, tip + 0.016, 3e-3);
  }
  rod(r, m.navy, [-d * 0.027, 1e-3, 0.031], [-d * 0.056, -0.023, -0.015], 0.021, 0.018);
  rod(r, m.leather, [-d * 0.055, -0.023, -0.015], [-d * 0.046, -0.046, -0.044], 0.018, 0.014);
  batch(r, true, combine(m));
  return r;
}
function wrench(m) {
  const r = new T34.Group();
  cyl(r, m.zip, 0.048, 0.196, 0, 0, 0, "z", 17);
  cyl(r, m.navy, 0.052, 0.073, 0, 0, 0.067, "z", 18);
  cyl(r, m.blue, 0.048, 0.036, 0, 0, 0.101, "z", 16);
  cyl(r, m.alloy, 0.043, 0.056, 0, 0, -0.094, "z", 16, 0.037);
  cyl(r, m.leather, 0.025, 0.086, 0, 0, -0.153, "z", 12);
  cyl(r, m.alloy, 0.033, 0.045, 0, 0, -0.171, "z", 14);
  ring(r, m.signal, 0.033, 4e-3, 0, 0, -0.181, "z", 12);
  box(r, m.leather, 0.063, 0.128, 0.059, 0, -0.089, 0.027, 0.012);
  box(r, m.navy, 0.088, 0.059, 0.107, 0, -0.156, 0.042, 0.012);
  box(r, m.zip, 0.081, 0.026, 0.106, 0, -0.17, 0.042, 9e-3);
  for (let k = 0; k < 4; k++) ring(r, m.leather, 0.052, 3e-3, 0, 0, 0.045 + 0.013 * k, "z", 16);
  batch(r, true, combine(m));
  return r;
}
function tailor(m) {
  return { jacket: jacket(m), helmet: helmet(m), lower: trousers(m), sleeve: arm2(m, false), cuff: arm2(m, true), left: hand(m, -1), right: hand(m, 1), driver: wrench(m) };
}


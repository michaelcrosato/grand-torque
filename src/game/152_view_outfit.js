// src/view/outfit.ts
var piping = 14868691;
var zip = 3485483;
var trim2 = 10761247;
var graphite = 2106923;
function shoes() {
  const f = new Figure();
  f.loft(1974565, 12, [[0.03, 0, 0, 0.131, 0.065], [0.03, 0.018, 0, 0.142, 0.073], [0.036, 0.029, 0, 0.138, 0.074]]);
  f.loft(3289139, 12, [
    [0.034, 0.018, 0, 0.136, 0.071],
    [0.036, 0.056, 0, 0.129, 0.076],
    [5e-3, 0.091, 0, 0.095, 0.073],
    [-0.013, 0.119, 0, 0.061, 0.066],
    [-0.017, 0.174, 0, 0.058, 0.061]
  ]);
  f.loft(4604740, 10, [[4e-3, 0.115, 0, 0.074, 0.069], [-3e-3, 0.137, 0, 0.073, 0.071]]);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const x = 0.074 - i * 0.014;
    f.joint(6906459, [x, 0.087 + i * 4e-3, 0.042 * s], [x, 0.108 + i * 6e-3, -s * 3e-3], 5e-3, 5e-3, 5);
  }
  return f.finish("Course boot");
}
function outfit(f, c, sides2, light4) {
  const { h, lean, cap, staff, head, hair: hair2, shirt, trousers: trousers2 } = c;
  const center = lean * 0.4;
  const n = light4 ? 7 : 10;
  const hand2 = staff ? cream : head;
  const lower2 = staff ? 10367518 : trousers2;
  const belt = staff ? 3418924 : 3355704;
  f.loft(trousers2, n, [[0, 0.843 * h, 0, 0.113, 0.151], [0, 0.936 * h, 0, 0.148, 0.188], [-0.011, 1.036 * h, 0, 0.149, 0.189]]);
  f.loft(shirt, n, [
    [0, 0.96 * h, 0, 0.138, 0.19],
    [0, 1.031 * h, 0, 0.153, 0.195],
    [0, 1.087 * h, 0, 0.123, 0.166],
    [center, 1.327 * h, 0, 0.149, 0.205],
    [center, 1.398 * h, 0, 0.125, 0.222],
    [center, 1.451 * h, 0, 0.107, 0.11]
  ]);
  f.loft(belt, n, [[0, 1.008 * h, 0, 0.151, 0.194], [0, 1.052 * h, 0, 0.152, 0.196]]);
  if (staff || !light4) {
    f.bevel(steel, 0.15, 1.028 * h, 0, 0.013, 0.021, 0.036, 6);
    for (const t2 of [1.18, 1.321]) {
      const x = center * (t2 - 1.08) * 4, w = t2 < 1.21 ? 0.195 : 0.214, r = t2 < 1.21 ? 0.146 : 0.159;
      f.loft(staff ? piping : shirt, n, [[x, (t2 - 0.019) * h, 0, r, w], [x, (t2 + 0.019) * h, 0, r, w]]);
    }
    const seam = [[0.149, 1.047 * h, 0], [0.139, 1.171 * h, 0], [center + 0.157, 1.321 * h, 0], [center + 0.094, 1.445 * h, 0]];
    if (staff) for (let j = 0; j < 3; j++) f.joint(zip, seam[j], seam[j + 1], 6e-3, 6e-3, 4);
  }
  f.loft(head, n, [[center, 1.404 * h, 0, 0.082, 0.076], [lean * 0.77, 1.569 * h, 0, 0.073, 0.068]]);
  f.loft(staff ? trim2 : shirt, n, [[center, 1.398 * h, 0, 0.114, 0.123], [center, 1.474 * h, 0, 0.093, 0.094]]);
  if (staff) {
    f.bevel(graphite, 0.13 + center, 1.278 * h, -0.107, 0.022, 0.057, 0.048);
    f.joint(graphite, [0.122 + center, 1.272 * h, -0.127], [0.121 + center, 1.418 * h, -0.159], 6e-3, 6e-3, 4);
    f.bevel(12699833, 0.151 + center, 1.291 * h, -0.107, 5e-3, 9e-3, 0.032, 5);
    f.bevel(2238002, 0.113 + center, 1.25 * h, 0.111, 0.028, 0.021, 0.047, 6);
    f.joint(cream, [0.137 + center, 1.25 * h, 0.084], [0.137 + center, 1.25 * h, 0.134], 6e-3, 6e-3, 4);
  }
  const y = 1.608 * h;
  f.loft(head, 10, [
    [lean + 0.028, y - 0.122, 0, 0.071, 0.061],
    [lean + 0.01, y - 0.051, 0, 0.115, 0.094],
    [lean, y + 0.052, 0, 0.116, 0.105],
    [lean - 0.012, y + 0.127, 0, 0.068, 0.069]
  ]);
  const hat = cap ? staff ? chalk : hair2 : hair2;
  f.loft(hat, n, [[lean - 0.036, y + 0.016, 0, 0.092, 0.099], [lean - 0.022, y + 0.083, 0, 0.124, 0.114], [lean - 0.015, y + 0.145, 0, 0.084, 0.081]]);
  f.bevel(head, lean + 0.119, y - 0.017, 0, 0.026, 0.042, 0.022, 6);
  if (!light4) f.bevel(7683629, lean + 0.119, y - 0.066, 0, 0.011, 7e-3, 0.031, 6);
  for (const s of [-1, 1]) {
    f.bevel(head, lean - 0.017, y - 0.012, 0.101 * s, 0.021, 0.038, 0.018, 6);
    if (staff || cap) {
      f.bevel(1517622, lean + 0.094, y + 0.018, 0.048 * s, 0.032, 0.035, 0.062, 8);
      f.joint(slate, [lean + 0.098, y + 0.029, 0.083 * s], [lean - 0.017, y + 0.015, 0.102 * s], 7e-3, 7e-3, 5);
    } else f.bevel(3679262, lean + 0.106, y + 0.016, 0.045 * s, 0.01, 0.011, 0.012, 5);
  }
  if (cap) {
    f.bevel(hat, lean + 0.11, y + 0.061, 0, 0.111, 0.016, 0.129, 9);
    if (staff) {
      f.loft(chalk, n, [[lean - 0.014, y + 0.06, 0, 0.153, 0.135], [lean - 0.013, y + 0.139, 0, 0.116, 0.109], [lean - 0.022, y + 0.169, 0, 0.069, 0.082]]);
      f.loft(graphite, n, [[lean - 0.014, y + 0.052, 0, 0.161, 0.137], [lean - 0.014, y + 0.067, 0, 0.162, 0.14]]);
      f.bevel(trim2, lean + 0.118, y + 0.101, 0, 0.015, 0.027, 0.023);
      for (const s of [-1, 1]) {
        f.bevel(graphite, lean - 0.01, y + 6e-3, 0.129 * s, 0.063, 0.083, 0.043);
        f.bevel(steel, lean - 8e-3, y + 9e-3, 0.16 * s, 0.042, 0.059, 0.017);
      }
      f.joint(graphite, [lean - 0.014, y - 0.022, 0.162], [lean + 0.136, y - 0.068, 0.036], 8e-3, 8e-3, 5);
      f.bevel(graphite, lean + 0.139, y - 0.066, 0.035, 0.027, 0.017, 0.017);
    }
  }
  for (let j = 0; j < 2; j++) {
    const { knee, ankle, elbow, wave } = sides2[j], s = j ? 1 : -1;
    const hip = [-0.013, 0.944 * h, s * 0.099];
    const shin = [ankle[0], 0.094, ankle[2]];
    f.joint(trousers2, hip, knee, 0.105, 0.087, n);
    f.bevel(trousers2, ...knee, 0.093, 0.09, 0.089, n);
    f.joint(trousers2, knee, shin, 0.088, 0.071, n);
    if (staff) {
      const leg = (t2) => [lerp(knee[0], shin[0], t2), lerp(knee[1], shin[1], t2), lerp(knee[2], shin[2], t2)];
      f.joint(piping, leg(0.343), leg(0.457), 0.088, 0.088, n);
      f.joint(trim2, leg(0.472), leg(0.493), 0.088, 0.088, n);
      f.joint(lower2, leg(0.816), leg(0.889), 0.079, 0.079, n);
      f.bevel(trim2, hip[0] + 0.035, 0.817 * h, s * 0.183, 0.082, 0.108, 0.024, 7);
    }
    const shoulder2 = [center, 1.39 * h, 0.188 * s];
    f.bevel(shirt, ...shoulder2, 0.103, 0.083, 0.081, n);
    f.joint(shirt, shoulder2, elbow, 0.09, 0.069, n);
    f.bevel(shirt, ...elbow, 0.071, 0.068, 0.068, 7);
    if (staff) {
      const stripe2 = (t2) => [lerp(shoulder2[0], elbow[0], t2), lerp(shoulder2[1], elbow[1], t2), lerp(shoulder2[2], elbow[2], t2)];
      f.joint(piping, stripe2(0.629), stripe2(0.762), 0.081, 0.079, n);
    }
    if (!wave) {
      const target = [0.281, 1.098 * h, s * 0.217];
      f.joint(staff ? shirt : head, elbow, target, 0.063, 0.045, 7);
      f.bevel(hand2, ...target, 0.067, 0.048, 0.047, 7);
      f.bevel(hand2, target[0] + 8e-3, target[1] + 0.031, target[2] - 0.024 * s, 0.041, 0.026, 0.031, 6);
    }
  }
}
function sleeve2() {
  const f = new Figure();
  f.loft(16777215, 8, [[0, -0.511, 0, 0.065, 0.062], [0, -0.21, 0, 0.073, 0.067], [0, 0.32, 0, 0.056, 0.057], [0, 0.506, 0, 0.051, 0.051]]);
  f.loft(8421504, 8, [[0, 0.331, 0, 0.058, 0.062], [0, 0.46, 0, 0.058, 0.06]]);
  return f.finish("Raised sleeve");
}
function raisedHand() {
  const f = new Figure();
  f.bevel(16777215, 0, 0.011, 0, 0.057, 0.078, 0.047, 8);
  f.bevel(16119020, 0.031, -9e-3, 0.029, 0.042, 0.042, 0.034, 7);
  f.loft(13158857, 8, [[0, -0.068, 0, 0.054, 0.048], [0, -0.046, 0, 0.055, 0.052]]);
  return f.finish("Raised hand");
}


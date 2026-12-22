// src/view/pilot.ts
const T38=__webgpu;
function driverHelmet(pilot, e2, high, decal2, shades) {
  const [x, y, z] = cars_default[e2.model].cockpit;
  const head = group(pilot, x, y, z), r = group(head);
  r.rotation.y = Math.PI / 2;
  const shell = mat(e2.model === "miro" ? 15783594 : 16052711, 0.21, 0.18);
  const dark3 = mat(1054751, 0.583);
  const visor = mat(1585728, 0.102, 0.793);
  const nickel = mat(11907752, 0.246, 0.651);
  const helmet2 = surface3([
    [-0.145, 0.078, 0.099, 0.019],
    [-0.127, 0.118, 0.145, 0.031],
    [-0.09, 0.133, 0.163, 0.027],
    [-0.044, 0.138, 0.165, 0.015],
    [1e-3, 0.14, 0.163, 8e-3],
    [0.051, 0.135, 0.152, 5e-3],
    [0.087, 0.122, 0.138, 0],
    [0.122, 0.095, 0.109, -4e-3],
    [0.153, 0.054, 0.06, -9e-3],
    [0.163, 0.012, 0.015, -9e-3],
    [0.164, 1e-3, 1e-3, -9e-3]
  ], 0, 0.951);
  panel2(r, shell, helmet2, 0, TAU, -0.144, 0.164, 0, high ? 46 : 21, high ? 38 : 14);
  panel2(r, dark3, helmet2, 0, TAU, -0.14, -0.121, 21e-4, high ? 38 : 21, 2);
  panel2(r, decal2, helmet2, 0, TAU, -0.122, -0.104, 38e-4, high ? 44 : 21, 2);
  const count2 = (rivals_default[e2.driver]?.pattern ?? 1) + 1;
  for (let k = 0; k < count2; k++) {
    const a = (k - (count2 - 1) * 0.5) * 0.286;
    for (const j of [0, 1]) {
      const center = j ? Math.PI - a : a;
      const half2 = j ? 0.102 : 0.118;
      panel2(r, decal2, helmet2, center - half2, center + half2, j ? -0.13 : 0.045, 0.164, high ? 28e-4 : 6e-3, high ? 5 : 2, high ? 23 : 10);
    }
  }
  for (let k = high ? 0 : 1; k <= 1; k++) {
    grid(r, k ? visor : dark3, high ? 36 : 17, high ? 9 : 4, (u, v) => {
      const a = (2 * u - 1) * (1.485 - 0.031 * k), b = smooth(0.253, 1.512, Math.abs(a));
      return helmet2(a, lerp(-0.041 + 0.025 * b + 56e-4 * k, 0.063 - 0.032 * b - 56e-4 * k, v), 55e-4 + 38e-4 * k);
    });
  }
  if (high) {
    const shade2 = (a) => 0.0635 - 0.027 * smooth(0.288, 1.45, Math.abs(a));
    const edge3 = Array.from({ length: 37 }, (_, i) => {
      const a = (i / 18 - 1) * 1.21;
      return helmet2(a, shade2(a), 9e-3);
    });
    line(r, shell, edge3, 46e-4, 8, 39);
    for (const side2 of [-1, 1]) {
      const a = side2 * 1.484;
      cyl(r, dark3, 0.029, 0.014, side2 * 0.143, 2e-3, 0.02, "x", 20);
      cyl(r, nickel, 0.019, 0.018, side2 * 0.144, 2e-3, 0.02, "x", 20);
      cyl(r, dark3, 0.011, 0.019, side2 * 0.145, 2e-3, 0.02, "x", 6);
      panel2(r, dark3, helmet2, a - 0.208, a + 0.208, -0.089, -0.079, 33e-4, 9, 2);
      for (let j = 0; j < 3; j++) {
        const y2 = -0.066 - 0.011 * j;
        stitch(r, dark3, helmet2, 0.216 * side2, 0.578 * side2, y2, y2 + 6e-3, 29e-4, 34e-4);
      }
      stitch(r, decal2, helmet2, 0.82 * side2, 2.172 * side2, -0.096, -0.037, 84e-4, 24e-4, 15);
      stitch(r, dark3, helmet2, 0.71 * side2, 1.18 * side2, 0.084, 0.075, 56e-4, 22e-4, 9);
      stitch(r, nickel, helmet2, 0.738 * side2, 1.12 * side2, 0.084, 0.075, 17e-4, 71e-4, 9);
      panel2(r, decal2, helmet2, side2 * 2.16 - 0.034, side2 * 2.16 + 0.034, -0.083, 0.121, 3e-3, 4, 14);
    }
    box(r, dark3, 0.044, 0.028, 0.014, 0, -0.073, 0.189, 6e-3);
    for (let i = 0; i < 3; i++) box(r, nickel, 0.029, 2e-3, 5e-3, 0, -0.08 + i * 68e-4, 0.196, 1e-3);
  }
  const paint2 = shades ?? mat(16777215, 0.299, 0.174, { vertexColors: true, side: T38.DoubleSide });
  batch(head, true, (m) => high && m === visor ? visor : paint2);
  return head;
}
function harness(pilot, e2, m, suit, canvas, decal2) {
  const [x, y, z] = cars_default[e2.model].cockpit;
  const p = group(pilot, x - 0.015, y - 0.413, z);
  const g = group(p);
  g.rotation.y = Math.PI / 2;
  const base2 = surface3([
    [-0.162, 0.106, 0.104, 0.017],
    [-0.087, 0.194, 0.138, 0.014],
    [0.052, 0.164, 0.125, 0.012],
    [0.15, 0.18, 0.12, 4e-3],
    [0.195, 0.203, 0.121, 1e-3],
    [0.222, 0.193, 0.113, -4e-3],
    [0.24, 0.111, 0.097, -9e-3],
    [0.262, 0.091, 0.094, -0.012]
  ], 22e-4, 0.87);
  panel2(g, suit, base2, 0, TAU, -0.161, 0.25, 0, 28, 23);
  cyl(g, suit, 0.089, 0.115, 0, 0.255, -0.014);
  ring(g, canvas, 0.096, 0.014, 0, 0.248, -0.012, "y", 24);
  stitch(g, canvas, base2, 0, 0, -0.089, 0.237, 39e-4, 29e-4, 14);
  for (const side2 of [-1, 1]) {
    const path2 = [[-0.09, 0.2], [-0.066, 0.228], [-0.027, 0.248], [0.056, 0.245], [0.112, 0.207], [0.132, 0.124], [0.139, 0.044], [0.153, -0.041], [0.159, -0.087]];
    const tie = (i, v) => {
      const [x2, y2] = path2[i], spread = 0.041 + 0.067 * smooth(-0.1, 0.212, y2);
      return [x2, y2, side2 * (spread + 0.051 * (v - 0.5))];
    };
    grid(p, decal2, 8, 3, (u, v) => tie(Math.round(8 * u), v), side2 > 0);
    for (const edge3 of [0, 1]) line(p, canvas, path2.map((a, i) => tie(i, edge3)), 39e-4, 6, 14);
    box(p, m.trim, 0.019, 0.053, 0.071, 0.142, 0.073, side2 * 0.086, 4e-3).rotation.x = -0.31 * side2;
    box(p, m.dark, 0.021, 0.025, 0.046, 0.143, 0.074, side2 * 0.086, 4e-3).rotation.x = -0.31 * side2;
    sphere(p, suit, 0.199, 0.078, 0.085, 0.173, -0.105, side2 * 0.105, 16).rotation.z = 0.162;
  }
  cyl(p, m.chrome, 0.043, 0.024, 0.157, -0.093, 0, "x");
  cyl(p, m.dark, 0.033, 0.027, 0.16, -0.093, 0, "x");
  cyl(p, decal2, 0.018, 0.028, 0.162, -0.093, 0, "x");
  batch(p, true);
}
function gloves(parent, suit, glove, canvas, decal2) {
  const leather = mat(1120033), mesh10 = mat(3621207), seam = mat(9082275);
  const cloth = mat(16777215, 0.736, 0.034, { vertexColors: true, side: T38.DoubleSide });
  const result = [];
  for (const side2 of [-1, 1]) {
    const arm3 = group(parent), sleeve3 = group(parent), palm = group(parent), elbow = group(parent), shoulder2 = group(parent), wrist = group(parent);
    const bicep = surface3([[0, 0.064, 0.063, 0], [0.24, 0.07, 0.068, 0], [0.68, 0.055, 0.056, 0], [0.872, 0.059, 0.057, 0], [1, 0.054, 0.052, 0]], 24e-4);
    const hand2 = surface3([[0, 0.054, 0.055, 0], [0.148, 0.059, 0.055, 0], [0.389, 0.057, 0.054, 0], [0.783, 0.045, 0.048, 0], [1, 0.038, 0.038, 0]], 21e-4);
    for (const [at3, limb] of [[bicep, arm3], [hand2, sleeve3]]) {
      const local2 = group(limb, 0, -0.5, 0);
      panel2(local2, suit, at3, 0, TAU, 0, 1, 0, 20, 25);
      const a2 = -side2 * 1.72;
      panel2(local2, mesh10, at3, a2 - 0.355, a2 + 0.326, 0.042, 0.978, 11e-4, 5, 24);
      panel2(local2, seam, at3, a2 + 0.311, a2 + 0.356, 0.054, 0.952, 18e-4, 2, 22);
      const start2 = at3 === bicep ? 0.263 : 0.667;
      panel2(local2, leather, at3, 0, TAU, start2 - 0.035, start2 + 0.194, 32e-4, 26, 14);
      panel2(local2, decal2, at3, 0, TAU, start2, start2 + 0.087, 54e-4, 26, 7);
      panel2(local2, glove, at3, 0, TAU, start2 + 0.104, start2 + 0.14, 55e-4, 26, 3);
    }
    sphere(shoulder2, suit, 0.073, 0.074, 0.069);
    sphere(elbow, suit, 0.058, 0.054, 0.056);
    sphere(elbow, mesh10, 0.055, 0.03, 0.046, -6e-3, -0.031, 0);
    cyl(wrist, leather, 0.034, 1, 0, 0, 0, "y", 21, 0.041);
    cyl(wrist, mesh10, 0.042, 0.245, 0, -0.39, 0, "y", 21, 0.043);
    cyl(wrist, decal2, 0.044, 0.135, 0, -0.414, 0, "y", 21);
    sphere(wrist, leather, 0.039, 0.413, 0.04, 0, -0.286, 0);
    sphere(palm, leather, 0.037, 0.047, 0.033, -0.021, -2e-3, side2 * 0.017, 20);
    sphere(palm, glove, 0.037, 0.045, 0.026, -0.014, 2e-3, side2 * 0.027, 20);
    const patch3 = group(palm, -0.039, 2e-3, side2 * 0.031);
    patch3.rotation.y = side2 * 0.578;
    box(patch3, mesh10, 0.016, 0.068, 0.046, 0, 0, 0, 8e-3);
    box(patch3, decal2, 8e-3, 0.049, 0.041, -6e-3, 0, 0, 4e-3);
    for (const j of [-1, 1]) {
      box(patch3, glove, 4e-3, 6e-3, 0.026, -0.011, 8e-3 * j, 0, 2e-3).rotation.x = 0.415 * side2;
      box(patch3, leather, 5e-3, 0.067, 3e-3, -8e-3, 0, j * 0.021, 1e-3);
    }
    for (let j = 0; j < 4; j++) {
      const v = 0.031 - 0.0205 * j, h = 0.019 - 6e-3 * (j === 3 ? 1 : 0);
      const crease = group(palm, 0, v, side2 * (-2e-3 - 4e-3 * sq(j - 1.5) / 2.25));
      crease.rotation.x = -side2 * (j - 1.5) * 0.128;
      const r = j === 3 ? 0.01 : 0.011;
      const root = [3e-3, 0, side2 * 0.038], joint2 = [h + 8e-3, 0, side2 * 0.023], distal = [h + 0.016, 0, -side2 * 5e-3], tip2 = [h + 3e-3, 0, -side2 * 0.029];
      rod(crease, glove, root, joint2, r, r, 12);
      rod(crease, glove, joint2, distal, r, 0.0102, 12);
      rod(crease, leather, distal, tip2, 0.0101, 95e-4, 11);
      sphere(crease, glove, r, r, r, ...joint2, 12);
      sphere(crease, canvas, 0.0104, 0.01, 0.011, ...distal, 11);
      sphere(crease, leather, 98e-4, 99e-4, 0.0108, ...tip2, 11);
      line(crease, seam, [[-3e-3, 6e-3, side2 * 0.048], [0.012, 6e-3, side2 * 0.041], [0.027, 6e-3, side2 * 0.032]], 134e-5, 5, 5);
    }
    const u = [-0.043, -0.019, -5e-3 * side2], a = [-0.036, 0.016, -0.029 * side2], tip = [-0.014, 0.043, -0.036 * side2];
    rod(palm, glove, u, a, 0.022, 0.017, 16);
    rod(palm, glove, a, tip, 0.017, 0.014, 16);
    sphere(palm, glove, 0.018, 0.017, 0.018, ...a);
    sphere(palm, glove, 0.013, 0.016, 0.014, ...tip);
    line(palm, canvas, [[-0.054, -0.013, -0.02 * side2], [-0.045, 6e-3, -0.038 * side2], [-0.034, 0.026, -0.045 * side2], [-0.02, 0.04, -0.048 * side2]], 18e-4, 5, 8);
    for (const g of [arm3, sleeve3, palm, wrist, elbow]) batch(g, true, () => cloth);
    result.push({ side: side2, arm: arm3, sleeve: sleeve3, palm, elbow, shoulder: shoulder2, wrist });
  }
  return result;
}
function driveArms(arms, e2, q2, hands) {
  for (const a of arms) {
    const pose4 = grasp(e2, q2, a.side, hands?.[a.side < 0 ? 0 : 1]);
    between(a.arm, pose4.shoulder, pose4.elbow);
    between(a.sleeve, pose4.elbow, pose4.wrist);
    between(a.wrist, pose4.wrist, pose4.point);
    a.palm.position.copy(pose4.point);
    a.palm.quaternion.copy(pose4.palm);
    a.elbow.position.copy(pose4.elbow);
    a.shoulder.position.copy(pose4.shoulder);
  }
}


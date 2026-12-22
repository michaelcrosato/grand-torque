// src/view/footwell.ts
var floorHeight = (d) => clamp(d.cockpit[1] - 0.847, 0.203, 0.246);
var tunnelWidth = (d) => Math.min(0.218, 2 * (-d.cockpit[2] - 0.237));
function footwell(d) {
  const [x, y, z] = d.cockpit;
  const h = floorHeight(d);
  const forward = d.axles[0] - d.radius - 0.123;
  const bulkhead = Math.min(x + 0.909, forward);
  const pivot = y - 0.474;
  const height3 = h + Math.min(0.142, (pivot - h) * 0.404);
  const angle2 = 0.255;
  const length7 = pivot - height3;
  const centre3 = bulkhead - 0.112 - Math.max(0, length7 - 0.23) * 0.264;
  const axis = centre3 + 0.027;
  return { x, y, z, h, bulkhead, centre: centre3, pivot, height: height3, length: length7, axis, angle: angle2 };
}
function controlsUnderDash(root, inner, e2, m) {
  const d = cars_default[e2.model], { z, pivot, axis, length: length7, angle: angle2 } = footwell(d);
  const pedals = [];
  const pressed = mat(5528678, 0.51, 0.44), satin = mat(3422269, 0.55, 0.372), edge3 = mat(8884634, 0.369, 0.35);
  const detail = mat(16777215, 0.539, 0.295, { vertexColors: true });
  cyl(inner, m.trim, 0.012, 0.32, axis, pivot, z, "z");
  for (const side2 of [-1, 1]) box(inner, m.trim, 0.041, 0.073, 0.023, axis, pivot + 0.017, z + 0.145 * side2, 6e-3);
  for (let k = 0; k < 3; k++) {
    const arm3 = group(root, axis, pivot, z + (k - 1) * 0.102);
    const pad = group(arm3, -0.027, -length7, 0);
    pad.rotation.z = angle2;
    const shank = group(arm3);
    cyl(shank, m.trim, 0.019, 0.029, 0, 0, 0, "z", 16);
    const leg = length7 * 0.628;
    const core = [[0, 0, 0], [9e-3, -leg, 0], [-0.017, -length7 + 2e-3, 0]];
    for (let i = 0; i < 2; i++) {
      const a = core[i], b = core[i + 1], gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const body = group(shank, (a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, 0);
      body.rotation.z = Math.atan2(b[0] - a[0], a[1] - b[1]);
      box(body, satin, 0.019, gap + 4e-3, 0.023, 0, 0, 0, 3e-3);
      box(body, pressed, 4e-3, gap - 7e-3, 0.014, -9e-3, 0, 0, 15e-4);
      for (const side2 of [-1, 1]) box(body, m.trim, 27e-4, gap - 0.011, 2e-3, -0.0103, 0, side2 * 7e-3, 9e-4);
    }
    cyl(shank, satin, 0.014, 0.027, 9e-3, -leg, 0, "z", 16);
    cyl(shank, edge3, 53e-4, 4e-3, -46e-4, -leg, 0, "x", 15);
    cyl(shank, m.trim, 28e-4, 2e-3, -6e-3, -leg, 0, "x", 6);
    cyl(shank, m.trim, 0.0115, 0.031, -0.016, -length7 + 2e-3, 0, "z", 20);
    batch(arm3, true, () => detail);
    pedalHead(pad, e2.model, k);
    pedals.push(arm3);
  }
  return pedals;
}
function carpet(inner, e2, m, leather) {
  const d = cars_default[e2.model], { x, y, h, bulkhead } = footwell(d);
  const hw = d.width * 0.5, z = -d.cockpit[2];
  const width = (e2.model === "vela" ? 0.795 : 0.823) * hw;
  let light4;
  const soft = mat(e2.model === "miro" ? 4469034 : 2172203, 0.903, 0.048);
  const grip = mat(1447963, 0.784, 0.087);
  const c = mat(6449521, 0.401, 0.453);
  recess(inner, d, soft, x - 0.635, x + 1.119, h - 0.012, 0.024, 2 * width);
  const high = y - 0.442;
  const wide = width - 0.025;
  box(inner, grip, 0.028, high - h, 2 * wide, bulkhead + 0.014, (high + h) * 0.5, 0, 0.013);
  const mid2 = tunnelWidth(d), span5 = bulkhead - x + 0.321;
  const deck2 = y - 0.575, under = bulkhead - x - 0.418;
  box(inner, leather, span5, deck2 - h, mid2, bulkhead - span5 / 2, (deck2 + h) * 0.5, 0, 0.027);
  if (under > 0) box(inner, leather, under, high - deck2 + 0.022, mid2, bulkhead - under / 2, (high + deck2) * 0.5 - 0.019, 0, 0.024);
  for (const side2 of [-1, 1]) {
    const toe = Math.min(x + 1.009, d.axles[0] - d.radius - 0.084);
    const back = Math.max(x - 0.621, d.axles[1] + d.radius + 0.084);
    box(inner, leather, toe - back, y - h - 0.449, 0.054, (toe + back) * 0.5, (h + y - 0.449) * 0.5, (width + 1e-3) * side2, 0.023);
    box(inner, m.trim, 0.79, 0.032, 0.059, x + 0.121, h + 0.029, side2 * (width - 0.035), 0.013);
    for (const dir3 of [-1, 1]) {
      const a = z * side2 + dir3 * 0.152, leg = y - 0.659 - h;
      box(inner, m.trim, 0.489, 0.021, 0.033, x + 2e-3, h + 0.013, a, 6e-3);
      box(inner, c, 0.438, 0.012, 0.024, x - 0.012, h + 0.022, a, 4e-3);
      for (const ends of [-1, 1]) {
        box(inner, grip, 0.064, leg - 0.018, 0.042, x - 0.017 + ends * 0.145, h + 0.018 + 0.5 * (leg - 0.018), a, 9e-3);
        cyl(inner, m.chrome, 8e-3, 0.012, x + 2e-3 + ends * 0.231, h + 0.023, a, "y", 8);
      }
    }
    const first = x + 0.172, len = bulkhead - 0.018 - first;
    const midX = first + len * 0.5;
    const foot2 = side2 * z, breadth = Math.min(z - mid2 * 0.5 - 0.016, wide - z - 0.043);
    box(inner, grip, len, 9e-3, 2 * breadth, midX, h + 44e-4, foot2, 4e-3);
    const seam = (u, v) => [midX + u * (len / 2 - 9e-3), h + 96e-4, foot2 + v * (breadth - 8e-3)];
    for (const dir3 of [-1, 1]) {
      line(inner, m.trim, [seam(-0.88, dir3), seam(0.88, dir3)], 26e-4, 5, 2);
      line(inner, m.trim, [seam(dir3, -0.86), seam(dir3, 0.86)], 26e-4, 5, 2);
      for (const end2 of [-1, 1]) {
        const from = (a) => seam(end2 * (0.88 + 0.12 * Math.sin(a)), dir3 * (0.86 + 0.14 * Math.cos(a)));
        line(inner, m.trim, [from(0), from(0.81), from(Math.PI / 2)], 26e-4, 5, 6);
      }
    }
    if (side2 === -1) light4 = kickPanel(inner, e2.model, bulkhead, h, foot2, high, breadth, footwell(d).height);
    const plate3 = bulkhead - 0.228;
    box(inner, soft, 0.167, 7e-3, 0.276, plate3, h + 0.011, foot2, 6e-3);
    for (let j = -5; j <= 5; j++) box(inner, m.trim, 6e-3, 5e-3, 0.251, plate3 + j * 0.013, h + 0.016, foot2, 2e-3);
    for (const a of [-1, 1]) cyl(inner, m.trim, 0.012, 6e-3, first + 0.055, h + 0.01, foot2 + 0.102 * a, "y", 14);
  }
  return light4;
}


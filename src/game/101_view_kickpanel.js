// src/view/kickpanel.ts
const T36=__webgpu;
function kickPanel(p, id, x, y, z, top3, wide, rest) {
  const classic = id === "miro", h = top3 - y - 0.019;
  const lining = mat(classic ? 5589570 : 4542296, 0.91, 0.02, { vertexColors: true });
  const w = Math.min(0.233, wide);
  const gh = few(88, 26), gw = few(142, 42);
  const tone = new Float32Array((gw + 1) * (gh + 1) * 3);
  const geo = gridGeo(gw, gh, (i, j) => {
    const u = (i / gw * 2 - 1) * w, v = j / gh * h;
    const side3 = Math.max(0, Math.abs(u) - 0.164);
    const d = Math.min(w - Math.abs(u), v, h - v);
    const bend = smooth(4e-3, 0.017, d);
    const vertical = Math.abs(u) < 0.16 ? Math.abs(Math.sin((u + 0.051) * Math.PI / 0.102)) : 1;
    const rib2 = smooth(0.29, 0.03, vertical) * smooth(0.015, 0.093, v);
    const welt = smooth(5e-3, 1e-3, Math.abs(d - 0.014));
    const inset = Math.min(Math.abs(u), Math.abs(u - 0.102), Math.abs(u + 0.102));
    const shade3 = Math.exp(-((inset - 0.013) ** 2 * 459 + (v - rest + y + 0.026) ** 2 * 189));
    const depth = 11e-4 + bend * 16e-4 + rib2 * 21e-4 + welt * 15e-4;
    const dust = Math.sin(i * 70.12 - j * 121.6 + Math.sin(i * 101.81 + j * 87.67)) * 0.074;
    const value = (0.61 + 0.29 * bend - 0.43 * shade3 + rib2 * 0.14 + welt * 0.36 + dust) * (1.14 - 0.4 * v / h) * clamp(1.4 - side3 * 12, 0.6, 1);
    const offset = (i * (gh + 1) + j) * 3;
    tone[offset] = tone[offset + 1] = tone[offset + 2] = value;
    return [x - depth, y + 0.016 + v, z + u];
  });
  geo.setAttribute("color", new T36.BufferAttribute(tone, 3));
  const tile5 = mesh(p, geo, lining);
  tile5.userData.live = true;
  const bracket = group(p, x, y, z);
  const trim4 = mat(2238510), cap = mat(5528932, 0.302, 0.4), felt = mat(classic ? 5456437 : 3358020);
  const alu = mat(id === "miro" ? 13810064 : 11254209, 0.373, 0.4), ink7 = mat(classic ? 2630177 : 856600);
  for (const side3 of [-1, 1]) {
    const high = h + 0.012;
    const u = (w - 0.019) * side3;
    for (const y0 of [0.045, high - 0.041]) {
      cyl(bracket, trim4, 94e-4, 3e-3, -48e-4, y0, u, "x", 14);
      cyl(bracket, cap, 56e-4, 4e-3, -56e-4, y0, u, "x", 12);
      cyl(bracket, ink7, 26e-4, 3e-3, -67e-4, y0, u, "x", 6);
    }
    line(bracket, trim4, [[-3e-3, 0.016, u], [-4e-3, 0.016, side3 * 0.15], [-3e-3, 0.016, side3 * 0.089], [-3e-3, 0.016, 0]], 281e-5, 7, 9);
  }
  const link = w - 0.049, plug = h * 0.229 + 7e-3;
  cyl(bracket, ink7, 0.016, 7e-3, -6e-3, plug, w - 0.021, "x", 25);
  cyl(bracket, cap, 0.013, 4e-3, -9e-3, plug, w - 0.021, "x", 25);
  cyl(bracket, trim4, 0.0108, 6e-3, -0.01, plug, w - 0.021, "x", 22);
  for (const [i, c] of [trim4, classic ? felt : mat(id === "brina" ? 2709911 : 9644571)].entries()) {
    line(bracket, c, [
      [-0.011, h + 0.012, link - 0.013],
      [-0.013, h * 0.836, link + 15e-4 * i],
      [-0.016, h * 0.621, link + 0.012 * i],
      [-0.017, h * 0.377, link + 9e-3 * i],
      [-0.019, h * 0.26, link + 0.013 * i],
      [-0.015, plug, w - 0.027 + i * 6e-3],
      [-8e-3, plug, w - 0.021]
    ], i ? 28e-4 : 6e-3, 7, 14);
  }
  for (let j = 0; j < 3; j++) {
    const level = h * (0.307 + 0.192 * j);
    box(bracket, ink7, 0.021, 0.016, 0.041, -0.013, level, link + 6e-3, 5e-3);
    box(bracket, cap, 4e-3, 0.012, 0.028, -0.023, level, link + 6e-3, 13e-4);
    cyl(bracket, ink7, 28e-4, 3e-3, -0.025, level, link + 0.013, "x", 6);
  }
  const side2 = -(w - 0.035);
  box(bracket, ink7, 0.143, 0.042, 0.053, -0.072, 0.029, side2, 6e-3);
  box(bracket, trim4, 0.045, 0.032, 0.055, -0.023, 0.168, side2, 6e-3);
  const dead = group(bracket, -0.104, 0.109, side2);
  dead.rotation.z = -0.575;
  box(dead, trim4, 0.041, 0.192, 0.064, 0.016, 0, 0, 0.015);
  box(dead, id === "leto" ? felt : alu, 7e-3, 0.178, 0.051, -6e-3, 0, 0, 3e-3);
  for (let j = -4; j <= 4; j++) {
    box(dead, ink7, 9e-3, 0.011, 0.041, -9e-3, j * 0.015, 0, 4e-3);
    box(dead, trim4, 2e-3, 6e-3, 0.035, -0.013, j * 0.015, 0, 1e-3);
  }
  for (const s of [-1, 1]) {
    cyl(dead, cap, 45e-4, 4e-3, -9e-3, 0.077 * s, 0, "x", 14);
    cyl(dead, ink7, 22e-4, 3e-3, -0.0106, 0.077 * s, 0, "x", 6);
  }
  const shade2 = mat(16777215, 0.582, 0.25, { vertexColors: true });
  batch(bracket, true, () => shade2);
  for (const child of bracket.children) if (child instanceof T36.Mesh) child.userData.live = child.userData.still = true;
  const base2 = tone.slice(), front = geo.getAttribute("position");
  const last = [-1, -1, -1], at3 = new T36.Vector3(), axle = new T36.Vector3(0, 0, 1);
  const shadePanel = (lamp, pedals) => {
    if (pedals.every((q2, k) => q2.rotation.z === last[k])) return;
    const patch3 = pedals.map((q2, k) => {
      const angle2 = last[k] = q2.rotation.z;
      at3.copy(q2.children[0].position).applyAxisAngle(axle, angle2).add(q2.position);
      const ratio2 = (x - lamp.x) / (at3.x - lamp.x);
      return {
        z: lamp.z + (at3.z - lamp.z) * ratio2,
        y: lamp.y + (at3.y - lamp.y) * ratio2,
        wi: 1 / ((k === 2 ? 0.028 : 0.035) * ratio2 + 2e-3),
        hi: 1 / ((k === 2 ? 0.06 : 0.044) * ratio2 + 2e-3)
      };
    });
    for (let i = 0; i < front.count; i++) {
      const py = front.getY(i), pz = front.getZ(i);
      let light4 = 1;
      for (const s of patch3) {
        const u = (s.z - pz) * s.wi;
        if (Math.abs(u) > 1.8) continue;
        const v = (s.y - py) * s.hi;
        const dist = Math.max(Math.abs(u), Math.abs(v)) + 0.16 * Math.min(Math.abs(u), Math.abs(v));
        const stem2 = smooth(0.79, 0.06, Math.abs(u)) * smooth(0.52, 1.2, -v);
        light4 = Math.min(light4, 1 - Math.max(0.734 * smooth(1.61, 0.526, dist), 0.446 * stem2));
      }
      const k = i * 3;
      tone[k] = tone[k + 1] = tone[k + 2] = base2[k] * light4;
    }
    geo.attributes.color.needsUpdate = true;
  };
  return shadePanel;
}


// src/view/bonnet.ts
const T43=__webgpu;
function panelHeight({ g, span: span5 }, x, lateral) {
  const p = g.attributes.position;
  let a = 0, b = p.count / span5 - 1;
  while (a + 1 < b) {
    const mid2 = a + b >> 1;
    if (p.getX(mid2 * span5) < x) a = mid2;
    else b = mid2;
  }
  a *= span5;
  b *= span5;
  const k = (x - p.getX(a)) / (p.getX(b) - p.getX(a));
  const z = (i2, j2) => Math.abs(lerp(p.getZ(i2), p.getZ(j2), k));
  const y = (i2, j2) => lerp(p.getY(i2), p.getY(j2), k);
  while (a % span5 < 9 && z(a + 1, b + 1) < lateral) {
    a++;
    b++;
  }
  const middle = z(a, b + 1), h = y(a, b + 1);
  const i = lateral < middle ? a : a + 1, j = lateral < middle ? b : b + 1;
  const width = z(i, j) - middle;
  return Math.abs(width) < 1e-10 ? h : lerp(h, y(i, j), (lateral - middle) / width);
}
function lipX(s) {
  return s.nose - { brina: 0.123, miro: 0.109, leto: 0.105, vela: 0.098, sera: 0.079 }[s.e.model];
}
function bonnet(s, skins2) {
  const { hw, d, e: e2 } = s, x0 = d.glass[0] + 0.028, x1 = lipX(s);
  const w0 = 0.661 * hw, w1 = hw * { sera: 0.551, brina: 0.598, leto: 0.531, vela: 0.559, miro: 0.438 }[e2.model];
  const r0 = 0.05, r1 = e2.model === "miro" ? 0.059 : 0.084;
  const points = [];
  const push = (x, z) => {
    const q2 = skins2[z < 0 ? 0 : 1];
    points.push([x, panelHeight(q2, x, Math.abs(z)) + 34e-5, z]);
  };
  for (let i = 0; i < 26; i++) push(x0, lerp(-w0 + r0, w0 - r0, i / 26));
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.5 * i / 9;
    push(x0 + r0 * (1 - Math.cos(a)), w0 - r0 + r0 * Math.sin(a));
  }
  for (let i = 0; i < 64; i++) {
    const t2 = i / 64;
    push(lerp(x0 + r0, x1 - r1, t2), lerp(w0, w1, smooth(0.07, e2.model === "miro" ? 0.863 : 1, t2)));
  }
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 0.5 * i / 12;
    push(x1 - r1 * (1 - Math.sin(a)), w1 - r1 + r1 * Math.cos(a));
  }
  const n = points.length;
  for (let j = 0; j < 32; j++) push(x1, lerp(w1 - r1, -w1 + r1, j / 32));
  for (let i = n - 1; i >= 26; i--) {
    const [x, , z] = points[i];
    push(x, -z);
  }
  const curve = new T43.CatmullRomCurve3(points.map((p) => V(...p)), true);
  return new T43.TubeGeometry(curve, s.high ? few(238, 99) : 99, 363e-5, s.high ? few(6, 4) : 4, true);
}


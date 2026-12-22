// src/view/blades.ts
const T32=__webgpu;
var screenRows = 28;
var screenCols = 30;
var park = 0.037;
function fitGlass(halfWidth, height3) {
  const span5 = halfWidth * 0.829;
  const pivot = height3 * 0.052;
  return { span: span5, height: height3, pivot, arms: [
    { pin: -0.758 * span5, start: 0.108, end: Math.min(0.856 * span5, height3 * 0.907), scale: 1 },
    { pin: 0.152 * span5, start: 0.092, end: Math.min(0.766 * span5, height3 * 0.839), scale: 0.94 }
  ] };
}
var Blade = class {
  constructor(p, material, glass12, arm3, panel5, drive = false, count2 = 16) {
    this.glass = glass12;
    this.arm = arm3;
    this.panel = panel5;
    this.drive = drive;
    this.count = count2;
    const geo = gridGeo(count2, 6, () => [0, 0, 0]);
    const attr = geo.getAttribute("position");
    attr.setUsage(T32.DynamicDrawUsage);
    const index2 = Array.from(geo.index.array);
    const k = count2 * 7;
    for (let j = 1; j < 5; j++) index2.push(0, j + 1, j, k, k + j, k + j + 1);
    geo.setIndex(index2);
    this.mesh = mesh(p, geo, material);
    this.mesh.name = drive ? "spring arm" : "blade";
    this.mesh.userData.live = true;
    this.sync(0);
    geo.boundingSphere = panel5.boundingSphere?.clone() ?? null;
    if (geo.boundingSphere) geo.boundingSphere.radius += 0.062;
  }
  glass;
  arm;
  panel;
  drive;
  count;
  mesh;
  normal = new T32.Vector3();
  edge = new T32.Vector3();
  base = new T32.Vector3();
  point = new T32.Vector3();
  at(z, h, lift) {
    const u = (1 - h / this.glass.height) * screenRows, v = (z / this.glass.span + 1) * screenCols * 0.5;
    const i = clamp(Math.floor(u), 0, screenRows - 1), j = clamp(Math.floor(v), 0, screenCols - 1);
    const du = u - i, dv = v - j;
    const a = i * (screenCols + 1) + j, b = a + screenCols + 1;
    const { base: base2, point, edge: edge3, normal } = this;
    const pos = this.panel.attributes.position;
    base2.fromBufferAttribute(pos, a);
    edge3.fromBufferAttribute(pos, b + 1).sub(base2);
    normal.fromBufferAttribute(pos, du >= dv ? b : a + 1).sub(base2);
    point.copy(base2).addScaledVector(edge3, Math.min(du, dv)).addScaledVector(normal, Math.abs(du - dv));
    normal.cross(edge3).normalize();
    return point.addScaledVector(normal, du >= dv ? -lift : lift);
  }
  sync(angle2) {
    const { glass: glass12, arm: arm3, mesh: mesh10, count: count2, drive } = this;
    const t2 = park + angle2 * arm3.scale, cos4 = Math.cos(t2), sin7 = Math.sin(t2);
    const g = mesh10.geometry, attr = g.getAttribute("position");
    for (let i = 0; i <= count2; i++) {
      const q2 = i / count2;
      const r = drive ? lerp(-9e-3, 0.653 * arm3.end, q2) : lerp(arm3.start, arm3.end, q2);
      const across = drive ? 0.017 * (1 - q2 * q2) : 0;
      const lift = drive ? 0.011 + 3e-3 * (1 - q2) + 0.012 * Math.sin(Math.PI * q2) : 14e-4;
      const width = drive ? 0.01 - 2e-3 * q2 : 63e-4;
      const h = drive ? 0.011 : 0.014 - 4e-3 * sq(2 * q2 - 1);
      for (let j = 0; j < 7; j++) {
        const u = across + width * (j === 0 || j === 6 ? -0.51 : j === 1 ? 0.51 : j === 2 ? 1 : j === 3 ? 0.771 : j === 4 ? -0.771 : -1);
        const height3 = lift + h * (j < 2 || j === 6 ? 0 : j === 2 || j === 5 ? 0.518 : 1);
        const a = this.at(arm3.pin + cos4 * r - sin7 * u, glass12.pivot + sin7 * r + cos4 * u, height3);
        attr.setXYZ(7 * i + j, a.x, a.y, a.z);
      }
    }
    attr.needsUpdate = true;
    g.computeVertexNormals();
  }
};


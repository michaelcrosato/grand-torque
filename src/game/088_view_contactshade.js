// src/view/contactshade.ts
const T28=__webgpu;
var paveAt = 0;
var paveBlend = 0;
/** How far (squared) a point is from the j-th metre of the course's line. Leaves where along it in `paveBlend`. */
function offLine(points, i, x, z) {
  const a2 = points[i], b2 = points[i + 1 === points.length ? 0 : i + 1];
  const u = b2.x - a2.x, v = b2.z - a2.z, s = x - a2.x, t3 = z - a2.z;
  let q2 = (s * u + t3 * v) / (u * u + v * v);
  q2 = q2 < 0 ? 0 : q2 > 1 ? 1 : q2;
  paveBlend = q2;
  const e2 = s - q2 * u, f = t3 - q2 * v;
  return e2 * e2 + f * f;
}
function pavement(r, x, z, start2) {
  // From a neighbour's metre of the line, step whichever way comes closer. Scanning thirteen of them for each of
  // these points was a tenth of a phone's frame.
  const { points } = r, n = points.length;
  let station = start2, delta = offLine(points, station, x, z), blend = paveBlend;
  for (const way of [1, -1]) {
    let i = station, moved = false;
    for (let k = 0; k < 8; k++) {
      i += way;
      if (i === n) i = 0;
      else if (i < 0) i = n - 1;
      const d2 = offLine(points, i, x, z);
      if (d2 >= delta) break;
      station = i;
      delta = d2;
      blend = paveBlend;
      moved = true;
    }
    if (moved) break;
  }
  paveAt = station;
  const a = r.points[station], b = r.points[station + 1 === r.n ? 0 : station + 1], t2 = blend;
  const fx2 = lerp(a.fx, b.fx, t2), fz = lerp(a.fz, b.fz, t2);
  const d = (z - lerp(a.z, b.z, t2)) * fx2 - (x - lerp(a.x, b.x, t2)) * fz;
  const edge3 = Math.abs(d) - lerp(a.half, b.half, t2);
  const side2 = d > 0 ? 1 : -1;
  const bump = a.kerb === side2 && edge3 > -0.27 && edge3 < 1.161 ? 0.053 * smooth(-0.27, 0.112, edge3) * smooth(1.161, 0.638, edge3) : 0;
  const apron2 = !a.yard && side2 === r.dir && Math.abs(r.rel(a.s)) < 224 ? 0.01 * smooth(-0.61, 0.29, edge3) : 0;
  return lerp(height(a, d), height(b, d), t2) + bump + apron2;
}
var yawAxis = V(0, 1, 0);
var ContactShade = class {
  surface;
  attribute;
  yaw = new T28.Quaternion();
  constructor(root, m, model2, xOffset, high) {
    const d = cars_default[model2];
    const positions = [], uv8 = [], tri = [];
    const patch3 = (x, z, width, depth, n, h) => {
      for (let j = 0; j <= h; j++) for (let i = 0; i <= n; i++) {
        const k = positions.length / 3;
        const u = i / n, v = j / h;
        positions.push(x + width * (u - 0.5), 0.014, z + depth * (v - 0.5));
        uv8.push(u, v);
        if (i < n && j < h) tri.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
    };
    patch3(xOffset, 0, d.length * 1.318, d.width * 1.616, high ? 10 : 6, high ? 6 : 4);
    patch3(xOffset, 0, d.length * 1.12, d.width * 1.366, 6, 4);
    for (let j = 0; j < 4; j++) {
      const x = d.axles[j >> 1] + xOffset, z = (j % 2 ? 1 : -1) * d.track * 0.5;
      patch3(x, z, d.radius * 2.59, d.tyreWidth * 2.88, high ? 4 : 2, high ? 4 : 2);
    }
    const q2 = new T28.BufferGeometry();
    const a = this.attribute = new T28.Float32BufferAttribute(positions, 3);
    a.setUsage(T28.DynamicDrawUsage);
    q2.setAttribute("position", a);
    q2.setAttribute("uv", new T28.Float32BufferAttribute(uv8, 2));
    q2.setIndex(tri);
    q2.computeVertexNormals();
    q2.boundingSphere = new T28.Sphere(V(), 4.59);
    const s = this.surface = mesh(root, q2, m, 0, 0, 0, false);
    s.name = "Pavement contact";
    s.renderOrder = 1;
    s.onBeforeRender = () => this.lay();
  }
  car = null;
  road = null;
  at(v, r) {
    const ob = this.surface;
    ob.quaternion.copy(ob.parent.quaternion).invert().multiply(this.yaw.setFromAxisAngle(yawAxis, -v.yaw));
    this.car = v;
    this.road = r;
  }
  /** Fits it to the road, once somebody sees it. */
  lay() {
    const { attribute: a, car: v, road: r } = this;
    if (!v) return;
    this.car = null;
    const c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    let near = mod(Math.round(v.s / r.ds), r.n);
    const below = v.y + v.jack * 0.145;
    for (let i = 0; i < a.count; i++) {
      const dx2 = a.getX(i), dz = a.getZ(i);
      const x = v.x + c * dx2 - s * dz, z = v.z + s * dx2 + c * dz;
      a.setY(i, pavement(r, x, z, near) + 0.014 - below);
      near = paveAt;
    }
    a.needsUpdate = true;
  }
};


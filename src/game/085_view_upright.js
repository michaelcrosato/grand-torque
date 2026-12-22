// src/view/upright.ts
const T25=__webgpu;
var pocket = (front) => front ? 0.437 : 0.326;
var liner2 = (d, front) => d.track * 0.5 - pocket(front);
function recess(root, d, m, x0, x1, y, h, width) {
  const shape = new T25.Shape();
  const keys = [x0, x1], extent = d.radius + 0.087;
  for (const x of d.axles) for (const dx2 of [-extent - 0.035, -extent, extent, extent + 0.035]) {
    if (x0 + 2e-3 < x + dx2 && x + dx2 < x1 - 2e-3) keys.push(x + dx2);
  }
  keys.sort((a, b) => a - b);
  const half2 = (x) => {
    let w = width / 2;
    for (const [i, a] of d.axles.entries()) {
      const z = liner2(d, !i) - 9e-4;
      w = Math.min(w, lerp(z, width / 2, smooth(extent, extent + 0.035, Math.abs(x - a))));
    }
    return w;
  };
  for (let j = 0; j < keys.length; j++) {
    const x = keys[j];
    if (!j) shape.moveTo(x, -half2(x));
    else shape.lineTo(x, -half2(x));
  }
  for (const x of keys.reverse()) shape.lineTo(x, half2(x));
  shape.closePath();
  const g = new T25.ExtrudeGeometry(shape, { bevelEnabled: false, depth: h });
  mesh(root, g, m, 0, y + h / 2).rotation.x = Math.PI / 2;
}
var up = V(0, 1, 0);
var turns = 6.4;
var diameter = 0.0108;
var radius = 0.0345;
var cross = few(9, 4);
var stations = few(141, 58);
var Coil = class {
  root;
  mesh;
  rigged = false;
  last = 0;
  basis = new Float32Array((stations + 1) * (cross + 1) * 5);
  constructor(root, tone) {
    const g = gridGeo(stations, cross, (i, j) => {
      const u = i / stations, a = TAU * turns * u, b = TAU * j / cross;
      this.basis.set([u, Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)], (i * (cross + 1) + j) * 5);
      return [radius * Math.cos(a), u * 0.2, radius * Math.sin(a)];
    }, true);
    this.mesh = mesh(this.root = group(root), g, tone);
    this.mesh.frustumCulled = false;
    g.boundingSphere = new T25.Sphere(V(0, 0.13, 0), 0.24);
    g.boundingBox = new T25.Box3(V(-0.041, -6e-3, -0.041), V(0.041, 0.354, 0.041));
    this.tune(0.16);
  }
  tune(length7) {
    if (this.rigged) {
      // Baked at its resting length: the graphics card stretches it.
      this.root.scale.y = length7 / this.last;
      return;
    }
    if (Math.abs(length7 - this.last) < 1e-6) return;
    this.last = length7;
    const b = this.basis, { position: p, normal: n } = this.mesh.geometry.attributes;
    const rise2 = length7 / (TAU * turns);
    const norm = Math.hypot(radius, rise2), pitch2 = rise2 / norm, h = radius / norm;
    for (let i = 0; i < p.count; i++) {
      const j = i * 5, ax = b[j + 1], az = b[j + 2], c = b[j + 3], s = b[j + 4];
      const x = c * ax + s * pitch2 * az, y = s * h, z = c * az - s * pitch2 * ax;
      n.setXYZ(i, x, y, z);
      p.setXYZ(i, ax * radius + x * diameter * 0.5, b[j] * length7 + y * diameter * 0.5, az * radius + z * diameter * 0.5);
    }
    p.needsUpdate = n.needsUpdate = true;
  }
};
var Link = class {
  constructor(parent, m, from, to, reach2, width, high) {
    this.from = from;
    this.to = to;
    const p = this.root = group(parent);
    reach2 *= 1.166;
    this.end = group(p);
    cyl(p, m.trim, width * 1.11, reach2 * 0.647, 0, reach2 * 0.318, 0, "y", high ? 12 : 6);
    cyl(this.end, m.chrome, width * 0.778, reach2 * 0.597, 0, -reach2 * 0.293, 0, "y", high ? 12 : 6);
    if (high) {
      cyl(p, m.chrome, width * 1.26, 0.013, 0, reach2 * 0.605, 0, "y", 14);
      cyl(p, m.dark, width * 1.35, 6e-3, 0, reach2 * 0.63, 0, "y", 14);
    }
    batch(p);
    batch(this.end);
  }
  from;
  to;
  root;
  end;
  set() {
    this.root.position.copy(this.from);
    const axis = this.to.clone().sub(this.from);
    this.end.position.y = axis.length();
    this.root.quaternion.setFromUnitVectors(up, axis.normalize());
  }
};
var joint = 0.129;
var upper2 = 0.085;
var bottom = -0.096;
var Upright = class {
  constructor(parent, d, index2, m, high) {
    this.d = d;
    this.front = index2 < 2;
    const side2 = index2 % 2 ? 1 : -1;
    const root = this.root = group(parent, d.base * ((this.front ? 1 : 0) - d.front), d.radius, side2 * d.track * 0.5);
    if (side2 < 0) root.rotation.y = Math.PI;
    root.name = "suspension";
    const hub = this.hub = group(root);
    const bright2 = high ? mat(9081497, 0.388, 0.546) : m.trim;
    const enamel2 = high ? mat(16297253, 0.326, 0.529) : m.trim;
    const back = d.tyreWidth * 0.027 - 0.01095;
    cyl(hub, m.trim, 0.049, 0.123 + back, 0, 0, (back - 0.123) * 0.5, "z", high ? 28 : 10);
    cyl(hub, m.dark, 0.059, 0.011, 0, 0, -0.026, "z", high ? 28 : 10);
    cyl(hub, bright2, 0.047, 0.047, 0, 0, -0.092, "z", high ? 24 : 10);
    box(hub, bright2, 0.052, 0.187, 0.055, 0, -4e-3, -0.116, high ? 0.015 : 0);
    if (high) {
      for (const dir3 of [-1, 1]) {
        rod(hub, bright2, [dir3 * 0.041, 0, -0.087], [dir3 * 0.016, upper2, -joint], 0.012, 0.016);
        rod(hub, m.trim, [dir3 * 0.041, 0, -0.087], [dir3 * 0.016, bottom, -joint], 0.013, 0.016);
      }
      for (let k = 0; k < 5; k++) ring(hub, m.rubber, 0.039 - k * 2e-3, 61e-4, 0, 0, -0.152 - k * 0.011, "z", 24);
    }
    this.rack = pocket(this.front) - 9e-3;
    this.arm = this.front ? 0.695 : 0.533;
    const mount = group(root), fork = this.front ? 0.056 : 0.127;
    for (const k of [0, 1]) {
      const y = k ? upper2 : bottom;
      sphere(hub, bright2, 0.026, 0.026, 0.027, 0, y, -joint, high ? 18 : 8);
      for (const dir3 of [-1, 1]) {
        const aim = V(fork * dir3, y, -this.rack);
        cyl(mount, m.trim, 0.029, 0.036, aim.x, y, aim.z, "z", high ? 16 : 8);
        const len = Math.hypot(this.rack - joint, fork);
        this.links.push(new Link(root, m, this.ball[k], aim, len, 0.013, high));
      }
    }
    if (high) {
      const driven = this.front ? d.split > 0 : d.split < 1;
      if (driven) {
        const start2 = V();
        this.links.push(new Link(root, m, start2, V(0, 0, -this.rack), this.rack - 0.154, 0.019, true));
        cyl(mount, m.trim, 0.052, 0.049, 0, 0, -this.rack, "z", 24);
        ring(mount, m.rubber, 0.044, 5e-3, 0, 0, -this.rack + 0.02, "z", 24);
      }
    }
    batch(hub, true);
    batch(mount, true);
    const drop = d === cars_default.vela && this.front ? 0.043 : 0;
    this.top = V(0, d.radius + 0.031 - drop, -this.rack + 0.058);
    const tower = this.tower = group(root);
    const piston = this.piston = group(tower);
    this.saddle = group(tower);
    const stem2 = group(tower);
    cyl(stem2, bright2, 0.026, 0.146, 0, 0.079, 0, "y", high ? 18 : 8);
    cyl(stem2, m.trim, 0.029, 0.048, 0, 0.021, 0, "y", high ? 18 : 8);
    cyl(stem2, bright2, 0.043, 0.015, 0, 0.044, 0, "y", high ? 24 : 10);
    cyl(piston, m.chrome, 0.014, 0.211, 0, -0.104, 0, "y", high ? 16 : 8);
    cyl(piston, m.dark, 0.045, 0.025, 0, -5e-3, 0, "y", high ? 24 : 8);
    if (high) {
      ring(stem2, m.dark, 0.027, 31e-4, 0, 0.151, 0, "y", 32);
      cyl(stem2, enamel2, 0.027, 0.016, 0, 0.128, 0, "y", 26);
      cyl(piston, bright2, 0.042, 8e-3, 0, -0.02, 0, "y", 26);
      ring(piston, m.chrome, 0.04, 33e-4, 0, -0.014, 0, "y", 32);
      for (let j = 0; j < 4; j++) cyl(piston, m.rubber, 0.019, 0.01, 0, -0.031 - j * 0.012, 0, "y", 22);
      this.coil = new Coil(tower, enamel2);
      this.coil.root.position.y = 0.051;
    }
    cyl(this.saddle, bright2, 0.016, 2 * fork * this.arm + 0.026, 0, 0, 0, "x", high ? 14 : 6);
    batch(stem2);
    batch(piston);
    this.set(0, 0);
  }
  d;
  root;
  hub;
  tower;
  piston;
  saddle;
  coil;
  ball = [V(), V()];
  anchor = V();
  top;
  links = [];
  arm;
  rack;
  front;
  /** Everything here that moves, for the car's rig. */
  get bones() {
    if (this.coil) this.coil.rigged = true;
    return [this.root, this.hub, this.tower, this.piston, this.saddle, ...this.links.flatMap((l) => [l.root, l.end]), ...this.coil ? [this.coil.root] : []];
  }
  set(stroke, steer) {
    const hub = this.hub;
    hub.position.y = stroke;
    hub.rotation.y = -steer;
    for (let k = 0; k < 2; k++) this.ball[k].set(0, k ? upper2 : bottom, -joint).applyQuaternion(hub.quaternion).add(hub.position);
    if (this.links.length === 5) this.links[4].from.set(0, 0, -0.153).applyQuaternion(hub.quaternion).add(hub.position);
    for (const arm3 of this.links) arm3.set();
    const point = this.anchor.copy(this.ball[1]).lerp(V(0, upper2, -this.rack), this.arm);
    this.tower.position.copy(point);
    const span5 = this.top.clone().sub(point), length7 = span5.length();
    this.tower.quaternion.setFromUnitVectors(up, span5.normalize());
    this.piston.position.y = length7;
    this.saddle.quaternion.copy(this.tower.quaternion).invert();
    this.coil?.tune(length7 - 0.074);
  }
};


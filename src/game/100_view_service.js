// src/view/service.ts
var compound = { road: 11184287, wet: 2665702, sport: 16360747 };
var Jack = class {
  root;
  piston = [];
  pad;
  constructor(parent, m, shadow) {
    const base2 = this.root = group(parent);
    const cart = group(base2);
    box(cart, m.zip, 1.043, 0.036, 0.237, -0.022, 0.037, 0, 0.013);
    box(cart, m.navy, 0.314, 0.166, 0.294, 0.298, 0.13, 0, 0.027);
    box(cart, m.zip, 0.269, 0.126, 0.302, 0.311, 0.139, 0, 0.018);
    for (const d of [-1, 1]) {
      box(cart, m.leather, 0.667, 0.018, 0.022, -0.2, 0.055, d * 0.119, 7e-3);
      line(cart, m.alloy, [[0.178, 0.204, d * 0.096], [0.22, 0.257, d * 0.096], [0.402, 0.257, d * 0.096], [0.438, 0.193, d * 0.096]], 9e-3, 8, 14);
      box(cart, m.leather, 0.165, 0.026, 0.028, 0.315, 0.257, d * 0.096, 9e-3);
      for (let i = 0; i < 5; i++) box(cart, m.navy, 0.018, 0.082, 5e-3, 0.219 + 0.029 * i, 0.14, d * 0.151, 2e-3).rotation.z = -0.214;
      for (const x of [-0.491, 0.077, 0.426]) {
        const h = x > 0.2 ? 0.058 : 0.029;
        cyl(cart, m.leather, h, 0.041, x, h, d * 0.145, "z", 17);
        cyl(cart, m.alloy, h * 0.65, 0.044, x, h, d * 0.145, "z", 14);
        cyl(cart, m.navy, h * 0.326, 0.05, x, h, d * 0.145, "z", 8);
      }
    }
    for (const i of [-1, 0, 1]) box(cart, i >= 0 ? m.signal : m.white, 0.063, 0.022, 9e-3, 0.463, 0.144, i * 0.037, 3e-3).rotation.y = 1.57;
    for (let i = 0; i < 4; i++) {
      const piston = group(base2, -0.411, 0.061);
      cyl(piston, i % 2 ? m.blue : m.alloy, 0.091 - i * 9e-3, 0.064, 0, 0, 0, "y", 20);
      this.piston.push(piston);
    }
    this.pad = group(base2, -0.411);
    cyl(this.pad, m.zip, 0.093, 0.018, 0, -0.019, 0, "y", 22);
    cyl(this.pad, m.leather, 0.082, 0.015, 0, -75e-4, 0, "y", 22);
    batch(cart, true, combine(m));
    batch(this.pad, true, combine(m));
    patch2(base2, shadow, 0.015, 0.027, 0, 1.58, 0.794);
  }
  set(x, t2, jack, dir3) {
    const reach2 = reach(t2);
    this.root.position.set(x + dir3 * 0.623 * (1 - reach2), 0.012 - 0.302 * (1 - reach2), 0);
    this.root.rotation.y = dir3 === 1 ? 0 : Math.PI;
    this.pad.position.y = 0.059 + reach2 * 0.045 + 0.145 * jack;
    for (const [i, piston] of this.piston.entries()) piston.position.y = 0.032 + (this.pad.position.y - 0.055) * i / 3;
  }
};
function patch2(p, m, x, y, z, w, h) {
  const patch3 = mesh(p, new T35.PlaneGeometry(w, h), m, x, y, z, false);
  patch3.rotation.x = -Math.PI / 2;
  return patch3;
}
function carriage2(m) {
  const r = new T35.Group();
  box(r, m.navy, 0.433, 0.023, 0.357, 0, 0.022, 0, 8e-3);
  for (const d of [-1, 1]) {
    box(r, m.zip, 0.388, 0.021, 0.023, 0, 0.033, d * 0.161, 6e-3);
    cyl(r, m.alloy, 0.018, 0.252, 0.122 * d, 0.032, 0, "z", 12);
    for (const x of [-0.156, 0.156]) cyl(r, m.leather, 0.024, 0.029, x, 0.023, d * 0.182, "x", 11);
  }
  batch(r, true, combine(m));
  return r;
}
// Every crew wears the same, made once.
var pitwear;
var PitTeam = class {
  constructor(parent, entry4, wheels, shadow) {
    this.entry = entry4;
    this.wheels = wheels;
    const d = cars_default[entry4.model], root = this.root = group(parent);
    if (!pitwear) {
      const m2 = uniforms();
      pitwear = { m: m2, parts3: tailor(m2), tray: carriage2(m2) };
    }
    const { m, parts3, tray } = pitwear;
    this.band = mat(15253585, 0.689);
    for (const sign of [-1, 1]) this.tools.push(new Jack(root, m, shadow));
    for (let i = 0; i < 4; i++) {
      const a = wheels[i], copy = (a.tyre ?? a.spin).clone();
      const side2 = i % 2 ? 1 : -1;
      const pivot = group(root, a.hub.position.x, d.radius, side2 * d.track * 0.5);
      pivot.rotation.y = i % 2 ? 0 : Math.PI;
      pivot.add(copy);
      this.pivots.push(pivot);
      this.spares.push(copy);
      for (const kid of copy.children) if (kid.name === "compound") kid.material = this.band;
      const person = new Mechanic(root, m, parts3);
      this.people.push(person);
      patch2(person.root, shadow, 0, 0.018, 0.021, 1.26, 1.416);
      patch2(person.root, shadow, 0.155, 0.019, -0.252, 0.364, 0.431);
      patch2(person.root, shadow, -0.148, 0.019, 0.104, 0.388, 0.613);
      for (let j = 0; j < 2; j++) {
        const roller = tray.clone();
        root.add(roller);
        this.racks.push(roller);
        const patch3 = group(root, 0, 0.022);
        patch2(patch3, shadow, 0, 0, 0, 0.704, 0.493);
        this.ground.push(patch3);
      }
    }
    // A crew is some hundred and twenty parts, and when it starts to rain half the field stops at once. So it's drawn as a
    // few meshes, like the cars: see rig.ts. The four people are one, drawn four times.
    const { people, tools } = this, each = people.map((p) => p.bones);
    fuse(root, [
      root, ...each[0].flatMap((_, i) => each.map((bones) => bones[i])), ...tools.flatMap((o) => [o.root, o.pad, ...o.piston]),
      ...this.pivots, ...this.spares, ...this.racks, ...this.ground
    ], new T35.Sphere(V(0, 0.8, 0), d.length * 0.5 + 2.4), { repeats: [people.map((p) => p.root), this.spares], double: true });
    // Nobody looks at their ninety joints while they're not there.
    const walk = root.updateMatrixWorld;
    root.updateMatrixWorld = function(force) {
      if (this.visible) walk.call(this, force);
    };
  }
  entry;
  wheels;
  root;
  people = [];
  tools = [];
  spares = [];
  pivots = [];
  racks = [];
  ground = [];
  band;
  reset() {
    this.root.visible = false;
    this.spares.forEach((k, i) => {
      k.visible = false;
      this.wheels[i].spin.position.set(0, 0, 0);
    });
  }
  update(v, tyre, requested, road, slot3) {
    const d = cars_default[this.entry.model], root = this.root;
    let t2 = v.boxTime;
    if (t2 < 0) {
      if (!road || slot3 === void 0 || v.pit !== "in" && v.pit !== "leave") {
        if (root.visible) this.reset();
        return;
      }
      t2 = v.pit === "in" ? 0 : 5;
      const mount = root.parent;
      if (!mount) return;
      const inverse = mount.quaternion.clone().invert();
      const surface4 = road.at(slot3), point = xyz(surface4, bay * road.dir);
      root.position.set(point.x, point.y, point.z).sub(mount.position).applyQuaternion(inverse);
      root.rotation.set(-surface4.bank, -surface4.yaw, Math.atan(surface4.slope), "YZX");
      root.quaternion.premultiply(inverse);
    } else {
      root.position.set(0, -v.jack * 0.145, 0);
      root.quaternion.identity();
    }
    root.visible = true;
    const before = t2 < 2.5;
    this.band.color.set(compound[requested]);
    for (let i = 0; i < 4; i++) {
      const { hub, spin: spin2 } = this.wheels[i], copy = this.spares[i], side2 = i % 2 ? 1 : -1;
      const out = side2 * (i < 2 ? 1 : -1);
      const pair = exchange(t2, v.jack, d.base, out);
      this.pivots[i].position.y = d.radius + v.jack * 0.145;
      copy.visible = true;
      const old = before ? spin2 : copy, fresh = before ? copy : spin2;
      for (const [j, obj] of [old, fresh].entries()) {
        const p = j ? pair.fresh : pair.old;
        obj.position.copy(p);
        const park3 = smooth(0, 0.593, t2) * smooth(5, 4.317, t2);
        obj.rotation.z = (obj === spin2 ? -v.spin[i] * side2 : mixAngle(0, -v.spin[i] * side2, park3)) - p.x / d.radius;
        const shadow = this.ground[i * 2 + j], rack3 = this.racks[i * 2 + j];
        shadow.position.set(hub.position.x + p.x * side2, 0.024, side2 * (d.track * 0.5 + p.z));
        shadow.visible = p.z > 0.172 && v.jack * 0.145 + p.y < 0.074;
        const spacing = feed(t2, !!j);
        rack3.visible = spacing > 1e-3;
        if (rack3.visible) rack3.position.set(shadow.position.x, 0.01 - 0.074 * smooth(0.323, 0, spacing), shadow.position.z);
      }
      this.people[i].set(t2, v.jack, hub.position.x, d.track * 0.5, side2, d.radius, d.tyreWidth, out, pair);
    }
    for (const [i, tool] of this.tools.entries()) {
      const dir3 = i ? 1 : -1;
      tool.set(d.length * 0.5 * dir3 + d.base * (1 - d.front) - d.axles[0], t2, v.jack, dir3);
    }
  }
};


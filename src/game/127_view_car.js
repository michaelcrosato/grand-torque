// src/view/car.ts
// A plain value: a uniform node here gave every car a paint shader of its own.
var opaque = () => ({ value: 1 });
const paintGraphs = new Map();
function paintGraph(finish) {
  const pixel = N11.floor(N11.screenCoordinate.xy);
  const threshold = N11.fract(N11.fract(pixel.dot(N11.vec2(0.06711056, 583715e-8))).mul(52.982));
  const maskNode = threshold.lessThan(N11.materialReference("coverage.value", "float"));
  const sample = N11.positionLocal.mul(497);
  const cell = N11.floor(sample);
  const grain5 = N11.fract(N11.sin(cell.dot(N11.vec3(13.73, 57.73, 32.87))).mul(3115.27));
  const filter = N11.oneMinus(N11.smoothstep(0.98, 3.77, N11.length(N11.fwidth(sample))));
  const flakes = filter.mul(grain5.sub(0.515)).mul(finish === 1 ? 0.43 : finish === 2 ? 1.18 : 0.911);
  const roughnessNode = N11.materialRoughness.add(flakes.mul(0.106));
  const colorNode = N11.materialColor.rgb.mul(flakes.mul(0.128).add(1)).add(N11.vec3(0.088, 0.091, 0.094).mul(N11.max(0, flakes).pow(2)));
  return {maskNode, roughnessNode, colorNode};
}
function makeFinish(e2, high, coverage) {
  const look = e2.look;
  const paint2 = new T53.MeshPhysicalNodeMaterial({
    color: look.paint,
    metalness: look.finish === 1 ? 0.19 : look.finish === 2 ? 0.76 : 0.412,
    roughness: look.finish === 1 ? 0.48 : 0.205,
    clearcoat: look.finish === 1 ? 0.28 : 1,
    clearcoatRoughness: look.finish === 1 ? 0.4 : 0.065
  });
  paint2.coverage = coverage;
  if (!paintGraphs.has(look.finish)) paintGraphs.set(look.finish, paintGraph(look.finish));
  Object.assign(paint2, paintGraphs.get(look.finish));
  const glass12 = new T53.MeshPhysicalNodeMaterial({
    color: 2112584,
    roughness: 0.083,
    metalness: 0.39,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.57,
    side: T53.DoubleSide,
    depthWrite: false
  });
  glass12.forceSinglePass = true;
  const white2 = glow(14809343, 5.7), brake = glow(16718594, 1.6), red = mat(7538180, 0.18, 0.29, { emissive: 3670016 });
  const reverse = mat(12569032, 0.23, 0.31), amber4 = glow(16752175, 1.13);
  const optic = projector(white2, high ? e2.model : few(e2.model, "sera"));
  return {
    paint: paint2,
    glass: glass12,
    white: white2,
    optic,
    brake,
    stop: glow(5768717, 0.7),
    red,
    reverse,
    amber: amber4,
    carbon: e2.setup.aero && high ? laminate() : mat(2237481, 0.46, 0.38),
    rubber: mat(1119257, 0.89, 0, { side: T53.DoubleSide }),
    trim: mat(3422525, 0.31, 0.5),
    dark: mat(461581, 0.64, 0.16),
    chrome: mat(13159116, 0.204, 0.91)
  };
}
function shadowTexture() {
  return fabric(128, 128, (ctx, W, H) => {
    const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
    g.addColorStop(0, "#000000fe");
    g.addColorStop(0.45, "#000000d8");
    g.addColorStop(0.72, "#0000008f");
    g.addColorStop(1, "#00000000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  });
}
var CarView = class {
  /** `loose`: only its name. The rest is for made(). */
  constructor(e2, high = true, loose = false) {
    this.e = e2;
    this.high = high;
    this.id = e2.id;
    this.root.name = e2.model + "-" + e2.id;
    this.root.layer = -2;
    if (!loose) atOnce(this.made(false));
  }
  /** Puts it together. With `patience` its pictures are painted one by one, and nothing takes long at once. */
  *made(patience = true) {
    const parts3 = this.parts();
    if (patience) {
      const queue = [];
      while (!patiently(() => parts3.next(), queue).done) yield;
      while (paintNext(queue)) yield;
    } else atOnce(parts3);
    if (this.e.ghost) return this.ghostStyle();
    this.rig();
    this.frame.before = () => this.roll();
    yield;
    if (!this.high && globalThis.__matrixLite && !globalThis.__torqueVR) this.thin();
  }
  *parts() {
    const { e: e2, high } = this, d = cars_default[e2.model], m = this.m = makeFinish(e2, high, this.coverage);
    this.glass = m.glass;
    const shell = new Shell(e2, m, high && !globalThis.__matrixSafe);
    buildCompact(!high, () => shell.body(this.body));
    yield;
    buildCompact(!high, () => shell.dress(this.body));
    yield;
    this.roof = shell.roofProfile();
    this.pods = shell.pods;
    this.wetScreen = shell.wetScreen;
    this.offset = d.base * (1 - d.front) - d.axles[0];
    this.body.position.x = this.offset;
    const anchor = d.glass[0] + 0.113;
    const lensHeight = d.body.reduce((top3, [x, , y]) => x > anchor ? Math.max(top3, y + 0.354 * (x - anchor)) : top3, 0.925);
    this.bonnet.set(anchor + this.offset, lensHeight, 0);
    this.bumper.set(shell.nose + this.offset + 0.162, 0.572, 0);
    const rubber2 = tyreMaterial(high, this.root);
    const ink7 = high ? sharedTexture(this.root, `sidewall/${e2.model}`, () => rubberSurface(e2.model)) : null;
    const sidewall = ink7 ? mat(16777215, 0.843, 0.013, { map: ink7, bumpMap: ink7, bumpScale: 72e-5 }) : rubber2;
    this.brakes = discMaterial(high, this.root);
    const caliper = mat(e2.setup.brakes ? 16755994 : 12920083, 0.3, 0.46);
    const sample = wheel(e2, m, rubber2, sidewall, this.brakes, caliper, high);
    if (high) {
      this.band = mat(compound[e2.setup.tyre], 0.69);
      for (const dir3 of [-1, 1]) {
        const band2 = ring(sample.spin, this.band, d.radius * shoulder.radius, 292e-5, 0, 0, d.tyreWidth * dir3 * shoulder.bulge * 0.5, "z", shoulder.segments);
        band2.name = "compound";
      }
    }
    const shadow = this.shadow = unlit(197634, { map: sharedTexture(this.root, `tyre shadows`, shadowTexture), transparent: true, opacity: 0.87, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.contact = new ContactShade(this.root, shadow, e2.model, this.offset, high);
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 ? 1 : -1;
      const hub = i ? sample.hub.clone() : sample.hub, spin2 = hub.children[0];
      this.root.add(hub);
      hub.position.set(d.axles[i >> 1] + this.offset, d.radius, sign * d.track * 0.5);
      const rotor = hub.getObjectByName("rotor");
      const caliper2 = hub.getObjectByName("caliper");
      caliper2.scale.x = i < 2 ? sign : -sign;
      const face4 = i ? discMaterial(high, this.root) : this.brakes;
      if (i) rotor.traverse((node) => {
        if (node instanceof T53.Mesh && node.material === this.brakes) node.material = keyedMap(face4);
      });
      this.wheels.push({ hub, spin: spin2, rotor, caliper: caliper2, face: face4, mount: new Upright(this.root, d, i, m, high) });
    }
    yield;
    let cabin;
    buildCompact(!high, () => {
      cabin = new Cabin(this.body, e2, m, high, this.roof);
    });
    this.cabin = cabin;
    this.root.traverse((o) => {
      if (o instanceof T53.Mesh) o.castShadow = o.material === m.paint || o.material === rubber2 || o.material === m.rubber;
    });
  }
  /** Draws the car as a few meshes. See rig.ts. */
  rig() {
    const { wheels: w, high, cabin, body } = this, d = cars_default[this.e.model];
    const ball = new T53.Sphere(V(this.offset, 0.62, 0), Math.hypot(d.length, d.width) * 0.5 + 0.55);
    // A stop in the pits changes the wheels for copies of these.
    const tyre = new T53.Group();
    for (const o of w[0].spin.children) tyre.add(o.clone());
    for (const wh of w) wh.tyre = tyre;
    this.frame = fuse(this.root, [
      this.root, body, ...w.map((o) => o.hub), ...w.map((o) => o.spin), ...w.map((o) => o.rotor),
      ...w.flatMap(({ mount: o }) => o.bones), ...cabin.bones
    ], ball, {
      repeats: high ? [w.map((o) => o.spin), w.map((o) => o.rotor)] : [],
      split: high ? [[cabin.pilot], w.flatMap((o) => [o.mount.root, o.hub])] : [],
      keep: [...this.pods, ...cabin.places],
      // Not for the driver's own: from the seat, the backs of its panels would show.
      double: !high,
      eye: high ? V(d.cockpit[0] + this.offset, d.cockpit[1], d.cockpit[2]) : void 0
    });
  }
  /** Gets it ready to be drawn with fewer triangles from afar. */
  thin() {
    if (this.slim) return;
    this.slim = true;
    this.root.traverse((o) => o instanceof T53.Mesh && thinOut(o, this.root));
  }
  slim = false;
  frame;
  e;
  coverage = opaque();
  pods;
  wings = [];
  wetScreen;
  ghostOpacity = 1;
  ghostMaterials = /* @__PURE__ */ new Map();
  root = new T53.Group();
  body = group(this.root);
  wheels = [];
  m;
  glass;
  brakes;
  shadow;
  contact;
  team;
  band;
  cabin;
  roof;
  offset;
  high;
  id;
  bonnet = new T53.Vector3();
  bumper = new T53.Vector3();
  ghostStyle() {
    const color5 = new T53.Color(this.e.look.paint);
    const rim3 = N11.float(1).sub(N11.normalView.dot(N11.positionViewDirection).abs()).pow(2);
    const fill = new T53.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, toneMapped: false });
    fill.colorNode = N11.mix(N11.color(color5.clone().multiplyScalar(0.421)), N11.color(color5.clone().lerp(new T53.Color(15072511), 0.76)), rim3);
    const bright2 = unlit(color5.clone().lerp(new T53.Color(16580607), 0.581), { transparent: true, depthWrite: false, toneMapped: false });
    const glass12 = unlit(color5, { transparent: true, depthWrite: false, toneMapped: false });
    const trim4 = unlit(color5.clone().multiplyScalar(0.43), { transparent: true, depthWrite: false, toneMapped: false });
    this.ghostMaterials = /* @__PURE__ */ new Map([[fill, 1.12], [glass12, 0.42], [bright2, 1.5], [trim4, 0.33]]);
    this.cabin.root.visible = false;
    // One sees through the body, and on a whole car nobody sees these.
    for (const { mount } of this.wheels) mount.root.visible = false;
    this.root.traverse((obj) => {
      if (!(obj instanceof T53.Mesh)) return;
      obj.castShadow = obj.receiveShadow = false;
      const m = obj.material;
      if (m.polygonOffset || m.map || m.vertexColors && obj.parent === this.cabin.root) obj.visible = false;
      obj.material = m === this.m.paint ? fill : m === this.glass ? glass12 : m === this.m.brake || m === this.m.stop || m === this.m.chrome || m === this.m.white || m === this.m.optic || m === this.m.red ? bright2 : trim4;
    });
    this.fade(0.5);
  }
  fade(f) {
    this.ghostOpacity = f;
    for (const [m, q2] of this.ghostMaterials) m.opacity = q2 * f;
  }
  /** How far along a ray this car is, by its measures: its triangles are the graphics chip's alone (handOver). */
  struck(ray) {
    const d = cars_default[this.e.model], { body } = d, [cowl, a, b, deck2, top3] = d.glass;
    const near = ray.clone().applyMatrix4(this.body.matrixWorld.clone().invert()), box12 = new T53.Box3(), at3 = V();
    const boxes = body.slice(1).map((q2, i) => [body[i][0], q2[0], 0.1, Math.max(body[i][2], q2[2]), Math.max(body[i][1], q2[1])]);
    const sill = smoothLookup(body, (deck2 + cowl) / 2, 2);
    boxes.push([deck2, cowl, sill, (sill + top3) / 2, 0.86], [b, a, sill, top3, 0.72]);
    let first = Infinity;
    for (const [x0, x1, y0, y1, w] of boxes) {
      box12.min.set(x0, y0, -w * d.width / 2);
      box12.max.set(x1, y1, w * d.width / 2);
      if (near.intersectBox(box12, at3)) first = Math.min(first, at3.distanceTo(near.origin));
    }
    return first;
  }
  pose(v) {
    this.root.position.set(v.x, v.y + v.jack * .145, v.z);
    this.root.rotation.set(-v.roll, -v.yaw, v.pitch, "YZX");
    const stops = v.brake > .05;
    this.m.brake.color.set(16716038).multiplyScalar(stops ? 2.873 : .642);
    this.m.stop.color.set(stops ? 16718349 : 6095377).multiplyScalar(stops ? 2.754 : .673);
    this.m.reverse.emissive.setScalar(v.gear < 0 ? 2.5 : 0);
  }
  crew() {
    return this.team ??= new PitTeam(this.root, this.e, this.wheels, this.shadow);
  }
  sync(v, t2, rain = 0, tyre = this.e.setup.tyre, request = tyre, sweep = wiper(t2, rain), course2, box12, seated = false, seat2) {
    this.coverage.value = v.invuln > 0 ? 0.293 + 0.102 * Math.cos(t2 * 10) : 1;
    this.band?.color.set(compound[tyre]);
    // Every frame begins with interior(false): the driver's seat shows by how lately it was looked from.
    this.cabin.sync(v, t2, sweep, seat2, !!course2 && performance.now() - this.seatedAt > 250);
    this.wetScreen?.update(t2, rain, sweep);
    const d = cars_default[this.e.model];
    this.pose(v);
    if (course2 && !this.e.ghost) this.contact.at(v, course2);
    this.body.position.y = seated ? 0 : 75e-5 * Math.sin(t2 * v.rpm * 0.024);
    const working = v.boxTime >= 0 || box12 !== void 0 && (v.pit === "in" || v.pit === "leave");
    this.rolled = v;
    this.seated = seated;
    // A rival's wheels and springs wait until somebody sees them.
    if (this.high || working || this.team || !this.frame) this.roll();
    if (working && !this.e.ghost) this.crew();
    this.team?.update(v, tyre, request, course2, box12);
  }
  rolled = null;
  seated = false;
  /** Turns the wheels, and has the springs follow the road. */
  roll() {
    const v = this.rolled, d = cars_default[this.e.model], { seated } = this;
    if (!v) return;
    this.rolled = null;
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 ? 1 : -1, wh = this.wheels[i], z = sign * d.track * 0.5;
      const steer = i < 2 ? Math.atan2(d.base * Math.tan(v.steer), d.base - z * Math.tan(v.steer)) : 0;
      wh.face.emissive.setRGB(1.45, 0.195, 0.015).multiplyScalar(smooth(430, 830, v.discs?.[i] ?? v.heat));
      wh.hub.rotation.y = (sign < 0 ? Math.PI : 0) - steer;
      wh.hub.position.y = d.radius + v.stroke[i];
      wh.hub.position.z = z;
      if (!seated) wh.mount.set(v.stroke[i], steer);
      wh.rotor.rotation.z = wh.spin.rotation.z = -v.spin[i] * sign;
    }
  }
  /** On a phone the wheels, brakes and springs are over half of the player's car. No camera on the car itself sees them. */
  showWheels(on) {
    if (globalThis.__matrixLite && !globalThis.__torqueVR && this.high && this.frame) for (const { hub, mount } of this.wheels) hub.visible = mount.root.visible = on;
  }
  seatedAt = -Infinity;
  interior(on, aspect) {
    if (on) this.seatedAt = performance.now();
    if (on && !this.cabin.high) {
      // The simple cabin is part of the car's rig, and stays there unseen.
      if (this.frame) this.cabin.root.visible = false;
      else destroy(this.cabin.root);
      this.cabin = new Cabin(this.body, this.e, this.m, true, this.roof);
      if (this.frame) fuse(this.cabin.root, this.cabin.bones, new T53.Sphere(V(), 2.4), { split: [[this.cabin.pilot]], keep: this.cabin.places });
    }
    if (on && !this.wings.length && this.cabin.mirrorMat) {
      this.wings = this.pods.map((p, i) => wingGlass(p, i ? 1 : -1, this.cabin.mirrorMat));
    }
    for (const lens of this.wings) lens.visible = on;
    this.cabin.interior(on, aspect);
    this.showWheels(!on);
    this.glass.opacity = on ? 0.082 : 0.57;
    // From the seat the windscreen is all of the view and hardly there: on a phone, without the lacquer that nobody can see.
    if (globalThis.__matrixLite && !this.e.ghost && (on || this.panes)) {
      if (!this.panes) {
        const { color: color5, roughness, metalness, side: side2 } = this.glass;
        this.pane = new T53.MeshStandardNodeMaterial({ color: color5, roughness, metalness, side: side2, transparent: true, opacity: 0.082, depthWrite: false });
        this.pane.forceSinglePass = true;
        this.panes = [];
        this.root.traverse((o) => {
          if (o.material === this.glass) this.panes.push(o);
        });
      }
      for (const o of this.panes) o.material = on ? this.pane : this.glass;
    }
  }
  pane;
  panes;
  reflection;
  dispose() {
    this.reflection?.dispose();
    for (const o of this.panes ?? []) o.material = this.glass;
    this.pane?.dispose();
    destroy(this.root);
  }
};


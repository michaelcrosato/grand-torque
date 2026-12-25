// src/view/debug.ts
var Diagnostic = class {
  line = false;
  probes = false;
  contacts = false;
  free = false;
  visible = false;
  times = [];
  p95 = 0;
  fps = 0;
  physics = 0;
  latency = 0;
  age = -1;
  counter = 0;
  timestamp = 0;
  last;
  root;
  path;
  wheels;
  bounds;
  freeCam;
  text = el("diag");
  meter = new FrameMeter(this.text);
  since = -1;
  inputAge = false;
  tick(dt, physics, when, age2, since = -1, inputAge = false) {
    const ms2 = dt * 1e3;
    if (dt > 0 && Number.isFinite(dt)) this.times.push(ms2);
    if (this.times.length > 150) this.times.shift();
    this.physics = lerp(this.physics, physics, 0.21);
    if (when > this.timestamp) {
      this.latency = Math.max(0, performance.now() - when);
      this.timestamp = when;
    }
    this.age = age2;
    this.since = since;
    this.inputAge = inputAge;
    this.counter++;
    if (this.times.length && (this.counter % 10 === 0 || !this.p95)) {
      const a = [...this.times].sort((a2, b) => a2 - b);
      this.p95 = a[Math.ceil(a.length * 0.95) - 1];
      this.fps = 1e3 * a.length / Math.max(1, a.reduce((s, n) => s + n, 0));
    }
  }
  update(w, c, view, site = "live") {
    const flags2 = this.line || c.entry.assists.line || this.probes || this.contacts;
    if (this.last !== w) {
      this.clearWorld();
      this.last = w;
    }
    if (!window.boot.noui && flags2) {
      if (!this.root) this.build(w, view);
      this.root.visible = true;
      this.path.visible = this.line || c.entry.assists.line;
      const tools = this.probes || this.contacts;
      if (tools && !this.wheels) this.shapes(w);
      if (this.wheels) {
        this.wheels.visible = this.probes;
        this.bounds.visible = this.contacts;
      }
      if (tools) for (let i = 0; i < w.cars.length; i++) {
        const o = w.cars[i], b = this.bounds.children[i];
        b.visible = o.active;
        b.position.set(o.x, o.y + 0.566, o.z);
        b.rotation.set(-o.roll, -o.yaw, o.pitch, "YZX");
        for (let k = 0; k < 4; k++) {
          const wh = o.wheels[k], p = this.wheels.children[i * 4 + k];
          const v = w.track.pos(wh.s, wh.d);
          p.position.set(v.x, v.y + 0.8, v.z);
          p.scale.y = clamp(wh.load / (o.data.mass * 2.46), 0.05, 3);
        }
      }
    } else if (this.root) this.root.visible = false;
    this.text.hidden = !this.visible || window.boot.noui || site === "off";
    if (!this.text.hidden) this.meter.draw(this, w, c, site);
  }
  build(w, view) {
    const root = this.root = group(view.scene), track = w.track;
    this.path = drivingLine(root, track);
  }
  shapes(w) {
    const { root } = this;
    this.wheels = group(root);
    this.bounds = group(root);
    const outline2 = unlit(5173995, { depthTest: false, wireframe: true, transparent: true });
    const red = unlit(16735780, { depthTest: false, transparent: true });
    for (const c of w.cars) {
      mesh(this.bounds, new T93.BoxGeometry(c.data.length, 0.936, c.data.width), outline2, 0, 0, 0, false).renderOrder = 17;
      for (const wh of c.wheels) mesh(this.wheels, new T93.CylinderGeometry(0.032, 0.11, 1.533, 9), red, 0, 0, 0, false).renderOrder = 17;
    }
  }
  clearWorld() {
    this.text.hidden = true;
    if (this.root) destroy(this.root);
    this.root = this.wheels = this.bounds = void 0;
    this.path = void 0;
    this.last = void 0;
  }
};


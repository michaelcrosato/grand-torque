// src/view/cameras.ts
const T23=__webgpu;
var cameraModes = ["chase", "cockpit", "bonnet", "bumper"];
var centre = () => ({ x: 0, y: 0, rear: false });
var hulls = /* @__PURE__ */ new Map();
var localEye = new T23.Matrix4();
var tilt2 = new T23.Euler();
var inView = new T23.Vector3();
function keepInFrame(cam, d, offset, p, aspect, tall) {
  let hull = hulls.get(d);
  if (!hull) {
    hull = [];
    for (const sign of [-1, 1]) {
      for (const x of d.axles) hull.push(V(x, 0, sign * (d.track + d.tyreWidth) * 0.5));
      for (const i of [0, 1, 2, d.body.length - 3, d.body.length - 2, d.body.length - 1]) {
        const [x, width, top3] = d.body[i];
        hull.push(V(x, 0.104, sign * d.width * 0.494 * width), V(x, top3, sign * d.width * 0.432 * width));
      }
      const rear = d.body[0][0] - 0.081, front = d.body[d.body.length - 1][0] + 0.083;
      hull.push(V(rear, 0.312, sign * d.width * 0.421), V(front, 0.243, sign * d.width * 0.397));
      hull.push(V(d.glass[0] - 0.2, 1.067, sign * d.width * 0.59));
      if (d === cars_default.brina) hull.push(V(rear, 1.131, sign * d.width * 0.447));
      for (const i of [1, 2]) hull.push(V(d.glass[i], d.glass[4], sign * d.width * 0.36));
    }
    hulls.set(d, hull);
  }
  cam.updateMatrixWorld();
  localEye.makeRotationFromEuler(tilt2.set(-p.roll, -p.yaw, p.pitch, "YZX")).setPosition(p.x, p.y + p.jack * 0.145, p.z);
  localEye.premultiply(cam.matrixWorldInverse);
  let tan = 0;
  for (const corner of hull) {
    const v = inView.copy(corner);
    v.x += offset;
    v.applyMatrix4(localEye);
    const span5 = Math.max(Math.abs(v.x) / (0.911 * aspect), v.y / (0.923 - tall * 0.158), -v.y / (0.93 + tall * 0.158));
    tan = Math.max(tan, span5 / Math.max(0.09, -v.z));
  }
  cam.fov = Math.min(105 + 22 * tall, Math.max(cam.fov, Math.atan(tan) * 360 / Math.PI));
}
var CameraRig = class {
  constructor(mode = "chase") {
    this.mode = mode;
  }
  mode;
  cam = new T23.PerspectiveCamera(52, 1, 0.038, 2400);
  rear = new T23.PerspectiveCamera(rearAngle, rearRatio, 0.11, 2400);
  texture;
  /** The mirrors that show it. */
  worn;
  save = new T23.PerspectiveCamera();
  orbit = NaN;
  pressure = 0;
  yaw = NaN;
  pitch = 0;
  v = 0;
  lookX = 0;
  lookY = 0;
  last = "";
  look = centre();
  reset() {
    this.yaw = this.orbit = NaN;
    this.pressure = 0;
    this.last = "";
    this.lookX = this.lookY = 0;
  }
  // Films share a physical camera with the player. The orbit's rate
  // limiter and how hard a barrier folded the arm in affect the next turn.
  remember() {
    const { mode, yaw, pitch: pitch2, v, lookX, lookY, last, orbit, pressure } = this;
    const look = { ...this.look };
    return () => {
      Object.assign(this, { mode, yaw, pitch: pitch2, v, lookX, lookY, last, orbit, pressure, look });
    };
  }
  cycle() {
    this.mode = cameraModes[(cameraModes.indexOf(this.mode) + 1) % cameraModes.length];
    this.reset();
  }
  update(w, c, p, car2, dt, aspect, motion = 1) {
    const { cam, look } = this;
    cam.clearViewOffset();
    cam.aspect = aspect;
    const key2 = this.mode + "." + p.serial + "." + c.entry.id;
    const first = !Number.isFinite(this.yaw) || key2 !== this.last;
    this.last = key2;
    const co = Math.cos(p.yaw), si = Math.sin(p.yaw);
    const pos = (x, y, z = 0) => V(p.x + co * x - si * z, p.y + y, p.z + si * x + co * z);
    const velocity2 = Math.atan2(c.vz, c.vx), beta = clamp(angle(velocity2 - p.yaw), -0.368, 0.368);
    this.yaw = first ? p.yaw : mixAngle(this.yaw, p.yaw + beta * 0.27 * smooth(4, 11, c.u), 1 - Math.exp(-10 * dt));
    this.pitch = first ? p.pitch : damp(this.pitch, p.pitch, 8, dt);
    this.v = first ? c.speed : damp(this.v, c.speed, 3, dt);
    this.lookX = damp(this.lookX, look.x * 2.21, 12, dt);
    this.lookY = damp(this.lookY, look.y * 0.71, 12, dt);
    const inside = this.mode === "cockpit" && !look.rear;
    cam.near = inside ? 0.038 : this.mode === "chase" ? 0.32 : 0.153;
    car2.interior(inside, aspect);
    if (this.mode !== "chase" || look.rear) car2.showWheels(false);
    const tall = clamp((1.14 - aspect) * 1.53);
    if (look.rear) {
      this.orbit = NaN;
      cam.position.set(car2.offset - c.data.length * 0.5 - 0.18, 1.27, 0).applyQuaternion(car2.root.quaternion).add(car2.root.position);
      cam.lookAt(pos(-22, 1.26 - p.pitch * 22));
      cam.fov = 56 + tall * 16;
    } else if (this.mode === "cockpit" || this.mode === "bonnet" || this.mode === "bumper") {
      const [dx2, dy2, dz] = c.data.cockpit;
      const bonnet2 = this.mode === "bonnet";
      const pitch2 = p.pitch;
      const framing = cockpitWindow(c.entry.model, tall);
      if (inside) cam.position.set(dx2 + car2.offset, dy2 + eyeRise(c.entry.model) + 0.013 * motion * clamp(-c.ax / 6, -1, 1), dz);
      else cam.position.copy(bonnet2 ? car2.bonnet : car2.bumper);
      cam.position.applyQuaternion(car2.root.quaternion).add(car2.root.position);
      const turn = p.yaw + this.lookX;
      const incline = lerp(this.pitch, pitch2, 0.52) - this.lookY - (inside ? framing.down : bonnet2 ? 0.09 : 0.029);
      cam.lookAt(cam.position.x + Math.cos(turn), cam.position.y + incline, cam.position.z + Math.sin(turn));
      cam.rotateZ(p.roll * (inside ? 0.81 : 0.57) * motion);
      cam.fov = inside ? framing.vertical : 58 + this.v * 0.108 + tall * 17;
      if (inside && car2.cabin.mirrorMat) {
        this.rear.position.copy(pos(-0.82, 1.096 - p.pitch * 0.82, 0));
        this.rear.lookAt(pos(-21, 0.666 - p.pitch * 21, 0));
        this.rear.updateProjectionMatrix();
      }
    } else {
      const aft = 6.865 + tall * 2.05, sight = 15 + clamp(this.v * 0.17, 0, 11);
      const wish = this.yaw + this.lookX;
      const rate2 = lerp(5.85, 1.423, this.pressure) * lerp(0.778, 1, motion);
      const step6 = dt * rate2;
      const theta = first || !Number.isFinite(this.orbit) ? wish : this.orbit + clamp(angle(wish - this.orbit), -step6, step6);
      this.orbit = theta;
      let x = p.x - aft * Math.cos(theta), z = p.z - aft * Math.sin(theta);
      const r = w.track, service2 = p.pit === "in" || p.pit === "box" || p.pit === "leave";
      let station = r.project(x, z, p.s, 22);
      for (let i = 0; i < 3; i++) {
        const edge3 = r.bounds(station, service2);
        const push = station.d - clamp(station.d, -edge3.left + 0.59, edge3.right - 0.59);
        if (Math.abs(push) < 1e-3) break;
        x += station.fz * push;
        z -= station.fx * push;
        station = r.project(x, z, p.s, 22);
      }
      const dx2 = p.x - x, dz = p.z - z, arm3 = Math.hypot(dx2, dz);
      const tight = smooth(aft * 0.92, aft * 0.23, arm3);
      this.pressure = smooth(0.993, 0.768, arm3 / aft);
      const surface4 = height(station, station.d);
      const base2 = Math.max(surface4 + 1.22, p.y + 2.157 + tall * 0.58 - this.pitch * aft * 0.73 + this.lookY * 2.9);
      const lifted = lerp(base2, Math.max(p.y + 4.036 + tall * 0.37, base2), tight);
      const portal = r.id !== "yard" && service2 ? smooth(16, 3, Math.abs(r.rel(station.s) + 114.45)) : 0;
      const h = Math.min(lifted, surface4 + 4.422 - portal * 1.254);
      cam.position.set(x, h, z);
      const preview = clamp(angle(p.yaw - this.yaw), -0.23, 0.23) * 0.293 + p.steer * 0.102;
      const actual = Math.atan2(dz, dx2);
      const turn = actual + preview * sight / (sight + aft) * (1 - tight);
      const far = Math.atan2(p.y - h - 0.559 + this.pitch * sight * 0.75 + tall * 0.85 - this.lookY * 3.6, sight + aft);
      const centre3 = Math.atan2(p.y + 0.527 - h, arm3);
      const incline = lerp(far, centre3, tight);
      const top3 = 1 - clamp(arm3 / aft) ** 1.38;
      const roll = angle(turn - theta) * top3 + p.roll * 0.112 * motion;
      cam.rotation.set(incline, -Math.PI * 0.5 - turn, roll, "YXZ");
      cam.fov = clamp(51.6 + this.v * 0.155 + 17 * tall, 50, 81);
      keepInFrame(cam, c.data, car2.offset, p, aspect, tall);
      // From straight behind and above, as it nearly always is, the body hides every wheel of the car, unless one sees through it.
      if (!(p.invuln > 0) && Math.abs(angle(actual - p.yaw)) < 0.1 && arm3 < 7 && h > p.y + 1.7 && Math.abs(p.roll) < 0.12 && Math.min(...p.stroke) > -0.09) car2.showWheels(false);
    }
    if (tall > 2e-3 && this.mode === "chase" && !look.rear) cam.setViewOffset(aspect, 1, 0, tall * 0.079, aspect, 1);
    cam.updateProjectionMatrix();
  }
  drawMirror(car2, r, scene, camera, seated = false) {
    const m = car2.cabin.mirrorMat;
    if (!seated && (this.mode !== "cockpit" || this.look.rear) || !m) return;
    if (!this.texture) this.texture = new T23.RenderTarget(globalThis.__matrixLite ? 256 * rearScale : 512 * rearScale, globalThis.__matrixLite ? 70 : 140, { type: T23.HalfFloatType, colorSpace: T23.LinearSRGBColorSpace, samples: globalThis.__matrixFast ? 0 : 4 });
    const { worn } = this;
    this.worn = m;
    // In a replay one goes from seat to seat: the last one's mirrors can be in sight of these, and can't show what's just being drawn.
    if (worn && worn !== m && worn.map === this.texture.texture) {
      worn.map = null;
      worn.color.setHex(4477540);
      worn.needsUpdate = true;
    }
    if (m.map !== this.texture.texture) {
      m.map = this.texture.texture;
      m.color.setScalar(1);
      m.needsUpdate = true;
    }
    const restore = r.getRenderTarget(), show = car2.root.visible;
    const enabled = r.xr.enabled;
    if (camera) this.save.copy(camera);
    try {
      if (seated) r.xr.enabled = false;
      car2.root.visible = false;
      if (camera) camera.copy(this.rear);
      r.setRenderTarget(this.texture);
      r.render(scene, camera ?? this.rear);
    } finally {
      if (camera) camera.copy(this.save);
      car2.root.visible = show;
      r.xr.enabled = enabled;
      r.setRenderTarget(restore);
    }
  }
  dispose() {
    this.texture?.dispose();
    this.texture = this.worn = void 0;
  }
};
function dolly(cam, p, d, side2, k, box12) {
  const offset = d.base * (1 - d.front) - d.axles[0];
  const across = box12 ? 5.09 + 0.197 * Math.sin(k * Math.PI) : lerp(4.68, 4.754, k);
  const x = box12 ? lerp(4.11, -2.184, k) : lerp(7.9, -5.15, k);
  const y = box12 ? lerp(1.213, 1.971, k) : lerp(1.08, 2.54, k);
  const co = Math.cos(p.yaw), si = Math.sin(p.yaw);
  const point = (x2, y2, z = 0) => V(p.x + co * (x2 + offset) - si * z, p.y + y2, p.z + si * (x2 + offset) + co * z);
  cam.position.copy(point(x, y, side2 * across));
  const look = box12 ? lerp(0.156, -0.217, k) : lerp(-0.31, 0.548, k);
  cam.lookAt(point(look, box12 ? 0.642 : 0.656));
  const scale2 = lerp(0.947, 1.01, smooth(3.9, 4.58, d.length));
  const width = box12 ? 0.781 : lerp(0.414, 0.695, smooth(-0.117, 0.531, k));
  const height3 = box12 ? 0.401 : lerp(0.254, 0.373, smooth(0.18, 0.583, k));
  cam.fov = Math.atan(Math.max(height3, scale2 * width / cam.aspect)) * 360 / Math.PI;
  cam.updateProjectionMatrix();
}


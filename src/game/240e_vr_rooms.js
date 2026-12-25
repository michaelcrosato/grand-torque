// src/vr/rooms.ts
// Where the player is: at the wheel, in the club's garage, or in the dark while a race is put together.

/** The 3D picture may be smaller than the headset's, and is stretched to it as it's given its colours: `eyeScale`, 1 or less. */
function ownEyes(r) {
  const take = r._getFrameBufferTarget;
  r.eyeScale = 1;
  r._getFrameBufferTarget = function() {
    const out = this._outputRenderTarget, k = this.eyeScale;
    if (!out || k >= 1 || !this.xr.enabled || !this.xr.isPresenting) return take.call(this);
    const { width, height: height3 } = out;
    out.width = Math.round(width * k);
    out.height = Math.round(height3 * k);
    try {
      const target = take.call(this);
      target.viewport.multiplyScalar(k);
      target.scissor.multiplyScalar(k);
      return target;
    } finally {
      out.width = width;
      out.height = height3;
    }
  };
}

/**
 * Fewer shaders, made once. For two eyes three.js r180 writes the number of a buffer's node into every shader, so that no
 * two are ever the same. Counted by their order in the shader, a quarter of them turn out to be. And they stay once
 * they're made: the next car in the garage needs most of them again.
 */
function keepShaders(r) {
  const gpu = r.backend, create = gpu.createNodeBuilder;
  gpu.createNodeBuilder = function(...args) {
    const b = create.apply(this, args), bind = b.getUniformFromNode, order = /* @__PURE__ */ new Map();
    b.getUniformFromNode = function(node, type, stage, ...more) {
      const uniform = bind.call(this, node, type, stage, ...more);
      if (type === "buffer") {
        const { uniformGPU } = this.getDataFromNode(node, stage, this.globalCache);
        if (!order.has(node)) order.set(node, order.size);
        node.name = uniformGPU.name = "NodeBuffer_" + order.get(node);
        uniform.name = "buffer" + order.get(node);
      }
      return uniform;
    };
    return b;
  };
  r._pipelines._releasePipeline = r._pipelines._releaseProgram = () => {};
}

/**
 * What three.js r180 leaves behind under WebGL: the depth buffer of every picture that changes its size, tens of megabytes
 * each on a headset, and the vertex arrays of shapes that are gone, which keep those shapes in memory.
 */
function clearUp(r) {
  const gpu = r.backend, { gl, textureUtils, attributeUtils } = gpu, users = /* @__PURE__ */ new Map(), gone = /* @__PURE__ */ new WeakSet();
  // Leaving VR before its first picture finds none to throw away: three.js would stop there, half-way out, for good.
  const reset3 = r._resetXRState;
  r._resetXRState = function() {
    this._frameBufferTarget ??= { dispose() {} };
    return reset3.call(this);
  };
  const free = textureUtils.deallocateRenderBuffers, make = gpu._createVao, drop = attributeUtils.destroyAttribute, draw = gpu.draw;
  textureUtils.deallocateRenderBuffers = function(target) {
    const data = target && gpu.get(target);
    if (data?.xrDepthRenderbuffer) {
      gl.deleteRenderbuffer(data.xrDepthRenderbuffer);
      delete data.xrDepthRenderbuffer;
    }
    return free.call(this, target);
  };
  gpu._createVao = function(attributes) {
    const key2 = this._getVaoKey(attributes);
    for (const a of attributes) {
      const { id } = this.get(a);
      if (!users.has(id)) users.set(id, /* @__PURE__ */ new Set());
      users.get(id).add(key2);
    }
    return make.call(this, attributes);
  };
  attributeUtils.destroyAttribute = function(attribute) {
    const { id } = gpu.get(attribute);
    for (const key2 of users.get(id) ?? []) {
      const vao = gpu.vaoCache[key2];
      if (!vao) continue;
      gone.add(vao);
      gl.deleteVertexArray(vao);
      delete gpu.vaoCache[key2];
    }
    users.delete(id);
    return drop.call(this, attribute);
  };
  // A shape that shared a buffer with one that's gone gets a new array for what's left.
  gpu.draw = function(object, ...more) {
    const data = this.get(object.getAttributes());
    if (gone.has(data.vaoGPU)) data.vaoGPU = void 0;
    return draw.call(this, object, ...more);
  };
}

/**
 * The page's own clock, `requestAnimationFrame`, may stand still while somebody is in VR, and in headsets' browsers it has
 * been seen to. Whatever waits for it then, such as three.js for its shaders, goes by a timer instead, and by the headset's
 * pictures should timers be held back as well.
 */
class PageClock {
  constructor() {
    const ask = window.requestAnimationFrame.bind(window);
    this.next = () => this.worn ? setTimeout(this.turn, 14) : ask(this.turn);
    window.requestAnimationFrame = (f) => {
      if (!this.waiting.size) {
        this.since = performance.now();
        this.next();
      }
      this.waiting.set(++this.last, f);
      return this.last;
    };
    window.cancelAnimationFrame = (id) => {
      this.waiting.delete(id);
      this.due?.delete(id);
    };
  }
  worn = false;
  waiting = /* @__PURE__ */ new Map();
  due = null;
  last = 0;
  since = 0;
  turn = () => {
    if (this.due) return;
    this.due = this.waiting;
    this.waiting = /* @__PURE__ */ new Map();
    const now = performance.now();
    try {
      for (const f of this.due.values()) {
        try {
          f(now);
        } catch (err) {
          reportError(err);
        }
      }
    } finally {
      this.due = null;
    }
  };
  /** Into the headset or out of it: what waits already goes by the other clock from here on. */
  wear(on) {
    this.worn = on;
    if (this.waiting.size) this.next();
  }
  /** One more picture for the headset. */
  pulse() {
    if (this.waiting.size && performance.now() - this.since > 90) this.turn();
  }
}

/** A place to sit. The headset's own space hangs under the seat, turned so that the player looks straight ahead from it. */
class VRPlace {
  constructor(vr, scene) {
    this.vr = vr;
    this.scene = scene;
    this.origin = group(this.seat);
    this.camera = new T91.PerspectiveCamera(88, 1, 0.038, 2400);
    this.origin.add(this.camera);
    this.sight = this.camera.clone(false);
    this.seat.visible = false;
    scene.add(this.seat);
  }
  seat = new T91.Group();
  head = V();
  enter() {
    this.seat.visible = true;
  }
  leave() {
    this.seat.visible = false;
  }
  /** Puts the headset's space where the player last asked for it, and `sight` where their eyes are. */
  aim(pose) {
    const { origin, sight, seat: seat2, vr } = this;
    origin.position.copy(vr.space.position);
    origin.quaternion.copy(vr.space.quaternion);
    if (pose) {
      const { position, orientation: q2 } = pose.transform;
      this.head.set(position.x, position.y, position.z).applyQuaternion(origin.quaternion).add(origin.position);
      seat2.updateWorldMatrix(true, false);
      sight.position.copy(this.head).applyMatrix4(seat2.matrixWorld);
      seat2.getWorldQuaternion(sight.quaternion).multiply(origin.quaternion).multiply(vrTurn.set(q2.x, q2.y, q2.z, q2.w));
    } else {
      seat2.getWorldPosition(sight.position);
      seat2.getWorldQuaternion(sight.quaternion);
    }
    sight.updateMatrixWorld();
  }
  /** Into the headset. Everything else that's drawn, mirrors and lights and such, is drawn as if there were none. */
  draw(scene = this.scene, camera = this.camera) {
    const { r } = this.vr.g.view;
    if (r.eyeScale < 1) for (const eye of r.xr.getCamera().cameras) eye.viewport.multiplyScalar(r.eyeScale).floor();
    r.xr.enabled = true;
    try {
      r.render(scene, camera);
    } finally {
      r.xr.enabled = false;
    }
  }
}

/** At the wheel. Only the seat moves with the road; the head moves inside it. */
class DriverSeat extends VRPlace {
  constructor(vr) {
    super(vr, vr.g.view.scene);
    this.v = vr.g.view;
    this.dash = new VRDash(this.seat);
    this.detail = new CockpitDetail(vr.g.view);
  }
  world = null;
  lastMirror = -Infinity;
  mirrorCount = 0;
  enter() {
    super.enter();
    this.lastMirror = -Infinity;
  }
  compose(pose, now, forceMirror = false) {
    const { v, vr, seat: seat2, sight } = this, g = vr.g, w = g.world;
    this.detail.lightMode = vr.lowDetail;
    const p = v.sync(w, clamp(g.acc / DT), g.timeline, void 0, this.detail, pose ? vr.hands.pose() : null)[0], car2 = v.cars[0];
    const [x, y, z] = g.player.data.cockpit;
    car2.interior(true, 16 / 9);
    car2.lining ??= cabinLining(car2);
    car2.lining.visible = true;
    seat2.position.set(x + car2.offset, y + eyeRise(car2.e.model) + vr.likes.raise, z).applyQuaternion(car2.root.quaternion).add(car2.root.position);
    seat2.quaternion.copy(car2.root.quaternion);
    seat2.rotateY(-Math.PI / 2);
    this.aim(pose);
    v.road.quay?.update(g.count);
    v.light.update(w.weather.cloud, w.weather.rain, seat2.position, false, w.time);
    const far = vr.session?.renderState.depthFar ?? 2400;
    v.light.sky.scale.setScalar(Math.min(1, far / 1900));
    v.beams.at(w, p, sight, 0);
    this.detail.landscape();
    if (this.world !== w) {
      this.world = w;
      this.serial = p.serial;
      this.lastMirror = -Infinity;
    }
    if (this.serial !== p.serial) {
      // Put back on the road: a blink, not a jump.
      this.serial = p.serial;
      vr.blink();
    }
    if (forceMirror || (g.playing || this.lastMirror === -Infinity) && now - this.lastMirror >= (vr.lowDetail ? 65 : 40)) {
      const { rear } = v.rig, cos = Math.cos(p.yaw), sin = Math.sin(p.yaw), shown = seat2.visible;
      rear.position.set(p.x - 0.82 * cos, p.y + 1.096 - 0.82 * p.pitch, p.z - 0.82 * sin);
      rear.lookAt(p.x - 21 * cos, p.y + 0.666 - 21 * p.pitch, p.z - 21 * sin);
      rear.updateProjectionMatrix();
      v.fx.draw(w, rear, 0, true, true);
      seat2.visible = false;
      this.detail.rear(car2);
      seat2.visible = shown;
      this.mirrorCount++;
      this.lastMirror = now;
    }
    v.fx.draw(w, sight, 0, true);
  }
  render(pose, now) {
    const { vr } = this, g = vr.g;
    this.compose(pose, now);
    if (g.phase === "live") this.dash.update(vr, now);
    else this.dash.hide();
    vr.menu.update(now, 0.8, false);
    this.detail.main(this.camera, this.seat.position, (camera) => this.draw(this.scene, camera));
  }
  leave() {
    super.leave();
    const car2 = this.v.cars[0];
    this.detail.sectors?.select(null);
    this.v.light.sky.scale.setScalar(1);
    if (car2?.lining) car2.lining.visible = false;
    car2?.interior(false);
    this.v.rig.reset();
    this.v.rig.look = centre();
  }
}

/** The club's garage, and the player's own hands in it. */
class VRLobby extends VRPlace {
  constructor(vr, garage) {
    super(vr, garage.scene);
    this.garage = garage;
    // Each eye would need a mirror of its own in the floor.
    garage.hangar.floor.reflect.target.parent.material = garage.rearFloor;
    garage.hangar.table.pic.visible = false;
    const suit = mat(1646633, 0.75), glove = mat(14802895, 0.67), canvas = mat(3488830, 0.92), patch3 = mat(16073735, 0.34, 0.28);
    const [x, y, z] = cars_default[this.body.model].cockpit, eye = V(x, y + eyeRise(this.body.model), z), turn2 = seatToCar.clone().invert();
    const body = this.figure = group(this.seat);
    body.quaternion.copy(turn2);
    body.position.copy(eye).applyQuaternion(turn2).negate();
    this.arms = gloves(body, suit, glove, canvas, patch3);
    this.idle = controls(this.body, { steer: 0, gear: 1, shift: 0 });
    const put = garage.mount;
    garage.mount = (...args) => {
      const was = garage.car;
      put.apply(garage, args);
      if (garage.car !== was) this.receive(garage.car);
    };
  }
  /** A car that has just come in. It's there to see once the graphics chip has what it takes to draw it. */
  coming = null;
  async receive(car2) {
    this.coming = car2;
    try {
      await (await brew(this.garage, [car2.root], void 0, this.vr.eyes)).done;
    } catch (err) {
      console.warn("VR garage", err);
    } finally {
      if (this.coming === car2) this.coming = null;
    }
  }
  body = { model: "leto", setup: stock("leto") };
  /** Where the player sits for each part of the club: x, height of the eyes, z, and what's straight ahead. */
  stands = {
    title: [1.35, 1.25, -4.95, 1.05, 0.2],
    routes: [7.9, 1.5, -0.2, 7.775, 4.02],
    lift: [-0.6, 1.4, -4.4, 4.9, -0.6],
    fleet: [0.37, 1.5, -9.4, 0, -2.4]
  };
  /** Where the menu that's open belongs. Moving through its lines moves nobody. */
  spot() {
    const { name: name2 } = this.vr.g.menu, at3 = Object.entries(this.menus).find(([, all]) => all.includes(name2))?.[0] ?? "title";
    return this.vr.here !== this || name2 && name2 !== "confirm" ? this.last = at3 : this.last;
  }
  last = "title";
  menus = {
    routes: ["routes", "tour", "tourbrief", "season", "standings", "tests", "medals"],
    lift: ["lift"],
    fleet: ["parade"]
  };
  enter() {
    super.enter();
    const [x, y, z, tx, tz] = this.stands[this.spot()];
    this.seat.position.set(x, y, z);
    this.seat.rotation.set(0, Math.atan2(x - tx, z - tz), 0);
  }
  render(pose, now, dt) {
    const { garage: room, vr } = this, g = vr.g;
    room.tick += dt;
    room.opening = room.bay === "title" ? smooth(-0.63, 2.23, room.tick) : 1;
    room.body.spin = [0.25, 0.25, 0.12, 0.12];
    room.hangar.award.visible = g.profile.plate;
    room.animate(g.time, room.opening);
    room.car.interior(false);
    room.car.cabin.parked();
    this.aim(pose);
    const hands = vr.hands.pair.map((h) => h.seen ? { point: h.place, palm: h.turn, on: 0 } : null);
    this.figure.visible = hands.some(Boolean);
    if (this.figure.visible) driveArms(this.arms, this.body, this.idle, hands);
    for (const a of this.arms) for (const part of [a.arm, a.sleeve, a.palm, a.elbow, a.shoulder, a.wrist]) part.visible = !!hands[a.side < 0 ? 0 : 1];
    vr.menu.update(now, 1.75, true);
    const { root } = room.car, hidden = this.coming === room.car;
    if (hidden) root.visible = false;
    this.draw();
    if (hidden) root.visible = true;
  }
}

/** Nowhere yet: a dark floor under the loading board. */
class VRDark extends VRPlace {
  constructor(vr) {
    const scene = new T91.Scene();
    scene.background = new T91.Color(263945);
    super(vr, scene);
    const lines = [], line5 = new T91.MeshBasicMaterial({ color: 1784375, fog: false, toneMapped: false });
    const bar = new T91.BoxGeometry(1, 1, 1);
    for (let i = -7; i <= 7; i++) for (const across of [0, 1]) {
      const m = new T91.Object3D();
      m.scale.set(across ? 28 : 0.012, 0.004, across ? 0.012 : 28);
      m.position.set(across ? 0 : i * 2, -1.25, across ? i * 2 : 0);
      m.updateMatrix();
      lines.push(m.matrix.clone());
    }
    const floor3 = new T91.InstancedMesh(bar, line5, lines.length);
    lines.forEach((m, i) => floor3.setMatrixAt(i, m));
    scene.add(floor3);
  }
  render(pose, now) {
    this.aim(pose);
    this.vr.menu.update(now, 1.6, false);
    this.draw();
  }
}


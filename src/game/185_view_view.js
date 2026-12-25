// src/view/view.ts
// What a car is built from. Its tyres, final drive and brake bias change nothing one can see.
var signature = (a) => JSON.stringify([a.model, a.id, a.seat, a.driver, a.ghost, a.look, !!a.setup.gears, !!a.setup.brakes, !!a.setup.aero]);
var View = class {
  constructor(session2 = false) {
    this.session = session2;
    const options = { antialias: !globalThis.__matrixFast, alpha: false, forceWebGL: globalThis.__matrixSafe };
    if (globalThis.__torqueVR && !session2) {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", { xrCompatible: true, alpha: true, antialias: false, depth: true });
      options.forceWebGL = true;
      if (context) Object.assign(options, { canvas, context });
    }
    this.r = new T91.WebGPURenderer(options);
  }
  session;
  r;
  furnished = null;
  /** The rainy first race starts without a garage. Whoever asks for it before it's built (see Game.title) gets it now. */
  get garage() {
    if (!this.furnished && !this.session && this.road) {
      this.furnished = new Garage(this.r);
      this.furnished.mount();
      this.furnished.lightAt("morning");
    }
    return this.furnished;
  }
  set garage(garage) {
    this.furnished = garage;
  }
  surround;
  pools;
  scene = new T91.Scene();
  light;
  beams;
  fx;
  road = null;
  previous = null;
  parked = [];
  pending;
  cars = [];
  rig = new CameraRig();
  camera = this.rig.cam;
  // All Yard visits share the same camera and the same renderer list.
  overhead = new T91.OrthographicCamera(-1, 1, 1, -1, 0.1, 340);
  aspect = 1;
  width = 0;
  height = 0;
  home = 0;
  correction = { x: 0, z: 0, yaw: 0 };
  pacer;
  clearPacer() {
    this.pacer?.car.dispose();
    this.pacer = void 0;
  }
  active = null;
  odd = false;
  glanced = null;
  unshaded = [];
  sunless = null;
  /**
   * From the driver's seat a car throws no shadow on its own dash: the mirrors are drawn without it, and the sun's
   * shadows are drawn along with them. So it has to stay out of those on the frames between, too. A replay can go from
   * one driver's seat straight to another's: the car it leaves gets its shadow back.
   */
  shadeless(car2) {
    if (this.sunless !== car2) for (const o of this.unshaded.splice(0)) o.castShadow = true;
    this.sunless = car2;
    car2?.root.traverse((o) => {
      if (!o.castShadow) return;
      o.castShadow = false;
      this.unshaded.push(o);
    });
  }
  get cameraMode() {
    return this.rig.mode;
  }
  set cameraMode(m) {
    this.rig.mode = m;
  }
  async init() {
    const r = this.r;
    // The device page/shakedown.js opened while the game was downloading.
    const early = r.backend.isWebGPUBackend && await globalThis.__torqueGraphics.device();
    if (early) r.backend.parameters.device = early;
    await r.init();
    ownDraws(r);
    if (!r.backend.isWebGPUBackend) clearUp(r);
    lightPerView(r);
    if (!this.session && !globalThis.__matrixFast) this.pools = new Pools(r);
    r.toneMapping = T91.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.07;
    r.shadowMap.enabled = !globalThis.__matrixFast;
    r.shadowMap.type = T91.PCFShadowMap;
    const backend = r.backend.isWebGPUBackend ? "WebGPU" : "WebGL2";
    document.body.dataset.renderer = backend;
    document.body.dataset.revision = T91.REVISION;
    r.domElement.id = "game";
    el("stage3d").append(r.domElement);
    r.onDeviceLost = (info2) => window.boot.fail(info2.message || info2.reason, "device");
    this.light = new Lighting(this.scene, r, this.session || !!globalThis.__matrixFast);
    if (!this.session && !globalThis.__matrixFast) this.surround = new Surround(this.light);
    this.fx = new Effects(this.scene, this.session || globalThis.__matrixLite);
    this.beams = new Beams(this.light, this.session || globalThis.__matrixLite);
    this.resize();
    this.onResize = () => { this.resize(); this.redraw = true; };
    addEventListener("resize", this.onResize);
  }
  resize() {
    if (window.boot.failed || this.r.xr.getSession()) return;
    this.width = Math.max(1, document.documentElement.clientWidth || innerWidth);
    this.height = Math.max(1, document.documentElement.clientHeight || innerHeight);
    this.aspect = this.width / this.height;
    // Even a page that's zoomed out and folded away has a picture of one pixel.
    const ratio2 = Math.max(globalThis.__torqueGraphics.ratio(this.width, this.height), 1.01 / Math.min(this.width, this.height));
    this.r.setDrawingBufferSize(this.width, this.height, ratio2);
    // A picture that stands still is gone with its old size.
    this.redraw = true;
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
  }
  cancelPrepare() {
    this.pending?.dispose();
    this.pending = void 0;
  }
  resident(track) {
    return this.road?.track === track || this.previous?.track === track;
  }
  /** Whether a race in this world can begin at once: no more than a rival or two may be missing. */
  stocked(w, missing = 2) {
    if (!this.resident(w.track)) return false;
    const old = [...this.cars, ...this.parked];
    let units = 0;
    for (const [i, c] of w.cars.entries()) {
      const j = old.findIndex(this.like(w, i));
      if (j < 0) units += this.drawnWell(c, i) ? 3 : 1;
      else old.splice(j, 1);
    }
    return units <= missing;
  }
  /** Which cars are drawn in full: the players'. */
  drawnWell(c, i) {
    return i === this.home || !this.session && c.entry.seat >= 0;
  }
  /** What the cars of this race count for among the parked ones. */
  units(w) {
    return w.cars.reduce((sum, c, i) => sum + (this.drawnWell(c, i) ? 3 : 1), 0);
  }
  /** On a phone players on one screen see one another with fewer triangles from afar. A car that was drawn without can't be given them. */
  several(w) {
    return globalThis.__matrixLite && !globalThis.__torqueVR && w.cars.filter((c, i) => this.drawnWell(c, i)).length > 1;
  }
  /** Tells whether a car there is will do for this one. */
  like(w, i) {
    const c = w.cars[i], sig = signature(c.entry), high = this.drawnWell(c, i), slim = high && this.several(w);
    return (m) => m.high === high && (!slim || m.slim) && signature(m.e) === sig;
  }
  /** On a phone the course before goes before another is built: there's no room for both. Only behind the loading screen. */
  makeRoom(w) {
    if (!globalThis.__matrixLite || this.resident(w.track)) return;
    this.furnished?.dropSpare();
    this.road?.dispose();
    this.road?.root.removeFromParent();
    this.road = null;
  }
  /** On a phone a race is on: no room for what was got ready or kept for another. */
  spareCourse(w) {
    if (!globalThis.__matrixLite) return;
    this.furnished?.dropSpare();
    idlePrints.clear();
    if (this.pending?.track !== w.track) this.cancelPrepare();
    if (this.previous?.track !== w.track) {
      this.previous?.dispose();
      this.previous = null;
    }
  }
  // Advance the existing generator without replacing the visible road.
  // A cut may arrive early if the browser missed part of the programme.
  prepareCourse(track, finish = false) {
    if (this.pending && this.pending.track !== track) this.cancelPrepare();
    if (!this.pending) {
      this.pending = new TrackView(track, this.session, this.pools, this.surround?.surface, true);
      if (!finish) return;
    }
    if (!this.pending.advance(!finish)) return;
    this.previous?.dispose();
    this.previous = this.pending;
    this.pending = void 0;
    return this.previous;
  }
  prepareFilm(w) {
    if (this.active === w) return true;
    if (!this.resident(w.track)) {
      this.prepareCourse(w.track);
      return false;
    }
    this.setWorld(w);
    return false;
  }
  setCourse(w) {
    if (this.road?.track === w.track) return;
    const current = this.road;
    // Half-way through being built behind the menu: finished here and now.
    if (this.pending?.track === w.track) this.prepareCourse(w.track, true);
    if (globalThis.__matrixLite) current?.dispose();
    else current?.root.removeFromParent();
    if (this.previous?.track === w.track) this.road = this.previous;
    else {
      this.showReady = false;
      this.previous?.dispose();
      this.road = new TrackView(w.track, this.session, this.pools, this.surround?.surface);
    }
    this.previous = globalThis.__matrixLite ? null : current;
    this.scene.add(this.road.root);
  }
  // During the studio shot build missing grid cars one at a time. The
  // visible field and the detailed player car are never taken off stage.
  // Use the same bounded pool as a regular change of event.
  prepareCar(w, i) {
    return atOnce(this.carSteps(w, i));
  }
  *carSteps(w, i) {
    const c = w.cars[i], e2 = c.entry, same = this.like(w, i), high = this.drawnWell(c, i);
    if (this.cars.some(same)) return;
    const stored = this.parked.findIndex(same);
    if (stored >= 0) {
      this.parked.unshift(...this.parked.splice(stored, 1));
      return;
    }
    let car2, done = false;
    try {
      car2 = new CarView(structuredClone(e2), high, true);
      yield* car2.made();
      if (high && this.several(w)) car2.thin();
      yield;
      done = true;
    } finally {
      if (!done) car2?.dispose();
    }
    car2.interior(false);
    car2.sync(c.now, 0);
    this.surround?.finish(car2);
    this.retain([car2, ...this.parked]);
    return car2;
  }
  setCars(w) {
    // Whoever draws them next may not go through compose(): a photo, split screen.
    this.shadeless(null);
    const old = [...this.cars, ...this.parked];
    this.cars = w.cars.map((c, i) => {
      const e2 = c.entry;
      const high = this.drawnWell(c, i), j = old.findIndex(this.like(w, i));
      const car2 = j < 0 ? new CarView(structuredClone(e2), high) : old.splice(j, 1)[0];
      if (j >= 0) car2.e = structuredClone(e2);
      if (!car2.root.parent) this.scene.add(car2.root);
      car2.interior(false);
      car2.root.visible = c.active;
      car2.sync(c.now, 0);
      return car2;
    });
    if (this.several(w)) for (const car2 of this.cars) if (car2.high) car2.thin();
    this.retain(old);
    this.active = w;
    this.rig.reset();
  }
  /** Whether a race has been got ready before. */
  raced = false;
  /** What the race being put together needs of parked cars at least. */
  due = 0;
  retain(old) {
    this.parked = [];
    let units = 0, full = 0;
    const most = Math.max(this.due, globalThis.__matrixLite ? 10 : this.session ? 18 : 34);
    for (const car2 of old) {
      car2.root.removeFromParent();
      const m = car2.cabin.mirrorMat;
      if (m?.map) {
        m.map = null;
        m.color.setHex(4477540);
        m.needsUpdate = true;
      }
      const cost = car2.high ? 3 : 1;
      // One that's drawn in full takes ten megabytes: on a phone the last two of them stay.
      const room = !car2.high || !globalThis.__matrixLite || this.due || full < 2;
      if (room && units + cost <= most && (this.session || !car2.e.ghost)) {
        full += +car2.high;
        this.parked.push(car2);
        units += cost;
      } else {
        this.showReady = false;
        car2.dispose();
      }
    }
  }
  feature(w, index2) {
    if (this.active !== w) this.setWorld(w);
    const old = this.cars[index2];
    if (!old.high) {
      const car2 = new CarView(structuredClone(w.cars[index2].entry), true);
      this.cars[index2] = car2;
      old.dispose();
      this.scene.add(car2.root);
      this.surround?.finish(car2);
    }
  }
  setLight(w) {
    if (!this.light.env || this.light.key !== w.spec.light) this.light.configure(w.spec.light);
    if (this.surround) for (const car2 of this.cars) this.surround.finish(car2);
  }
  /** Gets the player's own crew ready, and its programs compiled: no stop should be the first time anybody needs them. */
  standBy(w) {
    const hero = this.cars[this.home];
    if (this.session || !w.spec.service || !hero || hero.team || hero.e.ghost) return;
    const { root } = hero.crew(), { now: now2, setup: setup2, service: service2 } = w.cars[this.home];
    hero.team.update({ ...now2, boxTime: 2.2, jack: 1 }, setup2.tyre, service2.tyre);
    // Out of sight, while it's being got ready.
    root.removeFromParent();
    const back = () => {
      if (hero.team?.root !== root) return;
      hero.team.reset();
      hero.root.add(root);
    };
    brew(this, [root]).then(({ done }) => done).then(back, back);
  }
  setWorld(w) {
    this.setCourse(w);
    this.setCars(w);
    this.setLight(w);
    if (this.road) this.road.version = -1;
  }
  sync(w, f, t2, override, seatDetail, seat2) {
    if (w !== this.active) this.setWorld(w);
    if (this.surround) this.surround.active.value = 0;
    const sweep = wiper(t2 + w.weather.offset, w.weather.rain, w.weather.kind, w.tune.rain);
    // A crew takes a while to put together. Whoever asks for a stop gets theirs before they need it, one in a frame.
    const next = w.cars.findIndex((c, i) => c.service.state === "request" && !this.cars[i].team && !this.cars[i].e.ghost);
    if (next >= 0) this.cars[next].crew();
    const poses = w.cars.map((c, i) => {
      let p = override?.[i] ?? tween(c.prev, c.now, f);
      if (i === this.home && this.session) {
        const e2 = this.correction;
        p = { ...p, x: p.x + e2.x, z: p.z + e2.z, yaw: p.yaw + e2.yaw };
      }
      if (c.active) p = travel(w.track, c.data, p, this.road?.fast);
      const car2 = this.cars[i];
      car2.root.visible = c.active;
      if (c.ghost) {
        const h = w.cars[this.home], dist = Math.hypot(p.x - h.x, p.z - h.z);
        car2.root.visible = c.active && dist < 172 && dist > 0.53 && Math.abs(p.y - h.y) < 32;
        car2.fade(0.52 * smooth(0.53, 4.3, dist) * smooth(172, 113, dist));
      }
      if (seatDetail && i && !c.ghost && seatDetail.distant(this.cars[0], p)) {
        // Only the body transform and lamps feed the simplified traffic model.
        car2.pose(p);
      } else {
        if (!seatDetail) car2.interior(false);
        car2.sync(p, t2, w.weather.rain * (1 - shelter(w.track, p.s)), p.fitted ?? c.setup.tyre, p.fitted && p.booking ? p.booking : c.service.tyre, sweep, w.track, w.spec.service ? c.service.box : void 0, !!seatDetail, i ? void 0 : seat2);
      }
      car2.m.white.color.set(14809343).multiplyScalar(1.96 + lightNeed(w, p) * 5.26);
      return p;
    });
    const ref = this.pacer;
    if (ref) {
      ref.car.root.visible = false;
      if (w === ref.world && ref.pose) {
        const h = w.cars[0], p = ref.pose, dist = Math.hypot(p.x - h.x, p.z - h.z);
        if (dist > 0.83 && dist < 202 && Math.abs(p.y - h.y) < 30) {
          ref.car.root.visible = true;
          ref.car.sync(travel(w.track, cars_default[ref.car.e.model], p, this.road?.fast), t2, w.weather.rain, ref.car.e.setup.tyre, ref.car.e.setup.tyre, sweep, w.track);
          ref.car.fade(0.44 * smooth(0.86, 4.56, dist) * smooth(202, 153, dist));
        }
      }
    }
    this.road.update(w);
    this.fx.begin(w, poses, this.cars);
    return poses;
  }
  reflect(w, p, cam) {
    if (this.pools && this.road) this.settled(() => this.pools.draw(this.r, this.scene, cam, w, p, [...this.road.wetPavement, this.fx.pool.object]));
  }
  /** Everything's place in the world is worked out for a frame's first picture. The others, from the same moment, go by it. */
  settled(draw) {
    const { scene, r: { info } } = this, before = info.calls;
    scene.matrixWorldAutoUpdate = this.placed !== true;
    try {
      draw();
    } finally {
      scene.matrixWorldAutoUpdate = true;
      if (this.placed === false) this.placed = info.calls !== before;
    }
  }
  /** Nothing outside of frame(): split screen, photos and films move things between their pictures. */
  placed = null;
  compose(w, f, t2, dt, shot = {}) {
    const poses = this.sync(w, f, t2);
    const i = shot.focus ?? 0, p = poses[i], cam = this.camera;
    const co = Math.cos(p.yaw), si = Math.sin(p.yaw);
    const pos = (x, y, z = 0) => V(p.x + co * x - si * z, p.y + y, p.z + si * x + co * z);
    const a = this.aspect;
    cam.clearViewOffset();
    cam.aspect = a;
    cam.up.set(0, 1, 0);
    cam.near = 0.117;
    let mirror = false;
    if (shot.direct) shot.direct(cam, poses);
    else if (shot.sweep !== void 0) {
      const k = smooth(-0.22, 1.22, shot.sweep), side2 = p.d > 0 ? 1 : -1;
      dolly(cam, p, w.cars[i].data, side2, k, false);
    } else if (p.boxTime >= 0 && (this.rig.mode === "chase" || shot.track !== void 0)) {
      const k = shot.motion === 0 ? 0.45 : smooth(-0.3, 5.3, p.boxTime);
      dolly(cam, p, w.cars[i].data, -w.track.dir, k, true);
      this.rig.reset();
    } else if (shot.track !== void 0) {
      const seed = Math.floor(shot.track);
      const pit4 = Math.abs(w.track.rel(p.s)) < 216;
      const dx2 = [12, 26, 8, -12][mod(seed, 4)];
      const ahead = w.track.at(p.s + dx2);
      const side2 = pit4 ? -w.track.dir : ahead.k > 0 ? -1 : 1;
      const q2 = w.track.pos(p.s + dx2, side2 * (pit4 ? 8.41 : 7.8), [1.28, 4.37, 1.03, 3.68][mod(seed, 4)]);
      cam.position.set(q2.x, q2.y, q2.z);
      cam.lookAt(pos(1.7, 0.695));
      cam.fov = clamp(333 / cam.position.distanceTo(pos(0, 0.75)), 16, 43) + 19 * clamp(1.28 - a);
    } else {
      this.rig.update(w, w.cars[i], p, this.cars[i], dt, a, shot.motion);
      mirror = true;
    }
    cam.updateProjectionMatrix();
    if (mirror && this.rig.mode === "chase" && !this.rig.look.rear) {
      const protect = (car2) => {
        if (!car2.root.visible) return;
        car2.fade(car2.ghostOpacity * ghostSight(cam.position, p, car2.root.position));
        if (car2.ghostOpacity < 2e-3) car2.root.visible = false;
      };
      if (w.spec.rule === "ghost") {
        for (const car2 of this.cars) if (car2.e.ghost) protect(car2);
      }
      if (this.pacer?.world === w) protect(this.pacer.car);
    }
    this.light.update(w.weather.cloud, w.weather.rain, pos(shot.direct || shot.sweep !== void 0 ? 0 : 12, 0), false, w.time);
    this.beams.at(w, p, cam, i);
    // What's around the car's paint and what's behind it are looked at in turns: 30 times a second is plenty for either.
    this.odd = !this.odd;
    this.surround?.draw(w, p, this.road?.horizon, this.cars, i, this.odd);
    const inside = mirror && this.rig.mode === "cockpit" && !this.rig.look.rear, own = this.cars[i];
    const glance = inside && (this.odd || this.glanced !== own);
    this.glanced = inside ? own : null;
    if (this.r.shadowMap.enabled) this.shadeless(this.glanced);
    if (glance) {
      if (this.pools) this.pools.show.value = 0;
      this.fx.draw(w, this.rig.rear, i, true, true);
      this.settled(() => this.rig.drawMirror(this.cars[i], this.r, this.scene, this.camera));
    }
    this.reflect(w, p, cam);
    this.fx.draw(w, cam, i, inside, false, !mirror);
  }
  frame(w, f, t2, dt, shot = {}) {
    this.placed = false;
    this.compose(w, f, t2, dt, shot);
    this.settled(() => this.r.render(this.scene, this.camera));
    this.placed = null;
  }
  async prepareGrid(w, focus, steady) {
    const {r, scene, camera} = this;
    if (!r.backend.isWebGPUBackend || globalThis.__matrixLite) return;
    // Precompile against the same linear, multisampled target as the first
    // draw. Compiling the default canvas afterwards built a second set of
    // pipelines, while the expensive first draw was still synchronous.
    const target = r._getFrameBufferTarget?.();
    if (!target) return;
    const previous = r.getRenderTarget(), mask = camera.layers.mask;
    const restore = this.rig.remember();
    try {
      this.compose(w, 0, 0, 0, {focus, motion: steady ? 0 : 1});
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      r.setRenderTarget(target);
      // r180 compileAsync uses the frustum from the last render. Prime it
      // with the actual camera and an empty layer, without moving the race.
      camera.layers.set(warmLayer);
      r.render(scene, camera);
      camera.layers.mask = mask;
      await r.compileAsync(scene, camera);
    } finally {
      camera.layers.mask = mask;
      r.setRenderTarget(previous);
      restore();
    }
  }
};


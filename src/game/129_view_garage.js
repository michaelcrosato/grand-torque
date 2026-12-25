// src/view/garage.ts
var Garage = class {
  /** `bare`: without what's outside its gate, which is a step of its own while the loading screen is up. */
  constructor(r, bare = false) {
    this.r = r;
    this.light = new Lighting(this.scene, r, false, true);
    this.task(false);
    this.scene.add(this.taskLamp);
    this.hangar = new Hangar(this.scene);
    this.studioLight = new StudioLight(this.hangar);
    const shadows = !globalThis.__matrixFast;
    for (const _ of settleScenery(this.hangar.root, shadows)) {}
    const mirror = this.hangar.floor.reflect.reflector.getVirtualCamera(this.cam);
    const deck2 = new T54.Plane(V(0, 1, 0), 0);
    this.scene.onBeforeRender = (_, __, eye) => {
      if (eye === mirror) oblique(this.cam, eye, deck2, this.r.coordinateSystem);
    };
    if (!bare) this.outside();
  }
  outside() {
    const shadows = !globalThis.__matrixFast;
    this.sea = new WaterView(this.harbor, 3100, true);
    this.beacon = lighthouse(this.harbor, -51, 1, 177, false, this.sea.lights);
    this.ferry = ship(this.harbor, false, this.sea.lights);
    this.neighborhood = headlands(this.harbor);
    for (const _ of settleScenery(this.harbor, shadows)) {}
    this.harbor.traverse((o) => {
      if (o instanceof T54.Mesh && (o.material instanceof T54.MeshStandardMaterial || o.material.userData.steady)) {
        this.exterior.set(o.material, o.material.color.clone());
      }
    });
  }
  r;
  scene = new T54.Scene();
  cam = new T54.PerspectiveCamera(36, 1, 0.039, 2640);
  hangar;
  light;
  studioLight;
  harbor = group(this.scene, 0, -3.55, 0);
  ferry;
  sea;
  taskLamp = new Fixture(16774116, 0.236, 0.779);
  neighborhood;
  exterior = /* @__PURE__ */ new Map();
  beacon;
  car;
  inspection;
  collection = [];
  frozen = false;
  /**
   * The lamp in the footwell. Turning a light's `visible` makes three.js write every shader of the garage again. With
   * full graphics it stays there, dark. On phones the garage shares its shaders with the race, which has no such lamp.
   */
  task(on) {
    if (globalThis.__matrixFast) this.taskLamp.visible = on;
    else this.taskLamp.intensity = on ? 0.236 : 0;
  }
  get layout() {
    return this.collection.map((a) => structuredClone(a.e));
  }
  lineup(list, still = false) {
    this.beginLineup(still);
    for (const item of list) this.advanceLineup(item, list.length);
  }
  beginLineup(still) {
    this.clearLineup();
    this.showLineup(true, still);
  }
  // Across a continuous showing of the eight films the coupe still
  // needs its own empty studio for the opening shot of each loop.
  showLineup(show, still = false) {
    this.frozen = show && still;
    this.hangar.lift.position.x = show ? showroom.parked : showroom.x;
    this.car.root.visible = !show;
    for (const car2 of this.collection) car2.root.visible = show;
    if (show) this.focus("fleet", true);
  }
  advanceLineup(item, count2) {
    const e2 = structuredClone(item), q2 = spawn(course("coast"), e2).now;
    const car2 = new CarView(e2, !globalThis.__matrixLite), k = this.collection.length - (count2 - 1) * 0.5;
    this.collection.push(car2);
    this.scene.add(car2.root);
    Object.assign(q2, { x: k * 2.716, z: -2.719 + 0.229 * k * k, y: 0, yaw: -Math.PI * 0.5 - k * 0.137 - 0.061, pitch: 0, roll: 0, steer: 0.092 * Math.sign(k || 1) });
    car2.sync(q2, 0);
    car2.cabin.parked();
    if (this.light.env) this.studioLight.finish(car2, this.light.env.texture);
  }
  clearLineup() {
    if (this.collection === this.filmLineup) {
      for (const car of this.collection) car.root.removeFromParent();
    } else for (const car2 of this.collection) car2.dispose();
    this.collection = [];
    this.showLineup(false);
  }
  body;
  mirror = new CameraRig("cockpit");
  rearFloor = mat(4607314, 0.43);
  preview;
  previewCam = new T54.PerspectiveCamera(30, 1.62, 0.39, 2400);
  previousLens = new T54.PerspectiveCamera();
  photoTime = -1;
  photo;
  liveUV = false;
  key = "";
  bay = "title";
  tick = 0;
  opening = 0;
  eye = V();
  target = V();
  lens = 0;
  shiftX = 0;
  shiftY = 0;
  editing = false;
  angle = -Math.PI * 0.5;
  range = 6.6;
  height = 1.35;
  side = false;
  remember() {
    const state = {
      bay: this.bay,
      tick: this.tick,
      opening: this.opening,
      lens: this.lens,
      shiftX: this.shiftX,
      shiftY: this.shiftY,
      angle: this.angle,
      range: this.range,
      height: this.height,
      side: this.side,
      editing: this.editing,
      inspection: this.inspection
    };
    const e2 = structuredClone(this.car.e), layout = this.collection, still = this.frozen, p = this.eye.clone(), q2 = this.target.clone(), key2 = this.light.key;
    const award = this.hangar.award.visible, cam = this.cam.clone(), body = structuredClone(this.body);
    const print2 = this.hangar.table.pic.visible;
    if (layout.length) {
      for (const car2 of layout) car2.root.removeFromParent();
      this.collection = [];
      this.clearLineup();
    }
    return () => {
      this.clearLineup();
      this.mount(e2);
      this.lightAt(key2);
      if (layout.length) {
        this.beginLineup(still);
        this.collection = layout;
        for (const car2 of layout) this.scene.add(car2.root);
      }
      this.hangar.award.visible = award;
      this.hangar.table.pic.visible = print2;
      Object.assign(this, state);
      Object.assign(this.body, body);
      this.eye.copy(p);
      this.target.copy(q2);
      this.cam.copy(cam);
      if (this.photo) this.display(this.photo, false);
      else if (this.preview) this.display(this.preview.texture, true);
      this.photoTime = -1;
    };
  }
  mount(e2) {
    atOnce(this.mounting(e2));
  }
  /** The car that was on show before this one, or the next. */
  spare = null;
  /** Another colour is a coat of paint, not another car. The lettering on it is light or dark (livery.ts). */
  idOf(e2) {
    const { r, g, b } = new T54.Color(e2.look.paint), { gears, brakes, aero } = e2.setup;
    return JSON.stringify([e2.model, { ...e2.look, paint: r * 0.3 + g * 0.62 + b * 0.08 > 0.38 }, !!gears, !!brakes, !!aero]);
  }
  /** Has this car wait beside the one on show. */
  *fetching(e2) {
    const id = this.idOf(e2);
    if (this.key === id || this.spare?.id === id) return;
    let car2, done = false;
    try {
      car2 = new CarView(structuredClone(e2), true, true);
      yield* car2.made();
      yield;
      done = true;
    } finally {
      if (!done) car2?.dispose();
    }
    this.dropSpare();
    this.spare = { id, car: car2 };
  }
  dropSpare() {
    this.spare?.car.dispose();
    this.spare = null;
  }
  *mounting(e2 = entry("sera", 0, 0)) {
    const id = this.idOf(e2);
    if (this.key === id) {
      this.car.e = structuredClone(e2);
      this.car.m.paint.color.set(e2.look.paint);
      return;
    }
    yield* this.fetching(e2);
    const { car: car2 } = this.spare;
    this.car?.root.removeFromParent();
    this.spare = this.car ? { id: this.key, car: this.car } : null;
    this.key = id;
    this.car = car2;
    // It may have been put away while a line-up was on.
    car2.root.visible = true;
    car2.e = structuredClone(e2);
    car2.m.paint.color.set(e2.look.paint);
    this.scene.add(this.car.root);
    this.car.cabin.parked();
    this.body = { ...spawn(course("coast"), e2).now, x: 0, y: 0, z: 0, yaw: -0.854, pitch: 0, roll: 0, steer: -0.114, spin: [0.25, 0.25, 0.12, 0.12] };
    this.car.sync(this.body, 0);
    if (this.light.env) this.studioLight.finish(this.car, this.light.env.texture);
  }
  lightAt(v) {
    if (this.light.env && this.light.key === v) return;
    this.light.configure(v, this.studioLight);
    if (this.car) this.studioLight.finish(this.car, this.light.env.texture);
    this.neighborhood(v);
    const outside = new T54.Color(v === "night" ? 4808319 : v === "dusk" ? 12169674 : 16777215);
    this.exterior.forEach((base2, m) => m.color.copy(base2).multiply(outside));
    this.light.update(0, 0, V(), true);
    this.light.fog.density = 108e-5;
    this.light.fog.color.set(v === "morning" ? 13096673 : this.light.fog.color);
    const sky = v === "night" ? 2046819 : v === "dusk" ? 9002608 : v === "sunset" ? 13802881 : 10007741;
    this.sea.solar.value.copy(this.light.sun);
    this.sea.haze.value.setHex(sky);
    this.sea.color.value.setHex(v === "night" ? 991809 : v === "dusk" ? 3229293 : 2647177);
    this.sea.highlight.value.setHex(v === "night" ? 5469101 : v === "dusk" ? 16093268 : v === "noon" ? 16773850 : 16757610);
    this.light.hemi.intensity = v === "night" ? 0.46 : 0.61;
    if (v === "night" || v === "dusk") this.light.light.intensity *= v === "night" ? 0.29 : 0.68;
  }
  focus(id, instant = false) {
    if (id !== "fleet" && this.collection.length) {
      if (id === "doors") this.showLineup(false);
      else this.clearLineup();
    }
    if (this.bay === "lift" !== (id === "lift")) instant = true;
    if (this.bay !== id) {
      this.tick = 0;
      if (id === "table") this.photoTime = -1;
    }
    if (id !== "orbit") this.editing = false;
    if (id !== "closeup") {
      this.inspection = void 0;
      this.task(false);
    }
    this.bay = id;
    if (instant) this.lens = 0;
  }
  animate(time, open) {
    this.light.light.shadow.needsUpdate = true;
    this.hangar.update(time, open);
    this.studioLight.opening.value = open;
    this.sea.update(time, this.ferry, "garage", this.light.key);
    this.light.studioSky?.update(time);
    const onLift = this.bay === "lift", rise2 = liftHeight(onLift ? this.tick : 0), id = this.car.e.model;
    this.hangar.lift.adjust(id, rise2);
    if (onLift) {
      const offset = pickup(id).root;
      this.car.sync({
        ...this.body,
        x: showroom.x + offset,
        y: rise2,
        z: showroom.z,
        yaw: Math.PI,
        steer: 0,
        rpm: 0,
        stroke: [droop, droop, droop, droop]
      }, time);
    } else if (this.bay === "closeup" && this.inspection) {
      const { v, sweep } = testPose(this.car.e, this.body, this.inspection);
      this.car.sync(v, this.inspection.seconds, 0, void 0, void 0, sweep);
    } else this.car.sync(this.body, time);
    const lit = this.bay === "closeup" && this.inspection?.id === "pedals";
    this.task(lit);
    if (lit) {
      const { centre: centre3, height: height3, z } = footwell(cars_default[id]);
      const lamp = this.taskLamp.position.set(centre3 - 0.221, height3 + 0.222, z - 0.084);
      this.car.cabin.panelLight?.(lamp, this.car.cabin.pedals);
      this.car.body.localToWorld(lamp);
    }
    this.car.contact.surface.position.y = onLift ? -rise2 : 0;
    this.car.shadow.opacity = onLift ? lerp(0.39, 0.144, smooth(0.34, 1.02, rise2)) : 0.87;
  }
  shot(aspect, film) {
    const tall = aspect < 0.82, transition = clamp((aspect - 0.78) / 0.76);
    const side2 = tall || film ? 0 : lerp(0.195, 0.172, transition);
    let lens = tall ? 43 : 56.35;
    let from = V(0, 1.205, -7.43), to = V(0, 0.647, 0), x = side2, y = tall ? -0.141 : 0.069;
    const t2 = this.tick;
    if (this.bay === "closeup" && this.inspection) return inspectionLens(cars_default[this.car.e.model], this.car.body, aspect, this.inspection);
    switch (this.bay) {
      case "fleet": {
        const move = this.frozen ? 0 : smooth(0, 6.5, t2) - 0.5;
        from = V(0.369 + move * 1.012, 2.166 + move * 0.454, -10.571);
        to = V(0, 0.669, -2.423);
        lens = this.collection.length < 5 ? 79.47 : 88.88;
        x = 0;
        y = tall ? -0.092 : 0.017;
        break;
      }
      case "routes": {
        from = V(7.97, 2.482, -0.761);
        to = V(7.775, 1.963, 4.022);
        const portrait2 = aspect <= 0.8;
        lens = portrait2 ? 2 * Math.atan(Math.max(0.563, aspect * 1.016)) * 180 / Math.PI : Math.max(87, 2 * Math.atan(0.451 * aspect) * 180 / Math.PI);
        x = portrait2 ? 0 : 0.171;
        y = portrait2 ? -0.179 : lerp(6e-3, 0.036, smooth(1.75, 2.21, aspect));
        break;
      }
      case "table":
        from = V(lightDesk.x + 1.909, 3.71, lightDesk.z - 2.58);
        to = V(lightDesk.x, 1.19, lightDesk.z);
        lens = tall ? 44 : 55;
        if (tall) y = -0.182;
        break;
      case "lift": {
        const stage = liftHeight(t2), a = smooth(0.11, 4.2, t2);
        from = V(-1.213 - 0.314 * a, 1.279 + 0.604 * stage, -5.121 + 0.417 * a);
        to = V(4.893, stage + 0.814, -0.992);
        lens = tall ? 50 : 71.25;
        x = tall ? -0.041 : 0.143;
        y = tall ? -0.176 : 0.044;
        break;
      }
      case "profile": {
        const offset = this.car.offset;
        from = V(-5.43, 1.154, -5.02);
        to = V(offset * Math.cos(this.body.yaw), 0.693, offset * Math.sin(this.body.yaw));
        x = tall ? 0 : 0.185;
        y = tall ? -0.108 : -0.168;
        lens = tall ? 57 : lerp(79, 87, smooth(1.73, 2.4, aspect));
        break;
      }
      case "car":
        from = V(2.35, 1.48, -6.457);
        to = V(0, 0.607, 0);
        lens = tall ? 48 : 62;
        break;
      case "orbit": {
        const ax = Math.cos(this.angle), az = Math.sin(this.angle);
        const ox = this.car.offset * Math.cos(this.body.yaw), oz = this.car.offset * Math.sin(this.body.yaw);
        const room = 4.092 - 0.486 * smooth(0.61, 1, ax) * smooth(0.872, 0.348, this.height);
        const f = Math.min(1, (room - Math.max(0, ax * ox + az * oz)) / this.range, 4.01 / Math.max(0.1, this.height));
        const radius2 = this.range * f;
        from = V(ax * radius2 + ox, (this.height - 0.67) * f + 0.67, az * radius2 + oz);
        const frame2 = this.editing ? tall ? 49 : 68 : tall ? 57 : 62;
        lens = Math.atan(Math.tan(frame2 * Math.PI / 360) / Math.pow(f, 1.33)) * 360 / Math.PI;
        to = V(ox, 0.67, oz);
        x = this.editing && !tall ? 0.158 : 0;
        y = this.editing ? tall ? -0.257 : 0.011 : 0;
        break;
      }
      case "inside": {
        this.car.root.updateMatrixWorld();
        const d = cars_default[this.car.e.model];
        const p = V(...d.cockpit);
        from = this.car.body.localToWorld(p);
        to = this.car.body.localToWorld(p.clone().copy(V(...d.cockpit)).add(V(Math.cos(this.angle), this.height, Math.sin(this.angle))));
        x = y = 0;
        lens = tall ? Math.min(this.range * 0.713, 78) : this.range;
        break;
      }
      default: {
        const k = smooth(0, 3.5, t2);
        from.x = 0.54 + 1.02 * (1 - k);
        if (film) {
          if (t2 < 2) {
            const hub = this.car.wheels[0].hub;
            this.car.root.updateMatrixWorld();
            const n = V(-Math.sin(this.body.yaw), 0, Math.cos(this.body.yaw));
            to = hub.getWorldPosition(V()).addScaledVector(n, -0.115);
            from = to.clone().addScaledVector(n, -lerp(0.807, 1.188, t2 / 2));
            from.y = 0.224;
            from.x += 0.265;
            lens = 43;
            y = 0;
            break;
          }
          from.x = lerp(2.35, -1.1, smooth(2, 8, t2));
          from.y = 0.664 + 0.643 * smooth(2, 6, t2);
          from.z = lerp(-5.84, -8.14, smooth(2, 7, t2));
          y = 0.045;
          lens = tall ? 48 : 54;
        }
      }
    }
    if (!tall && !film && this.bay !== "orbit" && this.bay !== "inside" && this.bay !== "fleet") lens *= lerp(1.07, 1, transition);
    return { from, to, lens, x, y };
  }
  position(dt, w, h, still = false) {
    const asp = w / h, film = this.bay === "doors", p = this.shot(asp, film);
    const k = !this.lens || still || film || this.bay === "orbit" || this.bay === "inside" || this.bay === "closeup" ? 1 : 1 - Math.exp(-8 * dt);
    if (k === 1) {
      this.eye.copy(p.from);
      this.target.copy(p.to);
      this.lens = p.lens;
      this.shiftX = p.x;
      this.shiftY = p.y;
    } else {
      this.eye.lerp(p.from, k);
      this.target.lerp(p.to, k);
      this.lens = lerp(this.lens, p.lens, k);
      this.shiftX = lerp(this.shiftX, p.x, k);
      this.shiftY = lerp(this.shiftY, p.y, k);
    }
    const cam = this.cam;
    cam.position.copy(this.eye);
    cam.lookAt(this.target);
    cam.aspect = asp;
    cam.near = this.bay === "closeup" ? 0.019 : this.bay === "inside" ? 0.039 : this.bay === "orbit" ? 0.109 : film ? 0.158 : 0.43;
    cam.fov = T54.MathUtils.radToDeg(2 * Math.atan(Math.tan(T54.MathUtils.degToRad(this.lens * 0.5)) / asp));
    cam.rotateY(Math.atan(Math.tan(T54.MathUtils.degToRad(this.lens * 0.5)) * this.shiftX * 2));
    cam.setViewOffset(w, h, 0, -h * this.shiftY, w, h);
    cam.updateProjectionMatrix();
  }
  pick(px2, py) {
    const ray = new T54.Raycaster(), s = this.hangar;
    ray.setFromCamera(new T54.Vector2(px2 / innerWidth * 2 - 1, 1 - py / innerHeight * 2), this.cam);
    const targets2 = { lift: s.lift, table: s.table.pivot, routes: s.routes };
    let first = null, distance4 = Infinity;
    for (const [k, v] of Object.entries(targets2)) {
      const hit2 = ray.intersectObject(v, true)[0];
      if (hit2 && hit2.distance < distance4) {
        first = k;
        distance4 = hit2.distance;
      }
    }
    if (this.bay === "lift") {
      if (this.car.struck(ray.ray) < distance4) return "lift";
    }
    return first;
  }
  printImage(img) {
    const old = this.photo;
    if (img) {
      this.photo = fabric(972, 600, (ctx, w, h) => {
        const s = Math.min(w / img.naturalWidth, h / img.naturalHeight), x = img.naturalWidth * s, y = img.naturalHeight * s;
        ctx.fillStyle = "#121d29";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, (w - x) / 2, (h - y) / 2, x, y);
      });
    } else this.photo = void 0;
    old?.dispose();
    this.onTable(this.photoTime + 1);
  }
  display(image, live) {
    const pic = this.hangar.table.pic, mat7 = pic.material;
    if (mat7.map !== image) {
      pic.material = keyedMap(unlit(16777215, { map: image }));
      mat7.dispose();
    }
    if (this.liveUV !== live) {
      const uv8 = pic.geometry.attributes.uv;
      for (let i = 0; i < uv8.count; i++) uv8.setY(i, 1 - uv8.getY(i));
      uv8.needsUpdate = true;
      this.liveUV = live;
    }
  }
  onTable(time, force = false) {
    const pic = this.hangar.table.pic;
    if (this.photo && !force) {
      this.display(this.photo, false);
      return;
    }
    if (!this.preview) this.preview = new T54.RenderTarget(globalThis.__matrixLite ? 324 : 972, globalThis.__matrixLite ? 200 : 600, { type: T54.HalfFloatType, colorSpace: T54.LinearSRGBColorSpace, samples: globalThis.__matrixLite ? 0 : 4 });
    this.display(this.preview.texture, true);
    if (time >= this.photoTime && time - this.photoTime < 0.33) return;
    this.photoTime = time;
    const cam = this.previewCam;
    cam.position.set(2.4 + Math.sin(time * 0.22), 1.12, -5.98);
    cam.lookAt(0, 0.64, 0);
    const target = this.r.getRenderTarget(), visible = pic.visible;
    pic.visible = false;
    try {
      this.r.setRenderTarget(this.preview);
      this.renderFrom(cam);
    } finally {
      this.r.setRenderTarget(target);
      pic.visible = visible;
    }
  }
  // The floor owns one reflection buffer per camera. Keep its identity
  // even while the Club preview or a sample of an exposure is drawing.
  renderFrom(lens) {
    this.previousLens.copy(this.cam, false);
    try {
      this.r.render(this.scene, this.cam.copy(lens, false));
    } finally {
      this.cam.copy(this.previousLens, false);
    }
  }
  render(dt, w, h, time, reduced = false, filmTime2) {
    const film = filmTime2 !== void 0;
    this.tick = film ? filmTime2 : reduced ? 4 : this.tick + dt;
    this.opening = film ? smooth(1.6, 4.53, this.tick) : this.bay !== "title" ? 1 : smooth(-0.63, 2.23, this.tick);
    const timebase = this.frozen ? 19.24 : film ? this.tick : time;
    this.body.spin = film ? Array.from({ length: 4 }, () => 0.103 - 5.43 * Math.min(2, this.tick)) : [0.25, 0.25, 0.12, 0.12];
    this.animate(timebase, this.opening);
    this.car.interior(this.bay === "inside", w / h);
    this.car.cabin.parked();
    if (this.bay === "inside") {
      const floor3 = this.hangar.floor.reflect.target.parent, base2 = floor3.material;
      const b = this.car.body, rear = this.mirror.rear;
      b.updateMatrixWorld();
      rear.position.copy(b.localToWorld(V(-1.87, 1.16, 0)));
      rear.lookAt(b.localToWorld(V(-14, 1.235, 0)));
      rear.updateProjectionMatrix();
      floor3.material = this.rearFloor;
      this.mirror.drawMirror(this.car, this.r, this.scene);
      floor3.material = base2;
    }
    if (this.bay === "table" || !film && !this.preview && !this.photo) this.onTable(timebase);
    this.position(dt, w, h, reduced);
    this.r.render(this.scene, this.cam);
  }
};


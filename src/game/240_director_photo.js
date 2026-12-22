// src/director/photo.ts
var Photo = class {
  constructor(g) {
    this.g = g;
  }
  g;
  album = new Album(this);
  camera = new T100.PerspectiveCamera(44, 1, 0.038, 2500);
  previousLens = new T100.PerspectiveCamera();
  frame;
  selected = 0;
  lens = optics();
  world;
  back;
  restore;
  group;
  hidden = false;
  dirty = true;
  count;
  last = 0;
  progress;
  heading;
  moving = false;
  get menu() {
    return this.g.menu;
  }
  get garage() {
    return this.g.view.garage;
  }
  get active() {
    return this.g.phase === "photo";
  }
  get view() {
    return this.g.view;
  }
  get subject() {
    return this.frame.spec.grid[this.selected];
  }
  start = (e2, back) => {
    this.open(park2(structuredClone(e2), "garage", "morning"), 0, back);
  };
  new = () => {
    const g = this.g, m = g.profile.selected, item = g.profile.cars[m];
    this.start({ ...entry(m, 0, 0), look: item.look, setup: item.setup }, this.menu.name === "table" ? g.clubTable : this.album.browse);
  };
  atPause = () => {
    const g = this.g;
    this.open(freeze(g.world, clamp(g.acc / DT), g.count), 0, g.pause);
  };
  atReplay = () => {
    const g = this.g, j = g.review, reviewing = g.phase === "replay", f = j.film, focus = this.menu.index, playing = f.playing;
    f.playing = false;
    this.open(freeze(f.world, 1), f.focus, () => {
      f.playing = playing;
      if (reviewing) j.show(focus);
      else j.results();
    });
  };
  develop = (p, back) => this.open(structuredClone(p.frame), p.selected, back, { ...p.lens });
  open(frame2, i, back, lens) {
    const g = this.g, s = this.garage, light4 = s.light.key, car2 = structuredClone(s.car.e), bay2 = s.bay;
    const { line: line5, contacts: contacts2, probes, visible } = g.debug;
    const aids = g.phase === "pause" ? { line: line5, contacts: contacts2, probes, visible } : null;
    const drive = aids ? { lens: g.view.rig.remember(), split: { ...g.hud.split }, message: { ...g.hud.message } } : null;
    const cue = g.sound.wanted, paused = g.sound.paused;
    this.restore = () => {
      s.mount(car2);
      s.lightAt(light4);
      s.focus(bay2, true);
      s.photoTime = -1;
      s.hangar.award.visible = g.profile.plate;
      if (s.photo) s.display(s.photo, false);
      if (aids && drive) {
        Object.assign(g.debug, aids);
        g.hud.split = drive.split;
        g.hud.message = drive.message;
        if (g.view.active !== g.world) g.view.setWorld(g.world);
        drive.lens();
      }
      g.sound.cue(cue);
      g.sound.pause(paused);
    };
    this.back = back;
    this.selected = i;
    this.hidden = false;
    this.frame = frame2;
    this.lens = lens || optics(frame2.garage, this.view.aspect);
    this.lens.pan ??= 0;
    this.last = 0;
    this.prepare();
    this.editor();
  }
  prepare() {
    const a = this.frame, g = this.g;
    if (a.garage) {
      this.world = void 0;
      const s = this.garage;
      s.mount(a.spec.grid[0]);
      s.focus("orbit", true);
      a.plate ??= g.profile.plate;
      s.lightAt(a.light);
      s.car.interior(false);
      s.photoTime = -1;
    } else this.world = revive(a);
    this.dirty = true;
  }
  finish = () => {
    this.group?.dispose();
    this.group = void 0;
    this.world = void 0;
    this.hidden = false;
    this.g.gestures.reset();
    this.g.input.clear();
    this.restore();
    this.g.phase = "garage";
    this.back();
  };
  edit = (focus = this.last) => {
    this.g.phase = "photo";
    this.hidden = false;
    this.dirty = true;
    this.editor(focus);
  };
  angle(x) {
    this.lens.azimuth = mod(x + 180, 360) - 180;
  }
  zoom = (k) => {
    this.lens.focal = clamp(this.lens.focal * Math.exp(k), 15, 150);
    this.changed();
  };
  use(i) {
    this.selected = i;
    this.lens.auto = true;
    this.changed();
  }
  changed() {
    this.dirty = true;
    if (this.menu.name === "shutter") this.menu.refresh();
  }
  move(dx2, dy2) {
    this.angle(this.lens.azimuth - dx2);
    this.lens.height = clamp(this.lens.height + dy2, 0.18, this.frame.garage ? 4.5 : 9);
    this.changed();
  }
  gesture() {
    if (this.menu.name !== "shutter") return;
    return {
      drag: (dx2, dy2, n, button2) => {
        if (n === 1 && button2 !== 1) this.move(dx2 * 217 / innerWidth, dy2 * 9.3 / innerHeight);
        else {
          const a = this.lens, k = 36 * a.range / (a.focal * innerWidth * n), theta = a.roll * Math.PI / 180;
          const cs = Math.cos(theta), sn = Math.sin(theta);
          a.pan = clamp(a.pan - k * (dx2 * cs + dy2 * sn), -2.5, 2.5);
          a.offset = clamp(a.offset + k * (dy2 * cs - dx2 * sn), -0.4, 2.5);
          this.changed();
        }
      },
      zoom: this.zoom,
      tap: (x, y) => {
        if (this.hidden) {
          this.guides(false);
          return;
        }
        const ray = new T100.Raycaster();
        ray.setFromCamera(new T100.Vector2(2 * x / innerWidth - 1, 1 - 2 * y / innerHeight), this.camera);
        const cars3 = this.world ? this.view.cars : [this.garage.car];
        let item = -1, d = Infinity;
        for (const [i, car2] of cars3.entries()) {
          if (!car2.root.visible) continue;
          const hits = ray.intersectObject(car2.body, true);
          const first = hits.find((a) => a.object.visible && a.object.parent?.visible);
          if (first && first.distance < d) {
            item = i;
            d = first.distance;
          }
        }
        if (item >= 0) {
          this.use(item);
          this.g.sound.effect("ui_move", 0.31);
        }
      }
    };
  }
  guides(hide) {
    this.hidden = hide;
    this.menu.root.classList.toggle("noGuides", hide);
  }
  spot(id) {
    const q2 = spots_default.find((s) => s.id === id);
    const a = this.frame;
    const light4 = q2?.light || "morning";
    this.frame = park2(this.subject, id, light4, id === "garage" ? "clear" : a.spec.weather);
    this.lens = optics(this.frame.garage, this.view.aspect);
    if (q2) {
      const lens = this.lens;
      lens.azimuth = q2.azimuth;
      lens.height = q2.height;
      if (q2.range !== void 0) lens.range = q2.range;
      if (q2.offset !== void 0) lens.offset = q2.offset;
      if (q2.focal !== void 0) lens.focal = clamp(Math.floor(q2.focal * 1.778 / Math.max(this.view.aspect, 1.778)), 15, 150);
    }
    this.prepare();
    this.editor(1);
  }
  day(light4, weather) {
    const a = this.frame;
    this.frame = park2(this.subject, a.spot, light4, weather ?? a.spec.weather);
    this.prepare();
  }
  controls() {
    const g = this.g;
    if (g.input.device === "touch") return t("photo.touch");
    return t("photo.controls", { orbit: glyph("look"), zoom: glyph("zoom"), key: g.input.device === "keys" ? t("key.space") : g.input.xbox ? "X" : "□" });
  }
  editor(index2 = 0) {
    const g = this.g, a = this.frame, garage = a.garage;
    g.resetUI();
    g.phase = "photo";
    g.sound.pause(false);
    const u = () => this.lens;
    const value = (id, min5, max11, step6, unit, key2 = String(id), num2) => {
      const read2 = num2 || (() => u()[id]);
      const control = slider(id, t("photo." + key2), min5, max11, step6, read2, (v) => {
        if (id === "focus") u().auto = false;
        Object.assign(u(), { [id]: v });
        this.dirty = true;
      }, unit);
      if (id === "azimuth") control.adjust = (k) => {
        this.angle(read2() + k * step6);
        this.dirty = true;
      };
      return control;
    };
    const choices = [
      button("shoot", this.shoot, t("photo.shoot")),
      ...a.spot !== "race" ? [
        cycle("location", t("photo.location"), ["garage", ...spots_default.map((s) => s.id)], () => a.spot, (v) => this.spot(v), (v) => t("spot." + v)),
        cycle("time", t("menu.time"), times, () => this.frame.light, (v) => this.day(v), (v) => t("light." + v)),
        ...!garage ? [cycle("weather", t("menu.weather"), ["clear", "damp", "wet"], () => this.frame.spec.weather, (v) => this.day(this.frame.light, v), (v) => t("weather." + v))] : []
      ] : a.subjects.length > 1 ? [cycle("target", t("photo.target"), a.subjects.map((_, i) => i), () => this.selected, (i) => this.use(i), (i) => driverName(this.world.cars[i]))] : [],
      value("focal", 15, 150, 1, "mm", "lens"),
      ...a.spot === "race" ? [cycle(
        "shutter",
        t("photo.shutter"),
        shutterSpeeds,
        () => u().shutter || 0,
        (v) => u().shutter = v,
        (v) => v ? t("photo.seconds", { n: v }) : t("photo.still")
      )] : [],
      value("azimuth", -180, 180, 3, "°", "angle"),
      value("height", 0.18, garage ? 4.5 : 9, 0.1, "m"),
      value("range", 2.45, garage ? 9 : 20, 0.25, "m"),
      value("offset", -0.4, 2.5, 0.05, "m", "centre"),
      value("pan", -2.5, 2.5, 0.05, "m"),
      value("roll", -50, 50, 1, "°"),
      value("ev", -2, 2, 0.1, "EV"),
      cycle("aperture", t("photo.stop"), fStops, () => u().aperture, (v) => u().aperture = v, (v) => "f/" + v),
      value("focus", 0.2, 36, 0.1, "m"),
      toggle("auto", t("photo.auto"), () => u().auto, (v) => {
        u().auto = v;
        this.dirty = true;
      }),
      button("reset", () => {
        this.lens = optics(garage, this.view.aspect);
        this.changed();
      }),
      button("hide", () => this.guides(true), t("photo.clean")),
      button("done", this.finish)
    ];
    this.menu.open({
      name: "shutter",
      className: "playback aperture",
      title: window.L.proper(cars_default[this.subject.model].name),
      sub: locationOf(a),
      choices,
      defaultIndex: index2,
      back: this.finish,
      action: (q2) => {
        if (q2 === "hud" || q2 === "camera") {
          this.guides(!this.hidden);
          return true;
        }
        if (q2 === "joinkey" || q2 === "menu") {
          this.shoot();
          return true;
        }
        if (this.hidden) {
          if (q2 === "back" || q2 === "pause") this.guides(false);
          else if (q2 === "ok") this.shoot();
          else if (q2 === "left" || q2 === "right") this.move(q2 === "left" ? 3 : -3, 0);
          else if (q2 === "up" || q2 === "down") this.move(0, q2 === "up" ? 0.125 : -0.125);
          return true;
        }
        if (q2 === "prev" || q2 === "next" || (q2 === "left" || q2 === "right") && !this.menu.current?.adjust) {
          this.menu.focus(this.menu.index + (["prev", "left"].includes(q2) ? -1 : 1), true);
          return true;
        }
        return false;
      },
      focus: (i, choice) => {
        this.last = i;
        if (this.heading) this.heading.textContent = window.L.proper(cars_default[this.subject.model].name);
        const copy = div(this.menu.detail, "controlHelp");
        const tips = span(copy, "", this.controls());
        if (a.spot === "race") {
          const note = span(copy, "", t("photo.follow"));
          (choice.key === "shutter" ? tips : note).style.visibility = "hidden";
        }
      }
    });
    this.heading = this.menu.root.querySelector(".heading");
    this.changed();
  }
  shoot = () => {
    if (this.group || this.menu.name !== "shutter") return;
    this.g.gestures.reset();
    this.adjust();
    this.group = new Exposure(this.view.r, { ...this.lens }, this.camera.clone());
    this.hidden = false;
    this.menu.open({ name: "exposing", heading: false, back: this.cancel, choices: [button("cancel", this.cancel)], custom: (p) => {
      this.count = div(p, "shotCounter");
      this.progress = div(div(p, "meter"), "progress");
    } });
  };
  cancel = () => {
    if (!this.group) return;
    this.group.dispose();
    this.group = void 0;
    this.edit();
  };
  adjust() {
    const v = this.view, w = this.world, a = this.frame, k = this.selected;
    if (w) v.feature(w, k);
    const model2 = w ? v.cars[k] : v.garage.car;
    this.camera.coordinateSystem = v.r.coordinateSystem;
    compose(this.camera, this.lens, a.subjects[k], model2.offset, v.aspect, w, cars_default[this.subject.model]);
    if (this.dirty) {
      this.dirty = false;
      this.menu.refresh();
    }
  }
  scene(cam, subjects2) {
    const a = this.frame, g = this.g, v = g.view, w = this.world, i = this.selected;
    if (w) {
      const poses = v.sync(w, 1, w.time, subjects2), p = poses[i];
      v.road?.quay?.update(a.clock);
      if (a.spot !== "race") v.cars[i].cabin.parked();
      v.light.update(w.weather.cloud, w.weather.rain, V(p.x, p.y, p.z), false, w.time);
      const active = v.camera;
      this.previousLens.copy(active, false);
      try {
        active.copy(cam, false);
        v.beams.at(w, p, active, i);
        v.surround?.draw(w, p, v.road?.horizon, v.cars, i);
        v.reflect(w, p, active);
        v.fx.draw(w, subjects2 && this.group ? this.group.centre : this.camera, i);
        v.r.render(v.scene, active);
      } finally {
        active.copy(this.previousLens, false);
      }
    } else {
      const s = this.garage;
      s.lightAt(a.light);
      s.hangar.award.visible = !!a.plate;
      s.animate(a.time, 1);
      s.car.interior(false);
      s.car.cabin.parked();
      s.onTable(a.time, true);
      s.renderFrom(cam);
    }
  }
  render(dt) {
    const v = this.view, film = this.group, g = this.g;
    const base2 = v.r.toneMappingExposure;
    try {
      v.r.toneMappingExposure = base2 * Math.pow(2, this.lens.ev);
      if (film) {
        if (film.resized) {
          this.cancel();
          return;
        }
        let poses;
        film.take((cam) => this.scene(cam, poses), (centre3, time) => {
          const a = this.frame, w = this.world, k = this.selected;
          poses = a.subjects.map((p, j) => followPose(p, w.track, time, w.cars[j].data.radius, a.omega?.[j]));
          compose(centre3, { ...film.lens, auto: false }, poses[k], v.cars[k].offset, v.aspect, w, w.cars[k].data, poses);
        });
        this.count.textContent = t("photo.time", { step: film.count, total: film.total });
        this.progress.style.width = film.progress * 100 + "%";
        if (film.progress === 1) {
          const img = film.save();
          const photo = {
            ...img,
            version: 1,
            lens: { ...this.lens },
            frame: this.frame,
            selected: this.selected,
            stamp: Date.now(),
            eye: this.camera.position.toArray(),
            rotation: this.camera.quaternion.toArray()
          };
          film.dispose();
          this.group = void 0;
          g.sound.effect("ui_success", 0.36);
          this.album.result(photo);
        }
      } else {
        const p = g.input.availablePad();
        if (p && this.menu.name === "shutter" && g.input.device === "pad") {
          const [x, y] = g.input.axis(p, 2), zoom = (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0);
          if (x || y) this.move(-x * dt * 99, -y * dt * 3.15);
          if (Math.abs(zoom) > 0.02) this.zoom(zoom * dt);
        }
        this.adjust();
        this.scene(this.camera);
      }
    } catch (e2) {
      if (!film) throw e2;
      this.cancel();
      g.notify(t("photo.unavailable"));
      console.warn(e2);
    } finally {
      v.r.toneMappingExposure = base2;
    }
  }
};

// Course meshes share a material for kilometres of roadway. Keep small runs of
// their original indices near the seat, in every direction, for both eyes.
// Only refresh a changed list after moving several metres, never on head turns.
class RoadSectors {
  constructor(road) {
    const point = V(), box = new T91.Box3(), seen = new Set();
    for (const o of road.roadMeshes) {
      const g = o.geometry;
      if (!o.isMesh || o.isInstancedMesh || seen.has(g) || o.material.userData.live || o.userData.live ||
          !g.index || g.index.count < 6000 || g.groups.length || g.drawRange.count !== Infinity ||
          g.attributes.position.usage !== T91.StaticDrawUsage || !(g.boundingSphere?.radius > 190)) continue;
      seen.add(g);
      const src = g.index.array.slice(), parts = [];
      for (let start = 0; start < src.length; start += 576) {
        const indices = src.subarray(start, start + 576);
        box.makeEmpty();
        for (let j = 0; j < indices.length; j++) box.expandByPoint(point.fromBufferAttribute(g.attributes.position, indices[j]));
        const b = box.applyMatrix4(o.matrixWorld).getBoundingSphere(new T91.Sphere());
        parts.push({indices, center:b.center, range:sq(268 + b.radius), near:sq(160 + b.radius), visible:true});
      }
      this.meshes.push({g, parts});
    }
  }
  meshes = [];
  last = V(Infinity, Infinity, Infinity);
  select(p, low = false) {
    if (p && this.last.distanceToSquared(p) < 11 ** 2) return;
    if (p) this.last.copy(p);
    else this.last.setScalar(Infinity);
    for (const {g, parts} of this.meshes) {
      let changed = false;
      for (const part of parts) {
        const visible = !p || part.center.distanceToSquared(p) < (low ? part.near : part.range);
        if (visible !== part.visible) changed = true;
        part.visible = visible;
      }
      if (!changed) continue;
      let i = 0;
      for (const part of parts) if (part.visible) {
        g.index.array.set(part.indices, i);
        i += part.indices.length;
      }
      g.index.needsUpdate = true;
      g.setDrawRange(0, p ? i : Infinity);
    }
  }
}


// Use the game's existing reflection meshes for small traffic and a single rear
// view. Their "dye" attributes contain the real paint, windows and live lamps.
class CockpitDetail {
  constructor(view) {
    this.v = view;
    this.light = __tsl.uniform(1);
    const dye = __tsl.attribute("dye", "vec4");
    const shader = this.shader = new T91.MeshBasicNodeMaterial({side:T91.DoubleSide});
    const worldNormal = __tsl.normalFlat.transformDirection(__tsl.cameraViewMatrix);
    const shade = worldNormal.y.mul(.4).add(worldNormal.x.mul(.18)).add(.84);
    const lamp = __tsl.max(__tsl.step(.99, dye.w), __tsl.step(1.99, dye.w.negate()));
    const rgb = dye.xyz.mul(__tsl.mix(this.light.mul(shade), 1, lamp));
    shader.fragmentNode = __tsl.vec4(rgb, 1);
  }
  hidden = [];
  proxies = [];
  landscape() {
    const v = this.v, road = v.road;
    if (this.road !== road) {
      this.road = road;
      if (road.land && !road.horizon) {
        road.horizon = new Horizon(road.root, road.land, road.track, this.shader, road.coast.ferry);
      }
      this.details = [];
      this.crowd = [];
      road.root.updateMatrixWorld(true);
      road.root.traverse(o => {
        if (o.isMesh && ["Trackside", "Work boots"].includes(o.material.name)) this.crowd.push(o);
        if (!o.isMesh || road.terrain?.has(o) || o.material.userData.live || o.userData.live || !o.frustumCulled) return;
        const shape = o.isInstancedMesh ? o : o.geometry;
        if (!shape.boundingSphere) shape.computeBoundingSphere();
        const b = shape.boundingSphere.clone().applyMatrix4(o.matrixWorld);
        if (b.radius < 700) {
          const range = b.radius + (b.radius < 6 ? 100 : b.radius < 28 ? 165 : 212);
          this.details.push({o, center:b.center, range:b.radius >= 190 ? Infinity : range * range, near:sq(b.radius + 103)});
        }
      });
      this.sectors = new RoadSectors(road);
    }
    const {light, hemi} = v.light;
    this.light.value = Math.min(1.04, .16 + .32 * hemi.intensity + .14 * light.intensity);
  }
  hide(o) {
    if (!o?.visible) return;
    o.visible = false;
    this.hidden.push(o);
  }
  distant(home, p) {
    return sq(home.root.position.x - p.x) + sq(home.root.position.z - p.z) > sq(this.lightMode ? 10 : 16);
  }
  cars(rear) {
    const v = this.v, home = v.cars[0];
    for (const [i, car] of v.cars.entries()) {
      if (!car.root.visible || car.e.ghost || !i && rear) continue;
      const d = car.root.position.distanceToSquared(home.root.position);
      if (i && (rear || this.distant(home, car.root.position))) {
        this.hide(car.root);
        if (d > (rear ? 160 : 330) ** 2) continue;
        const proxy = car.reflection ??= new PassingCar(car, this.shader, true);
        proxy.pose(car);
        v.scene.add(proxy.shell);
        this.proxies.push(proxy.shell);
        continue;
      }
      // The enclosed chassis hides the suspension. Leave the steering wheel,
      // hands, gauges, wipers, mirror glass and nearby opponents at full detail.
      for (const wh of car.wheels) {
        this.hide(wh.mount.root);
        if (!i) this.hide(wh.hub);
      }
    }
  }
  clear() {
    for (const o of this.hidden) o.visible = true;
    for (const o of this.proxies) o.removeFromParent();
    this.proxies.length = this.hidden.length = 0;
  }
  draw(camera, mirrorCar) {
    // Scene.updateMatrixWorld walks even invisible cars and the full course
    // in the rear pass. The race scene itself is always at the world origin.
    const {scene, r, rig} = this.v;
    const auto = scene.matrixWorldAutoUpdate;
    try {
      scene.matrixWorldAutoUpdate = false;
      for (const o of scene.children) {
        if (o.visible && o !== mirrorCar?.root) o.updateMatrixWorld();
      }
      if (mirrorCar) rig.drawMirror(mirrorCar, r, scene, null, true);
      else r.render(scene, camera);
    } finally {
      scene.matrixWorldAutoUpdate = auto;
    }
  }
  rear(car) {
    const v = this.v, road = v.road, horizon = road.horizon?.root;
    const sky = v.light.sky, scale = sky.scale.x, camera = v.rig.rear, far = camera.far;
    try {
      if (horizon) {
        this.hide(road.root);
        v.scene.add(horizon);
        sky.scale.setScalar(.094);
        camera.far = 220;
        camera.updateProjectionMatrix();
      }
      this.cars(true);
      this.draw(null, car);
    } finally {
      this.clear();
      sky.scale.setScalar(scale);
      camera.far = far;
      camera.updateProjectionMatrix();
      horizon?.removeFromParent();
    }
  }
  main(camera, point) {
    const v = this.v, audience = v.road.quay?.audience.choices;
    const fog = v.light.fog, density = fog.density;
    try {
      if (this.lightMode) {
        fog.density = Math.max(density, .006);
        this.hide(audience);
        for (const o of this.crowd) this.hide(o);
      } else if (audience) {
        audience.autoUpdate = false;
        this.hide(audience.levels[0].object);
        audience.levels[1].object.visible = true;
      }
      for (const item of this.details) {
        if (item.center.distanceToSquared(point) > (this.lightMode ? item.near : item.range)) this.hide(item.o);
      }
      this.sectors.select(point, this.lightMode);
      this.cars(false);
      this.draw(camera);
    } finally {
      this.clear();
      fog.density = density;
      if (audience) audience.autoUpdate = true;
    }
  }
}


// The outside paint faces away from the seat. Build a separate upholstered
// surface on the real roof profile, including pillars and folded sun visors.
function cabinLining(car) {
  const d = cars_default[car.e.model], root = group(car.cabin.root);
  const [front, a, b, back] = d.glass, [eye] = d.cockpit, w = d.width * .5;
  const cloth = mat(car.e.model === "miro" ? 0x4b3930 : 0x30353b);
  const hem = mat(0x15191e), seam = mat(0x656769);
  const roof = (x, u, gap = .012) => car.roof(x, u, -gap);
  const curve = (f, radius, m = hem) => line(root, m, Array.from({length:17}, (_, i) => f(i / 16)), radius, 6);
  grid(root, cloth, 15, 16, (f,u) => roof(lerp(b - .05, a + .03, f), u * 2 - 1));
  for (const x of [a + .03, b - .05]) curve(u => roof(x, u * 2 - 1), .016);
  for (const s of [-1, 1]) {
    const edge = (x, inset = .98) => roof(x, s * inset, .018);
    curve(f => edge(lerp(back, front, f)), .029);
    curve(f => edge(lerp(b, a, f), .91), .003, seam);
    const band = (f,u,h) => roof(a - .118 + f * .128, s * (.194 + .608 * u), h);
    grid(root, hem, 5, 8, (f,u) => band(f, u, .022));
    grid(root, cloth, 5, 8, (f,u) => band(.05 + f * .9, .025 + u * .95, .025));
    for (const u of [.1,.9]) rod(root, seam, band(.85, u, .023), band(.85, u + .068, .023), .005);
    const low = x => [x, smoothLookup(d.body, x, 3) - .054, s * w * .808];
    const pillar = Math.min(eye - .145, lerp(a,b,.67));
    rod(root, hem, edge(pillar), low(pillar), .038, .047);
    rod(root, cloth, edge(pillar, .96), low(pillar), .035, .039);
    grid(root, hem, 9, 1, (f,u) => {
      const x = lerp(back, b, f), p = low(x), q = edge(x);
      return p.map((v,i) => lerp(v, q[i], u));
    });
    grid(root, hem, 14, 1, (f,u) => {
      const p = low(lerp(back, front, f));
      p[1] -= u * .55;
      return p;
    });
    curve(f => low(lerp(back, front, f)), .026);
  }
  const x = lerp(a,b,.41), y = roof(x,0)[1];
  box(root, hem, .119, .025, .19, x, y - .004, 0, .01);
  box(root, seam, .072, .013, .112, x, y - .016, 0, .006);
  const shelf = Math.max(back, eye - .65);
  box(root, hem, shelf - back + .02, .072, w * 1.64, (shelf + back) / 2, smoothLookup(d.body, back, 2) - .083);
  box(root, cloth, .075, .47, w * 1.64, shelf, smoothLookup(d.body, back, 2) - .32);
  const fabricMaterial = mat(0xffffff, .89, .02, {vertexColors:true, side:T91.DoubleSide});
  batch(root, true, () => fabricMaterial);
  return root;
}


// Seated WebXR. The head lives in a local, metre-scale space under the car.
// Only the parent moves with the road. XR owns the two cameras and their lenses.
class DriverSeat {
  constructor(g) {
    this.g = g;
    this.v = g.view;
    this.seat = new T91.Group();
    this.origin = group(this.seat);
    this.camera = new T91.PerspectiveCamera(88, 1, 0.038, 2400);
    this.origin.add(this.camera);
    this.sight = this.camera.clone(false);
    this.head = new T91.Quaternion();
    this.panel = new RacePanel(this.seat);
    this.detail = new CockpitDetail(g.view);
    this.v.scene.add(this.seat);
    this.seat.visible = false;
    this.world = null;
  }
  center = true;
  lastMirror = -Infinity;
  mirrorCount = 0;
  aim(pose) {
    const {origin, sight, seat} = this;
    if (pose) {
      const {position, orientation: q} = pose.transform;
      if (this.center) {
        // Remove the initial translation and heading, never the driver's pitch or roll.
        const yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.x * q.x + q.y * q.y));
        origin.rotation.set(0, -yaw, 0);
        origin.position.copy(position).negate().applyQuaternion(origin.quaternion);
        this.center = false;
      }
      origin.updateWorldMatrix(true, false);
      sight.position.copy(position).applyMatrix4(origin.matrixWorld);
      origin.getWorldQuaternion(sight.quaternion);
      sight.quaternion.multiply(this.head.copy(q));
    } else {
      sight.position.copy(seat.position);
      sight.quaternion.copy(seat.quaternion);
    }
    sight.updateMatrixWorld();
  }
  compose(pose, now, forceMirror = false) {
    const {v, g, seat, sight} = this, w = g.world;
    if (pose && !forceMirror && !g.playing && this.world === w && this.tick === w.tick) {
      this.aim(pose);
      v.fx.draw(w, sight, 0, true);
      return;
    }
    this.tick = w.tick;
    this.detail.lightMode = g.vr.lowDetail;
    const gripTurn = pose && g.vr.hands?.live && g.vr.method === "wheel" ?
      clamp(g.vr.hands.wheel.turn * Math.PI / 180, -2.15, 2.15) : void 0;
    const p = v.sync(w, clamp(g.acc / DT), g.timeline, void 0, this.detail, gripTurn)[0], car = v.cars[0];
    const [x, y, z] = g.player.data.cockpit;
    car.interior(true, 16 / 9);
    car.lining ??= cabinLining(car);
    car.lining.visible = true;
    seat.position.set(x + car.offset, y + eyeRise(car.e.model), z)
      .applyQuaternion(car.root.quaternion).add(car.root.position);
    seat.quaternion.copy(car.root.quaternion);
    seat.rotateY(-Math.PI / 2);
    this.aim(pose);
    v.road.quay?.update(g.count);
    v.light.update(w.weather.cloud, w.weather.rain, seat.position, false, w.time);
    const far = pose ? g.vr.session.renderState.depthFar : 2400;
    v.light.sky.scale.setScalar(Math.min(1, far / 1900));
    v.beams.at(w, p, sight, 0);
    this.detail.landscape();
    if (this.world !== w) {
      this.world = w;
      this.serial = p.serial;
      this.lastMirror = -Infinity;
    }
    if (this.serial !== p.serial) {
      this.serial = p.serial;
      this.panel.fade = now;
    }
    if (forceMirror || g.playing && now - this.lastMirror >= (g.vr.lowDetail ? 65 : 40)) {
      const rear = v.rig.rear, cos = Math.cos(p.yaw), sin = Math.sin(p.yaw);
      rear.position.set(p.x - .82 * cos, p.y + 1.096 - .82 * p.pitch, p.z - .82 * sin);
      rear.lookAt(p.x - 21 * cos, p.y + .666 - 21 * p.pitch, p.z - 21 * sin);
      rear.updateProjectionMatrix();
      v.fx.draw(w, rear, 0, true, true);
      seat.visible = false;
      this.detail.rear(car);
      this.mirrorCount++;
      this.lastMirror = now;
    }
    v.fx.draw(w, sight, 0, true);
    seat.visible = !!pose;
  }
  render(pose, now) {
    this.compose(pose, now, this.lastMirror === -Infinity);
    this.panel.update(this.g, now, this.sight);
    this.detail.main(this.camera, this.seat.position);
  }
  restore() {
    this.seat.visible = false;
    this.center = true;
    this.lastMirror = -Infinity;
    this.detail.sectors?.select(null);
    this.v.light.sky.scale.setScalar(1);
    if (this.v.cars[0]?.lining) this.v.cars[0].lining.visible = false;
    this.v.cars[0]?.interior(false);
    this.v.rig.reset();
    this.v.rig.look = centre();
  }
}

// Fixed to the dashboard, never to the driver's gaze. The flat DOM is not in XR.
class RacePanel {
  constructor(seat) {
    this.seat = seat;
    this.card = this.screen(896, 512, .69, .394, 0, -.073, -.79);
    this.strip = this.screen(576, 192, .354, .132, .475, -.317, -.776);
    this.strip.rotation.set(.31, -.52, 0, "YXZ");
    this.shade = new T91.Mesh(new T91.SphereGeometry(.19, 12, 8), new T91.MeshBasicMaterial({
      color: 0, transparent: true, side: T91.BackSide, depthTest: false, depthWrite: false
    }));
    this.shade.renderOrder = 1100;
    seat.add(this.shade);
  }
  fade = -Infinity;
  last = -Infinity;
  screen(w, h, width, height, x, y, z) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const map = new T91.CanvasTexture(canvas);
    map.colorSpace = T91.SRGBColorSpace;
    map.generateMipmaps = false;
    map.minFilter = T91.LinearFilter;
    const screen = new T91.Mesh(new T91.PlaneGeometry(width, height),
      new T91.MeshBasicMaterial({map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false}));
    screen.renderOrder = 1000;
    screen.position.set(x, y, z);
    this.seat.add(screen);
    return screen;
  }
  paint(screen, accent) {
    const map = screen.material.map;
    const c = this.ctx = map.image.getContext("2d"), {width: w, height: h} = map.image;
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#071521f7";
    c.beginPath();
    c.roundRect(0, 0, w, h, 19);
    c.fill();
    c.fillStyle = accent;
    c.fillRect(23, 0, w - 46, 9);
    c.textAlign = "center";
    c.direction = dir;
    c.textBaseline = "middle";
    map.needsUpdate = true;
    return c;
  }
  text(text, x, y, size, color = "#fff", width = 840) {
    const c = this.ctx;
    c.font = "bold " + size + "px Arial, sans-serif";
    c.fillStyle = color;
    c.fillText(text, x, y, width);
  }
  update(g, now, sight) {
    const vr = g.vr, menu = vr.page, w = g.world, c = g.player, a = c.timing;
    const accent = "#ff522f", sea = "#79f4da", light = "#bfd4df";
    this.shade.visible = now - this.fade < 235;
    if (this.shade.visible) {
      this.shade.material.opacity = clamp((this.fade + 235 - now) / 190);
      this.shade.position.copy(sight.position);
      this.seat.worldToLocal(this.shade.position);
    }
    const count = g.count < 0 ? Math.ceil(-g.count) : w.time < .72 ? t("hud.go") : "";
    this.card.visible = !!menu || !!count;
    this.card.scale.setScalar(menu ? 1 : .39);
    this.card.position.y = menu ? -.073 : .178;
    this.strip.position.x = c.entry.model === "vela" ? .562 : c.entry.model === "miro" ? .486 : .475;
    if (menu) this.strip.visible = false;
    if (menu) {
      const hands = vr.hands, line = vr.statusLine();
      const key = [vr.revision, vr.index, line, hands.quiet, hands.wheel.display, g.input.device, !!hands.left.source, !!hands.right.source].join("/");
      if (this.key === key) return;
      this.key = key;
      const pad = g.input.device === "pad";
      const ctx = this.paint(this.card, menu === "results" ? sea : accent);
      this.text(vr.heading, 448, 63, 53);
      if (menu === "guide") {
        const lines = [
          ["L ↔", t("control.steer")], ["R · " + t("vr.trigger"), t("control.gas")],
          ["L · " + t("vr.trigger"), t("control.brake")], ["A", t("control.hand")],
          ["B", t("control.pause")], ["Y · 0.5 s", vr.recenterLabel],
          ["X", t("control.pit")], ["R ↔", t("hud.choosepit")],
          ["R ↑ ↓", t("hud.gear") + "  + / −"], [t("vr.rightClick"), t("hud.reset") + " · 0.8 s"]
        ];
        for (const [i, pair] of lines.entries()) {
          const x = i % 2 ? 660 : 236, y = 129 + Math.floor(i / 2) * 53;
          const wide = i === 9;
          this.text(pair[0], x - (wide ? 97 : 121), y, 29, sea, wide ? 192 : 139);
          this.text(pair[1], x + (wide ? 105 : 81), y, 30, "#fff", wide ? 190 : 240);
        }
        this.text(t("control.reverse"), 448, 397, 28, light);
        this.text((hands.right.source ? "A / B" : hands.left.source ? "X" : t("key.enter")) + "    " + t("menu.back"), 448, 460, 39, sea);
        return;
      }
      this.text(line, 448, 127, 37, sea);
      if (menu === "align") {
        const wheel = hands.wheel;
        const target = 448 + wheel.target * 292;
        const x = 448 + wheel.display * (292 / 45);
        this.text(wheel.zero == null ? vr.detail : "←    " + t("control.steer") + "    →", 448, 184, 31, light);
        ctx.fillStyle = "#42627b";
        ctx.fillRect(156, 241, 584, 8);
        ctx.fillStyle = "#79f4da";
        ctx.fillRect(target - 15, 224, 30, 42);
        if (wheel.zero != null) {
          ctx.beginPath();
          ctx.arc(x, 245, 12, 0, Math.PI * 2);
          ctx.fillStyle = wheel.matched ? "#071521" : "#fff";
          ctx.fill();
        }
      }
      const height = menu === "align" ? 53 : Math.min(85, 273 / vr.items.length);
      for (const [i, item] of vr.items.entries()) {
        const y = (menu === "align" ? 363 : 299) + (i - (vr.items.length - 1) / 2) * height;
        if (i === vr.index) {
          ctx.fillStyle = menu === "align" && !i && !hands.wheel.matched ? "#354b5a" : "#dd3517";
          ctx.beginPath();
          ctx.roundRect(66, y - height * .45, 764, height * .9, 14);
          ctx.fill();
        }
        this.text(item[0], 448, y + 1, 40, i === vr.index ? "#fff" : light, 720);
      }
      const keys = pad ? (g.input.xbox ? "A" : "✕") : t("key.enter");
      const select = hands.right.source ? "A" : "X";
      const navigate = vr.items.length > 1 ? "↑ ↓    " : "";
      const alternate = menu === "start" || menu === "pause" ?
        "     " + keys + "  " + t("vr.external") :
        hands.right.source && menu !== "results" ? "     B  " + t("menu.back") : "";
      const help = navigate + (hands.menu ? select : keys) + "  " + t("menu.choose") +
        (hands.menu ? alternate : "      " + (pad ? glyph("camera") : "C") + "  " + vr.recenterLabel);
      this.text(menu === "results" && hands.menu && hands.quiet ? t("vr.wait") : help, 448, 474, 32, light);
      return;
    }
    if (this.key !== count) {
      this.key = count;
      if (count) {
        this.paint(this.card, g.count < 0 ? accent : sea);
        this.text(count, 448, 274, 308, g.count < 0 ? "#fff" : sea);
      }
    }
    if (now >= this.last && now - this.last < 90) return;
    this.last = now;
    const warning = this.prompt(w, c);
    this.strip.visible = !!warning || !vr.minimal;
    this.paint(this.strip, warning ? "#ffb33e" : sea);
    const lap = a.lap + 1;
    const place = w.order.length > 1 ? "P" + a.rank + " / " + w.order.length : t("hud.best") + " " + formatTime(a.best, 1);
    this.text(place, 134, 47, 42, sea, 235);
    this.text(t("lap.now", {n: w.spec.laps ? Math.min(w.spec.laps, lap) + "/" + w.spec.laps : lap}), 409, 47, 38, light, 275);
    this.text(formatTime(w.goal ? Math.max(0, w.goal.test.seconds - w.time) : w.time - a.lapStart, 1), 141, 106, 48, "#fff", 239);
    this.text(Math.round(c.speed * 3.6) + " " + t("hud.speed"), 410, 106, 44, "#fff", 260);
    const best = Number.isFinite(a.best) && t("lap.best", {time: formatTime(a.best, 2)});
    const hint = (vr.hands.driving ? "B" : g.input.device === "pad" ? glyph("pause") : "M") + "  " + t("control.pause");
    const delta = g.hud.timing?.delta, sector = g.hud.attempt;
    const live = w.spec.rule === "trial" && Number.isFinite(delta) ? (delta > 0 ? "+" : "") + delta.toFixed(3) + " s" :
      w.spec.id === "practice" && sector ? !sector.valid ? t("sector.invalidshort") : sector.result ? formatTime(sector.result.time) :
        t("sector.remain", {n:Math.max(0, Math.ceil(sector.end - a.credit))}) : "";
    const hz = vr.session.frameRate;
    const rate = (vr.showRate ?? g.settings.fps) && vr.measured ? vr.measured + " FPS" + (hz ? " / " + hz + " Hz" : "") : "";
    this.text(warning || rate || live || best || hint, 288, 162, 36, warning ? "#ffcc6a" : light, 540);
  }
  prompt(w, c) {
    const a = c.timing, j = c.service, track = w.track;
    if (a.finish >= 0) return t("hud.over");
    if (c.reset > 0) return t("hud.resetting");
    if (a.missed) return t("hud.missed") + "  " + t("hud.recover");
    if (a.wrong > .8) return t("hud.wrong");
    if (c.shield > 0) return protectedLabel(c);
    if (w.spec.service) {
      const rel = track.rel(c.s);
      const distance = (rel <= enterUntil ? 0 : track.L) + pit.entry - rel;
      if (j.state === "request") {
        const target = rel > pit.entry - 60 && rel < enterUntil ? t(track.dir === 1 ? "pit.right" : "pit.left") : Math.ceil(distance) + " m";
        return t("hud.pit") + " · " + target + " · " + t("tyre." + j.tyre);
      }
      if (j.state === "box") return t("hud.leave", {seconds: Math.max(0, pit.stop - j.elapsed).toFixed(1)});
      if (j.state === "in") return t("hud.limiter") + " · " + t("hud.assigned", {number: boxNumber(w, c)});
      if (j.state === "leave") return t(inTraffic(w, c, rel) ? "pit.wait" : "pit.exit");
      if (distance > 0 && distance < 290) return t("pit.call");
    }
    const speed = brakeTo(w, c);
    if (speed) return t("hud.approach", {speed});
    if (w.goal) return t("goal." + w.goal.test.id);
    const last = a.laps.at(-1);
    if (last && w.time - last.end < 5) return last.legal ? formatTime(last.time) : t("lap.invalid");
    return "";
  }
}

// The immersive pair is separate from both touchscreen auto-gas and navigator pads.
// Only the named Touch layouts have been checked for these face buttons and axes.
const touchLayouts = new Set(["meta-quest-touch-plus-v2", "meta-quest-touch-plus", "meta-quest-touch-pro",
  "oculus-touch-v3", "oculus-touch-v2", "oculus-touch"]);
function touchLayout(profiles) {
  if (!Array.isArray(profiles)) return false;
  let match = false;
  for (const name of profiles) {
    if (touchLayouts.has(name)) match = true;
    else if (typeof name !== "string" || name === "htc-vive-focus-3" || name === "valve-index" || name === "pico-4") return false;
  }
  return match;
}
class TouchSide {
  source = null;
  pad = null;
  ready = false;
  grip = null;
  bits = 0; // A/X, B/Y, stick click
  muted = 0;
  edge = 0;
  flick = 0;
  trigger = 0;
  radius = 0;
  armed = false;
  block() {
    this.muted = this.bits;
    this.edge = this.flick = 0;
    this.armed = this.radius < .3 && !(this.bits & 4);
  }
  forget() {
    this.source = this.pad = this.grip = null;
    this.ready = false;
    this.trigger = this.radius = this.bits = 0;
    this.block();
  }
  consider(source, pad) {
    const buttons = pad.buttons, axes = pad.axes;
    if (!(buttons?.length >= 5 && axes?.length >= 4)) return;
    const y = axes[3], select = buttons[4]?.pressed;
    if (!Number.isFinite(y) || typeof select !== "boolean") return;
    const x = axes[2], secondary = buttons[5]?.pressed, click = buttons[3]?.pressed;
    const trigger = buttons[0]?.value, grip = buttons[1]?.value;
    const drive = Number.isFinite(x) && Number.isFinite(trigger) && typeof secondary === "boolean" &&
      (source.handedness === "left" || typeof click === "boolean");
    // Filter unusable entries before checking ambiguity. A partial source may
    // still provide up/down and a way out, but never displace a working driver.
    const rank = drive ? 2 : 1;
    if (this.rank >= rank) {
      if (this.rank === rank && this.next !== source) this.next = null;
      return;
    }
    this.rank = rank;
    this.next = source;
    this.nextPad = pad;
    this.nextX = Number.isFinite(x) ? clamp(x, -1, 1) : 0;
    this.nextY = clamp(y, -1, 1);
    this.nextBits = Number(select) | (Number(secondary === true) << 1) | (Number(click === true) << 2);
    this.nextTrigger = Number.isFinite(trigger) ? clamp(trigger) : 0;
    this.nextGrip = Number.isFinite(grip) ? clamp(grip) : null;
  }
  commit(reset) {
    const changed = this.source !== this.next || this.ready !== (this.rank === 2 && !!this.next);
    if (!this.next) {
      if (this.source) this.forget();
      return changed;
    }
    this.source = this.next;
    this.pad = this.nextPad;
    this.ready = this.rank === 2;
    this.x = this.nextX;
    this.y = this.nextY;
    this.trigger = this.nextTrigger;
    this.grip = this.nextGrip;
    this.radius = Math.hypot(this.x, this.y);
    this.edge = this.nextBits & ~this.bits;
    this.bits = this.nextBits;
    this.muted &= this.bits;
    this.flick = 0;
    if (changed || reset) this.block();
    else if (this.bits & 4) this.armed = false;
    else if (this.radius < .3) this.armed = true;
    else if (this.armed && Math.max(Math.abs(this.x), Math.abs(this.y)) >= .65) {
      this.armed = false;
      const diff = Math.abs(this.x) - Math.abs(this.y);
      if (diff > .1) this.flick = this.x > 0 ? 2 : -2;
      if (diff < -.1) this.flick = this.y > 0 ? 1 : -1;
    }
    return changed;
  }
}

// Read the line between the grips in the fixed, recentered seat basis.
// Never include the eyes, moving car or the spinning rim in this transform.
class GripWheel {
  delta = new T91.Vector3();
  up = new T91.Vector3(0, Math.cos(rake), Math.sin(rake));
  constructor(hands) {
    this.h = hands;
    this.reset();
  }
  reset() {
    this.armed = this.latched = this.launch = false;
    this.grabbing = this.since = this.zero = null;
    this.turn = this.value = this.display = 0;
    this.reason = "relax";
    this.matched = false;
  }
  get released() {
    const {left, right} = this.h;
    return left.grip != null && right.grip != null && left.grip < .35 && right.grip < .35;
  }
  // Require a release and one deliberate two-handed grab. A grip held as
  // the session opens or while browsing another page is never a shortcut.
  grab(now) {
    const {left, right} = this.h;
    if (this.released) {
      this.armed = true;
      this.grabbing = null;
    }
    if (!this.armed) return false;
    const l = left.grip >= .65, r = right.grip >= .65;
    if (l || r) this.grabbing ??= now;
    if (this.grabbing == null) return false;
    if (now - this.grabbing > 450) this.armed = false;
    if (!this.armed || !l || !r) return false;
    this.armed = false;
    return true;
  }
  begin(shortcut) {
    const v = this.h.vr, g = v.g, c = g.player;
    this.reset();
    this.shortcut = shortcut;
    this.initial = v.initial;
    this.target = v.initial || g.count < 0 || guided(c) || c.speed < .1 ? 0 : clamp(c.steer, -1, 1);
    this.latched = shortcut;
    this.armed = !shortcut && this.released;
    this.reason = shortcut ? "level" : this.armed ? "grips" : "relax";
  }
  position(frame) {
    const h = this.h, v = h.vr;
    if (v.seat.center) return "level";
    const space = v.g.view.r.xr.getReferenceSpace();
    const a = frame.getPose(h.left.source.gripSpace, space);
    const b = frame.getPose(h.right.source.gripSpace, space);
    if (a?.emulatedPosition !== false || b?.emulatedPosition !== false) return "tracking";
    const d = this.delta.copy(b.transform.position).sub(a.transform.position).applyQuaternion(v.seat.origin.quaternion);
    const y = d.dot(this.up), length = d.length();
    if (!(length >= .12 && length <= .80 && Math.hypot(d.x, y) >= .10)) return "order";
    this.angle = Math.atan2(-y, d.x) * 180 / Math.PI;
    this.span = length;
    return "";
  }
  lose(reason) {
    const v = this.h.vr;
    if (v.page !== "align") return v.interrupt(t("vr." + reason));
    this.reset();
    this.reason = reason;
  }
  sample(now, frame) {
    const h = this.h, v = h.vr, parked = v.page === "align";
    this.matched = false;
    if (parked && this.shortcut && this.released) return v.cancelWheel();
    if (!h.pair || h.left.grip == null || h.right.grip == null) return this.lose("tracking");
    if (!this.latched) {
      if (!parked) return this.lose("grips");
      if (!this.grab(now)) {
        if (this.armed) this.reason = "grips";
        else if (this.reason === "grips") this.reason = "relax";
        return;
      }
      this.latched = true;
    }
    if (h.left.grip < .35 || h.right.grip < .35) return this.lose("relax");
    let problem;
    try {
      problem = this.position(frame);
    } catch (err) {
      h.fault(err);
      problem = "tracking";
    }
    if (problem) return this.lose(problem);
    if (this.zero == null) {
      this.reason = !h.released ? "release" : this.delta.x <= 0 ? "order" : "level";
      if (Math.abs(this.angle) > 10 || !h.released) {
        this.since = null;
        return;
      }
      if (this.since == null || Math.abs(this.base - this.angle) > 3 || Math.abs(this.width - this.span) > .05 || now - this.last > 150) {
        this.since = now;
        this.base = this.angle;
        this.width = this.span;
      }
      this.last = now;
      if (now - this.since < 300) return;
      this.zero = this.previous = this.angle;
      this.next = 0;
    }
    // Follow through vertical and the signed-angle seam. An implausible
    // step (including an instantaneous hand swap) requires a new grip.
    const step = mod(this.angle - this.previous + 180, 360) - 180;
    if (Math.abs(step) > Math.min(115, 48 + 1.1 * (now - this.last))) return this.lose("tracking");
    this.turn += step;
    this.last = now;
    this.previous = this.angle;
    this.value = Math.sign(this.turn) * clamp((Math.abs(this.turn) - 3) / 57);
    const matched = Math.abs(this.value - this.target) <= .05;
    if (parked) {
      this.matched = matched && h.released;
      this.reason = !h.released ? "release" : matched ? "confirm" : this.target ? "match" : "center";
      if (now >= this.next) {
        this.display = Math.round(this.value * 45);
        this.next = now + 50;
      }
    } else if (this.launch && (!matched || !h.released)) {
      // No physics has advanced. Reopen the same frozen start or resume.
      v.initial = this.initial;
      v.align(false);
    }
  }
}

class TouchPair {
  wheel = new GripWheel(this);
  left = new TouchSide();
  right = new TouchSide();
  command = neutral();
  shifts = [];
  pits = [];
  driving = false;
  first = true;
  seen = false;
  ready = false;
  quiet = false;
  constructor(vr, session, signal) {
    this.vr = vr;
    session.addEventListener("inputsourceschange", e => {
      if (vr.session !== session || vr.ending) return;
      for (const source of e.removed) {
        const hand = this.left.source === source ? this.left : this.right.source === source ? this.right : null;
        if (hand) {
          hand.forget();
          this.changed();
        }
      }
    }, {signal});
    this.discover(session);
  }
  get pair() { return this.left.ready && this.right.ready; }
  get menu() { return !!(this.left.source || this.right.source); }
  get released() { return this.left.trigger <= .08 && this.right.trigger <= .08; }
  get centered() { return this.left.radius < .3 && this.right.radius < .3; }
  get live() { return this.driving && this.vr.g.input.drive; }
  fault(error) {
    if (!this.failed) console.warn("VR controller input", error);
    this.failed = true;
  }
  discover(session) {
    const l = this.left, r = this.right;
    l.rank = r.rank = 0;
    l.next = r.next = l.nextPad = r.nextPad = null;
    let problem = false;
    this.other = false;
    try {
      for (const s of session.inputSources) {
        try {
          if (s.targetRayMode !== "tracked-pointer" || s.hand) continue;
          if (!touchLayout(s.profiles)) {
            this.other = true;
            continue;
          }
          const space = s.gripSpace;
          if (!space || typeof space !== "object") continue;
          const hand = s.handedness === "left" ? l : s.handedness === "right" ? r : null;
          const p = s.gamepad;
          if (hand && p?.connected === true && p.mapping === "xr-standard") hand.consider(s, p);
        } catch (err) {
          problem = true;
          this.fault(err);
        }
      }
    } catch (err) {
      problem = true;
      this.fault(err);
      l.next = r.next = null;
    }
    if (!problem) this.failed = false;
    const a = l.commit(this.first), b = r.commit(this.first);
    if (a || b) this.changed();
    if (this.menu && !this.seen) {
      this.seen = true;
      if (this.vr.page === "start" || this.vr.page === "pause") {
        const index = this.vr.index;
        this.vr.root();
        // Inserting Controls must not move a parked user's selection.
        if (index) this.vr.index = index + 1;
      }
    }
  }
  changed() {
    this.ready = false;
    this.stable = null;
    this.first = true;
    if (this.live || this.vr.page === "align") this.vr.interrupt();
    else {
      this.wheel.reset();
      this.boundary();
    }
  }
  boundary(quiet = false) {
    this.left.block();
    this.right.block();
    this.shifts.length = this.pits.length = 0;
    this.intent = "";
    this.ySince = null;
    this.recover = false;
    Object.assign(this.command, neutral());
    if (quiet) {
      this.quiet = true;
      this.upSince = null;
    }
  }
  suspend() {
    this.ready = false;
    this.stable = null;
    this.first = true;
    this.wheel.reset();
    this.boundary(true);
  }
  read(out, consume) {
    Object.assign(out, this.command);
    out.shift = this.shifts.length ? consume ? this.shifts.shift() : this.shifts[0] : 0;
    out.pit = this.pits.length ? consume ? this.pits.shift() : this.pits[0] : 0;
    return out;
  }
  sample(now, frame) {
    const v = this.vr, l = this.left, r = this.right;
    this.discover(frame.session);
    this.first = false;
    if (!this.ready || !this.driving && (!this.released || !this.centered)) {
      this.ready = false;
      if (!this.pair || !this.released || !this.centered) this.stable = null;
      else if (this.stable == null) this.stable = now;
      else if (now - this.stable >= 80) this.ready = true;
    }
    if (this.quiet) {
      if (!this.menu || (l.bits | r.bits) & 1) this.upSince = null;
      else if (this.upSince == null) this.upSince = now;
      else if (now - this.upSince >= 500) this.quiet = false;
    }
    const select = !!((r.source ? r.edge : l.edge) & 1);
    const move = Math.abs(l.flick) === 1 ? l.flick : 0, other = Math.abs(r.flick) === 1 ? r.flick : 0;
    const step = move && other && move !== other ? 0 : move || other;
    // Defer menu confirmation until the conventional poll has checked
    // simultaneous presses and sampled the external pedals for this frame.
    this.intent = "";
    if (r.edge & 2) return v.action("back", "xr");
    if (v.page) {
      if (v.page === "align") {
        const wasReady = this.wheel.matched;
        this.wheel.sample(now, frame);
        if (v.page !== "align" || !wasReady && select && !v.index) return;
      } else if (v.page === "start" && v.method === "stick" && !v.index && this.pair) {
        if (this.wheel.grab(now)) {
          if (this.ready && this.released && !this.quiet) v.align(true);
          return;
        }
        if (select && (l.grip >= .65 || r.grip >= .65)) return;
      } else this.wheel.armed = false;
      if (l.edge & 2) v.action("camera", "xr");
      else if (select) {
        if (!this.quiet) this.intent = "ok";
      } else if (step) this.intent = step > 0 ? "down" : "up";
      return;
    }
    if (!this.live) return;
    if (l.edge & 2) this.ySince = now;
    if (!(l.bits & 2)) this.ySince = null;
    if (this.ySince != null && now - this.ySince >= 500) {
      v.hold();
      v.recenter();
      return;
    }
    if (v.method === "wheel") {
      this.wheel.sample(now, frame);
      if (!this.live) return;
    }
    this.drive(l, r);
  }
  drive(l, r) {
    const g = this.vr.g, c = g.player, o = this.command;
    o.steer = this.vr.method === "wheel" ? this.wheel.value :
      Math.sign(l.x) * Math.pow(clamp((Math.abs(l.x) - .12) / .88), 1.4);
    o.gas = clamp((r.trigger - .08) / .92);
    o.brake = clamp((l.trigger - .08) / .92);
    if (g.count < 0 || c.timing.finish >= 0 || guided(c)) {
      this.shifts.length = this.pits.length = 0;
      this.recover = o.hand = o.reset = false;
      r.muted |= r.bits & 5;
      return;
    }
    if (r.edge & 4) this.recover = r.radius < .35;
    if (!(r.bits & 4)) this.recover = false;
    o.reset = this.recover;
    o.hand = !!(r.bits & ~r.muted & 1);
    if (o.reset || r.bits & 4) return;
    if (!c.entry.assists.auto && Math.abs(r.flick) === 1 && this.shifts.length < 4) this.shifts.push(-r.flick);
    if (g.world.spec.service && this.pits.length < 4) {
      if (l.edge & 1) this.pits.push(1);
      else if (c.service.state === "request" && Math.abs(r.flick) === 2) this.pits.push(r.flick < 0 ? -1 : 5);
    }
  }
}

class SeatedVR {
  constructor(g) {
    this.g = g;
  }
  session = null;
  supported = false;
  scale = .72;
  get lowDetail() { return this.scale === .58; }
  measured = 0;
  frames = 0;
  since = 0;
  pending = false;
  busy = false;
  page = "";
  revision = 0;
  last = 0;
  get active() { return !!this.session; }
  get armed() { return globalThis.__torqueVR && this.supported; }
  get recenterLabel() { return lang === "en" ? "Recenter" : "◎ VR"; }
  get exitLabel() { return lang === "en" ? "Exit VR" : t("menu.leave") + " VR"; }
  get driveLabel() { return lang === "en" ? "Play on screen" : t("menu.drive") + " · 2D"; }
  get keyboardHint() { return lang === "en" ? "Click Enter VR or press Enter on the keyboard." : t("key.tap") + " / " + t("key.enter"); }
  raceName() {
    const {world, player} = this.g;
    return t("course." + world.track.id) + "  /  " + window.L.proper(player.data.name);
  }
  probe() {
    if (!globalThis.__torqueXR) return;
    const graphics = globalThis.__torqueGraphics;
    let query = 0;
    const check = async (first = false) => {
      const ticket = ++query;
      const supported = await (first ? graphics.support : graphics.checkVR());
      if (ticket !== query || this.supported === supported) return;
      this.supported = supported;
      const g = this.g;
      if (g.input.disabled && !globalThis.__torqueVR) window.boot.offerVR(this.supported, () => this.reload());
      if (g.films.run || window.boot.failed || g.input.disabled || this.pending || this.active || this.busy) return;
      if (g.menu.name === "title") g.title();
      else if (g.menu.name === "vrgrid") this.grid();
      else if (g.menu.name === "paused") g.pause();
    };
    void check(true);
    navigator.xr.addEventListener?.("devicechange", () => check());
  }
  watch() {
    if (!globalThis.__torqueVR) return;
    const g = this.g;
    g.view.r.onDeviceLost = (info) => this.deviceLost(info);
    addEventListener("blur", () => {
      this.focused = document.hasFocus();
      this.interrupt();
    });
    addEventListener("focus", () => { this.focused = true; });
    addEventListener("gamepaddisconnected", e => {
      const p = e.gamepad;
      if (p && p !== this.hands?.left.pad && p !== this.hands?.right.pad && p.mapping !== "xr-standard") this.disconnect(p.index);
    });
    g.input.disconnect = id => this.disconnect(id);
  }
  canStage(spec) {
    return this.armed && !this.active && !spec.online && spec.id !== "local" && !this.g.local.active;
  }
  reload() {
    if (this.g.phase !== "title" || this.active || this.pending) return;
    const url = new URL(location.href);
    if (globalThis.__torqueVR) url.searchParams.delete("vr");
    else url.searchParams.set("vr", "1");
    if (url.href === location.href) location.reload();
    else location.replace(url);
  }
  choices() {
    const g = this.g;
    if (!this.supported && !globalThis.__torqueVR) return [];
    const reload = () => this.reload();
    if (globalThis.__torqueVR) return [button("flat", reload, lang === "en" ? "Standard graphics" : t("menu.display") + " · 2D",
      lang === "en" ? "Reload with your saved graphics settings." : t("menu.restart"))];
    const label = lang === "en" ? "Prepare VR" : "VR · WebGL2";
    return [{icon: el("preloadVR").firstElementChild.outerHTML, ...button("prepareVR", () => {
      g.menu.open({name: "vrsetup", title: label, sub: "WebXR   /   " + t("menu.drive"), back: g.title,
        choices: [
          button("prepare", reload, lang === "en" ? "Prepare cockpit" : t("menu.restart") + " · WebGL2",
            lang === "en" ? "Reload in WebGL2 for seated VR. Use Touch controllers, a gamepad or a keyboard. Your graphics settings stay saved." : "WebGL2  ·  Touch / " + t("menu.controller") + " / WASD"),
          button("back", g.title)
        ], defaultIndex: 0});
    }, label, lang === "en" ? "Seated preview · Touch, gamepad or keyboard" : "Touch / " + t("menu.controller") + " / WASD")}];
  }
  entryButton() {
    return {...button("enterVR", () => this.enter(), lang === "en" ? "Enter VR" : t("menu.play") + " VR",
      this.g.phase === "pause" ? t("vr.entry") : this.keyboardHint),
      native: () => this.g.notify(this.keyboardHint, 5)};
  }
  grid() {
    const g = this.g;
    g.phase = "vrgrid";
    g.menu.open({name: "vrgrid", title: this.raceName(), sub: "VR   /   " + t("boot.ready"), back: g.offlineExit,
      defaultIndex: 0, choices: [
        ...this.supported ? [this.entryButton()] : [],
        ...g.spec.id === "drive" ? [button("club", g.club, t("menu.club"), lang === "en" ? "Choose a car, track or solo event before entering VR." : t("menu.race"))] : [],
        ...this.supported ? [cycle("eyeScale", lang === "en" ? "Headset graphics" : "VR · " + t("photo.size"), [.58, .72, .86, 1],
          () => this.scale, n => {
            this.scale = n;
            g.view.redraw = true;
          }, n => (n === .58 ? t("option.low") + " · " : "") + Math.round(n * 100) + "%",
          lang === "en" ? "Sets headset resolution for this visit. Low also reduces distant detail and mirror updates." : t("option.low") + " / " + t("option.full"))] : [],
        button("screen", () => { g.last = performance.now(); g.resume(); }, this.driveLabel),
        button("events", g.offlineExit, g.spec.id === "drive" ? t("menu.title") : t("menu.back"))
      ], custom: body => {
        const box = card(body, lang === "en" ? "Seated preview" : "WebXR", t("menu.controls"));
        this.padStatus = div(box, "cardCopy");
        labelled(box, t("control.steer"), "A / D   ·   " + t("key.left"));
        labelled(box, t("control.gas"), "W   ·   RT / R2   ·   Touch R");
        labelled(box, t("control.brake"), "S   ·   LT / L2   ·   Touch L");
        labelled(box, this.recenterLabel, "C   ·   Y / △   ·   Touch Y");
        labelled(box, t("control.pause"), "M   ·   Start   ·   Touch B");
        div(box, "cardCopy", t("vr.entry"));
        this.status();
      }});
  }
  status() {
    if (!this.padStatus?.isConnected) return;
    const wheel = this.g.input.pads.some(p => p?.wheel);
    const pad = this.g.input.pads.find(p => p?.connected && p.mapping === "standard");
    const label = wheel ? "✓ " + this.g.input.wheels.label + "  ·  " + t("key.enter") + " / M / C" : pad ? "✓ " + t("menu.controller") + "  ·  WASD" :
      "Touch  /  WASD  /  " + t("menu.controller");
    if (this.padStatus.textContent !== label) this.padStatus.textContent = label;
  }
  preview() {
    const v = this.g.view, seat = this.seat;
    v.redraw = false;
    if (!seat || !this.supported) return;
    try {
      seat.compose(null, 0, true);
      seat.sight.aspect = v.aspect;
      seat.sight.updateProjectionMatrix();
      seat.detail.main(seat.sight, seat.seat.position);
    } finally {
      seat.restore();
    }
  }
  async prepare(baseline, recovery = false) {
    const g = this.g, v = g.view, w = g.world, boot = window.boot;
    this.busy = true;
    g.phase = "vrgrid";
    g.input.suppressHeld();
    g.input.drive = false;
    g.menu.close();
    g.touch.set(false);
    g.sound.stopMotors();
    g.sound.pause(true);
    g.count = Math.max(-3, g.count);
    const first = document.body.dataset.ready !== "true";
    if (!first) boot.preflight();
    try {
      const track = t("course." + w.track.id);
      if (!first) {
        await boot.detail("road", 1, track, "cars");
        await buildRoad(v, w.track, 1, 10);
      }
      v.setCourse(w);
      v.setLight(w);
      for (const [i, car] of w.cars.entries()) {
        if (v.prepareCar(car, i)) await boot.detail("cars", 10 + 9 * (i + 1) / w.cars.length, this.raceName(), "road_light");
      }
      v.setCars(w);
      if (!recovery) {
        g.trial.begin(baseline);
        g.notebook.start(w);
        g.hud.attempt = g.notebook.active;
      } else g.trial.use();
      g.sound.cue("grid");
      const seat = this.seat ??= new DriverSeat(g);
      const layout = [v.road.root.id, w.spec.goal, w.spec.service, ...v.cars.map(car => car.root.id)].join("/");
      await boot.detail("road_light", 20, track, "road_view");
      seat.sight.aspect = 1;
      seat.sight.fov = 100;
      seat.sight.updateProjectionMatrix();
      seat.compose(null, 0, true);
      if (this.layout !== layout) {
        // In r180 the lighting cache depends on the ArrayCamera identity,
        // and shader uniforms retain *references* to each eye's matrices.
        // Compile against the idle manager's own eyes without writing their
        // matrices, viewports or projections. XR supplies those at frame time.
        const stereo = v.r.xr.getCamera(), previous = stereo.cameras;
        const eyes = v.r.xr._cameras;
        if (eyes?.length === 2) stereo.cameras = eyes.slice();
        seat.seat.visible = true;
        const pool = v.fx.pool;
        const visible = pool.object.visible;
        pool.object.visible = true;
        const flag = v.road.people?.flag.root;
        const flagVisible = flag?.visible;
        if (flag && w.spec.laps > 0) flag.visible = true;
        // Precompile service materials with the same cameras as the race.
        const hero = v.cars[0], player = g.player;
        const team = w.spec.service && !recovery;
        if (team) {
          hero.team ??= new PitTeam(hero.root, hero.e, hero.wheels, hero.shadow);
          hero.team.update({...player.now, boxTime:2.2, jack:1}, player.setup.tyre, player.service.tyre);
        }
        try {
          await compileViews(v, [v.scene], 22, 45, stereo.cameras.length === 2 ? stereo : void 0);
        } finally {
          stereo.cameras = previous;
          seat.seat.visible = false;
          if (team) hero.team.reset();
          pool.object.visible = visible;
          if (flag) flag.visible = flagVisible;
        }
      }
      const straight = seat.sight.quaternion.clone();
      for (const [i, angle] of [1.57, 3.14, -1.57].entries()) {
        await boot.detail("road_view", 45 + i, t("camera.cockpit") + " · " + this.raceName(), "ready");
        seat.sight.quaternion.copy(straight);
        seat.sight.rotateY(angle);
        smallDraw(v, () => seat.detail.main(seat.sight, seat.seat.position));
        await v.r.waitForGPU();
      }
      seat.sight.quaternion.copy(straight);
      await boot.detail("road_view", 48, this.raceName(), "ready");
      // A dry starting grid can have an empty particle pool. Exercise its
      // shared smoke, spray and impact atlas with a hidden quad. No race ticks.
      const pool = v.fx.pool;
      if (!pool.count) {
        pool.face(0, 0, -100, 0, .1, .1, 1, 1, 1, .1);
        pool.end();
      }
      seat.sight.aspect = v.aspect;
      seat.sight.fov = 69;
      seat.sight.updateProjectionMatrix();
      smallDraw(v, () => seat.detail.main(seat.sight, seat.seat.position));
      await v.r.waitForGPU();
      await boot.detail("road_view", 50, t("camera.cockpit") + " · VR", "ready");
      seat.compose(null, 0, true);
      seat.detail.main(seat.sight, seat.seat.position);
      await v.r.waitForGPU();
      this.layout = layout;
      await boot.stage(5);
    } catch (err) {
      if (!boot.failed && (v.active !== w || !v.road)) boot.fail(err, "graphics");
      if (!boot.failed) {
        this.supported = false;
        g.notify(lang === "en" ? "VR setup stopped. You can still drive on screen." : t("boot.graphics"), 6);
        console.warn("VR preparation", err);
      }
    } finally {
      this.seat?.restore();
      this.busy = false;
      if (!boot.failed) {
        boot.ready();
        g.input.suppressHeld();
        if (recovery) g.pause();
        else this.grid();
      }
    }
  }
  async enter() {
    const g = this.g, r = g.view.r, xr = r.xr;
    if (this.pending || this.busy || !this.canStage(g.spec) || !this.seat || g.films.run ||
        !["pause", "vrgrid"].includes(g.phase) || r.backend.isWebGPUBackend) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return g.notify(this.keyboardHint);
    const initial = g.phase === "vrgrid";
    this.pending = true;
    g.menu.root.inert = true;
    this.error = "";
    let session;
    try {
      // Must run in the trusted event, before compilation, yielding or permission prompts.
      session = await navigator.xr.requestSession("immersive-vr", {requiredFeatures: ["local"], optionalFeatures: ["layers"]});
      if (window.boot.failed || this.lost) return void session.end().catch(() => {});
      this.session = session;
      this.focused = true;
      this.initial = initial;
      this.tracked = false;
      this.ending = false;
      this.after = null;
      this.last = 0;
      this.seat.center = true;
      this.seat.lastMirror = -Infinity;
      this.bound = new AbortController();
      const signal = this.bound.signal;
      this.hands = new TouchPair(this, session, signal);
      session.addEventListener("end", () => {
        if (this.session !== session) return;
        this.ending = true;
        this.hands.suspend();
        g.input.suppressHeld();
        queueMicrotask(() => this.ended(session));
      }, {once:true});
      session.addEventListener("visibilitychange", () => {
        if (this.session !== session) return;
        if (session.visibilityState !== "visible") this.interrupt();
        this.last = 0;
      }, {signal});
      session.updateRenderState({depthNear: .038, depthFar: 2400});
      xr.setReferenceSpaceType("local");
      xr.setFramebufferScaleFactor(this.scale);
      xr.enabled = true;
      // r180 caches session-specific GL objects. Bind a new layer for every entry.
      this.layers ??= xr._supportsLayers;
      xr._supportsLayers = this.layers && !!session.enabledFeatures?.includes("layers");
      xr._glBinding = xr._glBaseLayer = xr._glProjLayer = null;
      await r.backend.makeXRCompatible();
      if (this.session !== session) return;
      await xr.setSession(session);
      if (this.session !== session) return;
      xr.getReferenceSpace().addEventListener?.("reset", () => {
        if (this.session !== session) return;
        this.seat.center = true;
        this.interrupt();
      }, {signal});
      if (session.supportedFrameRates?.includes(72) && session.updateTargetFrameRate) {
        session.updateTargetFrameRate(72).catch(() => {});
      }
      g.gestures.reset();
      g.input.xr = this.hands;
      g.input.immersive = true;
      el("ui").hidden = true;
      g.menu.close();
      this.park(initial);
    } catch (err) {
      this.error = lang === "en" ? "VR did not start. Try Enter VR again or play on screen." : t("boot.retry") + " · VR / 2D";
      if (this.active) this.close();
      else g.notify(this.error, 7);
    } finally {
      g.menu.root.inert = false;
      this.pending = false;
    }
  }
  close() {
    if (!this.active || this.ending) return;
    this.interrupt();
    this.ending = true;
    this.g.input.suppressHeld();
    const session = this.session;
    session.end().catch(() => {
      if (this.session !== session) return;
      if (!this.g.view.r.xr.isPresenting) this.ended(session);
      else this.ending = false;
    });
  }
  ended(session) {
    if (session !== this.session) return;
    const g = this.g, v = g.view;
    this.bound.abort();
    this.session = null;
    this.pending = this.ending = false;
    g.menu.root.inert = false;
    this.page = "";
    this.last = 0;
    this.tracked = false;
    v.r.xr.enabled = false;
    this.seat.restore();
    g.input.immersive = false;
    g.input.xr = this.hands = null;
    g.input.suppressHeld();
    if (window.boot.failed) return;
    g.last = performance.now();
    el("ui").hidden = window.boot.noui;
    if (this.lost) return this.recover();
    v.resize();
    if (this.after) {
      g.sound.pause(false);
      this.after();
    } else if (this.initial) {
      v.redraw = true;
      this.grid();
    }
    else g.pause();
    this.after = null;
    if (this.error) g.notify(this.error, 6);
  }

  menu(page, heading, detail, items, message = "") {
    window.boot.activity("pause");
    const g = this.g;
    g.input.drive = false;
    g.input.suppressHeld();
    g.sound.pause(true);
    g.touch.set(false);
    if (this.polling) this.handled = true;
    this.hands.wheel.reset();
    this.restSince = null;
    if (page === "results") this.hands.boundary(true);
    this.page = page;
    this.heading = heading;
    this.detail = detail;
    this.message = message;
    this.items = items;
    this.index = this.last = this.frames = this.since = 0;
    this.revision++;
  }
  method = "stick";
  root() {
    if (this.initial) this.park();
    else this.hold();
  }
  label(method = this.method) {
    return method === "external" ? t("vr.external") : method === "wheel" ? t("vr.wheel") : t("key.left");
  }
  get external() {
    const input = this.g.input;
    return input.pads.find(p => p?.connected && p.wheel) ??
      input.pads.find(p => p?.connected && p.mapping === "standard");
  }
  // A or lone-left X may hand driving to a conventional controller only
  // after the mapped device has actually rested. A profiled wheel is preferred.
  verifyExternal(now) {
    const p = this.external;
    let prompt = "";
    if (!p) prompt = "vr.missing";
    else if (!(p.buttons[6]?.value < .04 && p.buttons[7]?.value < .04)) prompt = p.wheel ? "vr.pedals" : "vr.release";
    else if (p.buttons.some(b => b.pressed)) prompt = p.wheel ? "vr.paddles" : "vr.buttons";
    else if (p.wheel && p.axes[0] !== 0) prompt = "setting.recenter";
    else if (!(Math.hypot(p.axes[0], p.axes[1]) <= .12 && Math.hypot(p.axes[2], p.axes[3]) <= .12)) prompt = "vr.neutral";
    else if (this.g.input.swallowed.has(p.index)) prompt = "hud.wait";
    if (prompt) this.restSince = null;
    else {
      if (this.restSince == null || p.index !== this.restIndex || p.id !== this.restId) {
        this.restSince = now;
        this.restIndex = p.index;
        this.restId = p.id;
      }
      if (now - this.restSince < 80) prompt = "hud.wait";
    }
    this.externalPrompt = prompt;
  }
  statusLine() {
    const h = this.hands;
    if (this.page === "align") return t("vr." + h.wheel.reason);
    if (this.page === "methods" && this.index === 2) return "WASD  /  " + t("menu.controller") + "  /  " + t("key.wheel");
    if (this.page !== "start" && this.page !== "pause") return this.detail;
    if (!h.seen) return this.message || (h.other ? t("vr.missing") : this.detail);
    if (!h.menu) return t("menu.controller") + "  /  WASD  ·  " + t("key.enter");
    if (!h.pair && this.method !== "external") return t("vr.wake") + "  ·  " + (!h.left.ready ? "L / X" : "R / A");
    if (h.quiet) return t("vr.wait");
    if (this.method === "external") {
      const p = this.external;
      if (!h.released) return t("vr.release");
      if (!p) return t("vr.missing");
      if (this.externalPrompt) return t(this.externalPrompt);
      return (p.wheel ? t("key.wheel") : t("menu.controller")) + "  ·  " + t("menu.ready");
    }
    if (!h.released) return t("vr.release");
    if (!h.ready) return t("vr.neutral");
    if (this.page === "start" && this.method === "stick" && !this.index && (h.left.grip >= .65 || h.right.grip >= .65)) return t("vr.relax");
    if (this.method === "wheel" && h.wheel.released) return t("vr.moving");
    return this.message || (this.page === "start" && this.method === "stick" && !this.index ? t("vr.ready") : this.detail);
  }
  align(shortcut) {
    const h = this.hands;
    this.g.phase = "pause";
    this.menu("align", this.label("wheel") + "  ·  " + t("vr.test"), t("vr.moving"), [
      ["A   " + t(this.initial ? "menu.play" : "menu.resume"), id => this.resume(id)],
      [t("vr.use"), () => {
        this.method = "stick";
        this.cancelWheel();
      }],
      [t("menu.back"), () => this.cancelWheel()]
    ]);
    h.wheel.begin(shortcut);
  }
  cancelWheel() {
    this.root();
  }
  controls() {
    this.menu("controls", t("menu.controls"), this.raceName(), [
      [t("control.driving") + "  ·  " + this.label(), () => this.methods()],
      [t("control.actions"), () => this.guide()],
      [t("menu.display"), () => this.display()],
      [t("menu.back"), () => this.root()]
    ]);
  }
  methods() {
    const list = ["stick", "wheel", "external"];
    this.menu("methods", t("control.driving"), t("menu.choose"), [
      ...list.map(mode => [(mode === this.method ? "✓  " : "") + this.label(mode) +
        (mode === "wheel" ? "  ·  " + t("vr.test") : ""), () => {
        this.method = mode;
        this.root();
      }]),
      [t("menu.back"), () => this.controls()]
    ]);
    this.index = list.indexOf(this.method);
  }
  display() {
    const rate = this.showRate ?? this.g.settings.fps;
    const option = (label, on) => label + "   " + (on ? "✓" : "—");
    this.menu("display", t("menu.display"), this.raceName(), [
      [option(t("setting.hud"), !this.minimal), () => { this.minimal = !this.minimal; this.display(); }],
      [option("FPS", rate), () => { this.showRate = !rate; this.display(); this.index = 1; }],
      [t("menu.back"), () => this.controls()]
    ]);
  }
  guide() {
    this.menu("guide", "Touch  ·  " + t("control.actions"), "", [[t("menu.back"), () => this.controls()]]);
  }
  playRow(start) {
    return [t(start ? "menu.play" : "menu.resume") + (this.hands.seen ? "  ·  " + this.label() : ""), id => this.resume(id)];
  }
  park(initial = true) {
    this.initial = initial;
    if (initial) this.g.count = Math.max(-3, this.g.count);
    this.seat.lastMirror = -Infinity;
    this.g.phase = "pause";
    if (!initial) return this.hold();
    this.menu("start", this.raceName(), this.g.world.goal ? t("goal." + this.g.world.goal.test.id) :
      lang === "en" ? "Face forward. Pause with M or Start." : t("control.pause") + "  M / Start", [
      this.playRow(true),
      ...this.hands.seen ? [[t("menu.controls"), () => this.controls()]] : [],
      [this.recenterLabel, () => this.recenter()],
      [this.exitLabel, () => this.close()]
    ]);
  }
  hold(message = "") {
    if (this.after) return;
    this.g.phase = "pause";
    this.menu("pause", t("menu.paused"), this.raceName() + "   ·   " + formatTime(this.g.world.time, 1), [
      this.playRow(false),
      ...this.hands.seen ? [[t("menu.controls"), () => this.controls()]] : [],
      [this.recenterLabel, () => this.recenter()],
      [t("menu.restart"), () => this.menu("restart", t("menu.again"), t("menu.lost"), [
        [t("menu.cancel"), () => this.hold()], [t("menu.restart"), this.g.restart]
      ])],
      [this.exitLabel, () => this.close()]
    ], message);
  }
  recenter() {
    this.seat.center = true;
    this.message = "";
    if (this.page) this.index = 0;
    if (this.page === "align") this.hands.wheel.reset();
  }
  resume(id) {
    const h = this.hands, input = this.g.input, aligning = this.page === "align";
    if (!this.active || !this.tracked || !this.focused || this.ending || this.pending || this.busy || document.hidden ||
        this.session.visibilityState !== "visible" || input.disabled || this.after ||
        (!aligning && this.page !== "start" && this.page !== "pause") || id !== "xr" && !Number.isInteger(id)) return;
    const xr = id === "xr";
    if (aligning && (!xr || !h.wheel.matched || !h.wheel.latched)) return;
    if (xr && (!h.released || h.quiet)) return;
    const take = xr && this.method !== "external";
    if (take) {
      if (!h.pair || !h.ready) return;
      if (!aligning && this.method === "wheel") return this.align(false);
    } else {
      const p = xr ? this.external : id >= 0 ? input.pads[id] : null;
      if ((xr || id >= 0) && !p) return;
      if (input.keys.has("KeyW") || input.keys.has("KeyS") || input.keys.has("ArrowUp") || input.keys.has("ArrowDown")) return;
      if (xr && (this.externalPrompt || this.restSince == null)) return;
      if (p && (!p.connected || input.swallowed.has(p.index) || p.buttons[6]?.value > .04 || p.buttons[7]?.value > .04)) return;
      if (p) {
        input.used = p.index;
        input.use("pad");
      }
      this.method = "external";
    }
    this.page = "";
    this.last = 0;
    this.initial = false;
    input.suppressHeld();
    this.g.resume(this);
    h.driving = take;
    if (aligning) {
      this.method = "wheel";
      h.wheel.launch = true;
      h.command.steer = h.wheel.value;
    }
  }
  finish(show = () => {}) {
    const g = this.g, w = g.world, b = g.player.timing, j = w.goal;
    const title = j ? t(j.won ? "school.clear" : "school.fail") : t("result.place", {rank:b.rank, all:w.order.length});
    const detail = j ? (j.won ? name(j.medal) : t("fail." + j.reason)) + "   ·   " + formatTime(j.time) :
      formatTime(b.finish) + "   ·   " + t("lap.best", {time:formatTime(b.best)}) + (g.review.award ? "   ·   " + credits(g.review.award.amount) : "");
    if (!j) g.phase = "results";
    g.sound.stopMotors();
    const assessment = g.menu.panel;
    this.after = j ? () => {
      g.phase = "assessment";
      if (g.menu.panel !== assessment) g.menu.open(assessment);
      g.sound.pause(false);
    } : show;
    const items = [[this.exitLabel + "  ·  " + t("menu.results"), () => this.close()]];
    if (!isTour(w.spec.id)) items.push([t("menu.againrace"), () => {
      this.after = null;
      g.menu.close();
      g.restart();
    }]);
    this.menu("results", title, detail, items);
  }
  disconnect(id) {
    if (this.active && !this.hands?.driving && this.g.input.used === id && this.g.input.device === "pad") {
      this.interrupt(lang === "en" ? "Controller disconnected. Reconnect or use WASD." : t("menu.controller") + " / WASD");
    }
  }
  interrupt(message) {
    if (!this.active || this.pending) return;
    if (this.polling) this.handled = true;
    const grid = this.hands?.wheel.launch && this.hands.wheel.initial;
    this.g.input.suppressHeld();
    this.hands?.suspend();
    this.last = 0;
    if (grid) this.park();
    else if (this.g.playing) this.hold(message);
    else if (this.page === "align") this.root();
  }
  action(a, id) {
    if (this.pending || this.busy) return true;
    if (!this.active) return false;
    if (this.ending || !this.tracked || !this.focused || document.hidden || this.session.visibilityState !== "visible") return true;
    const h = this.hands, xr = id === "xr";
    if (this.polling) {
      if (this.handled) return true;
      this.handled = true;
      if (!xr && h.intent) return true;
    }
    if (!this.page && h.driving) {
      if (a === "pause" || a === "back") this.hold();
      return true;
    }
    if (a === "camera" || this.page && id >= 0 && a === "hud") {
      this.recenter();
      return true;
    }
    if (!this.page) {
      if (a === "pause" || a === "back") this.hold();
      else if (a === "diagnostics") this.showRate = !(this.showRate ?? this.g.settings.fps);
      else if (a === "hud") this.minimal = !this.minimal;
      else if (a === "again" && (this.g.spec.rule === "trial" || this.g.spec.id === "practice")) this.g.restart();
      return true;
    }
    if (a === "up" || a === "down" || a === "left" || a === "right") {
      this.index = mod(this.index + (a === "up" || a === "left" ? -1 : 1), this.items.length);
      this.message = "";
    } else if (a === "ok") this.items[this.index][1](id);
    else if (a === "back" || a === "pause") {
      if (this.page === "restart") this.hold();
      else if (this.page === "align") this.cancelWheel();
      else if (this.page === "controls") this.root();
      else if (this.page === "methods" || this.page === "display" || this.page === "guide") this.controls();
      else if (this.page === "pause") {
        if (!xr && !h.driving && this.method === "external") this.resume(id);
      } else if (!xr && !h.driving && this.method !== "wheel") this.close();
    }
    return true;
  }
  frame(now, frame) {
    if (this.ending || !this.active || frame.session !== this.session) return;
    const g = this.g;
    try {
      const pose = frame.getViewerPose(g.view.r.xr.getReferenceSpace());
      this.tracked = !!pose && pose.views.length === 2;
      if (!this.tracked || !this.focused || document.hidden || this.session.visibilityState !== "visible") {
        this.interrupt();
        return;
      }
      // A slow first draw is not a tracking-loss signal. Never replay its
      // elapsed time as a sudden burst of acceleration.
      if (this.last && now - this.last > 250) this.last = 0;
      this.handled = false;
      this.polling = true;
      try {
        this.hands.sample(now, frame);
        if (!this.ending) g.input.poll();
        if (this.page && this.method === "external" && this.hands.menu) this.verifyExternal(now);
        if (!this.handled && this.hands.intent) this.action(this.hands.intent, "xr");
      } finally {
        this.polling = false;
      }
      if (this.ending) return;
      const dt = this.last ? clamp((now - this.last) * .001, 0, .1) : 0;
      this.last = now;
      if (g.playing) {
        if (!this.since) this.since = now;
        else this.frames++;
        if (now - this.since >= 1000) {
          this.measured = Math.round(this.frames * 1000 / (now - this.since));
          this.frames = 0;
          this.since = now;
        }
        const before = performance.now();
        g.time += dt;
        if (this.hands.wheel.launch && dt > 0 && (g.count < 0 || g.acc + dt >= DT)) this.hands.wheel.launch = false;
        g.advance(dt);
        g.physics = performance.now() - before;
        if (g.playing) {
          g.input.extras.frame(g.player, 0);
          g.trial.update();
          g.sound.update(g.world, [0], true);
        }
      }
      this.seat.render(pose, now);
    } catch (err) {
      console.warn("VR frame", err);
      this.error = lang === "en" ? "Headset view interrupted. Continue on screen." : t("menu.resume") + " · 2D";
      this.close();
    }
  }
  deviceLost(info) {
    const g = this.g;
    if (this.lost || !this.seat || this.busy || g.local.active || g.films.run ||
        !this.active && !["vrgrid", "live", "pause"].includes(g.phase)) return window.boot.fail(info.message, "device");
    g.input.suppressHeld();
    g.sound.pause(true);
    this.lost = this.busy = true;
    if (this.active) this.close();
    else void this.recover();
  }
  async recover() {
    // Rebuild only GPU resources. Keep the live world, tape, countdown and Tour token.
    const g = this.g, old = g.view;
    try {
      window.boot.preflight();
      await window.boot.detail("engine", 0, "WebGL2", "road");
      await old.r.setAnimationLoop(null);
      removeEventListener("resize", old.onResize);
      old.r.domElement.remove();
      old.r.dispose();
      this.seat = this.layout = null;
      const v = g.view = g.prefs.view = new View();
      await v.init();
      v.cameraMode = old.cameraMode;
      v.garage = new Garage(v.r);
      v.garage.mount();
      v.garage.lightAt("morning");
      v.r.onDeviceLost = info => this.deviceLost(info);
      await this.prepare(null, true);
      this.lost = false;
      if (this.after) this.after();
      this.after = null;
      g.last = performance.now();
      await v.r.setAnimationLoop(g.tick);
    } catch (err) {
      window.boot.fail(err, "device");
    }
  }
}



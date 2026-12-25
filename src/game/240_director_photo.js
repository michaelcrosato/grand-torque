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
    if (this.g.furnish(() => this.open(frame2, i, back, lens))) return;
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
    if (!lens && this.world) this.lens.azimuth = this.unhidden();
    this.editor();
  }
  /** From which corner of the car the picture starts: the first that no other car stands in front of. */
  unhidden() {
    const { azimuth, range } = this.lens, me = this.world.cars[this.selected];
    const behind = (side2) => {
      const theta = me.yaw + side2 * Math.PI / 180, x = me.x + range * Math.cos(theta), z = me.z + range * Math.sin(theta);
      return this.world.cars.some((c) => {
        if (c === me || c.entry.ghost) return false;
        const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
        // Looked for along the way to the middle of the car, and to both its ends.
        for (const end2 of [-1.6, 0, 1.6]) for (let k = 0.3; k <= 1; k += 0.1) {
          const dx2 = lerp(me.x + end2 * Math.cos(me.yaw), x, k) - c.x, dz = lerp(me.z + end2 * Math.sin(me.yaw), z, k) - c.z;
          if (Math.abs(dx2 * co + dz * si) < c.data.length * 0.5 + 0.2 && Math.abs(dz * co - dx2 * si) < c.data.width * 0.5 + 0.2) return true;
        }
        return false;
      });
    };
    return [azimuth, -azimuth, azimuth - 92, 92 - azimuth].find((side2) => !behind(side2)) ?? azimuth;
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
          const near = car2.struck(ray.ray);
          if (near < d) {
            item = i;
            d = near;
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
  /** What the right stick and the triggers of a pad ask of the camera, if anything. */
  asked() {
    const { input } = this.g, p = input.device === "pad" && this.menu.name === "shutter" && input.availablePad();
    if (!p) return null;
    const [x, y] = input.axis(p, 2), zoom = (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0);
    return x || y || Math.abs(zoom) > 0.02 ? { x, y, zoom } : null;
  }
  /** Whether the picture is what it was a frame ago. */
  stands() {
    return !this.dirty && !this.group && !this.asked();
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
        const pad = this.asked();
        if (pad) {
          const { x, y, zoom } = pad;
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


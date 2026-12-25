// src/director/studio.ts
var series = [0, 1, 2, 3, 4];
var palette = Object.entries(paints_default);
var paintName = (hex) => t("studio." + (palette.find((x) => x[1] === hex)?.[0] ?? "custom"));
var Studio = class {
  constructor(g) {
    this.g = g;
  }
  g;
  m = "leto";
  look = original("leto");
  inspectBack = () => this.g.workshop.vehicle(this.m);
  running = false;
  cab = false;
  modified = false;
  compare = false;
  hidden = false;
  yaw = -1.78;
  range = 6.15;
  height = 1.38;
  last = 0;
  tick = 0;
  pending;
  get active() {
    return this.g.phase === "garage" && ["inspect", "finishshop", "closeups"].includes(this.g.menu.name);
  }
  get editing() {
    return this.g.menu.name === "finishshop";
  }
  get garage() {
    return this.g.view.garage;
  }
  get owned() {
    return this.g.profile.cars[this.m];
  }
  move = (dx2, dy2) => {
    this.yaw = mod(this.yaw + dx2 * (this.cab ? 1 : -1), TAU);
    this.height = clamp(this.height + dy2 * (this.cab ? -1.13 : 3.35), this.cab ? -2.6 : 0.195, this.cab ? 2.4 : 5.62);
  };
  zoom = (amount) => {
    this.range = clamp(this.range * Math.exp(-amount), this.cab ? 33 : 2.91, this.cab ? 110 : 7.72);
  };
  gesture() {
    if (this.g.menu.name === "closeups") return {
      drag: (x, y, n) => {
        if (n === 1 && x) this.scrub(x / innerWidth * cycleTime);
      },
      zoom: (amount) => this.detailZoom(amount),
      tap: () => {
        if (this.hidden) this.guides(true);
      }
    };
    return { drag: (x, y, n) => {
      if (n !== 1) return;
      this.move(x / Math.max(330, innerWidth) * TAU, y / Math.max(310, innerHeight) * 2.24);
    }, zoom: this.zoom, tap: () => {
      if (this.hidden) this.guides(true);
    } };
  }
  guides(on) {
    if (!this.active) return;
    this.hidden = !on;
    this.g.menu.root.classList.toggle("noGuides", this.hidden);
  }
  centre = () => {
    this.yaw = this.cab ? 0 : -1.718;
    this.range = this.cab ? 83 : this.editing ? 7 : 5.44;
    this.height = this.cab ? -0.124 : 1.386;
  };
  apply(look) {
    const s = this.g.view.garage, m = this.m;
    s.mount({ ...entry(m, 0, 0), look: structuredClone(look), setup: this.owned.setup });
  }
  preview = () => {
    this.pending = structuredClone(this.compare ? original(this.m) : this.look);
    this.asked = this.tick;
    this.g.menu.items.forEach((p, i) => {
      const k = this.g.menu.choices[i]?.key;
      if (k === "paint") p.style.setProperty("--inkmark", this.look.paint);
    });
    const c = this.g.menu.body;
    c.querySelectorAll(".pigment").forEach((e2, j) => {
      const on = palette[j][1] === this.look.paint;
      e2.classList.toggle("selected", on);
      e2.setAttribute("aria-pressed", String(on));
    });
    const l = c.querySelector(".namePaint");
    if (l) l.textContent = paintName(this.look.paint);
  };
  palette(p) {
    p.replaceChildren();
    const sheet = div(p, "swatches"), top3 = div(sheet, "paintHead");
    span(top3, "paintHeading", t("studio.paintbox"));
    span(top3, "namePaint", paintName(this.look.paint));
    const band2 = div(sheet, "paintBand");
    palette.forEach(([k, tone], j) => {
      const b = dom("button", "pigment", band2);
      b.setAttribute("aria-label", paintName(tone));
      b.setAttribute("aria-pressed", String(tone === this.look.paint));
      b.style.setProperty("--tone", tone);
      b.onclick = () => {
        this.look.paint = tone;
        this.compare = false;
        this.g.menu.focus(0);
        this.g.menu.play("ui_move", 0.19);
        this.g.menu.refresh();
      };
    });
  }
  change = (m) => {
    this.m = m;
    this.look = structuredClone(this.owned.look);
    this.compare = false;
    this.edit();
  };
  edit = () => {
    const g = this.g, m = this.m, v = this.look, a = this.owned;
    g.resetUI();
    g.phase = "garage";
    this.cab = this.hidden = this.compare = false;
    this.apply(v);
    this.garage.focus("orbit");
    const back = () => g.workshop.vehicle(m);
    const cancel = () => {
      if (JSON.stringify(this.look) === JSON.stringify(a.look)) back();
      else g.menu.confirm(t("studio.cancel"), t("studio.nochange"), back, this.edit);
    };
    const commit = () => {
      a.look = structuredClone(v);
      g.store.save();
      g.notify(t("menu.saved"));
      g.sound.effect("ui_purchase", 0.22);
      back();
    };
    const make2 = (key2, label2, items2, current, set2, read2, help) => cycle(key2, t("studio." + label2), items2, current, (x) => {
      this.compare = false;
      set2(x);
    }, read2, t("studio." + help));
    const no = slider("number", t("studio.number"), 0, 99, 1, () => v.number, (x) => {
      v.number = x;
      this.compare = false;
    }, "", 0);
    no.value = () => v.number > 0 ? String(v.number).padStart(2, "0") : t("studio.none");
    no.detail = t("studio.numberhint");
    const choices = [
      { ...make2("paint", "paint", palette.map((a2) => a2[1]), () => v.paint, (x) => v.paint = x, paintName, "colorhint"), ink: v.paint },
      make2("finish", "finish", [0, 1, 2], () => v.finish, (x) => v.finish = x, (i) => t("studio.gloss" + i), "glosshint"),
      make2("rim", "wheels", series, () => v.rim, (x) => v.rim = x, (i) => t("studio.rim" + i), "wheelhint"),
      make2("stripe", "livery", series, () => v.stripe, (x) => v.stripe = x, (i) => t("studio.livery" + i), "stripehint"),
      no,
      button("accept", commit, void 0, t("studio.onsave")),
      button("inspect", () => this.inspect(m, this.edit, v), void 0, t("studio.try")),
      button("compare", () => {
        this.compare = !this.compare;
        const btn = g.menu.items[g.menu.index];
        btn.querySelector(".label").textContent = t(this.compare ? "studio.return" : "studio.compare");
      }, t("studio.compare")),
      button("stockreset", () => g.menu.confirm(t("studio.stock"), t("studio.revert"), () => {
        this.look = original(m);
        this.edit();
      }, this.edit)),
      button("cancel", cancel)
    ];
    g.menu.open({
      name: "finishshop",
      sub: window.L.proper(cars_default[m].name),
      className: "showroom",
      back: cancel,
      choices,
      custom: (p) => this.palette(p),
      focus: () => {
        if (g.menu.current?.key !== "compare") {
          this.compare = false;
          const b = g.menu.items.find((b2) => b2.dataset.key === "compare")?.querySelector(".label");
          if (b) b.textContent = t("studio.compare");
        }
        this.preview();
      },
      action: (a2) => {
        if (a2 === "hud") {
          this.guides(this.hidden);
          return true;
        }
        if (this.hidden) {
          if (a2 === "back" || a2 === "ok") this.guides(true);
          return true;
        }
        if (a2 === "camera") {
          this.inspect(m, this.edit, v);
          return true;
        }
        return false;
      }
    });
    this.centre();
  };
  inspect = (m, back = () => this.g.workshop.vehicle(m), v = this.g.profile.cars[m].look) => {
    const g = this.g;
    this.m = m;
    this.inspectBack = back;
    g.resetUI();
    g.phase = "garage";
    this.pending = void 0;
    this.modified = v !== this.owned.look;
    this.compare = this.hidden = this.cab = false;
    this.apply(v);
    this.garage.focus("orbit");
    this.centre();
    this.controls();
  };
  mode = () => {
    this.cab = !this.cab;
    this.garage.focus(this.cab ? "inside" : "orbit");
    this.centre();
    this.controls();
  };
  controls() {
    const g = this.g, m = this.m, s = this.garage, cab = this.cab;
    const leave = () => {
      this.guides(true);
      this.cab = false;
      this.pending = void 0;
      g.gestures.reset();
      s.editing = false;
      this.inspectBack();
    };
    const hints = () => t("studio." + g.input.device);
    const choices = [
      button("inside", this.mode, t(cab ? "studio.outside" : "studio.inside")),
      button("closeups", () => this.closeups(0), t("studio.details")),
      { ...button("zoom", () => this.zoom(0.162), ""), adjust: (n) => this.zoom(n * 0.162), value: () => t("studio.zoom") },
      button("centre", this.centre, t("studio.centre")),
      button("photo", () => g.photo.start(s.car.e, () => {
        g.phase = "garage";
        this.controls();
      })),
      button("hide", () => this.guides(false), t("studio.hide"))
    ];
    g.menu.open({
      name: "inspect",
      title: window.L.proper(cars_default[m].name),
      sub: t(cab ? "studio.inside" : "studio.outside"),
      back: leave,
      choices,
      className: "cameraTools",
      action: (a) => {
        if (a === "hud") {
          this.guides(this.hidden);
          return true;
        }
        if (a === "camera") {
          this.mode();
          return true;
        }
        if (this.hidden) {
          if (a === "back" || a === "ok" || a === "pause") this.guides(true);
          return true;
        }
        if (a === "prev" || a === "next") {
          this.zoom(a === "prev" ? -0.107 : 0.107);
          return true;
        }
        if ((a === "left" || a === "right") && g.menu.current?.key === "zoom") return false;
        if (a === "left" || a === "right") {
          this.move(a === "left" ? -0.183 : 0.183, 0);
          return true;
        }
        return false;
      },
      focus: () => {
        g.menu.detail.textContent = hints();
      }
    });
    const scale2 = g.menu.items.find((item) => item.dataset.key === "zoom");
    for (const part of ["prev", "next"]) {
      const icon3 = scale2.querySelector("." + part);
      icon3.setAttribute("aria-label", t(part === "prev" ? "studio.farther" : "studio.closer"));
      icon3.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14' + (part === "next" ? "M12 5v14" : "") + '" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    }
    this.guides(!this.hidden);
  }
  play(value) {
    this.running = value;
    const menu = this.g.menu;
    if (menu.name !== "closeups") return;
    const button2 = menu.items.find((b) => b.dataset.key === "play");
    if (button2) button2.querySelector(".label").textContent = t(value ? "studio.stop" : "studio.run");
    menu.refresh();
  }
  scrub(change) {
    const at3 = this.garage.inspection;
    if (!at3) return;
    const idle = at3.seconds === 0;
    at3.seconds = mod(at3.seconds + change, cycleTime);
    if (this.running || idle) this.play(false);
  }
  detailZoom(amount) {
    const at3 = this.garage.inspection;
    if (at3) at3.zoom = clamp(at3.zoom * Math.exp(amount), 0.853, 1.724);
  }
  closeups(i, focus = 1) {
    const g = this.g, s = this.garage, car2 = s.car.e, d = cars_default[this.m], menu = g.menu;
    const id = parts[i];
    this.running = false;
    s.focus("closeup", true);
    s.inspection = { id, seconds: 0, zoom: 1 };
    const back = () => {
      this.guides(true);
      this.running = false;
      g.gestures.reset();
      s.focus(this.cab ? "inside" : "orbit", true);
      this.controls();
    };
    const step6 = (dir3) => this.closeups(mod(i + dir3, parts.length), menu.index);
    const hint = id === "lever" && car2.setup.gears ? "sport" : id === "steering" && car2.setup.brakes ? "discs" : id;
    menu.open({
      name: "closeups",
      title: t("studio." + id),
      className: "cameraTools",
      defaultIndex: focus,
      back,
      sub: t("studio.frame", { car: window.L.proper(d.name), n: i + 1, total: parts.length }),
      focus: () => {
        const paused = !this.running && (s.inspection?.seconds ?? 0) > 0;
        menu.detail.textContent = paused ? t("studio.seek." + g.input.device) : t("studio." + hint + ".demo", { rpm: d.red });
      },
      choices: [
        button("previous", () => step6(-1), t("studio.previous")),
        button("play", () => this.play(!this.running), t("studio.run")),
        button("next", () => step6(1)),
        button("hide", () => this.guides(false), t("studio.hide"))
      ],
      action: (a) => {
        if (a === "hud") {
          this.guides(this.hidden);
          return true;
        }
        if (this.hidden) {
          if (a === "back" || a === "ok" || a === "pause") this.guides(true);
          return true;
        }
        if (a === "left" || a === "prev" || a === "right" || a === "next" || a === "camera") {
          menu.play("ui_move", 0.19);
          step6(a === "left" || a === "prev" ? -1 : 1);
          return true;
        }
        return false;
      }
    });
    this.guides(true);
  }
  update(dt) {
    if (!this.active) return;
    const g = this.g, s = this.garage, u = g.input;
    this.tick += dt;
    // Other parts are another car to put together: once the slider rests. Paint alone goes on at once.
    if (this.pending && (this.tick - this.last > 0.089 && this.pending.paint !== this.applied || this.tick - this.asked > 0.12)) {
      this.applied = this.pending.paint;
      this.apply(this.pending);
      this.pending = void 0;
      this.last = this.tick;
    }
    const pad = u.device === "pad" ? u.availablePad() : null;
    if (g.menu.name === "closeups") {
      const at3 = s.inspection;
      if (!at3) return;
      const sign = (code2) => Number(u.keys.has(code2));
      const scrub2 = pad ? u.axis(pad, 2)[0] : sign("KeyL") - sign("KeyJ");
      const zoom = pad ? (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0) : sign("KeyI") - sign("KeyK");
      if (scrub2) this.scrub(scrub2 * dt * 1.61);
      else if (this.running) at3.seconds = mod(at3.seconds + dt, cycleTime);
      if (zoom) this.detailZoom(zoom * dt * 0.746);
      g.menu.items[1].style.setProperty("--phase", (at3.seconds / cycleTime * 100).toFixed(2) + "%");
      return;
    }
    if (pad) {
      const [x, y] = u.axis(pad, 2);
      const inout = (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0);
      if (x || y) this.move(x * dt * 2.94, y * dt * 1.686);
      if (inout) this.zoom(inout * dt * 0.87);
    }
    if (!this.editing) {
      const key2 = (k) => u.keys.has(k) ? 1 : 0;
      const dx2 = key2("KeyD") + key2("ArrowRight") - key2("KeyA") - key2("ArrowLeft");
      if (dx2 && (this.hidden || g.menu.current?.key !== "zoom")) this.move(dx2 * 2.11 * dt, 0);
      const dy2 = key2("KeyI") - key2("KeyK");
      if (dy2) this.move(0, dt * dy2 * 1.086);
      const z = key2("KeyE") - key2("KeyQ");
      if (z) this.zoom(z * dt * 0.924);
    }
    s.editing = this.editing && !this.hidden;
    s.angle = this.yaw;
    s.height = this.height;
    s.range = this.range;
  }
};


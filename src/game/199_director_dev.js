// src/director/dev.ts
var Developer = class {
  constructor(game) {
    this.game = game;
  }
  game;
  live = false;
  offset = 0;
  camera = new Observer(this);
  get w() {
    return this.game.world;
  }
  get menu() {
    return this.game.menu;
  }
  get debug() {
    return this.game.debug;
  }
  mark() {
    this.w.modified = true;
    if (!this.game.store.sandbox) {
      this.game.store.practice();
      this.game.apply();
    }
  }
  run(on) {
    this.live = on;
    if (on) {
      this.mark();
      this.game.count = 1;
    }
    this.game.sound.pause(!on);
  }
  reset() {
    this.live = false;
    this.debug.free = false;
    this.debug.probes = this.debug.contacts = this.debug.line = false;
    this.camera.down.clear();
  }
  close = () => {
    this.live = false;
    this.debug.free = false;
    this.game.pause();
  };
  open = () => {
    const g = this.game, w = g.world;
    if (w.spec.online) return;
    g.phase = "dev";
    this.menu.open({ name: "dev", back: this.close, sub: w.modified ? t("tools.practice") : t("event." + w.spec.id), choices: [
      button("driving", this.handling, t("tools.driving")),
      button("race", this.races, t("tools.race")),
      button("tests", this.school, t("tools.school")),
      button("jump", this.jumps, t("tools.jump")),
      button("weather", this.sky),
      button("overlays", this.overlays, t("tools.overlays")),
      button("free", this.camera.open, t("tools.observer")),
      { ...button("service", this.service, t("tools.service"), w.goal || w.track.id === "yard" ? t("tools.nopits") : t("tools.pits")), disabled: !!w.goal || w.track.id === "yard" },
      button("sandbox", this.sandbox, t("tools.sandbox")),
      toggle("ai", t("tools.ai"), () => w.auto, (v) => {
        w.auto = v;
        this.mark();
      }),
      this.liveOption(),
      button("tick", () => this.step(), t("tools.step")),
      button("restart", () => g.restart()),
      button("finish", () => this.finish(), t("tools.finish")),
      button("resetAll", () => this.restore(), t("tools.resetall")),
      button("resume", () => g.resume())
    ], info: t("tools.nochange") });
  };
  step() {
    this.run(false);
    this.mark();
    this.game.count = 1;
    this.game.advance(DT, true);
  }
  liveOption() {
    return toggle("live", t("tools.live"), () => this.live, (v) => this.run(v));
  }
  initial(key2) {
    if (key2 === "bias") return this.game.player.setup.bias;
    if (key2 === "tc" || key2 === "abs") return this.game.player.entry.assists[key2];
    return defaults[key2];
  }
  set = (key2, v) => {
    const w = this.w;
    w.tune[key2] = v;
    if (v === this.initial(key2)) {
      w.tune[key2] = defaults[key2];
      w.tuned.delete(key2);
    } else w.tuned.add(key2);
    this.mark();
  };
  restore() {
    const w = this.w, g = this.game;
    w.tune = { ...defaults };
    w.tuned.clear();
    w.auto = false;
    this.reset();
    this.run(false);
    this.debug.visible = g.settings.fps;
    if (this.w.spec.weather !== g.spec.weather || w.weather.offset !== 0) {
      w.spec.weather = g.spec.weather;
      w.weather = new Water(w.track, w.spec.weather);
      w.weather.scrub(w.time);
      g.view.road.version = -1;
    }
    w.spec.light = g.spec.light;
    g.view.setLight(w);
    this.offset = w.time + w.weather.offset;
    this.menu.refresh();
  }
  handling = () => {
    const choices = tuneKeys.map((k) => {
      const [init, min5, max11, step6, unit] = tuning_default[k];
      return slider(k, t("tools." + k), min5, max11, step6, () => this.w.tuned.has(k) ? this.w.tune[k] : this.initial(k), (v) => this.set(k, v), unit, this.initial(k));
    });
    this.menu.open({
      name: "handling",
      title: t("tools.driving"),
      sub: t("menu.dev"),
      back: this.open,
      className: "dev",
      choices: [this.liveOption(), ...choices, button("resetAll", () => this.restore(), t("tools.resetall"))],
      info: () => t(this.menu.current?.reset ? "tools.resethelp" : "tools.nochange")
    });
  };
  spawn(section2, lap = this.w.cars[0].timing.lap) {
    const w = this.w, c = w.cars[0], r = w.track;
    const local2 = section2 === 0 ? 0 : r.sections[section2 - 1];
    const s = r.L * lap + local2;
    this.mark();
    this.game.count = 1;
    c.shield = 1.55;
    place(c, r, s, 0, 0);
    c.timing = timing(r, local2);
    Object.assign(c.timing, { lap, section: section2, gateS: s, credit: s, safe: s, lapStart: w.time, sectionStart: w.time, valid: false, clean: false });
    w.over = false;
    w.grace = -1;
    rank(w);
    this.game.view.rig.reset();
  }
  jumps = () => {
    const c = this.w.cars[0], w = this.w;
    const jumps = [0, 1, 2].map((i) => button("sector" + i, () => {
      this.spawn(i);
      this.game.resume();
    }, t("menu.sector", { n: i + 1 })));
    if (w.spec.laps > 1) for (let i = 0; i < w.spec.laps; i++) jumps.push(button("lap" + i, () => {
      this.spawn(0, i);
      this.game.resume();
    }, t("tools.lap", { n: i + 1 })));
    this.menu.open({ name: "jumps", title: t("tools.jump"), choices: jumps, sub: t("menu.dev"), back: this.open });
  };
  finish() {
    const w = this.w, g = this.game;
    this.mark();
    this.live = false;
    this.debug.free = false;
    if (w.goal) {
      complete(w, false, "timeout", duration(w));
    } else if (w.spec.laps <= 0 || w.spec.rule === "trial" || w.spec.rule === "practice") {
      const c = w.cars[0], r = w.track, lap = c.timing.lap;
      this.spawn(2, lap);
      place(c, r, (lap + 1) * r.L - 1, 0, 14);
      Object.assign(c.timing, { armed: true, gate: r.gates.length - 1, gateS: lap * r.L + r.gates.at(-2), credit: c.s, safe: c.s });
      g.resume();
      return;
    } else {
      for (const [i, c] of w.order.entries()) {
        if (c.timing.finish < 0) c.timing.finish = w.time + (i + 1) * 1e-3;
      }
      rank(w);
      w.over = true;
    }
    g.resume();
  }
  service = () => {
    const g = this.game, w = this.w, c = g.player, r = w.track;
    if (w.goal || r.id === "yard") return;
    this.mark();
    w.spec.service = true;
    const rel = pit.entry + 4;
    const lap = w.spec.laps > 1 ? Math.min(c.timing.lap, w.spec.laps - 2) : 0;
    const first = w.spec.laps === 1;
    const s = first ? rel : r.L * (lap + 1) + rel;
    c.shield = 0.73;
    place(c, r, s, (r.at(s).half + 0.735) * r.dir, 18.4);
    c.timing = timing(r, first ? s : r.L + rel);
    Object.assign(c.timing, { lap, section: first ? 0 : 2, gateS: s, credit: s, safe: s, valid: false, clean: false, lapStart: w.time, sectionStart: w.time });
    c.service.state = "request";
    c.service.tyre = suggest(w, c);
    w.over = false;
    w.grace = -1;
    g.view.rig.reset();
    g.count = 1;
    g.resume();
  };
  races = () => {
    const g = this.game;
    const list = ["drive", "quay", "ridge", "final1", "final2", "trial", "practice", "custom"];
    this.menu.open({
      name: "devRace",
      title: t("tools.race"),
      sub: t("tools.sandbox"),
      back: this.open,
      info: t("tools.nochange"),
      choices: list.map((id) => button(id, () => {
        this.mark();
        const spec = id === "custom" ? event({ id, grid: 12, laps: 3, model: g.profile.selected, route: "ridge", weather: "shower" }) : event({ id, assists: g.settings.assists });
        g.enter(spec, g.clubRoutes);
      }, t("event." + id)))
    });
  };
  school = () => {
    const g = this.game;
    this.menu.open({
      name: "devTest",
      title: t("tools.school"),
      sub: t("tools.sandbox"),
      back: this.open,
      info: t("tools.nochange"),
      choices: tests_default.map((a, i) => button(a.id, () => {
        this.mark();
        g.school.start(i);
      }, t("school." + a.id)))
    });
  };
  advance = () => {
    this.mark();
    const g = this.game, p = g.profile;
    const id = p.points.length ? "final2" : stages[Math.min(p.tour, 3)];
    if (p.complete && !p.points.length) {
      this.sandbox();
      return;
    }
    p.active = null;
    const stage = id === "final2" && !p.points.length ? "final1" : id;
    const mock = makeWorld(enroll(g.store, stage));
    mock.order = mock.cars.slice();
    for (const [i, c] of mock.cars.entries()) {
      c.timing.finish = 1 + i;
      c.timing.lap = mock.spec.laps;
      c.timing.clean = true;
    }
    mock.modified = true;
    mock.over = true;
    const award = settle2(g.store, mock);
    g.apply();
    if (award?.portrait) g.photo.album.camera.prepare(this.sandbox);
    else this.sandbox();
  };
  sandbox = () => {
    const g = this.game, p = g.profile, ready = !!g.store.sandbox;
    const done = p.complete && !p.points.length;
    this.menu.open({ name: "sandbox", title: t("tools.sandbox"), sub: t("tools.copy"), info: t("tools.explain"), back: this.open, choices: [
      { ...button("season", this.advance, t("tools.season"), done ? t("tools.complete") : t("event." + (p.points.length ? "final2" : stages[Math.min(3, p.tour)]))), disabled: done },
      button("unlock", () => {
        this.mark();
        for (const m of models) grant(g.profile, m);
        g.photo.album.camera.prepare(() => {
          this.sandbox();
          g.notify(t("tools.unlocked"));
        });
      }, t("tools.unlock")),
      button("money", () => {
        this.mark();
        g.profile.credits += 5e4;
        this.sandbox();
      }, t("tools.money"), () => credits(g.profile.credits)),
      button("club", () => {
        this.mark();
        g.club();
      }, t("tools.club")),
      { ...button("leavecopy", () => this.menu.confirm(t("tools.revert"), t("tools.erase"), g.title, this.sandbox), t("tools.revert")), disabled: !ready }
    ] });
  };
  sky = () => {
    const g = this.game, w = g.world;
    this.offset = w.time + w.weather.offset;
    const type = cycle("weather", t("menu.weather"), ["clear", "damp", "wet", "shower"], () => w.spec.weather, (v) => {
      this.mark();
      w.spec.weather = v;
      w.weather = new Water(w.track, v);
      w.weather.offset = this.offset - w.time;
      w.weather.scrub(this.offset);
      g.view.road.version = -1;
    }, (v) => t("weather." + v));
    const time = cycle("time", t("menu.time"), times, () => w.spec.light, (v) => {
      this.mark();
      w.spec.light = v;
      g.view.setLight(w);
    }, (v) => t("light." + v));
    const scrub2 = slider("scrub", t("tools.scrub"), 0, 360, 5, () => this.offset, (v) => {
      this.mark();
      this.offset = v;
      w.weather.offset = v - w.time;
      w.weather.scrub(v);
    }, "s", 0);
    this.menu.open({ name: "sky", title: t("menu.weather"), choices: [type, time, scrub2, this.liveOption()], back: this.open, sub: t("menu.dev") });
  };
  overlays = () => {
    const d = this.debug;
    this.menu.open({ name: "overlays", title: t("tools.overlays"), choices: [
      toggle("fps", t("setting.fps"), () => d.visible, (v) => d.visible = v),
      toggle("line", t("tools.path"), () => d.line, (v) => d.line = v),
      toggle("probes", t("tools.probe"), () => d.probes, (v) => d.probes = v),
      toggle("contacts", t("tools.contacts"), () => d.contacts, (v) => d.contacts = v),
      this.liveOption()
    ], back: this.open, sub: t("menu.dev") });
  };
};


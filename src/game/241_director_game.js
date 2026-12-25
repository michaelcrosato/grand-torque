// src/director/game.ts
/** Whether two races need the same course and the same cars. */
var sameField = (a, b) => a.track === b.track && a.cars.length === b.cars.length && a.cars.every((c, i) => signature(c.entry) === signature(b.cars[i].entry));
var Game = class {
  world;
  store = new Store();
  input = new Controls();
  gestures = new Gestures(this.input);
  studio = new Studio(this);
  view = new View();
  menu = new Menu(this.input);
  hud = new HUD(this.input);
  touch = new Touch(this.input);
  debug = new Diagnostic();
  pace = new Pace(this);
  dev = new Developer(this);
  sound = new Sound(this.store.settings);
  token = 0;
  school = new School(this);
  local = new Local(this);
  tour = new Tour(this);
  notebook = new Notebook();
  workshop = new Workshop(this);
  review = new Review(this);
  trial = new Trial(this);
  compare = new Compare(this);
  films = new Films(this);
  photo = new Photo(this);
  offlineExit = () => this.title();
  prefs = new Preferences(this.menu, this.input, this.store, () => this.apply(), this.view);
  vr = new SeatedVR(this);
  last = 0;
  acc = 0;
  count = 0;
  time = 0;
  timeline = 0;
  idle = 0;
  physics = 0;
  frameDt = 0;
  phase = "title";
  calls = new CallSheet();
  // Warm up the very race we'll enter. It uses the two-lap Drive rules,
  // with pit stops. The borrowed car never enters the player's garage.
  rain = window.boot.rain && !window.playQueue.length;
  spec = this.rain ? {
    ...event({ id: "drive", model: "brina", weather: "wet", assists: this.settings.assists,
      setup: { ...stock("brina"), tyre: "wet" } }),
    service: true
  } : event({ id: "drive" });
  savedForms = new Entries(this.profile.selected);
  practiceForms;
  get forms() {
    const forms = this.store.sandbox ? this.practiceForms ??= this.savedForms.copy() : this.savedForms;
    if (forms.selected !== this.profile.selected) forms.useCar(this.profile.selected);
    return forms;
  }
  get config() {
    return this.forms.active;
  }
  set config(o) {
    this.forms.open(o.id, o);
  }
  get section() {
    return this.forms.section;
  }
  set section(n) {
    this.forms.section = n;
  }
  get settings() {
    return this.store.settings;
  }
  get profile() {
    return this.store.profile;
  }
  get player() {
    return this.world.cars[0];
  }
  get playing() {
    return this.phase === "live" || this.phase === "dev" && this.dev.live;
  }
  async start() {
    this.input.disabled = true;
    this.vr.probe();
    window.boot.onStop = () => {
      this.token++;
      this.vr.leave();
      this.input.disabled = true;
      this.films.abort();
      this.sound.end();
      this.input.clear();
      this.input.extras.dispose();
      this.gestures.reset();
      this.touch.clear();
    };
    this.sound.init();
    await this.view.init();
    this.world = makeWorld(this.spec);
    // Whoever has asked for a film by now wants them all ready first. A player wants the menu: the race is put together
    // behind it (see begin()), and then the other course (see behind()).
    const headset = globalThis.__torqueVR, player = !headset && !window.playQueue.length && !window.boot.noui && !window.AIHub.active;
    window.boot.brief = player || headset;
    if (headset) {
      await window.boot.stage(1);
      await this.vr.build();
    } else if (!player) {
      const lite = globalThis.__matrixLite, part = (from, to) => (task, units, ...more) => window.boot.detail(task, from + (units - 4) / 46 * (to - from), ...more);
      await window.boot.stage(1);
      await buildTitle(this.view, part(4, 16));
      await buildRace(this.view, this.world, this.settings.shake, part(16, lite ? 52 : 40));
      await window.boot.stage(3);
      if (!lite) await compileViews(this.view, [this.view.scene], 40, 52);
    } else {
      await window.boot.stage(1);
      if (this.rain) await buildRace(this.view, this.world, this.settings.shake, window.boot.detail);
      else await buildTitle(this.view, window.boot.detail, () => this.begin());
      await window.boot.stage(3);
    }
    this.view.cameraMode = cameraModes[this.settings.view];
    if (!globalThis.__matrixLite && !headset) {
      if (player) this.behindAt = 0;
      else {
        window.boot.offerDrive(this.sound.unlock);
        await prepareShow(this.view, this.world);
      }
    }
    if (!headset) await window.boot.detail(window.boot.drive ? "road_view" : "title_view", 98, "", "ready");
    if (!headset) this.photo.album.load();
    this.store.onWarning = () => this.vr.active ? this.notify(t("setting.storage"), 6) : notice(t("setting.storage"), 6, true);
    this.store.onShared = () => {
      this.apply();
      this.menu.refresh();
    };
    this.gestures.start = (e2) => this.gesture(e2);
    this.input.unlock = this.sound.unlock;
    this.input.act = (a, id, code2, trusted) => this.action(a, id, code2, trusted);
    this.input.change = () => this.device();
    this.input.disconnect = (id) => {
      if (this.phase === "live" && !this.local.active && !this.vr.active && this.input.device === "pad" && this.input.used === id) this.pause();
    };
    this.input.activity = () => {
      this.wake();
      return this.films.stop();
    };
    this.menu.root.addEventListener("click", (e2) => {
      if (e2.target !== this.menu.root || this.films.run || this.phase !== "club") return;
      const n = this.menu.name;
      if (!["club", "routes", "table", "lift"].includes(n)) return;
      const picked = this.view.garage.pick(e2.clientX, e2.clientY);
      if (picked === "routes") this.clubRoutes();
      if (picked === "lift") this.clubLift();
      if (picked === "table") this.clubTable();
    });
    this.menu.play = (s, vol) => this.sound.effect(s, vol);
    this.menu.wake = () => this.wake();
    this.hud.tell = (line5) => this.menu.say(line5);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.phase === "live" && !this.vr.active) this.pause();
    });
    this.apply();
    if (headset) {
      this.menu.barred = this.vr.barred;
      this.prefs.headset = this.vr;
    }
    if (!headset && this.view.furnished) this.title();
    el("ui").hidden = window.boot.noui || this.vr.active;
    window.AIHub.probe(() => this.inspect());
    if (!headset) await window.boot.stage(5);
    window.boot.ready();
    if (globalThis.__torqueGraphics.ready() === false) this.store.warn();
    this.idle = performance.now();
    this.input.disabled = false;
    if (headset) {
      if (this.vr.active) this.vr.arrive();
      else this.vr.page();
      if (this.store.warning) this.store.onWarning();
      return;
    }
    if ((this.rain || window.boot.drive) && !window.playQueue.length) {
      if (window.boot.pad !== void 0) this.input.swallowed.add(window.boot.pad);
      this.last = this.idle;
      if (this.rain) {
        this.enter(this.spec, this.title);
        this.view.cameraMode = "cockpit"; // only this start, never the saved view
      } else this.drive();
    }
    // r180 transfers this same callback from window to the session and back.
    await this.view.r.setAnimationLoop(this.tick);
    this.films.attach();
    if (this.store.warning) this.store.onWarning();
  }
  inspect() {
    return { scene: this.phase, menu: this.menu.name, world: { tick: this.world.tick, s: this.player.s, gear: this.player.gear, rank: this.player.timing.rank }, input: this.input.read(0, false) };
  }
  notify(text2, seconds = 3) {
    if (this.vr.active) this.vr.menu.tell(text2, seconds);
    else notice(text2, seconds);
  }
  gesture(e2) {
    if (this.vr.active) return;
    if (this.films.run) return;
    if (this.debug.free && this.phase === "dev") return this.dev.camera.gesture();
    if (this.photo.active) return this.photo.gesture();
    if (this.studio.active) return this.studio.gesture();
    if (this.phase === "live" && !this.local.active) {
      const u = this.input;
      return { drag: (dx2, dy2) => {
        u.lookX = clamp(u.lookX - dx2 * 3 / innerWidth, -1, 1);
        u.lookY = clamp(u.lookY + dy2 * 3 / innerHeight, -1, 1);
      }, end: () => {
        u.lookX = u.lookY = 0;
      } };
    }
  }
  device() {
    this.hud.prompts();
    if (this.menu.name === "controls") this.prefs.rebuild();
    const menu = this.menu;
    if (this.studio.active && !this.studio.editing || ["tests", "shutter", "tour", "tourbrief", "tuning"].includes(menu.name)) menu.refresh();
    if (["testbrief", "assessment", "join"].includes(menu.name)) menu.panel?.custom?.(menu.body);
    this.menu.prompts();
    this.menu.hold();
    if (this.phase === "live" && this.local.active) this.local.controls();
    else this.touch.set(this.phase === "live" && !this.vr.active, this.world);
  }
  apply() {
    const s = this.settings;
    const badge = el("practice");
    badge.hidden = !this.store.sandbox;
    if (!badge.hidden) badge.textContent = t("tools.copy");
    applyPreferences(s, this.input, this.hud, this.debug);
    this.sound.settings = s;
    this.sound.apply();
    this.menu.prompts();
  }
  resetUI() {
    this.token++;
    this.likely = null;
    this.giveUp();
    this.local.close();
    this.gestures.reset();
    if (this.view.furnished) this.view.garage.editing = false;
    this.input.clear();
    this.input.drive = false;
    this.dev.reset();
    this.touch.set(false);
    this.hud.clear();
    this.input.seats = [];
    this.sound.pause(false);
    this.sound.stopMotors();
    this.sound.cue("garage");
    this.debug.clearWorld();
  }
  // What's still being put together while a menu is open, until it's all there.
  rest = null;
  next = null;
  stills = 0;
  begin() {
    this.later(buildRace(this.view, this.world, this.settings.shake, this.say, true));
  }
  say = (...now) => {
    Object.assign(this.rest ??= {}, { now });
    return this.next ? window.boot.detail(...now) : breathe();
  };
  later(work) {
    const rest = this.rest ??= {};
    rest.done = work.then(() => this.rest = null, (error) => {
      if (!window.boot.failed) window.boot.fail(error);
    });
  }
  /**
   * With full graphics the films are rehearsed before the first of them is shown, behind the title, which nobody has
   * touched for a while. True for as long as that takes.
   */
  rehearsal = null;
  rehearse() {
    const v = this.view, track = v.road?.track;
    if (this.rehearsal) return true;
    if (globalThis.__matrixFast || v.showReady || track?.id !== "coast" || track.dir !== 1) return false;
    if (this.behindAt >= 0) return true;
    const show = this.rehearsal = { stopped: false, now: ["road_view", 60, t("tools.preview"), "ready"] };
    show.done = prepareShow(v, v.active ?? this.world, show).catch((error) => {
      if (!window.boot.failed) window.boot.fail(error);
    }).then(() => this.rehearsal = null);
    return true;
  }
  wake() {
    this.idle = performance.now();
    if (this.rehearsal && !this.rehearsal.stopped) this.rehearsal.cancel();
  }
  /**
   * What the menu on show leads to, if the player goes on: what `race` they'd start, and which `car` they'd find in the
   * garage. While nobody touches anything the cars are got ready, a step at a time, and the menu's picture goes on moving.
   * Some of a course's steps would hold up that picture, and a tap, for a quarter of a second and more: another course
   * waits for the loading screen.
   */
  likely = null;
  ahead = null;
  lookedAt = 0;
  foresee(now) {
    if (!this.likely || now - this.idle < 1200 || this.phase !== "title" && this.phase !== "club" && this.phase !== "options" || this.rest || this.rehearsal || this.films.run || this.behindAt >= 0) return;
    // Once for each time they pause: they may have chosen something else since.
    if (this.lookedAt === this.idle) return;
    const v = this.view;
    // The title opens with a move of the camera. Nothing may hold that up.
    if (this.phase === "title" && v.furnished.tick < 4) return;
    this.lookedAt = this.idle;
    const { race, car: car2 } = this.likely, spec = race(), here = v.road?.track;
    const near2 = here && here.id === spec.route && here.dir < 0 === !!spec.reverse, w = near2 && makeWorld(spec);
    if (w && this.ahead?.w && sameField(this.ahead.w, w)) return;
    this.giveUp();
    const wanted = w && !v.stocked(w, 0);
    if (!wanted && !car2) return;
    const ahead = this.ahead = { w: wanted ? w : null, stopped: false, now: ["road", 11, "", "cars"] };
    if (wanted && !v.resident(w.track)) v.showReady = false;
    const work = async () => {
      if (wanted) await buildRace(v, w, this.settings.shake, ahead.say, true, ahead);
      ahead.w = null;
      // Whoever waits for the race doesn't wait for the garage's car too.
      if (car2 && this.rest !== ahead) await inSteps(v.garage.fetching(car2()), ahead.say);
    };
    ahead.say = async (...now2) => {
      ahead.now = now2;
      while (this.rest !== ahead && !ahead.stopped) {
        await loadTurn();
        if (performance.now() - this.idle > 600) break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (ahead.stopped) throw ahead;
      if (this.rest === ahead) await window.boot.detail(...now2);
    };
    ahead.done = work().catch((error) => {
      // Given up, it may have stumbled over what's no longer there.
      if (!ahead.stopped && !window.boot.failed) window.boot.fail(error);
    }).then(() => {
      if (this.rest === ahead) this.rest = null;
      if (this.ahead === ahead) this.ahead = null;
    });
  }
  giveUp() {
    const { ahead } = this;
    if (!ahead) return;
    this.ahead = null;
    ahead.stopped = true;
    ahead.undo?.();
  }
  /** Does `go` once everything is there. Until then the loading screen is back up, from where it had got to. */
  finish(go) {
    const rest = this.rest ?? this.rehearsal;
    if (!rest) return go();
    const waiting = this.next;
    this.next = go;
    if (waiting) return;
    const { boot } = window;
    this.input.clear();
    this.input.disabled = true;
    boot.preflight();
    void boot.detail(...rest.now).catch(() => {});
    void rest.done.then(() => {
      if (boot.failed) return;
      const next = this.next;
      this.next = null;
      this.input.disabled = false;
      this.last = this.idle = performance.now();
      boot.ready();
      next();
    });
  }
  /** The rainy first race began without the garage. Whoever goes there from it sees it being put together, once. */
  furnish(go) {
    if (this.view.furnished || !this.view.road) return false;
    this.sound.stopMotors();
    this.later(buildTitle(this.view, this.say).then(async () => {
      this.photo.album.refresh();
      while (catchUp()) await this.say("title_view", 50, t("menu.garage"), "ready");
    }));
    this.finish(go);
    return true;
  }
  title = () => {
    if (globalThis.__torqueVR && !this.vr.active) return this.vr.page();
    if (this.furnish(this.title)) return;
    this.resetUI();
    this.phase = "title";
    const shed = this.view.garage;
    shed.mount();
    shed.lightAt("morning");
    shed.focus("title", true);
    this.store.leave();
    this.practiceForms = void 0;
    this.photo.album.leave();
    this.apply();
    this.likely = { race: this.driveSpec, car: this.ownEntry };
    const p = this.profile;
    this.menu.open({ name: "title", choices: [
      button("drive", () => this.drive()),
      ...this.vr.choices(),
      ...p.tour || p.active ? [button("continue", () => this.tour.open())] : [],
      button("club", this.club),
      button("multi", this.local.open),
      button("settings", () => this.prefs.open(this.title)),
      button("about", () => about(this.menu, this.title)),
      ...window.L.canChoose ? [button("language", this.language)] : [],
      ...this.vr.active ? [{ ...button("leaveVR", this.vr.leave, t("vr.leave")), icon: el("preloadVR").firstElementChild.outerHTML }] : []
    ] });
  };
  language = () => {
    const L = window.L;
    this.menu.open({ name: "language", back: this.title, defaultIndex: Math.max(0, L.languages.indexOf(L.lang)), choices: L.languages.map((code2) => ({
      ...button(code2, () => code2 === L.lang ? this.title() : L.choose(code2), L.name(code2)), lang: code2, tag: code2 === L.lang ? "✓" : ""
    })) });
  };
  driveSpec = () => event({ id: "drive", assists: this.settings.assists });
  ownEntry = () => {
    const p = this.profile, m = p.selected;
    return { ...entry(m, 0, 0), look: p.cars[m].look, setup: p.cars[m].setup };
  };
  drive() {
    return this.enter(this.driveSpec(), this.title);
  }
  club = () => {
    if (this.furnish(this.club)) return;
    this.resetUI();
    this.phase = "club";
    const s = this.view.garage;
    s.mount(this.ownEntry());
    s.lightAt("morning");
    this.menu.open({ name: "club", sub: t("club.ferry"), back: this.title, choices: [
      { ...button("routes", this.clubRoutes, void 0, t("club.routeinfo")), icon: badges.routes },
      { ...button("lift", this.clubLift, void 0, t("club.liftinfo")), icon: badges.lift },
      { ...button("table", this.clubTable, void 0, t("club.albuminfo")), icon: badges.table },
      button("settings", () => this.prefs.open(this.club))
    ], focus: this.vr.active ? void 0 : (i) => s.focus(["routes", "lift", "table", "car"][i]) });
    if (this.vr.active) s.focus("car");
  };
  clubRoutes = () => {
    this.resetUI();
    this.phase = "club";
    this.view.garage.focus("routes");
    this.menu.open({ name: "routes", sub: t("club.ferry"), back: this.club, choices: [
      button("tour", this.tour.open, void 0, t("event." + this.tour.next)),
      button("test", this.school.open, void 0, this.school.count),
      button("trial", () => this.options("trial"), void 0, t("club.trial")),
      button("custom", () => this.options("custom"), void 0, t("club.custom")),
      button("practice", () => this.options("practice"), void 0, t("club.practice"))
    ] });
  };
  clubLift = () => {
    this.resetUI();
    this.phase = "club";
    this.view.garage.focus("lift");
    const w = this.workshop;
    this.menu.open({ name: "lift", sub: credits(this.profile.credits), back: this.club, choices: [
      button("garage", w.garage, void 0, window.L.proper(cars_default[this.profile.selected].name)),
      button("dealer", w.dealer, void 0, t("club.take")),
      button("setup", () => w.setup(), void 0, specLine(this.profile.selected))
    ] });
  };
  clubTable = () => {
    this.resetUI();
    this.phase = "club";
    this.view.garage.focus("table");
    this.menu.open({ name: "table", sub: t("club.ferry"), back: this.club, choices: [
      button("replay", this.review.watch),
      button("album", this.photo.album.browse),
      button("photo", this.photo.new),
      button("show", () => this.films.start("doors", true), t("replay.showcase"))
    ] });
  };
  options = (id) => {
    this.resetUI();
    this.phase = "options";
    this.view.garage.focus("car");
    const o = this.forms.open(id), custom = id === "custom";
    const back = () => this.options(id);
    const fitted = () => this.forms.gridSetup(this.profile.cars[o.model].setup, o);
    const race = () => {
      const startS = id === "practice" && this.section ? course(o.route, o.reverse).sections[this.section - 1] : 0;
      return event({ ...o, startS, assists: this.settings.assists, look: this.profile.cars[o.model].look, setup: fitted() });
    };
    this.likely = { race };
    const choices = [
      button("play", () => this.enter(race(), back)),
      cycle("car", t("menu.car"), models, () => o.model, (v) => o.model = v, (v) => window.L.proper(cars_default[v].name)),
      cycle("route", t("menu.route"), ["coast", "ridge"], () => o.route, (v) => o.route = v, (v) => t("course." + v)),
      cycle("direction", t("menu.direction"), [false, true], () => !!o.reverse, (v) => o.reverse = v, (v) => t(v ? "course.reverse" : "course.forward")),
      cycle("weather", t("menu.weather"), ["clear", "damp", "wet", "shower"], () => o.weather, (v) => o.weather = v, (v) => t("weather." + v)),
      cycle("time", t("menu.time"), times, () => o.light, (v) => o.light = v, (v) => t("light." + v)),
      { ...button("setup", () => this.workshop.forGrid(back), t("grid.setup"), t("grid.info")), value: () => t("tyre." + fitted().tyre) },
      toggle("stock", t("menu.stock"), () => !!o.stock, (v) => o.stock = v, t("grid.factory")),
      button("assists", () => this.prefs.assists(back))
    ];
    choices.find((v) => v.key === "weather").detail = () => recommendation(o.weather);
    if (id === "trial") choices.splice(1, 0, cycle("target", t("lap.target"), targets, () => this.trial.target, (v) => this.trial.target = v, (v) => t("lap." + v), t("lap.rule")));
    if (id === "practice") choices.splice(1, 0, cycle("sector", t("menu.practice"), [0, 1, 2], () => this.section, (v) => this.section = v, (v) => t("menu.sector", { n: v + 1 })));
    if (custom) choices.splice(
      4,
      0,
      slider("laps", t("menu.laps"), 1, 8, 1, () => o.laps, (v) => o.laps = v),
      slider("rivals", t("menu.rivals"), 0, 11, 1, () => o.grid - 1, (v) => o.grid = v + 1),
      cycle("start", t("menu.start"), ["standing", "rolling"], () => o.start, (v) => o.start = v, (v) => t("start." + v))
    );
    this.menu.open({ name: "raceoptions", className: "showroom", title: t("menu." + id), sub: t("location.club"), back: this.clubRoutes, choices, focus: () => {
      const m = o.model, a = this.profile.cars[m];
      this.view.garage.mount({ ...entry(m, 0, 0), ...o.stock ? {} : { look: a.look, setup: fitted() } });
      caption(this.menu.body, window.L.proper(cars_default[m].name), specLine(m));
    } });
  };
  enter(spec, exit, baseline) {
    if (this.rest || this.rehearsal) return this.finish(() => this.enter(spec, exit, baseline));
    const w = makeWorld(spec);
    if (this.ahead?.w && sameField(this.ahead.w, w)) {
      // It's being got ready already.
      this.rest = this.ahead;
      this.ahead = null;
      return this.finish(() => this.enter(spec, exit, baseline));
    }
    this.giveUp();
    // Another course, or another car: the loading screen, and a step at a time.
    if (!this.vr.active && !this.view.stocked(w)) {
      this.sound.stopMotors();
      this.later(buildRace(this.view, w, this.settings.shake, this.say, true));
      return this.finish(() => this.enter(spec, exit, baseline));
    }
    this.token++;
    this.likely = null;
    this.gestures.reset();
    if (spec.id !== "local") this.local.close();
    if (exit) this.offlineExit = exit;
    this.spec = structuredClone(spec);
    this.world = w;
    this.calls.start(spec);
    this.world.modified = !!this.store.sandbox;
    this.dev.reset();
    this.review.begin();
    this.count = spec.id === "local" || spec.rule === "test" ? -3 : spec.start === "flying" ? -1 : !this.settings.shake ? -5 : -3;
    this.acc = 0;
    this.timeline = 0;
    this.hud.clear();
    this.debug.clearWorld();
    this.view.cameraMode = cameraModes[this.settings.view];
    if (this.vr.active) return void this.vr.launch(baseline);
    this.view.setWorld(this.world);
    this.view.spareCourse(this.world);
    this.view.standBy(this.world);
    this.trial.begin(baseline);
    this.view.road?.quay?.update(this.count);
    this.sound.stopMotors();
    this.sound.cue("grid");
    this.resume();
    this.notebook.start(this.world);
    this.hud.attempt = this.notebook.active;
  }
  restart = () => {
    if (this.local.active) return this.local.start();
    const spec = structuredClone(this.spec);
    spec.grid[0].assists = { ...this.settings.assists };
    this.enter(spec, void 0, this.trial.baseline);
  };
  resume = () => {
    if (this.world.spec.rule !== "trial") for (const c of this.world.cars) {
      const i = c.entry.seat;
      if (i < 0) continue;
      c.entry.assists = { ...this.settings.assists };
      if (this.local.active && typeof this.local.seats[i]?.id !== "number") c.entry.assists.auto = true;
    }
    if (this.world.spec.rule === "practice") this.notebook.check(this.world);
    this.input.clear();
    this.input.drive = true;
    this.phase = "live";
    window.boot.activity(this.world.auto ? "pause" : this.world.tick ? "control" : "countdown");
    this.debug.free = false;
    this.dev.live = false;
    this.menu.close();
    if (this.local.active) this.local.resume();
    else if (!this.vr.active) this.touch.set(true, this.world);
    this.sound.pause(false);
  };
  camera = () => {
    this.view.rig.cycle();
    this.settings.view = cameraModes.indexOf(this.view.rig.mode);
    this.store.save();
  };
  held = 0;
  pause = () => {
    // Whoever is over the line has nothing left to lose: on to the results, before the page can close on them.
    if (this.phase === "live" && !this.local.active && this.player.timing.finish >= 0 && !this.world.over) {
      this.world.over = true;
      window.boot.activity("pause");
      return this.review.finish();
    }
    this.held = 0;
    this.gestures.reset();
    this.phase = "pause";
    window.boot.activity("pause");
    this.input.clear();
    this.input.drive = false;
    this.touch.set(false);
    this.hud.root.hidden = true;
    this.sound.effect("ui_pause", 0.25);
    this.sound.pause(true);
    this.menu.open({ name: "paused", sub: t("event." + this.spec.id), choices: [
      button("resume", this.resume),
      button("restart", () => this.menu.confirm(t("menu.again"), t("menu.lost"), this.restart, this.pause)),
      this.local.active ? button("reassign", this.local.reassign, t("local.change")) : cycle("view", t("menu.view"), cameraModes, () => this.view.cameraMode, (v) => {
        this.view.cameraMode = v;
        this.settings.view = cameraModes.indexOf(v);
        this.store.save();
      }, (v) => t("camera." + v)),
      button("settings", () => this.prefs.open(this.pause, this.spec.rule === "trial" ? this.restart : void 0, true)),
      ...!this.local.active ? [button("photo", this.photo.atPause)] : [],
      ...this.spec.rule === "trial" ? this.trial.choices : [],
      ...this.workshop.practiceActions(),
      ...this.vr.active ? [button("vrcentre", this.vr.recenter, t("vr.recenter"), t("vr.recenterhelp"))] : [],
      button("dev", this.dev.open),
      button("leave", () => this.menu.confirm(t("menu.exit"), t("menu.lost"), this.offlineExit, this.pause))
    ], back: this.resume, defaultIndex: 0 });
  };
  action(a, id = -1, code2 = "", trusted = false) {
    if (this.vr.action(a, id, code2)) return;
    if (this.local.action(a, id, code2)) return;
    if ((code2 === "PageUp" || code2 === "PageDown") && this.menu.paging.page(code2 === "PageUp" ? -1 : 1)) return;
    if (this.phase === "live") {
      if (a === "pause" || a === "back") this.pause();
      else if (a === "camera") this.camera();
      else if (a === "again" && (this.spec.rule === "trial" || this.spec.id === "practice")) this.restart();
      else if (a === "menu" && this.world.goal) this.restart();
      else if (a === "hud") {
        this.settings.hud = +(this.hud.minimal = !this.hud.minimal);
        this.store.save();
      } else if (a === "diagnostics") {
        this.settings.fps = this.debug.visible = !this.debug.visible;
        this.store.save();
      }
      else if ((a === "ok" || a === "gearup") && this.count < 0) {
        // Just before the number, so that its sound is heard as well.
        this.count = this.count < -3 ? -3 - 1e-6 : -1e-6;
        this.input.shifts.clear();
      }
    } else this.menu.action(a, trusted);
  }
  radio(id, teo = false) {
    const msg = t(id);
    this.hud.radio(msg, window.L.proper(teo ? "Teo" : "Iva"), 3.7, this.world.time, id);
    if (this.vr.active) this.vr.radio = { text: msg, until: performance.now() + 3700 };
    this.sound.say(msg, teo, id);
    this.menu.say(msg);
  }
  event(e2) {
    const w = this.world, c = w.cars.find((a) => a.entry.id === e2.actor);
    this.review.record(e2);
    if (w.spec.id === "practice") this.notebook.event(w, e2);
    if (!c) return;
    if (e2.kind === "rain") this.radio(reactions.rain);
    if (c === this.player && e2.kind === "merge") this.radio(reactions.merge);
    this.sound.contact(e2, c, this.local.active ? w.cars.slice(0, this.local.players) : [this.player]);
    for (const a of w.cars) if (a.entry.seat >= 0 && (a.entry.id === e2.actor || e2.kind === "contact" && a.entry.id === e2.other)) this.input.extras.event(e2, a.entry.seat);
    if (c === this.player) this.hud.event(e2, c);
    if (this.vr.active && (c === this.player || e2.other === this.player.entry.id)) this.vr.felt(e2);
  }
  advance(dt, single = false) {
    const w = this.world, prev = this.count;
    this.count += dt;
    if (prev < 0 && Math.floor(prev) !== Math.floor(this.count)) this.sound.effect(this.count >= 0 ? "ui_go" : "ui_countdown", 0.45);
    if (this.count < 0 && !single) return;
    this.acc += prev < 0 && !single ? Math.max(0, this.count) : dt;
    while (this.acc >= DT && !w.over) {
      if (this.phase === "live") {
        if (!this.vr.active) this.input.poll();
        if (w !== this.world || !this.playing) return;
        if (w.tick === 0 && !w.auto) {
          window.dispatchEvent(new window.Event("52in1:playing"));
          window.boot.activity("control");
        }
      }
      const s = this.player.s, asked = this.player.service.state === "request";
      step(w, this.local.active ? this.local.read() : [this.phase === "dev" ? neutral() : this.input.read()]);
      observe(w);
      this.acc -= DT;
      this.timeline = w.time;
      for (const e2 of w.events) this.event(e2);
      this.review.capture(w);
      w.events.length = 0;
      const line5 = this.calls.next(w, s, asked);
      if (line5) this.radio(line5);
      if (single) break;
    }
    if (w.over) {
      window.boot.activity("pause");
      if (this.local.active) this.local.finish();
      else if (w.goal) this.school.finish();
      else this.review.finish();
    }
  }
  render(dt) {
    if (this.phase === "photo") {
      this.debug.text.hidden = true;
      this.photo.render(dt);
      return;
    }
    if (this.phase === "media") {
      this.photo.album.camera.render();
      return;
    }
    if (this.phase === "replay" || this.phase === "results") {
      this.review.render(dt);
      return;
    }
    const w = this.world, s = this.settings, scene = ["title", "club", "garage", "options"].includes(this.phase);
    const pad = this.input.availablePad(), rig = this.view.rig;
    this.view.road?.quay?.update(this.phase === "live" ? this.count : 1);
    if (this.phase === "dev" && this.debug.free) {
      this.dev.camera.update(dt);
      this.debug.update(w, this.player, this.view, "free");
      const actor = this.dev.camera.target;
      this.view.frame(w, this.acc / DT, this.timeline, dt, { direct: this.dev.camera.pose, focus: actor });
      if (this.playing) this.sound.update(w, [actor], false, 1, { camera: this.view.camera, cut: "observer" + actor });
      return;
    }
    if (this.phase === "live") {
      for (const c of w.cars) if (c.entry.seat >= 0) this.input.extras.frame(c, c.entry.seat);
    }
    if (this.local.active) {
      this.local.render(dt);
      return;
    }
    if (this.phase === "live") {
      rig.look.rear = this.input.touch[0].rear || this.input.keys.has("KeyB") || !!pad?.buttons[5]?.pressed || this.input.extras.rear(pad);
      const [x, y] = pad ? this.input.axis(pad, 2) : [0, 0];
      rig.look.x = this.input.lookX || x;
      rig.look.y = this.input.lookY || y;
    }
    if (!scene) {
      this.trial.update();
      this.debug.update(w, this.player, this.view, this.phase === "dev" ? "tools" : this.phase === "live" ? "live" : "off");
    } else this.debug.text.hidden = true;
    if (scene) {
      this.studio.update(dt);
      this.view.garage.hangar.award.visible = this.profile.plate;
    }
    if (scene) this.view.garage.render(dt, this.view.width, this.view.height, this.time, s.shake);
    else this.view.frame(w, this.acc / DT, this.timeline, this.phase === "pause" ? 0 : dt, { sweep: this.count < -3 ? (this.count + 5) * 0.5 : void 0, motion: s.shake ? 0 : 1 });
    if (this.playing) {
      if (this.phase === "dev") {
        this.sound.update(w, [0], rig.mode === "cockpit");
        return;
      }
      this.touch.service(this.player);
      this.touch.countdown(this.count);
      if (!window.boot.noui && this.hud.due(this.count)) {
        this.hud.start();
        this.hud.show(w, this.player, { count: this.count, minimal: this.hud.minimal, inside: rig.mode === "cockpit", seat: 0, local: false, tile: false, touch: this.input.device === "touch", pause: false }, s);
      }
      this.sound.update(w, [0], rig.mode === "cockpit");
    }
  }
  /** Nobody touches the screen while driving with a gamepad, or watching: it mustn't go dark for that. */
  watched() {
    if (!this.playing || this.world.cars.some((c) => c.entry.seat >= 0 && c.active && c.speed > 0.5)) this.moved = this.time;
    const on = !document.hidden && (this.playing && this.time - this.moved < 300 || this.phase === "replay" && !!this.review.film?.playing);
    if (this.vigil?.released) this.vigil = void 0;
    if (on === !!this.vigil || !navigator.wakeLock) return;
    if (!on) {
      if (this.vigil.release) this.vigil.release().catch(() => {});
      this.vigil = this.vigil.release ? void 0 : this.vigil;
      return;
    }
    // Asked for once, whatever the browser says.
    this.vigil = {};
    navigator.wakeLock.request("screen").then((lock) => this.vigil = lock, () => {});
  }
  vigil;
  /** When a player's car last moved, by `time`. */
  moved = 0;
  tick = (now, frame) => {
    // Animation.start invokes its callback once without a timestamp on session end.
    if (window.boot.failed || !Number.isFinite(now)) return;
    if (frame) return this.vr.frame(now, frame);
    if (this.vr.active) return;
    if (globalThis.__torqueVR) {
      // The page only holds the door open.
      this.input.poll();
      return;
    }
    const raw = (now - this.last) * 1e-3, dt = this.films.run ? 0 : clamp(raw, 0, 0.1);
    this.last = now;
    this.input.poll();
    if (!this.films.run && this.films.idle(now)) this.films.start("doors", true);
    if (this.films.run) {
      this.films.render(now);
      return;
    }
    if (Math.floor(this.time) !== Math.floor(this.time += dt)) this.watched();
    this.local.poll();
    this.menu.paging.stick(dt);
    const before = performance.now();
    if (this.playing) this.advance(dt);
    this.physics = performance.now() - before;
    // While the race is put together behind it, or the films rehearsed, the title is a still.
    if (this.rehearsal && this.view.redraw) this.wake();
    const stands = this.phase === "pause" || this.phase === "replay" && this.review.stands() || this.phase === "photo" && this.photo.stands();
    if (!stands) this.held = 0;
    this.foresee(now);
    const still = this.rest && (this.next || this.phase === "title" && ++this.stills > 3 && !this.view.redraw) || this.rehearsal && !this.rehearsal.stopped ||
      // Nothing moves behind the pause menu: ten pictures a second, for the settings that change it.
      stands && !this.view.redraw && this.held++ > 3 && this.held % 6 !== 0;
    if (["title", "club", "pause", "replay", "photo"].includes(this.phase)) this.view.redraw = false;
    if (!still) this.render(dt);
    this.debug.tick(raw, this.physics, this.input.inputAt, -1);
    // Two to four pictures at once say nothing about what one takes.
    if (this.phase === "live" && !this.local.active) this.pace.see(raw, performance.now() - before);
    else if (this.behindAt >= 0) this.behind(now);
  };
  behindAt = -1;
  around = false;
  lap;
  hill;
  /** With full graphics: the rest of the course and then the second one, a little at a time while a menu is open. */
  behind(now) {
    const { road } = this.view, track = road?.track;
    if (this.phase !== "title" && this.phase !== "club" || this.rest) return;
    // The menu comes in smoothly first.
    this.behindAt ||= now + 900;
    if (now < this.behindAt) return;
    if (track?.id === "coast" && track.dir === 1) {
      if (!this.around) {
        this.behindAt = now + 40;
        this.lap ??= new FirstPass(road.root, 48, 4, true);
        if (this.lap.root !== road.root || !this.lap.draw(this.view, (cam) => cam.copy(this.view.camera))) return;
        this.lap.dispose();
        this.around = true;
      }
      this.hill ??= new Ascent(this.view, true);
      if (!this.hill.advance(now)) return;
      this.hill.dispose(false);
    }
    this.hill = void 0;
    this.behindAt = -1;
  }
};


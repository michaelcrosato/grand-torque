// src/director/review.ts
var cams = ["auto", "track", "chase", "cockpit"];
var speeds = [0.25, 0.5, 1, 2];
var Review = class {
  constructor(g) {
    this.g = g;
  }
  g;
  archive;
  tape;
  rec;
  film;
  reel;
  deck;
  take;
  resumeView = "chase";
  showAgain;
  award = null;
  first = 0;
  last = 0;
  mode = "auto";
  back = () => this.g.clubTable();
  get menu() {
    return this.g.menu;
  }
  get w() {
    return this.g.world;
  }
  begin() {
    this.tape = this.film = this.reel = this.deck = void 0;
    this.award = null;
    this.rec = new Recorder(this.w);
  }
  save(t2) {
    if (this.w.modified || this.g.store.sandbox || this.w.spec.online || t2.length <= 1) return;
    this.archive = t2;
    void this.g.store.put("replay", t2);
  }
  capture(w) {
    this.rec?.capture(w);
    if (this.rec && w.spec.rule === "trial") this.g.trial.check(this.rec.tape);
  }
  record(e2) {
    this.rec?.event(e2);
  }
  finish() {
    const g = this.g, w = this.w;
    this.tape = this.rec.tape;
    this.rec = void 0;
    this.award = settle2(g.store, w);
    g.apply();
    if (!w.modified && w.spec.id !== "loan" && !w.goal) this.save(this.tape);
    g.sound.cue("return");
    const show = () => {
      if (this.award?.portrait) g.photo.album.camera.prepare(() => this.results(true));
      else this.results(true);
    };
    show();
  }
  highlight() {
    const t2 = this.tape;
    this.mode = "track";
    this.film = new Playback(t2);
    const pass = lastPass(t2, t2.spec.grid[0].id);
    const flag = t2.events.find((e2) => e2.kind === "finish" && e2.actor === t2.spec.grid[0].id);
    const centre3 = pass === duration2(t2) && flag ? flag.t - t2.offset : pass;
    this.first = Math.max(0, centre3 - 2.6);
    this.last = Math.min(duration2(t2), centre3 + 2.35);
    this.film.seek(this.first);
    this.film.rate = 0.78;
    this.reel = new Reel(this.film);
    this.deck = void 0;
  }
  returnToResults() {
    const g = this.g;
    g.input.clear();
    g.input.drive = false;
    g.debug.clearWorld();
    g.touch.set(false);
    g.hud.clear();
    g.phase = "results";
    g.sound.cue("return");
    g.sound.pause(false);
    g.sound.stopMotors();
    // With a headset on the driver stays in the car: no film runs behind the result.
    if (!g.vr.active) this.highlight();
  }
  results = (initial2 = false) => {
    this.returnToResults();
    const g = this.g, w = this.w, a = this.award, c = g.player, b = c.timing, id = w.spec.id;
    const again = () => {
      if (a && isTour(id)) {
        if (id === "final2") {
          g.tour.brief("final1");
          return;
        }
        g.tour.enter(id);
      } else g.restart();
    };
    const next = () => {
      if (a && isTour(id)) g.tour.nextResult(id, a);
      else if (id === "drive") g.club();
      else g.offlineExit();
    };
    const choices = [
      button("next", next),
      button("againrace", again, void 0, t(id === "final2" && a ? "result.championship" : "result.rerun")),
      button("compare", () => g.compare.open(this.tape, this.results), void 0, t("result.compare")),
      button("replay", () => this.play(this.tape, this.results), void 0, t("result.watch")),
      button("photo", g.photo.atReplay, void 0, t("result.photo")),
      button("standings", () => this.standings(false), void 0, t("result.order")),
      ...a?.totals.length ? [button("points", () => this.standings(true), t("tour.podium"), t("result.team"))] : [],
      ...a?.portrait ? [button("portrait", () => g.photo.album.showPortrait(this.results), void 0, t("tour.photos"))] : [],
      button("club", g.club, void 0, t("menu.forclub"))
    ];
    const podium2 = t("result.place", { rank: b.rank, all: w.order.length });
    const sub = w.modified ? t("tools.practice") : t("event." + w.spec.id);
    const desc = a?.plate ? t("tour.crown") : a?.car ? t("result.prize", { car: window.L.proper(cars_default[a.car].name) }) : id === "final1" && a ? t("tour.saved") : a ? t("result.pay", { count: a.amount }) : id === "drive" ? g.profile.tour || g.profile.complete ? "" : t("result.toclub") : id === "custom" ? t("result.options") : t("tools.practice");
    const leading = b.rank === 1;
    const other = w.order[leading ? 1 : 0]?.timing.finish ?? -1;
    const gap = other >= 0 && b.finish >= 0 ? "+" + Math.abs(b.finish - other).toFixed(3) : "–";
    this.menu.open({ name: "results", title: podium2, sub, choices, back: g.club, defaultIndex: initial2 ? 0 : void 0, info: desc, custom: (p) => {
      const v = card(p, b.finish < 0 ? t("hud.practicelap") : formatTime(b.finish), t("result.time"));
      if (w.order.length > 1) labelled(v, t(leading ? "result.gap2" : "result.gap"), gap);
      labelled(v, t("race.fastest"), formatTime(b.best));
      if (b.penalty) labelled(v, t("hud.timepenalty"), "+" + b.penalty.toFixed(1) + " s");
      if (a) {
        labelled(v, t("tour.purse"), credits(a.amount), "#ffe0a3");
        if (a.overall) labelled(v, t("tour.total"), t("hud.place", { place: a.overall }));
      }
      div(v, "caption", t(b.clean ? "result.clean" : a ? "result.dirty" : "result.incident"));
    } });
  };
  standings(points, fromReplay = false) {
    if (fromReplay) this.returnToResults();
    const w = this.w;
    this.menu.open({ name: "order", defaultIndex: fromReplay ? 1 : 0, title: t(points ? "tour.podium" : "menu.standings"), sub: t("event." + w.spec.id), choices: [
      button("results", this.results),
      button("replay", () => this.play(this.tape, () => this.standings(points, true)))
    ], back: this.results, custom: (p) => leaderboard(p, w, points ? this.award?.totals : void 0) });
  }
  watch = async () => {
    const g = this.g;
    const request = await openMedia(g, this.archive ? Promise.resolve(this.archive) : g.store.read("replay"), "menu.replay", g.clubTable);
    if (!request) return;
    const tape = request.data;
    if (validTape(tape)) {
      this.archive = tape;
      this.play(tape, g.clubTable);
      return;
    }
    this.menu.open({ name: "replay", title: window.L.t("menu.replay"), back: g.clubTable, info: window.L.t("replay.nofootage"), choices: [
      button("drive", () => g.drive()),
      button("show", () => g.films.start("doors"), window.L.t("replay.showcase"))
    ] });
  };
  play(tape, back) {
    const g = this.g;
    this.film = new Playback(tape);
    this.resumeView = cameraModes[g.settings.view];
    this.back = back;
    this.mode = "auto";
    this.show();
  }
  show = (selected = 0) => {
    const g = this.g, f = this.film;
    this.reel = new Reel(f);
    this.sight = "";
    g.resetUI();
    g.phase = "replay";
    g.sound.cue(f.world.weather.rain > 0.115 ? "rain" : "race");
    g.view.rig.look = centre();
    g.view.rig.reset();
    this.controls(selected);
  };
  dismiss() {
    const g = this.g;
    this.reveal(true);
    g.sound.stopMotors();
    g.view.cameraMode = this.resumeView;
    g.view.rig.reset();
    this.deck = this.reel = this.film = void 0;
  }
  controls = (selected = 0) => {
    const g = this.g, f = this.film, w = f.world, menu = this.menu;
    const seek = (s) => {
      f.seek(s);
      f.playing = false;
      this.reel.reset();
      g.view.rig.reset();
      this.deck.update();
    };
    const toggle3 = () => {
      if (f.time >= duration2(f.tape)) {
        seek(0);
        f.playing = true;
      } else f.playing = !f.playing;
      this.deck.update();
    };
    const close = () => {
      this.dismiss();
      this.back();
    };
    const compare = () => {
      const i = menu.index;
      f.playing = false;
      void g.compare.open(f.tape, () => this.show(i));
    };
    const choices = [
      { ...button("run", toggle3, t("menu.replay")), value: () => t(f.playing ? "replay.pause" : "replay.start") },
      cycle("rate", t("replay.speed"), speeds, () => f.rate, (v) => f.rate = v, (v) => ["¼×", "½×", "1×", "2×"][speeds.indexOf(v)]),
      cycle("mode", t("menu.view"), cams, () => this.mode, (v) => {
        this.mode = v;
        g.view.rig.reset();
      }, (v) => t((v === "auto" || v === "track" ? "replay." : "camera.") + v)),
      cycle("driver", t("replay.driver"), w.cars.map((_, i) => i), () => f.focus, (i) => {
        f.focus = i;
        g.view.rig.reset();
        g.sound.stopMotors();
      }, (i) => driverName(w.cars[i])),
      button("previous", () => {
        f.previous();
        f.playing = true;
        this.reel.reset();
        g.view.rig.reset();
      }, t("replay.previous")),
      button("photo", g.photo.atReplay, void 0, t("result.photo")),
      button("compare", compare),
      button("hide", () => this.reveal(false), t("replay.hide")),
      button("leave", close)
    ];
    let repeated = 0, last = 0, dir3 = 0;
    menu.open({ name: "playback", title: t("menu.replay"), sub: t("event." + w.spec.id), back: close, defaultIndex: selected, action: (a) => {
      if (a === "hud" || a === "camera") {
        this.reveal(menu.hide);
        return true;
      }
      if (a === "joinkey") {
        toggle3();
        return true;
      }
      if (a === "left" || a === "right") {
        const step6 = a === "left" ? -1 : 1;
        const time = performance.now();
        repeated = step6 === dir3 && time - last < 516 ? repeated + 1 : 0;
        dir3 = step6;
        last = time;
        const jump = f.playing ? 1 : repeated > 23 ? 5 : repeated > 11 ? 1.25 : repeated > 2 ? 0.25 : 0.05;
        seek(f.time + step6 * jump);
        return true;
      }
      if (menu.hide) {
        if (a === "ok") toggle3();
        else if (a === "back" || a === "pause") this.reveal(true);
        return true;
      }
      if (a === "prev" || a === "next") {
        menu.focus(menu.index + (a === "prev" ? -1 : 1), true);
        return true;
      }
      return false;
    }, choices: choices.map((o) => ({ ...o, icon: transportIcon(o.key) })) });
    this.deck = new Timeline(menu, f, seek);
  };
  reveal(on) {
    this.showAgain?.abort();
    this.menu.hide = !on;
    this.menu.root.hidden = !on;
    if (!on) {
      this.showAgain = new AbortController();
      addEventListener("pointerdown", (e2) => {
        if (this.g.phase === "replay" && this.menu.hide) {
          e2.preventDefault();
          e2.stopImmediatePropagation();
          this.reveal(true);
        }
      }, { capture: true, once: true, signal: this.showAgain.signal });
    }
  }
  sight = "";
  /** Whether the picture is what it was a frame ago. */
  stands() {
    const f = this.film, was = this.sight;
    this.sight = [f.playing, f.time, f.focus, this.mode, this.menu.hide].join();
    return !f.playing && was === this.sight;
  }
  render(dt) {
    const g = this.g, f = this.film, reel = this.reel, w = f.world;
    const results = g.phase === "results";
    const before = f.time;
    f.advance(dt);
    if (results && f.time >= this.last) {
      f.seek(this.first);
      f.playing = true;
    }
    const take = reel.edit(this.mode, g.sound.active ? g.sound.player.pos : void 0, results ? [this.first, this.last] : void 0);
    if (this.take !== take) {
      this.take = take;
      g.view.rig.reset();
    }
    const shot = reel.shot(results ? "results" : this.menu.hide ? "clear" : "deck");
    g.view.feature(w, f.focus);
    g.view.cameraMode = take.view;
    g.view.road?.quay?.update(1);
    g.view.frame(w, 1, w.time, f.playing ? dt * f.rate : 0, { ...shot, motion: g.settings.shake ? 0 : 1 });
    if (!results) {
      if (!this.menu.hide) this.deck?.update();
      reel.audio(g.sound, take.view === "cockpit", before, take.view === "track" ? g.view.camera : void 0);
    }
  }
};


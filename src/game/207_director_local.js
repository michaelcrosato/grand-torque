// src/director/local.ts
var preset = ["shareTeam", "shareVs", "splitTeam", "splitVs"];
var localName = (id) => typeof id === "number" ? t("local.pad", { n: id + 1 }) : t("local." + id);
var localKey = (id) => typeof id === "number" ? "pad" + id : id;
var Local = class {
  constructor(g) {
    this.g = g;
  }
  g;
  yard = true;
  team = true;
  reverse = false;
  route = "coast";
  model = "sera";
  laps = 2;
  weather = "clear";
  light = "noon";
  seats = [];
  split;
  shared;
  active = false;
  touches = false;
  padIds = "";
  swapA = 0;
  swapB = 1;
  screen = "join";
  get menu() {
    return this.g.menu;
  }
  get input() {
    return this.g.input;
  }
  get capacity() {
    return this.yard ? 2 : 4;
  }
  get title() {
    return t("local." + preset[+!this.yard * 2 + +!this.team].toLowerCase());
  }
  get specRoute() {
    return this.yard ? "yard" : this.route;
  }
  get players() {
    return this.seats.length;
  }
  get idList() {
    return this.seats.map((s) => s.id);
  }
  get touch() {
    return this.seats.some((s) => String(s.id).startsWith("touch"));
  }
  get lobby() {
    return ["join", "replaceControls", "reassign"].includes(this.menu.name);
  }
  get ready() {
    return this.players >= 2 && this.seats.every((v) => v.ready && this.connected(v.id));
  }
  get onlinePads() {
    return this.input.pads.filter((p) => p && p.connected).map((p) => p.index);
  }
  connected(id) {
    return typeof id !== "number" || !!this.input.pads[id]?.connected;
  }
  available() {
    const list = ["keys1", "keys2", ...this.onlinePads];
    if (this.touches || this.input.device === "touch" || navigator.maxTouchPoints > 0) list.push("touch1", "touch2");
    return list;
  }
  rules(body) {
    const p = card(body, t(this.team ? "local.team" : "local.versus"), t("local.rules"));
    plot(p, course(this.specRoute, this.yard ? false : this.reverse));
    div(p, "cardCopy", t(this.yard ? "local.sharedinfo" : "local.tileinfo"));
    div(p, "cardCopy", t(this.team ? "local.teams" : "local.vs"));
    if (this.team) div(p, "cardCopy", t("local.draft"));
  }
  open = () => {
    const g = this.g;
    g.resetUI();
    g.phase = "club";
    g.view.garage.focus("routes");
    this.seats = [];
    this.touches = false;
    this.screen = "join";
    this.menu.open({
      name: "multi",
      back: g.title,
      sub: t("location.club"),
      choices: preset.map((id, i) => button(id, () => this.options(), t("local." + id.toLowerCase()), t(i < 2 ? "local.pair" : "local.max"))),
      focus: (i) => {
        this.yard = i < 2;
        this.team = i % 2 === 0;
        this.rules(this.menu.body);
      }
    });
  };
  options = () => {
    const g = this.g;
    g.resetUI();
    g.phase = "options";
    g.view.garage.focus("routes");
    const choices = [
      button("seats", () => this.join(), t("local.seats"), t(this.yard ? "local.pair" : "local.max"))
    ];
    if (!this.yard) choices.push(
      cycle("route", t("menu.route"), ["coast", "ridge"], () => this.route, (v) => this.route = v, (v) => t("course." + v)),
      cycle("direction", t("menu.direction"), [false, true], () => this.reverse, (v) => this.reverse = v, (v) => t(v ? "course.reverse" : "course.forward")),
      slider("laps", t("menu.laps"), 1, 8, 1, () => this.laps, (v) => this.laps = v),
      cycle("weather", t("menu.weather"), ["clear", "damp", "wet", "shower"], () => this.weather, (v) => this.weather = v, (v) => t("weather." + v)),
      cycle("time", t("menu.time"), times, () => this.light, (v) => this.light = v, (v) => t("light." + v)),
      cycle("car", t("menu.car"), models, () => this.model, (v) => this.model = v, (v) => window.L.proper(cars_default[v].name))
    );
    choices.push(button("assists", () => g.prefs.assists(this.options)));
    this.menu.open({
      name: "multirules",
      title: this.title,
      sub: t("menu.multi"),
      defaultIndex: 0,
      back: this.open,
      choices,
      focus: () => this.rules(this.menu.body)
    });
  };
  seatCard(parent) {
    const box12 = card(parent, t("local.joined", { n: this.players, limit: this.capacity }), this.title);
    box12.classList.add("joinSheet");
    for (let i = 0; i < this.capacity; i++) {
      const a = this.seats[i];
      const row2 = div(box12, "localRow" + (a ? "" : " empty"));
      const hue = seatColors[i];
      const p = span(row2, "seat", label(i));
      p.style.color = hue;
      span(row2, "device", a ? localName(a.id) : t("local.pending"));
      const ok = a?.ready && this.connected(a.id);
      const status = span(row2, "stamp", a ? ok ? t("local.ready") : t("local.confirm") : "");
      status.classList.toggle("confirmed", !!ok);
    }
    if (!this.ready) {
      const twice = !this.touches && this.input.device === "pad";
      div(box12, "cardCopy", t(this.active ? "local.choose" : this.touches ? "local.touch" : twice ? "local.twice" : "local.explain"));
      if (!this.active && !twice) div(box12, "localHint", t("local.select"));
    } else {
      div(box12, "cardCopy", t(this.team ? "local.teams" : "local.vs"));
      if (this.team) div(box12, "localHint", t("local.score", { count: this.players * 2 }));
    }
  }
  help(id) {
    if (typeof id === "number") return this.input.pads[id]?.wheel ? "" : t("local.helppad");
    if (id === "keys1") return t("local.help1");
    if (id === "keys2") return t("local.help2");
    return t(this.input.auto ? "local.helptouch" : "local.helpmanual");
  }
  join = (focus) => {
    this.close();
    const g = this.g;
    g.resetUI();
    g.phase = "options";
    g.view.garage.focus("lift");
    this.touches ||= this.input.device === "touch";
    this.screen = "join";
    const start2 = { ...button("start", this.start, t("local.start"), !this.ready ? t(this.players < 2 ? "local.need" : "local.readyall") : t(this.yard ? "local.sharedinfo" : "local.tileinfo")), disabled: !this.ready };
    const options = [];
    if (this.ready) options.push(start2);
    const devices = this.available();
    if (this.touches) devices.sort((a, b) => Number(String(b).startsWith("touch")) - Number(String(a).startsWith("touch")));
    for (const id of devices) {
      const i = this.idList.indexOf(id), a = this.seats[i];
      if (!a && this.players >= this.capacity) continue;
      const prefix = i < 0 ? "" : label(i) + "  ";
      const text2 = !a ? "claim" : a.ready ? "ready" : "confirm";
      options.push({ ...button(localKey(id), () => this.claim(id), prefix + localName(id), this.help(id)), ink: seatColors[i], tag: t("local." + text2) });
    }
    if (this.players >= 2) options.push(button("swap", () => this.swap(() => this.join()), t("local.swap")));
    if (this.players) options.push(button("remove", this.remove, t("local.remove")));
    if (!this.ready) options.push(start2);
    this.padIds = this.onlinePads.join(",");
    this.menu.open({
      name: "join",
      title: t("local.join"),
      sub: this.title,
      choices: options,
      back: this.options,
      custom: (p) => this.seatCard(p),
      defaultIndex: Math.max(0, options.findIndex((a) => a.key === (this.ready ? "start" : focus)))
    });
  };
  claim(id) {
    if (!this.connected(id)) return;
    const i = this.idList.indexOf(id);
    if (i >= 0) this.seats[i].ready = !this.seats[i].ready;
    else if (this.players < this.capacity) this.seats.push({ id, ready: false, mode: "chase" });
    else {
      this.g.notify(t("local.locked"));
      return;
    }
    this.join(localKey(id));
  }
  remove = () => {
    const back = () => this.join();
    this.menu.open({ name: "release", title: t("local.remove"), back, choices: this.seats.map((seat2, i) => button(localKey(seat2.id), () => this.menu.confirm(t("local.release", { n: i + 1 }), t("local.free"), () => {
      this.seats.splice(i, 1);
      back();
    }, this.remove), label(i) + "   " + localName(seat2.id))) });
  };
  swap = (back) => {
    const seats = this.seats;
    const choices = [];
    for (let i = 0; i < seats.length; i++) for (let j = i + 1; j < seats.length; j++) {
      choices.push(button("swap" + i + j, () => {
        ;
        [seats[i], seats[j]] = [seats[j], seats[i]];
        if (this.active) {
          this.input.seats = this.idList;
          this.input.clear();
        }
        back();
      }, t("local.exchange", { a: i + 1, b: j + 1 }), localName(seats[i].id) + "  /  " + localName(seats[j].id)));
    }
    this.menu.open({ name: "swap", title: t("local.swap"), defaultIndex: 0, choices, back, custom: (p) => this.seatCard(p) });
  };
  reassign = () => {
    this.screen = "rejoin";
    this.padIds = this.onlinePads.join(",");
    const missing = this.seats.findIndex((a) => !this.connected(a.id));
    if (missing >= 0) {
      this.replace(missing);
      return;
    }
    this.menu.open({
      name: "reassign",
      title: t("local.change"),
      back: this.g.pause,
      defaultIndex: 0,
      choices: [
        button("resume", this.g.resume),
        ...this.seats.map((s, i) => button(localKey(s.id), () => this.replace(i), label(i) + "   " + localName(s.id), this.help(s.id))),
        button("swap", () => this.swap(this.reassign), t("local.swap"))
      ],
      custom: (p) => this.seatCard(p)
    });
  };
  repair = -1;
  replace(i) {
    const g = this.g, s = this.seats[i];
    this.repair = i;
    const missing = !this.connected(s.id);
    const list = this.available().filter((v) => v === s.id || !this.idList.includes(v));
    this.menu.open({
      name: "replaceControls",
      title: t("local.seat", { n: i + 1 }),
      sub: missing ? t("local.unplug", { n: s.id + 1 }) : t("local.replace"),
      choices: [
        ...list.map((v) => button(localKey(v), () => this.install(v), localName(v), this.help(v))),
        button("leave", () => this.menu.confirm(t("menu.exit"), t("menu.lost"), this.leave, () => this.replace(i)), t("local.depart"))
      ],
      info: t("local.choose"),
      defaultIndex: Math.max(0, list.indexOf(s.id)),
      back: missing ? () => g.menu.confirm(t("menu.exit"), t("menu.lost"), this.leave, () => this.replace(i)) : this.reassign,
      custom: (p) => this.seatCard(p)
    });
  }
  install(id) {
    const j = this.idList.indexOf(id), i = this.repair;
    if (j >= 0 && j !== i || !this.connected(id)) return;
    this.seats[i].id = id;
    this.seats[i].ready = true;
    this.input.seats = this.idList;
    this.input.clear();
    this.reassign();
  }
  action(a, id, code2) {
    const name2 = this.menu.name;
    const join = a === "joinkey" ? "keys1" : a === "joinkey2" ? "keys2" : a === "ok" && id >= 0 ? id : void 0;
    if (name2 === "join" && join !== void 0) {
      const seat2 = this.seats.find((x) => x.id === join);
      if (!seat2 || !seat2.ready || typeof join === "string") {
        this.g.sound.effect("ui_confirm", 0.25);
        this.claim(join);
        return true;
      }
    }
    if (name2 === "replaceControls" && join !== void 0) {
      const j = this.idList.indexOf(join);
      if (j === this.repair || j < 0) {
        this.install(join);
        return true;
      }
    }
    if (!this.active || this.g.phase !== "live") return false;
    const which = id >= 0 ? id : code2 === "touch1" || code2 === "touch2" ? code2 : code2 === "End" ? "keys2" : "keys1", i = this.idList.indexOf(which);
    if (a === "camera") {
      if (i >= 0 && this.split) {
        this.split.rigs[i].cycle();
        this.seats[i].mode = this.split.rigs[i].mode;
      }
      return true;
    }
    if (a === "hud") return true;
    if (a === "ok" || a === "gearup") return true;
    return false;
  }
  poll() {
    if (!this.active && !this.lobby) return;
    const ids = this.onlinePads.join(",");
    if (this.lobby && ids !== this.padIds) {
      this.padIds = ids;
      if (this.menu.name === "join") {
        this.seats = this.seats.filter((s) => this.connected(s.id));
        this.join();
        return;
      }
      if (this.menu.name === "replaceControls") {
        this.replace(this.repair);
        return;
      }
      this.reassign();
      return;
    }
    if (this.active && this.g.phase === "live" && this.seats.some((a) => !this.connected(a.id))) {
      this.g.pause();
      this.reassign();
    }
  }
  start = () => {
    const g = this.g, team = this.team, yard = this.yard;
    if (!this.ready) {
      this.join();
      return;
    }
    this.close();
    this.active = true;
    const spec = event({
      id: "local",
      route: this.specRoute,
      reverse: !yard && this.reverse,
      model: yard ? "leto" : this.model,
      laps: yard ? 6 : this.laps,
      rule: team ? "team" : "versus",
      humans: this.players,
      light: yard ? "noon" : this.light,
      weather: yard ? "clear" : this.weather,
      start: "standing",
      stock: true
    });
    for (let i = 0; i < this.players; i++) {
      const e2 = spec.grid[i], id = this.seats[i].id;
      e2.name = "P" + (i + 1);
      e2.assists = { ...g.settings.assists };
      if (typeof id !== "number") e2.assists.auto = true;
    }
    // Nobody stops for tyres here, so everybody starts on the right ones.
    if (spec.weather === "wet" || spec.weather === "shower") for (const e2 of spec.grid) e2.setup.tyre = "wet";
    for (const rival of spec.grid.slice(this.players)) {
      if (yard) {
        rival.look.paint = rival.pair === 0 ? "#f0ede7" : "#e8b344";
        rival.look.stripe = 3;
      }
    }
    g.enter(spec, this.leave);
  };
  resume() {
    if (!this.active) return;
    const g = this.g;
    this.input.seats = this.idList;
    if (!this.split && !this.shared) {
      if (this.yard) this.shared = new Broadcast(g.view);
      else this.split = new SplitView(g.view, this.players, this.seats.map((s) => s.mode));
    }
    this.split?.rigs.forEach((r, i) => r.mode = this.seats[i].mode);
    this.controls();
  }
  controls() {
    this.g.touch.local(this.idList, this.yard);
  }
  read() {
    return this.seats.map((seat2, i) => this.input.read(i));
  }
  render(dt) {
    const g = this.g, w = g.world, v = g.view, h = g.hud, t2 = w.time;
    const playing = g.phase === "live" && !window.boot.noui;
    if (g.phase !== "localResult") g.debug.update(w, g.player, v, g.phase === "dev" ? "tools" : playing ? "local" : "off");
    // Labels follow the cars on the shared screen. Each player's own instruments go by the clock, as in a race alone.
    const paint = playing && (this.shared || h.due(g.count));
    if (paint) h.start();
    if (this.shared) {
      const poses = this.shared.draw(w, g.acc / DT, t2, this.touch);
      if (playing) this.shared.hud(w, h, poses, g.count, this.touch);
    }
    if (this.split) {
      this.split.draw(w, g.acc / DT, t2, dt, this.input, g.settings.shake ? 0 : 1);
      if (paint) for (let i = 0; i < this.players; i++) {
        const rig = this.split.rigs[i];
        const rect = { ...this.split.rects[i] };
        if (this.touch) {
          const inset = clamp(innerHeight * 0.095, 48, 104) + 1 + h.deckEdge;
          if (this.idList.includes("touch2") && rect.y + rect.h > innerHeight - 2) rect.h -= inset;
          if (this.idList.includes("touch1") && rect.y < 2) {
            rect.y += inset;
            rect.h -= inset;
          }
        }
        if (rect.y < 2) {
          rect.y += h.room.y;
          rect.h -= h.room.y;
        }
        h.show(w, w.cars[i], { count: g.count, minimal: true, inside: rig.mode === "cockpit", seat: i, local: true, tile: true, touch: false, pause: false }, g.settings, rect);
      }
    }
    if (g.playing) g.sound.update(w, this.seats.map((s, i) => i), this.split?.rigs.map((r) => r.mode === "cockpit") ?? false);
  }
  close() {
    if (!this.active) return;
    this.g.touch.clear();
    this.shared?.dispose();
    this.shared = void 0;
    this.split?.dispose();
    this.split = void 0;
    this.active = false;
    this.repair = -1;
    this.input.clear();
    this.input.seats = [];
  }
  leave = () => {
    this.close();
    this.join();
  };
  finish() {
    const g = this.g;
    g.phase = "localResult";
    g.debug.clearWorld();
    g.hud.clear();
    g.touch.clear();
    g.input.clear();
    g.input.drive = false;
    g.sound.stopMotors();
    g.sound.cue("return");
    g.sound.effect("ui_success", 0.52);
    this.result();
  }
  result = () => {
    const g = this.g, w = g.world, s = teamScore(w), top3 = w.order[0];
    const team = this.team, tied = !team && comparePlace(top3, w.order[1]) === 0;
    const title2 = team ? t(s.won ? "local.teamwin" : s.humans === s.rivals ? "local.tie" : "local.teamloss") : tied ? t("local.tie") : t("local.winner", { n: top3.entry.seat + 1 });
    this.menu.open({ name: "localResult", title: title2, sub: this.title, back: this.open, defaultIndex: 0, choices: [
      button("again", this.start, t("local.again")),
      button("swap", () => this.swap(this.result), t("local.swap")),
      button("seats", this.leave, t("local.change")),
      button("multi", this.open),
      button("title", g.title)
    ], custom: (p) => {
      const c = card(p, team ? t("local.scoreline", { a: s.humans, b: s.rivals }) : title2, t(team ? "local.standings" : "local.result"));
      for (const [i, d] of w.order.entries()) {
        const row2 = div(c, "localRow standingsRow");
        span(row2, "order", String(i + 1));
        const name2 = span(row2, "device", d.entry.seat >= 0 ? label(d.entry.seat) : driverName(d));
        if (d.entry.seat >= 0) name2.style.color = seatColors[d.entry.seat];
        span(row2, "numbers", d.timing.finish >= 0 ? formatTime(d.timing.finish) : t("local.dnf"));
        if (team) span(row2, "points", "+" + s.points[i]);
      }
    } });
  };
};


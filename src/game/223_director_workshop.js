// src/director/workshop.ts
var items = ["gears", "brakes", "aero"];
var Workshop = class {
  constructor(g) {
    this.g = g;
  }
  g;
  m = "leto";
  draft;
  section = 0;
  route = "coast";
  reverse = false;
  light = "morning";
  weather = "clear";
  gridOriginal;
  done = () => this.g.club();
  get p() {
    return this.g.profile;
  }
  get shed() {
    return this.g.view.garage;
  }
  get menu() {
    return this.g.menu;
  }
  get owned() {
    return models.filter((m) => this.p.cars[m].owned);
  }
  save() {
    this.g.store.save();
  }
  show(m, setup2) {
    this.g.phase = "garage";
    const c = this.p.cars[m];
    this.shed.mount({ ...entry(m, 0, 0), look: c.look, setup: setup2 || c.setup });
    this.shed.focus("car");
  }
  dealer = () => {
    const g = this.g, p = this.p;
    g.resetUI();
    const choices = models.map((m) => {
      const d = cars_default[m], a = p.cars[m];
      return { ...button(m, () => this.offer(m), window.L.proper(d.name)), ink: a.look.paint, tag: a.owned ? t("club.owned") : d.price ? credits(d.price) : t("tour.reward") };
    });
    this.menu.open({ name: "dealer", className: "showroom", back: g.clubLift, sub: credits(p.credits), choices, info: t("club.take"), focus: (i) => {
      this.show(models[i]);
      caption(this.menu.body, window.L.proper(cars_default[models[i]].name), specLine(models[i]));
    } });
  };
  offer = (m) => {
    this.g.resetUI();
    const p = this.p, car2 = p.cars[m], d = cars_default[m], g = this.g;
    this.show(m);
    const go = () => this.offer(m);
    const offer = car2.owned ? t("club.check") : d.price ? t("club.cost", { car: window.L.proper(d.name), amount: credits(d.price) }) : t("club.prize", { race: t("event." + (m === "sera" ? "quay" : m === "brina" ? "ridge" : "final2")) });
    const choices = [
      button("loan", () => {
        const spec = event({ id: "loan", model: m, assists: p.settings.assists, stock: true });
        g.enter(spec, go);
      }, void 0, t("club.nosave"))
    ];
    choices.push(button("inspect", () => g.studio.inspect(m, go)));
    if (!car2.owned && d.price) {
      choices.push(button("buy", () => {
        if (p.credits < d.price) {
          this.g.notify(t("club.toopoor", { amount: credits(d.price - p.credits) }));
          return;
        }
        this.menu.confirm(t("club.sale", { name: window.L.proper(d.name) }), offer, () => {
          if (buy(p, m, "car")) {
            p.selected = m;
            this.save();
            if (p.portrait) g.photo.album.camera.prepare(() => this.acquired(m, () => g.photo.album.showPortrait(go)));
            else this.acquired(m, go);
          } else go();
        }, go);
      }, void 0, p.credits < d.price ? t("club.toopoor", { amount: credits(d.price - p.credits) }) : offer));
    }
    if (car2.owned) choices.push(button("select", () => {
      this.choose(m);
      this.vehicle(m);
    }));
    choices.push(button("return", this.dealer));
    this.menu.open({
      name: "offer",
      className: "showroom",
      title: window.L.proper(d.name),
      sub: credits(p.credits),
      back: this.dealer,
      choices,
      info: offer,
      custom: (p2) => caption(p2, specLine(m), t("car." + m))
    });
  };
  choose(m) {
    if (!this.p.cars[m].owned) return;
    this.p.selected = m;
    this.g.forms.useCar(m);
    this.save();
  }
  acquired(m, back) {
    const g = this.g;
    g.resetUI();
    this.show(m);
    const msg = t("teo." + m);
    g.sound.effect("ui_success");
    g.sound.say(msg, true, "teo." + m);
    this.menu.open({
      name: "acquisition",
      title: window.L.proper(cars_default[m].name),
      className: "showroom",
      sub: t("club.acquired"),
      info: specLine(m),
      back,
      choices: [button("garage", () => this.vehicle(m)), button("setup", () => this.setup(m, back)), button("next", back)],
      custom: (p) => caption(p, window.L.proper("Teo"), msg)
    });
  }
  garage = () => {
    const g = this.g, p = this.p, owned = this.owned;
    g.resetUI();
    this.menu.open({
      name: "garage",
      className: "showroom",
      sub: credits(p.credits),
      back: g.clubLift,
      defaultIndex: owned.indexOf(p.selected),
      choices: [...owned.map((m) => ({ ...button(m, () => {
        this.choose(m);
        this.vehicle(m);
      }, window.L.proper(cars_default[m].name)), ink: p.cars[m].look.paint, tag: p.selected === m ? t("club.selected") : "" })), button("dealer", this.dealer), ...owned.length > 1 ? [button("fleet", () => g.tour.lineup(this.garage))] : [], ...g.school.n === 9 ? [button("certificate", () => g.school.medals(this.garage), t("school.award"))] : []],
      info: t("club.inbox", { owned: owned.length }),
      focus: (i) => {
        const m = owned[i] || p.selected;
        this.show(m);
        caption(this.menu.body, window.L.proper(cars_default[m].name), specLine(m));
      }
    });
  };
  vehicle = (m) => {
    this.g.resetUI();
    const g = this.g, d = cars_default[m], p = this.p, a = p.cars[m], back = () => this.vehicle(m);
    this.show(m);
    this.menu.open({
      name: "vehicle",
      title: window.L.proper(d.name),
      sub: t("menu.garage"),
      back: this.garage,
      className: "showroom",
      info: specLine(m),
      choices: [
        button("inspect", () => g.studio.inspect(m)),
        button("finishshop", () => g.studio.change(m)),
        button("photo", () => g.photo.start(this.shed.car.e, back)),
        button("clubcard", () => this.record(m), t("club.card")),
        button("setup", () => this.setup(m, back)),
        button("practice", () => g.enter(event({ id: "practice", model: m, setup: a.setup, look: a.look, assists: p.settings.assists }), back)),
        button("tour", () => g.tour.open())
      ],
      custom: (v) => caption(v, credits(p.credits), t("car." + m))
    });
  };
  record(m) {
    this.show(m);
    this.shed.focus("profile");
    const a = this.p.cars[m], d = cars_default[m], back = () => this.record(m);
    const choices = [
      ...a.last ? [button("history", () => this.lastRace(m), t("club.lastgrid"))] : [],
      button("curves", () => powerChart(this.menu, m, a.setup, back), t("club.graph")),
      button("setup", () => this.setup(m, back)),
      button("garage", this.garage)
    ];
    this.menu.open({
      name: "plaque",
      title: window.L.proper(d.name),
      sub: t("club.card"),
      back: () => this.vehicle(m),
      choices,
      info: t("car." + m),
      custom: (p) => {
        const c = div(p, "slate plate");
        const head = div(c, "plateHead");
        span(head, "chassis", t("club.serial", { n: models.indexOf(m) + 1 }));
        span(head, "code", d.drive + " · " + d.engine);
        const grid7 = div(c, "plateGrid");
        const cell = (label2, value) => {
          const u = div(grid7, "plateValue");
          span(u, "topic", label2);
          span(u, "measure", value);
        };
        cell(t("club.bhp"), d.power + " kW");
        cell(t("club.mass"), d.mass + " kg");
        cell(t("club.peak"), d.peak + " N·m");
        cell(t("club.km"), a.mileage.toLocaleString(lang, { maximumFractionDigits: 2 }) + " km");
        cell(t("club.races"), String(a.starts));
        cell(t("club.win"), String(a.wins));
        labelled(c, t("club.last"), a.lastPlace ? t("hud.place", { place: a.lastPlace }) : "—");
        const s = a.last?.starting ?? a.setup;
        labelled(c, t(a.last ? "club.lastcar" : "menu.setup"), t("setup.data", { final: s.final.toFixed(2), bias: Math.round(s.bias * 100), tyre: t("tyre." + s.tyre) }));
      }
    });
  }
  lastRace(m) {
    const a = this.p.cars[m], last = a.last;
    if (!last) return this.record(m);
    const s = last.starting, back = () => this.record(m);
    this.menu.open({
      name: "tourpage",
      title: t("event." + last.id),
      sub: window.L.proper(cars_default[m].name),
      back,
      choices: [button("reuse", () => {
        this.environment(last.id);
        this.m = m;
        this.draft = { ...s };
        this.done = () => this.lastRace(m);
        this.adjust();
      }, t("setup.use"), t("club.nochange")), button("back", back)],
      custom: (p) => {
        const c = card(p, t("hud.place", { place: a.lastPlace }), t("club.lastgrid"));
        labelled(c, t("result.time"), formatTime(last.time));
        if (last.best) labelled(c, t("race.fastest"), formatTime(last.best));
        labelled(c, t(last.clean ? "result.clean" : "result.dirty"), credits(last.earned), last.clean ? "#7cedcf" : "");
        div(c, "caption ruling", t("club.lastcar"));
        labelled(c, t("setup.final"), s.final.toFixed(2));
        labelled(c, t("setup.bias"), Math.round(s.bias * 100) + "%");
        labelled(c, t("club.fitted"), parts2(s));
        labelled(c, t("club.atstart"), t("tyre." + s.tyre));
        labelled(c, t("club.atfinish"), t("tyre." + last.finish));
      }
    });
  }
  forGrid(back) {
    const f = this.g.forms, o = f.active;
    this.m = o.model;
    this.done = back;
    this.route = o.route;
    this.reverse = !!o.reverse;
    this.light = o.light;
    this.weather = o.weather;
    this.section = o.id === "practice" ? f.section : 0;
    this.gridOriginal = { ...f.gridSetup(this.p.cars[this.m].setup) };
    this.draft = { ...this.gridOriginal };
    this.adjust();
  }
  environment(id) {
    this.gridOriginal = void 0;
    const e2 = events_default[id];
    this.route = e2.route;
    this.reverse = e2.reverse;
    this.light = e2.time;
    this.weather = e2.weather;
  }
  get test() {
    return { model: this.m, course: this.route, reverse: this.reverse, section: this.section, weather: this.weather, light: this.light, assists: this.p.settings.assists };
  }
  practiceActions() {
    const g = this.g, a = g.notebook.active;
    if (!a || g.world.spec.id !== "practice") return [];
    const choices = [button("sectorbook", () => this.splits(a, g.pause, true), t("sector.times"))];
    if (g.offlineExit === this.adjust) choices.push(button("testing", this.adjust, t("sector.service")));
    return choices;
  }
  splits(a, back, live = false) {
    const g = this.g, v = a.test;
    const choices = [button("back", back)];
    if (live) {
      choices.unshift(button("again", g.restart, t("sector.retry")));
      if (this.g.offlineExit === this.adjust) choices.unshift(button("testing", this.adjust, t("sector.service")));
    } else choices.unshift(button("try", this.try, t("sector.drive")));
    const info2 = !a.result && !a.adjusted ? "noresult" : a.valid ? "session" : a.adjusted ? "changed" : "notvalid";
    this.menu.open({
      name: "sectorbook",
      className: "tourpage",
      title: t("hud.sector", { n: v.section + 1 }),
      sub: window.L.proper(cars_default[v.model].name),
      info: t("sector." + info2),
      choices,
      back,
      defaultIndex: 0,
      custom: (p) => sectorCard(p, a)
    });
  }
  setup = (m = this.p.selected, back = this.g.clubLift, id = "drive") => {
    this.environment(id);
    this.m = m;
    this.draft = { ...this.p.cars[m].setup };
    this.done = back;
    this.adjust();
  };
  adjust = () => {
    const g = this.g, m = this.m, p = this.p, car2 = p.cars[m], v = this.draft;
    g.resetUI();
    this.show(m, v);
    const original2 = stock(m), temp = this.gridOriginal;
    const apply2 = () => {
      if (temp) g.forms.fit(v);
      else {
        car2.setup = { ...v };
        if (p.selected === m) g.forms.useCar(m);
        this.save();
      }
      g.notify(t(temp ? "grid.ready" : "menu.saved"));
      this.done();
    };
    const cancel = () => JSON.stringify(v) !== JSON.stringify(temp ?? car2.setup) ? this.menu.confirm(t("setup.discard"), t(temp ? "grid.unchanged" : "setup.note"), this.done, this.adjust) : this.done();
    const choices = [
      button("accept", apply2, temp ? t("grid.fit") : void 0, temp ? t("grid.info") : void 0),
      slider("final", t("setup.final"), 2.4, 5.8, 0.01, () => v.final, (x) => v.final = x, "", original2.final),
      slider("bias", t("setup.bias"), 0.45, 0.75, 0.01, () => v.bias, (x) => v.bias = x, "%", original2.bias),
      cycle("tyre", t("setup.tyre"), tyreNames, () => v.tyre, (x) => {
        v.tyre = x;
        this.show(m, v);
      }, (x) => t("tyre." + x), t("setup.tyreinfo")),
      ...temp ? [] : [button("parts", this.parts, t("setup.buy"), credits(p.credits))],
      ...items.filter((k) => car2.parts[k]).map((k) => toggle(k, t("setup." + k), () => v[k], (x) => {
        v[k] = x;
        this.show(m, v);
      }, t("setup." + { gears: "gear", brakes: "brake", aero: "aero" }[k] + "info"))),
      cycle("route", t("menu.route"), ["coast", "ridge"], () => this.route, (x) => this.route = x, (x) => t("course." + x), t("sector.advice")),
      cycle("direction", t("menu.direction"), [false, true], () => this.reverse, (x) => this.reverse = x, (x) => t(x ? "course.reverse" : "course.forward"), t("sector.advice")),
      cycle("time", t("menu.time"), times, () => this.light, (x) => this.light = x, (x) => t("light." + x), t("sector.advice")),
      cycle("weather", t("menu.weather"), ["clear", "damp", "wet", "shower"], () => this.weather, (x) => this.weather = x, (x) => t("weather." + x)),
      { ...button("try", this.try, t("setup.try"), t("sector.check")), adjust: (n) => this.section = mod(this.section + n, 3), value: () => t("menu.sector", { n: this.section + 1 }) },
      button("sectorbook", () => {
        const attempt = g.notebook.find(this.test);
        this.splits(attempt || { test: this.test, begin: 0, end: 0, valid: true, adjusted: false }, this.adjust);
      }, t("sector.times"), () => t(g.notebook.find(this.test) ? "sector.session" : "sector.noresult")),
      ...[0, 1].filter((i) => !temp || car2.slots[i]).map((i) => ({ ...button("slot" + i, () => this.slot(i), t("setup.slot", { n: i + 1 })), tag: car2.slots[i] ? t("menu.saved") : t("setup.empty") })),
      ...temp && car2.owned ? [button("stored", () => {
        this.draft = { ...car2.setup };
        this.adjust();
      }, t("grid.garage"), t("grid.load"))] : [],
      button("stockreset", () => this.menu.confirm(t("setup.stock"), t(temp ? "grid.unchanged" : "setup.retain"), () => {
        this.draft = stock(m);
        this.adjust();
      }, this.adjust)),
      button("cancel", cancel)
    ];
    choices[1].detail = t("setup.finalinfo");
    choices[2].detail = t("setup.biasinfo");
    this.menu.open({ name: "setup", title: t(temp ? "grid.setup" : "menu.setup"), sub: window.L.proper(cars_default[m].name), choices, back: cancel, focus: (_, opt) => {
      if (["try", "route", "time", "direction", "sectorbook"].includes(opt.key)) {
        conditions(this.menu.body, this.test, g.notebook.find(this.test));
      } else gearing(this.menu.body, m, v, this.weather);
    } });
  };
  try = () => {
    const g = this.g, m = this.m, a = this.p.cars[m];
    const { route, reverse, light: light4 } = this;
    const startS = this.section ? course(route, reverse).sections[this.section - 1] : 0;
    const spec = event({ id: "practice", model: m, route, reverse, startS, light: light4, setup: this.draft, look: a.look, weather: this.weather, assists: this.p.settings.assists });
    g.enter(spec, this.adjust);
  };
  slot = (i) => {
    const a = this.p.cars[this.m], v = a.slots[i];
    const save = () => {
      a.slots[i] = { ...this.draft };
      this.save();
      this.g.notify(t("menu.saved"));
      this.adjust();
    };
    const note = v ? t("setup.data", { final: v.final.toFixed(2), bias: Math.round(v.bias * 100), tyre: t("tyre." + v.tyre) }) : t("setup.empty");
    this.menu.open({
      name: "slot",
      title: t("setup.slot", { n: i + 1 }),
      sub: window.L.proper(cars_default[this.m].name),
      info: note,
      back: this.adjust,
      choices: [
        ...v ? [button("load", () => {
          this.draft = { ...v };
          this.adjust();
        }, t("setup.use"))] : [],
        ...this.gridOriginal ? [] : [button("save", () => v ? this.menu.confirm(t("setup.write"), note, save, () => this.slot(i)) : save(), t("setup.keep"))]
      ],
      custom: (p) => gearing(p, this.m, v || this.draft, this.weather)
    });
  };
  parts = () => {
    const p = this.p, m = this.m, a = p.cars[m], d = cars_default[m], g = this.g;
    this.show(m, this.draft);
    const choices = items.map((item, i) => {
      const price = conditions_default.prizes[item], label2 = t("setup." + item);
      const purchase = () => {
        if (a.parts[item]) {
          this.draft[item] = !this.draft[item];
          this.show(m, this.draft);
          return;
        }
        if (price > p.credits) {
          g.notify(t("club.toopoor", { amount: credits(price - p.credits) }));
          return;
        }
        this.menu.confirm(t("setup.install", { part: label2 }), t("setup.price", { amount: credits(price), car: window.L.proper(d.name) }), () => {
          if (buy(p, m, item)) {
            this.draft[item] = true;
            if (p.selected === m) g.forms.useCar(m);
            this.save();
            g.sound.effect("ui_purchase", 0.42);
          }
          this.parts();
        }, this.parts);
      };
      const detail = t("setup." + ["gear", "brake", "aero"][i] + "info");
      return { ...button(item, purchase, label2, detail), value: () => a.parts[item] ? t(this.draft[item] ? "setup.bought" : "club.owned") : credits(price) };
    });
    choices.push(button("return", this.adjust, t("setup.return")));
    this.menu.open({ name: "parts", title: window.L.proper(d.name), sub: credits(p.credits), choices, back: this.adjust, focus: () => gearing(this.menu.body, m, this.draft, this.weather) });
  };
};


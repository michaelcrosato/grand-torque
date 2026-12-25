// src/director/tour.ts
var Tour = class {
  constructor(g) {
    this.g = g;
  }
  g;
  get p() {
    return this.g.profile;
  }
  get menu() {
    return this.g.menu;
  }
  get next() {
    const p = this.p;
    return p.active && isTour(p.active.id) ? p.active.id : p.points.length ? "final2" : stages[Math.min(p.tour, 2)];
  }
  get index() {
    return stages.indexOf(this.next);
  }
  open = () => {
    const g = this.g, p = this.p;
    g.resetUI();
    g.phase = "club";
    g.view.garage.focus("routes");
    const choices = stages.map((id, i) => {
      const locked = p.tour < i || id === "final2" && !p.points.length;
      const now = p.active?.id === id;
      const mark = now ? t("tour.active") : p.tour > i ? t("tour.replay") : i === this.index ? t("tour.next") : "";
      const desc = locked ? t("tour.unlock", { event: t("event." + stages[i - 1]) }) : () => t("tour." + id);
      return { ...button(id, () => this.brief(id), t("event." + id), desc), tag: mark, disabled: locked };
    });
    if (p.season.length) choices.push(button("season", this.record));
    this.menu.open({
      name: "tour",
      choices,
      sub: credits(p.credits),
      defaultIndex: Math.min(3, this.index),
      back: g.clubRoutes,
      focus: (i) => {
        const id = stages[i];
        if (id) this.describe(this.menu.body, id);
        else this.history(this.menu.body);
      }
    });
  };
  describe(p, id) {
    const e2 = events_default[id], info2 = course(e2.route, e2.reverse);
    const c = card(p, t("club.route", { route: t("course." + e2.route), direction: t(e2.reverse ? "course.reverse" : "course.forward") }), new Intl.ListFormat(lang, { type: "unit", style: "short" }).format([t("tour.laps", { count: e2.laps }), t("tour.cars", { count: e2.grid })]));
    plot(c, info2);
    labelled(c, t("menu.car"), window.L.proper(cars_default[stageCar(this.p, id)].name));
    labelled(c, t("menu.start"), t("start." + e2.start));
    labelled(c, t("light." + e2.time), t("weather." + e2.weather));
    const prize = e2.prize ?? "vela";
    if (this.p.cars[prize].owned) return;
    if (e2.prize) labelled(c, t("tour.reward"), window.L.proper(cars_default[prize].name), "#ffcf91");
    else div(c, "cardCopy", t("tour.complete"));
  }
  brief = (id) => {
    const g = this.g, p = this.p, e2 = events_default[id], m = stageCar(p, id), desc = () => t("tour." + id);
    const back = () => this.brief(id), w = g.workshop;
    g.resetUI();
    g.phase = "club";
    g.likely = { race: () => {
      const m2 = stageCar(p, id), { look, setup: setup2 } = p.cars[m2];
      return p.active?.id === id ? p.active : event({ id, model: m2, look, setup: setup2 });
    } };
    g.view.garage.focus("routes");
    const choices = [
      button("entry", () => this.enter(id), void 0, desc),
      button("setup", () => w.setup(stageCar(p, id), back, id)),
      button("assists", () => g.prefs.assists(back))
    ];
    if (id === "final1") {
      choices.splice(1, 0, cycle("car", t("menu.car"), w.owned, () => p.selected, (m2) => {
        p.selected = m2;
        g.store.save();
      }, (m2) => window.L.proper(cars_default[m2].name), t("tour.lock")));
    }
    if (p.points.length && id === "final2") choices.push(button("standings", () => this.points(back), void 0, t("tour.saved")));
    const info2 = id === "final2" || id === "final1" ? t("tour.service") : t("tour.bonus");
    this.menu.open({ name: "tourbrief", title: t("event." + id), defaultIndex: 0, choices, info: info2, sub: t("tour.progress", { n: stages.indexOf(id) + 1 }), back: this.open, focus: () => this.describe(this.menu.body, id) });
  };
  enter = (id) => {
    const g = this.g, p = this.p;
    // Another tab may have got further meanwhile: then the race this menu leads to isn't open any more.
    if (stages.indexOf(id) > p.tour || id === "final2" && !p.points.length) return this.open();
    const start2 = () => {
      if (id === "final1") p.points = [];
      const spec = enroll(g.store, id);
      const e2 = spec.grid[0], m = stageCar(p, id);
      if (id === "final1" || !p.points.length) p.activeModel = m;
      e2.model = m;
      e2.assists = { ...p.settings.assists };
      e2.look = { ...p.cars[m].look };
      e2.setup = { ...p.cars[m].setup };
      p.active = structuredClone(spec);
      g.store.racing = spec.token;
      g.store.save();
      g.enter(spec, () => this.brief(id));
    };
    if (p.points.length && id === "final1") this.menu.confirm(t("tour.reenter"), t("tour.replace"), start2, () => this.brief(id));
    else if (p.active && p.active.id !== id) this.menu.confirm(t("tour.check"), t("tour.lost"), start2, () => this.brief(id));
    else start2();
  };
  history(p) {
    const pr = this.p;
    const c = card(p, t("menu.season"), t("club.inbox", { owned: this.g.workshop.owned.length }));
    if (pr.plate) div(c, "engraving", t("tour.plate"));
    for (const r of pr.season.slice().reverse()) {
      const row2 = labelled(c, t("event." + r.id) + " · " + window.L.proper(cars_default[r.model].name), t("hud.place", { place: r.place }));
      span(row2, "measure", formatTime(r.time));
    }
  }
  lineup = (back = this.record) => {
    const g = this.g, p = this.p, s = g.view.garage;
    g.resetUI();
    g.phase = "garage";
    const list = formation.filter((m) => p.cars[m].owned);
    const entries = list.map((m, i) => {
      const v = p.cars[m];
      return { ...entry(m, i, 0), look: v.look, setup: v.setup };
    });
    s.lineup(entries);
    const title2 = p.complete ? t("season.label") : t("menu.fleet");
    const info2 = p.portrait ? t("tour.photos") : p.complete ? t("season.earned") : t("tour.complete");
    const reveal = () => {
      if (!this.menu.root.classList.contains("noGuides")) return false;
      this.menu.root.classList.remove("noGuides");
      return true;
    };
    const toggle3 = () => this.menu.root.classList.toggle("noGuides");
    const show = (at3 = 0) => {
      g.phase = "garage";
      this.menu.open({
        name: "parade",
        className: "salon",
        sub: t("season.ribbon", { n: list.length }),
        title: title2,
        info: info2,
        back,
        defaultIndex: at3,
        action: (a) => {
          if (a === "hud") {
            toggle3();
            return true;
          }
          if (reveal()) return true;
          if (a === "left" || a === "right") {
            this.menu.focus(this.menu.index + (a === "right" ? 1 : -1), true);
            return true;
          }
          return false;
        },
        choices: [
          button("next", back),
          ...p.portrait ? [button("portrait", () => g.photo.album.showPortrait(() => show(1)))] : [],
          button("hide", toggle3, t("season.control"))
        ]
      });
      this.menu.root.onpointerdown = () => {
        if (this.menu.name === "parade" && reveal()) g.idle = performance.now();
      };
    };
    show();
  };
  record = () => {
    const g = this.g, p = this.p;
    g.resetUI();
    g.phase = "club";
    g.view.garage.focus("routes");
    this.menu.open({
      name: "season",
      sub: t("club.ferry"),
      title: p.complete ? t("tour.done") : t("menu.season"),
      back: this.open,
      info: p.plate ? t("tour.crown") : credits(p.credits),
      choices: [button("tour", this.open), button("fleet", () => this.lineup()), button("garage", g.workshop.garage), button("club", g.club)],
      custom: (p2) => this.history(p2)
    });
  };
  points = (back) => {
    const p = this.p;
    this.menu.open({
      name: "standings",
      sub: t("tour.heat", { n: 1 }),
      back,
      choices: [button("next", back)],
      info: t("tour.saved"),
      custom: (v) => {
        const c = card(v, t("tour.podium"));
        const e2 = event({ id: "final1", model: p.activeModel });
        for (const j of p.points.map((_, i) => i).sort((a, b) => p.points[b] - p.points[a])) labelled(c, window.L.proper(e2.grid[j].name) || t("hud.you"), String(p.points[j]), j === 0 ? "#ffb78b" : "");
      }
    });
  };
  nextResult = (id, award) => {
    const g = this.g;
    const go = () => {
      if (id === "final2") this.lineup();
      else this.brief(stages[stages.indexOf(id) + 1]);
    };
    if (award.car) g.workshop.acquired(award.car, go);
    else go();
  };
};


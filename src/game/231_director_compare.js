// src/director/compare.ts
var Compare = class {
  constructor(g) {
    this.g = g;
    addEventListener("resize", () => {
      if (g.menu.name === "compare") requestAnimationFrame(() => {
        if (g.menu.name === "compare") this.repaint();
      });
    });
  }
  g;
  s = 0;
  left = 0;
  right = 1;
  zoom = "lap";
  chart;
  choices = [];
  pilots = 0;
  liveTrial = false;
  spec;
  track;
  back;
  get sector() {
    return +(this.s >= this.track.sections[0]) + +(this.s >= this.track.sections[1]);
  }
  start = (practice) => {
    const g = this.g, r = this.track, e2 = this.spec.grid[0];
    if (!practice && this.liveTrial) {
      if (g.review.film) g.review.dismiss();
      g.resume();
      return;
    }
    const id = practice ? "practice" : "trial", section2 = practice ? this.sector : 0;
    const config = { model: e2.model, route: r.id, reverse: r.dir < 0, weather: this.spec.weather, light: this.spec.light, stock: this.spec.stock };
    const q2 = event({ id, ...config, startS: section2 > 0 ? r.sections[section2 - 1] : 0, setup: e2.setup, look: e2.look, assists: e2.assists });
    const enter = () => g.enter(q2, () => {
      g.config = { id, ...config };
      if (!config.stock) g.forms.fit(e2.setup);
      if (practice) g.section = section2;
      g.options(id);
    }, !practice && this.pilots === 1 ? this.selected.trace : void 0);
    if (this.liveTrial && practice) g.menu.confirm(t("lap.confirm"), t("lap.return"), enter, this.show);
    else enter();
  };
  async open(tape, back) {
    const g = this.g, w = g.world, menu = g.menu;
    if (g.furnish(() => this.open(tape, back))) return;
    const spec = this.spec = tape.spec, r = this.track = course(spec.route, spec.reverse);
    this.back = back;
    const { user, matches } = choicesFor(tape, r.L);
    const items2 = user.map((trace) => ({ trace, name: t("lap.yourlap", { n: trace.lap + 1 }) }));
    this.pilots = items2.length;
    const include = (trace, name2) => {
      if (trace && trace.distance === r.L && trace.tape.spec.grid[trace.id].model === spec.grid[0].model && // Sealing a lap or moving the replay window retains its timing
      // entry. Equal times on two separate drives are still two laps.
      !items2.some((a) => a.trace.tape.laps[a.trace.id][a.trace.lap] === trace.tape.laps[trace.id][trace.lap])) items2.push({ trace, name: name2 });
    };
    const token = ++g.token, context = menu.panel;
    this.liveTrial = w.spec.rule === "trial" && tape === g.review.rec?.tape;
    if (this.liveTrial) {
      await g.trial.loading;
      if (token !== g.token || context !== menu.panel) return;
      const race2 = g.trial.baseline;
      if (race2) include(race2, t("lap.race", { n: race2.lap + 1 }));
      include(g.trial.current, t(g.trial.target === "factory" ? "lap.factory" : "lap.saved"));
      include(g.trial.best, t("lap.saved"));
      include(g.trial.prior, t("lap.prior"));
      include(g.trial.factory, t("lap.factory"));
    }
    if (!this.liveTrial && items2.length < 2 && this.pilots) {
      const keys = [trialKey(spec), stockKey(spec)];
      for (const key2 of new Set(keys)) {
        const trace = await g.store.read(key2);
        if (token !== g.token || context !== menu.panel) return;
        if (validTrace(trace) && trace.id === 0 && trace.tape.spec.rule === "trial" && trialKey(trace.tape.spec) === key2) include(trace, t(key2 === keys[0] ? "lap.saved" : "lap.factory"));
      }
    }
    for (const trace of matches) {
      const e2 = tape.spec.grid[trace.id];
      include(trace, t("lap.driver", { driver: (e2.driver >= 0 ? window.L.proper(e2.name) : e2.name) || String(e2.look.number), n: trace.lap + 1 }));
    }
    this.choices = items2;
    this.zoom = "lap";
    this.left = 0;
    this.right = 1;
    this.chart = void 0;
    this.s = Math.round(r.bends.find((v) => v.s > 240)?.s ?? r.L * 0.26);
    g.resetUI();
    g.phase = "garage";
    g.view.garage.focus("table");
    this.show();
  }
  get selected() {
    return this.choices[this.left];
  }
  get reference() {
    return this.choices[this.right];
  }
  repaint() {
    if (!this.chart || !this.reference || !this.selected) return;
    const a = this.selected, b = this.reference;
    a.data ??= new Samples(a.trace);
    b.data ??= new Samples(b.trace);
    this.chart.draw(this.s, a.data, b.data, [a.name, b.name], this.zoom);
  }
  show = () => {
    const g = this.g, r = this.track, a = this.choices;
    const sub = t("course." + r.id) + "  ·  " + t(r.dir < 0 ? "course.reverse" : "course.forward");
    if (!this.pilots || a.length < 2) {
      const proceed = this.pilots ? t("lap.newlap") : t("lap.noresult");
      g.menu.open({
        name: "needLap",
        title: t("menu.compare"),
        sub,
        info: t("lap.compare"),
        back: this.back,
        choices: [button("record", () => this.start(false), t("lap.before")), button("return", this.back)],
        custom: (p) => caption(p, proceed, this.selected ? formatTime(this.selected.trace.time) : t("lap.track"))
      });
      return;
    }
    const read2 = (i) => a[i].name;
    const distance4 = slider("metres", t("lap.here"), 0, r.L, 1, () => this.s, (s) => {
      this.s = s;
    }, "m");
    distance4.value = () => t("lap.distance", { n: Math.round(this.s) });
    distance4.adjust = (step6) => this.s = clamp(this.s + step6 * (this.zoom === "detail" ? 1 : 5), 0, r.L);
    const moves = [
      distance4,
      cycle(
        "range",
        t("lap.graph"),
        zoomLevels,
        () => this.zoom,
        (v) => this.zoom = v,
        (v) => v === "detail" ? t("lap.distance", { n: 200 }) : v === "sector" ? t("hud.sector", { n: this.sector + 1 }) : t("lap.full")
      ),
      ...this.pilots > 1 ? [cycle("source", t("lap.set"), a.slice(0, this.pilots).map((_, i) => i), () => this.left, (v) => {
        if (this.right === v) this.right = this.left;
        this.left = v;
      }, read2)] : [],
      {
        ...button("reference", () => {
          this.right = mod(this.right + 1, a.length);
          if (this.left === this.right) this.right = mod(this.right + 1, a.length);
        }, t("lap.reference")),
        value: () => read2(this.right),
        adjust: (step6) => {
          this.right = mod(this.right + step6, a.length);
          if (this.left === this.right) this.right = mod(this.right + step6, a.length);
        }
      },
      { ...button("sector", () => this.start(true), t("menu.practice")), value: () => t("hud.sector", { n: this.sector + 1 }) },
      button("return", this.back)
    ];
    g.menu.open({
      name: "compare",
      title: t("menu.compare"),
      sub,
      choices: moves,
      back: this.back,
      defaultIndex: 0,
      info: t("lap.compareto") + "  ·  " + t("lap.here"),
      tab: (n) => {
        const i = mod(this.sector + n, 3);
        this.s = i === 0 ? 0 : r.sections[i - 1];
        g.menu.refresh();
      },
      custom: (p) => {
        this.chart = new TimingChart(p, r, (s) => {
          this.s = s;
          g.menu.refresh();
        });
      },
      focus: () => this.repaint()
    });
  };
};


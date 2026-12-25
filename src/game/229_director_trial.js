// src/director/trial.ts
var targets = ["setup", "factory", "none"];
function stockKey(spec) {
  const test = structuredClone(spec);
  test.grid[0].setup = stock(test.grid[0].model);
  return trialKey(test);
}
var Trial = class {
  constructor(g) {
    this.g = g;
  }
  g;
  get target() {
    return this.g.forms.target;
  }
  set target(v) {
    this.g.forms.target = v;
  }
  show = true;
  best;
  factory;
  prior;
  last;
  /** The sectors of the ghost that `last` was driven against. */
  rival;
  // A result can seed a comparison, but is never a time-trial best or a ghost.
  baseline;
  loading;
  ghost;
  lapNo = 0;
  keys = ["", ""];
  entered = 0;
  changed = 0;
  get p() {
    return this.g.profile;
  }
  get w() {
    return this.g.world;
  }
  get current() {
    return this.target === "factory" ? this.factory : this.best;
  }
  get choices() {
    return [
      cycle("target", t("lap.target"), targets, () => this.target, (v) => {
        this.target = v;
        this.use();
      }, (v) => t("lap." + v), t("lap.rule")),
      button("times", this.table, t("lap.times")),
      button("compare", () => this.g.compare.open(this.g.review.rec.tape, this.g.pause)),
      ...this.g.review.rec?.tape.length > 1 ? [button("replay", () => this.g.review.play(this.g.review.rec.tape, this.g.pause))] : []
    ];
  }
  begin(baseline) {
    const g = this.g, w = this.w;
    g.view.clearPacer();
    this.ghost = this.last = this.rival = this.best = this.prior = this.factory = void 0;
    g.hud.timing = void 0;
    this.baseline = void 0;
    this.loading = void 0;
    this.lapNo = 0;
    this.changed = -1;
    this.show = true;
    if (w.spec.rule !== "trial" || w.spec.online) return;
    const first = trialKey(w.spec), second = stockKey(w.spec);
    this.keys = [first, second];
    const prior = this.p.trials[first];
    if (baseline && trialKey(baseline.tape.spec) === first) this.baseline = baseline;
    if (prior) g.player.timing.best = prior;
    this.entered = performance.now();
    this.use();
    const select = async (key2) => {
      const lap = await g.store.read(key2);
      if (w !== this.w || g.input.disabled || w.modified || g.store.sandbox || !validTrace(lap) || lap.tape.spec.rule !== "trial" || lap.id !== 0 || trialKey(lap.tape.spec) !== key2) return;
      if (key2 === first && (!this.best || lap.time < this.best.time)) this.best = lap;
      if (key2 === second && (!this.factory || lap.time < this.factory.time)) this.factory = lap;
      if (key2 === first) g.player.timing.best = Math.min(g.player.timing.best, lap.time);
      this.use();
    };
    this.loading = Promise.all([...new Set(this.keys)].map(select));
  }
  use() {
    const g = this.g, w = this.w;
    if (w.spec.rule !== "trial" || w.spec.online) return;
    const ref = this.current, old = g.view.pacer;
    if (this.ghost?.trace !== ref) this.ghost = ref ? new Samples(ref) : void 0;
    if (!ref || this.target === "none" || !this.show || w.modified) return g.view.clearPacer();
    const e2 = structuredClone(ref.tape.spec.grid[ref.id]);
    e2.ghost = true;
    e2.driver = -1;
    e2.name = t("hud.ghost");
    e2.look.paint = "#80e4f0";
    e2.look.stripe = 1;
    // Building one takes a moment, and the player is just crossing the line.
    if (old?.world === w && JSON.stringify(old.car.e) === JSON.stringify(e2)) return;
    g.view.clearPacer();
    const car2 = new CarView(e2, false);
    car2.root.visible = false;
    g.view.scene.add(car2.root);
    g.view.pacer = { world: w, car: car2 };
  }
  check(tape) {
    const g = this.g, w = this.w, c = g.player;
    if (w.spec.rule !== "trial" || w.spec.online || this.lapNo === c.timing.laps.length) return;
    this.lapNo = c.timing.laps.length;
    const timed = lapTrace(tape, 0, this.lapNo - 1, w.track.L);
    if (!timed) return;
    const lap = this.last = sealLap(timed, c);
    this.rival = this.ghost?.trace.sectors;
    if (!lap.legal || w.modified || g.store.sandbox) return;
    const [key2, factory] = this.keys;
    if (this.best && this.best.time <= lap.time) return;
    this.prior = this.best;
    this.best = lap;
    if (key2 === factory) this.factory = lap;
    // The record's own ghost may be gone. Until it's beaten the best lap of this visit stands in.
    if (this.p.trials[key2] < lap.time) return this.use();
    this.p.trials[key2] = lap.time;
    c.timing.best = lap.time;
    this.changed = w.time;
    g.store.save();
    void g.store.put(key2, lap);
    this.use();
    g.radio(reactions.record);
  }
  update() {
    const g = this.g, w = this.w;
    if (w.spec.rule !== "trial" || w.spec.online) return;
    const c = g.player, a = c.timing, time = w.time - a.lapStart, lap = this.ghost;
    const distance4 = clamp(c.s - a.lap * w.track.L, 0, w.track.L);
    const ghost = g.view.pacer;
    if (ghost) {
      // The player's car is drawn between its last two ticks, and so is this one.
      const now = Math.max(0, time - DT + g.acc);
      ghost.pose = !w.modified && now <= lap.trace.time ? sampleLap(lap.trace, now) : void 0;
    }
    const over = time < 3.4 && this.last?.lap === a.lap - 1, sectors = over ? this.last.sectors : a.splits;
    const split = (over ? this.rival : lap?.trace.sectors)?.map((s, i) => Number.isFinite(sectors[i]) ? sectors[i] - s : NaN);
    g.hud.timing = {
      mode: this.target,
      delta: !w.modified && lap && a.valid ? time - lap.read(distance4).elapsed : NaN,
      record: this.changed >= 0 && w.time - this.changed < 4,
      last: this.last?.time || 0,
      valid: this.last?.legal ?? true,
      sectors,
      gaps: split || [],
      pose: ghost?.pose
    };
  }
  table = () => {
    const g = this.g, c = g.player, a = c.timing, back = g.pause;
    const left2 = this.last, beaten = !!left2 && this.current === left2, base2 = beaten ? this.prior : this.current;
    g.menu.open({
      name: "times",
      title: t("lap.times"),
      sub: t("course." + this.w.spec.route),
      back,
      info: g.world.modified ? t("tools.practice") : left2 && !left2.legal ? t("lap.invalid") : t("lap.rule"),
      choices: [button("resume", g.resume), button("compare", () => g.compare.open(g.review.rec.tape, this.table)), button("restartlap", g.restart, t("menu.restartlap"))],
      custom: (p) => {
        const group7 = card(p, formatTime(a.best), t("hud.best"));
        labelled(group7, t("lap.total"), left2 ? formatTime(left2.time) : "—");
        if (base2) labelled(group7, t("lap." + (beaten ? "prior" : this.target === "none" ? "saved" : this.target)), formatTime(base2.time));
        for (let i = 0; i < 3; i++) {
          const here = left2?.sectors[i] ?? a.splits[i], there = base2?.sectors[i];
          const v = labelled(group7, t("hud.sector", { n: i + 1 }), formatTime(here));
          if (Number.isFinite(here) && there) span(v, "measure", signed2(here - there));
        }
      }
    });
  };
};


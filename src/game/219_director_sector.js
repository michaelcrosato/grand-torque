// src/director/sector.ts
function sameConditions(options) {
  const { model: model2, course: course2, reverse, weather, light: light4, section: section2, assists: a } = options;
  return [model2, course2, +reverse, weather, light4, section2, +a.auto, a.abs, a.tc, a.steering, +a.line, +a.cues].join("/");
}
var Notebook = class {
  active;
  entries = /* @__PURE__ */ new Map();
  find(options) {
    return this.entries.get(sameConditions(options));
  }
  start(w) {
    this.active = void 0;
    const e2 = w.spec;
    if (e2.id !== "practice" || e2.rule !== "practice" || e2.online || w.modified) return;
    const r = w.track, c = w.cars[0], starts = [0, ...r.sections];
    const section2 = starts.findIndex((s) => Math.abs(s - c.entry.station) < 0.01);
    if (section2 === -1) return;
    const test = {
      model: c.entry.model,
      course: e2.route,
      reverse: e2.reverse,
      weather: e2.weather,
      light: e2.light,
      section: section2,
      assists: { ...c.entry.assists }
    };
    const previous = this.find(test);
    this.active = {
      test,
      begin: starts[section2],
      end: starts[section2 + 1] ?? r.L,
      prior: previous?.valid ? previous.result : previous?.prior,
      valid: true,
      adjusted: false
    };
  }
  check(w) {
    const a = this.active;
    if (!a || a.result) return;
    const c = w.cars[0];
    if (w.modified || sameConditions({ ...a.test, assists: c.entry.assists }) !== sameConditions(a.test)) {
      a.valid = false;
      a.adjusted = true;
    }
  }
  event(w, e2) {
    const a = this.active;
    if (!a || a.result || e2.actor !== w.cars[0].entry.id) return;
    if (e2.kind === "reset" || e2.kind === "cut" || e2.kind === "rail") a.valid = false;
    if (e2.kind !== "gate" || Math.abs(e2.value - a.end) > 1e-4) return;
    this.check(w);
    const c = w.cars[0];
    a.valid &&= c.timing.clean;
    a.result = { time: e2.t, speed: c.speed * 3.6, setup: { ...w.spec.grid[0].setup } };
    if (!a.adjusted) {
      const key2 = sameConditions(a.test);
      this.entries.delete(key2);
      this.entries.set(key2, a);
      if (this.entries.size > 18) this.entries.delete(this.entries.keys().next().value);
    }
  }
};


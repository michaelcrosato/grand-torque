// src/director/radio.ts
var reactions = calls_default.actions;
var CallSheet = class {
  dates = /* @__PURE__ */ new Map();
  gates = [];
  start(a) {
    this.dates.clear();
    for (const c of calls_default.timed) {
      if (c.event && a.id !== c.event || c.weather && a.weather !== c.weather || c.service && !a.service) continue;
      this.dates.set(c.tick, c.line);
    }
    this.gates = calls_default.crossings.filter((c) => (!c.route || c.route === a.route) && a.reverse === c.reverse);
  }
  next(w, was, requested) {
    if (w.goal || w.over || w.spec.id === "local") return;
    const c = w.cars[0];
    if (w.spec.service && c.service.state === "request") {
      const a = calls_default.pits, station = w.track.rel(c.s);
      if (!requested && station > a.earliest && station < a.latest || w.track.rel(was) < a.near && station >= a.near)
        return w.track.dir === 1 ? a.normal : a.reversed;
    }
    if (c.entry.assists.cues && c.s > was && c.s - was < 4) for (let i = 0; i < this.gates.length; i++) {
      const gate = this.gates[i];
      if (was < gate.at && c.s >= gate.at) {
        this.gates.splice(i, 1);
        return gate.line;
      }
    }
    return this.dates.get(w.tick);
  }
};


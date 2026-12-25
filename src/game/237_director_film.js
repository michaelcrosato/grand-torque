// src/director/film.ts
var idleMenus = /* @__PURE__ */ new Set(["title", "club", "routes", "lift", "table", "tour", "multi", "settings", "language"]);
var delay = 1e4;
function silentFilm() {
  window.playQueue.splice(0).forEach((q2) => q2.finish());
  window.attract.play = async (name2) => {
    if (!filmOrder.includes(name2)) throw new RangeError(name2);
  };
}
var Films = class {
  constructor(host) {
    this.host = host;
  }
  host;
  run = null;
  restore;
  room;
  climb;
  staged = false;
  alarm = 0;
  get game() {
    return "menu" in this.host ? this.host : void 0;
  }
  attach() {
    const pending = window.playQueue.splice(0);
    window.attract.play = (name2) => new Promise((finish, reject) => {
      if (!filmOrder.includes(name2)) {
        reject(new RangeError(name2));
        return;
      }
      this.start(name2, false, finish);
    });
    for (const q2 of pending) this.start(q2.name, false, q2.finish);
  }
  idle(now) {
    const g = this.game;
    // With reduced motion a film plays only for whoever asks for it.
    if (globalThis.__torqueVR || g?.rest || g?.ahead || g?.settings.shake) return false;
    if (!g || document.body.dataset.ready !== "true" || document.hidden || g.phase !== "title" && g.phase !== "club" || !idleMenus.has(g.menu.name)) return false;
    const due = g.idle + delay;
    if (now >= due) return !g.rehearse();
    if (!this.alarm) this.alarm = window.setTimeout(() => {
      this.alarm = 0;
      if (this.run || window.boot.failed || !this.idle(performance.now())) return;
      this.host.input.poll();
      if (!this.run && this.idle(performance.now())) this.start("doors", true);
    }, Math.ceil(due - performance.now()));
    return false;
  }
  suspend() {
    const { view: v, input: x, gestures, sound: a } = this.host, g = this.game;
    const ui = el("ui"), hidden = ui.hidden;
    if (g?.phase === "live") window.boot.activity("pause");
    const diag = g?.debug ?? this.host.diag;
    const lines = diag.root, visible = !!lines?.visible;
    if (lines) lines.visible = false;
    ui.hidden = true;
    const cue = a.wanted, paused = a.paused;
    const home = v.home, correction = v.correction, w = v.active;
    const lens = v.rig.remember();
    const road = !g || !["title", "club", "garage", "options", "media"].includes(g.phase);
    const ctx = g?.token;
    gestures.reset();
    x.suppressHeld();
    a.pause(true);
    a.pause(false);
    v.home = 0;
    v.correction = { x: 0, z: 0, yaw: 0 };
    return () => {
      v.home = home;
      v.correction = correction;
      if (w && road && v.active !== w && g?.token === ctx) v.setWorld(w);
      lens();
      x.suppressHeld();
      if (lines) lines.visible = visible;
      ui.hidden = hidden;
      a.stopMotors();
      a.cue(cue);
      a.pause(paused);
      if (g) g.idle = performance.now();
      if (g?.phase === "live" && !g.world.auto) window.boot.activity(g.world.tick ? "control" : "countdown");
      // Hidden, the menu lost the focus.
      g?.menu.hold();
    };
  }
  start(id, idle = false, finish) {
    if (globalThis.__torqueVR) return finish?.();
    if (this.game?.rest) return this.game.finish(() => this.start(id, idle, finish));
    this.game?.giveUp();
    const { view: v, sound: a } = this.host;
    const clip = clips_default.find((c) => c.id === id);
    if (!clip) {
      finish?.();
      return;
    }
    clearTimeout(this.alarm);
    this.alarm = 0;
    this.replace(idle);
    if (!this.restore) this.restore = this.suspend();
    a.stopMotors();
    if (v.garage && (idle || id === "doors" || id === "return")) this.room ??= v.garage.remember();
    if (id === "doors") a.cue("garage");
    this.run = { id, seconds: clip.seconds, start: -1, last: 0, idle, shots: new Shots(v, id, idle), finish };
  }
  replace(loop = false) {
    const old = this.run;
    const more = loop && old?.idle;
    if (!more || old.id === "school") {
      this.climb?.dispose(!!more);
      this.climb = void 0;
      this.staged = false;
      this.host.view.cancelPrepare();
    }
    this.run = null;
    old?.shots.dispose();
    if (!loop || !old?.idle) {
      this.room?.();
      this.room = void 0;
    }
    old?.finish?.();
  }
  // A lost renderer cannot draw the suspended scene again.
  abort() {
    clearTimeout(this.alarm);
    this.alarm = 0;
    const r = this.run;
    this.climb?.dispose(false);
    this.climb = void 0;
    this.host.view.cancelPrepare();
    this.run = null;
    this.room = void 0;
    this.restore = void 0;
    r?.finish?.();
    silentFilm();
  }
  stop() {
    if (!this.run) return false;
    this.replace();
    this.restore?.();
    this.restore = void 0;
    return true;
  }
  render(now) {
    const { view: v, sound: a } = this.host;
    const r = this.run;
    if (r.start < 0) {
      if (v.session) {
        if ((r.id === "doors" || r.id === "return") && !v.garage) {
          v.garage = new Garage(v.r);
          v.garage.mount();
          v.garage.lightAt("morning");
          this.room = v.garage.remember();
          return;
        }
        if (r.id !== "doors" && !v.prepareFilm(r.shots.w)) return;
      }
      r.start = now;
    }
    const f = r.shots, past = f.time, was = f.name;
    const elapsed = Math.max(r.last, (now - r.start) / 1e3);
    const t2 = filmTime(r.seconds, past, r.last, elapsed);
    r.last = elapsed;
    const menu = this.game?.phase;
    const studio = !globalThis.__matrixLite && !v.showReady && (r.idle || menu === "title" || menu === "club");
    const preparingGrid = studio && f.gridCall(t2);
    if (studio && !preparingGrid && !globalThis.__matrixFast) f.reflections(t2);
    if (studio && !preparingGrid && !this.staged && v.road?.track.id === "coast" && v.road.track.dir === 1 && (r.id === "doors" ? r.idle && t2 > 2.14 : (r.id === "launch" || r.idle && r.id === "school") && t2 > 0.31 && (t2 < 1.45 || t2 > 2.65))) {
      this.climb ??= new Ascent(v, !r.idle);
      this.staged = this.climb.advance(now);
    }
    f.render(t2, v.garage);
    if (this.climb && this.staged) {
      this.climb.dispose(false);
      this.climb = void 0;
    }
    if (r.id !== "doors") {
      if (f.name === "lineup" || f.name === "table") {
        if (was !== f.name) {
          a.stopMotors();
          a.cue("return");
        }
      } else {
        a.update(f.w, [0], f.inside, 1, f.external ? { camera: v.camera, cut: r.id + "/" + f.name } : void 0);
        if (r.id === "launch" && Math.floor(t2) !== Math.floor(past) && t2 < 4) a.effect(t2 < 3 ? "ui_countdown" : "ui_go", 0.39);
        if (r.id === "return" && past < 1.88 && t2 >= 1.88) a.effect("crowd_cheer", 0.37);
      }
    }
    if (t2 >= r.seconds) {
      if (r.idle) this.start(idleOrder[(idleOrder.indexOf(r.id) + 1) % idleOrder.length], true);
      else this.stop();
    }
  }
};


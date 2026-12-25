// src/director/session.ts
var Player = class {
  constructor(round2) {
    this.round = round2;
  }
  round;
  input = new Controls();
  gestures = new Gestures(this.input);
  settings = structuredClone(settingsDefault);
  view = new View(true);
  hud = new HUD(this.input);
  touch = new Touch(this.input, true);
  sound = new Sound(this.settings, true);
  diag = new Diagnostic();
  films = new Films(this);
  raf = 0;
  last = 0;
  async prepare() {
    const r = this.round, w = r.w, x = this.input, v = this.view;
    x.disabled = true;
    x.drive = true;
    if (r.shared || r.ghost) this.hud.draw.reserved = [];
    el("ui").hidden = window.boot.noui;
    x.activity = () => this.films.stop();
    const preferences2 = sessionSettings();
    this.gestures.start = () => ({ drag: (dx2, dy2) => {
      x.lookX = clamp(x.lookX - dx2 * 3 / innerWidth, -1, 1);
      x.lookY = clamp(x.lookY + dy2 * 3 / innerHeight, -1, 1);
    }, end: () => {
      x.lookX = x.lookY = 0;
    } });
    r.onLaunch = () => {
      x.clear();
      x.disabled = false;
      this.touch.set(true, w);
    };
    r.onPoll = () => x.poll();
    r.read = () => x.read();
    r.onEnd = () => this.stop();
    r.onSignal = (n) => this.sound.effect(n < 0 ? "ui_countdown" : "ui_go", 0.42);
    r.onEvent = (e2) => this.event(e2);
    r.label = (m) => t("hud.progress", { distance: m });
    x.act = (a) => {
      if (a === "camera") v.rig.cycle();
      if (a === "hud") this.hud.minimal = !this.hud.minimal;
      if (a === "diagnostics") this.diag.visible = !this.diag.visible;
    };
    x.change = () => this.touch.set(true, w);
    x.unlock = this.sound.unlock;
    await v.init();
    Object.assign(this.settings, await preferences2);
    if (r.ended) return;
    applyPreferences(this.settings, x, this.hud, this.diag);
    v.home = r.seat;
    v.rig.mode = cameraModes[this.settings.view];
    await window.boot.stage(1);
    // This driver's car and then the course compile while the rest is put together.
    v.setLight(w);
    const own2 = v.prepareCar(w.cars[r.seat], r.seat), compiling = [];
    if (own2) v.scene.add(own2.root);
    compiling.push((await brew(v, [v.scene])).done);
    await Promise.race([globalThis.__torqueReady.fetched, new Promise((resolve) => setTimeout(resolve, 300))]);
    // Yield between sections so other seats can finish initializing too.
    await buildRoad(v, w.track, 20, 39);
    if (r.ended) return;
    v.setCourse(w);
    compiling.push((await brew(v, [v.scene])).done);
    await window.boot.stage(2);
    v.setCars(w);
    await window.boot.stage(3);
    await Promise.all(compiling);
    if (r.ended) return;
    await v.prepareGrid(w, r.seat, this.settings.shake);
    while (catchUp() && !r.ended) await breathe();
    if (r.ended) return;
    this.draw(0);
    await v.r.waitForGPU();
    await window.boot.stage(4);
    if (r.ended) return;
    this.sound.init();
    this.sound.cue("grid");
    await window.boot.stage(5);
    if (!r.ended) this.films.attach();
  }
  event(e2) {
    const r = this.round, c = r.home;
    if (e2.kind === "rail") tracks(r.w).event(e2);
    if (e2.actor === c.entry.id || e2.kind === "contact" && e2.other === c.entry.id) this.input.extras.event(e2);
    if (e2.actor === c.entry.id) this.hud.event(e2, c);
    const other = r.w.cars.find((car2) => car2.entry.id === e2.actor);
    if (other) this.sound.contact(e2, other, [c]);
  }
  stop() {
    if (window.boot.failed) this.films.abort();
    else {
      this.films.stop();
      silentFilm();
    }
    this.input.clear();
    this.input.disabled = true;
    this.input.extras.dispose();
    this.gestures.reset();
    this.touch.set(false);
    cancelAnimationFrame(this.raf);
    this.sound.end();
  }
  draw(dt, frameTime2 = dt) {
    const r = this.round, c = r.home, w = r.w, v = this.view, x = this.input, ms2 = r.hub.time();
    const count2 = Number.isFinite(ms2) ? ms2 / 1e3 : -5;
    if (count2 >= 0) for (const s of r.ghosts.values()) s.show(ms2, dt);
    if (r.prediction) v.correction = r.prediction.correct(dt);
    const pad = x.availablePad(), look = v.rig.look;
    x.extras.frame(c);
    look.rear = x.touch[0].rear || x.keys.has("KeyB") || !!pad?.buttons[5]?.pressed || x.extras.rear(pad);
    const [a, b] = pad ? x.axis(pad, 2) : [0, 0];
    look.x = x.lookX || a;
    look.y = x.lookY || b;
    v.road?.quay?.update(count2);
    v.frame(w, clamp(count2 * HZ - w.tick), w.time, dt, { focus: r.seat, motion: this.settings.shake ? 0 : 1 });
    this.diag.tick(
      frameTime2,
      r.physicsMs,
      x.inputAt,
      r.sourceTick < 0 ? -1 : Math.max(0, ms2 - r.sourceTick * 1e3 / HZ),
      r.updated < 0 ? -1 : Math.max(0, ms2 - r.updated),
      r.shared && r.info.isHost
    );
    this.diag.update(w, c, v);
    if (!window.boot.noui) {
      this.hud.start();
      this.touch.service(c);
      const progress = r.selfReport ? [...r.ghosts.values()].map((s) => s.progress(ms2)) : void 0;
      this.hud.show(w, c, { progress, inside: v.cameraMode === "cockpit", minimal: this.hud.minimal, count: count2, tile: false, local: false, touch: x.device === "touch", seat: r.seat, pause: false }, this.settings);
      this.labels();
    }
    if (r.started) this.sound.update(w, [r.seat], v.cameraMode === "cockpit");
  }
  labels() {
    const r = this.round, g = this.hud.draw.g, v = this.view, c = r.home;
    if (!r.shared && !r.ghost || this.hud.minimal) return;
    const w = g.canvas.width, h = g.canvas.height, s = Math.max(13 * devicePixelRatio, h * 0.022);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.font = "600 " + s + "px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const tags = [];
    for (const [i, a] of r.w.cars.entries()) {
      if (!a.active || a === c || !a.ghost && a.entry.seat < 0) continue;
      const car2 = v.cars[i];
      if (!car2.root.visible || a.ghost && (car2.ghostOpacity < 0.09 || (r.ghosts.get(a.entry.id)?.latest ?? -1) < 0)) continue;
      const { x, y, z } = car2.root.position;
      const dist = Math.hypot(c.x - x, c.z - z);
      if (dist > 110 || dist < 2) continue;
      const p = V(x, y + 1.86, z).project(v.camera);
      if (Math.abs(p.x) > 0.91 || Math.abs(p.y) > 0.86 || Math.abs(p.z) > 1) continue;
      const { name: name2, color: color5 } = a.entry;
      const width = Math.min(g.measureText(name2).width + s * 1.4, w * 0.214);
      tags.push({ name: name2, color: color5, width, distance: dist, x: (p.x + 1) * w / 2, y: h * 0.5 * (1 - p.y) - s * 0.17 });
    }
    drawTags(g, tags, s, this.hud.draw.reserved || []);
    g.restore();
  }
  render = (now) => {
    const r = this.round;
    if (r.ended) return;
    try {
      if (this.films.run) {
        const behind = this.films.run.start < 0 && r.started && !r.w.over && !r.timeout && r.hub.time() * 0.12 - r.w.tick > 6;
        if (!behind) this.films.render(now);
      } else if (r.started) {
        const elapsed = this.last ? (now - this.last) / 1e3 : 0;
        this.draw(clamp(elapsed, 1e-3, 0.1), elapsed);
      }
      this.last = now;
      this.raf = requestAnimationFrame(this.render);
    } catch (e2) {
      r.hub.fail(String(e2));
      r.end({ reason: "error" });
    }
  };
};
async function session(info2) {
  const h = window.AIHub;
  const round2 = new Round(info2, h);
  round2.pointsLabel = t("local.points");
  round2.timeLabel = t("result.time");
  h.probe(() => round2.inspect());
  window.boot.onStop = () => round2.end({ reason: "error" });
  round2.attach();
  let player;
  if (!info2.server) {
    player = new Player(round2);
    await player.prepare();
  } else {
    document.body.dataset.server = "true";
    silentFilm();
  }
  if (round2.ended) return;
  window.boot.ready();
  round2.ready();
  player?.render(performance.now());
}


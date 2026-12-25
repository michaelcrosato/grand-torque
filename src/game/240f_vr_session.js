// src/vr/session.ts
// Playing with a headset on, from putting it on to taking it off.
//
// The page only opens the door: everything after that happens in the headset. The player arrives in the club's garage
// with the game's own menu in front of them, races from the driver's seat, and is back in the garage afterwards. Only
// "Leave VR" there, or the headset itself, ends the visit; a race it interrupts waits for them.

class SeatedVR {
  constructor(g) {
    this.g = g;
    try {
      const kept = JSON.parse(localStorage.getItem(this.key));
      const ends = { lock: [60, 180], sharp: [0, 1], found: [0.5, 0.93], room: [0.6, 1], raise: [-0.12, 0.12] };
      for (const k of Object.keys(this.likes)) if (typeof kept?.[k] === typeof this.likes[k]) this.likes[k] = ends[k] ? clamp(kept[k], ...ends[k]) : kept[k];
    } catch {}
  }
  key = "grand-tour-de-torque:vr:" + location.pathname;
  /** What this headset's player likes. Kept on the device, apart from the rest of the settings. */
  likes = { wheels: true, lock: 90, sharp: 0, found: 0.72, room: 0.86, light: false, tunnel: false, raise: 0, bare: false };
  session = null;
  supported = false;
  /** The renderer is there, and a headset may come in. */
  ready = false;
  pending = false;
  ending = false;
  loading = false;
  /** On the grid, until the driver says they're ready: once a visit. */
  waiting = false;
  greeted = false;
  /** Whether a driver who didn't steer has been told how. */
  taught = false;
  /** Whether a race was going on when the headset came off. */
  halted = false;
  visible = true;
  last = 0;
  blind = 0;
  shade = 1;
  settle = 0;
  measured = 0;
  error = "";
  space = { position: V(), quaternion: new T91.Quaternion() };
  centred = false;
  here = null;
  spot = "";
  hands = new VRHands(this);
  get active() { return !!this.session; }
  /** This page was made for a headset, and there is one. */
  get armed() { return globalThis.__torqueVR && this.supported; }
  get wheels() { return this.likes.wheels; }
  get minimal() { return this.likes.bare; }
  /** Simpler cars from nearby on and less by the roadside, for a headset that can't keep up with all of it. */
  get lowDetail() { return this.likes.sharp ? this.likes.sharp <= 0.58 : this.likes.light; }
  keep() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.likes));
    } catch {}
  }

  // ---- The way in and out -------------------------------------------------------------------------------------------

  probe() {
    if (!globalThis.__torqueXR) return;
    const graphics = globalThis.__torqueGraphics;
    let query = 0;
    const check = async (first = false) => {
      const ticket2 = ++query, supported = await (first ? graphics.support : graphics.checkVR());
      if (ticket2 !== query || this.supported === supported) return;
      this.supported = supported;
      this.offer();
      const g = this.g;
      if (g.films.run || window.boot.failed || g.input.disabled || this.pending || this.active) return;
      if (g.menu.name === "title" || g.menu.name === "vrpage") g.title();
    };
    void check(true);
    navigator.xr.addEventListener?.("devicechange", () => check());
    // Some browsers carry a headset over from the page before.
    navigator.xr.addEventListener?.("sessiongranted", () => {
      this.granted = true;
      void this.enter();
    });
  }
  /** The loading screen's button: into VR, or to the page that's made for it. */
  offer() {
    const g = this.g;
    if (globalThis.__torqueVR) window.boot.offerVR(this.armed && this.ready, () => void this.enter(), t("vr.enter"), "", true);
    else if (g.input.disabled) window.boot.offerVR(this.supported, () => this.reload(), t("vr.play"), t("vr.playinfo"));
  }
  /** The page is one thing or the other: they draw differently from the first line on. */
  reload() {
    const url = new URL(location.href);
    url.searchParams.set("vr", globalThis.__torqueVR ? "0" : "1");
    url.searchParams.delete("first-race");
    location.replace(url);
  }
  /** What the title offers on a flat screen. */
  choices() {
    if (this.active) return [];
    return this.supported ? [{ icon: el("preloadVR").firstElementChild.outerHTML, ...button("playVR", () => this.reload(), t("vr.play"), t("vr.playinfo")) }] : [];
  }
  /** All there is on the page itself in VR mode: the door. */
  page() {
    const g = this.g, back = this.halted;
    g.phase = "vrpage";
    g.menu.open({
      name: "vrpage",
      title: back ? t("menu.paused") : t("identity.name").split(" by ")[0],
      sub: back ? t("course." + g.world.track.id) + "  /  " + window.L.proper(g.player.data.name) : "VR",
      info: this.error || (back ? t("vr.waiting") : t("vr.hold")),
      defaultIndex: 0,
      choices: [
        ...this.supported ? [{ ...button("enterVR", () => void this.enter(), back ? t("vr.back") : t("vr.enter")), native: () => g.notify(t("vr.click"), 5) }] : [],
        button("screen", () => this.reload(), t("vr.screen"), t("vr.screeninfo"))
      ],
      custom: (body) => {
        const box12 = card(body, t("menu.controls"), "VR");
        for (const [key2, what] of this.keys()) labelled(box12, key2, what);
      }
    });
    this.error = "";
    if (!this.offered && this.supported) {
      // Lets the browser itself offer the way in, where it does.
      this.offered = true;
      navigator.xr.offerSession?.("immersive-vr", this.wants)?.then((session) => this.begin(session).catch((err) => this.failed(err)), () => this.offered = false);
    }
  }
  /** What the hands' buttons do, for whoever hasn't got the headset on yet and for the first grid. */
  keys() {
    const service2 = this.g.world?.spec.service;
    return [
      [t("vr.righttrigger"), t("control.gas")],
      [t("vr.lefttrigger"), t("control.brake")],
      [t("vr.grips"), t("vr.wheel")],
      [t("key.left"), t("control.steer")],
      ["A", t("control.hand")],
      ["B", t("menu.pause")],
      ...service2 ? [["X", t("control.pit")]] : [],
      ["Y", t("vr.reset")]
    ];
  }
  wants = { requiredFeatures: ["local"], optionalFeatures: ["layers"] };
  async enter() {
    if (this.pending || this.active || !this.armed || !this.ready || window.boot.failed) return;
    this.pending = true;
    this.g.sound.unlock();
    try {
      // First of all: a browser only allows it in answer to a click.
      await this.begin(await navigator.xr.requestSession("immersive-vr", this.wants));
    } catch (err) {
      this.failed(err);
    } finally {
      this.pending = false;
    }
  }
  failed(err) {
    console.warn("VR did not start", err);
    this.error = t("vr.error");
    if (this.active) this.leave();
    else if (this.g.phase === "vrpage") this.page();
    else this.g.notify(this.error, 7);
  }
  async begin(session) {
    const g = this.g, { r } = g.view, { xr } = r, { loading } = this;
    if (window.boot.failed || this.session) return void session.end().catch(() => {});
    this.session = session;
    this.clock.wear(true);
    this.offered = false;
    this.ending = this.centred = false;
    this.visible = session.visibilityState !== "hidden";
    this.last = this.blind = this.faults = 0;
    // The browser's own way in has no click of ours. Then the first pull of a trigger brings the sound.
    g.sound.unlock();
    const bound2 = this.bound = new AbortController(), { signal } = bound2;
    session.addEventListener("end", () => queueMicrotask(() => this.ended(session)), { once: true });
    session.addEventListener("visibilitychange", () => this.look(session), { signal });
    session.addEventListener("select", (e2) => this.tap(e2), { signal });
    for (const kind of ["select", "squeeze"]) session.addEventListener(kind, () => g.sound.unlock(), { signal });
    session.updateRenderState({ depthNear: 0.038, depthFar: 2400 });
    xr.setReferenceSpaceType("local");
    xr.setFramebufferScaleFactor(1);
    xr.setFoveation(0);
    // r180 keeps objects of the last session's. Every visit starts without them.
    this.layers ??= xr._supportsLayers;
    xr._supportsLayers = this.layers && !!session.enabledFeatures?.includes("layers");
    xr._glBinding = xr._glBaseLayer = xr._glProjLayer = null;
    await r.backend.makeXRCompatible();
    if (this.session !== session) return;
    await xr.setSession(session);
    if (this.session !== session) return;
    // The headset's own recentring: look ahead from here on, and drive on.
    xr.getReferenceSpace().addEventListener?.("reset", () => this.centred = false, { signal });
    if (session.supportedFrameRates?.includes(72)) session.updateTargetFrameRate?.(72)?.catch(() => {});
    g.gestures.reset();
    g.input.xr = this.hands;
    g.input.immersive = true;
    this.hands.driving = true;
    this.shade = 1;
    el("ui").hidden = true;
    // Whatever was being put together as they came in leads on by itself.
    if (!loading) this.arrive();
  }
  /** What a player finds as the garage lights up: the race they left, or the menu. */
  arrive() {
    const g = this.g;
    g.input.suppressHeld();
    if (this.halted) {
      this.halted = false;
      this.ask();
      g.pause();
    } else g.title();
  }
  /** The first grid of all waits for its driver, however often the headset came off before. */
  ask() {
    this.waiting = !this.greeted && this.g.world.tick === 0;
  }
  leave = () => {
    if (!this.active || this.ending) return;
    this.ending = true;
    const { session } = this;
    session.end().catch(() => {
      if (this.session === session) this.ended(session);
    });
  };
  ended(session) {
    if (session !== this.session) return;
    const g = this.g, { r } = g.view;
    this.bound.abort();
    this.session = null;
    this.clock.wear(false);
    this.ending = false;
    r.eyeScale = 1;
    this.here?.leave();
    this.here = null;
    this.waiting = this.carded = false;
    this.menu?.show(null);
    g.input.immersive = false;
    g.input.xr = null;
    g.input.drive = false;
    g.input.suppressHeld();
    if (window.boot.failed) return;
    el("ui").hidden = window.boot.noui;
    this.keep();
    g.sound.stopMotors();
    g.sound.pause(true);
    if (this.loading) return;
    this.halted = ["live", "pause"].includes(g.phase) && !g.world.over;
    window.boot.activity("pause");
    this.page();
  }
  /** The headset's own menu came up, or it was taken off. */
  look(session) {
    if (this.session !== session) return;
    this.visible = session.visibilityState === "visible";
    this.last = 0;
    if (this.visible) this.g.input.suppressHeld();
    else if (this.g.phase === "live") this.g.pause();
  }

  // ---- Putting things together --------------------------------------------------------------------------------------

  /** The pair of cameras three.js draws a headset with: programs, lights and eye matrices go by them. */
  get eyes() {
    const { xr } = this.g.view.r, both = xr.getCamera();
    if (!both.cameras.length) both.cameras.push(...xr._cameras);
    return both;
  }
  say = (task, done, detail, next) => {
    if (this.active) {
      window.boot.report(task, done, detail, next);
      return breathe(7);
    }
    return window.boot.detail(task, done, detail, next);
  };
  /** The first loading: the garage and a first race, for two eyes. */
  async build() {
    const g = this.g, v = g.view, { r } = v;
    ownEyes(r);
    keepShaders(r);
    clearUp(r);
    this.clock = new PageClock();
    r.eyeScale = this.likes.sharp || this.likes.room;
    this.loading = true;
    this.menu = new VRMenu(this);
    this.dark = new VRDark(this);
    this.veil.renderOrder = 1100;
    this.tunnel = this.blinkers();
    this.menu.show(this.wait());
    // From here on whoever clicks is in, and sees the rest of it from the inside.
    await r.setAnimationLoop(g.tick);
    this.ready = true;
    this.offer();
    if (this.granted) void this.enter();
    await this.say("cars", 4, t("location.club"), "title_view");
    const garage = v.garage = new Garage(r);
    await this.say("cars", 12, t("location.club"), "title_view");
    garage.mount();
    garage.lightAt("morning");
    this.lobby = new VRLobby(this, garage);
    await this.say("road_light", 16, t("menu.garage"), "title_view");
    const { done } = await brew(garage, [garage.scene], void 0, this.eyes);
    await this.prepare(g.world, 20);
    while (catchUp()) await this.say("road_view", 50, t("menu.garage"), "ready");
    await done;
    this.course = g.world.track;
    this.menu.show(null);
    this.loading = false;
  }
  /** Everything a race needs: its course, its cars, and the programs that draw them. */
  async prepare(w, from = 0) {
    const g = this.g, v = g.view, track = t("course." + w.track.id), at3 = (f) => from + (50 - from) * f;
    await this.say("road", at3(0.02), track, "cars");
    await buildRoad(v, w.track, at3(0.04), at3(0.42));
    v.setCourse(w);
    v.setLight(w);
    for (const [i, c] of w.cars.entries()) {
      await this.say("cars", at3(0.44 + 0.22 * i / w.cars.length), track, "road_light");
      v.prepareCar(c, i);
    }
    v.setCars(w);
    const seat2 = this.seat ??= new DriverSeat(this);
    const layout = [v.road.root.id, w.spec.goal, w.spec.service, ...v.cars.map((c) => c.root.id)].join("/");
    seat2.compose(null, performance.now(), true);
    if (this.layout === layout) return;
    await this.say("road_light", at3(0.7), track, "road_view");
    const { pool } = v.fx, flag = v.road.people?.flag.root, shown = [[pool.object, pool.object.visible], [flag, flag?.visible], [seat2.seat, seat2.seat.visible]];
    const hero = v.cars[0], player = w.cars[0], team = w.spec.service;
    for (const [o] of shown) if (o) o.visible = true;
    if (team) {
      // The crew stands by: a stop shouldn't be the first time anybody sees them.
      hero.team ??= new PitTeam(hero.root, hero.e, hero.wheels, hero.shadow);
      hero.team.update({ ...player.now, boxTime: 2.2, jack: 1 }, player.setup.tyre, player.service.tyre);
    }
    try {
      const { done } = await brew(v, [v.scene], (f) => window.boot.mark(at3(0.7 + 0.28 * f)), this.eyes);
      await done;
    } finally {
      if (team) hero.team.reset();
      for (const [o, was] of shown) if (o) o.visible = was;
    }
    this.layout = layout;
    await v.r.waitForGPU();
    await this.say("road_view", 50, track, "ready");
  }
  /** From a menu to the grid. */
  async launch(baseline) {
    const g = this.g, w = g.world, ticket2 = this.ticket = {};
    g.phase = "vrload";
    // Nobody is flown around the grid with a headset on.
    g.count = Math.max(-3, g.count);
    g.input.drive = this.waiting = false;
    g.menu.close();
    g.input.suppressHeld();
    g.sound.stopMotors();
    // The same course and cars again: a blink, not a wait.
    const known = g.view.resident(w.track) && g.view.active?.track === w.track && this.layout && this.course === w.track;
    this.loading = true;
    this.menu.show(this.wait(w));
    window.boot.preflight();
    if (!known) {
      while (this.active && this.here !== this.dark) await new Promise((resolve) => setTimeout(resolve, 8));
    } else this.shade = 1;
    try {
      await this.prepare(w);
      this.course = w.track;
    } catch (err) {
      if (!window.boot.failed) window.boot.fail(err, "graphics");
      return;
    }
    if (ticket2 !== this.ticket) return;
    this.loading = false;
    window.boot.ready();
    g.trial.begin(baseline);
    g.notebook.start(w);
    g.hud.attempt = g.notebook.active;
    g.sound.cue("grid");
    this.menu.show(null);
    if (!this.active) {
      // They left while it was loading.
      this.halted = true;
      return this.page();
    }
    g.resume();
    // The headset came off, or its own menu is up: the race waits.
    this.ask();
    if (!this.visible) g.pause();
  }
  /** The loading board. */
  wait(w) {
    return {
      quiet: true,
      draw: (pen) => {
        const wide = pen.w, done = clamp((window.boot.done ?? 0) / 100);
        if (w) {
          pen.write(t("event." + w.spec.id), 34, 46, { size: 22, spaced: 2, color: boardSoft, upper: true, most: wide - 68 });
          pen.write(t("course." + w.track.id), 34, 98, { size: 52, weight: 800, most: wide - 68 });
          pen.write(window.L.proper(cars_default[w.cars[0].entry.model].name), 34, 150, { size: 30, weight: 500, color: boardSoft, most: wide - 68 });
        } else {
          pen.write("GRAND TORQUE", 34, 62, { size: 62, weight: 900, italic: true, spaced: -3 });
          pen.write("by GPT-6.3 Astra persistent", 36, 116, { size: 22, weight: 600, color: boardSoft });
        }
        pen.block(34, 196, wide - 68, 12, "#22343f", 6);
        pen.block(34, 196, Math.max(12, (wide - 68) * done), 12, boardHot, 6);
        pen.write(el("stage").textContent, 34, 246, { size: 26, color: "#e4e9e7", most: wide - 170 });
        pen.write(el("step").textContent, wide - 34, 246, { size: 26, align: "end", color: boardSoft });
        const y = pen.paragraph(t("vr.hold"), 34, 282, wide - 68, { size: 25, color: boardSoft, most: 3 });
        pen.back(y + 26);
        return y + 26;
      }
    };
  }
  /** Before the first race of a visit: what the hands do, and a start when the driver is ready. */
  greeting() {
    return {
      quiet: true,
      pitch: 5,
      draw: (pen) => {
        let y = 34;
        pen.write(t("menu.controls"), 34, y + 22, { size: 42, weight: 800, most: pen.w - 68 });
        y += 64;
        for (const [key2, what] of this.keys()) {
          pen.write(key2, 34, y + 23, { size: 26, color: "#9fe6dc", most: pen.w * 0.42 });
          pen.write(what, pen.w * 0.47, y + 23, { size: 27, most: pen.w * 0.53 - 34 });
          pen.block(34, y + 46, pen.w - 68, 1.5, "#ffffff22");
          y += 48;
        }
        y = pen.paragraph(t("vr.hold"), 34, y + 8, pen.w - 68, { size: 25, color: boardSoft, most: 3 }) + 14;
        pen.block(22, y, pen.w - 44, 66, "#e23b1c", 6);
        pen.write(t("vr.start"), pen.w / 2, y + 34, { size: 32, align: "center", most: pen.w - 80 });
        pen.back(y + 88);
        return y + 88;
      }
    };
  }

  // ---- One picture --------------------------------------------------------------------------------------------------

  frame(time, frame2) {
    if (this.ending || !this.session || frame2.session !== this.session) return;
    this.clock.pulse();
    const g = this.g, { r } = g.view;
    try {
      const space = r.xr.getReferenceSpace(), pose = space && frame2.getViewerPose(space);
      // After a stall it goes on with a tenth of a second at most: nobody wants a second of driving at once, and time that
      // stood still would keep the eyes shut for ever on a headset that slow. A headset may count from another zero than
      // the page, so its time only says how long a picture took.
      const dt = this.last ? clamp((time - this.last) * 1e-3, 0, 0.1) : 0, now = performance.now();
      this.last = time;
      if (!pose?.views.length) {
        // The headset has lost its bearings. The race waits if that lasts.
        if ((this.blind += dt) > 0.6 && g.phase === "live") g.pause();
        return;
      }
      this.blind = 0;
      if (!this.centred) this.centre(pose);
      this.travel(dt);
      const { here, hands } = this;
      if (!here) return;
      hands.sample(now, dt, frame2, space, here.origin);
      this.menu.beam.visible = this.menu.dot.visible = false;
      g.input.poll();
      if (this.visible) this.answer(now);
      if (this.session !== frame2.session) return;
      if (!this.loading) this.card(this.waiting && g.phase === "live");
      g.time += dt;
      if (g.phase === "live") this.race(now, dt);
      else if (here === this.lobby) g.studio.update(dt);
      this.measure(now, dt);
      this.dim(here, dt);
      here.render(pose, now, dt);
      this.faults = 0;
    } catch (err) {
      // One picture that fails is no reason to throw anybody out of VR. Four in a row are.
      console.warn("VR picture", err);
      if (++this.faults > 3) {
        this.error = t("vr.error");
        this.leave();
      }
    }
  }
  faults = 0;
  quiet = 0;
  /** The first grid's card is up while the driver is waited for, and makes room for the menu when they pause. */
  card(on) {
    if (on === this.carded) return;
    this.carded = on;
    this.menu.show(on ? this.greeting() : null);
  }
  carded = false;
  /** Which place the game is in now. */
  get wanted() {
    if (this.loading || !this.lobby) return this.dark;
    return ["title", "club", "garage", "options"].includes(this.g.phase) ? this.lobby : this.seat;
  }
  /** From one place to another with closed eyes: they shut, the room changes, they open. */
  travel(dt) {
    const to = this.wanted, spot = to?.spot?.() ?? "";
    if (to !== this.here || spot !== this.spot) {
      this.shade = Math.min(1, this.shade + (dt || 0.014) / 0.15);
      if (this.shade < 1 && this.here) return;
      if (to !== this.here) this.here?.leave();
      this.here = to;
      this.spot = spot;
      to.enter();
      to.seat.add(this.menu.root, this.veil, this.tunnel);
      this.shade = 1;
      // The first pictures of a place are the slow ones.
      this.settle = 3;
      this.picture();
    } else if (this.settle > 0) this.settle--;
    else this.shade = Math.max(0, this.shade - Math.min(dt, 0.034) / 0.28);
  }
  veil = new T91.Mesh(new T91.SphereGeometry(0.24, 16, 10), new T91.MeshBasicMaterial({ color: 0, transparent: true, side: T91.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  /** Dark at the edges of the player's sight, for those whom corners make unwell. */
  blinkers() {
    const rings = [[0.5, 0], [0.8, 0.75], [1.15, 1], [4, 1]], n = 40;
    const geo = gridGeo(n, rings.length - 1, (i, j) => {
      const a = i / n * TAU, [r] = rings[j];
      return [Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22, -0.22];
    }, true);
    const alpha = new Float32Array(geo.attributes.position.count * 4);
    for (let i = 0; i < alpha.length / 4; i++) {
      const p = geo.attributes.position, far = Math.hypot(p.getX(i), p.getY(i)) / 0.22;
      alpha[i * 4 + 3] = rings.reduce((v, [r, a]) => Math.abs(r - far) < 0.02 ? a : v, 1);
    }
    geo.setAttribute("color", new T91.BufferAttribute(alpha, 4));
    const m = new T91.Mesh(geo, new T91.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T91.DoubleSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    m.renderOrder = 980;
    m.visible = false;
    return m;
  }
  dim(here, dt) {
    const { veil, tunnel } = this, g = this.g, q2 = vrTurn;
    veil.visible = this.shade > 0;
    veil.material.opacity = this.shade;
    veil.position.copy(here.head);
    const c = here === this.seat && g.phase === "live" && this.likes.tunnel ? g.player : null;
    this.narrow = damp(this.narrow ?? 0, c ? smooth(0.12, 0.65, Math.abs(c.yawRate)) * smooth(3, 12, c.speed) : 0, 6, dt);
    tunnel.visible = this.narrow > 0.02;
    if (tunnel.visible) {
      tunnel.material.opacity = this.narrow;
      tunnel.position.copy(here.head);
      here.seat.getWorldQuaternion(q2).invert().multiply(here.sight.quaternion);
      tunnel.quaternion.copy(q2);
    }
  }
  blink() {
    this.shade = 1;
    this.settle = 1;
  }
  /** Straight ahead is where the player looks now, from where their head is: their height and heading, but not a nod or a tilt. */
  centre(pose) {
    const { position, orientation: q2 } = pose.transform;
    const yaw = Math.atan2(2 * (q2.w * q2.y + q2.x * q2.z), 1 - 2 * (q2.x * q2.x + q2.y * q2.y));
    this.space.quaternion.setFromAxisAngle(V(0, 1, 0), -yaw);
    this.space.position.set(position.x, position.y, position.z).negate().applyQuaternion(this.space.quaternion);
    this.centred = true;
  }
  recenter = () => {
    this.centred = false;
    this.blink();
  };
  /** What the hands' buttons mean just now. */
  answer(now) {
    const g = this.g, { left: l, right: r } = this.hands, m = this.menu, hit2 = (bit) => l.hit(bit) || r.hit(bit);
    if (this.loading || this.wanted !== this.here) return;
    if (g.phase === "live") {
      if (r.hit(handBit.high) || hit2(handBit.menu)) return g.pause();
      if (this.waiting && (hit2(handBit.trigger) || hit2(handBit.low))) return this.go();
      if (l.held(handBit.stick, now) > 0.6 || r.held(handBit.stick, now) > 0.6) {
        for (const h of [l, r]) h.since[handBit.stick] = Infinity;
        this.recenter();
      }
      return;
    }
    if (!m.open) return;
    if (now < this.quiet) {
      // A stick that's still pushed counts from its next push.
      for (const h of [l, r]) {
        this.hands.flick(h, now);
        h.next = Infinity;
      }
      return;
    }
    if (hit2(handBit.high) || hit2(handBit.menu)) return g.action("back", -1, "xr");
    if (hit2(handBit.low)) return g.action("ok", -1, "xr");
    const way = this.hands.flick(l, now, true) || this.hands.flick(r, now, true);
    if (way) {
      m.rest(now);
      return g.action({ "-1": "up", 1: "down", "-2": "left", 2: "right" }[way], -1, "xr");
    }
    m.point(now, this.hands);
  }
  /** The driver is ready. */
  go() {
    this.waiting = false;
    this.greeted = true;
    this.card(false);
    this.hands.boundary();
    // Whoever keeps the trigger pulled means to be off as the lights go out.
    this.hands.gasHeld = 0;
    this.hands.jolt(0.3, 30);
  }
  race(now, dt) {
    const g = this.g, before = performance.now(), { hands } = this;
    hands.wheel.lock = this.likes.lock * Math.PI / 180;
    hands.wheel.seat(g.player.entry.model);
    hands.drive(now, dt, this.waiting || g.count < 0);
    if (!this.waiting && this.settle === 0) g.advance(dt);
    g.physics = performance.now() - before;
    if (g.phase !== "live") {
      // It's over, and the hands are still driving: none of that is an answer to the menu.
      this.quiet = now + 700;
      return;
    }
    if (!hands.steered && hands.live && !this.taught && g.world.time > 2.2 && g.player.speed > 3) {
      this.taught = true;
      this.menu.tell(t("vr.hold"), 6, () => g.phase === "live" && !hands.steered);
    }
    g.input.extras.frame(g.player, 0);
    g.trial.update();
    // The driving line on the road, for whoever has it on.
    g.debug.update(g.world, g.player, g.view, "off");
    g.sound.update(g.world, [0], true);
    hands.rumble(g.player, now);
  }
  /** Something happened to the player's car: they feel it. */
  felt(e2) {
    const { hands } = this;
    if (!hands.live) return;
    if (e2.kind === "contact" || e2.kind === "rail") hands.jolt(clamp(0.25 + e2.value / 9), 90);
    else if (e2.kind === "shift") hands.right.feel(0.3, 22);
  }
  /** Anything but the hands: a keyboard, a gamepad, a wheel. True when there's nothing more to do about it. */
  action(a, id, code2) {
    if (!this.active) return false;
    if (this.loading || !this.visible) return true;
    const g = this.g;
    if (a === "camera") {
      this.recenter();
      return true;
    }
    if (g.phase !== "live") return false;
    if (this.waiting && (a === "ok" || a === "gearup")) this.go();
    else if (a === "hud") {
      this.likes.bare = !this.likes.bare;
      this.keep();
    } else if (a === "diagnostics") this.showRate = !(this.showRate ?? g.settings.fps);
    else return false;
    return true;
  }
  /** Bare hands, a gaze or a tap: they point and choose, on headsets that work that way. */
  tap(e2) {
    const { left: l, right: r } = this.hands, s = e2.inputSource;
    if (!this.menu?.open || !this.here || this.loading || performance.now() < this.quiet || (s === l.source || s === r.source) && s.gamepad) return;
    if (this.waiting && this.g.phase === "live") return this.go();
    const pose = e2.frame.getPose(s.targetRaySpace, this.g.view.r.xr.getReferenceSpace());
    if (!pose) return;
    const { position: p, orientation: q2 } = pose.transform, o = this.here.origin;
    const hit2 = this.menu.touch(V(p.x, p.y, p.z).applyQuaternion(o.quaternion).add(o.position), V(0, 0, -1).applyQuaternion(vrTurn.set(q2.x, q2.y, q2.z, q2.w)).applyQuaternion(o.quaternion));
    hit2?.board.zone(hit2.x, hit2.y)?.press(hit2.x);
  }

  // ---- As sharp as it stays smooth ------------------------------------------------------------------------------------

  /** Which of the likes says how sharp the place is where the player is now: the garage and the road each find their own. */
  get pace() { return this.here === this.seat ? "found" : this.here === this.lobby ? "room" : ""; }
  paces = { found: { least: 0.5, most: 0.93, step: 0.08 }, room: { least: 0.6, most: 1, step: 0.1 } };
  picture() {
    const { r } = this.g.view, { pace, likes } = this;
    this.since = 0;
    // The dark in between is drawn at whatever size the last place was: every other size is new memory.
    if (!pace) return;
    r.eyeScale = likes.sharp || likes[pace];
    r.xr.setFoveation(pace === "found" ? 0.5 : 0);
  }
  measure(now, dt) {
    const g = this.g, { pace, likes } = this, racing2 = pace === "found";
    if (!pace || !(dt > 0) || this.shade > 0 || !this.visible || racing2 && (!g.playing || this.waiting)) {
      this.since = 0;
      return;
    }
    if (!this.since) Object.assign(this, { since: now, frames: 0, late: 0 });
    const beat = 1 / (this.session.frameRate || 72);
    this.frames++;
    if (dt > beat * 1.45) this.late++;
    const passed = now - this.since;
    if (passed < 3000) {
      if (passed > 900 && racing2) this.measured = Math.round(this.frames * 1000 / passed);
      return;
    }
    if (racing2) this.measured = Math.round(this.frames * 1000 / passed);
    const share = this.late / this.frames, p = this.paces[pace], was = likes[pace];
    this.since = 0;
    if (likes.sharp) return;
    p.calm = share < 0.01 ? (p.calm ?? 0) + 1 : 0;
    if (share > 0.1) {
      const helped = !(p.stepped && share > p.stepped * 0.8);
      if (racing2 && !likes.light && (!helped || was <= 0.58)) {
        // It isn't the size of the picture, or not only: less to draw, then.
        likes.light = true;
        p.stepped = 0;
        this.keep();
      } else if (helped && was > p.least) {
        // A smaller picture, unless the last step down didn't help.
        p.top = Math.min(p.top ?? Infinity, was - 0.01);
        likes[pace] = Math.max(p.least, was - p.step);
        p.stepped = share;
      }
    } else {
      if (share < 0.05) p.stepped = 0;
      // All on time for a while: a sharper one, each size once.
      if (p.calm > 3 && was < p.most && was + 0.07 < (p.top ?? Infinity)) {
        likes[pace] = Math.min(p.most, was + 0.07);
        p.calm = 0;
      }
    }
    if (likes[pace] !== was) {
      likes[pace] = Math.round(likes[pace] * 100) / 100;
      this.picture();
      this.keep();
    }
  }
  /** The settings that only matter with a headset on. */
  options = (back) => {
    const g = this.g, { likes } = this, set2 = (k) => (v) => {
      likes[k] = v;
      this.keep();
      this.picture();
    };
    g.menu.open({ name: "vroptions", title: "VR", sub: t("menu.settings"), back, choices: [
      cycle("vrsteer", t("control.steer"), [true, false], () => likes.wheels, set2("wheels"), (v) => t(v ? "vr.both" : "key.left"), t("vr.steerhelp")),
      cycle("vrlock", t("vr.turn"), [60, 90, 120, 180], () => likes.lock, set2("lock"), (v) => v + "°", t("vr.turnhelp")),
      slider("vrraise", t("vr.raise"), -0.12, 0.12, 0.01, () => likes.raise, set2("raise"), "m", 0),
      toggle("vrtunnel", t("vr.tunnel"), () => likes.tunnel, set2("tunnel"), t("vr.tunnelhelp")),
      cycle("vrsharp", t("vr.sharp"), [0, 0.58, 0.72, 0.86, 1], () => likes.sharp, set2("sharp"), (v) => v ? Math.round(v * 100) + " %" : t("option.auto"), t("vr.sharphelp")),
      cycle("vrdash", t("setting.hud"), [false, true], () => likes.bare, set2("bare"), (v) => t(v ? "option.minimal" : "option.full")),
      g.prefs.flag("vibration"),
      g.prefs.flag("fps"),
      button("vrcentre", this.recenter, t("vr.recenter"), t("vr.recenterhelp"))
    ] });
  };
  /** What a headset can't show, or has no use for. */
  barred = new Set(["about", "language", "multi", "table", "compare", "replay", "photo", "portrait", "show", "inspect", "closeups", "view", "dev", "display", "controller", "wheel", "hide"]);
}


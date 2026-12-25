// src/platform/round.ts
var Round = class {
  constructor(info2, hub) {
    this.info = info2;
    this.hub = hub;
    this.shared = info2.mode === "shared-world";
    this.ghost = info2.mode === "ghost";
    this.selfReport = info2.mode === "parallel" || this.ghost;
    this.period = 1e3 / (this.ghost ? 30 : 40);
    const seed = hub.rng(info2.moment || "race")() * 4294967296 >>> 0;
    const spec = sessionSpec(info2, seed), w = this.w = makeWorld(spec);
    this.seat = info2.server ? -1 : w.cars.findIndex((c) => c.entry.id === info2.me);
    if (info2.mode === "moments") this.seat = 0;
    this.home = w.cars[this.seat];
    if (!this.home && !info2.server) throw new Error("52in1 seat");
    if (this.shared && !info2.isHost) this.prediction = new Prediction(w, this.home);
    for (const p of info2.players) this.active.add(p.id);
    for (const c of w.cars) {
      if (c === this.home) continue;
      const id = c.entry.id;
      if (this.shared && info2.isHost && c.entry.seat >= 0) this.inputs.set(id, new RemoteInput());
      if (this.ghost || this.prediction) this.ghosts.set(id, new Samples3(w, c));
    }
  }
  info;
  hub;
  w;
  seat;
  home;
  shared;
  ghost;
  selfReport;
  active = /* @__PURE__ */ new Set();
  ghosts = /* @__PURE__ */ new Map();
  inputs = /* @__PURE__ */ new Map();
  ack = /* @__PURE__ */ new Map();
  prediction;
  impacts = new Confirmations();
  timing = new TimingSignals();
  lastWorld = -1;
  current = -1;
  updated = -1;
  sourceTick = -1;
  progressAt = 0;
  nextSend = 0;
  period = 25;
  nextSignal = -4;
  nextPose = 0;
  stats = { joins: 0, starts: 0, good: 0, late: 0, dropped: 0, sent: 0, maxBytes: 0, results: 0, progress: 0, highDebt: 0, firstSend: -1, lastSend: -1, cleaned: false };
  started = false;
  ended = false;
  terminal = false;
  timeout = false;
  green = false;
  loaded = false;
  reason = "";
  timer = 0;
  unsub = [];
  physicsMs = 0;
  read = neutral;
  onPoll = () => {
  };
  onLaunch = () => {
  };
  onSignal = () => {
  };
  onEvent = () => {
  };
  onEnd = () => {
  };
  label = (m) => m + " m";
  pointsLabel;
  timeLabel;
  far = 0;
  attach() {
    const on = (key2, f) => this.unsub.push(this.hub.on(key2, f));
    on("start", () => {
      if (this.started || this.ended) return;
      this.started = true;
      this.onLaunch();
      this.stats.starts++;
      this.clock();
    });
    on("message", this.receive);
    on("leave", this.leave);
    on("time-up", this.timeUp);
    on("end", this.end);
  }
  ready() {
    if (this.loaded || this.ended) return;
    this.loaded = true;
    this.stats.joins++;
    this.hub.ready();
  }
  clock = () => {
    if (this.ended) return;
    try {
      const ms2 = this.hub.time();
      this.pump(ms2);
      if (this.ended) return;
      const debt = Math.floor(this.hub.time() * 0.12) - this.w.tick;
      const lag = Number.isFinite(ms2) && (this.shared || this.ghost) && ms2 >= this.nextSend;
      this.timer = window.setTimeout(this.clock, (debt > 0 && !this.w.over || lag) && !this.timeout ? 0 : ms2 < -120 ? 12 : 6);
    } catch (e2) {
      this.hub.fail(String(e2));
      this.end({ reason: "error" });
    }
  };
  stopClock() {
    clearTimeout(this.timer);
    this.timer = 0;
  }
  pump(ms2) {
    if (this.ended || !this.started || !Number.isFinite(ms2) || this.timeout) return;
    this.onPoll();
    const signal5 = Math.min(0, Math.floor(ms2 / 1e3));
    if (signal5 > this.nextSignal && signal5 >= -3) {
      this.nextSignal = signal5;
      this.onSignal(signal5);
    }
    if (ms2 < 0) return;
    this.green = true;
    const w = this.w, here = this.home, h = this.info;
    const due = Math.floor(ms2 * 0.12);
    const before = performance.now();
    // A hidden page's clock ticks once a second, and everyone still races on this one's: it catches up in one go then.
    const hidden = typeof document !== "undefined" && document.hidden;
    const count2 = Math.min(hidden ? 480 : 54, Math.max(0, due - w.tick));
    this.stats.highDebt = Math.max(this.stats.highDebt, due - w.tick);
    const streaming = this.shared || this.ghost;
    if (streaming && ms2 - this.nextSend >= (this.ghost ? 55 : 80) * this.period) {
      this.nextSend = ms2;
      this.nextPose = due;
    }
    let quota = hidden ? 60 : 10;
    const sendDue = () => {
      if (!streaming || ms2 < this.nextSend || quota <= 0 || this.ended || !w.over && w.tick < this.nextPose) return;
      this.transmit(ms2, this.nextPose);
      this.nextSend += this.period;
      this.nextPose += this.ghost ? 4 : 3;
      quota--;
    };
    sendDue();
    for (let i = 0; i < count2 && !w.over; i++) {
      const u = here && here.timing.finish < 0 ? this.read() : neutral();
      if (this.prediction) {
        this.prediction.advance(u);
      } else if (this.shared) {
        const commands = [];
        for (const c of w.cars) if (c.entry.seat >= 0 && c.active) {
          const id = c.entry.id;
          if (c === here) commands[c.entry.seat] = u;
          else {
            const input = this.inputs.get(id);
            commands[c.entry.seat] = input.take(c, ms2, w.tick);
            this.ack.set(id, input.ack);
          }
        }
        step(w, commands);
      } else step(w, [u]);
      // Whoever drives through the box was never closer to standing in it.
      if (w.goal) this.far = w.goal.test.box ? achieved(w) : Math.max(this.far, achieved(w));
      for (const e2 of w.events) {
        if (this.shared) {
          if (this.info.isHost) this.impacts.keep(e2);
          else if (confirmed(e2)) continue;
        }
        this.onEvent(e2);
      }
      w.events.length = 0;
      if (w.tick >= this.nextPose) sendDue();
      if (!quota || w.over || performance.now() - before >= (hidden ? 150 : 8)) break;
    }
    this.physicsMs = performance.now() - before;
    if (this.selfReport && !this.terminal && ms2 >= this.progressAt && (!this.stats.progress || w.over || due - w.tick < 18)) {
      const score = this.score;
      this.hub.progress({ score, label: this.label(score).slice(0, 24) });
      this.stats.progress++;
      this.progressAt = (Math.floor(ms2 / 1e3) + 1) * 1e3;
    }
    if (streaming && w.over) while (quota && ms2 >= this.nextSend && !this.ended) sendDue();
    if (!this.terminal && (w.over || w.goal?.done || this.selfReport && here.timing.finish >= 0)) this.report(false, ms2);
  }
  get score() {
    return Math.max(0, Math.floor(this.home?.timing.credit || 0));
  }
  transmit(ms2, pose4 = Math.floor(ms2 * 0.12), last = false) {
    if (this.ended || this.timeout || ms2 < 0 || !this.green) return;
    const data = this.ghost ? [0, this.w.over ? Math.max(this.w.tick, pose4) : this.w.tick, row(this.home, 0, true)] : this.prediction ? this.prediction.controls.packet(this.w.tick) : this.impacts.frame(snapshot(this.w, this.ack));
    const size4 = JSON.stringify(data).length;
    this.stats.maxBytes = Math.max(size4, this.stats.maxBytes);
    if (this.hub.send(data, this.prediction ? { to: this.info.host, reliable: false } : { reliable: last })) {
      if (this.shared && this.info.isHost) this.lastWorld = this.w.tick;
      if (this.stats.firstSend < 0) this.stats.firstSend = ms2;
      this.stats.sent++;
      this.stats.lastSend = ms2;
    } else this.stats.dropped++;
  }
  receive = (data, from, { sent } = {}) => {
    if (this.ended || this.timeout || !this.started || from === this.info.me || !Number.isInteger(from)) return;
    const ms2 = this.hub.time(), limit = Math.max(0, Math.ceil(ms2 * 0.12) + 48);
    if (ms2 < -40) return;
    const w = this.w;
    let ok = false;
    if (this.ghost) {
      const s = this.ghosts.get(from);
      if (s && this.active.has(from) && validGhost(data, from, -1, tickMax)) {
        const at3 = s.at(data[1], sent ?? ms2, limit);
        ok = at3 >= 0 && at3 <= limit && s.receive(at3, data[2], ms2);
      }
    } else if (this.prediction) {
      const received = from === this.info.host ? readFrame(data, w, this.current, limit) : void 0;
      if (received) {
        const shared = received.frame;
        this.current = shared[1];
        w.grace = shared[3] < 0 ? -1 : shared[3] * DT;
        for (const r of shared[4]) {
          if (r[0] === this.info.me) {
            this.prediction.reconcile(r, this.current);
            continue;
          }
          const remote = this.ghosts.get(r[0]);
          if (!remote || !remote.c.active) continue;
          const c = remote.c, prev = c.now;
          adopt(w, c, r);
          observeTime(w, c, this.current * DT);
          c.prev = c.now = prev;
          remote.receive(this.current, r, ms2);
        }
        w.order = w.cars.filter((c) => c.active).sort((a, b) => a.timing.rank - b.timing.rank || a.entry.id - b.entry.id);
        w.order.forEach((c, i) => c.timing.prior = c.timing.rank = i + 1);
        for (const e2 of received.events) if (w.cars.some((c) => c.active && c.entry.id === e2.actor) && (e2.other < 0 || w.cars.some((c) => c.active && c.entry.id === e2.other))) this.onEvent(e2);
        this.timing.deliver(this.home, this.onEvent);
        ok = true;
      }
    } else if (this.shared && this.active.has(from)) {
      ok = !!this.inputs.get(from)?.read(data, ms2, limit, w.tick);
    }
    if (!ok) {
      this.stats.late++;
      return;
    }
    this.updated = ms2;
    this.sourceTick = this.ghost ? this.ghosts.get(from).latest : this.prediction ? this.current : this.inputs.get(from).tick;
    this.stats.good++;
  };
  leave = ({ id }) => {
    if (this.ended || !this.active.has(id)) return;
    this.active.delete(id);
    this.inputs.delete(id);
    this.ack.delete(id);
    this.ghosts.delete(id);
    if (this.ghost || this.shared) {
      this.impacts.remove(id);
      for (const c of this.w.cars) if (c.entry.pair === id) {
        this.ghosts.delete(c.entry.id);
        this.impacts.remove(c.entry.id);
      }
      removeSeat(this.w, id);
      if (this.green && !this.timeout && !(this.shared && this.info.host === id)) {
        this.transmit(this.hub.time());
        if (this.shared && this.w.over) this.report(false, this.hub.time());
      }
    }
  };
  timeUp = () => {
    if (this.ended || this.timeout) return;
    this.timeout = true;
    this.report(true, Math.max(0, this.hub.time()));
  };
  report(timeout, ms2) {
    if (this.terminal || this.ended || !Number.isFinite(ms2) || ms2 < 0) return;
    if (this.shared) {
      if (!this.info.isHost) return;
      if (!timeout) this.transmit(ms2, void 0, true);
      this.terminal = true;
      this.stats.results++;
      this.hub.finish(standings(this.w, this.pointsLabel, this.timeLabel));
    } else {
      this.terminal = true;
      this.stats.results++;
      const time = Math.max(1, Math.round(ms2));
      if (this.selfReport) {
        const { finish } = this.home.timing;
        // The moment the line was crossed, not the one this page came to say so.
        this.hub.result(!timeout && finish >= 0 ? { time: clamp(Math.round(finish * 1e3), 1, time) } : { score: this.score });
      } else {
        const { goal } = this.w, won = !timeout && goal.won;
        this.hub.result({ won, time: clamp(Math.round(goal.time * 1e3), 1, time), score: won ? 100 : Math.min(99, Math.floor(this.far * 100)), target: 100, label: "%" });
      }
    }
  }
  end = ({ reason }) => {
    if (this.ended) return;
    this.ended = true;
    this.reason = reason;
    this.stopClock();
    for (const off of this.unsub) off?.();
    this.unsub.length = 0;
    this.ghosts.clear();
    this.inputs.clear();
    this.onEnd();
    this.stats.cleaned = true;
  };
  inspect() {
    const h = this.info, w = this.w, c = this.home;
    return {
      scene: this.ended ? "end" : this.green ? "live" : "grid",
      menu: "",
      mode: h.mode,
      play: h.play,
      server: !!h.server,
      host: !!h.isHost,
      me: h.me,
      round: h.round,
      moment: h.moment,
      world: {
        tick: w.tick,
        seed: w.spec.seed,
        s: c?.s,
        rank: c?.timing.rank,
        gear: c?.gear,
        route: w.spec.route,
        weather: w.spec.weather,
        rule: w.spec.rule,
        laps: w.spec.laps,
        cars: w.cars.filter((v) => v.active).map((v) => ({ id: v.entry.id, model: v.entry.model, x: v.x, z: v.z, ghost: v.ghost, s: v.s, speed: v.speed, steer: v.angle, finish: v.timing.finish, seat: v.entry.seat, rank: v.timing.rank, gate: v.timing.gate, pit: v.service.state, tyre: v.setup.tyre, booking: v.service.tyre }))
      },
      input: c?.raw,
      stats: { ...this.stats, age: this.updated < 0 ? -1 : this.hub.time() - this.updated, sourceTick: this.sourceTick, frames: this.prediction?.history.length, snapshots: this.prediction?.snapshots, replay: this.prediction?.replayed },
      goal: w.goal ? { id: w.goal.test.id, done: w.goal.done, won: w.goal.won } : null,
      terminal: this.terminal,
      ended: this.ended,
      reason: this.reason
    };
  }
};


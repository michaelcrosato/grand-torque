// src/platform/prediction.ts
var Prediction = class {
  constructor(w, c) {
    this.w = w;
    this.c = c;
  }
  w;
  c;
  controls = new Commands();
  history = [];
  corrections = 0;
  replayed = 0;
  snapshots = 0;
  lastSeq = 0;
  error = { x: 0, z: 0, yaw: 0 };
  lastTick = -1;
  /** The gear change the car was keeping (see powertrain) when the host had last heard from here. */
  waiting = 0;
  advance(input) {
    const { w, c, controls: controls2, history: history2 } = this;
    const before = c.serial;
    controls2.sample(input.reset && guided(c) ? { ...input, reset: false } : input);
    w.tick++;
    w.time = w.tick / HZ;
    predictTick(w, c, input);
    history2.push({ tick: w.tick, seq: controls2.num + 1, input, returnFrom: before === c.serial ? void 0 : before % 1024, waiting: c.waiting });
    if (history2.length > 120) history2.shift();
  }
  reconcile(row2, stamp) {
    const { w, c, error, history: history2 } = this;
    if (stamp <= this.lastTick || row2[1] < this.lastSeq) return;
    this.lastTick = stamp;
    this.lastSeq = row2[1];
    this.snapshots++;
    const old = c.now, priorReset = c.reset;
    const live = { time: w.time, tick: w.tick, events: w.events, stamps: w.stamps };
    while (history2.length && history2[0].seq <= row2[1]) this.waiting = history2.shift().waiting;
    adopt(w, c, row2);
    c.waiting = c.shift ? this.waiting : 0;
    observeTime(w, c, stamp * DT);
    const backlog = history2.length;
    for (let i = 0; i < 4; i++) c.wheels[i].angle = old.spin[i] - c.wheels[i].omega * backlog * DT;
    c.dist = 0;
    c.rise = 0;
    c.rollRate = 0;
    c.pitchRate = 0;
    w.tick = live.tick - backlog;
    w.events = [];
    w.stamps = /* @__PURE__ */ new Map();
    const had = c.timing.finish;
    for (let j = history2.length - backlog; j < history2.length && had < 0; j++) {
      w.tick++;
      w.time = w.tick * DT;
      const frame2 = history2[j];
      c.reset = frame2.returnFrom === c.serial % 1024 ? holdReset : -1;
      predictTick(w, c, frame2.input);
      frame2.waiting = c.waiting;
      this.replayed++;
    }
    Object.assign(w, live);
    c.reset = guided(c) ? 0 : priorReset;
    c.timing.finish = had;
    c.prev = c.now = pose(c);
    if (old.serial !== c.serial || sq(old.x - c.x) + sq(old.z - c.z) > 36) {
      error.x = error.z = error.yaw = 0;
    } else {
      error.x = clamp(error.x + old.x - c.x, -3, 3);
      error.z = clamp(error.z + old.z - c.z, -3, 3);
      error.yaw = clamp(error.yaw + angle(old.yaw - c.yaw), -0.35, 0.35);
      this.corrections++;
    }
  }
  correct(dt) {
    const e2 = this.error, decay = Math.exp(-dt * 23);
    e2.x *= decay;
    e2.z *= decay;
    e2.yaw *= decay;
    return e2;
  }
};


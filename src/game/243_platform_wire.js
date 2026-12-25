// src/platform/wire.ts
function sessionSpec(info2, seed) {
  const { mode, play, players, me } = info2;
  const roster = players.map((p) => ({ id: p.id, name: String(p.name), color: /^#[a-f0-9]{6}$/i.test(p.color) ? p.color : "#e8443a" }));
  if (mode === "shared-world") {
    const team = play === "co-op";
    return event({
      id: "session",
      rule: team ? "team" : "versus",
      humans: roster.length,
      roster,
      route: team ? "ridge" : "coast",
      laps: 2,
      grid: team ? roster.length * 2 : roster.length,
      model: "brina",
      light: "morning",
      start: "standing",
      online: true,
      stock: true,
      weather: "damp",
      seed
    });
  }
  const local2 = roster.find((a) => a.id === me);
  if (mode === "moments") {
    const e3 = event({ id: "test", goal: info2.moment, stock: true, seed, online: true });
    e3.grid[0].name = local2.name;
    e3.grid[0].color = local2.color;
    return e3;
  }
  const e2 = event({ id: "session", rule: mode, roster: [local2], route: "coast", model: "sera", laps: 1, start: "flying", light: "morning", weather: "clear", stock: true, online: true, seed });
  if (mode === "ghost") {
    for (const peer of roster) if (peer.id !== me) {
      const a = entry("sera", peer.id, -1);
      a.look.paint = peer.color;
      a.look.stripe = 1;
      a.look.number = peer.id + 1;
      a.ghost = true;
      a.speed = 100 / 3.6;
      a.name = peer.name;
      a.color = peer.color;
      e2.grid.push(a);
    }
  }
  return e2;
}
/** How much of a challenge is done, from 0 to 1. */
function achieved(w) {
  const { test: a, hold, metric } = w.goal, c = w.cars[0];
  if (a.id === "launch") return clamp(courseSpeed(c) * 3.6 / a.target);
  if (a.id === "draft") return clamp(hold / a.hold);
  if (a.id === "pass") return clamp(1 - metric / (a.leader[0] + 2 * c.data.length));
  const end2 = a.end ?? (a.box ? (a.box[0] + a.box[1]) / 2 : (a.gates ?? a.beats).at(-1)[0]);
  return clamp(1 - Math.abs(end2 - c.s) / (end2 - a.start));
}
function standings(w, pointsLabel, timeLabel) {
  const humans = w.order.filter((r) => r.active && r.entry.seat >= 0);
  if (w.spec.rule === "team") {
    const team = teamScore(w), standings2 = [humans.map((c) => c.entry.id)];
    const stats = pointsLabel ? Object.fromEntries(humans.map((c) => [c.entry.id, { [pointsLabel]: team.points[w.order.indexOf(c)] }])) : void 0;
    return { standings: standings2, won: team.won, ...stats ? { stats } : {} };
  }
  const groups2 = [], scores = {};
  let last;
  for (const c of humans) {
    const t2 = c.timing, id = c.entry.id;
    if (!last || Math.abs(comparePlace(last, c)) > 1e-5) groups2.push([]);
    groups2.at(-1).push(id);
    scores[id] = t2.finish >= 0 ? Math.round(w.track.L * w.spec.laps * 100) / 100 : Math.max(0, Math.floor(t2.credit * 100) / 100);
    last = c;
  }
  const times2 = timeLabel ? humans.filter((c) => c.timing.finish >= 0).map((c) => [c.entry.id, { [timeLabel]: formatTime(c.timing.finish) }]) : [];
  return { standings: groups2, scores, ...times2.length ? { stats: Object.fromEntries(times2) } : {} };
}
var round = Math.round;
var flags = ["out", "request", "in", "box", "leave"];
var num = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
var tickMax = 60 * 60 * HZ * 4;
var limits = [
  [0, 11],
  [0, 1e6],
  [-1e5, 1e5],
  [-1e5, 1e5],
  [-3142, 3142],
  [-32768, 32767],
  [-32768, 32767],
  [-131072, 131071],
  [-1500, 1500],
  [0, 10200],
  [0, 1400],
  [-1, 16383],
  [0, 65535],
  [-2e6, 2e6],
  [0, 2047],
  [-1, tickMax],
  [-5e3, 5e3],
  [-5e3, 5e3],
  [-5e3, 5e3],
  [-5e3, 5e3],
  [0, 960],
  [0, 30299],
  [0, 49999],
  [0, tickMax],
  [-2e6, 2e6],
  [0, 100],
  [-600, 600],
  [-600, 600],
  [0, 511],
  [0, 4095],
  [0, 100],
  [-1e3, 1e3],
  [1, 12],
  [0, 127],
  ...[0, 1, 2, 3].map(() => [0, 255]),
  ...[0, 1, 2, 3].map(() => [-180, 48]),
  [0, 2097151],
  ...[0, 1, 2, 3, 4].map(() => [0, 1e3 * 60 * 60 * 4]),
  [-2e6, 2e6],
  ...[0, 1, 2].map(() => [0, 1e3 * 60 * 60 * 4]),
  [0, 960],
  [0, 960],
  [0, 960],
  [0, pullTicks]
];
var carFields = new Fields(limits);
function row(c, ack = 0, ghost = false) {
  const t2 = c.timing, j = c.service, f = c.wheels, command = c.raw;
  const bits2 = +t2.armed + 2 * +t2.clean + 8 * +(c.shield > 0) + 16 * +command.hand + 32 * +c.canReverse + c.serial % 1024 * 64;
  const condition = round(clamp(f.reduce((v, d) => v + d.temp, 0) * 0.25, 0, 299)) * 101 + round(clamp(f.reduce((v, d) => v + d.wear, 0) * 0.25) * 100);
  const last = t2.laps.at(-1), first = t2.lap > 1 ? t2.laps.at(-2) : void 0;
  const sector = Number(t2.valid) + Number(!!last?.legal) * 2 + (t2.section << 2) + 16 * round(clamp(t2.off * 100, 0, 255)) + 4096 * round(clamp(t2.wrong * 100, 0, 255)) + Number(!!first?.legal) * 1048576;
  const service2 = flags.indexOf(j.state) * 8192 + tyreNames.indexOf(j.tyre) * 2048 + tyreNames.indexOf(c.setup.tyre) * 512 + round(clamp(j.elapsed, 0, 5) * 100);
  return [
    c.entry.id,
    ack,
    round(c.x * 100),
    round(c.z * 100),
    round(angle(c.yaw) * 1e3),
    round(100 * c.vx),
    round(100 * c.vz),
    round(1e3 * c.yawRate),
    round(1e3 * c.angle),
    round(c.gas * 100) * 101 + round(c.brake * 100),
    round(c.rpm * 0.1),
    packGear(c),
    bits2,
    round(c.s * 100),
    t2.lap * 128 + t2.gate,
    t2.finish < 0 ? -1 : round(t2.finish * HZ),
    ...f.map((d) => round(d.omega * 5)),
    round(f[0].disc),
    condition,
    service2,
    round(t2.lapStart * HZ),
    round(t2.safe * 100),
    round(clamp(c.boost) * 100),
    round(c.pitch * 1e3),
    round(c.roll * 1e3),
    round(c.shift * 1e3),
    round(1e3 * clamp(c.shield, 0, 4.095)),
    round(c.draft * 100),
    round(c.steer * 1e3),
    t2.rank,
    round(c.limiter * 1e3),
    ...f.map((v) => round(100 * clamp(Math.hypot(v.alpha, v.slip), 0, 2.55))),
    ...f.map((v) => round(1e3 * v.stroke)),
    sector,
    ...[t2.splits[0], t2.splits[1], last?.sectors[0], last?.sectors[1], last?.sectors[2]].map((s) => round(1e3 * (s || 0))),
    // A ghost reports whole completed metres. Rounding 127.999 to 128 on
    // the wire would disagree with both its own HUD and the hub result.
    ghost ? Math.floor(100 * t2.credit) : round(100 * t2.credit),
    ...[0, 1, 2].map((i) => round(1e3 * (first?.sectors[i] || 0))),
    round(f[1].disc),
    round(f[2].disc),
    round(f[3].disc),
    round((c.handle ?? 0) * pullTicks)
  ];
}
function isRow(v) {
  return Array.isArray(v) && v.length === limits.length && limits.every(([lo, hi], i) => num(v[i], lo, hi)) && (v[42] >> 2 & 3) < 3 && validGate(v[11]) && v[22] >> 13 < flags.length && (v[22] >> 11 & 3) < 3 && (v[22] >> 9 & 3) < 3;
}
function snapshot(w, ack) {
  return [
    2,
    w.tick,
    1,
    w.grace < 0 ? -1 : round(w.grace * HZ),
    w.cars.filter((c) => c.active).map((c) => row(c, ack.get(c.entry.id) || 0))
  ];
}
function validSnapshot(v, w, prior, limit) {
  if (!Array.isArray(v) || v.length !== 5 || v[0] !== 2 || !num(v[1], prior + 1, limit) || v[2] !== 1 || !num(v[3], -1, tickMax) || !Array.isArray(v[4])) return false;
  if (!v[4].length || v[4].length > w.cars.length) return false;
  const ids = /* @__PURE__ */ new Set(), places = /* @__PURE__ */ new Set();
  for (const x of v[4]) {
    if (!isRow(x) || ids.has(x[0]) || !w.cars.some((c) => c.entry.id === x[0])) return false;
    if (x[14] % 128 >= w.track.gates.length || x[14] >> 7 > w.spec.laps) return false;
    if (x[32] > v[4].length || places.has(x[32])) return false;
    places.add(x[32]);
    ids.add(x[0]);
  }
  return !w.cars.some((c) => c.active && !ids.has(c.entry.id));
}
function validGhost(v, id, prior, limit) {
  return Array.isArray(v) && v.length === 3 && v[0] === 0 && num(v[1], prior + 1, limit) && isRow(v[2]) && v[2][0] === id;
}
var windowSize = 8;
var resetTicks = Math.floor(holdReset / DT) + 1;
var gearMask = (1 << windowSize) - 1;
var pitMask = (1 << windowSize * 3) - 1;
var Commands = class {
  num = 0;
  shift = 0;
  direction = 0;
  pit = 0;
  select = 0;
  reset = 0;
  holding = 0;
  held = neutral();
  sample(u) {
    if (u.shift) {
      this.shift++;
      this.direction = this.direction * 2 + Number(u.shift > 0) & gearMask;
    }
    if (u.pit) {
      this.pit++;
      this.select = this.select * 8 + (u.pit < 0 ? 6 : u.pit) & pitMask;
    }
    if (u.reset) {
      if (this.holding >= 0 && (this.holding += DT) > holdReset) {
        this.reset++;
        this.holding = -1;
      }
    } else this.holding = 0;
    this.held = { ...u };
  }
  packet(tick) {
    const u = this.held;
    return [1, ++this.num, tick, round(u.steer * 1e3), round(u.gas * 100), round(u.brake * 100), +u.hand + 2 * +u.reset, this.shift, this.direction, this.pit, this.select, this.reset];
  }
};
var RemoteInput = class {
  seq = 0;
  ack = 0;
  tick = -1;
  ms = -1e5;
  shift = 0;
  pit = 0;
  reset = 0;
  press = false;
  gears = [];
  stops = [];
  held = neutral();
  /** What's for steps this page hasn't got to: a hidden one runs a second of them at once. */
  later = [];
  taken = 0;
  expire() {
    this.held = neutral();
    this.press = false;
    this.gears.length = this.stops.length = this.later.length = 0;
  }
  read(v, ms2, limit, at3 = Infinity) {
    if (!Array.isArray(v) || v.length !== 12 || v[0] !== 1 || !num(v[1], this.seq + 1, 1e6) || !num(v[2], Math.max(0, this.tick), limit)) return false;
    if (!num(v[3], -1e3, 1e3) || !num(v[4], 0, 100) || !num(v[5], 0, 100) || !num(v[6], 0, 3)) return false;
    const room = Math.max(0, v[2] - this.tick);
    if (!num(v[7], this.shift, Math.min(1e5, this.shift + room)) || !num(v[9], this.pit, Math.min(1e5, this.pit + room)) || !num(v[11], this.reset, 1e4)) return false;
    if (v[11] > Math.floor((v[2] + 1) / (resetTicks + 1)) || v[11] - this.reset > Math.ceil(room / resetTicks)) return false;
    if (!num(v[8], 0, (1 << Math.min(windowSize, v[7])) - 1) || !num(v[10], 0, (1 << 3 * Math.min(windowSize, v[9])) - 1)) return false;
    for (let j = 0; j < Math.min(windowSize, v[9]); j++) {
      const at3 = v[10] >>> j * 3 & 7;
      if (!at3 || at3 > 6) return false;
    }
    if (ms2 - this.ms > 350) this.expire();
    const next = neutral(), gears = [], stops = [], press = v[11] > this.reset;
    next.steer = v[3] / 1e3;
    next.gas = v[4] / 100;
    next.brake = v[5] / 100;
    next.hand = !!(v[6] & 1);
    next.reset = !!(v[6] & 2);
    for (let j = Math.min(windowSize, v[7] - this.shift) - 1; j >= 0; j--) gears.push(v[8] >>> j & 1 ? 1 : -1);
    for (let j = Math.min(windowSize, v[9] - this.pit) - 1; j >= 0; j--) {
      const at3 = v[10] >>> j * 3 & 7;
      stops.push(at3 === 6 ? -1 : at3);
    }
    this.shift = v[7];
    this.pit = v[9];
    this.reset = v[11];
    this.later.push({ tick: v[2], seq: v[1], held: next, gears, stops, press });
    if (v[2] <= at3 + 12) this.due(v[2]);
    this.seq = v[1];
    this.tick = v[2];
    this.ms = ms2;
    return true;
  }
  /** What's for the steps up to this one. */
  due(tick) {
    while (this.later.length && this.later[0].tick <= tick) {
      const { seq, held, gears, stops, press } = this.later.shift();
      this.held = held;
      this.taken = seq;
      this.gears.push(...gears);
      this.stops.push(...stops);
      this.press ||= press;
    }
    if (this.gears.length > windowSize) this.gears.splice(0, this.gears.length - windowSize);
    if (this.stops.length > windowSize) this.stops.splice(0, this.stops.length - windowSize);
  }
  take(c, ms2, at3 = Infinity) {
    if (ms2 - this.ms > 350) {
      this.expire();
      return neutral();
    }
    this.due(at3);
    const command = { ...this.held, reset: this.press };
    command.shift = this.gears.shift() ?? 0;
    command.pit = this.stops.shift() ?? 0;
    if (!this.gears.length && !this.stops.length) this.ack = this.taken;
    if (this.press) {
      c.reset = holdReset;
      this.press = false;
    }
    return command;
  }
};
function decodePose(w, c, p) {
  const x = p[2] * 0.01, z = p[3] * 0.01, s = p[13] * 0.01;
  const a = w.track.project(x, z, s);
  const j = p[22];
  const brake = p[9] % 101 * 0.01, discs2 = [p[20], p[52], p[53], p[54]];
  return {
    x,
    y: height(a, a.d),
    z,
    s,
    d: a.d,
    yaw: p[4] * 1e-3,
    speed: Math.hypot(p[5], p[6]) * 0.01,
    pitch: p[26] * 1e-3,
    roll: p[27] * 1e-3,
    steer: p[8] * 1e-3,
    gas: Math.floor(p[9] / 101) * 0.01,
    brake,
    ...unpackGear(p[11]),
    rpm: p[10] * 10,
    shift: p[28] * 1e-3,
    hand: !!(p[12] & 16),
    handle: p[55] / pullTicks,
    serial: p[12] >> 6,
    pit: flags[j >> 13],
    booking: tyreNames[j >> 11 & 3],
    fitted: tyreNames[j >> 9 & 3],
    boxTime: j >> 13 === 3 ? (j & 511) * 0.01 : -1,
    jack: j >> 13 === 3 ? liftAt((j & 511) * 0.01) : 0,
    vx: p[5] * 0.01,
    vz: p[6] * 0.01,
    yawRate: p[7] * 1e-3,
    invuln: p[29] * 1e-3,
    slip: Math.max(p[34], p[35], p[36], p[37]) * 0.01,
    heat: Math.max(...discs2),
    discs: discs2,
    wet: w.weather.average,
    boost: p[25] * 0.01,
    cut: p[33] * 1e-3,
    place: p[32],
    rubber: p.slice(34, 38).map((k) => k * 0.01),
    stroke: p.slice(38, 42).map((k) => k * 1e-3),
    spin: c.wheels.map((v) => v.angle)
  };
}
function adopt(w, c, p) {
  const q2 = decodePose(w, c, p), j = p[22], t2 = c.timing, r = w.track;
  c.s = q2.s;
  c.x = q2.x;
  c.z = q2.z;
  c.p = r.project(q2.x, q2.z, q2.s);
  c.d = q2.d;
  c.y = q2.y;
  c.yaw = q2.yaw;
  c.vx = q2.vx;
  c.vz = q2.vz;
  c.yawRate = q2.yawRate;
  velocity(c);
  c.angle = q2.steer;
  c.steer = p[31] * 1e-3;
  c.gear = q2.gear;
  c.fromGear = q2.fromGear;
  c.reach = q2.reach;
  c.handle = q2.handle;
  c.rpm = q2.rpm;
  c.shift = q2.shift;
  c.pitch = q2.pitch;
  c.roll = q2.roll;
  c.gas = q2.gas;
  c.brake = q2.brake;
  c.serial = q2.serial;
  c.shield = q2.invuln;
  c.heat = q2.heat;
  c.raw.hand = !!(p[12] & 16);
  c.canReverse = !!(p[12] & 32);
  c.draft = p[30] * 0.01;
  c.boost = p[25] * 0.01;
  c.limiter = p[33] * 1e-3;
  c.slip = q2.slip;
  c.wheels.forEach((wh, i) => {
    wh.omega = p[16 + i] * 0.2;
    wh.stroke = q2.stroke[i];
    wh.s = q2.s + wh.x;
    wh.d = q2.d + wh.z;
    wh.h = height(r.at(wh.s), wh.d);
    wh.temp = Math.floor(p[21] / 101);
    wh.wear = p[21] % 101 * 0.01;
    wh.disc = q2.discs[i];
  });
  c.service.state = flags[j >> 13];
  c.service.tyre = tyreNames[j >> 11 & 3];
  c.service.elapsed = (j & 511) * 0.01;
  c.setup.tyre = tyreNames[j >> 9 & 3];
  if (c.service.state === "box") c.service.jack = liftAt(c.service.elapsed);
  else c.service.jack = 0;
  t2.armed = !!(p[12] & 1);
  t2.clean = !!(p[12] & 2);
  t2.finish = p[15] < 0 ? -1 : p[15] / HZ;
  t2.lapStart = p[23] / HZ;
  const lap = p[14] >> 7, gate = p[14] % 128, marked = p[42];
  t2.gate = gate;
  t2.lap = lap;
  t2.gateS = t2.armed ? r.L * lap + (gate ? r.gates[gate - 1] : 0) : c.entry.station;
  t2.safe = p[24] * 0.01;
  t2.credit = p[48] * 0.01;
  t2.rank = t2.prior = p[32];
  t2.valid = !!(marked & 1);
  t2.off = (marked >> 4 & 255) * 0.01;
  t2.wrong = (marked >> 12 & 255) * 0.01;
  t2.section = marked >> 2 & 3;
  t2.splits = p.slice(43, 43 + t2.section).map((k) => k * 1e-3);
  t2.sectionStart = t2.lapStart + t2.splits.reduce((acc, v) => acc + v, 0);
  if (lap !== t2.laps.length) {
    t2.laps = [];
    t2.best = Infinity;
    let end2 = t2.lapStart;
    for (let i = 0; i < lap && i < 2; i++) {
      const slot3 = i ? 49 : 45;
      const sectors2 = p.slice(slot3, slot3 + 3).map((v) => v * 1e-3), time = sectors2[0] + sectors2[1] + sectors2[2];
      if (time > 0) {
        const legal = !!(marked & (i ? 1048576 : 2));
        t2.laps.unshift({ start: end2 - time, end: end2, time, sectors: sectors2, legal });
        if (legal) t2.best = Math.min(t2.best, time);
        end2 -= time;
      }
    }
  }
  c.prev = c.now = pose(c);
}
var Samples3 = class {
  constructor(w, c) {
    this.w = w;
    this.c = c;
  }
  w;
  c;
  frames = [];
  latest = -1;
  lastAt = -1;
  serial = -1;
  lagX = 0;
  lagZ = 0;
  /** By how many ticks its driver's clock is ahead of this page's: whose page was loaded again starts anew. */
  ahead = 0;
  /** A row's tick by this page's clock; `sent` is when it left, by the same clock. */
  at(tick, sent, limit) {
    const at3 = tick - this.ahead, far = 2 * HZ;
    if (at3 > limit || at3 < this.latest - far) {
      const ahead = Math.round(tick - sent * 0.12);
      this.ahead = Math.abs(ahead) < far ? 0 : ahead;
      this.frames = [];
      this.latest = -1;
    }
    return tick - this.ahead;
  }
  receive(tick, row2, now) {
    if (tick <= this.latest) return false;
    const q2 = decodePose(this.w, this.c, row2);
    if (q2.serial !== this.serial) this.frames = [];
    const prior = this.frames.at(-1);
    if (prior) {
      const gap = (tick - prior.tick) * DT;
      q2.spin = prior.pose.spin.map((v, i) => v + 0.1 * gap * (prior.row[16 + i] + row2[16 + i]));
    }
    this.frames.push({ tick, row: row2, pose: q2 });
    if (this.frames.length > 28) this.frames.shift();
    this.latest = tick;
    this.serial = q2.serial;
    this.lastAt = now;
    return true;
  }
  // Expose the last validated distance for the ghost display. Delayed
  // poses and these readouts never become inputs to the local race rules.
  progress(now) {
    const { name: name2, color: color5 } = this.c.entry, p = this.frames.at(-1)?.row;
    const finished = !!p && p[15] >= 0;
    const distance4 = p && (finished || now - this.lastAt < 1400) ? clamp(Math.floor(p[48] / 100), 0, Math.floor(this.w.track.L)) : -1;
    return { name: name2, color: color5, distance: distance4, finished };
  }
  show(now, dt) {
    const history2 = this.frames;
    if (!history2.length) return;
    const c = this.c, tick = (now - 198) * 0.12;
    while (history2.length > 2 && history2[1].tick < tick) history2.shift();
    const a = history2[0], b = history2[1] || a;
    const sample = tween(a.pose, b.pose, clamp((tick - a.tick) / Math.max(1, b.tick - a.tick)));
    const q2 = { ...sample, spin: sample.spin.slice() };
    const dtTail = clamp((tick - b.tick) * DT, 0, 0.24);
    if (dtTail) {
      q2.x += b.row[5] * 0.01 * dtTail;
      q2.z += b.row[6] * 0.01 * dtTail;
      q2.yaw += clamp(b.row[7] * 1e-3, -maxYawRate, maxYawRate) * dtTail;
      for (let i = 0; i < 4; i++) q2.spin[i] += dtTail * b.row[i + 16] * 0.2;
    }
    const h = c.now;
    if (h.serial === q2.serial && Math.hypot(h.x - q2.x, h.z - q2.z) < 6) {
      const res = 1 - Math.exp(-35 * dt);
      q2.x = lerp(h.x, q2.x, res);
      q2.z = lerp(h.z, q2.z, res);
      q2.yaw = mixAngle(h.yaw, q2.yaw, res);
    }
    const r = this.w.track;
    c.p = r.project(q2.x, q2.z, q2.s, dtTail ? 32 : 12);
    q2.s += wrap(c.p.s - q2.s, r.L);
    q2.d = c.p.d;
    q2.y = height(c.p, c.p.d);
    c.prev = c.now = q2;
    c.x = q2.x;
    c.y = q2.y;
    c.z = q2.z;
    c.yaw = q2.yaw;
    c.s = q2.s;
    c.d = q2.d;
    c.handle = q2.handle;
    c.raw.hand = !!q2.hand;
    c.slip = q2.slip;
    c.limiter = q2.cut ?? 0;
    c.boost = q2.boost ?? 0;
    c.brake = q2.brake;
    c.gas = q2.gas;
    c.rpm = q2.rpm;
    c.gear = q2.gear;
    c.angle = q2.steer;
    c.vx = q2.vx;
    c.vz = q2.vz;
    c.yawRate = q2.yawRate;
    velocity(c);
    q2.speed = c.speed;
  }
};


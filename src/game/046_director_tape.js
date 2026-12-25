// src/director/tape.ts
var rate = 20;
var keyPeriod = 40;
var scalar = ["x", "y", "z", "yaw", "pitch", "roll", "steer", "s", "d", "speed", "rpm", "gas", "brake", "gear", "shift", "jack", "boxTime", "invuln", "wet", "slip", "heat", "serial"];
var scale = [500, 2e3, 500, 9e3, 18e3, 18e3, 16e3, 500, 500, 160, 1, 1e3, 1e3, 1, 1e3, 1e3, 1e3, 100, 1e3, 2e3, 10, 1, 400, 400, 400, 400, 1e4, 1e4, 1e4, 1e4, 100, 100, 100, 100, 400, 400, 400, 400, 1e3, 1e3, 1e3, 1e3, 1e3, 1e3, 200, 200, 1, 1];
var serviceStates = ["out", "request", "in", "box", "leave"];
var size = scale.length;
var validEvents = ["drive", "quay", "ridge", "final1", "final2", "trial", "test", "custom", "loan", "local", "session", "practice"];
var numeric = (n, lo, hi) => typeof n === "number" && n >= lo && n <= hi;
var index = (n, lo, hi) => Number.isInteger(n) && numeric(n, lo, hi);
var color = (v) => typeof v === "string" && /^#[a-f0-9]{6}$/i.test(v);
var dense = (a) => {
  for (let i = 0; i < a.length; i++) if (!Object.hasOwn(a, i)) return false;
  return true;
};
var booleans = (...v) => v.every((x) => typeof x === "boolean");
function validSpec(e2) {
  if (!e2 || e2.version !== 1 || !validEvents.includes(e2.id) || !["coast", "ridge", "yard"].includes(e2.route) || !Array.isArray(e2.grid) || !index(e2.grid.length, 1, 12) || !dense(e2.grid) || !times.includes(e2.light) || typeof e2.weather !== "string" || !Object.hasOwn(conditions_default.forecast, e2.weather) || !["race", "trial", "test", "versus", "team", "practice", "ghost", "parallel"].includes(e2.rule) || !["standing", "rolling", "flying"].includes(e2.start) || typeof e2.token !== "string" || typeof e2.goal !== "string" || (e2.goal ? e2.rule !== "test" || !tests_default.some((q2) => q2.id === e2.goal) : e2.rule === "test") || !Number.isFinite(e2.seed) || !index(e2.laps, 0, 100) || !booleans(e2.reverse, e2.service, e2.online, e2.stock)) return false;
  const ids = /* @__PURE__ */ new Set();
  return e2.grid.every((c) => {
    if (!c || !models.includes(c.model) || !index(c.id, 0, 255) || ids.has(c.id) || !index(c.seat, -1, 3) || !index(c.pair, -1, 255) || !index(c.driver, -1, rivals_default.length - 1) || typeof c.name !== "string" || !color(c.color) || !numeric(c.station, -1e5, 1e5) || !numeric(c.lateral, -30, 30) || !numeric(c.speed, -100, 200)) return false;
    ids.add(c.id);
    const a = c.assists, p = c.look, s = c.setup;
    return !!(a && p && s && booleans(a.auto, a.line, a.cues, c.ghost, s.gears, s.brakes, s.aero) && index(a.abs, 0, 2) && index(a.tc, 0, 2) && index(a.steering, 0, 2) && tyreNames.includes(s.tyre) && color(p.paint) && index(p.rim, 0, 4) && index(p.number, 0, 99) && index(p.finish, 0, 2) && index(p.stripe, 0, 4) && numeric(s.final, 0.1, 20) && numeric(s.bias, 0.01, 0.99));
  });
}
function validPose(p) {
  return !!p && scalar.every((k) => Number.isFinite(p[k])) && [p.spin, p.stroke].every((x) => Array.isArray(x) && x.length === 4 && dense(x) && x.every(Number.isFinite)) && [p.water, p.rubber, p.discs].every((x) => x === void 0 || Array.isArray(x) && x.length === 4 && dense(x) && x.every(Number.isFinite)) && (p.discs === void 0 || p.discs.every((x) => numeric(x, 0, 960))) && (p.hand === void 0 || typeof p.hand === "boolean") && (p.handle === void 0 || numeric(p.handle, 0, 1)) && (p.reach === void 0 || numeric(p.reach, 0, 1)) && (p.fromGear === void 0 || index(p.fromGear, -1, 6) && p.fromGear !== 0) && [p.vx, p.vz, p.yawRate, p.boost, p.cut, p.accel, p.sideForce, p.place].every((x) => x === void 0 || Number.isFinite(x)) && [p.x, p.y, p.z].every((q2) => Math.abs(q2) < 1e4) && Math.abs(p.speed) <= 350 && [p.gas, p.brake, p.jack].every((q2) => numeric(q2, 0, 1)) && index(p.gear, -1, 6) && p.gear !== 0 && (p.fitted === void 0 || tyreNames.includes(p.fitted)) && (p.booking === void 0 || tyreNames.includes(p.booking)) && (p.pit === void 0 || serviceStates.includes(p.pit));
}
function readable(c, gap) {
  const frame2 = c.base.slice();
  for (let j = 0; j < gap; j++) {
    if (j) {
      const start2 = (j - 1) * frame2.length;
      for (let k = 0; k < frame2.length; k++) frame2[k] += c.data[start2 + k];
    }
    for (let n = 0; n < frame2.length; n += size) {
      if (Math.abs(frame2[n]) >= 1e4 * scale[0] || Math.abs(frame2[n + 1]) >= 1e4 * scale[1] || Math.abs(frame2[n + 2]) >= 1e4 * scale[2] || Math.abs(frame2[n + 9]) > 350 * scale[9] || !numeric(frame2[n + 11], 0, scale[11]) || !numeric(frame2[n + 12], 0, scale[12]) || !validGate(frame2[n + 13]) || !numeric(frame2[n + 15], 0, scale[15]) || !numeric(frame2[n + 16], -scale[16], 6 * scale[16]) || !tyreNames[frame2[n + 46]] || !serviceStates[frame2[n + 47] & 7] || !numeric(frame2[n + 47] >> 4, 0, 240)) return false;
    }
  }
  return true;
}
function validTape(v) {
  if (!v || v.version !== 3 || v.tail !== void 0 && (!Number.isFinite(v.tail) || v.tail <= 0 || v.tail > 0.05) || !Array.isArray(v.spec?.grid) || v.spec.grid.length < 1 || v.spec.grid.length > 12 || !Number.isSafeInteger(v.length) || v.length < 1 || !Number.isFinite(v.offset) || !Array.isArray(v.chunks) || !v.chunks.length || v.chunks[0]?.index !== 0 || !Array.isArray(v.laps) || v.laps.length !== v.spec.grid.length || !Array.isArray(v.events)) return false;
  const e2 = v.spec;
  if (!validSpec(e2) || !dense(v.laps) || !dense(v.chunks) || !dense(v.events) || v.tail !== void 0 && v.length < 2) return false;
  if (v.timing !== void 0 && !validMarks(v.timing, e2.grid.length, v.offset)) return false;
  const ids = new Set(e2.grid.map((car2) => car2.id));
  if (!v.laps.every((laps) => Array.isArray(laps) && dense(laps) && laps.every((a) => a && typeof a.legal === "boolean" && [a.start, a.end, a.time].every(Number.isFinite) && Array.isArray(a.sectors) && dense(a.sectors) && a.sectors.every(Number.isFinite))) || v.events.some((s) => !s || !eventKinds.includes(s.kind) || !ids.has(s.actor) || s.other !== -1 && !ids.has(s.other) || !Number.isSafeInteger(s.tick) || s.tick < 0 || ![s.t, s.value].every(Number.isFinite))) return false;
  const block = size * e2.grid.length, cells = Math.ceil(course(e2.route, !!e2.reverse).L / 4) * 7;
  return v.chunks.every((c, i) => {
    if (!c || c.surface === void 0 !== (v.chunks[0].surface === void 0)) return false;
    const gap = (v.chunks[i + 1]?.index ?? v.length) - c.index;
    return Number.isInteger(c?.index) && gap >= 1 && gap <= keyPeriod && c.base instanceof Int32Array && c.base.length === block && (c.discs === void 0 || c.discs instanceof Uint16Array && c.discs.length === keyPeriod * 4 * e2.grid.length && c.discs.every((v2) => v2 <= 9600)) && c.data instanceof Int16Array && c.data.length >= (gap - 1) * block && validSurface(c, cells, gap, e2.grid.length) && (c.forecast === void 0 || typeof c.forecast === "string" && Object.hasOwn(conditions_default.forecast, c.forecast)) && [c.rain, c.cloud, c.water].every((t2) => numeric(t2, 0, 1.001)) && numeric(c.offset ?? 0, -1e9, 1e9) && numeric(c.strength ?? 1, 0, 6) && Array.isArray(c.tyres) && c.tyres.length === e2.grid.length && dense(c.tyres) && c.tyres.every((x) => tyreNames.includes(x)) && readable(c, gap);
  });
}
var consoleState = (v, c) => serviceStates.indexOf(c.service.state) + 8 * Number(!!v.hand) + 16 * Math.round((v.handle ?? 0) * 240);
function quantize(c, to, offset) {
  const v = c.now;
  for (let i = 0; i < size; i++) {
    const value = i === 13 ? packGear(v) : i < 22 ? v[scalar[i]] : i < 26 ? v.spin[i - 22] : i < 30 ? v.stroke[i - 26] : i === 30 ? c.vx : i === 31 ? c.vz : i === 32 ? c.yawRate : i === 33 ? c.timing.rank : i < 38 ? v.rubber?.[i - 34] ?? v.slip : i < 42 ? v.water?.[i - 38] ?? v.wet : i === 42 ? c.boost : i === 43 ? c.limiter : i === 44 ? c.ax : i === 45 ? c.az : i === 46 ? tyreNames.indexOf(c.service.tyre) : consoleState(v, c);
    to[i + offset] = Math.round(value * scale[i]);
  }
}
var Recorder = class {
  tape;
  last;
  frame;
  discontinuity = false;
  surface = new SurfaceWriter();
  constructor(w) {
    this.tape = { version: 3, spec: structuredClone(w.spec), events: [], chunks: [], length: 0, offset: w.time, laps: w.cars.map(() => []), timing: w.cars.map(() => []) };
    this.last = new Int32Array(w.cars.length * size);
    this.frame = this.last.slice();
    this.capture(w);
  }
  event(e2) {
    if (e2.kind === "reset" || e2.kind === "tyres") this.discontinuity = true;
    this.tape.events.push({ ...e2 });
  }
  capture(w) {
    markChanges(w, this.tape.timing);
    for (const [i, c] of w.cars.entries()) if (c.timing.laps.length !== this.tape.laps[i].length) this.tape.laps[i] = c.timing.laps.slice();
    if (w.tick % (HZ / rate) !== 0 && this.tape.length) {
      if (!w.over || this.tape.tail) return;
      const residual = w.time - this.tape.offset - duration2(this.tape);
      if (residual <= 0 || residual > 0.050001) return;
      this.tape.tail = Math.min(0.05, residual);
    }
    const tape = this.tape, frame2 = this.frame, prev = this.last;
    let chunk = tape.chunks.at(-1), start2 = !chunk || tape.length - chunk.index >= keyPeriod || this.discontinuity;
    this.discontinuity = false;
    if (chunk && this.surface.cut(w, chunk)) start2 = true;
    for (let i = 0; i < w.cars.length; i++) {
      const c = w.cars[i];
      quantize(c, frame2, i * size);
      const k = i * size + 3;
      if (!start2) frame2[k] = prev[k] + Math.round(angle((frame2[k] - prev[k]) / scale[3]) * scale[3]);
    }
    if (!start2) {
      for (let i = 0; i < frame2.length; i++) if (Math.abs(frame2[i] - prev[i]) > 32760) {
        start2 = true;
        break;
      }
    }
    if (start2) {
      chunk = {
        index: tape.length,
        base: frame2.slice(),
        data: new Int16Array((keyPeriod - 1) * frame2.length),
        discs: new Uint16Array(keyPeriod * 4 * w.cars.length),
        ...this.surface.key(w),
        tyres: w.cars.map((c) => c.setup.tyre)
      };
      tape.chunks.push(chunk);
    } else {
      this.surface.append(w, chunk, tape.length - chunk.index);
      const offset = (tape.length - chunk.index - 1) * frame2.length;
      for (let i = 0; i < frame2.length; i++) chunk.data[i + offset] = frame2[i] - prev[i];
    }
    const at3 = (tape.length - chunk.index) * w.cars.length * 4;
    for (const [i, car2] of w.cars.entries()) for (let k = 0; k < 4; k++)
      chunk.discs[at3 + 4 * i + k] = Math.round(10 * (car2.now.discs?.[k] ?? car2.now.heat));
    this.frame = prev;
    this.last = frame2;
    tape.length++;
    const laps = tape.laps[0];
    if ((w.spec.rule === "trial" || w.spec.rule === "practice") && laps.length >= 3 && laps.at(-3).start > tape.offset + 4) {
      this.tape = windowTape(tape, laps.at(-3).start - tape.offset, false);
    }
  }
};
var duration2 = (t2) => Math.max(0, (t2.length - 1) / rate + (t2.tail !== void 0 ? t2.tail - 0.05 : 0));
function frameTime(t2, index2) {
  return index2 >= t2.length - 1 ? duration2(t2) : index2 / rate;
}
function sampleIndex(t2, time) {
  const penultimate = t2.length - 2;
  if (t2.tail && time * rate > penultimate) return clamp(penultimate + (time - penultimate / rate) / t2.tail, 0, t2.length - 1);
  return clamp(time * rate, 0, t2.length - 1);
}
function keyIndex(t2, index2) {
  let a = 0, b = t2.chunks.length;
  while (a + 1 < b) {
    const mid2 = a + b >>> 1;
    if (t2.chunks[mid2].index <= index2) a = mid2;
    else b = mid2;
  }
  return a;
}
function decode(t2, index2, car2) {
  index2 = clamp(Math.floor(index2), 0, t2.length - 1);
  const chunk = t2.chunks[keyIndex(t2, index2)], a = chunk.base.slice(car2 * size, (car2 + 1) * size);
  for (let i = 0; i < index2 - chunk.index; i++) {
    const o = i * chunk.base.length + car2 * size;
    for (let j = 0; j < size; j++) a[j] += chunk.data[o + j];
  }
  const get = (k) => a[k] / scale[k];
  const out = { place: get(33), boost: get(42), cut: get(43), accel: get(44), sideForce: get(45), booking: tyreNames[get(46)], pit: serviceStates[get(47) & 7], hand: !!(get(47) & 8), handle: (get(47) >> 4) / 240, vx: get(30), vz: get(31), yawRate: get(32), rubber: [get(34), get(35), get(36), get(37)], water: [get(38), get(39), get(40), get(41)], spin: [get(22), get(23), get(24), get(25)], stroke: [get(26), get(27), get(28), get(29)] };
  for (let i = 0; i < scalar.length; i++) out[scalar[i]] = get(i);
  if (chunk.discs) {
    const at3 = ((index2 - chunk.index) * t2.spec.grid.length + car2) * 4;
    out.discs = [0, 1, 2, 3].map((k) => chunk.discs[at3 + k] / 10);
  }
  Object.assign(out, unpackGear(out.gear));
  return out;
}
/** What decode() gives of these four, for one frame after another: a whole lap in one go. */
function* pedalwork(t2, from, car2) {
  const kept = ["s", "speed", "gas", "brake"].map((k) => scalar.indexOf(k));
  let chunk, next, row2;
  const add = (n) => {
    for (const k of kept) row2[k] += chunk.data[n * chunk.base.length + car2 * size + k];
  };
  for (let i = from; i < t2.length; i++) {
    if (!chunk || i === next?.index) {
      const at3 = keyIndex(t2, i);
      chunk = t2.chunks[at3];
      next = t2.chunks[at3 + 1];
      row2 = Array.from(chunk.base.subarray(car2 * size, (car2 + 1) * size));
      for (let n = 0; n < i - chunk.index; n++) add(n);
    } else add(i - chunk.index - 1);
    const [s, speed, gas, brake] = kept.map((k) => row2[k] / scale[k]);
    yield [i, { s, speed, gas, brake }];
  }
}
function sampleTape(t2, time, car2 = 0) {
  const q2 = sampleIndex(t2, time), i = Math.floor(q2 + 1e-7), a = decode(t2, i, car2);
  if (q2 - i < 1e-5) return a;
  const b = decode(t2, i + 1, car2);
  if (a.serial !== b.serial) return a;
  return tween(a, b, q2 - i);
}
function sampleLap(trace, time) {
  const at3 = clamp(trace.start + time, trace.start, trace.end);
  const end2 = duration2(trace.tape);
  if (trace.finish && at3 > end2 && trace.end > end2) {
    const p = decode(trace.tape, trace.tape.length - 1, trace.id);
    return tween(p, trace.finish, clamp((at3 - end2) / (trace.end - end2)));
  }
  return sampleTape(trace.tape, at3, trace.id);
}
var replays = /* @__PURE__ */ new WeakMap();
var Playback = class {
  constructor(tape) {
    this.tape = tape;
    this.world = makeWorld(structuredClone(tape.spec));
    replays.set(this.world, tape);
    this.seek(0);
  }
  tape;
  world;
  time = 0;
  rate = 1;
  playing = true;
  focus = 0;
  oldSlice = -1;
  surface = new SurfaceReader();
  seek(time) {
    const w = this.world, t2 = this.tape;
    this.time = clamp(time, 0, duration2(t2));
    w.time = t2.offset + this.time;
    w.tick = Math.round(w.time * HZ);
    const cursor2 = sampleIndex(t2, this.time);
    const key2 = keyIndex(t2, Math.floor(cursor2 + 1e-7)), chunk = t2.chunks[key2];
    w.weather.kind = chunk.forecast ?? t2.spec.weather;
    w.weather.offset = chunk.offset ?? 0;
    w.tune.rain = chunk.strength ?? 1;
    w.spec.weather = w.weather.kind;
    if (chunk.surface) this.surface.read(w, chunk, Math.floor(cursor2 + 1e-7) - chunk.index);
    else {
      const next = t2.chunks[Math.min(key2 + 1, t2.chunks.length - 1)], factor = clamp((cursor2 - chunk.index) / Math.max(1, next.index - chunk.index));
      w.weather.fixed = w.spec.online || w.weather.kind === "clear";
      w.weather.rain = lerp(chunk.rain, next.rain, factor);
      w.weather.cloud = lerp(chunk.cloud, next.cloud, factor);
      w.weather.average = lerp(chunk.water, next.water, factor);
      const slice = Math.floor(this.time * 10 + 1e-7);
      if (this.oldSlice !== slice) {
        const target = w.weather.field;
        const index2 = slice * 2, i0 = keyIndex(t2, index2), a = t2.chunks[i0], b = t2.chunks[Math.min(i0 + 1, t2.chunks.length - 1)];
        const blend = clamp((index2 - a.index) / Math.max(1, b.index - a.index));
        for (let i = 0; i < target.length; i++) target[i] = lerp(a.weather[i], b.weather[i], blend) / 255;
        w.weather.version++;
        this.oldSlice = slice;
      }
    }
    w.cars.forEach((c, i) => {
      const q2 = sampleTape(t2, this.time, i);
      c.prev = c.now = q2;
      Object.assign(c, {
        x: q2.x,
        y: q2.y,
        z: q2.z,
        yaw: q2.yaw,
        angle: q2.steer,
        d: q2.d,
        s: q2.s,
        serial: q2.serial,
        pitch: q2.pitch,
        roll: q2.roll,
        speed: q2.speed,
        u: q2.vx * Math.cos(q2.yaw) + q2.vz * Math.sin(q2.yaw),
        v: q2.vz * Math.cos(q2.yaw) - q2.vx * Math.sin(q2.yaw),
        vx: q2.vx,
        vz: q2.vz,
        yawRate: q2.yawRate,
        gas: q2.gas,
        brake: q2.brake,
        rpm: q2.rpm,
        gear: q2.gear,
        shift: q2.shift,
        fromGear: q2.fromGear,
        reach: q2.reach,
        handle: q2.handle,
        shield: q2.invuln,
        wet: q2.wet,
        slip: q2.slip,
        heat: q2.heat,
        boost: q2.boost ?? 0,
        limiter: q2.cut ?? 0,
        ax: q2.accel ?? 0,
        az: q2.sideForce ?? 0
      });
      c.raw.hand = !!q2.hand;
      c.wheels.forEach((t3, j) => {
        t3.angle = q2.spin[j];
        t3.stroke = q2.stroke[j];
        t3.wet = q2.water[j];
        t3.slip = q2.rubber[j];
        t3.disc = q2.discs?.[j] ?? q2.heat;
      });
      c.setup.tyre = chunk.tyres[i];
      c.service.jack = q2.jack;
      c.service.tyre = q2.booking ?? c.setup.tyre;
      c.service.state = q2.pit ?? (q2.boxTime < 0 ? "out" : "box");
      c.service.elapsed = Math.max(0, q2.boxTime);
      c.p = w.track.project(q2.x, q2.z, q2.s);
      followClock(t2, w.time, c, i);
      c.timing.credit = q2.s;
    });
    w.order = w.cars.filter((c) => c.active && !c.ghost).sort((a, b) => a.timing.rank - b.timing.rank || a.entry.id - b.entry.id);
    w.events.length = 0;
    w.over = false;
  }
  advance(dt, loop = false) {
    if (!this.playing) return;
    const d = duration2(this.tape);
    let q2 = this.time + dt * this.rate;
    if (q2 >= d) {
      q2 = loop && d > 0 ? mod(q2, d) : d;
      this.playing = loop;
    }
    this.seek(q2);
  }
  previous() {
    const p = this.tape.events.filter((e2) => e2.kind === "pass" && e2.t < this.time - 0.5 + this.tape.offset && e2.actor === this.tape.spec.grid[this.focus].id).at(-1);
    this.seek(p ? p.t - this.tape.offset - 2 : 0);
  }
};
function lapTrace(tape, car2, lap, L) {
  const a = tape.laps[car2]?.[lap];
  if (!a || a.start < tape.offset - 0.01 || a.end - tape.offset > duration2(tape) + 0.056 || a.time <= 0) return null;
  return { tape, id: car2, start: a.start - tape.offset, end: a.end - tape.offset, distance: L, time: a.time, origin: L * lap, lap, sectors: a.sectors.slice(), legal: a.legal };
}
function lastPass(t2, id) {
  const p = t2.events.filter((e2) => e2.kind === "pass" && e2.actor === id).at(-1);
  return p ? p.t - t2.offset : duration2(t2);
}
function windowTape(src, start2, seal2 = true) {
  const from = keyIndex(src, Math.floor(start2 * rate)), first = src.chunks[from].index;
  const offset = src.offset + first / rate;
  const chunks = src.chunks.slice(from).map((c, i) => ({
    ...c,
    index: c.index - first,
    surface: seal2 && i + from === src.chunks.length - 1 && c.surface ? { ...c.surface, steps: c.surface.steps.slice() } : c.surface,
    discs: seal2 && i + from === src.chunks.length - 1 ? c.discs?.slice() : c.discs,
    data: seal2 && i + from === src.chunks.length - 1 ? c.data.slice() : c.data
  }));
  return { ...src, offset, chunks, timing: src.timing?.map((row2) => pageFrom(row2, offset)), events: src.events.filter((e2) => e2.t >= offset), length: src.length - first, laps: src.laps.slice() };
}
function sealLap(trace, c) {
  const tape = windowTape(trace.tape, trace.start), shift = tape.offset - trace.tape.offset;
  const f = clamp((trace.origin + trace.distance - c.prev.s) / Math.max(1e-3, c.now.s - c.prev.s));
  return { ...trace, start: trace.start - shift, end: trace.end - shift, tape, finish: tween(c.prev, c.now, f) };
}
function validTrace(v) {
  if (!(v && validTape(v.tape) && Number.isInteger(v.id) && v.id >= 0 && v.id < v.tape.spec.grid.length && v.legal === true && Number.isInteger(v.lap) && v.lap >= 0 && [v.start, v.end, v.time, v.distance, v.origin].every(Number.isFinite) && v.time > 0 && v.start > -0.01 && v.end <= duration2(v.tape) + 0.056 && v.end > v.start && v.distance > 0 && v.distance < 2e4 && Array.isArray(v.sectors) && v.sectors.length === 3 && dense(v.sectors) && v.sectors.every((q2) => Number.isFinite(q2) && q2 >= 0) && Math.abs(v.end - v.start - v.time) < 1e-3 && Math.abs(v.sectors.reduce((s, h) => s + h) - v.time) < 1e-3 && (v.finish === void 0 || validPose(v.finish)))) return false;
  const e2 = v.tape.spec, L = course(e2.route, e2.reverse).L;
  const row2 = lapTrace(v.tape, v.id, v.lap, L);
  return !!row2 && row2.legal && row2.sectors.length === 3 && v.distance === L && Math.abs(row2.start - v.start) < 1e-6 && Math.abs(row2.end - v.end) < 1e-6 && row2.time === v.time && row2.origin === v.origin && v.sectors.every((value, i) => value === row2.sectors[i]) && (!v.finish || Math.abs(v.finish.s - (row2.origin + L)) < 0.01);
}


// src/view/trails.ts
var history = 160;
var samplesPerSecond = 20;
function updatePatch(p, c, w, i, wheel2) {
  const q2 = c.wheels[i], a = Math.cos(p.yaw), b = Math.sin(p.yaw);
  const x = p.x + q2.x * a - q2.z * b, z = p.z + q2.x * b + q2.z * a;
  const r = w.track, k = r.project(x, z, p.s, 6);
  const kind = surface(k, k.d, r.rel(k.s), r.dir);
  wheel2.x = x;
  wheel2.y = height(k, k.d) + (kind === "kerb" ? 0.083 : 0.027);
  wheel2.z = z;
  wheel2.kind = kind;
  wheel2.wet = p.water?.[i] ?? p.wet;
  wheel2.slide = p.rubber?.[i] ?? p.slip;
}
function hit(w, e2, q2) {
  const s = w.track.at(q2.s), side2 = q2.d > 0 ? 1 : -1;
  const d = side2 * (side2 > 0 ? s.right - 0.042 : s.left - 0.042);
  const nearPit = Math.abs(w.track.rel(q2.s)) < 116 && side2 === w.track.dir;
  const v = w.track.pos(q2.s, nearPit ? 9.07 * side2 : d, 0.465);
  return { ...v, t: e2.t, power: e2.value, nx: s.fz * side2, nz: -s.fx * side2, vx: q2.vx ?? Math.cos(q2.yaw) * q2.speed, vz: q2.vz ?? Math.sin(q2.yaw) * q2.speed };
}
function patch() {
  return { x: 0, y: 0, z: 0, slide: 0, wet: 0, kind: "road" };
}
var Marks = class {
  constructor(w) {
    this.w = w;
    this.player = replays.get(w);
  }
  w;
  slots = [];
  impacts = [];
  last = -1;
  time = -1;
  player;
  sample(index2, poses) {
    const w = this.w, t2 = this.player;
    const frame2 = mod(index2, history);
    let slot3 = this.slots[frame2];
    if (!slot3) this.slots[frame2] = slot3 = [];
    slot3.skids = false;
    slot3.time = t2 ? t2.offset + frameTime(t2, index2) : index2 / samplesPerSecond;
    for (let i = 0; i < w.cars.length; i++) {
      const c = w.cars[i];
      if (c.ghost || !c.active) continue;
      const p = poses?.[i] ?? (t2 ? decode(t2, index2, i) : c.now);
      const mark = slot3[i] ?? (slot3[i] = { patch: [patch(), patch(), patch(), patch()] });
      mark.x = p.x;
      mark.z = p.z;
      mark.car = i;
      mark.serial = p.serial;
      mark.time = slot3.time;
      mark.speed = p.speed;
      mark.vx = p.vx ?? p.speed * Math.cos(p.yaw);
      mark.vz = p.vz ?? p.speed * Math.sin(p.yaw);
      mark.rubber = c.data.tyreWidth;
      mark.brake = p.brake;
      for (let j = 0; j < 4; j++) {
        updatePatch(p, c, w, j, mark.patch[j]);
        slot3.skids ||= mark.patch[j].slide > 0.144;
      }
    }
    this.last = index2;
  }
  event(e2) {
    if (e2.kind !== "rail" || e2.value < 2.217) return;
    const c = this.w.cars.find((c2) => c2.entry.id === e2.actor);
    if (c && !c.ghost) this.impacts.push(hit(this.w, e2, c.now));
    if (this.impacts.length > 36) this.impacts.shift();
  }
  update(poses) {
    const w = this.w, t2 = this.player;
    const now = w.time, idx = Math.floor((t2 ? sampleIndex(t2, now - t2.offset) : now * samplesPerSecond) + 1e-5);
    if (!t2) {
      if (idx < this.last) {
        this.last = -1;
        this.slots.length = 0;
        this.impacts.length = 0;
      }
      if (idx > this.last) this.sample(idx, poses);
    } else {
      if (idx < this.last || idx > this.last + history) {
        this.slots.length = 0;
        this.last = Math.max(0, idx - history + 1) - 1;
      }
      for (let i = this.last + 1; i <= idx; i++) this.sample(i);
      if (now !== this.time) {
        this.impacts.length = 0;
        for (const e2 of t2.events) if (e2.kind === "rail" && e2.value > 2.217 && e2.t <= now && e2.t >= now - 0.826) {
          const j = w.cars.findIndex((c) => c.entry.id === e2.actor);
          if (j >= 0) this.impacts.push(hit(w, e2, decode(t2, Math.round((e2.t - t2.offset) * samplesPerSecond), j)));
        }
      }
    }
    this.time = now;
  }
  visit(fn) {
    for (let j = 0; j < history - 1 && j <= this.last; j++) {
      const index2 = this.last - j;
      const slot3 = this.slots[mod(index2, history)], prior = this.slots[mod(index2 - 1, history)];
      // After a second or so only the rubber on the road is left to see.
      if (!slot3 || !slot3.skids && this.time - slot3.time > 1.32) continue;
      for (let i = 0; i < slot3.length; i++) {
        const mark = slot3[i], prev = prior?.[i];
        if (!mark || mark.speed < 1.83 || !this.w.cars[i].active) continue;
        const age2 = this.time - mark.time;
        if (age2 < -0.01 || age2 > 7.939) continue;
        const joined2 = prev && prev.serial === mark.serial && mark.time > prev.time && mark.time - prev.time < 0.061 && sq(mark.x - prev.x) + sq(mark.z - prev.z) < 31;
        fn(mark, joined2 ? prev : void 0, age2, index2 * 233 + i * 9761);
      }
    }
  }
};
var states = /* @__PURE__ */ new WeakMap();
function tracks(w) {
  let s = states.get(w);
  if (!s) {
    s = new Marks(w);
    states.set(w, s);
  }
  return s;
}
function observe(w) {
  if (w.tick % 6 === 0) tracks(w).sample(w.tick / 6);
  for (const e2 of w.events) if (e2.kind === "rail") tracks(w).event(e2);
}


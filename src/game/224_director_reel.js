// src/director/reel.ts
var subjects = /* @__PURE__ */ new Set(["pass", "finish", "jack", "merge", "enter"]);
function feature(f, a, b) {
  const tape = f.tape, i = f.focus, id = tape.spec.grid[i].id, r = f.world.track;
  const centre3 = lerp(a, b, 0.574);
  const p = sampleTape(tape, centre3, i);
  let s = p.s, t2 = centre3, other = -1, kind = "road", priority = 0;
  for (const e2 of tape.events) {
    if (e2.actor !== id || !subjects.has(e2.kind)) continue;
    const when = e2.t - tape.offset;
    if (when < a - 0.03 || when > b + 0.05) continue;
    const score = (e2.kind === "finish" ? 11 : e2.kind === "pass" ? 8 : e2.kind === "jack" ? 6 : 4) - Math.abs(when - centre3) / Math.max(0.25, b - a);
    if (score > priority) {
      priority = score;
      kind = e2.kind === "finish" ? "flag" : e2.kind === "jack" ? "box" : e2.kind === "pass" ? "pass" : "lane";
      other = kind === "pass" ? tape.spec.grid.findIndex((c) => c.id === e2.other) : -1;
      s = sampleTape(tape, when, i).s;
      t2 = when;
    }
  }
  if (!priority && p.speed > 5) {
    const start2 = sampleTape(tape, a, i), end2 = sampleTape(tape, b, i);
    if (start2.serial === p.serial && end2.serial === p.serial) {
      for (const bend of r.bends) {
        const q2 = p.s + r.rel(bend.s - p.s);
        if (q2 < start2.s || q2 > end2.s) continue;
        const score = Math.abs(bend.k) * 120 - 0.56 * Math.abs(q2 - p.s) / Math.max(1, end2.s - start2.s);
        if (score > priority) {
          kind = "turn";
          priority = score;
          s = q2;
          t2 = a + (b - a) * (q2 - start2.s) / Math.max(0.1, end2.s - start2.s);
        }
      }
    }
  }
  return { s, t: t2, other, kind };
}
function setup(f, mode, start2, end2, number2, last) {
  const mark = feature(f, start2, end2), r = f.world.track;
  let view = mode === "auto" ? ["track", "chase", "track", "cockpit", "track", "chase", "cockpit"][mod(number2, 7)] : mode;
  if (mode === "auto" && mark.kind !== "road") {
    if (mark.kind === "turn" && last?.view === "track" && number2 > 0) view = number2 % 4 >= 2 ? "cockpit" : "chase";
    else view = "track";
  }
  const point = sampleTape(f.tape, mark.t, f.focus);
  const pit4 = Math.abs(r.rel(mark.s)) < 223;
  const limit = mark.kind === "flag" ? 17 : mark.kind === "pass" ? 11 : point.speed < 8 ? 6.64 : 0;
  const delta = mark.kind === "turn" ? number2 % 2 ? 12 : -13 : [11, -7, 20, 0][number2 % 4];
  const s = mark.s + (limit || delta);
  const curve = r.at(s).k;
  const side2 = pit4 ? -r.dir : Math.abs(point.d) > 3.6 ? -Math.sign(point.d) : Math.abs(curve) > 4e-3 ? -Math.sign(curve) : number2 % 2 ? 1 : -1;
  const eye = mark.kind === "pass" ? 2.89 : mark.kind === "flag" ? 3.75 : [1.45, 4.7, 2.39, 1.07, 5.2, 1.73, 3.1][mod(number2, 7)];
  return { ...mark, view, number: number2, at: start2, s, side: side2, eye };
}
function roadside(r, p, s, side2, eye) {
  const distance4 = r.rel(s - p.s), pit4 = Math.abs(r.rel(p.s)) < 214 && p.d * r.dir > 8.4;
  if (pit4) {
    side2 = r.dir;
    eye = Math.min(eye, 2.5);
  }
  let ds = clamp(distance4, -105, 105);
  let pos = { x: 0, y: 0, z: 0 };
  for (let step6 = 0; step6 < 8; step6++) {
    const at3 = p.s + ds, q2 = r.at(at3), edge3 = side2 === 1 ? q2.right : q2.left;
    const over = side2 * Math.min(edge3 - 1.12, pit4 ? 16.7 : q2.half + 1.42);
    const ceiling = shelter(r, at3);
    const near = smooth(10, 4, Math.hypot(ds, over - p.d));
    const h = lerp(eye, Math.max(3.81, eye), near);
    pos = r.pos(at3, over, lerp(h, Math.min(2.7, h), ceiling));
    const short = smooth(10, 16, Math.abs(ds));
    if (!short) break;
    let room = 1;
    for (let j = 1; j <= 7; j++) {
      const u = j / 8, station = p.s + ds * u, seg = r.at(station);
      const x = lerp(p.x, pos.x, u) - seg.x, z = lerp(p.z, pos.z, u) - seg.z, y = lerp(p.y + 0.78, pos.y, u);
      const d = z * seg.fx - x * seg.fz;
      const margin = Math.min(seg.left + d, seg.right - d), head = y - height(seg, d);
      room = Math.min(room, margin - 0.82, (head - 0.26) * 2.09);
      room = Math.min(room, 4.86 - head + 40 * Math.max(0, 0.28 - shelter(r, station)));
    }
    if (room > 0.98) break;
    ds *= lerp(1, lerp(0.53, 1, smooth(-2, 0.98, room)), short);
  }
  return pos;
}
function pan(cam, eye, p, pair, mask = "clear") {
  const a = cam.aspect;
  cam.position.set(eye.x, eye.y, eye.z);
  let x = p.x, y = p.y + 0.706 + p.jack * 0.1, z = p.z, w = 0;
  if (pair) {
    const dx2 = pair.x - x, dz = pair.z - z;
    const dist = Math.hypot(dx2, dz);
    const include = 0.42 * smooth(12, 4, dist);
    x += dx2 * include;
    y += (pair.y - p.y) * include;
    z += dz * include;
    w = dist * include * 1.04;
  }
  const d = Math.max(1, Math.hypot(x - eye.x, y - eye.y, z - eye.z));
  const lead = Math.min(0.082, d * 0.033 / Math.max(1, p.speed) * 1.91);
  cam.lookAt(x + lead * (p.vx || 0), y + lead * p.pitch * p.speed, z + lead * (p.vz || 0));
  const size4 = 3.71 + 0.075 * d + w + 1.11 * smooth(15, 6, d);
  const extent = Math.max(size4, (6.54 + w * 1.58) / a);
  cam.fov = clamp(Math.atan2(extent * (mask === "results" ? 1.2 : 1), d * 2) * 360 / Math.PI, 6, 93);
  if (mask === "deck") cam.setViewOffset(a, 1, 0, 0.07, a, 1);
  if (mask === "results") {
    if (a >= 0.8) cam.setViewOffset(a, 1, -a * 0.192, 0.16, a, 1);
    else cam.setViewOffset(a, 1, 0, 0.22, a, 1);
  }
}
var Reel = class {
  constructor(f) {
    this.f = f;
    this.events = f.tape.events.filter((e2) => ["kerb", "cut", "rail", "contact", "pulse", "finish"].includes(e2.kind)).sort((a, b) => a.t - b.t);
  }
  f;
  take;
  elapsed = 0;
  cuts = 0;
  key = "";
  stand;
  bar = "";
  screen = -1;
  events;
  cursor = -Infinity;
  reset() {
    this.key = "";
    this.cursor = -Infinity;
    this.elapsed = 0;
  }
  // An event clock local to this playback. Seeking drops the old interval,
  // so rewinding never retriggers a burst of impacts.
  audio(sound, inside, before, camera) {
    const f = this.f, w = f.world, me = w.cars[f.focus], from = before + f.tape.offset;
    const shot = camera ? { camera, cut: ["film", f.focus, this.take.at, this.take.number, me.serial].join("/") } : void 0;
    if (f.playing) sound.update(w, [f.focus], inside, f.rate, shot);
    else if (sound.motors.size) sound.stopMotors();
    if (this.cursor === from && w.time > from && w.time - from < 0.25) {
      let i = 0, j = this.events.length;
      while (i < j) {
        const m = i + j >>> 1;
        if (this.events[m].t <= from) i = m + 1;
        else j = m;
      }
      for (; i < this.events.length && this.events[i].t <= w.time; i++) {
        const e2 = this.events[i], c = w.cars.find((v) => v.entry.id === e2.actor);
        if (!c) continue;
        const { len, pan: pan2 } = placement(c, [me], sound.listener);
        if (e2.kind === "finish") {
          if (c === me) sound.effect("crowd_cheer", 0.32);
        } else if (len < 42) sound.event(e2, len, pan2, f.rate);
      }
    }
    this.cursor = w.time;
  }
  edit(mode, clock2, highlight) {
    const f = this.f, w = f.world, t2 = f.time, rate2 = f.rate, d = duration2(f.tape);
    const id = [mode, f.focus, w.cars[f.focus].serial, !!highlight].join(".");
    const music = clock2 && clock2.playing && clock2.time > 0 ? clock2.cue + clock2.bar : "";
    const elapsed = t2 - this.screen;
    const start2 = this.key !== id || elapsed < 0 || elapsed > 0.235;
    const bar = !!music && this.bar !== music;
    this.bar = music;
    this.screen = t2;
    const span5 = 4 * rate2;
    if (start2) {
      this.key = id;
      this.elapsed = 0;
      const number2 = highlight ? 0 : Math.floor(t2 / span5);
      const at3 = highlight ? highlight[0] : t2;
      this.take = setup(f, mode, at3, highlight ? highlight[1] : Math.min(d, at3 + span5), number2);
    } else if (elapsed > 0 && !highlight && (mode === "track" || mode === "auto")) {
      this.elapsed += elapsed / rate2;
      const cut2 = bar || !music && this.elapsed >= 3.99 || this.elapsed > 5.91;
      if (cut2 && this.elapsed >= 2.36 && d - t2 > 0.59 * rate2) {
        const mark = feature(f, t2, Math.min(d, t2 + 2.39 * rate2));
        if (this.elapsed >= 3.37 || mark.kind !== "road") {
          this.take = setup(f, mode, t2, Math.min(d, t2 + span5), this.take.number + 1, this.take);
          this.elapsed = 0;
          this.cuts++;
        }
      }
    }
    return this.take;
  }
  /** Now and then the best place for the camera is suddenly a few metres further on: it glides there. */
  glide(pos) {
    const { stand: old, take, f: { time } } = this, now = { take, time, pos, off: V(), going: V(), hops: 0 }, dt = time - (old?.time ?? time);
    if (old?.take === take && dt === 0) return V().copy(pos).add(old.off);
    if (old?.take === take && dt > 0 && dt < 0.25) {
      const speed = V().copy(pos).sub(old.pos).divideScalar(dt), gap = V().copy(old.pos).addScaledVector(old.going, dt).sub(pos);
      now.off.copy(old.off);
      if (old.hops >= 0 && gap.length() > 0.3 + 60 * dt * dt) {
        now.off.add(gap);
        now.hops = old.hops + 1;
      }
      now.off.multiplyScalar(Math.exp(-4 * dt));
      // The speed of a leap isn't the camera's own: only one that lasts is.
      now.going.copy(speed.length() < 90 && (!now.hops || now.hops > 3) ? speed : old.going);
    } else now.hops = -1;
    this.stand = now;
    return V().copy(pos).add(now.off);
  }
  shot(mask) {
    const { f, take } = this, i = f.focus, w = f.world;
    if (take.view !== "track") return { focus: i };
    if (w.cars[i].now.boxTime >= 0) return { focus: i, track: take.number };
    return { focus: i, direct: (cam, poses) => {
      const p = poses[i], pos = this.glide(roadside(w.track, p, take.s, take.side, take.eye));
      pan(cam, pos, p, poses[take.other], mask);
    } };
  }
};


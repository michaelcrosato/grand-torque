// src/sim/service.ts
var guided = (c) => ["in", "box", "leave"].includes(c.service.state);
var liftAt = (elapsed) => smooth(0.19, 0.86, elapsed) * smooth(pit.stop - 0.16, pit.stop - 0.81, elapsed);
var boxNumber = (w, c) => Math.round(7.5 + w.track.dir * c.service.box / pit.spacing);
var suggest = (w, c) => recommended(Math.max(c.wet, weatherAt(w.spec.weather, w.time + w.weather.offset + 23).wet));
var enterUntil = pit.lane - 20;
var bay = pit.offset + 1.65;
function call(w, c, press) {
  const j = c.service;
  if (!w.spec.service || !press || c.timing.finish >= 0 || guided(c)) return;
  if (press === 1) {
    if (j.state === "request") j.state = "out";
    else {
      j.tyre = suggest(w, c);
      j.state = "request";
    }
  } else if (j.state === "request") {
    j.tyre = tyreNames[press >= 2 && press <= 4 ? press - 2 : mod(tyreNames.indexOf(j.tyre) + (press < 0 ? -1 : 1), tyreNames.length)];
  }
}
function inTraffic(w, c, rel = w.track.rel(c.s)) {
  const r = w.track;
  // From 154 m on whoever is on the way out goes, and only whoever is still stopping stops.
  if (rel < pit.leave - 20 || rel > (c.ax < -2 || c.speed < 0.3 ? 168 : 154)) return false;
  for (const o of w.cars) {
    if (o === c || !o.active || o.ghost || o.shield || guided(o)) continue;
    const speed = o.vx * o.p.fx + o.vz * o.p.fz;
    const side2 = (o.vz * o.p.fx - o.vx * o.p.fz) * r.dir;
    for (const station of [172, 184, 196, 205]) {
      const t2 = (station - rel) / pit.limit + (pit.limit - Math.min(c.speed, pit.limit)) ** 2 / (2 * 5.8 * pit.limit);
      if (o.d * r.dir + clamp(side2 * t2, -3, 3) < (station < 180 ? 5.9 : 2.5)) continue;
      const gap = r.rel(o.s + speed * t2 - station);
      if (Math.abs(gap) < 8 + Math.abs(speed - pit.limit) * 0.38) return true;
    }
  }
  return false;
}
function assemble(w, c, dt) {
  const j = c.service;
  j.elapsed = Math.min(pit.stop, Math.round((j.elapsed + dt) * 120) / 120);
  j.jack = liftAt(j.elapsed);
  if (j.elapsed >= pit.stop * 0.5 && j.elapsed - dt < pit.stop * 0.5) {
    const old = c.setup.tyre;
    c.setup.tyre = j.tyre;
    j.tyre = old;
    for (const v of c.wheels) {
      v.wear = 0;
      v.temp = 46;
    }
    emit(w, "tyres", c, tyreNames.indexOf(c.setup.tyre));
  }
  if (j.elapsed >= pit.stop) {
    j.done++;
    j.state = "leave";
    c.brain.stuck = 0;
    c.brain.moves = null;
  }
}
/** How hard the limiter brakes whoever comes into the pit lane too fast, and how hard a car in the lane brakes for the others, in m/s². */
var limiterBrake = 40, laneBrake = 12;
function service(w, c, cmd, dt = DT) {
  if (!w.spec.service) return false;
  const j = c.service, r = w.track, dir3 = r.dir, rel = r.rel(c.s);
  call(w, c, cmd.pit);
  if (j.state === "out") return false;
  if (j.state === "request") {
    if (rel < pit.entry || rel > enterUntil || c.d * dir3 < c.p.half - 0.072 || c.u < 0.75 || Math.abs(angle(c.p.yaw - c.yaw)) > 0.82) return false;
    j.state = "in";
    j.jack = j.elapsed = 0;
    c.shift = c.waiting = c.limiter = c.reset = c.abs = c.tc = 0;
    c.canReverse = false;
    c.fromGear = c.reach = void 0;
    c.gear = 2;
    c.clutch = 1;
    emit(w, "enter", c, boxNumber(w, c));
  }
  c.raw = { ...cmd, hand: false };
  pullBrake(c, false, dt);
  if (j.state === "box") assemble(w, c, dt);
  const box12 = j.box - rel;
  const wait = j.state === "leave" && inTraffic(w, c, rel);
  const bound2 = j.state === "in" ? Math.max(0, box12) : wait ? Math.max(0, 151 - rel) : j.state === "box" ? 0 : Infinity;
  // Up to `most` the brakes of a car are enough. In the mouths of the lane nobody moves over into a car beside it.
  const offset = line5(rel);
  let limit = pit.limit, most = j.state === "in" ? Math.sqrt(bound2 * 2 * laneBrake) : Infinity, beside2 = false;
  for (const o of w.cars) {
    if (o === c || !o.active || o.ghost) continue;
    const gap = r.rel(o.s - c.s), aside = (o.d - c.d) * dir3;
    if ((guided(o) ? Math.abs(rel) > 100 : rel < -160) && Math.abs(gap) < 6.2 && Math.abs(aside) < 2.7 && aside * (offset - c.d * dir3) > 0) beside2 = true;
    if (!guided(o)) continue;
    if (gap < -31 || gap > 37) continue;
    const docked = Math.abs(o.service.box - r.rel(o.s)) < 4.4;
    if (j.state === "leave" && -box12 < 0.6 && gap < 5.28 && (!docked || o.service.state === "leave" && o.speed > c.speed + 1) && o.speed > 1 && gap > -(8 + o.speed * 1.32) && o.service.state !== "box" && (o.service.state === "leave" || o.service.box > j.box)) limit = 0;
    if (gap > 0 && (!docked || o.service.state === "leave" && o.speed > 0)) {
      limit = Math.min(limit, Math.sqrt(o.speed * o.speed + Math.max(0, (gap - 7) * 16)));
      if (gap < 7) limit = Math.min(limit, Math.max(0, o.speed + (gap - 7) * 3));
      if (Math.abs(aside) < 2.7) most = Math.min(most, Math.sqrt(o.speed * o.speed + Math.max(0, gap - 5.6) * 2 * laneBrake));
    }
  }
  function line5(x) {
    const track = pit.offset - 2.235 * smooth(-123, -86, x) * smooth(119, 84, x);
    const d2 = lerp(bay, track, smooth(0, 10.33, Math.abs(x - j.box)));
    return wait ? d2 : lerp(d2, 4.96, smooth(148, pit.exit - 6, x));
  }
  const before = c.speed;
  const wanted = Math.min(limit, approach(before, pit.limit, dt * 5.8), Math.sqrt(Math.max(0, bound2) * 13));
  const request = j.state === "box" ? 0 : Math.max(wanted, before - (before > Math.min(most, pit.limit + 0.5) ? limiterBrake : laneBrake) * dt);
  const budget2 = request * dt;
  if (j.state === "in" && bound2 < 1e-5) {
    j.state = "box";
    j.elapsed = 0;
    emit(w, "jack", c, boxNumber(w, c));
  }
  const p = r.at(c.s);
  const drift = clamp((offset * dir3 - c.d) * 0.35, -0.304, 0.304);
  const segment = (step6) => {
    const q3 = r.at(c.s + step6);
    const d2 = beside2 ? c.d : c.d + drift * step6 + (line5(rel + step6) - offset) * dir3;
    const dx3 = q3.x - p.x - q3.fz * d2 + p.fz * c.d;
    const dz2 = q3.z - p.z + q3.fx * d2 - p.fx * c.d;
    return { q: q3, d: d2, dx: dx3, dz: dz2, span: Math.hypot(dx3, dz2) };
  };
  // Whoever stops for the traffic may need more room than there is. Its own box nobody overshoots.
  const room = j.state === "in" ? bound2 : Infinity;
  let ds = j.state === "box" ? 0 : Math.min(room, budget2);
  let path2 = segment(ds);
  for (let i = 0; i < 5 && path2.span > 1e-10 && Math.abs(path2.span - budget2) > 1e-10; i++) {
    const step6 = Math.min(room, ds * budget2 / path2.span);
    if (step6 === ds) break;
    ds = step6;
    path2 = segment(ds);
  }
  const { q: q2, d, dx: dx2, dz, span: span5 } = path2;
  const length7 = Math.min(budget2, span5);
  const speed = length7 / dt;
  const scale2 = span5 > 1e-10 ? length7 / span5 : 0;
  const heading = span5 > 1e-9 ? Math.atan2(dz, dx2) : q2.yaw;
  // Nobody turns on the spot.
  const turn = length7 * 0.22, dyaw = clamp(angle(heading - c.yaw) * clamp(11 * dt), -turn, turn);
  c.yaw += dyaw;
  c.yawRate = dyaw / dt;
  c.steer = clamp(dyaw * c.data.base / Math.max(dt * 2, length7), -0.53, 0.53);
  c.angle = damp(c.angle, c.steer, 12, dt);
  c.vx = dx2 * scale2 / dt;
  c.vz = dz * scale2 / dt;
  const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
  c.u = co * c.vx + si * c.vz;
  c.v = co * c.vz - si * c.vx;
  c.speed = speed;
  c.x += dx2 * scale2;
  c.z += dz * scale2;
  c.y = height(q2, d);
  c.dist += length7;
  c.ax = damp(c.ax, clamp((speed - before) / dt, -9, 6), 13, dt);
  c.az = 0;
  c.pitch = damp(c.pitch, Math.atan(q2.slope) + 28e-4 * c.ax, 10, dt);
  c.roll = damp(c.roll, q2.bank, 10, dt);
  c.rise = c.heave = c.rollRate = c.pitchRate = 0;
  c.gas = speed > 0 ? speed > before + 1e-4 ? 0.49 : speed < before - 1e-4 ? 0.02 : 0.184 : 0;
  c.brake = speed < before - 1e-3 ? 0.65 : speed === 0 ? 1 : 0;
  c.gear = speed > 10 ? 2 : 1;
  while (c.gear < c.ratios.length && gearRpm(c) > c.data.red * 0.92) c.gear++;
  c.rpm = damp(c.rpm, Math.max(c.data.idle, speed * c.setup.final * c.ratios[c.gear - 1] * 60 / (TAU * c.data.radius)), 15, dt);
  protection(w, c, dt);
  c.impact = Math.max(0, c.impact - dt);
  c.rail = Math.max(0, c.rail - dt);
  c.slip = c.draft = c.heat = 0;
  c.wet = w.weather.at(c.s, d);
  for (const v of c.wheels) {
    v.omega = speed / c.data.radius;
    v.angle += v.omega * dt;
    v.h = c.y;
    v.stroke = damp(v.stroke, 0, 12, dt);
    v.s = c.s + v.x;
    v.d = d + v.z;
    v.steer = v.front ? c.angle : 0;
    v.u = speed;
    v.v = v.fx = v.fz = v.alpha = v.slip = v.abs = 0;
    v.wet = c.wet;
    v.surface = "pit";
    v.disc = damp(v.disc, w.weather.air, 0.029, dt);
    c.heat = Math.max(c.heat, v.disc);
  }
  if (j.state === "leave" && rel >= pit.exit - 1) {
    j.tyre = c.setup.tyre;
    j.state = "out";
    j.elapsed = 0;
    emit(w, "merge", c);
  }
  return true;
}


// src/sim/ai.ts
function steeringRange(w, speed) {
  return w.tune.lock * Math.PI / 180 / (1 + 252e-5 * speed * speed);
}
function pace(w, c) {
  return gripScale(w, c, w.weather.at(c.s, c.d)) * c.brain.pace * w.tune.pace;
}
function traffic(w, c, u, line5, max11, sight) {
  const brain = c.brain;
  const r = w.track, passMargin = 2.39;
  const bounds = c.p.half - 1.46, trait = rivals_default[c.entry.driver]?.trait;
  let side2 = brain.side;
  let obstacle, nearest = Infinity, back = Infinity, atD = 0;
  const others = [];
  for (const o of w.cars) {
    if (!o.active || o === c || o.ghost || o.shield > 0 || o.service.state === "box") continue;
    const s = wrap(o.s - c.s, r.L);
    if (s < -23 || s > Math.max(28, u * 2.12)) continue;
    const d = o.d;
    others.push({ s, d, closing: u - o.u, clearance: envelope(c.data).front - envelope(o.data).rear });
    if (Math.abs(s) < 5.15 && Math.abs(d - c.d) < 2.44) {
      const lane = clamp(d + (d > c.d ? -passMargin : passMargin), -bounds, bounds);
      side2 = lane;
      brain.until = Math.max(brain.until, w.time + 0.574);
    }
    if (s > 1 && s < nearest && Math.abs(c.d - d) < 2.29) {
      obstacle = o;
      nearest = s;
      atD = d;
    }
    if (s < 0 && -s < back) back = -s;
  }
  const curve = Math.sign(r.nearest(c.s + sight).lineK);
  if (obstacle && nearest < Math.max(15, u * 0.98) && brain.until < w.time) {
    const straight = trait !== "straight" || Math.abs(r.nearest(c.s + 12).k) < 4e-3;
    const inside = trait === "inside" ? curve : c.d < atD ? -1 : 1;
    const priority = inside || 1;
    for (const way of [priority, -priority]) {
      const target = atD + way * (2.763 + 0.13 * w.tune.aggression);
      if (Math.abs(target) > bounds || !straight) continue;
      if (others.some((o) => Math.abs(o.d - target) < 2.314 && o.s > -8 && o.s < nearest + 8 && Math.abs(o.s - 0.74 * o.closing) < 24)) continue;
      if (w.tune.aggression <= 0.09) break;
      side2 = target;
      brain.until = w.time + 1.6;
      break;
    }
  }
  if (w.time >= brain.until) side2 = 0;
  if (!side2 && trait === "inside" && back < 12 && Math.abs(c.p.k) > 7e-3) line5 = clamp(line5 + curve * 0.53, -bounds, bounds);
  brain.side = side2;
  const desired = side2 && w.time < brain.until ? side2 : line5;
  for (const q2 of others) {
    const share = Math.abs(q2.d - c.d) < 2.25;
    const lateral = Math.abs(q2.d - desired);
    if (q2.s < -1 || q2.s > Math.max(31, u * 1.72) || q2.s < 2 && !share) continue;
    if (lateral > passMargin && !share) continue;
    const gap = q2.s - q2.clearance;
    if (share && gap < 0.15 * u + 1 || lateral < 2.16) {
      const target = Math.max(0, u - q2.closing) + clamp((gap - 1.05 - u * 0.225) * 0.785, -8, 14);
      max11 = Math.min(max11, Math.max(0, target));
    }
  }
  return { line: clamp(desired, -bounds, bounds), max: max11 };
}
function recoverGate(w, c) {
  const { track: r } = w, b = c.brain, cmd = neutral(), gate = nextGate(c, r);
  const side2 = c.d < 0 ? -1 : 1;
  if (!b.recover || b.recover.gate !== gate) {
    b.recover = { gate, approach: false, lane: side2 * (r.at(gate).half - 1.8) };
    b.stuck = b.side = b.until = b.back = 0;
  }
  const m = b.recover, gap = gate - c.s;
  if (gap > (r.id === "yard" ? 6.1 : 9.5)) m.approach = true;
  if (m.approach && gap < -0.4) m.approach = false;
  const ahead = m.approach, dir3 = ahead ? 1 : -1;
  const aim = b.aim = ahead ? m.lane * 0.66 : m.lane * 1.18;
  const watch = w.cars.some((o) => {
    if (o === c || !o.active || o.ghost || o.shield || guided(o)) return false;
    const s = wrap(o.s - c.s, r.L), near = Math.min(Math.abs(c.d - o.d), Math.abs(aim - o.d)) < 2.21;
    return near && (ahead ? s > 0 && s < 6.4 : s < 0 && s > -Math.max(7, 1.13 * Math.max(0, o.u) + 6));
  });
  const look = (r.id === "yard" ? 4.1 : 6.3) + Math.min(4, c.speed * 0.23);
  const p = r.pos(c.s + dir3 * look, aim);
  const dx2 = p.x - c.x, dz = p.z - c.z, lat = dz * Math.cos(c.yaw) - dx2 * Math.sin(c.yaw);
  const yaw = angle(c.p.yaw - c.yaw);
  const bend = Math.atan2(2 * c.data.base * lat, Math.max(4, sq(dx2) + sq(dz)));
  const steer = bend + dir3 * clamp(yaw * 0.18 - c.yawRate * 0.075, -0.42, 0.42);
  cmd.steer = clamp(steer / steeringRange(w, c.speed), -1, 1);
  if (watch) {
    if (c.gear < 0) cmd.gas = c.speed > 0.36 ? 0.67 : 0;
    else cmd.brake = 0.53;
    if (c.speed < 0.36) cmd.hand = true;
  } else if (!ahead) {
    if (c.gear > 0) {
      cmd.brake = c.canReverse || c.speed > 0.37 ? 1 : 0;
      if (c.speed > 4) cmd.steer = clamp(yaw * 2, -1, 1);
    } else {
      const error = 4.85 + c.u;
      cmd.brake = clamp(0.072 + error * 0.191, 0, 0.72);
      if (error < -0.5) cmd.gas = clamp(-error * 0.17, 0, 0.49);
    }
  } else {
    if (Math.abs(yaw) > 1.32) cmd.steer = Math.sign(yaw);
    cmd.gas = clamp(0.147 + (7.3 - c.u) * 0.137, 0, 0.78);
    if (c.u > 8.9) cmd.brake = 0.29;
  }
  return cmd;
}
function ai(w, c) {
  const track = w.track, brain = c.brain, testing = w.goal && c.entry.seat === -1;
  if (guided(c)) return brain.command = neutral();
  if ((w.tick + c.entry.id) % 4 !== 0 && w.tick !== 1) {
    brain.command.pit = 0;
    return brain.command;
  }
  if (c.timing.missed && c.timing.finish < 0 && !w.goal) return brain.command = recoverGate(w, c);
  brain.recover = void 0;
  const cmd = neutral(), speed = c.speed;
  const trait = rivals_default[c.entry.driver]?.trait;
  const look = (track.id === "yard" ? 3.5 : 5.43) + 0.441 * speed;
  const target = track.at(c.s + look);
  const heading = angle(c.p.yaw - c.yaw);
  const spin2 = Math.abs(heading) > 1.253 && speed < 12;
  let vmax = 80;
  const factor = pace(w, c) * 0.888;
  const lead = 2 + (trait === "exit" ? 2.25 : 0);
  for (const ahead of [0, lead, 5, 11, 17, 26, 37, 51]) {
    const p = track.nearest(c.s + ahead);
    const bound2 = Math.sqrt(sq(p.limit * factor) + 2 * 6.8 * Math.max(0, ahead - lead));
    vmax = Math.min(vmax, bound2);
  }
  if (c.timing.finish >= 0) vmax = Math.min(vmax, 21);
  const rel = track.rel(c.s);
  const wet = suggest(w, c);
  const needService = wet === "wet" && c.setup.tyre !== "wet" || wet === "sport" && c.setup.tyre === "wet" && c.wet < 0.25;
  if (!testing && w.spec.service && c.service.state === "out" && needService && rel > -366 && rel < -256 && c.service.done === 0 && c.timing.lap < w.spec.laps - 1 && (c.entry.driver % 4 !== 2 || c.wet > 0.75)) cmd.pit = 1;
  let { line: line5, max: max11 } = testing ? { line: 0, max: w.goal.test.leader[1] / 3.6 } : traffic(w, c, c.u, target.line, vmax, look);
  if (testing && w.goal.test.id === "pass") line5 = 1.65;
  if (w.goal?.test.id === "draft" && testing) line5 = 0;
  const entering = c.service.state === "request" && rel < enterUntil && rel > pit.entry - 130;
  if (entering) {
    line5 = lerp(line5, track.dir * (c.p.half + 1.12), smooth(pit.entry - 106, pit.entry + 12, rel));
    max11 = Math.min(max11, 29);
  }
  if (!entering && Math.abs(c.d) > c.p.half - 1) {
    max11 = Math.min(max11, 11);
    line5 = 0;
  }
  if (spin2) {
    max11 = 5;
    line5 = 0;
  }
  brain.stuck = speed < 1.13 && max11 > 2 && w.time > 1.8 || spin2 && speed < 2.1 ? brain.stuck + 4 * DT : 0;
  if (brain.stuck > 2.12) {
    brain.stuck = 0;
    brain.back = w.time + 2.245;
  }
  if (brain.back > w.time) {
    cmd.brake = w.time + 0.464 < brain.back ? 1 : 0;
    if (brain.back - w.time > 1.96) cmd.brake = 0;
    cmd.steer = -Math.sign(heading || 1) * 0.84;
  } else {
    const point = track.pos(c.s + look, line5);
    const dx2 = point.x - c.x, dz = point.z - c.z, length7 = Math.max(1, Math.hypot(dx2, dz));
    const error = angle(Math.atan2(dz, dx2) - c.yaw);
    const desiredRate = c.u * target.lineK;
    const desired = Math.atan2(2 * c.data.base * Math.sin(error), length7) + clamp(error, -1, 1) * 0.101 + clamp(0.074 * (desiredRate - c.yawRate), -0.142, 0.142);
    const assist = c.entry.assists.steering * clamp(Math.atan2(c.v, Math.max(5, Math.abs(c.u))) * 0.49 - c.yawRate * 0.057, -0.145, 0.145) * smooth(4, 11, c.u);
    cmd.steer = clamp((desired - assist) / steeringRange(w, speed), -1, 1);
    if (Math.abs(error) > 1.1) cmd.steer = Math.sign(error);
    const drag = c.data.drag * speed * speed / c.data.mass + 0.131 + c.p.slope * 9.81;
    const errorV = max11 - c.u;
    const gain = trait === "exit" ? 1.06 : 0.94;
    const force = errorV * 1.67 + drag;
    if (force >= 0) cmd.gas = clamp(force * 0.234 * gain);
    else if (errorV < -0.31) cmd.brake = clamp(-force * 0.104, 0, 0.91);
    if (max11 < 0.53 && speed < 0.49) {
      cmd.brake = 0.51;
      cmd.gas = 0;
    }
  }
  brain.aim = line5;
  brain.command = cmd;
  return cmd;
}


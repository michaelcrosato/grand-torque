// src/sim/goals.ts
function duration(w) {
  return w.goal.test.seconds * w.tune.deadline;
}
function courseSpeed(c) {
  return c.vx * c.p.fx + c.vz * c.p.fz;
}
function medalFor(a, elapsed, metric) {
  const mark = a.accuracy ? Math.abs(metric) : elapsed;
  return mark <= a.gold + 1e-8 ? 3 : mark <= a.silver + 1e-8 ? 2 : 1;
}
function complete(w, won, reason, time = w.time) {
  const g = w.goal;
  if (g.done) return;
  g.done = true;
  w.over = true;
  g.time = clamp(time, 0, duration(w));
  if (time > duration(w) + 1e-9) {
    won = false;
    reason = "timeout";
  }
  g.won = won;
  g.reason = won ? "clear" : reason;
  g.medal = won ? medalFor(g.test, g.time, g.metric) : 0;
  emit(w, "goal", w.cars[0], g.medal, -1, g.time);
}
function footprint(c) {
  const ext = envelope(c.data), offset = ext.center;
  const a = angle(c.yaw - c.p.yaw), si = Math.sin(a), co = Math.cos(a);
  const long = Math.abs(co) * ext.half + Math.abs(si) * ext.width;
  const across = Math.abs(si) * ext.half + Math.abs(co) * ext.width;
  const mid2 = c.s + offset * co, lat = c.d + offset * si;
  return { s: mid2, d: lat, front: mid2 + long, rear: mid2 - long, width: across };
}
function strike(w, c, s, d, radius2) {
  const post = w.track.pos(s, d), a = c.prev, shape = envelope(c.data);
  const forward = shape.center;
  const dx2 = c.x - a.x, dz = c.z - a.z;
  const yaw = a.yaw + 0.5 * angle(c.yaw - a.yaw), co = Math.cos(yaw), si = Math.sin(yaw);
  const x = post.x - a.x, z = post.z - a.z;
  const middle = x * co + z * si - forward, side2 = z * co - x * si;
  const shift = dx2 * co + dz * si, drift = dz * co - dx2 * si;
  let t0 = 0, t1 = 1;
  for (const [start2, change, limit] of [[middle, shift, shape.half + radius2], [side2, drift, shape.width + radius2]]) {
    if (Math.abs(change) < 1e-8) {
      if (Math.abs(start2) > limit) return false;
      continue;
    }
    const left2 = (start2 - limit) / change, right2 = (start2 + limit) / change;
    t0 = Math.max(t0, Math.min(left2, right2));
    t1 = Math.min(t1, Math.max(left2, right2));
    if (t1 < t0) return false;
  }
  return true;
}
function lightStation(a, t2) {
  let s = a.start, time = 0;
  for (const [station, at3] of a.beats) {
    if (t2 <= at3) return lerp(s, station, clamp((t2 - time) / (at3 - time)));
    s = station;
    time = at3;
  }
  return s;
}
function poolAt(test, s, d, margin = 0) {
  for (const [station, side2] of test.pools) {
    if (Math.abs(s - station) <= test.poolLength * 0.5 + margin && side2 * d >= -margin && side2 * d <= test.poolWidth + margin) return true;
  }
  return false;
}
function evaluate(w, dt = DT) {
  const g = w.goal;
  if (!g || g.done) return;
  const a = g.test, c = w.cars[0], leader = w.cars[1], old = c.prev, s = c.s, time = w.time, then = time - dt;
  const crossed = (marker) => old.s <= marker && s >= marker && s > old.s;
  const fraction = (marker) => (marker - old.s) / (s - old.s);
  const at3 = (marker) => then + dt * fraction(marker);
  const clear = (end2 = time) => complete(w, true, "clear", end2);
  const fail = (reason, end2 = time) => complete(w, false, reason, end2);
  const hit2 = (kind) => w.events.some((e2) => e2.tick === w.tick && e2.kind === kind && (e2.actor === c.entry.id || e2.other === c.entry.id));
  g.time = time;
  if (then >= duration(w) - 1e-9) return fail("timeout");
  if (hit2("reset")) return fail("reset");
  // Without this, sliding along the barrier goes past every pool.
  if ((a.id === "summit" || a.id === "rain") && hit2("rail")) return fail("rail");
  if (hit2("contact")) return fail("contact");
  const body = footprint(c);
  switch (a.id) {
    case "launch": {
      const target = a.target / 3.6, forward = courseSpeed(c);
      if (forward >= target && c.u > 0 && s > old.s) {
        const p = w.track.at(old.s);
        const before = (old.vx ?? 0) * p.fx + (old.vz ?? 0) * p.fz;
        const q2 = before >= target ? 0 : clamp((target - before) / (forward - before));
        if (lerp(old.s, s, q2) < a.end) return clear(then + q2 * dt);
      }
      if (s >= a.end) return fail("late");
      break;
    }
    case "box": {
      const [l, r] = a.box;
      g.metric = Math.abs(body.s - (l + r) * 0.5);
      if (body.front > r + 1e-5) return fail("over");
      const inside = body.rear >= l && Math.abs(body.d) + body.width <= a.width * 0.5;
      g.hold = inside && c.speed < a.target ? g.hold + dt : 0;
      if (g.hold >= a.hold - 1e-7) return clear();
      break;
    }
    case "weave":
    case "apex": {
      const gates2 = a.gates;
      if (a.id === "weave") {
        for (const [station, d, width] of gates2) {
          if (Math.abs(station - c.s) > c.data.length + Math.abs(c.s - old.s)) continue;
          for (const sign of [-1, 1]) {
            const radius2 = a.radius;
            if (strike(w, c, station, d + sign * (width / 2 + radius2), radius2)) return fail("cone");
          }
        }
      }
      while (g.index < gates2.length) {
        const [station, d, width] = gates2[g.index];
        if (!crossed(station)) break;
        const k = fraction(station);
        if (Math.abs(lerp(old.d, c.d, k) - d) + body.width > width * 0.5 + 1e-3) return fail("miss", at3(station));
        g.index++;
        if (g.index === gates2.length && !a.end) return clear(at3(station));
      }
      if (a.end && crossed(a.end)) return g.index === gates2.length ? clear(at3(a.end)) : fail("miss");
      break;
    }
    case "draft": {
      const [lo, hi, lateral] = a.gap, x = leader.x - c.x, z = leader.z - c.z;
      const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
      const gap = x * co + z * si;
      // It counts from where this car has caught up. At the start it's the slower one, and being left behind would do.
      const active = (g.hold > 0 || c.u >= leader.u) && gap >= lo && gap <= hi && Math.abs(z * co - x * si) <= lateral && c.u >= 10 && leader.u >= 10 && Math.abs(angle(c.yaw - leader.yaw)) < 0.27;
      if (active) {
        g.error += Math.abs(gap - a.leader[0]) * dt;
        g.hold += dt;
        g.metric = g.error / g.hold;
        if (g.hold >= a.hold - 1e-8) return clear();
      } else {
        g.hold = g.error = g.metric = 0;
      }
      break;
    }
    case "pass": {
      g.metric = footprint(leader).front + envelope(c.data).length - body.rear;
      if (g.metric <= 0 && c.u > 0 && s > old.s && courseSpeed(c) > 0 && s < a.end) return clear();
      if (s >= a.end) return fail("behind");
      break;
    }
    case "rain": {
      for (const wheel2 of c.wheels) if (poolAt(a, wheel2.s, wheel2.d, c.data.tyreWidth * 0.5)) return fail("pool");
      g.index = a.pools.filter(([station]) => body.rear > station + a.poolLength * 0.5).length;
      if (crossed(a.end)) return clear(at3(a.end));
      break;
    }
    case "summit":
      if (crossed(a.end)) return clear(at3(a.end));
      break;
    case "pulse": {
      const beats = a.beats;
      while (g.pulse < beats.length && time >= beats[g.pulse][1] - 1e-9) emit(w, "pulse", c, ++g.pulse);
      while (g.index < beats.length) {
        const [station, desired] = beats[g.index];
        if (crossed(station)) {
          const t2 = at3(station);
          g.error = t2 - desired;
          g.metric = Math.max(g.metric, Math.abs(g.error));
          if (g.metric > a.tolerance + 1e-8) return fail(g.error < 0 ? "early" : "slow", t2);
          if (++g.index === beats.length) return clear(t2);
        } else {
          if (time > desired + a.tolerance + 1e-8) {
            g.error = time - desired;
            g.metric = Math.max(g.metric, g.error);
            return fail("slow");
          }
          break;
        }
      }
      break;
    }
  }
  if (time >= duration(w) - 1e-9) fail("timeout");
}


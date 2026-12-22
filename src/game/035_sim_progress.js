// src/sim/progress.ts
function nextGate(c, r) {
  const t2 = c.timing;
  return t2.armed ? t2.lap * r.L + r.gates[t2.gate] : 0;
}
function legalLane(c, r) {
  if (Math.abs(c.d) <= c.p.half + 0.08) return true;
  const rel = r.rel(c.s), d = c.d * r.dir;
  return r.id !== "yard" && d >= 0 && d < c.p.right + c.p.left && inPitSpan(rel) && (c.service.state !== "out" || Math.abs(rel) > 113 && d < 12);
}
function arm(c, t2) {
  const a = c.timing;
  a.armed = true;
  a.lapStart = a.sectionStart = t2;
  a.section = 0;
  a.splits = [];
  a.valid = true;
  a.gate = 0;
}
function gates(w, c, old, dt = DT, metres = dt * c.speed) {
  const r = w.track, a = c.timing;
  if (a.finish >= 0) return;
  const legal = legalLane(c, r);
  const delta = c.s - old;
  a.wrong = delta < -3e-3 && c.speed > 1.4 ? a.wrong + dt : Math.max(0, a.wrong - dt * 2);
  if (!legal) {
    a.off += dt;
    a.clean = false;
    a.valid = false;
    if (a.off === dt) emit(w, "cut", c);
  } else a.off = 0;
  const g = nextGate(c, r);
  const continuous = Math.abs(delta) < Math.max(4, c.speed * dt * 2 + 0.4);
  const crossing = delta > 0 && old <= g && c.s >= g;
  const passed = crossing && legal && continuous;
  if (passed) {
    const t2 = Math.max(0, w.time - dt + dt * (g - old) / delta);
    a.gateS = g;
    a.missed = false;
    emit(w, "gate", c, g, -1, t2);
    if (!a.armed) {
      arm(c, t2);
      a.gridTime = t2;
    } else {
      const local2 = r.gates[a.gate++];
      if (local2 === r.sections[0] || local2 === r.sections[1] || local2 === r.L) {
        a.splits.push(t2 - a.sectionStart);
        a.section++;
        a.sectionStart = t2;
        emit(w, "split", c, a.section, -1, t2);
      }
      if (local2 === r.L) {
        const time = t2 - a.lapStart;
        const legal2 = a.valid && (a.lap !== 0 || c.entry.station <= 0);
        a.laps.push({ start: a.lapStart, end: t2, time, sectors: a.splits.slice(), legal: legal2 });
        if (legal2) a.best = Math.min(a.best, time);
        a.lap++;
        emit(w, "lap", c, a.lap, -1, t2);
        if (a.lap === w.spec.laps && w.spec.laps > 0 && w.spec.rule !== "trial" && w.spec.rule !== "practice" && !w.goal) {
          a.finish = t2 + a.penalty;
          a.atFlag = { distance: Math.max(0, c.dist - clamp((w.time - t2) / dt) * metres), tyre: c.setup.tyre };
          emit(w, "finish", c, a.finish, -1, t2);
        }
        arm(c, t2);
      }
    }
  } else if (crossing || c.s > g + 0.05) {
    if (!a.missed) emit(w, "cut", c);
    a.missed = true;
    a.valid = a.clean = false;
  }
  const n = nextGate(c, r);
  if (!legal || a.missed || !continuous) return;
  const limit = passed ? c.s : Math.min(c.s, a.credit + Math.max(0, delta));
  a.credit = clamp(limit, a.gateS, Math.max(a.gateS, n - 1e-3));
  if (Math.abs(c.d) < c.p.half - 1.1 && Math.abs(angle(c.yaw - c.p.yaw)) < 0.55 && c.speed > 0.9 && !c.shield && c.service.state === "out" && delta >= 0) {
    a.safe = Math.min(c.s, a.credit);
  }
}
function reset(w, c) {
  if (c.timing.finish >= 0) return;
  const t2 = c.timing;
  const limit = Math.min(c.s, t2.safe, t2.credit, nextGate(c, w.track) - 0.65);
  const { s, d } = clearSpace(w, c, limit);
  c.shield = protectedSeconds;
  place(c, w.track, s, d, 0);
  t2.valid = t2.clean = false;
  t2.missed = false;
  t2.wrong = 0;
  t2.credit = clamp(c.s, t2.gateS, nextGate(c, w.track) - 1e-3);
  if (!w.spec.online && ["race", "versus", "team"].includes(w.spec.rule)) t2.penalty += w.tune.penalty;
  c.reset = -1;
  emit(w, "reset", c);
}
function comparePlace(a, b) {
  const x = a.timing, y = b.timing;
  if (x.finish >= 0 || y.finish >= 0) return x.finish < 0 ? 1 : y.finish < 0 ? -1 : x.finish - y.finish;
  return y.credit - x.credit;
}
function rank(w) {
  const order = w.order = w.cars.filter((c) => c.active && !c.ghost).sort((a, b) => comparePlace(a, b) || a.entry.id - b.entry.id);
  order.forEach((c, i) => {
    const t2 = c.timing;
    t2.rank = i + 1;
    c.now.place = t2.rank;
    if (t2.rank < t2.prior && w.time > 1 && t2.finish < 0 && !c.shield && c.speed > 3) emit(w, "pass", c, t2.rank, order[i + 1]?.entry.id);
    t2.prior = t2.rank;
  });
  if (w.goal || w.spec.rule === "trial" || w.spec.rule === "practice") return;
  const multi = w.spec.rule === "team" || w.spec.rule === "versus";
  const humans = order.filter((c) => c.entry.seat >= 0);
  if (w.grace < 0 && (multi ? order : humans).some((c) => c.timing.finish >= 0)) w.grace = w.time + (multi ? 45 : 8);
  if (w.grace >= 0 && w.time >= w.grace || order.every((c) => c.timing.finish >= 0)) w.over = true;
}
function teamScore(w) {
  const field2 = w.order;
  const points = field2.map((c, i) => c.timing.finish >= 0 ? field2.length - i : 0);
  let humans = 0, rivals = 0, all = true;
  field2.forEach((c, i) => {
    if (c.entry.seat >= 0) {
      humans += points[i];
      if (!points[i]) all = false;
    } else rivals += points[i];
  });
  return { points, humans, rivals, won: all && humans > rivals };
}
function removeSeat(w, id) {
  for (const c of w.cars) if (c.entry.id === id || c.entry.pair === id) c.active = false;
  rank(w);
}


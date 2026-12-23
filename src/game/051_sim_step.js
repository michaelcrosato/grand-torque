// src/sim/step.ts
/** A rival has nobody to hold a key for it: after eight seconds of getting nowhere it's put back on the road, like anyone who asks. Turning round counts as getting somewhere. */
function stranded(w, c) {
  const b = c.brain, driven = c.entry.seat >= 0 && !w.auto, waits = driven || w.goal || c.timing.finish >= 0 || c.service.state !== "out" && c.service.state !== "request";
  const got = c.s - 4 * Math.abs(angle(c.yaw - c.p.yaw));
  if (!waits && got < b.mark + 6) {
    return w.time - b.since > 8;
  }
  b.mark = got;
  b.since = w.time;
  return false;
}
function step(w, inputs, dt = DT) {
  if (w.over) return;
  w.tick++;
  w.time = w.tick / HZ;
  if (w.tick % 12 === 0) {
    const was = w.weather.rain;
    w.weather.step(w.time, w.cars, w.tune);
    if (was < 0.12 && w.weather.rain >= 0.12) emit(w, "rain", w.cars[0]);
  }
  const start2 = w.cars.map((c) => c.dist);
  for (const c of w.cars) {
    if (!c.active || c.ghost) continue;
    c.prev = c.now;
    drafting(w, c);
    const cmd = c.entry.seat < 0 || w.auto || c.timing.finish >= 0 ? ai(w, c) : inputs[c.entry.seat] || neutral();
    if (stranded(w, c)) c.reset = holdReset;
    if (!cmd.reset && c.reset !== holdReset || guided(c)) c.reset = 0;
    else if (c.reset >= 0 && (c.reset += dt) > holdReset) {
      reset(w, c);
      observeTime(w, c);
      continue;
    }
    if (!service(w, c, cmd, dt)) dynamics(w, c, cmd, dt);
  }
  for (let i = 0; i < w.cars.length; i++) for (let j = i + 1; j < w.cars.length; j++) collide(w, w.cars[i], w.cars[j], dt);
  for (const [i, c] of w.cars.entries()) {
    if (!c.active || c.ghost) continue;
    const old = c.s;
    updateStation(w, c);
    barrier(w, c);
    gates(w, c, old, dt, c.dist - start2[i]);
    observeTime(w, c);
    c.now = pose(c);
  }
  rank(w);
  if (w.goal) evaluate(w, dt);
}
function predictTick(w, c, u) {
  c.prev = c.now;
  if (c.timing.finish >= 0) return;
  if (!u.reset || guided(c)) c.reset = 0;
  else if (c.reset >= 0 && (c.reset += DT) > holdReset) {
    reset(w, c);
    return;
  }
  if (!service(w, c, u)) dynamics(w, c, u);
  updateStation(w, c);
  barrier(w, c);
  c.now = pose(c);
}


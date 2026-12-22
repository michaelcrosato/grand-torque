// src/sim/guidance.ts
function gripScale(w, c, water) {
  const tune = w.tune;
  const [dry2, wet] = conditions_default.grip[c.setup.tyre];
  const rubber2 = c.wheels.reduce((u, v) => u + v.wear, 0) / 4;
  const mu = lerp(dry2, wet * tune.wet, water) * tune.grip * (1 - 0.24 * rubber2);
  return Math.sqrt(Math.max(0.2, mu)) * (1 + 5e-3 * c.data.down);
}
function lineZone(track, i) {
  const p = track.sample(i);
  const loss = p.limit - track.sample(i + (track.id === "yard" ? 7 : 19)).limit;
  return loss > 1.45 ? 2 : loss > 0.36 ? 1 : 0;
}
function brakeTo(w, c) {
  if (!c.entry.assists.cues || w.goal || c.service.state !== "out" || c.u <= 9 || c.brake >= 0.13) return 0;
  const r = w.track, small = r.id === "yard";
  const s = c.s + (small ? Math.max(4, c.speed * 0.42) : Math.max(13, c.speed * 0.68));
  const i = Math.round(s / r.ds);
  const p = r.sample(i), after = r.nearest(s + (small ? 3 : 8));
  if (after.limit > p.limit + 0.052 && sq(p.limit) * Math.abs(p.lineK) < 0.94 * G) return 0;
  const possible = (q2) => q2.limit * gripScale(w, c, w.weather.at(q2.s, q2.line));
  const at3 = possible(p);
  if (c.speed <= at3 * 1.026) return 0;
  let lowest = p, target = at3;
  for (let d = 1; d * r.ds <= (small ? 27 : 191); d++) {
    const next = r.sample(i + d);
    if (next.limit > lowest.limit + Math.max(0.91, lowest.limit * 0.046)) break;
    if (next.limit < lowest.limit) lowest = next;
    target = Math.min(target, possible(next));
  }
  const kmh = Math.max(1, Math.round(target * 3.6 / 5)) * 5;
  return kmh < Math.round(c.speed * 3.6) ? kmh : Math.max(5, kmh - 5);
}


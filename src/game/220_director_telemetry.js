// src/director/telemetry.ts
var Samples = class {
  constructor(trace) {
    this.trace = trace;
    const { tape, id, start: start2, end: end2, distance: distance4, origin } = trace;
    const row2 = (q2, t2, s = q2.s - origin) => ({ s, elapsed: t2, kmh: q2.speed * 3.6, gas: q2.gas, brake: q2.brake });
    let last = this.start = row2(sampleLap(trace, 0), 0, 0), front = 0;
    this.max = last.kmh;
    const take = (q2) => {
      if (q2.s > front) {
        this.spans.push({ a: last, b: q2 });
        front = q2.s;
        this.max = Math.max(this.max, q2.kmh);
      }
      last = q2;
    };
    for (const [i, frame2] of pedalwork(tape, Math.max(0, Math.floor(start2 * 20) + 1), id)) {
      const at4 = frameTime(tape, i);
      if (at4 >= end2 - 1e-8) break;
      if (at4 <= start2) continue;
      const q2 = row2(frame2, at4 - start2);
      q2.s = Math.min(q2.s, distance4 - 1e-5);
      take(q2);
    }
    take(row2(sampleLap(trace, trace.time), trace.time, distance4));
    let on = this.start.brake >= 0.155, at3 = -100;
    for (let x = 0; x <= Math.ceil(distance4); x++) {
      const sample = this.read(x);
      this.points.push(sample);
      if (!on && sample.brake >= 0.155) {
        if (x - at3 > 22 && x < distance4) {
          this.brakes.push(x);
          at3 = x;
        }
        on = true;
      }
      if (on && sample.brake < 0.055) on = false;
    }
  }
  trace;
  points = [];
  brakes = [];
  max = 0;
  spans = [];
  start;
  // Keep each traced vertex inside the close view, including the
  // jump in elapsed time when a driver has backed up before a corner.
  between(lo, hi) {
    const out = [this.read(lo)];
    for (const { a, b } of this.spans) {
      if (b.s <= lo) continue;
      const last = out.at(-1);
      if (a.s <= last.s && a.elapsed > last.elapsed + 1e-8) out.push(this.at(a, b, last.s));
      if (b.s >= hi) break;
      out.push(b);
    }
    out.push(this.read(hi));
    return out;
  }
  at(a, b, x) {
    const k = clamp((x - a.s) / (b.s - a.s));
    return { s: x, elapsed: lerp(a.elapsed, b.elapsed, k), kmh: lerp(a.kmh, b.kmh, k), gas: lerp(a.gas, b.gas, k), brake: lerp(a.brake, b.brake, k) };
  }
  read(s) {
    const x = clamp(s, 0, this.trace.distance);
    if (!x) return { ...this.start };
    let lo = 0, hi = this.spans.length - 1;
    while (lo < hi) {
      const i = lo + hi >>> 1;
      if (this.spans[i].b.s < x) lo = i + 1;
      else hi = i;
    }
    const { a, b } = this.spans[lo];
    return this.at(a, b, x);
  }
};
var zoomLevels = ["lap", "sector", "detail"];
function plotWindow(L, sections, s, focus) {
  if (focus === "detail") {
    const width = Math.min(L, 200), lo = clamp(s - width * 0.5, 0, L - width);
    return { lo, hi: lo + width };
  }
  if (focus === "sector") {
    const mark = [0, ...sections, L], i = Number(s >= sections[0]) + Number(s >= sections[1]);
    return { lo: mark[i], hi: mark[i + 1] };
  }
  return { lo: 0, hi: L };
}
function compareFact(run, other, cursor2, range) {
  const nearest = (list, s) => {
    let best = 91, pick;
    for (const p of list) {
      const gap2 = Math.abs(p - s);
      if (gap2 < best) {
        pick = p;
        best = gap2;
      } else if (gap2 === best) pick = void 0;
    }
    return pick;
  };
  let a = 0, b = 0, diff = 350;
  for (const q2 of run.brakes) {
    const p = nearest(other.brakes, q2);
    if (p === void 0 || range && (Math.min(p, q2) < range.lo || Math.max(p, q2) > range.hi) || nearest(run.brakes, p) !== q2) continue;
    const score = Math.abs((q2 + p) * 0.5 - cursor2) + Math.abs(q2 - p) * 0.6;
    if (score < diff) {
      diff = score;
      a = q2;
      b = p;
    }
  }
  if (a !== b) return { kind: a < b ? "earlier" : "later", n: Math.abs(a - b), s: a, ref: b };
  const gap = Math.round(run.read(cursor2).kmh) - Math.round(other.read(cursor2).kmh);
  return { kind: !gap ? "same" : gap > 0 ? "faster" : "slower", n: Math.abs(gap), s: Math.round(cursor2) };
}
function listLaps(t2, L, driver = 0) {
  const laps = [];
  for (let i = 0; i < t2.laps[driver].length; i++) {
    const v = lapTrace(t2, driver, i, L);
    if (v) laps.push(v);
  }
  return laps;
}
function choicesFor(t2, L) {
  const user = listLaps(t2, L).reverse();
  const matches = [];
  for (const [i, e2] of t2.spec.grid.entries()) if (i && e2.model === t2.spec.grid[0].model && !e2.ghost) {
    const set2 = listLaps(t2, L, i);
    const entry4 = set2.filter((x) => x.legal).sort((a, b) => a.time - b.time)[0] || set2[0];
    if (entry4) matches.push(entry4);
  }
  return { user, matches };
}
function signed2(n, places = 3) {
  const text2 = Math.abs(n).toFixed(places);
  return (!+text2 ? "±" : n > 0 ? "+" : "−") + text2;
}


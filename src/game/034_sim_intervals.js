// src/sim/intervals.ts
var Crossings = class {
  zero;
  stamps;
  next;
  last;
  at = 0;
  constructor(start2, end2) {
    this.zero = Math.ceil(start2);
    this.next = this.zero;
    this.stamps = new Float64Array(Math.ceil(end2) - this.zero + 1);
    this.last = start2;
    if (this.next === start2) this.next++;
  }
  record(s, t2) {
    if (t2 < this.at || !Number.isFinite(t2 + s)) return;
    const x = this.last;
    if (s > x && s >= this.next) {
      while (this.next <= s && this.next - this.zero < this.stamps.length) {
        this.stamps[this.next - this.zero] = lerp(this.at, t2, clamp((this.next - x) / (s - x)));
        this.next++;
      }
    }
    this.last = s;
    this.at = t2;
  }
  read(s) {
    const a = Math.floor(s);
    if (a < this.zero || a >= this.next) return NaN;
    const i = a - this.zero, first = this.stamps[i];
    if (a === s) return first;
    if (a + 1 < this.next) return lerp(first, this.stamps[i + 1], s - a);
    if (s > this.last || this.last === a) return NaN;
    return lerp(first, this.at, (s - a) / (this.last - a));
  }
};
var race = /* @__PURE__ */ new WeakMap();
function observeTime(w, c, at3 = w.time) {
  if (w.spec.laps <= 0 || w.goal || c.ghost) return;
  const max11 = w.spec.laps * w.track.L;
  let data = race.get(c);
  if (!data) {
    data = new Crossings(Math.min(c.entry.station, 0), max11);
    race.set(c, data);
  }
  const t2 = c.timing, done = t2.finish >= 0;
  data.record(done ? max11 : Math.min(max11, t2.credit), done ? t2.finish - t2.penalty : at3);
}
function interval(w, me, other) {
  const a = me.timing, b = other.timing;
  if (a.finish >= 0 && b.finish >= 0) return b.finish - a.finish;
  const ahead = a.rank < b.rank;
  const first = ahead ? me : other;
  const station = (ahead ? b : a).credit;
  const t2 = race.get(first)?.read(station);
  if (t2 === void 0 || !Number.isFinite(t2)) return NaN;
  return (ahead ? 1 : -1) * Math.max(0, w.time - t2);
}
function lapDelta(w, c) {
  const a = c.timing;
  if (a.finish >= 0 || !a.valid || !a.lap || !Number.isFinite(a.best)) return NaN;
  const i = a.laps.findIndex((l) => l.legal && l.time === a.best);
  if (i < 0) return NaN;
  const lap = a.laps[i];
  const local2 = clamp(a.credit - a.lap * w.track.L, 0, w.track.L);
  const then = race.get(c)?.read(i * w.track.L + local2);
  return then === void 0 ? NaN : w.time - a.lapStart - (then - lap.start);
}


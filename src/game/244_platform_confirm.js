// src/platform/confirm.ts
var names = ["contact", "rail", "cut"];
var age = 47;
var count = 16;
var edge2 = new Fields([[0, age], [0, 2], [0, 11], [-1, 11], [0, 1023]]);
var code = (e2) => names.findIndex((name2) => name2 === e2.kind);
var confirmed = (e2) => code(e2) >= 0;
var Confirmations = class {
  held = [];
  keep(e2) {
    if (!confirmed(e2)) return;
    this.held.push(e2);
    if (this.held.length > count) this.held.shift();
  }
  remove(id) {
    this.held = this.held.filter((e2) => e2.actor !== id && e2.other !== id);
  }
  frame(s) {
    const [kind, tick, weather, grace, rows2] = s;
    while (this.held.length && tick - this.held[0].tick > age) this.held.shift();
    const tail2 = this.held.map((e2) => edge2.encode([tick - e2.tick, code(e2), e2.actor, e2.other, clamp(Math.round(e2.value * 10), 0, 1023)])).join("");
    return [kind, tick, weather, grace, rows2.map((r) => carFields.encode(r)), tail2];
  }
};
function readFrame(data, w, prior, limit) {
  if (!Array.isArray(data) || data.length !== 6 || data[0] !== 2 || !Array.isArray(data[4]) || data[4].length > w.cars.length) return;
  const tail2 = data[5];
  if (typeof tail2 !== "string" || tail2.length > edge2.length * count || tail2.length % edge2.length) return;
  const frame2 = [data[0], data[1], data[2], data[3], data[4].map((v) => carFields.decode(v))];
  if (!validSnapshot(frame2, w, prior, limit)) return;
  const events2 = [], seen = /* @__PURE__ */ new Set();
  const member = (id) => frame2[4].some((r) => r[0] === id);
  let last = -1;
  for (let i = 0; i < tail2.length; i += edge2.length) {
    const q2 = edge2.decode(tail2.slice(i, i + edge2.length));
    if (!q2) return;
    const [lag, index2, actor, other, strength] = q2, tick = frame2[1] - lag, kind = names[index2];
    if (tick < 0 || tick < last || !member(actor)) return;
    if (kind === "contact" ? actor === other || !member(other) : other !== -1) return;
    const token = (((lag << 2) + index2) * 12 + actor) * 13 + other;
    if (seen.has(token)) return;
    seen.add(token);
    last = tick;
    if (tick > prior) events2.push({ kind, actor, other, tick, t: tick / HZ, value: strength * 0.1 });
  }
  return { frame: frame2, events: events2 };
}
var TimingSignals = class {
  sector = 0;
  finished = false;
  deliver(c, emit3) {
    const a = c.timing, n = a.lap * 3 + a.section;
    const report = (kind, value, t2) => emit3({ kind, actor: c.entry.id, other: -1, t: t2, tick: Math.round(t2 * HZ), value });
    if (n > this.sector) {
      const previous = Math.floor(this.sector / 3);
      this.sector = n;
      if (a.section || a.laps.length) report("split", a.section || 3, a.sectionStart);
      if (a.lap > previous) report("lap", a.lap, a.lapStart);
    }
    if (!this.finished && a.finish >= 0) {
      this.finished = true;
      report("finish", a.finish, a.finish);
    }
  }
};


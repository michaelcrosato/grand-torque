// src/sim/types.ts
var models = Object.keys(cars_default);
var tyreNames = Object.keys(conditions_default.grip);
var times = ["morning", "noon", "sunset", "dusk", "night"];
var standard = { auto: true, abs: 1, tc: 1, steering: 1, line: false, cues: true };
var stock = (model2) => {
  const d = cars_default[model2];
  return { final: d.final, bias: d.bias, tyre: d.tyre, gears: false, brakes: false, aero: false };
};
var original = (model2) => {
  const { paint: paint2, rim: rim3 } = cars_default[model2];
  return { paint: paint2, rim: rim3, number: 0, stripe: 0, finish: 0 };
};
var ratios = (m, s) => cars_default[m].ratios.map((r, i) => s.gears && i > 0 ? r * (1 + 0.065 * (1 - i / cars_default[m].ratios.length)) : r);
function gearSpeed(m, s) {
  const d = cars_default[m];
  return ratios(m, s).map((r) => Math.round(d.red * 2 * Math.PI * d.radius * 3.6 / 60 / r / s.final));
}
var tuneKeys = Object.keys(tuning_default);
var defaults = Object.fromEntries(tuneKeys.map((id) => [id, tuning_default[id][0]]));
var neutral = () => ({ steer: 0, gas: 0, brake: 0, hand: false, shift: 0, reset: false, pit: 0 });
var eventKinds = ["gate", "split", "lap", "finish", "reset", "rail", "contact", "kerb", "enter", "jack", "tyres", "merge", "pass", "rain", "shift", "goal", "pulse", "cut"];
function emit(w, kind, c, value = 0, other = -1, t2 = w.time) {
  const key2 = kind + "|" + c.entry.id + "|" + other;
  if (w.stamps.get(key2) === w.tick) return;
  w.stamps.set(key2, w.tick);
  w.events.push({ kind, actor: c.entry.id, tick: w.tick, t: t2, value, other });
  if (w.events.length > 128) w.events.shift();
}


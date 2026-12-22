// src/sim/transmission.ts
function shiftTime(model2, short, gear, from) {
  return gear < 0 ? 0.135 : from === -1 ? 0.09 : (short ? 0.7 : 1) * (model2 === "miro" ? 0.34 : 0.226);
}
function changeGear(c, gear) {
  c.fromGear = c.gear;
  c.gear = gear;
  c.shift = shiftTime(c.entry.model, c.setup.gears, gear, c.fromGear);
}
var pullTicks = 24;
function pullBrake(c, hand2, dt) {
  const next = approach(c.handle ?? 0, Number(hand2), dt * HZ / pullTicks);
  c.handle = next < 1e-10 ? 0 : next > 1 - 1e-10 ? 1 : next;
}
function advanceGrip(c, dt) {
  if (c.shift > 0) {
    const time = shiftTime(c.entry.model, c.setup.gears, c.gear, c.fromGear);
    c.reach = approach(c.reach ?? 0, 1, dt / (time * 0.566));
  } else if (c.fromGear !== void 0 || c.reach) {
    c.reach = approach(c.reach ?? 0, 0, dt / 0.183);
    if (!c.reach) c.fromGear = void 0;
  }
}
var bits = (gear) => gear < 0 ? 7 : gear;
var ratio = (k) => (k & 7) === 7 ? -1 : k & 7;
function packGear(v) {
  return v.fromGear ? bits(v.gear) + 8 * bits(v.fromGear) + 64 * Math.round(255 * clamp(v.reach ?? 0)) : v.gear;
}
var validGate = (k) => k === -1 || k >= 1 && k <= 6 || k >= 9 && k <= 16383 && !!(k & 7) && !!(k & 56);
function unpackGear(k) {
  return k < 8 ? { gear: k, fromGear: void 0, reach: void 0 } : { gear: ratio(k), fromGear: ratio(k >> 3), reach: (k >> 6) / 255 };
}


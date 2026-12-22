// src/sim/output.ts
var driveEfficiency = 0.92;
var boostTarget = (rpm) => smooth(1150, 3250, rpm);
var engineOutput = (d, rpm, boost) => table(d.torque, rpm) * (d.drive === "AWD" ? lerp(0.64, 1, boost) : 1);
function curvePoint(model2, s, gear, rpm) {
  const d = cars_default[model2], torque = engineOutput(d, rpm, boostTarget(rpm));
  const ratio2 = ratios(model2, s)[gear - 1] * s.final;
  return { torque, power: torque * rpm / 9549, rpm, ratio: ratio2, speed: rpm * TAU * d.radius * 0.06 / ratio2, wheel: torque * ratio2 * driveEfficiency };
}
function maxima(model2, s) {
  const d = cars_default[model2];
  let power = 0, torque = 0, peak = 0, pull = 0;
  for (let i = d.idle; i <= d.red; i += 10) {
    const p = curvePoint(model2, s, 1, i);
    if (p.power > power) {
      power = p.power;
      peak = i;
    }
    if (p.torque > torque) {
      torque = p.torque;
      pull = i;
    }
  }
  return { peak, pull, power, torque };
}


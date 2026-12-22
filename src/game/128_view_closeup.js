// src/view/closeup.ts
var parts = ["pedals", "lever", "gauges", "blades", "steering", "signals"];
var cycleTime = 5;
function testPose(e2, rest, { id, seconds }) {
  const d = cars_default[e2.model], v = { ...rest, steer: 0 };
  const t2 = mod(seconds, cycleTime);
  const pulse = (first, last, s) => smooth(first, first + s, t2) * smooth(last, last - s, t2);
  let phase = 0;
  switch (id) {
    case "pedals":
      v.gas = pulse(0.21, 1.48, 0.48);
      v.brake = pulse(1.68, 2.97, 0.42);
      v.fromGear = 1;
      v.gear = 2;
      v.shift = (1 - clamp((t2 - 3.2) / 1.542)) * shiftTime(e2.model, e2.setup.gears, 2, 1);
      break;
    case "lever": {
      v.fromGear = t2 < 2.5 ? 2 : 3;
      v.gear = t2 < 2.5 ? 3 : 2;
      const duration4 = shiftTime(e2.model, e2.setup.gears, v.gear, v.fromGear);
      v.handle = pulse(1.631, 3.382, 0.465);
      v.hand = v.handle > 0.32;
      v.shift = duration4 * (1 - clamp((mod(t2, 2.5) - 0.152) / (duration4 * 6.23)));
      break;
    }
    case "gauges": {
      const fraction = pulse(0, 4.82, 1.988);
      v.speed = (e2.model === "leto" ? 220 : e2.model === "miro" ? 200 : e2.model === "brina" ? 280 : 300) * fraction / 3.6;
      v.hand = t2 > 0.16 && t2 < 0.954;
      v.handle = pulse(0.083, 1.071, 0.264);
      v.gas = fraction;
      v.heat = 23 + 608 * fraction;
      v.rpm = d.idle + fraction * (d.red - d.idle);
      v.gear = 1 + Math.round((d.ratios.length - 1) * fraction);
      break;
    }
    case "steering":
      v.steer = 0.559 * Math.sin(TAU * t2 / cycleTime);
      break;
    case "signals":
      v.brake = pulse(0.263, 2.553, 0.39);
      if (t2 > 2.12 && t2 < 4.526) v.gear = -1;
      break;
    case "blades":
      phase = smooth(0.154, 2.138, t2) + smooth(2.294, 4.354, t2);
      break;
  }
  return { v, sweep: { phase: mod(phase, 1), angle: (1 - Math.cos(phase * TAU)) * 0.671 } };
}
function inspectionLens(d, body, aspect, { id, zoom }) {
  const { x, y, z, h, centre: centre3, height: height3 } = footwell(d);
  const aim = (eye, point, width, depth) => {
    const from = body.localToWorld(V(...eye)), to = body.localToWorld(V(...point));
    const span5 = Math.max(width, depth * aspect) / zoom;
    const lens = 360 * Math.atan2(span5 * 0.5, from.distanceTo(to)) / Math.PI;
    return { from, to, lens, x: 0, y: aspect < 0.82 ? -0.02 : -0.033 };
  };
  switch (id) {
    case "pedals":
      return aim([x + 0.316, h + 0.088, z + 0.051], [centre3, height3, z], 0.481, 0.319);
    case "lever":
      return aim([x + 0.109, y + 0.015, 0.349], [x + 0.243, y - 0.362, 0.038], 0.476, 0.359);
    case "gauges":
      return aim([x + 0.259, y + 0.033, z], [x + 0.493, y - (d.engine === "V8" ? 0.17 : 0.219), z], 0.522, 0.307);
    case "blades": {
      const [base2, roof] = d.glass, ax = 0.646 * base2 + 0.354 * roof;
      return aim([base2 + 1.775, y + 0.646, -0.575], [ax, y - 0.116, 0], d.width * 1.05, 1.062);
    }
    case "steering":
      return aim(
        [d.axles[0] - 0.242, d.radius + 0.12, -d.width * 0.5 - 1.023],
        [d.axles[0], d.radius, d.track * -0.5 - d.tyreWidth * 0.5],
        1.037,
        1.084
      );
    case "signals": {
      const [tail2, , top3] = d.body[0];
      return aim([tail2 - 1.963, top3 * 1.171, -0.713], [tail2, 0.72, 0], d.width * 1.327, 1.564);
    }
  }
}


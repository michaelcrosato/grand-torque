// src/view/shutter.ts
var shutterSpeeds = [0, 1e3, 500, 250, 125, 60];
var pupilCount = 13;
function captures(speed = 0) {
  return pupilCount * (speed === 60 ? 9 : speed === 125 ? 5 : speed === 250 ? 3 : speed === 500 ? 3 : 1);
}
function shutterRay(i, speed = 0) {
  if (!speed || i === 0) return { eye: i, time: 0 };
  const pairs = (captures(speed) - 1) / 2, j = i - 1 >> 1;
  const jump = pairs === 6 ? 5 : pairs === 19 ? 11 : pairs === 32 ? 19 : 35;
  const bin = j * jump % pairs + 1;
  const d = i % 2 ? 1 : -1, r = j % pupilCount;
  const side2 = (Math.floor(j / 6) % 2 ? 1 : -1) * d;
  const jitter2 = 0.24 * Math.sin(2.399963229728653 * (3 + bin));
  return { eye: r === 12 ? 0 : 1 + 2 * (r % 6) + Number(side2 < 0), time: d * (bin + jitter2) / (speed * (2 * pairs + 1)) };
}
function wheelRates(w) {
  const t2 = replays.get(w);
  if (!t2) return w.cars.map((c) => c.wheels.map((a) => a.omega));
  const u = sampleIndex(t2, w.time - t2.offset);
  return w.cars.map((c, i) => {
    const stop = c.now.serial;
    for (const a of [Math.floor(u + 1e-7), Math.floor(u + 1e-7) - 1]) {
      if (a < 0 || a >= t2.length - 1) continue;
      const p = decode(t2, a, i), q2 = decode(t2, a + 1, i);
      if (p.serial !== stop || q2.serial !== stop) continue;
      const dt = frameTime(t2, a + 1) - frameTime(t2, a);
      if (dt > 1e-6) return q2.spin.map((n, k) => (n - p.spin[k]) / dt);
    }
    return c.wheels.map(() => 0);
  });
}
function followPose(p, track, dt, radius2, rates) {
  if (!dt || p.boxTime >= 0 || p.jack > 0) return p;
  const a = Math.cos(p.yaw), b = Math.sin(p.yaw);
  const vx = p.vx ?? a * p.speed, vz = p.vz ?? b * p.speed;
  const x = p.x + vx * dt, z = p.z + vz * dt, yaw = p.yaw + (p.yawRate ?? 0) * dt;
  const base2 = track.project(p.x, p.z, p.s, 6), at3 = track.project(x, z, p.s, 6);
  const y = p.y + (height(at3, at3.d) - height(base2, base2.d));
  const spin2 = p.spin.map((r, i) => r + dt * (rates?.[i] ?? (vx * a + vz * b) / radius2));
  return { ...p, x, y, z, yaw, s: at3.s, d: at3.d, spin: spin2 };
}
var lattices = {
  13: [5, 4, 2, 5],
  39: [14, 18, 9, 7],
  65: [13, 23, 2, 8],
  117: [1, 6, 1, 43]
};
function sensorRay(i, count2) {
  if (!i) return [0, 0];
  const [step6, offset, flip, slope2] = lattices[count2], half2 = (count2 - 1) / 2;
  const j = i - 1 >> 1, sign = (i % 2 ? 1 : -1) * (Math.floor(j / flip) % 2 ? 1 : -1);
  const n = (step6 * j + offset) % half2 + 1;
  return [sign * n / count2, sign * ((n * slope2 + half2) % count2 - half2) / count2];
}


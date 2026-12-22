// src/view/travel.ts
function strip(r, x, z, p) {
  let station = p.s;
  for (let k = 0; k < 2; k++) {
    const i = Math.floor(station / r.ds), a = r.sample(i), b = r.sample(i + 1), t2 = station / r.ds - i;
    const X3 = x - lerp(a.x, b.x, t2), Z3 = z - lerp(a.z, b.z, t2);
    const fx2 = lerp(a.fx, b.fx, t2), fz = lerp(a.fz, b.fz, t2);
    const scale2 = fx2 * (b.x - a.x) + fz * (b.z - a.z) - X3 * (b.fx - a.fx) - Z3 * (b.fz - a.fz);
    station += r.ds * (X3 * fx2 + Z3 * fz) / Math.max(0.45, scale2);
  }
  const q2 = r.at(station);
  const d = ((z - q2.z) * q2.fx - (x - q2.x) * q2.fz) / (q2.fx * q2.fx + q2.fz * q2.fz);
  return Object.assign(q2, { d, dist: p.dist });
}
var band = [-0.954, -0.84, -0.63, 0, 0.63, 0.84, 0.954];
function top2(r, q2, d, p, fast, front, z, bank, ds) {
  const h = height(q2, q2.d), edge3 = Math.abs(q2.d) - q2.half, sign = Math.sign(q2.d);
  if (edge3 < -0.411) return h;
  const shoulder2 = smooth(-0.063, 0.046, edge3);
  let level = -shoulder2 * (q2.yard ? 4e-3 : lerp(4e-3, 8e-3, smooth(1.1, 1.61, edge3)));
  if (!q2.yard && sign === r.dir && Math.abs(r.rel(q2.s)) < 224) level = shoulder2 * 9e-3 * smooth(220, 168, Math.abs(r.rel(q2.s)));
  if (edge3 <= 0.033 && edge3 > -0.396) {
    const overlap = Math.abs(edge3 + 0.155) - 0.093;
    level = Math.max(level, (paintLift - 1e-3) * smooth(0.46 * d.tyreWidth, 0.31 * d.tyreWidth, overlap));
  }
  if (q2.kerb !== sign || edge3 > 1.05 || edge3 < -0.17) return h + level;
  const steer = front ? Math.atan2(d.base * Math.tan(p.steer), d.base - z * Math.tan(p.steer)) : 0;
  const angle2 = p.yaw + steer - q2.yaw;
  const co = Math.cos(angle2), si = Math.sin(angle2);
  const i = Math.floor(q2.s / r.ds);
  const slope2 = (height(r.sample(i + 1), q2.d) - height(r.sample(i), q2.d)) * ds / r.ds;
  const along = slope2 * co + bank * si - p.pitch * Math.cos(steer) - p.roll * Math.sin(steer);
  const across = bank * co - slope2 * si - p.roll * Math.cos(steer) + p.pitch * Math.sin(steer);
  for (const b of band) {
    const side2 = b * d.tyreWidth * 0.5;
    const camber = across * side2 - d.radius * (Math.abs(b) > 0.9 ? 0.027 : Math.abs(b) > 0.7 ? 4e-3 : 0);
    for (let k = -3; k <= 3; k++) {
      const step6 = 0.032 * k;
      const x = edge3 + sign * (si * step6 + co * side2);
      const y = bevel(r, sign, fast, q2.s + (co * step6 - si * side2) * ds, x);
      const lift = y + camber + along * step6 - step6 * step6 / (d.radius * 2);
      level = Math.max(level, lift - 14e-4);
    }
  }
  return h + level;
}
function travel(r, d, p, fast = false, fit = true) {
  if (p.jack > 0 || p.boxTime >= 0) return p;
  const a = Math.cos(p.yaw), b = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch);
  const cr = Math.cos(p.roll), sr = Math.sin(p.roll);
  const ux = b * sr - a * sp * cr, uz = -a * sr - b * sp * cr, uy = cp * cr;
  const y = p.y, stroke = [0, 0, 0, 0], normal = [1, 1, 1, 1], limit = bumpStop(d.travel);
  let min5 = -Infinity, max11 = Infinity, mean = 0, div4 = 0;
  for (let i = 0; i < 4; i++) {
    const x = d.base * ((i < 2 ? 1 : 0) - d.front), z = (i % 2 ? 0.5 : -0.5) * d.track;
    const u = x * cp - z * sp * sr, s = p.stroke[i];
    const wx = p.x + a * u - b * z * cr + s * ux, wz = p.z + b * u + a * z * cr + s * uz;
    const bottom2 = y + x * sp + z * sr * cp + s * uy, near = r.project(wx, wz, p.s, 7);
    const q2 = Math.abs(near.d) > 2.64 ? strip(r, wx, wz, near) : near;
    const ds = Math.sqrt(1 + q2.slope * q2.slope) / Math.max(0.5, 1 - q2.k * q2.d);
    const along = (ux * q2.fx + uz * q2.fz) * ds;
    const bank = Math.tan(q2.bank) - (Math.abs(q2.d) >= q2.half ? 0 : 2 * q2.crown * q2.d / (q2.half * q2.half));
    const rise2 = q2.slope * along + bank * (uz * q2.fx - ux * q2.fz);
    const norm = normal[i] = 1 / Math.max(0.6, uy - rise2);
    const patch3 = s + (top2(r, q2, d, p, fast, i < 2, z, bank, ds) - bottom2) * norm;
    min5 = Math.max(min5, (patch3 - limit) / norm);
    max11 = Math.min(max11, (patch3 - limit + d.travel) / norm);
    const weight = 0.5 * (i < 2 ? d.front : 1 - d.front);
    mean += (patch3 - s) * weight;
    div4 += weight * norm;
    stroke[i] = patch3;
  }
  if (fit && min5 > max11 + 18e-4) {
    const [fl, fr, rl, rr] = stroke;
    const twist = Math.abs(fl - fr - rl + rr) * 0.5;
    const excess = min5 - max11;
    const fraction = clamp((excess - 4e-4) / Math.max(2e-3, d.travel + excess - twist));
    const pitch2 = p.pitch + fraction * (fl + fr - rl - rr) * 0.5 / d.base;
    const roll = p.roll + fraction * (fr + rr - fl - rl) * 0.5 / d.track;
    return travel(r, d, { ...p, pitch: pitch2, roll }, fast, false);
  }
  const lift = clamp(mean / div4, min5, Math.max(min5, max11));
  for (let i = 0; i < 4; i++) stroke[i] = clamp(stroke[i] - lift * normal[i], limit - d.travel, limit);
  return { ...p, y: y + lift, stroke };
}


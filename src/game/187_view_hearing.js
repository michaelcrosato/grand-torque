// src/view/hearing.ts
function listen(w, shot, old) {
  const { camera: cam, cut: key2 } = shot;
  const { x, y, z } = cam.position, e2 = cam.matrixWorld.elements;
  const t2 = w.time, dt = old ? t2 - old.t : 0;
  let vx = 0, vy = 0, vz = 0;
  if (old && old.key === key2 && dt >= 0 && dt < 0.245) {
    const dx2 = x - old.x, dy2 = y - old.y, dz = z - old.z;
    const d = Math.hypot(dx2, dy2, dz);
    if (d < dt * 106 + 1e-4) {
      const k = 1 - Math.exp(-24 * dt), step6 = Math.max(1e-4, dt);
      vx = lerp(old.vx, dx2 / step6, k);
      vy = lerp(old.vy, dy2 / step6, k);
      vz = lerp(old.vz, dz / step6, k);
    }
  }
  const r = w.track, q2 = r.project(x, z);
  const below = smooth(6.2, 4.9, y - height(q2, q2.d));
  const cover = shelter(r, q2.s) * below * smooth(q2.half + 4, q2.half + 1.8, q2.dist);
  return { x, y, z, vx, vy, vz, rx: e2[0], ry: e2[1], rz: e2[2], key: key2, t: t2, s: q2.s, cover };
}
function placement(c, humans, eye) {
  const primary = humans[0];
  let near = primary, side2 = 0;
  const atLens = !!eye;
  if (!eye && humans.length > 1) {
    let min5 = Infinity;
    for (const a of humans) {
      const d = Math.hypot(c.x - a.x, c.z - a.z);
      if (d < min5) {
        near = a;
        min5 = d;
      }
    }
    side2 = -0.41 + 0.82 * humans.indexOf(near) / (humans.length - 1);
  }
  const target = c === primary, local2 = !eye && near === c;
  const dx2 = c.x - (eye ?? near).x, dz = c.z - (eye ?? near).z;
  const dy2 = eye ? c.y + 0.483 - eye.y : 0;
  const len = Math.hypot(dx2, dz, dy2);
  const across = eye ? dx2 * eye.rx + dy2 * eye.ry + dz * eye.rz : -dx2 * Math.sin(near.yaw) + dz * Math.cos(near.yaw);
  const pan2 = side2 + (1 - Math.abs(side2)) * clamp(across / Math.max(2, len), -1, 1);
  const falloff = atLens ? smooth(143, 106, len) : smooth(57, 48, len);
  const level = atLens ? (target ? 0.875 : 0.47) / (1 + 0.052 * Math.max(0, len - 2.8)) : local2 ? 0.882 : 0.369 / (1 + len * 0.114);
  const gain = level * falloff / Math.sqrt(humans.length);
  const vy = eye ? eye.vy - c.speed * Math.sin(c.pitch) : 0;
  const radial = (((eye ?? near).vx - c.vx) * dx2 + vy * dy2 + ((eye ?? near).vz - c.vz) * dz) / Math.max(1, len);
  return { c, near, local: local2, pan: pan2, gain, len, priority: local2 || target ? -1 : len, doppler: 343 / (343 - clamp(radial, -105, 76)) };
}


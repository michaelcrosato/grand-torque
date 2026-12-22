// src/sim/sweep.ts
function separation(a, b, dx2, dz, u, v, at3) {
  const ax = Math.cos(u), az = Math.sin(u), bx = Math.cos(v), bz = Math.sin(v);
  const x = dx2 + b.center * bx - a.center * ax, z = dz + b.center * bz - a.center * az;
  const cos4 = Math.abs(ax * bx + az * bz), sin7 = Math.abs(az * bx - ax * bz);
  let nx = ax, nz = az, distance4 = -Infinity, second = false;
  function test(fx2, fz, extent, onB = false) {
    const offset = x * fx2 + z * fz, gap = Math.abs(offset) - extent;
    if (gap > distance4) {
      distance4 = gap;
      second = onB;
      nx = offset < 0 ? -fx2 : fx2;
      nz = offset < 0 ? -fz : fz;
    }
  }
  test(ax, az, a.half + b.half * cos4 + b.width * sin7);
  test(-az, ax, a.width + b.width * cos4 + b.half * sin7);
  test(bx, bz, b.half + a.half * cos4 + a.width * sin7, true);
  test(-bz, bx, b.width + a.width * cos4 + a.half * sin7, true);
  return { dx: dx2, dz, ax, az, bx, bz, nx, nz, distance: distance4, at: at3, second };
}
function endGap(a, b) {
  return separation(envelope(a.data), envelope(b.data), b.x - a.x, b.z - a.z, a.yaw, b.yaw, 1);
}
function rotationStep(g, a, b, da, db, tx, tz) {
  const { nx, nz, ax, az, bx, bz } = g, omega = g.second ? db : da;
  da -= omega;
  db -= omega;
  const speed = Math.hypot(tx, tz);
  const drift = tx * nx + tz * nz + omega * (g.dz * nx - g.dx * nz);
  const acc = a.radius * da * da + b.radius * db * db + 2 * Math.abs(omega) * speed + sq(omega) * (Math.hypot(g.dx, g.dz) + (1 - g.at) * speed);
  const linear = g.dx * nx + g.dz * nz;
  const ca = ax * nx + az * nz, sa = ax * nz - az * nx, cb = bx * nx + bz * nz, sb = bx * nz - bz * nx;
  let first = Infinity;
  for (const x of [a.rear, a.front]) for (const z of [-a.width, a.width]) {
    const base2 = linear - ca * x - sa * z, delta = drift - da * (sa * x - ca * z);
    for (const u of [b.rear, b.front]) for (const v of [-b.width, b.width]) {
      const separation2 = base2 + cb * u + sb * v;
      const rate2 = delta + db * (sb * u - cb * v);
      const disc = Math.sqrt(rate2 * rate2 + 2 * acc * separation2);
      const t2 = rate2 < 0 ? 2 * separation2 / (disc - rate2) : acc > 0 ? (disc + rate2) / acc : Infinity;
      first = Math.min(first, t2);
    }
  }
  return first;
}
function gapBefore(a, b, rest) {
  return separation(
    envelope(a.data),
    envelope(b.data),
    b.x - a.x - (b.vx - a.vx) * rest,
    b.z - a.z - (b.vz - a.vz) * rest,
    a.yaw - a.yawRate * rest,
    b.yaw - b.yawRate * rest,
    0
  );
}
function strike2(a, b, moving2, rest = 0) {
  const A = envelope(a.data), B = envelope(b.data), radius2 = A.radius + B.radius;
  const dx2 = b.x - a.x, dz = b.z - a.z;
  if (moving2 && a.prev.serial === a.serial && b.prev.serial === b.serial) {
    const x = rest ? dx2 - (b.vx - a.vx) * rest : b.prev.x - a.prev.x;
    const z = rest ? dz - (b.vz - a.vz) * rest : b.prev.z - a.prev.z;
    const tx = dx2 - x, tz = dz - z, len2 = tx * tx + tz * tz;
    const f = len2 ? clamp(-(x * tx + z * tz) / len2) : 0;
    if (sq(x + tx * f) + sq(z + tz * f) > sq(radius2)) return;
    const da = rest ? rest * a.yawRate : angle(a.yaw - a.prev.yaw), db = rest ? rest * b.yawRate : angle(b.yaw - b.prev.yaw);
    const spin2 = Math.abs(da) * A.radius + Math.abs(db) * B.radius;
    let at3 = 0;
    for (let attempt = 0; attempt < 40; attempt++) {
      const g = separation(A, B, x + tx * at3, z + tz * at3, a.yaw - da * (1 - at3), b.yaw - db * (1 - at3), at3);
      if (at3 === 0 && g.distance < 0) break;
      if (g.distance <= 1e-10) return g;
      const closing = spin2 - tx * g.nx - tz * g.nz;
      if (closing <= 0 || g.distance > closing * (1 - at3) + 1e-12) return;
      const step6 = attempt < 3 ? g.distance / closing : rotationStep(g, A, B, da, db, tx, tz);
      if (step6 > 1 - at3 + 1e-9) return;
      at3 = Math.min(1, at3 + step6);
    }
  } else if (dx2 * dx2 + dz * dz > radius2 * radius2) return;
  const q2 = separation(A, B, dx2, dz, a.yaw, b.yaw, 1);
  if (q2.distance < 0) return q2;
}
function surface2(s, cos4, sin7, side2, origin) {
  const front = Math.abs(cos4) > 1e-11, right2 = Math.abs(sin7) > 1e-11;
  const x = s.center + (front ? side2 * Math.sign(cos4) * s.half : 0);
  const z = right2 ? side2 * Math.sign(sin7) * s.width : 0;
  const mid2 = origin - x * sin7 + z * cos4;
  const span5 = (!front ? s.half : 0) + (!right2 ? s.width : 0);
  const reach2 = Math.abs(cos4) * s.half + Math.abs(sin7) * s.width;
  return { lo: mid2 - span5, hi: mid2 + span5, normal: s.center * cos4 + side2 * reach2 };
}
function levers(a, b, g) {
  const { nx, nz, ax, az, bx, bz, dx: dx2, dz } = g;
  const offset = dz * nx - dx2 * nz;
  const p = surface2(envelope(a.data), ax * nx + az * nz, ax * nz - az * nx, 1, 0);
  const q2 = surface2(envelope(b.data), bx * nx + bz * nz, bx * nz - bz * nx, -1, offset);
  const mid2 = 0.5 * (Math.max(p.lo, q2.lo) + Math.min(p.hi, q2.hi));
  return { rnA: -mid2, rnB: offset - mid2, rtA: p.normal + 0.5 * g.distance, rtB: q2.normal - 0.5 * g.distance };
}


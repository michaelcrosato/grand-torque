// src/sim/contact.ts
function drafting(w, c) {
  let draft = 0;
  if (c.speed >= 10 && !c.shield && !c.ghost) {
    const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
    for (const o of w.cars) if (o !== c && o.active && !o.ghost && !o.shield && o.speed >= 10) {
      const x = o.x - c.x, z = o.z - c.z, s = x * co + z * si, d = Math.abs(z * co - x * si);
      if (s >= 6 && s <= 35 && d < 1.7 && Math.abs(angle(o.yaw - c.yaw)) < 0.27)
        draft = Math.max(draft, smooth(35, 6, s) * smooth(1.7, 0.35, d) * smooth(10, 17, c.speed));
    }
  }
  c.draft = draft;
}
function barrier(w, c) {
  const p = c.p, r = w.track;
  const service2 = c.service.state === "in" || c.service.state === "box" || c.service.state === "leave";
  const limits2 = r.bounds(p, service2);
  if (Math.min(limits2.left + c.d, limits2.right - c.d) > 3.94) return;
  const d = c.data, yaw = c.yaw - p.yaw, co = Math.cos(c.yaw), si = Math.sin(c.yaw);
  const b = envelope(d), offset = b.center;
  const lo = b.rear - 0.111, hi = b.front + 0.111;
  const concrete = r.id === "yard" ? 0 : smooth(195, 179, Math.abs(r.rel(c.s)));
  const width = b.width + 0.115 + (b.mirror - b.width - 0.051) * concrete;
  let diff = 0, nx = -p.fz, nz = p.fx;
  const stations2 = r.id === "yard" ? [lo, (lo + offset) * 0.5, offset, (hi + offset) * 0.5, hi] : [lo, offset, hi];
  for (const x of stations2) for (const z of [-width, width]) {
    const q2 = r.project(c.x + co * x - si * z, c.z + si * x + co * z, c.s, 8);
    const edge3 = r.bounds(q2, service2);
    const depth = q2.d - clamp(q2.d, -edge3.left, edge3.right);
    if (!depth) continue;
    const k = Math.floor(q2.s / r.ds), a = r.sample(k), e2 = r.sample(k + 1);
    const A = r.bounds(a, service2), E = r.bounds(e2, service2);
    const u = xyz(a, depth > 0 ? A.right : -A.left), v = xyz(e2, depth > 0 ? E.right : -E.left);
    const dx2 = v.x - u.x, dz = v.z - u.z, len = Math.hypot(dx2, dz);
    const normalX = -dz / len, normalZ = dx2 / len;
    const advance = depth * (normalZ * q2.fx - normalX * q2.fz) / Math.max(0.54, normalZ * p.fx - normalX * p.fz);
    if (Math.abs(advance) > Math.abs(diff)) {
      diff = advance;
      nx = normalX;
      nz = normalZ;
    }
  }
  if (!diff) return;
  c.x += p.fz * diff;
  c.z -= p.fx * diff;
  c.d -= diff;
  p.d = c.d;
  p.dist = Math.abs(c.d);
  const vn = c.vx * nx + c.vz * nz;
  if (vn * diff <= 0) return;
  const hit2 = Math.abs(vn), slide = 1 - clamp(hit2 * 0.011, 0, 0.25);
  c.vx = (c.vx - nx * vn * 1.19) * slide;
  c.vz = (c.vz - nz * vn * 1.19) * slide;
  velocity(c, co, si);
  c.yawRate = clamp(c.yawRate * 0.47 - Math.sin(2 * yaw) * 0.8, -1.7, 1.7);
  if (c.rail <= 0) emit(w, "rail", c, hit2);
  c.rail = 0.22;
  c.impact = 0.14;
}
function collide(w, a, b, dt = 0) {
  if (a.ghost || b.ghost || !a.active || !b.active || a.shield > 0 || b.shield > 0 || a.service.state === "box" || b.service.state === "box" || Math.abs(a.y - b.y) > 1.95) return;
  if (Math.abs(a.x - b.x) > 14 || Math.abs(a.z - b.z) > 14) return;
  let hit2 = strike2(a, b, dt > 0);
  if (!hit2) return;
  const am = 1 / a.data.mass, bm = 1 / b.data.mass;
  const separate = (gap2, distance4) => {
    const move = distance4 / (am + bm);
    a.x -= gap2.nx * move * am;
    a.z -= gap2.nz * move * am;
    b.x += gap2.nx * move * bm;
    b.z += gap2.nz * move * bm;
  };
  let strength = 0, remaining = dt;
  for (let pass = 0; hit2; pass++) {
    if (pass === 5) {
      const count2 = Math.ceil(remaining * 12e3);
      for (let i = count2 - 1; i >= 0; i--) {
        const rest = remaining * i / count2, gap2 = gapBefore(a, b, rest);
        if (gap2.distance >= 0) continue;
        strength = Math.max(strength, impulse(a, b, gap2, rest));
        separate(gap2, Math.min(-gap2.distance + 1e-7, 0.32));
      }
      break;
    }
    const vn = impulse(a, b, hit2, remaining);
    strength = Math.max(strength, vn);
    remaining *= 1 - hit2.at;
    if (!vn || remaining <= 1e-9) break;
    separate(hit2, 1e-8);
    hit2 = strike2(a, b, true, remaining);
  }
  const gap = endGap(a, b);
  if (gap.distance < 0) separate(gap, Math.min(8e-4 - gap.distance, 0.32) * 0.89);
  if (!strength) return;
  if (!a.impact || !b.impact || strength > 2) emit(w, "contact", a, strength, b.entry.id);
  a.impact = b.impact = 0.21;
  if (a.timing.finish < 0) a.timing.clean = false;
  if (b.timing.finish < 0) b.timing.clean = false;
}
function impulse(a, b, hit2, dt) {
  const { nx, nz } = hit2;
  const am = 1 / a.data.mass, bm = 1 / b.data.mass, ia = 1 / yawInertia(a), ib = 1 / yawInertia(b);
  const { rnA, rnB, rtA, rtB } = levers(a, b, hit2);
  const dx2 = b.vx - a.vx, dz = b.vz - a.vz;
  const vn = dx2 * nx + dz * nz + rnB * b.yawRate - rnA * a.yawRate;
  if (vn >= 0) return 0;
  const vt = dz * nx - dx2 * nz + rtB * b.yawRate - rtA * a.yawRate;
  const nn = am + bm + ia * sq(rnA) + ib * sq(rnB), tt = am + bm + ia * sq(rtA) + ib * sq(rtB);
  const nt = ia * rnA * rtA + ib * rnB * rtB, free = -vn * 1.145 / nn;
  let slide = -0.56 * (vt + nt * free) / (tt - nt * nt / nn);
  let push = free - nt * slide / nn;
  if (Math.abs(slide) > push * 0.33) {
    const ratio2 = Math.sign(slide) * 0.33;
    push = -vn * 1.145 / (nn + ratio2 * nt);
    slide = ratio2 * push;
  }
  const ix = nx * push - nz * slide, iz = nz * push + nx * slide;
  const rest = (1 - hit2.at) * dt;
  const kick = (c, inv, spin2) => {
    const speed = c.speed;
    c.vx += ix * inv;
    c.vz += iz * inv;
    c.yawRate += spin2;
    if (rest) {
      c.x += ix * inv * rest;
      c.z += iz * inv * rest;
      c.yaw = angle(c.yaw + spin2 * rest);
    }
    velocity(c);
    if (rest) c.dist += rest * (c.speed - speed);
  };
  kick(a, -am, -ia * (rnA * push + rtA * slide));
  kick(b, bm, ib * (rnB * push + rtB * slide));
  return -vn;
}
function updateStation(w, c) {
  const p = c.p = w.track.project(c.x, c.z, c.s);
  c.s += wrap(p.s - c.s, w.track.L);
  c.d = p.d;
}


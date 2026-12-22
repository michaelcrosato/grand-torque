// src/sim/rejoin.ts
var holdReset = 0.76;
var protectedSeconds = 1.85;
function moving(c) {
  const b = envelope(c.data), fx2 = Math.cos(c.yaw), fz = Math.sin(c.yaw);
  return {
    x: c.x + b.center * fx2,
    z: c.z + b.center * fz,
    fx: fx2,
    fz,
    vx: c.vx,
    vz: c.vz,
    half: b.half,
    width: b.mirror,
    swing: Math.abs(c.yawRate) * Math.hypot(b.half + Math.abs(b.center), b.mirror)
  };
}
function approachTime(a, b, margin, horizon) {
  const x = a.x - b.x, z = a.z - b.z, vx = a.vx - b.vx, vz = a.vz - b.vz, growth = a.swing + b.swing;
  if (Math.max(Math.abs(x), Math.abs(z)) > 7 + (0.01 + Math.abs(vx) + Math.abs(vz) + growth) * horizon) return Infinity;
  let enter = 0, leave = horizon;
  function clip(speed, room) {
    if (speed > 0) leave = Math.min(leave, room / speed);
    else if (speed < 0) enter = Math.max(enter, room / speed);
    else if (room < 0) return false;
    return enter <= leave;
  }
  function axis(fx2, fz) {
    const radius2 = margin + a.half * Math.abs(fx2 * a.fx + fz * a.fz) + a.width * Math.abs(fz * a.fx - fx2 * a.fz) + b.half * Math.abs(fx2 * b.fx + fz * b.fz) + b.width * Math.abs(fz * b.fx - fx2 * b.fz);
    const d = fx2 * x + fz * z, v = fx2 * vx + fz * vz;
    return clip(v - growth, radius2 - d) && clip(-v - growth, radius2 + d);
  }
  if (!axis(a.fx, a.fz) || !axis(-a.fz, a.fx) || !axis(b.fx, b.fz) || !axis(-b.fz, b.fx)) return Infinity;
  return enter;
}
function protection(w, c, dt) {
  if (!c.shield) return;
  c.shield = Math.max(0, c.shield - dt);
  if (c.shield) return;
  const a = moving(c);
  for (const o of w.cars) {
    if (o === c || o.ghost || !o.active) continue;
    if (approachTime(a, moving(o), 0.34, 0.43) !== Infinity) {
      c.shield = 0.12;
      return;
    }
  }
}
function clearSpace(w, c, limit) {
  const r = w.track, b = envelope(c.data), horizon = 0.66;
  const traffic2 = w.cars.filter((o) => o !== c && o.active && !o.ghost).map(moving);
  if (!traffic2.length) return { s: limit, d: 0 };
  let open = -1, best = 0, chosen = { s: limit, d: 0 };
  for (let back = 0; back <= 82 && (open < 0 || back <= open + 6); back += 0.5) {
    const start2 = limit - back, p = r.at(start2);
    const edge3 = p.half - b.mirror - 0.48;
    for (const d of [0, -2.4, 2.4, -1.2, 1.2, -3.6, 3.6, -edge3, edge3, -4.8, 4.8]) {
      if (Math.abs(d) > edge3) continue;
      let s = start2, q2 = p, pos = r.pos(s, d);
      if (d) {
        let lead = r.rel(r.project(pos.x, pos.z, s).s - start2);
        for (let attempt = 0; attempt < 5 && lead > 1e-8; attempt++) {
          s -= clamp(lead + 1e-3, 0, 0.5);
          q2 = r.at(s);
          pos = r.pos(s, d);
          lead = r.rel(r.project(pos.x, pos.z, s).s - start2);
        }
        if (lead > 1e-8) continue;
      }
      const fx2 = Math.cos(q2.yaw), fz = Math.sin(q2.yaw);
      const a = {
        x: pos.x + fx2 * b.center,
        z: pos.z + fz * b.center,
        fx: fx2,
        fz,
        half: b.half,
        width: b.mirror,
        vx: 0,
        vz: 0,
        swing: 0
      };
      let clear = Infinity;
      for (const o of traffic2) {
        clear = Math.min(clear, approachTime(a, o, 0.14, horizon));
        if (clear === 0) break;
      }
      if (clear === Infinity) return { s, d };
      if (clear > 0.09 && open < 0) open = back;
      if (clear > best) {
        best = clear;
        chosen = { s, d };
      }
    }
  }
  return chosen;
}


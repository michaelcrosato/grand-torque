// src/view/tracklens.ts
function trackLens(w, p, eye, at3, theta, range, rise2, otherPoses) {
  const r = w.track;
  const service2 = p.pit === "in" || p.pit === "box" || p.pit === "leave";
  let h = r.project(at3.x, at3.z, p.s);
  const limits2 = r.bounds(h, service2), side2 = h.d + (eye.z - at3.z) * h.fx - (eye.x - at3.x) * h.fz;
  const over = side2 - clamp(side2, -limits2.left + 0.563, limits2.right - 0.563);
  const reach2 = 1 / Math.hypot(1, smooth(7, 17, range) * over / 7.67);
  const steps2 = 9, x = (eye.x - at3.x) * reach2 / steps2, z = (eye.z - at3.z) * reach2 / steps2;
  eye.copy(at3);
  for (let i = 0; i < steps2; i++) {
    eye.x += x;
    eye.z += z;
    h = r.project(eye.x, eye.z, h.s, 9);
    for (let j = 0; j < 4; j++) {
      const edge3 = r.bounds(h, service2);
      const push = h.d - clamp(h.d, -edge3.left + 0.563, edge3.right - 0.563);
      if (Math.abs(push) < 25e-5) break;
      eye.x += h.fz * push;
      eye.z -= h.fx * push;
      h = r.project(eye.x, eye.z, h.s, 9);
    }
  }
  const dx2 = eye.x - at3.x, dz = eye.z - at3.z, radius2 = Math.hypot(dx2, dz);
  const ground = height(h, h.d);
  const span5 = Math.min(7.8, range);
  const folded = clamp(1 - (radius2 / span5) ** 3) ** 1.24;
  let high = ground + Math.min(9, rise2 + span5 * folded);
  for (const [i, o] of w.cars.entries()) {
    const a = otherPoses?.[i] ?? o.now;
    if (a.x === p.x && a.z === p.z || Math.abs(a.x - eye.x) + Math.abs(a.z - eye.z) > 8) continue;
    const form2 = envelope(o.data), x2 = eye.x - a.x, z2 = eye.z - a.z, s = Math.sin(a.yaw), c = Math.cos(a.yaw);
    const u = Math.max(0, Math.abs(c * x2 + s * z2 - form2.center) - form2.half);
    const v = Math.max(0, Math.abs(c * z2 - s * x2) - form2.mirror);
    const roof = a.y + o.data.glass[4] + 0.539 + 0.15 * a.jack;
    high = Math.max(high, lerp(ground + 0.18, roof, smooth(2.37, 0.31, Math.hypot(u, v))));
  }
  if (r.id !== "yard") {
    const cross2 = (s, half2, underside, weight = 1) => {
      const a = r.rel(h.s - s), b = a + r.rel(p.s - h.s);
      const gap2 = a * b <= 0 ? 0 : Math.min(Math.abs(a), Math.abs(b));
      const k = weight * smooth(half2 + 8, half2, gap2);
      if (!k) return;
      const max11 = r.at(s).y + underside;
      high = lerp(high, Math.min(max11, high), k);
    };
    cross2(30, 1.89, 4.45, smooth(13.85, 9.56, h.d * r.dir));
    cross2(-388 * r.dir, 3.52, 4.59);
    cross2(-114.45, 1.75, 3.178, smooth(4.2, 8.64, h.d * r.dir));
    const arch = r.id === "coast" ? arcade : tunnel;
    const gap = (s) => Math.abs(r.rel(s - r.dir * (arch.a + arch.b) * 0.5)) - (arch.b - arch.a) * 0.5;
    const roof = h.y + (r.id === "coast" ? 5.39 : 4.18);
    high = lerp(high, Math.min(high, roof), smooth(9, 1, Math.min(gap(p.s), gap(h.s))));
  }
  eye.y = Math.max(ground + 0.18, high);
  const roll = angle(Math.atan2(dz, dx2) - theta) * folded;
  return { radius: radius2, roll, clear: eye.y - ground };
}


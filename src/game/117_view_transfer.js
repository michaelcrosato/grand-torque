// src/view/transfer.ts
const T45=__webgpu;
function cut(a, axis, edge3) {
  const out = [];
  let u = a.at(-1);
  for (const v of a) {
    const A = edge3 ? 1 - u[axis] : u[axis], B = edge3 ? 1 - v[axis] : v[axis];
    if (A * B < 0) {
      const r = A / (A - B);
      const q2 = u.map((x, j) => lerp(x, v[j], r));
      q2[axis] = edge3;
      out.push(q2);
    }
    if (B >= 0) out.push(v);
    u = v;
  }
  return out;
}
function apply(out, under, side2, span5, ink7, project) {
  const index2 = under.index, pos = under.attributes.position, normal = under.attributes.normal;
  const axis = side2 ? 2 : 1, delta = (side2 || 1) * (ink7 === "number" ? 36e-4 : 176e-5);
  const corners2 = [];
  const tex = [], points = [], normals2 = [], faces2 = [];
  for (let k = 0; k < index2.count; k += 3) {
    const i = index2.getX(k), j = index2.getX(k + 1), l = index2.getX(k + 2);
    const col = span5 ? Math.min(i, j, l) % span5 : 0;
    if (span5 && (side2 ? col < 7 || col >= span5 - 3 : col >= 7)) continue;
    for (const id of [i, j, l]) if (!corners2[id]) {
      const x = pos.getX(id), y = pos.getY(id), z = pos.getZ(id);
      const [u, v] = project(x, y, z, span5 ? Math.floor(id / span5) : 0, id);
      corners2[id] = [u, v, x, y, z, normal.getX(id), normal.getY(id), normal.getZ(id)];
    }
    const a = corners2[i], b = corners2[j], c = corners2[l];
    if (Math.min(a[0], b[0], c[0]) >= 1 || Math.max(a[0], b[0], c[0]) <= 0 || Math.min(a[1], b[1], c[1]) >= 1 || Math.max(a[1], b[1], c[1]) <= 0) continue;
    let part = [a, b, c];
    for (const dim of [0, 1]) {
      if (!part.length) break;
      part = cut(part, dim, 0);
      if (part.length) part = cut(part, dim, 1);
    }
    if (part.length < 3) continue;
    const start2 = points.length / 3;
    for (const p of part) {
      tex.push(p[0], p[1]);
      points.push(p[2], p[3], p[4]);
      points[points.length + axis - 3] += delta;
      normals2.push(p[5], p[6], p[7]);
    }
    const same = (i2, j2) => Math.fround(part[i2][2]) === Math.fround(part[j2][2]) && Math.fround(part[i2][3]) === Math.fround(part[j2][3]) && Math.fround(part[i2][4]) === Math.fround(part[j2][4]);
    for (let u = 2; u < part.length; u++) {
      if (same(0, u) || same(0, u - 1) || same(u, u - 1)) continue;
      faces2.push(start2, start2 + u - 1, start2 + u);
    }
  }
  if (!faces2.length) return;
  const geo = new T45.BufferGeometry();
  geo.setAttribute("position", new T45.Float32BufferAttribute(points, 3));
  geo.setAttribute("normal", new T45.Float32BufferAttribute(normals2, 3));
  geo.setAttribute("uv", new T45.Float32BufferAttribute(tex, 2));
  geo.setIndex(faces2);
  out.push({ ink: ink7, geo, axis, delta, under });
}
var discs = {
  // Centre X, centre height, diameter. Clear the glass, vents and handle.
  leto: [0.071, 0.579, 0.403],
  sera: [0.04, 0.531, 0.373],
  miro: [0.025, 0.538, 0.34],
  vela: [0.052, 0.491, 0.333],
  brina: [0.039, 0.549, 0.406]
};
function sideLines(out, s, panel5) {
  const { g, sign, span: span5, rings } = panel5;
  const { stripe: stripe2, number: number2 } = s.e.look;
  const band2 = (fn, ink7 = "line") => apply(out, g, sign, span5, ink7, fn);
  const early = s.e.model === "miro", hatch2 = s.e.model === "leto", v8 = s.e.model === "vela";
  const from = v8 && stripe2 !== 4 ? -0.31 : s.rear + s.arch + 0.062, to = s.front - s.arch - 0.064;
  const u = (x) => (x - from) / (to - from);
  if (number2 > 0) {
    const [cx, y0, size4] = discs[s.e.model];
    band2((x, y) => [0.5 + sign * (x - cx) / size4, 0.5 + (y - y0) / size4], "number");
  }
  if (stripe2 === 1 || stripe2 === 3) {
    const h = early ? 0.295 : hatch2 ? 0.276 : v8 ? 0.216 : 0.218;
    const scale2 = early ? 0.621 : hatch2 ? 0.78 : v8 ? 0.827 : 1;
    const rake2 = v8 ? 0.034 : early ? 0.019 : hatch2 ? 0.038 : 0.053;
    const belt = (k, w) => band2((x, y) => [u(x), (y - h - k * scale2 - rake2 * sq(1 - clamp(u(x)))) / (w * scale2)]);
    if (stripe2 === 1) {
      belt(0, 0.068);
      belt(0.084, 0.013);
    } else {
      belt(0, 0.013);
      belt(0.026, 0.052);
      belt(0.091, 0.013);
    }
  } else if (stripe2 === 2) {
    for (let j = 0; j < 3; j++) band2((x, y, z, row2) => {
      const start2 = early ? 0.302 : hatch2 ? 0.28 : 0.224, margin = early ? 0.106 : 0.07;
      const v = (y - start2) / (rings[row2].shoulder - margin - start2);
      const width = j === 2 ? 0.04 : early ? 0.055 : 0.073;
      if (early) return [(x - from - 0.028 - 0.116 * v - 0.085 * j) / width, v];
      return [(x - to + 0.126 + 0.183 * v + 0.104 * j) / width, v];
    }, j === 2 ? "flash" : "line");
  } else if (stripe2 === 4) {
    for (let j = 0; j < 2; j++) band2((x, y) => {
      if (v8) {
        const along = (x + 0.595) / (to + 0.595), lift = 1 - clamp((x + 0.595) / 0.97);
        return [along, (y - 0.243 - 0.347 * lift ** 1.445 - 0.043 * j) / (0.029 + 0.013 * j)];
      }
      const f = u(x), left2 = 1 - clamp(f);
      if (early || hatch2) return [f, (y - (early ? 0.309 : 0.282) - 0.242 * left2 ** 1.88 - 0.052 * j) / (0.037 + 0.014 * j)];
      return [f, (y - 0.205 - 0.038 * f - 0.359 * left2 ** 1.88 - 0.058 * j) / (0.039 + 0.019 * j)];
    }, j === 1 ? "line" : "flash");
    for (const a of s.d.axles) {
      band2((x, y, z, row2) => {
        const t2 = (x - a) / (0.837 * s.arch);
        const k = rings[row2];
        const h = Math.min(0.043, (k.shoulder - k.arch) * 0.389);
        return [t2 * 0.5 + 0.5, (y - k.arch - h) / 0.016];
      });
    }
  }
}
function transfers(s, skins2, roof, scoop) {
  const out = [];
  const { stripe: stripe2, number: number2 } = s.e.look;
  if (s.e.ghost || !stripe2 && !number2) return out;
  for (const panel5 of skins2) sideLines(out, s, panel5);
  if (stripe2 >= 1 && stripe2 <= 3) {
    const [cowl, a, b, deck2] = s.d.glass;
    const marks2 = stripe2 === 1 ? [[0.026, 0.145], [-0.145, -0.026]] : stripe2 === 2 ? scoop ? [[-0.515, -0.449], [-0.428, -0.395]] : s.e.model === "miro" ? [[-0.374, -0.308], [-0.281, -0.252]] : [[-0.443, -0.377], [-0.35, -0.321]] : [[-0.175, 0.175], [-0.21, -0.193], [0.193, 0.21]];
    for (const [left2, right2] of marks2) {
      const stripeOn = (g, span5, start2, end2) => {
        apply(out, g, 0, span5, "line", (x, y, z) => [(x - start2) / (end2 - start2), (z / s.hw - left2) / (right2 - left2)]);
      };
      stripeOn(roof, 0, b - 0.039, a + 0.018);
      if (scoop && stripe2 !== 2) {
        apply(out, scoop, 0, 0, "line", (x, y, z, row2, id) => [scoop.attributes.uv.getX(id), (z / s.hw - left2) / (right2 - left2)]);
      }
      for (const { sign, span: span5, g } of skins2) {
        if (sign < 0 && left2 >= 0 || sign > 0 && right2 <= 0) continue;
        stripeOn(g, span5, cowl + 0.045, lipX(s) - 9e-3);
        if (deck2 - s.tail > 0.21) stripeOn(g, span5, s.tail + 0.052, deck2 - 0.052);
      }
    }
  }
  return out;
}


// src/view/lamps.ts
const T58=__webgpu;
var lists = /* @__PURE__ */ new WeakMap();
function lamps(r) {
  const previous = lists.get(r);
  if (previous) return previous;
  const a = [];
  if (r.id !== "yard") {
    for (let j = 0; j < r.n; j += 44) {
      const p = r.sample(j);
      if (Math.abs(r.rel(p.s)) < 240 || shelter(r, p.s) >= 0.01) continue;
      const side2 = j % 88 === 0 ? 1 : -1;
      const q2 = xyz(p, side2 > 0 ? p.right : -p.left);
      const foot2 = new T58.Vector3(q2.x, q2.y, q2.z);
      const bulb = new T58.Vector3(0, 10.012, -side2 * 3.517).applyEuler(new T58.Euler(0, -p.yaw, p.slope, "YZX")).add(foot2);
      a.push({ s: p.s, side: side2, quay: false, foot: foot2, bulb });
    }
    for (const side2 of [-1, 1]) for (let j = -6; j <= 6; j++) {
      const x = j * 38, s = x * r.dir, z = r.at(s).z + (side2 < 0 ? -12.02 : 20.717);
      const foot2 = new T58.Vector3(x, 6, z);
      a.push({ s, side: side2, quay: true, foot: foot2, bulb: new T58.Vector3(x, 19.273, z - 5 * side2) });
    }
  }
  lists.set(r, a);
  return a;
}
function lampField(r, s) {
  const rel = Math.abs(r.rel(s));
  const out = [];
  for (const lamp of lamps(r)) {
    const ds = Math.abs(r.rel(lamp.s - s - 6));
    if (ds > 66 || lamp.quay && Math.abs(lamp.s) > 160 && lamp.side > 0) continue;
    let strength = lamp.quay ? smooth(38, 17, ds) : smooth(65, 26, ds);
    if (lamp.quay) strength *= smooth(242, 210, rel);
    else strength *= smooth(181, 204, rel);
    if (strength > 0) out.push({ lamp, strength });
  }
  return out;
}


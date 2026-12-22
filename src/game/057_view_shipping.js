// src/view/shipping.ts
var crossings = {
  garage: { length: 224, radius: 58, speed: 1.18, offset: 149.35 },
  coast: { length: 77, radius: 54, speed: 2.48, offset: 47 },
  yard: { length: 293, radius: 66, speed: 1.77, offset: 46 }
};
function voyage(t2, zone) {
  const { length: l, radius: r, speed, offset } = crossings[zone];
  const total = l * 2 + r * TAU, half2 = total / 2;
  const s = mod(t2 * speed + offset, total);
  const k = s >= half2 ? -1 : 1, d = mod(s, half2);
  const a = Math.max(0, (d - l) / r);
  const fx2 = k * Math.cos(a), fz = k * Math.sin(a);
  const x = k * (Math.min(d, l) - l / 2) + r * fz, z = -r * fx2;
  if (zone === "garage") return { x, z: z + 189, fx: fx2, fz };
  if (zone === "yard") return { x: 177 + z, z: x + 14.5, fx: fz, fz: fx2 };
  return { x: 543 + z, z: -73.5 - x, fx: fz, fz: -fx2 };
}
function sail(root, t2, zone) {
  const pos = voyage(t2, zone);
  const q2 = zone === "garage" ? 0.58 : 1;
  root.position.set(pos.x, q2 * (0.179 * Math.sin(t2 * 0.681) + 0.057 * Math.sin(t2 * 1.16)), pos.z);
  root.rotation.set(0.0123 * Math.sin(t2 * 0.715), -Math.atan2(pos.fz, pos.fx), q2 * 584e-5 * Math.sin(t2 * 0.658), "YZX");
  return pos;
}


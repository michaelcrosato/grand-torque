// src/view/flank.ts
var profiles = {
  // Height below upper rail at rear and front, indentation, lower lip,
  // upper crease and shoulder. Heights as fractions of door depth.
  sera: [0.308, 0.737, 0.043, 0.032, 0.159, 0.999],
  leto: [0.519, 0.713, 0.03, 0.023, 0.144, 1.002],
  miro: [0.583, 0.742, 0.023, 0.013, 0.225, 0.996],
  brina: [0.486, 0.532, 0.031, 0.027, 0.153, 1.002],
  vela: [0.332, 0.651, 0.054, 0.036, 0.129, 1.001]
};
function pressing(car2, ring6, x, rear, front, rel) {
  const [lo, hi, depth, lip2, ridge, belt] = profiles[car2];
  const q2 = clamp((x - rear - 0.428) / (front - rear - 0.856));
  const f = smooth(rear, rear + 0.36, x) * smooth(front, front - 0.36, x) * smooth(1.046, 1.698, rel);
  const a = ring6[12], b = ring6[13], c = ring6[14], d = ring6[15], e2 = ring6[16];
  const rows2 = [];
  const add = (from, to, u, h, y) => {
    const pos = lerp(from[0], to[0], u), width = lerp(from[1], to[1], u);
    rows2.push([lerp(pos, lerp(ring6[11][0], ring6[18][0], h), f), lerp(width, y, f)]);
  };
  const long = car2 === "sera" || car2 === "vela", classic = car2 === "miro", box12 = car2 === "brina";
  const waist = lerp(lo, hi, long ? Math.sqrt(0.12 + 0.88 * q2) : q2);
  const start2 = ridge * (box12 ? 1.1 : 1) + (long ? 0.029 * q2 : 0);
  const pinch = 0.9816 - depth * (0.81 + 0.19 * Math.sin(Math.PI * q2));
  add(a, b, 0.155, start2 - 0.037, belt - 1e-3);
  add(a, b, 0.342, start2, belt);
  add(a, b, 0.54, start2 + (classic ? 0.064 : 0.034), belt - (classic ? 1e-3 : 3e-3));
  add(a, b, 1, lerp(start2, waist, 0.438), lerp(belt, pinch, classic ? 0.19 : 0.372));
  add(b, c, 0.61, waist - 0.064, pinch + 38e-4);
  add(b, c, 1, waist, pinch);
  add(c, d, 0.36, waist + 0.044, pinch + lip2 * 0.267);
  add(c, d, 1, lerp(waist, 0.915, classic ? 0.573 : 0.443), pinch + lip2);
  add(d, e2, 0.42, lerp(waist, 0.915, 0.742), lerp(pinch + lip2, 0.952, 0.183));
  ring6.splice(13, 3, ...rows2);
}


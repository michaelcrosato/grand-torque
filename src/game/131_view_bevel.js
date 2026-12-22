// src/view/bevel.ts
var section = [0, 0.098, 0.611, 0.792, 0.849];
var rib = [0.081, 1, 1, 0.789, 0.025];
var steps = (fast) => fast ? 4 : 6;
var paintLift = 47e-4;
function bevel(r, side2, fast, s, x) {
  if (x < 0 || x > section[4]) return -4e-3;
  const n = steps(fast), station = s / r.ds;
  if (r.sample(Math.floor(station)).kerb !== side2) return -4e-3;
  const k = Math.floor(station * n), t2 = station * n - k;
  const j = x < section[1] ? 0 : x < section[2] ? 1 : x < section[3] ? 2 : 3;
  const u = (x - section[j]) / (section[j + 1] - section[j]);
  const h1 = kerbHeight(k * r.ds / n), h2 = kerbHeight((k + 1) * r.ds / n);
  return 4e-3 + (t2 > u ? lerp(h1, h2, t2) * rib[j] + u * h2 * (rib[j + 1] - rib[j]) : lerp(h1, h2, t2) * rib[j + 1] + (1 - u) * h1 * (rib[j] - rib[j + 1]));
}


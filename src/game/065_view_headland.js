// src/view/headland.ts
function hash(ix, iz) {
  let n = Math.imul(ix, 18451) ^ Math.imul(iz, 21737) | 0;
  n = Math.imul(n ^ n >>> 16, 2146121005);
  n = Math.imul(n ^ n >>> 15, 2221713035);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
}
/** The hashes at the corners of a lattice, `w` by `h`: a picture asks for each of them hundreds of times. */
function hashes(w, h, seed = 0) {
  const all = new Float64Array(w * h);
  for (let z = 0, i = 0; z < h; z++) for (let x = 0; x < w; x++, i++) all[i] = hash(x + seed, z);
  return all;
}
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), a = x - ix, b = z - iz;
  // smooth(0, 1, a), of what is between them already.
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), u), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
}
function fbm(x, z, count2 = 5) {
  let s = 0, f = 0.5;
  for (let j = 0; j < count2; j++) {
    s += noise(x, z) * f;
    const xx = x * 1.804 + z * 0.936;
    z = z * 1.804 - x * 0.936;
    x = xx;
    f *= 0.5;
  }
  return s;
}
function headlandAt(x, z, yard = false) {
  const noise1 = fbm(x * 0.012, z * 0.012, 5), micro = fbm(x * 0.075, z * 0.075, 4), a = fbm(x * 4e-3 + 81, z * 4e-3 + 2, 5);
  const headland = clamp((-z - 52) / 460);
  const ridge = lerp(1, 84, headland) * (0.235 + a * 0.839);
  const cliff = smooth(345, 565, Math.abs(x));
  let h = ridge + (noise1 - 0.3) * lerp(12, 82, headland) + micro * 2.35;
  const seaLimit = 25 + 33 * noise(x * 7e-3, 75) - 228 * smooth(324, 514, Math.abs(x));
  const drop = smooth(seaLimit, seaLimit + 38, z);
  if (yard) h = 8 + noise1 * 4;
  h = lerp(h, -6 - cliff * 3, Math.max(drop, smooth(590, 672, Math.abs(x)), smooth(-690, -819, z)));
  const southeast = smooth(336, 433, x) * smooth(-275, -169, z);
  const marina = smooth(-456, -615, z) * smooth(-364, -222, x) * smooth(76, -14, x);
  h = lerp(h, -8, Math.max(southeast, marina));
  return { noise1, micro, headland, h };
}


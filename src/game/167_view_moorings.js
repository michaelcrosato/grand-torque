// src/view/moorings.ts
const T75=__webgpu;
var piers = [-185, -130, -75, -20];
var mast = [14.48, 5.63, 3.54];
var berthZ = (i) => -663.5 + 11 * i;
var trim3 = [2311012, 2374993, 3966337, 10830132, 16116183, 16184297, 14999763, 15394269];
var cleats = [V(-4.71, 1.183, -1.013), V(-4.71, 1.183, 1.013), V(3.56, 1.343, 0.817)];
function berths() {
  const rng = new Random(2571, "pontoon");
  const list = [];
  for (const pier of piers) for (const side2 of [-1, 1]) for (let i = 0; i < 9; i++) {
    if (rng.next() < 0.251 && !(i === 8 && pier === -130)) continue;
    const type = rng.pick([0, 0, 0, 1, 1, 2]);
    const size4 = type === 0 ? rng.range(0.932, 1.227) : type === 1 ? rng.range(0.826, 1.105) : rng.range(0.733, 1.03);
    const x = pier + side2 * (4.046 + size4 * 5.07), z = berthZ(i);
    list.push({
      x,
      z,
      side: side2,
      pier,
      size: size4,
      type,
      tint: rng.pick(trim3),
      phase: rng.next() * TAU,
      speed: rng.range(0.683, 1.065),
      yaw: rng.range(-0.037, 0.037),
      leeward: rng.next() < 0.5 ? 1 : -1,
      matrix: new T75.Matrix4()
    });
  }
  return list;
}
var e = new T75.Euler();
var spin = new T75.Quaternion();
var at2 = V();
var size2 = V();
function afloat(b, t2, overcast) {
  const swell = t2 * b.speed + b.phase;
  const wave = t2 * 1.573 + b.x * 0.176 - b.z * 0.109;
  const height3 = 0.094 * (1 + 0.64 * overcast) * (1 + 0.065 * (b.z + 620) / 11) / b.size;
  const lift = height3 * (0.777 * Math.sin(wave) + 0.36 * Math.sin(swell));
  const roll = height3 * (0.153 * Math.cos(wave - 0.291) + 0.078 * Math.cos(swell));
  const pitch2 = height3 * (0.069 * Math.sin(wave + 0.417) + 0.049 * Math.cos(swell));
  const yaw = (b.side < 0 ? Math.PI : 0) - b.yaw + 97e-4 * Math.sin(0.638 * swell);
  e.set(roll, yaw, pitch2, "YZX");
  spin.setFromEuler(e);
  at2.set(b.x + b.side * 0.073 * Math.cos(swell * 0.764), lift, b.z + 0.095 * Math.cos(0.658 * swell));
  return b.matrix.compose(at2, spin, size2.setScalar(b.size));
}
function ties(b) {
  return cleats.map((inside, j) => {
    const lug = inside.clone();
    if (j === 2) lug.z *= b.leeward;
    const post = j < 2 ? V(b.pier + b.side * 2.282, 1.462, b.z + (j ? 1 : -1) * b.side * 1.828) : V(b.x + b.side * 3.99 * b.size, 1.241, b.z + 5.5 * b.side * b.leeward);
    return { b, lug, post, base: post.clone().sub(lug.clone().multiplyScalar(b.size * b.side).add(V(b.x, 0, b.z)).setY(lug.y * b.size)).length() };
  });
}
function sag(r, length7) {
  return clamp(0.15 + 0.49 * (r.base - length7), 0.048, 0.298);
}


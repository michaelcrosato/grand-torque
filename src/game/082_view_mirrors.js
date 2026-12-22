// src/view/mirrors.ts
const T22=__webgpu;
var rearAngle = 26;
var rearScale = 2;
var rearRatio = 3.682 * rearScale;
var dy = Math.tan(rearAngle * Math.PI / 360);
var dx = dy * rearRatio;
function centralGlass() {
  const panel5 = new T22.PlaneGeometry(0.231, 0.062);
  const uv8 = panel5.getAttribute("uv");
  for (let i = 0; i < uv8.count; i++) uv8.setXY(i, 0.5 + (0.5 - uv8.getX(i)) / rearScale, 1 - uv8.getY(i));
  return panel5;
}
function wingUV(sign, u, v) {
  const azimuth2 = sign * 0.536 + u * 0.432;
  const slope2 = v * 0.151 / Math.cos(Math.min(0.837, Math.abs(azimuth2)));
  return [0.5 - Math.tan(azimuth2) / dx * 0.5, 0.5 - slope2 / dy * 0.5];
}
var outline = (t2) => {
  const round2 = (u) => Math.sign(u) * Math.pow(Math.abs(u), 0.77);
  return [round2(Math.cos(t2)), round2(Math.sin(t2))];
};
function housing(root, m, sign, high) {
  rod(root, m.dark, [0, -0.051, 0], [-0.045, 0.017, sign * 0.212], 0.029, 0.035);
  const pod = group(root, -0.039, 0.038, 0.217 * sign);
  pod.rotation.set(0, -sign * (sign < 0 ? 0.324 : 0.491), -0.157, "YXZ");
  const sides2 = high ? few(52, 30) : 20;
  const part = (material, start2, end2, n, fn) => {
    const geo = gridGeo(sides2, n, (i, j) => {
      const [u, v] = outline(i / sides2 * TAU), k = j / n, r = fn(k);
      return [lerp(start2, end2, k), v * r * 0.065, u * r * 0.143];
    });
    mesh(pod, geo, material);
  };
  part(m.paint, 0.116, -0.068, high ? 12 : 5, (k) => Math.pow(1 - (1 - k) ** 2.735, 0.48) * 0.992);
  part(m.trim, -0.067, -0.089, 4, (k) => 0.994 - 0.072 * k * k);
  part(m.rubber, -0.088, -0.091, 1, (k) => 0.926 - 0.088 * k);
  part(m.chrome, -0.089, -0.094, 6, (k) => 0.86 * Math.sqrt(1 - k));
  if (high) {
    const points = Array.from({ length: 48 }, (_, i) => {
      const [u, v] = outline(i / 48 * TAU);
      return [-0.091, v * 0.056, u * 0.124];
    });
    line(pod, m.dark, points, 28e-4, 6, 48, true);
  }
  batch(root, true);
  return pod;
}
function wingGlass(parent, sign, material) {
  const n = few(56, 34), h = few(8, 5);
  const disc = (i, j) => {
    const [u, v] = outline(i / n * TAU);
    return [j / h * u, j / h * v];
  };
  const geo = gridGeo(n, h, (i, j) => {
    const [u, v] = disc(i, j);
    return [-0.096 + 36e-4 * (j / h) ** 2, v * 0.055, u * 0.122];
  }, true, (i, j) => {
    const [u, v] = disc(i, j);
    return wingUV(sign, u, v);
  });
  const lens = mesh(parent, geo, material, 0, 0, 0, false);
  lens.userData.live = true;
  lens.visible = false;
  return lens;
}
var eyeRise = (id) => id === "miro" || id === "brina" ? 0.063 : 0.034;
function cockpitWindow(id, tall) {
  const slope2 = id === "miro" || id === "brina" ? 0.094 : 0.105;
  return { down: slope2 + 0.027 * (1 - tall), vertical: 71 + tall * 6 };
}
function liner(top3, x, z) {
  let px2 = x;
  for (let k = 0; k < 4; k++) {
    const u = z / top3(px2, 1)[2];
    px2 += x - top3(px2, u)[0];
  }
  return top3(px2, z / top3(px2, 1)[2])[1];
}
function centralMount(model2, top3, aspect = 16 / 9) {
  const [x, y, z] = cars_default[model2].cockpit;
  const offset = eyeRise(model2);
  const eye = V(x, y + offset, z);
  const over = Math.sqrt(smooth(16 / 9, 0.801, aspect)), size4 = clamp(aspect * 1.22, 0.301, 1);
  const glass12 = V(0.476, lerp(0.108 - offset, 0.127, smooth(1.607, 0.801, aspect)), 0.252 * (1 - over));
  const rotation2 = new T22.Quaternion().setFromAxisAngle(V(0, 1), -0.265 * (1 - over));
  const point = (dx2, dy2, dz, k) => V(dx2, dy2, dz).multiplyScalar(size4).applyQuaternion(rotation2).add(glass12).multiplyScalar(k).add(eye);
  let lo = 0.363, hi = 1;
  for (let i = 0; i < 14; i++) {
    const f = (hi + lo) * 0.5;
    const p = point(0.052, 0.048, -0.135, f);
    if (p.y + 0.014 > liner(top3, p.x, p.z)) hi = f;
    else lo = f;
  }
  const base2 = point(0.046, 0.016, 0, lo);
  const x0 = base2.x + 0.011, z0 = base2.z + 3e-3;
  const pad = V(x0, liner(top3, x0, z0), z0);
  const normal = V(liner(top3, x0 + 1e-3, z0) - liner(top3, x0 - 1e-3, z0), -2e-3, liner(top3, x0, z0 + 1e-3) - liner(top3, x0, z0 - 1e-3)).normalize();
  const anchor = new T22.Quaternion().setFromUnitVectors(V(0, 1), normal);
  const foot2 = lerp(1, 0.655, over);
  const end2 = pad.clone().addScaledVector(normal, 0.018 * foot2);
  const v = end2.clone().sub(base2);
  const link = { length: v.length(), position: base2.clone().lerp(end2, 0.5), quaternion: new T22.Quaternion().setFromUnitVectors(V(0, 1), v.normalize()) };
  return { eye, foot: foot2, scale: lo * size4, origin: point(0, 0, 0, lo), rotation: rotation2, pad, base: base2, normal, anchor, link };
}
function centralMirror(parent, top3, id, m, mat7) {
  const g = group(parent), anchor = group(parent);
  box(g, m.rubber, 0.049, 0.088, 0.266, 0.025, 1e-3, 0, 0.017);
  box(g, m.trim, 9e-3, 0.078, 0.246, 5e-3, 0, 0, 4e-3);
  box(g, m.rubber, 0.023, 0.011, 0.046, 0.01, -0.046, 0, 5e-3);
  sphere(g, m.rubber, 0.017, 0.017, 0.017, 0.046, 0.016, 0);
  batch(g, true);
  cyl(anchor, m.dark, 0.023, 59e-4, 0, 3115e-6, 0, "y", 27, 0.0227);
  cyl(anchor, m.rubber, 0.013, 0.013, 0, 0.0119, 0, "y", 21, 0.019);
  sphere(anchor, m.rubber, 0.014, 0.014, 0.014, 0, 0.018, 0);
  batch(anchor, true);
  const bar = group(parent);
  cyl(bar, m.trim, 96e-4, 1, 0, 0, 0, "y", 14, 0.011);
  const face4 = mesh(g, centralGlass(), mat7, 0, 0, 0, false);
  face4.rotation.y = -Math.PI / 2;
  face4.userData.live = true;
  const full = centralMount(id, top3);
  let active = -1, last = -1, other = full;
  function fit(aspect = 16 / 9) {
    const k = Math.min(16 / 9, aspect);
    if (k === active) return;
    active = k;
    if (k < 16 / 9 && last !== k) {
      last = k;
      other = centralMount(id, top3, k);
    }
    const q2 = k === 16 / 9 ? full : other;
    g.scale.setScalar(q2.scale);
    g.position.copy(q2.origin);
    g.quaternion.copy(q2.rotation);
    anchor.position.copy(q2.pad);
    anchor.quaternion.copy(q2.anchor);
    anchor.scale.setScalar(q2.foot);
    bar.position.copy(q2.link.position);
    bar.scale.set(q2.foot, q2.link.length, q2.foot);
    bar.quaternion.copy(q2.link.quaternion);
  }
  fit();
  return { face: face4, fit, bones: [g, anchor, bar] };
}


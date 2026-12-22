// src/view/pools.ts
const T24=__webgpu;
const N7=__tsl;
function roadPlane(r, p) {
  const d = clamp(p.d, -16, 16);
  const point = (s, y) => V().copy(r.pos(s, y));
  const centre3 = point(p.s, d);
  const axis = point(p.s + 2.16, d).sub(point(p.s - 2.16, d));
  const edge3 = point(p.s, d + 1).sub(point(p.s, d - 1));
  const n = edge3.cross(axis).normalize();
  if (n.y < 0) n.negate();
  return new T24.Plane().setFromNormalAndCoplanarPoint(n, centre3);
}
function bounce(cam, water, plane, mode) {
  const h = plane.distanceToPoint(cam.position);
  if (h < 0.03) return 0;
  const n = plane.normal, eye = water.position.copy(cam.position).addScaledVector(n, -2 * h);
  water.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(n);
  water.lookAt(V(0, 0, -1).applyQuaternion(cam.quaternion).reflect(n).add(eye));
  water.coordinateSystem = mode;
  water.near = cam.near;
  water.far = cam.far;
  water.updateMatrixWorld();
  const scale2 = oblique(cam, water, plane, mode, 0.058);
  return smooth(0.03, 0.235, h) * smooth(0.012, 0.072, scale2);
}
function oblique(cam, water, plane, mode, margin = 0) {
  const pm = water.projectionMatrix.copy(cam.projectionMatrix);
  pm.elements[8] *= -1;
  const clip = plane.clone();
  clip.constant -= margin;
  clip.applyMatrix4(water.matrixWorldInverse);
  const f = clip.normal;
  const v = new T24.Vector4(f.x, f.y, f.z, clip.constant);
  const far = new T24.Vector4(Math.sign(f.x), Math.sign(f.y), 1, 1).applyMatrix4(pm.clone().invert());
  const scale2 = v.dot(far);
  if (scale2 < 0.012) {
    water.projectionMatrixInverse.copy(pm).invert();
    return 0;
  }
  const gl = mode === T24.WebGLCoordinateSystem;
  v.multiplyScalar((gl ? 2 : 1) / scale2);
  for (let j = 0; j < 4; j++) pm.elements[j * 4 + 2] = v.getComponent(j) - (gl ? pm.elements[j * 4 + 3] : 0);
  water.projectionMatrixInverse.copy(pm).invert();
  return scale2;
}
var Pools = class {
  // As many samples as the view itself, here and in the mirrors, so that one set of pipelines draws them all.
  // All views and courses share one bounded scratch target. Only the main
  // road exposure samples it. Mirror displays use the environment probe.
  target = new T24.RenderTarget(576, 352, { colorSpace: T24.LinearSRGBColorSpace, samples: 4, type: T24.HalfFloatType, generateMipmaps: true, minFilter: T24.LinearMipmapLinearFilter });
  lens = new T24.PerspectiveCamera();
  save = new T24.PerspectiveCamera();
  plane = N7.uniform(new T24.Vector4(0, 1, 0, 0));
  show = N7.uniform(0);
  constructor(r) {
    this.target.texture.name = "Rain reflection";
    const back = r.getRenderTarget();
    r.setRenderTarget(this.target);
    r.clear();
    r.setRenderTarget(back);
  }
  // Water between grains has a broken outline. Reduce the disturbance and
  // allow a sharper image in the low, smooth pockets that retain the rain.
  finish(mat7, field2, aggregate, atlas) {
    const wet = N7.texture(field2, N7.uv(1)).r;
    const detail = N7.texture(aggregate).xy.sub(0.5);
    const grain5 = atlas ? N7.texture(atlas, N7.uv(2)).b : N7.float(0.429);
    const depth = N7.smoothstep(0.141, 0.91, wet);
    const pool = N7.smoothstep(0.521, 0.703, grain5.add(wet.mul(0.241)));
    const flat3 = pool.mul(depth);
    const rough = N7.oneMinus(flat3);
    const warp = detail.mul(N7.vec2(0.027, 0.049)).mul(rough.add(0.18));
    const uv8 = N7.screenUV.flipX().add(warp);
    const sample = N7.texture(this.target.texture, uv8).level(rough.mul(2.49).add(0.58));
    const diff = N7.abs(N7.vec4(N7.positionWorld, 1).dot(this.plane));
    const near = N7.oneMinus(N7.smoothstep(0.052, 0.455, diff));
    const range = N7.oneMinus(N7.smoothstep(17, 57, N7.positionView.length()));
    const graze = N7.oneMinus(N7.abs(N7.positionViewDirection.dot(N7.normalViewGeometry)));
    const weight = pool.mul(0.68).add(0.32).mul(graze.mul(graze).mul(0.538).add(0.093));
    const alpha = weight.mul(near).mul(range).mul(depth).mul(this.show);
    const film = sample.rgb.div(sample.rgb.mul(0.057).add(1.03));
    mat7.outputNode = N7.vec4(N7.mix(N7.output.rgb, film, alpha), N7.output.a);
  }
  draw(r, scene, cam, w, p, hide) {
    this.show.value = 0;
    if (w.weather.average < 0.035 || w.track.id === "yard") return;
    const plane = roadPlane(w.track, p);
    const visible = bounce(cam, this.lens, plane, r.coordinateSystem);
    if (!visible) return;
    const n = plane.normal;
    this.plane.value.set(n.x, n.y, n.z, plane.constant);
    const restore = hide.map((x) => x.visible);
    const target = r.getRenderTarget();
    this.save.copy(cam, false);
    try {
      for (const o of hide) o.visible = false;
      r.setRenderTarget(this.target);
      r.render(scene, cam.copy(this.lens, false));
    } finally {
      cam.copy(this.save, false);
      r.setRenderTarget(target);
      hide.forEach((o, i) => o.visible = restore[i]);
    }
    this.show.value = visible;
  }
};


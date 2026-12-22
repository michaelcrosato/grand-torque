// src/view/lens.ts
var fStops = [0.7, 1, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16];
function optics(garage = false, aspect = 1) {
  const focal = Math.max(15, Math.floor(Math.min(garage ? 34 : 37, (garage ? 76 : 81) / aspect)));
  return {
    azimuth: garage ? -34 : -44,
    height: garage ? 1.08 : 1.326,
    offset: 0.693,
    pan: 0,
    range: garage ? 5.826 : 6.51,
    focal,
    roll: 0,
    ev: 0,
    focus: garage ? 5.85 : 6.54,
    auto: true,
    aperture: 1.4
  };
}
function validLens(k) {
  return !!k && [k.azimuth, k.height, k.offset, k.range, k.focal, k.roll, k.ev, k.focus].every(Number.isFinite) && (k.pan === void 0 || Number.isFinite(k.pan) && Math.abs(k.pan) <= 2.5) && k.offset >= -0.6 && k.offset <= 3 && k.range >= 2.26 && k.range <= 21 && k.height >= 0.09 && k.height <= 11 && Math.abs(k.roll) <= 72 && Math.abs(k.ev) <= 4 && k.focal >= 11 && k.focal <= 208 && k.focus >= 0.19 && k.focus <= 120 && (k.shutter === void 0 || shutterSpeeds.includes(k.shutter)) && fStops.includes(k.aperture) && typeof k.auto === "boolean";
}
function compose(cam, l, p, offset, aspect, w, d, otherPoses) {
  const theta = p.yaw + l.azimuth * Math.PI / 180, x = Math.cos(theta), z = Math.sin(theta);
  const at3 = V(p.x + offset * Math.cos(p.yaw), p.y + l.offset + p.jack * 0.15, p.z + offset * Math.sin(p.yaw));
  let radius2 = l.range, high = l.height + p.y;
  if (d) {
    const [back, nose, , mirror] = d.contact, side2 = theta - p.yaw, forward = Math.cos(side2);
    const safe = w ? 0.387 : 0.23;
    const end2 = (forward < 0 ? -back : nose) + safe;
    const reach2 = Math.min(end2 / Math.abs(forward), (mirror + safe) / Math.abs(Math.sin(side2)));
    radius2 = Math.max(radius2, reach2);
  }
  if (!w) {
    const n = (k, start2, low, end2) => k < 0 ? (low - start2) / k : k > 0 ? (end2 - start2) / k : Infinity;
    radius2 = Math.min(radius2, n(x, at3.x, -3.536, 3.465), n(z, at3.z, -9.13, 3.72));
    high = Math.min(high, 4.581);
  }
  cam.position.set(at3.x + x * radius2, high, at3.z + z * radius2);
  const pan2 = l.pan ?? 0;
  cam.up.set(0, 1, 0);
  let clear = high;
  if (w) {
    const arm3 = trackLens(w, p, cam.position, at3, theta, radius2, l.height, otherPoses);
    radius2 = arm3.radius;
    clear = arm3.clear;
    high = cam.position.y;
    cam.lookAt(at3);
    cam.rotateZ(arm3.roll);
    cam.rotateY(-Math.atan2(pan2, cam.position.distanceTo(at3)));
  } else cam.lookAt(at3.x + pan2 * z, at3.y, at3.z - pan2 * x);
  cam.rotateZ(l.roll * Math.PI / 180);
  cam.clearViewOffset();
  cam.aspect = aspect;
  cam.near = 0.038 + 0.236 * smooth(2.65, 4.62, radius2) * smooth(0.32, 1.1, clear);
  cam.fov = 360 / Math.PI * Math.atan(18 / (l.focal * aspect));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  if (l.auto) l.focus = Math.max(0.2, Math.round(-at3.clone().applyMatrix4(cam.matrixWorldInverse).z * 1e3) / 1e3);
  return { at: at3, radius: radius2, high: high - p.y };
}
var disk = Array.from({ length: pupilCount }, (_, i) => {
  const j = i - 1 >> 1, theta = 2.399963229728653 * j;
  const r = !i ? 0 : Math.sqrt((j + 0.885) / 6) * (i % 2 ? 1 : -1);
  return [Math.cos(theta) * r, Math.sin(theta) * r];
});
function converge(centre3, dest, l, i, ox = 0, oy = 0) {
  dest.copy(centre3);
  const r = 5e-4 * l.focal / l.aperture;
  const [x, y] = disk[i], dx2 = x * r, dy2 = y * r;
  const fullHeight = 2 * Math.tan(centre3.fov * Math.PI / 360) * l.focus;
  dest.translateX(dx2);
  dest.translateY(dy2);
  dest.setViewOffset(centre3.aspect, 1, -dx2 / fullHeight + ox, dy2 / fullHeight + oy, centre3.aspect, 1);
  dest.updateMatrixWorld();
  dest.updateProjectionMatrix();
  return dest;
}
function plate2(source2, additive) {
  const scene = new T96.Scene(), geom = new T96.PlaneGeometry(2, 2);
  const uv8 = geom.attributes.uv;
  for (let i = 0; i < uv8.count; i++) uv8.setY(i, 1 - uv8.getY(i));
  uv8.needsUpdate = true;
  const material = unlit(16777215, { map: source2.texture, depthWrite: false, depthTest: false, fog: false });
  if (additive) {
    material.transparent = true;
    material.blending = T96.CustomBlending;
    material.blendSrc = T96.OneFactor;
    material.blendDst = T96.OneFactor;
    material.blendEquation = T96.AddEquation;
    material.color.setScalar(1 / pupilCount);
  }
  mesh(scene, geom, material, 0, 0, 0, false);
  return { scene, material };
}
function thumbnail(source2, w, h) {
  const t2 = document.createElement("canvas");
  const factor = Math.min(1, 592 / Math.max(w, h));
  t2.width = Math.max(1, Math.round(w * factor));
  t2.height = Math.max(1, Math.round(h * factor));
  const ctx = t2.getContext("2d", { alpha: false });
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source2, 0, 0, t2.width, t2.height);
  return t2.toDataURL("image/jpeg", 0.872);
}
var Exposure = class {
  constructor(r, lens, centre3, sensor) {
    this.r = r;
    this.lens = lens;
    this.centre = centre3;
    this.sensor = sensor;
    const { width: w, height: h } = sensor ?? r.domElement;
    this.width = w;
    this.height = h;
    // Up to a big screen's size, drawn by the pipelines that are there already.
    this.image = new T96.RenderTarget(w, h, { type: T96.HalfFloatType, depthBuffer: true, samples: w * h < 4.2e6 ? r.samples : 0 });
    this.sum = new T96.RenderTarget(w, h, { type: T96.HalfFloatType, depthBuffer: false });
    this.add = plate2(this.image, true);
    this.add.material.color.setScalar(1 / this.total);
    this.show = plate2(this.sum, false);
    this.printer.position.z = 1;
  }
  r;
  lens;
  centre;
  sensor;
  count = 0;
  camera = new T96.PerspectiveCamera();
  printer = new T96.OrthographicCamera(-1, 1, 1, -1, 0.1, 4);
  image;
  sum;
  add;
  show;
  width;
  height;
  get total() {
    return captures(this.lens.shutter);
  }
  get progress() {
    return this.count / this.total;
  }
  get resized() {
    return !this.sensor && (this.width !== this.r.domElement.width || this.height !== this.r.domElement.height);
  }
  project() {
    if (this.sensor) {
      const { width, height: height3 } = this.r.domElement;
      const scale2 = this.width * Math.max(1, height3) / this.height / Math.max(1, width);
      this.show.scene.scale.set(Math.min(1, scale2), Math.min(1, 1 / scale2), 1);
    }
    this.r.render(this.show.scene, this.printer);
  }
  take(render, follow) {
    const r = this.r;
    const clear = r.autoClear, output2 = r.getRenderTarget();
    try {
      const ray = shutterRay(this.count, this.lens.shutter);
      if (this.lens.shutter) follow?.(this.centre, ray.time);
      const [x, y] = sensorRay(this.count, this.total);
      const camera = converge(this.centre, this.camera, this.lens, ray.eye, x * this.centre.aspect / this.width, y / this.height);
      r.setRenderTarget(this.image);
      r.autoClear = true;
      render(camera);
      r.setRenderTarget(this.sum);
      r.autoClear = false;
      if (!this.count) {
        const old = r.getClearColor(Object.assign(new T96.Color(), { a: 1 })), alpha = r.getClearAlpha();
        r.setClearColor(0, 0);
        r.clear(true, false, false);
        r.setClearColor(old, alpha);
      }
      r.render(this.add.scene, this.printer);
      this.count++;
      this.show.material.color.setScalar(1 / this.progress);
      r.setRenderTarget(output2);
      r.autoClear = true;
      this.project();
    } finally {
      r.setRenderTarget(output2);
      r.autoClear = clear;
    }
  }
  save() {
    const c = document.createElement("canvas");
    c.width = this.width;
    c.height = this.height;
    const copy = c.getContext("2d", { alpha: false });
    const r = this.r;
    if (this.sensor && (c.width !== r.domElement.width || c.height !== r.domElement.height)) {
      const size4 = r.getSize(new T96.Vector2()), ratio2 = r.getPixelRatio();
      try {
        r.setDrawingBufferSize(c.width, c.height, 1);
        this.project();
        copy.drawImage(r.domElement, 0, 0);
      } finally {
        r.setDrawingBufferSize(size4.x, size4.y, ratio2);
        this.project();
      }
    } else {
      if (this.sensor) this.project();
      copy.drawImage(r.domElement, 0, 0);
    }
    return { jpeg: c.toDataURL("image/jpeg", 0.964), thumb: thumbnail(c, c.width, c.height), width: c.width, height: c.height };
  }
  dispose() {
    this.image.dispose();
    this.sum.dispose();
    destroy(this.add.scene);
    destroy(this.show.scene);
  }
};


// src/view/firstPass.ts
const T98=__webgpu;
var layer = 30;
var FirstPass = class {
  /** `whole`: what's out of the camera's sight as well. */
  constructor(root, count2, samples = 4, whole = false) {
    this.whole = whole;
    this.root = root;
    this.target.samples = globalThis.__matrixFast ? 1 : samples;
    this.groups = Array.from({ length: count2 }, () => []);
    let n = 0;
    root.traverseVisible((o) => {
      if ("geometry" in o) this.groups[n++ % this.groups.length].push(o);
    });
  }
  root;
  whole;
  groups;
  save = new T98.PerspectiveCamera();
  target = new T98.RenderTarget(64, 36, { type: T98.HalfFloatType, samples: 4, colorSpace: T98.LinearSRGBColorSpace });
  index = 0;
  draw(v, aim) {
    const { scene, r, camera } = v, target = r.getRenderTarget(), shadow = v.light.light.shadow;
    const slice = this.groups[this.index++], root = this.root;
    const lampMask = shadow.camera.layers.mask, attach = !root.parent, unculled = [];
    scene.traverseVisible((o) => {
      if (o instanceof T98.Light) slice.push(o);
    });
    this.save.copy(camera);
    try {
      if (attach) scene.add(root);
      for (const o of slice) {
        o.layers.enable(layer);
        if (this.whole && o.frustumCulled) unculled.push(o);
      }
      for (const o of unculled) o.frustumCulled = false;
      camera.layers.set(layer);
      shadow.camera.layers.set(layer);
      camera.clearViewOffset();
      camera.up.set(0, 1, 0);
      camera.aspect = v.aspect;
      camera.near = 0.117;
      aim(camera);
      camera.updateProjectionMatrix();
      r.setRenderTarget(this.target);
      r.render(scene, camera);
    } finally {
      r.setRenderTarget(target);
      if (attach) root.removeFromParent();
      for (const o of slice) o.layers.disable(layer);
      for (const o of unculled) o.frustumCulled = true;
      camera.copy(this.save);
      shadow.camera.layers.mask = lampMask;
      shadow.needsUpdate = true;
    }
    return this.index === this.groups.length;
  }
  dispose() {
    this.target.dispose();
  }
};


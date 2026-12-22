// src/view/surround.ts
var Surround = class {
  constructor(light4) {
    this.light = light4;
    const air = light4.air;
    const r = light4.r;
    this.cube.texture.name = "Alongside";
    const previous = r.getRenderTarget();
    r.setRenderTarget(this.cube);
    r.clear();
    r.setRenderTarget(previous);
    const sky = new T61.MeshBasicNodeMaterial({ side: T61.BackSide, fog: false, depthWrite: false, toneMapped: false });
    const ray = N13.normalize(N13.positionWorld.sub(N13.cameraPosition));
    const tint2 = N13.mix(N13.vec3(0.113, 0.116, 0.094), N13.vec3(air.material.colorNode), N13.smoothstep(-0.18, 0.011, ray.y));
    sky.fragmentNode = N13.vec4(tint2.mul(1.48), 0);
    this.sky = new T61.Mesh(new T61.SphereGeometry(195, 16, 10), sky);
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
    const dye = N13.attribute("dye", "vec4");
    const normal = N13.normalFlat.transformDirection(N13.cameraViewMatrix);
    const distance4 = N13.length(N13.positionWorld.sub(N13.cameraPosition));
    const ao = N13.smoothstep(-1, 1, normal.y).mul(0.682).add(0.386);
    const lambert = normal.dot(air.direction).max(0);
    const around2 = this.ambient.mul(ao).add(this.sun.mul(lambert));
    const covered = N13.vec3(0.31, 0.192, 0.118).mul(ao);
    const shaded = N13.mix(around2, covered, this.shelter);
    const glow12 = dye.xyz.mul(this.lamps);
    const moving2 = N13.oneMinus(N13.step(0, dye.w));
    const code2 = N13.mix(dye.w, dye.w.negate().sub(1), moving2);
    const window2 = N13.smoothstep(0.11, 0.39, code2).mul(N13.oneMinus(N13.smoothstep(0.42, 0.57, code2)));
    const lit = dye.xyz.mul(shaded).add(window2.mul(air.haze).mul(0.204));
    const rgb = N13.mix(lit, glow12, N13.smoothstep(0.6, 0.98, code2));
    const haze = N13.smoothstep(23, 126, distance4).mul(0.825);
    this.surface.fragmentNode = N13.vec4(N13.mix(rgb, air.haze, haze), N13.mix(4, -4, moving2).div(distance4.add(4)));
  }
  light;
  scene = new T61.Scene();
  cube = new T61.WebGLCubeRenderTarget(256, { type: T61.HalfFloatType, generateMipmaps: true, minFilter: T61.LinearMipmapLinearFilter });
  camera = new T61.CubeCamera(0.16, 231, this.cube);
  surface = new T61.MeshBasicNodeMaterial({ side: T61.DoubleSide, fog: false, toneMapped: false });
  centre = N13.uniform(V());
  active = N13.uniform(0);
  here = V();
  seen = false;
  ambient = N13.uniform(new T61.Color());
  sun = N13.uniform(new T61.Color());
  shelter = N13.uniform(0);
  lamps = N13.uniform(1);
  static;
  neighbours = [];
  sky;
  outside;
  finish(car2) {
    if (car2.e.ghost) return;
    const env = this.light.env.texture;
    const outside = this.outside ??= N13.Fn((builder) => {
      const context = builder.getContext();
      const ray = N13.vec3(context.getUV()), rough = N13.float(context.getTextureLevel());
      const smooth13 = N13.oneMinus(N13.smoothstep(0.144, 0.562, rough));
      const base2 = N13.pmremTexture(env, ray, rough);
      const delta = N13.positionWorld.sub(this.centre);
      const strength = N13.oneMinus(N13.smoothstep(3.1, 15.7, N13.length(delta))).mul(this.active);
      const offset = N13.clamp(delta, N13.vec3(-2.7), N13.vec3(2.7));
      const aim = N13.normalize(ray.add(offset.mul(0.072)));
      const alpha = N13.abs(N13.cubeTexture(this.cube.texture, aim).level(N13.float(2.73)).w);
      const inv = alpha.div(N13.max(0.08, N13.oneMinus(alpha)).mul(4));
      const cross2 = offset.sub(ray.mul(offset.dot(ray))).mul(N13.min(0.314, inv));
      const axis = N13.normalize(ray.mul(N13.sqrt(N13.max(0.31, N13.oneMinus(cross2.dot(cross2))))).add(cross2));
      const level = N13.clamp(N13.log2(N13.float(0.977).add(rough.mul(rough).mul(181))), 0, 6.6);
      const sample = N13.cubeTexture(this.cube.texture, axis).level(level);
      const other = N13.smoothstep(0.655, 1.37, N13.distance(N13.modelPosition.xz, this.centre.xz));
      const allow = N13.oneMinus(N13.smoothstep(0, 0.09, sample.w.negate()).mul(other));
      return N13.mix(base2, sample.rgb, smooth13.mul(strength).mul(allow).mul(0.952));
    })();
    const glass12 = car2.m.glass;
    if (!glass12.opacityNode) {
      const angle2 = N13.abs(N13.normalViewGeometry.dot(N13.positionViewDirection));
      const side2 = N13.smoothstep(0.36, 0.86, N13.abs(N13.normalLocal.z));
      const glancing = N13.oneMinus(N13.smoothstep(0.22, 0.91, angle2));
      const outer = N13.smoothstep(0.15, 0.5, N13.materialOpacity);
      glass12.opacityNode = this.tint ??= N13.materialOpacity.add(side2.mul(0.078).add(glancing.mul(0.127)).mul(outer));
    }
    for (const panel5 of [glass12, car2.m.paint]) {
      const material = panel5;
      if (material.envNode !== outside) {
        material.envNode = outside;
        material.needsUpdate = true;
      }
    }
  }
  /** `rest`: what was seen a frame ago will do, unless the camera has gone somewhere else since. */
  draw(w, p, layout, cars3, index2, rest = false) {
    this.here.set(p.x, p.y + 1.045, p.z);
    if (rest && this.seen && layout && this.static === layout.root && this.centre.value.distanceToSquared(this.here) < 9) {
      this.centre.value.copy(this.here);
      this.active.value = 1;
      return;
    }
    this.seen = false;
    this.active.value = 0;
    for (const mesh10 of this.neighbours) mesh10.removeFromParent();
    this.neighbours.length = 0;
    if (!layout) return;
    if (this.static !== layout.root) {
      this.static?.removeFromParent();
      this.scene.add(this.static = layout.root);
    }
    const { light: l, hemi: h, key: key2, r } = this.light;
    this.ambient.value.copy(h.color).multiplyScalar(0.557 * h.intensity);
    this.sun.value.copy(l.color).multiplyScalar(0.454 * l.intensity);
    this.shelter.value = shelter(w.track, p.s) * (w.track.id === "ridge" ? 1 : 0.553);
    this.lamps.value = key2 === "night" ? 4.1 : key2 === "dusk" ? 3.26 : 2.47;
    const location2 = this.centre.value.set(p.x, p.y + 1.045, p.z);
    for (let j = 0; j < cars3.length; j++) {
      const car2 = cars3[j];
      if (index2 === j || !car2.root.visible || car2.e.ghost || w.cars[j].now.invuln > 0) continue;
      const d = car2.root.position.distanceTo(location2);
      if (d > 32 || d < 1.61) continue;
      const mirror = car2.reflection ??= new PassingCar(car2, this.surface);
      mirror.pose(car2);
      this.scene.add(mirror.shell);
      this.neighbours.push(mirror.shell);
    }
    this.sky.position.copy(location2);
    this.camera.position.copy(location2);
    this.camera.update(r, this.scene);
    this.active.value = 1;
    this.seen = true;
  }
};


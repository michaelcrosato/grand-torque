// src/view/sky.ts
const T21=__webgpu;
const N6=__tsl;
var colors = {
  morning: { top: 1530270, high: 6663394, fog: 15196364, ambient: 14807039, sun: 16772564, ground: 9931145, intensity: 3.2, height: 0.367 },
  noon: { top: 2648487, high: 7582690, fog: 13032420, ambient: 14085375, sun: 16775408, ground: 10784384, intensity: 3.5, height: 1.29 },
  sunset: { top: 1917309, high: 8948402, fog: 16761231, ambient: 16372173, sun: 16757107, ground: 8744293, intensity: 3.1, height: 0.19 },
  dusk: { top: 2438749, high: 6450075, fog: 15051163, ambient: 13945084, sun: 16749921, ground: 6901588, intensity: 1.66, height: 0.084 },
  night: { top: 463143, high: 1388373, fog: 4286089, ambient: 10470399, sun: 13031167, ground: 7566728, intensity: 0.53, height: 0.62 }
};
function sunlight(key2, garage, target = V()) {
  return target.set(garage ? -0.176 : key2 === "dusk" ? -0.85 : 0.85, garage && key2 === "morning" ? 0.125 : colors[key2].height, garage ? 1 : key2 === "dusk" ? 0.31 : -0.34).normalize();
}
var SceneShadow = class extends T21.ShadowNode {
  constructor(sun) {
    super(sun, sun.shadow);
    this.sun = sun;
  }
  sun;
  at = V();
  tick = -1;
  updateBefore(frame2) {
    if (this.tick >= 0 && frame2.camera.layers.mask === (1 << 30)) return;
    const p = this.sun.target.position;
    if (!this.sun.shadow.needsUpdate && frame2.frameId === this.tick && this.at.equals(p)) return;
    this.tick = frame2.frameId;
    this.at.copy(p);
    this.updateShadow(frame2);
    this.sun.shadow.needsUpdate = false;
  }
};
const skyBlur = /* @__PURE__ */ new WeakMap();
var Lighting = class {
  constructor(scene, r, session2 = false, studio = false) {
    this.scene = scene;
    this.r = r;
    this.session = session2;
    // The garage and the race can use one, and its shaders with it.
    this.gen = skyBlur.get(r);
    if (!this.gen) {
      this.gen = new T21.PMREMGenerator(r);
      if (globalThis.__matrixFast) skyBlur.set(r, this.gen);
    }
    const cache = this.gen;
    if (cache._backgroundBox === null) {
      cache._backgroundBox = new T21.Mesh(new T21.BoxGeometry(), unlit(16777215, {
        name: "PMREM.Background",
        side: T21.BackSide,
        depthWrite: false,
        depthTest: false
      }));
    }
    const light4 = this.light;
    light4.castShadow = true;
    Object.assign(light4.shadow, { shadowNode: new SceneShadow(light4) });
    const size4 = session2 ? 1024 : 2048;
    light4.shadow.mapSize.set(size4, size4);
    light4.shadow.bias = -19e-5;
    light4.shadow.normalBias = 0.028;
    light4.shadow.radius = 2;
    light4.shadow.camera.near = 0.5;
    light4.shadow.camera.far = 240;
    this.scene.add(light4, light4.target, this.hemi);
    this.scene.fog = this.fog;
    this.fog.density = 123e-5;
    if (!studio && !session2) {
      const height3 = N6.smoothstep(2, 105, N6.positionWorld.y);
      const color5 = N6.uniform(this.fog.color).setGroup(N6.renderGroup);
      const thickness = N6.uniform(0).setGroup(N6.renderGroup).onRenderUpdate(() => this.fog.density);
      const blue10 = N6.uniform(1).setGroup(N6.renderGroup).onRenderUpdate(() => this.key === "morning" ? 1 : this.key === "noon" ? 0.89 : 0.42);
      const clear = N6.oneMinus(N6.smoothstep(14e-4, 345e-5, thickness));
      const rise2 = N6.smoothstep(0.4, 38, N6.positionWorld.y);
      const high = N6.mix(rise2, height3, 0.58);
      const tone = high.mul(blue10).mul(N6.mix(0.138, 1, clear));
      const d2 = N6.dot(N6.positionView, N6.positionView);
      const rain = N6.smoothstep(46e3, 212e3, d2).mul(N6.oneMinus(clear)).mul(0.273);
      const tint2 = color5.mul(N6.vec3(1).sub(N6.vec3(0.57, 0.356, 0.047).mul(tone))).mul(rain.add(1));
      const depth = thickness.mul(N6.oneMinus(high.mul(N6.mix(0.19, 0.392, clear))));
      const optical = d2.mul(depth).mul(depth);
      Object.assign(this.scene, { fogNode: N6.fog(tint2, optical.negate().exp().oneMinus()) });
    }
    const skyGeom = new T21.SphereGeometry(1850, 20, 10);
    const dome = studio ? (this.studioSky = new HarborSky()).material : (this.air = new Atmosphere()).material;
    if (!session2) this.air?.apply(light4);
    // Behind everything: it's drawn last, where nothing else is.
    const spot = N6.modelViewProjection;
    dome.vertexNode = N6.vec4(spot.xy, spot.w, spot.w);
    this.sky = mesh(scene, skyGeom, dome, 0, 0, 0, false);
    this.sky.renderOrder = 50;
    this.sky.frustumCulled = false;
  }
  scene;
  r;
  session;
  light = new Sun();
  hemi = new Fill();
  env = null;
  gen;
  fog = new T21.FogExp2(13949662, 13e-4);
  air;
  studioSky;
  sky;
  key = "morning";
  sun = V();
  configure(key2, rig) {
    const garage = !!rig;
    this.key = key2;
    const c = garage && key2 === "morning" ? { ...colors[key2], top: 3168652, high: 4817315, fog: 16764318, sun: 16756310 } : colors[key2];
    sunlight(key2, garage, this.sun);
    this.studioSky?.configure(key2, this.sun);
    this.hemi.color.set(c.ambient);
    this.hemi.groundColor.set(c.ground);
    this.light.color.set(c.sun);
    const camera = this.light.shadow.camera;
    const area = garage ? 9 : this.session ? 36 : 45;
    Object.assign(camera, { left: -area, right: area, top: area, bottom: -area });
    camera.updateProjectionMatrix();
    this.light.shadow.normalBias = garage ? 5e-3 : 0.022;
    const studio = new T21.Scene();
    studio.background = new T21.Color(c.high).multiplyScalar(garage ? 0.25 : 1.25);
    const soft = (x, y, z, w, h, color5, k) => {
      const card3 = mesh(studio, new T21.PlaneGeometry(w, h), glow(color5, k), x, y, z, false);
      card3.lookAt(0, 0, 0);
    };
    if (rig) rig.build(studio, key2);
    else {
      soft(0, -4, 0, 80, 80, c.ground, 0.36);
      soft(0, 8, 0, 32, 32, c.top, 1.1);
      for (let i = 0; i < 24; i++) {
        const a = i * TAU / 24;
        soft(Math.cos(a) * 18, 0.43, Math.sin(a) * 18, 6, 1 + i % 3, i % 3 ? 5723974 : 16770507, i % 3 ? 0.7 : 1.6);
        soft(Math.cos(a) * 17, 5, Math.sin(a) * 17, 5 + i % 4, 1 + i % 3, c.fog, 0.94);
      }
    }
    soft(this.sun.x * 15, this.sun.y * 15, this.sun.z * 15, 0.88, 0.83, c.sun, 53);
    this.env = this.gen.fromScene(studio, 0, 0.1, 100, { size: this.session || globalThis.__matrixFast ? 64 : garage ? 256 : 128, renderTarget: this.env });
    this.scene.environment = this.env.texture;
    destroy(studio);
    this.update(0, 0, V(0, 6, 0), garage);
  }
  update(cloud, rain, focus, garage = false, time = 0) {
    const c = colors[this.key], over = smooth(0.12, 1, cloud), day = this.key !== "night";
    this.light.intensity = garage ? 2.4 : c.intensity * lerp(1, 0.17, over);
    this.hemi.color.set(c.ambient);
    this.hemi.groundColor.set(c.ground);
    this.hemi.intensity = garage ? 0.68 : (day ? 1.21 : 0.714) * lerp(1, 0.91, over);
    this.scene.environmentIntensity = (garage ? 0.78 : day ? 0.65 : 0.576) * (1 - (day ? 0.45 : 0.365) * over);
    this.fog.color.set(c.fog).lerp(new T21.Color(day ? this.key === "dusk" ? 8158868 : 9280424 : 2833495), over);
    this.fog.density = garage ? 105e-5 : lerp(122e-5, 39e-4, over) + 89e-5 * rain;
    const snap = 2 * this.light.shadow.camera.right / this.light.shadow.mapSize.width;
    const u = V(this.sun.z, 0, -this.sun.x).normalize(), v = V().crossVectors(this.sun, u);
    const quant = (d) => Math.round(d / snap) * snap;
    const centre3 = V().addScaledVector(u, quant(u.dot(focus))).addScaledVector(v, quant(v.dot(focus))).addScaledVector(this.sun, quant(focus.dot(this.sun)));
    this.light.target.position.copy(centre3);
    this.light.position.copy(this.sun).multiplyScalar(115).add(centre3);
    this.sky.position.copy(focus);
    this.air?.update(c, this.key, this.sun, over, rain, time, this.fog.color);
  }
  dispose() {
    this.env?.dispose();
    if (skyBlur.get(this.r) !== this.gen) this.gen.dispose();
    this.light.shadow.dispose();
    destroy(this.sky);
  }
};


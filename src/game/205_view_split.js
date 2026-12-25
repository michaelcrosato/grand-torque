// src/view/split.ts
var SplitView = class {
  constructor(v, n, modes = []) {
    this.v = v;
    this.n = n;
    this.rigs = Array.from({ length: n }, (_, i) => new CameraRig(modes[i] || "chase"));
    this.composite.position.z = 1;
    this.resize();
  }
  v;
  n;
  scene = new T94.Scene();
  composite = new T94.OrthographicCamera(0, 1, 1, 0, 0.1, 10);
  targets = [];
  rigs;
  rects = [];
  width = 0;
  height = 0;
  css = 0;
  tall = 0;
  /** Whose turn it is to have their mirrors drawn, and which car each saw in theirs last. */
  turn = 0;
  seen = [];
  resize() {
    const v = this.v, r = v.r;
    const width = r.domElement.width, height3 = r.domElement.height;
    if (width === this.width && height3 === this.height && this.css === v.width && this.tall === v.height) return;
    this.width = width;
    this.height = height3;
    this.css = v.width;
    this.tall = v.height;
    const boxes = tiles(this.n, width, height3);
    // Where each picture is on the page. The 3D picture is seldom as fine as the screen.
    const fx3 = v.width / width, fy2 = v.height / height3;
    this.rects = boxes.map((b) => ({ x: b.x * fx3, y: b.y * fy2, w: b.w * fx3, h: b.h * fy2 }));
    this.composite.right = width;
    this.composite.top = height3;
    this.composite.updateProjectionMatrix();
    for (let j = 0; j < this.n; j++) {
      const b = boxes[j], { w, h } = b;
      let target = this.targets[j];
      if (!target) {
        const tex = new T94.RenderTarget(Math.max(1, w), Math.max(1, h), { type: T94.HalfFloatType, colorSpace: T94.LinearSRGBColorSpace, samples: globalThis.__matrixLite ? 0 : 4 });
        const g = new T94.PlaneGeometry(1, 1);
        const uv8 = g.attributes.uv;
        for (let i = 0; i < uv8.count; i++) uv8.setY(i, 1 - uv8.getY(i));
        uv8.needsUpdate = true;
        const plain = r.present ? new T94.MeshBasicNodeMaterial({ depthWrite: false, depthTest: false, fog: false, toneMapped: false }) : unlit(16777215, { map: tex.texture, depthWrite: false, depthTest: false });
        if (r.present) plain.fragmentNode = __tsl.renderOutput(__tsl.texture(tex.texture), r.toneMapping, r.outputColorSpace);
        const quad2 = mesh(this.scene, g, plain, 0, 0, 0, false);
        target = this.targets[j] = { tex, quad: quad2, pixel: b };
      }
      target.tex.setSize(Math.max(1, w), Math.max(1, h));
      target.pixel = b;
      target.quad.position.set(b.x + w * 0.5, height3 - (b.y + h * 0.5), 0);
      target.quad.scale.set(w, h, 1);
    }
  }
  draw(w, f, time, dt, input, motion = 1, focus, direct) {
    this.resize();
    const { v } = this, r = v.r;
    const poses = v.sync(w, f, time);
    this.turn ^= 1;
    for (let i = 0; i < this.n; i++) {
      const index2 = focus?.[i] ?? i, c = w.cars[index2], p = poses[index2], car2 = v.cars[index2];
      const tile5 = this.targets[i], rig = this.rigs[i], aspect = tile5.pixel.w / tile5.pixel.h;
      if (input) {
        const id = input.owner(i), pad = typeof id === "number" ? input.availablePad(id) : null;
        const [x, y] = pad ? input.axis(pad, 2) : [0, 0];
        rig.look.x = x;
        rig.look.y = y;
        rig.look.rear = id === "touch1" && input.touch[0].rear || id === "touch2" && input.touch[1].rear || !!pad?.buttons[5]?.pressed || input.extras.rear(pad) || id === "keys1" && input.keys.has("KeyB") || id === "keys2" && input.keys.has("Enter");
      }
      rig.update(w, c, p, car2, dt, aspect, motion);
      if (direct) {
        direct(rig.cam, poses, i, tile5.pixel);
        rig.cam.updateProjectionMatrix();
      }
      if (input?.seats.includes("touch2") && this.rects[i].y + this.rects[i].h > innerHeight - 2 && rig.mode === "chase" && !rig.look.rear) {
        const offset = clamp(innerHeight * 0.095, 48, 104) / this.rects[i].h;
        const y = rig.cam.view?.enabled ? rig.cam.view.offsetY : 0;
        rig.cam.setViewOffset(aspect, 1, 0, y + offset * 0.593, aspect, 1);
      }
      v.light.update(w.weather.cloud, w.weather.rain, V(p.x + 9 * Math.cos(p.yaw), p.y, p.z + 9 * Math.sin(p.yaw)), false, w.time);
      v.beams.at(w, p, rig.cam, index2);
      v.surround?.draw(w, p, v.road?.horizon, v.cars, index2);
      const inside = rig.mode === "cockpit" && !rig.look.rear;
      // Every second frame, as in a race alone.
      const glance = inside && (this.turn === (i & 1) || this.seen[i] !== car2);
      this.seen[i] = inside ? car2 : null;
      if (r.shadowMap.enabled) v.shadeless(this.seen[i]);
      if (glance) {
        if (v.pools) v.pools.show.value = 0;
        v.fx.draw(w, rig.rear, index2, true, true);
        rig.drawMirror(car2, r, v.scene, v.camera);
      }
      v.reflect(w, p, rig.cam);
      v.fx.draw(w, rig.cam, index2, inside);
      v.camera.copy(rig.cam);
      r.setRenderTarget(tile5.tex);
      r.render(v.scene, v.camera);
      car2.interior(false);
    }
    r.setRenderTarget(null);
    if (r.present) r.present(this.scene, this.composite);
    else r.render(this.scene, this.composite);
  }
  dispose() {
    this.v.shadeless(null);
    this.rigs.forEach((r) => {
      for (const v of this.v.cars) {
        const m = v.cabin.mirrorMat;
        if (m?.map && m.map === r.texture?.texture) {
          m.map = null;
          m.color.setHex(4477540);
          m.needsUpdate = true;
        }
      }
      r.dispose();
    });
    for (const target of this.targets) target.tex.dispose();
    destroy(this.scene);
    this.targets = [];
    this.rects = [];
  }
};


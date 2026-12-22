// src/director/shots.ts
function frame(cam, eye, at3, lens, widen = 28) {
  cam.position.set(eye.x, eye.y, eye.z);
  cam.lookAt(at3.x, at3.y, at3.z);
  cam.fov = lens + clamp((1.378 - cam.aspect) / 1.02) * widen;
}
function local(p, x, y, z = 0) {
  const a = Math.cos(p.yaw), b = Math.sin(p.yaw);
  return V(p.x + a * x - b * z, p.y + y + p.pitch * x + p.roll * z, p.z + b * x + a * z);
}
function street(cam, w, name2, t2, u, poses) {
  const p = poses[0], r = w.track, at3 = (s, d = 0, h = 0) => r.pos(s, d, h);
  const aim = (x, y, z = 0) => local(p, x, y, z);
  switch (name2) {
    case "grid": {
      frame(cam, at3(20 - u * 2.7, -5.274, 1.2 + 0.46 * u), at3(-13, -0.52, 0.84), 11.32, 10);
      break;
    }
    case "lamps": {
      frame(cam, at3(-19, -1.346, 1.56 + u * 0.42), at3(11, -0.52, 3.181), 27 - u * 8, 13);
      break;
    }
    case "sprint": {
      frame(cam, aim(3.57 - 4.96 * u, 0.334 + 0.507 * u, -3.968 - 1.11 * u), aim(0.515, 0.59, 0.62), 37.25, 21);
      break;
    }
    case "slalom": {
      frame(cam, at3(p.s + 5.31 - 9.61 * u, -9.32, 1.16 + 1.23 * u), aim(0.764, 0.682), 31.78, 32);
      break;
    }
    case "high": {
      const eye = at3(p.s - 54 + 13 * u, 24.68 + 16 * u, 29.9 - 9.37 * u);
      const target = at3(p.s + 9, -5.837, 1.872);
      frame(cam, eye, target, 43.32 - 9.24 * u, 23);
      cam.rotateZ(-0.033 + 0.044 * u);
      break;
    }
    case "hairpin": {
      const pos = roadside(r, p, 1171, -1, 3.466);
      pan(cam, pos, p);
      cam.fov *= 0.938;
      break;
    }
    case "pit": {
      const eye = at3(-179.21, 17.28, 2.588);
      pan(cam, eye, p);
      cam.fov *= 1.169;
      break;
    }
    case "jack": {
      frame(cam, aim(4.21 - 0.925 * u, 0.554 + 0.345 * u, -4.096 - 0.26 * u), aim(1.154 - 0.233 * u, 0.572, -0.59), 30.58 + 1.86 * u, 27.7);
      break;
    }
    case "exchange": {
      const car2 = w.cars[0].data, x = car2.base * (1 - car2.front), z = -car2.track / 2;
      const rise2 = Math.sin(Math.PI * u) ** 2;
      const eye = aim(x + 0.107 - 0.138 * u, 0.371 + 0.239 * rise2, z - 0.865 + 0.114 * rise2);
      const target = aim(x, 0.48, z - 0.115);
      cam.near = 0.021;
      frame(cam, eye, target, 53.78 + 4.26 * rise2, 31);
      break;
    }
    case "lower": {
      frame(cam, aim(-0.512 - 1.684 * u, 1.175 + 0.407 * u, -4.85 - 0.41 * u), aim(0.278 - 0.787 * u + 0.667 * smooth(1, 0.39, cam.aspect), 0.582, -0.43), 35.36 + 2.69 * u, 28);
      break;
    }
    case "tunnel": {
      frame(cam, aim(-3.862 - 1.218 * u, 0.441 + 0.515 * u, -3.26 + 2.44 * u), aim(1.41, 0.93), 41 + 4.43 * u, 30);
      break;
    }
    case "overtake": {
      const eye = at3(-37, 7.448, 2.468);
      pan(cam, eye, p, poses[1]);
      break;
    }
    case "flag": {
      const eye = at3(10.76, 7.982, 3.04);
      pan(cam, eye, p, poses[1]);
      const hold = smooth(0.25, 1.17, t2) * smooth(2.78, 2.31, t2);
      const sight = aim(1.27, 0.84);
      const flag = at3(0, 7.19, 3.947);
      sight.lerp(V(flag.x, flag.y, flag.z), 0.425 * hold);
      cam.lookAt(sight);
      cam.fov = cam.fov * (1.25 + 0.27 * hold);
      break;
    }
  }
}
var Ascent = class {
  constructor(v, quick = false) {
    this.v = v;
    this.quick = quick;
  }
  v;
  quick;
  hill = new Stage("ridge").sample(0);
  pass;
  next = 0;
  compiling = null;
  advance(now) {
    if (now < this.next) return false;
    this.next = now + (this.quick ? 54 : 154);
    const v = this.v, w = this.hill;
    if (!this.pass) {
      if (v.resident(w.track)) return true;
      const ready = v.prepareCourse(w.track);
      this.next = performance.now() + (this.quick ? 26 : 92);
      if (ready) {
        this.pass = new FirstPass(ready.root, this.quick ? 48 : 82, 4, this.quick);
        // Its programs compile on other threads before it's drawn piece by piece.
        this.compiling = brew(v, [ready.root]).then((o) => o.done).catch(() => {}).then(() => this.compiling = null);
      }
      return false;
    }
    if (this.compiling) return false;
    if (!v.resident(w.track)) return true;
    return this.pass.draw(v, (cam) => street(cam, w, "high", 0, 0, [w.cars[0].now]));
  }
  dispose(cut2) {
    this.pass?.dispose();
    if (cut2 && !this.v.resident(this.hill.track)) this.v.prepareCourse(this.hill.track, true);
  }
};
function duo(v, w, t2, u) {
  const p = w.cars[0].now, r = w.track;
  const { width, height: height3 } = v.r.domElement;
  return (cam, poses, i, pixel) => {
    const k = smooth(0.344, 0.627, u);
    const a = poses[i];
    cam.clearViewOffset();
    cam.aspect = width / height3;
    const p1 = poses[1], d = (p.d + p1.d) * 0.5, mid2 = (p.s + p1.s) * 0.5;
    const z = smooth(0.627, 1, u);
    const y = smooth(0.746, 0.999, u);
    const arc = Math.sin(z * Math.PI);
    const eye = r.pos(lerp(mid2 - 12.276, -37, y), lerp(d, 7.448, z) + 6.93 * arc, lerp(3.348, 2.468, z) + 5.05 * arc);
    pan(cam, eye, p, p1);
    const lens = cam.fov, forward = cam.getWorldDirection(V());
    const target = forward.multiplyScalar(Math.max(1, cam.position.distanceTo(V(p.x, p.y + 0.706, p.z)))).add(cam.position);
    const end2 = cam.position.clone();
    const wide = clamp(1.24 - pixel.w / pixel.h), away = i === 0 ? -1 : 1;
    const localEye2 = local(a, -6.618, 2.283, away * 0.417);
    const at3 = local(a, 10.5, 0.51, -away * 0.42);
    cam.position.copy(localEye2).lerp(end2, k);
    const pairTarget = local(p, 1.465, 0.72, d - p.d);
    cam.lookAt(at3.lerp(pairTarget.lerp(target, z), k));
    cam.fov = lerp(49.66 + wide * 18, lerp(39.65 + 24 * clamp(1.365 - width / height3), lens, Math.min(1, z * 1.325)) + 9.97 * arc, k);
    const sw = lerp(pixel.w, width, k), sh = lerp(pixel.h, height3, k);
    cam.setViewOffset(sw, sh, pixel.x * k, pixel.y * k, pixel.w, pixel.h);
  };
}
function portrait(s, cam, t2) {
  const u = smooth(3, 6, t2);
  cam.clearViewOffset();
  const aspect = cam.aspect;
  frame(cam, V(1.079 - 1.884 * u, 1.611 + 0.472 * u, -9.998 - 0.479 * u), V(0, 0.719, -2.558), 2 * Math.atan(8.215 / ((7.44 + 0.479 * u) * aspect)) * 180 / Math.PI, 0);
  cam.updateProjectionMatrix();
}
var reflected = /* @__PURE__ */ new WeakSet();
var Shots = class {
  constructor(v, id, loop = false) {
    this.v = v;
    this.id = id;
    this.loop = loop;
    this.stage = new Stage(id, loop && globalThis.__matrixLite);
    const rig = v.rig;
    rig.reset();
    rig.look = centre();
    rig.v = 0;
  }
  v;
  id;
  loop;
  stage;
  split;
  name = "";
  time = -1;
  mounted = false;
  preparePrint = false;
  grid;
  actor = 0;
  callAt = 0.34;
  coat;
  wet;
  reflectionAt = 0.17;
  portal;
  done = false;
  picture = false;
  inside = false;
  external = false;
  get w() {
    return this.stage.w;
  }
  // Rear glass and water render without multisampling. The first mirror
  // and tunnel would otherwise build all their programmes at the cut.
  // A small, high view of each route covers both ends of the circuit.
  reflections(t2) {
    const { v, id } = this, road = v.road;
    if (t2 < this.reflectionAt || !road || road.track.dir !== 1 || reflected.has(road.root)) return;
    const coast = road.track.id === "coast", ridge = road.track.id === "ridge";
    const tunnel3 = ridge && id === "service";
    if (tunnel3 && (t2 < 0.73 || t2 >= 5)) return;
    if (!tunnel3 && !(coast && id === "doors" || ridge && id === "ridge")) return;
    this.reflectionAt = t2 + (tunnel3 ? 0.032 : 0.071);
    this.wet ??= new FirstPass(road.root, tunnel3 ? 27 : coast ? 52 : 82, 1);
    if (this.wet.draw(v, (cam) => {
      if (tunnel3) {
        const w = this.portal ??= new Stage("service").sample(5.28);
        street(cam, w, "tunnel", 5.28, 0.093, [w.cars[0].now]);
        cam.fov += 12;
        return;
      }
      if (coast) {
        cam.position.copy(road.track.pos(50, 0, 1.15));
        cam.lookAt(V().copy(road.track.pos(28, 0, 0.69)));
        cam.aspect = rearRatio;
        cam.fov = rearAngle;
        return;
      }
      cam.aspect = 1.5;
      cam.fov = 96;
      cam.position.set(0, 1160, 0);
      cam.up.set(0, 0, -1);
      cam.lookAt(0, 0, 0);
    })) reflected.add(road.root);
  }
  gridCall(t2) {
    if (t2 < this.callAt) return false;
    const next = this.id === "doors" ? "launch" : this.id === "ridge" ? "squall" : this.id === "squall" ? "service" : "";
    if (!next || next !== "launch" && t2 < 2.72) return false;
    const wet = next !== "launch";
    const w = this.grid ??= new Stage(next).sample(next === "service" ? 0.82 : 0);
    this.callAt = t2 + (wet ? 0.148 : 0.112);
    if (this.coat) {
      const p = w.cars[this.actor - 1].now;
      this.done = this.coat.draw(this.v, (cam) => {
        if (wet) frame(cam, local(p, 4.8, 2.1, -5.5), local(p, 0, 0.75), 49);
        else street(cam, w, "grid", 0, 0, [w.cars[0].now]);
      });
      return true;
    }
    while (this.actor < w.cars.length) {
      const i = this.actor++, car2 = this.v.prepareCar(w.cars[i], i);
      if (car2) {
        this.coat = new FirstPass(car2.root, wet ? car2.high ? 13 : 6 : car2.high ? 5 : 3, wet ? 1 : 4);
        return true;
      }
    }
    this.callAt = Infinity;
    return false;
  }
  endPass() {
    if (this.coat && this.done) {
      this.coat.dispose();
      this.coat = void 0;
      this.done = false;
    }
  }
  mount(s) {
    this.mounted = true;
    s.cam.up.set(0, 1, 0);
    s.hangar.award.visible = false;
    s.hangar.table.pic.visible = true;
    if (this.id === "doors") {
      s.mount(entry("sera", 0, 0));
      s.focus("doors", true);
      s.lightAt("morning");
      return;
    }
    s.lightAt("dusk");
    s.mount(entry("sera", 0, 0));
    if (!s.collection.length && s.filmLineup) {
      s.collection = s.filmLineup;
      for (const car of s.collection) s.scene.add(car.root);
    }
    if (s.collection.length) s.showLineup(true, true);
    else s.beginLineup(true);
  }
  park(s) {
    const i = s.collection.length;
    s.advanceLineup(entry(formation[i], i, 0), formation.length);
  }
  print(s) {
    const r = this.v.r, pic = s.hangar.table.pic, visible = pic.visible, old = r.getRenderTarget();
    const paper2 = s.preview ??= new T99.RenderTarget(globalThis.__matrixLite ? 324 : 1215, globalThis.__matrixLite ? 200 : 750, { type: T99.HalfFloatType, colorSpace: T99.LinearSRGBColorSpace, samples: globalThis.__matrixLite ? 0 : 4 });
    const cam = s.cam;
    cam.aspect = paper2.width / paper2.height;
    portrait(s, cam, 6);
    try {
      pic.visible = false;
      r.setRenderTarget(paper2);
      r.render(s.scene, cam);
    } finally {
      r.setRenderTarget(old);
      pic.visible = visible;
    }
    return paper2;
  }
  // Use the flag shot to assemble the print offscreen, one model at a
  // time. This leaves gaps for the live session clock between the first
  // paint, shadow and reflection draws of five detailed cars.
  stagePrint(s, u) {
    if (u < 0.05) return;
    if (!this.mounted) this.mount(s);
    if (this.preparePrint) {
      s.animate(19.24, 1);
      this.print(s);
      this.preparePrint = false;
      return;
    }
    const i = s.collection.length;
    if (i < formation.length && u >= 0.05 + i * 0.16) {
      this.park(s);
      this.preparePrint = true;
    }
  }
  // Off camera during the first loop, park one car per scene and give
  // its paint and glass their first draw. Do this between cuts. If a
  // backgrounded tab misses some steps, the flag shot fills the gaps.
  stageLoop(s, t2) {
    const goal = filmOrder.indexOf(this.id);
    if (goal < 1 || goal > formation.length || t2 < 1.62) return;
    if (this.preparePrint && t2 >= 2.12) {
      s.animate(19.24, 1);
      this.print(s);
      this.preparePrint = false;
    } else if (!this.mounted && s.collection.length < goal) {
      this.mount(s);
      this.park(s);
      this.preparePrint = true;
    }
  }
  table(s, cam, t2) {
    const pic = s.hangar.table.pic;
    pic.updateWorldMatrix(true, false);
    const turn = pic.getWorldQuaternion(new T99.Quaternion());
    const origin = pic.getWorldPosition(V());
    const k = smooth(5.964, 9.218, t2);
    const eye = V(0.026, 0.017, 1.373).applyQuaternion(turn).add(origin).lerp(V(lightDesk.x + 1.992, 3.756, lightDesk.z - 2.617), k);
    cam.up.copy(V(0, 1, 0).applyQuaternion(turn)).lerp(V(0, 1, 0), k).normalize();
    origin.y -= 0.056 * k;
    frame(cam, eye, origin, 29.47 + 9.66 * k, 27);
  }
  render(t2, s) {
    const { v, id } = this;
    const part = shotAt(id, t2);
    this.name = part.name;
    this.time = t2;
    this.inside = this.external = false;
    if (id === "doors") {
      if (!this.mounted) this.mount(s);
      s.render(0, v.width, v.height, t2, false, t2);
      this.endPass();
      return;
    }
    if (part.name === "lineup" || part.name === "table") {
      if (!this.mounted) this.mount(s);
      const shed = s, cam = shed.cam;
      while (shed.collection.length < formation.length) this.park(shed);
      cam.clearViewOffset();
      cam.aspect = v.aspect;
      cam.up.set(0, 1, 0);
      shed.animate(19.24, 1);
      if (!this.picture) {
        this.print(shed);
        cam.aspect = v.aspect;
        this.picture = true;
      }
      shed.display(shed.preview.texture, true);
      if (part.name === "lineup") portrait(shed, cam, t2);
      else this.table(shed, cam, t2);
      cam.updateProjectionMatrix();
      v.r.render(shed.scene, cam);
      return;
    }
    if (s && !s.filmLineup && id === "return" && part.name === "flag") this.stagePrint(s, part.u);
    else if (s && !globalThis.__matrixLite && !s.filmLineup && this.loop) this.stageLoop(s, t2);
    const w = this.stage.sample(t2), rig = v.rig;
    if (v.active !== w) v.setWorld(w);
    v.road?.quay?.update(id === "launch" ? t2 - 3 : 2);
    if (part.name === "pair" && part.u < 0.627) {
      this.split ??= new SplitView(v, 2);
      this.split.draw(w, 1, w.time, 0.016, void 0, 1, [0, 1], duo(v, w, t2, part.u));
      return;
    }
    if (this.split) {
      this.split.dispose();
      this.split = void 0;
    }
    const shot = { focus: 0 };
    if (part.name === "pair") {
      const direct = duo(v, w, t2, part.u);
      const { width, height: height3 } = v.r.domElement;
      shot.direct = (cam, poses) => direct(cam, poses, 0, { x: 0, y: 0, w: width, h: height3 });
    } else if (["chase", "hands", "storm"].includes(part.name)) {
      this.inside = part.name !== "chase";
      rig.mode = this.inside ? "cockpit" : "chase";
      rig.reset();
      rig.v = w.cars[0].speed;
    } else shot.direct = (cam, poses) => street(cam, w, part.name, t2, part.u, poses);
    this.external = !!shot.direct;
    v.frame(w, 1, w.time, 0.01667, shot);
    if (part.name === "tunnel" && v.road) reflected.add(v.road.root);
    this.endPass();
  }
  dispose() {
    this.split?.dispose();
    this.split = void 0;
    this.wet?.dispose();
    this.wet = void 0;
    this.coat?.dispose();
    this.coat = void 0;
  }
};


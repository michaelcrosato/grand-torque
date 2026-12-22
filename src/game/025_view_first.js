// src/view/first.ts
const T2=__webgpu;
async function programs(r, scene, cam) {
  const before = r.getRenderTarget();
  const target = r._getFrameBufferTarget?.();
  if (!target) return;
  scene.updateMatrixWorld();
  cam.updateMatrixWorld();
  r.setRenderTarget(target);
  try {
    await r.compileAsync(scene, cam);
  } finally {
    r.setRenderTarget(before);
  }
}
// Work against the live renderer, scene, lights and camera. Three r180 caches
// render objects by those identities and by the target's attachment format.
// A single grid view misses everything behind the car or around the corner.
const warmLayer = 30;
async function loadTurn() {
  // Leave room for the loader to repaint, and for keyboard and tap events
  // to interrupt the optional film work before the next batch begins.
  if (globalThis.scheduler?.postTask) await scheduler.postTask(() => {}, {priority: window.AIHub.active ? "user-visible" : "background"});
  else await new Promise(resolve => setTimeout(resolve, 0));
  if (window.boot.failed) throw new Error("Startup stopped");
}
let breathed = 0;
/** Lets the loading screen draw and answer, but no more often than an eye could tell. */
async function breathe() {
  const now = performance.now();
  if (now - breathed < 70) return;
  if (globalThis.scheduler?.postTask) await scheduler.postTask(() => {}, { priority: "user-visible" });
  else await new Promise((resolve) => setTimeout(resolve, 0));
  breathed = performance.now();
  if (window.boot.failed) throw new Error("Startup stopped");
}
/**
 * Has the graphics card compile what `roots` will draw, one object for each program, and doesn't wait for it:
 * the browser compiles on other threads while the next part of the game is put together here.
 */
const brewed = /* @__PURE__ */ new WeakMap();
async function brew(view, roots, progress) {
  const { r, scene } = view, studio = view instanceof Garage, camera = studio ? view.cam : view.camera;
  let known = brewed.get(scene);
  if (!known) brewed.set(scene, known = /* @__PURE__ */ new Set());
  const chosen = [], lights = [], loose = roots.filter((o) => o !== scene && !o.parent);
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  for (const root of loose) root.updateMatrixWorld();
  for (const root of roots) root.traverseVisible((o) => {
    if (!o.geometry || !o.material || Array.isArray(o.material)) return;
    const key2 = programOf(o);
    if (!known.has(key2)) {
      known.add(key2);
      chosen.push(o);
    }
  });
  scene.traverseVisible((o) => {
    if (o.isLight) lights.push(o);
  });
  // The garage's floor mirrors it without antialiasing: that takes programs of its own.
  const targets = (studio && r.samples ? [r.samples, 0] : [r.samples]).map((samples) => new T2.RenderTarget(64, 36, {
    type: T2.HalfFloatType, colorSpace: T2.LinearSRGBColorSpace, samples
  }));
  const jobs = [], shadow = view.light.light.shadow;
  for (let i = 0; i < chosen.length && !window.boot.failed; i += 3) {
    const some = chosen.slice(i, i + 3), culled = some.map((o) => o.frustumCulled), previous = r.getRenderTarget(), mask = camera.layers.mask, shadowMask = shadow.camera.layers.mask;
    try {
      for (const o of some) {
        o.frustumCulled = false;
        o.layers.enable(warmLayer);
      }
      for (const light of lights) light.layers.enable(warmLayer);
      camera.layers.set(warmLayer);
      // What isn't on show is in the scene for this moment only.
      for (const o of loose) scene.add(o);
      for (const target of targets) {
        r.setRenderTarget(target);
        jobs.push(r.compileAsync(scene, camera));
      }
    } finally {
      for (const o of loose) o.removeFromParent();
      r.setRenderTarget(previous);
      camera.layers.mask = mask;
      shadow.camera.layers.mask = shadowMask;
      for (const light of lights) light.layers.disable(warmLayer);
      some.forEach((o, j) => {
        o.frustumCulled = culled[j];
        o.layers.disable(warmLayer);
      });
    }
    progress?.((i + some.length) / chosen.length);
    await breathe();
  }
  const done = Promise.all(jobs).finally(() => targets.forEach((target) => target.dispose()));
  done.catch(() => {});
  // Wrapped, so that awaiting brew() waits for the work done here and not for the graphics card's.
  return { done };
}
async function buildRoad(v, track, from, to) {
  let step = 0;
  while (!v.resident(track)) {
    if (window.boot.drive) {
      v.cancelPrepare();
      return;
    }
    v.prepareCourse(track);
    window.boot.mark(from + (to - from) * Math.min(1, ++step / 19));
    await loadTurn();
  }
}
/** What the menu shows: the garage and the car in it. `meanwhile` is called as soon as the graphics card is busy with it. */
async function buildTitle(v, say, meanwhile) {
  const { r } = v;
  await say("cars", 4, t("location.club"), "title_view");
  const garage = v.garage = new Garage(r);
  await say("cars", 16, t("location.club"), "title_view");
  garage.mount();
  garage.lightAt("morning");
  await say("road_light", 28, t("menu.garage"), "title_view");
  const { done } = await brew(garage, [garage.scene]);
  meanwhile?.();
  await done;
  await say("title_view", 46, t("menu.garage"), "ready");
  garage.animate(0, smooth(-0.63, 2.23, 1e-3));
  garage.car.cabin.parked();
  garage.position(0, v.width, v.height, true);
  garage.render(1e-3, v.width, v.height, 0);
  await r.waitForGPU();
}
/**
 * The race: its course, its cars and the first pictures from every seat. Programs compile on other threads while the
 * next part is put together here. `hidden`: behind a menu, so nothing may show.
 */
async function buildRace(v, w, skipSweep, say, hidden) {
  const { r, rig } = v, waits = [], place = t("course." + w.track.id);
  const start = async () => waits.push((await brew(v, [v.scene])).done);
  const own2 = async () => {
    v.setLight(w);
    const first = v.prepareCar(w.cars[0], 0);
    if (first) v.scene.add(first.root);
    await start();
  };
  // With a menu about to open, the course comes first: it's built in small steps, and a car is one long one.
  if (!hidden) {
    await say("cars", 4, t("event.drive"), "road");
    await own2();
  }
  await say("road", 11, place, "cars");
  // Pictures on their way are worth a moment's wait: drawing them here takes longer.
  await Promise.race([globalThis.__torqueReady.fetched, new Promise((resolve) => setTimeout(resolve, 300))]);
  for (let step = 1; !v.resident(w.track); step++) {
    v.prepareCourse(w.track);
    await say("road", 11 + 21 * (1 - Math.exp(-step / 14)), place, "cars");
  }
  v.setCourse(w);
  if (hidden) await own2();
  else await start();
  for (const [i, car] of w.cars.entries()) {
    await say("cars", 33 + i * 8 / w.cars.length, t("event.drive"), "road_light");
    v.prepareCar(car, i);
  }
  v.setCars(w);
  await say("road_light", 42, place, "road_view");
  await start();
  await Promise.all(waits);
  const restore = rig.remember(), target = hidden && new T2.RenderTarget(64, 36, { type: T2.HalfFloatType, colorSpace: T2.LinearSRGBColorSpace, samples: r.samples });
  const draw = !hidden ? smallDraw : (_, picture) => {
    const previous = r.getRenderTarget();
    r.setRenderTarget(target);
    try {
      picture();
    } finally {
      r.setRenderTarget(previous);
    }
  };
  try {
    v.road.quay.update(skipSweep ? -3 : -5);
    v.compose(w, 1, 0, 0, { sweep: 0 });
    // The first pictures from inside, behind and outside send the graphics card everything around the grid.
    const modes = globalThis.__matrixLite ? ["cockpit", "rear", "chase"] : ["cockpit", "bonnet", "bumper", "rear", "chase"];
    for (const [i, mode] of modes.entries()) {
      await say("road_view", 45 + i, t("menu.view"), "ready");
      rig.mode = mode === "rear" ? "chase" : mode;
      rig.look.rear = mode === "rear";
      rig.reset();
      draw(v, () => v.frame(w, 1, 0, 0));
    }
    // Then what the camera sees on its way round the grid, before the lights.
    if (!globalThis.__matrixLite && !skipSweep) for (const sweep of [0, 0.25, 0.5, 0.75, 1]) {
      await say("road_view", 50, t("menu.view"), "ready");
      draw(v, () => v.frame(w, 1, 0, 0, { sweep }));
    }
  } finally {
    restore();
    target?.dispose?.();
  }
  await r.waitForGPU();
}
// For a headset, and for whoever wants the films first.
async function buildGrid(v, w) {
  const {boot} = window;
  await boot.stage(1);
  await boot.detail("road", 4, t("course.coast"), "cars");
  await buildRoad(v, w.track, 4, 10);
  v.setCourse(w);
  await boot.detail("road", 10, t("location.club"), "cars");
  const garage = v.garage = new Garage(v.r);
  await boot.stage(2);
  v.setLight(w);
  garage.mount();
  for (const [i, car] of w.cars.entries()) {
    await boot.detail("cars", 16 + i * 6 / w.cars.length, t("event.drive"), "road_light");
    v.prepareCar(car, i);
  }
  v.setCars(w);
  await boot.stage(3);
}
function smallDraw(v, draw) {
  // A resize can happen between any two batches. Keep the viewport override
  // local to one synchronous draw so it cannot undo a new orientation.
  const {r} = v, port = r.getViewport(new T2.Vector4());
  try {
    r.setViewport(0, 0, Math.ceil(v.width / 8), Math.ceil(v.height / 8));
    draw();
  } finally {
    r.setViewport(port);
  }
}
async function compileViews(view, roots, from, to, stereo, halted = () => window.boot.drive) {
  const {r, scene, light} = view;
  const studio = view instanceof Garage;
  const camera = stereo || (studio ? view.cam : view.camera);
  const objects = [], lights = [], culled = [];
  const collect = o => {
    if (o.geometry) objects.push(o);
  };
  for (const root of roots) root.traverseVisible(collect);
  scene.traverseVisible(o => { if (o.isLight) lights.push(o); });
  const previous = r.getRenderTarget();
  const shadow = light.light.shadow;
  const mainMask = camera.layers.mask, shadowMask = shadow.camera.layers.mask;
  // Both targets stay off screen. Match the linear framebuffer, which the
  // rear glass and wet-road reflections do too. Never sample the output.
  const samples = studio ? [4] : [r.samples];
  const targets = samples.map(count => new T2.RenderTarget(64, 36, {
    type: T2.HalfFloatType, colorSpace: T2.LinearSRGBColorSpace, samples: count
  }));
  const jobs = [];
  let problem;
  try {
    for (const o of objects) if ((!globalThis.__matrixLite || stereo) && o.frustumCulled) {
      culled.push(o);
      o.frustumCulled = false;
    }
    for (const light of lights) light.layers.enable(warmLayer);
    camera.layers.set(warmLayer);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    // Interleave expensive scenery with cheaper geometry. The front half of
    // compileAsync builds shader graphs synchronously, so yield between batches.
    const count = Math.ceil(objects.length / 38);
    for (let i = 0; i < count && !halted() && !problem; i++) {
      for (let j = i; j < objects.length; j += count) objects[j].layers.enable(warmLayer);
      for (const target of targets) {
        r.setRenderTarget(target);
        if (globalThis.__matrixLite && !stereo) {
          // Keep normal culling and drain this small draw before the next
          // batch, instead of queuing the entire island on a mobile device.
          r.render(scene, camera);
        } else {
          // A rejection can arrive during a yield, before the final join.
          jobs.push(r.compileAsync(scene, camera).catch(error => {
            problem ??= error || new Error("Graphics preparation failed");
          }));
        }
      }
      r.setRenderTarget(previous);
      for (let j = i; j < objects.length; j += count) objects[j].layers.disable(warmLayer);
      if (stereo) {
        if (jobs.length >= 3) await Promise.all(jobs.splice(0));
      } else if (globalThis.__matrixLite) await r.waitForGPU();
      window.boot.mark(from + (to - from - 1) * (i + 1) / count);
      await loadTurn();
    }
    // All pipelines must settle before drawing or disposing either target.
    await Promise.all(jobs);
    if (problem) throw problem;
    if (halted() || window.boot.failed) return;
    if (!studio && !globalThis.__matrixLite) {
      camera.layers.mask = mainMask;
      shadow.camera.layers.mask = shadowMask;
      shadow.needsUpdate = true;
      for (const target of targets) {
        r.setRenderTarget(target);
        r.render(scene, camera);
      }
    }
    window.boot.mark(to);
  } finally {
    camera.layers.mask = mainMask;
    shadow.camera.layers.mask = shadowMask;
    shadow.needsUpdate = true;
    for (const light of lights) light.layers.disable(warmLayer);
    for (const o of objects) o.layers.disable(warmLayer);
    for (const o of culled) o.frustumCulled = true;
    r.setRenderTarget(previous);
    for (const target of targets) target.dispose();
  }
}
async function firstLight(v, w, skipSweep) {
  const {r, garage, rig} = v, boot = window.boot;
  const restore = rig.remember();
  try {
    await boot.detail("road_light", 22, t("course.coast"), "road_view");
    v.road.quay.update(skipSweep ? -3 : -5);
    v.compose(w, 1, 0, 0, {sweep: 0});
    await compileViews(v, [v.scene], 22, 42);
    // Exercise the real cockpit, wing mirrors and rear view, including their
    // first texture allocations. No physics, countdown or race inputs advance.
    const modes = ["cockpit", "bonnet", "bumper", "rear", "chase"];
    for (const [i, mode] of modes.entries()) {
      await boot.detail("road_view", 42 + i, t("menu.view"), "studio");
      rig.mode = mode === "rear" ? "chase" : mode;
      rig.look.rear = mode === "rear";
      rig.reset();
      smallDraw(v, () => v.frame(w, 1, 0, 0));
      if (globalThis.__matrixLite) await r.waitForGPU();
    }
  } finally {
    restore();
  }
  await boot.detail("studio", 47, t("location.club"), "display");
  garage.lightAt("morning");
  garage.animate(0, smooth(-0.63, 2.23, 1e-3));
  garage.car.cabin.parked();
  garage.position(0, v.width, v.height, true);
  if (!globalThis.__matrixLite) await programs(r, garage.scene, garage.cam);
  await boot.detail("display", 51, t("menu.garage"), "title_view");
  garage.onTable(0);
  await boot.detail("title_view", 52, t("menu.garage"), globalThis.__matrixLite ? "ready" : "road");
  garage.render(1e-3, v.width, v.height, 0);
  await r.waitForGPU();
}

// Sample the actual shots, including the split pass, pit crew, window glass
// and garage reflection. Keep the cast and roads in their existing pools.
const rehearsals = {
  doors: [0, 2.05, 7.8], launch: [0, 1.3, 3, 5], school: [0, 3.1, 7.8],
  ridge: [0, 5], squall: [0, 4.9, 6.1], service: [0, 1.5, 5.13, 7.9],
  duel: [0, 3.89, 6.1], return: [0, 3.4, 6.6]
};
/** Draws what would go to the screen into a small picture nobody sees: the same programs, and nothing to look at. */
let unseen;
function offstage(v, draw) {
  const { r } = v, before = r.getRenderTarget(), set = r.setRenderTarget;
  unseen ??= new T2.RenderTarget(64, 36, { type: T2.HalfFloatType, colorSpace: T2.LinearSRGBColorSpace, samples: r.samples });
  r.setRenderTarget = (target, ...more) => set.call(r, target ?? unseen, ...more);
  try {
    r.setRenderTarget(null);
    draw();
  } finally {
    delete r.setRenderTarget;
    r.setRenderTarget(before);
  }
}
/**
 * `show`: behind a title that stands still, rather than the loading screen. Its cancel() puts the garage and the race
 * back at once, for a player who has come back; done here is what's left of the step it was at.
 */
async function prepareShow(v, w, show) {
  const {r, garage, scene, rig} = v, boot = window.boot;
  const lens = rig.remember(), room = garage.remember();
  const clips = new Map();
  const extra = [];
  const halted = () => show ? show.stopped : boot.drive;
  const say = show ? loadTurn : boot.detail, draw = show ? offstage : smallDraw;
  let undone = false;
  const undo = () => {
    if (undone) return;
    undone = true;
    for (const shots of clips.values()) shots.dispose();
    if (boot.failed) return;
    room();
    if (v.active !== w) v.setWorld(w);
    lens();
    garage.onTable(0, true);
  };
  if (show) show.cancel = () => {
    show.stopped = true;
    undo();
  };
  try {
    await say("road", 53, t("tools.preview") + " · " + t("course.ridge"), "cars");
    await buildRoad(v, course("ridge"), 53, 59);
    if (halted()) return;
    extra.push(v.previous.root);
    // Its own programs compile while the films' cars are built.
    const compiling = (await brew(v, [v.previous.root])).done;
    if (halted()) return;
    for (const id of Object.keys(rehearsals)) {
      const shots = new Shots(v, id);
      clips.set(id, shots);
      if (id === "doors") continue;
      const world = shots.stage.sample(0);
      await say("cars", 59 + clips.size - 2, t("tools.preview"), "road_light");
      for (const [i, c] of world.cars.entries()) {
        if (halted()) return;
        const car = v.prepareCar(c, i);
        if (car) {
          extra.push(car.root);
          await loadTurn();
        }
      }
    }
    await say("road_light", 66, t("course.ridge"), "road_view");
    await compiling;
    if (halted()) return;
    for (const root of extra) scene.add(root);
    const coast = v.road;
    try {
      coast.update(clips.get("school").w);
      await compileViews(v, [...extra, coast.school.root], 66, 84, void 0, halted);
    } finally {
      for (const root of extra) root.removeFromParent();
      coast.update(w);
    }
    let step = 84;
    for (const [id, shots] of clips) {
      if (halted()) return;
      await say(id === "doors" ? "studio" : "road_view", step++, t(id === "doors" ? "menu.garage" : "course." + shots.w.track.id), "display");
      if (halted()) return;
      if (id === "return") {
        shots.mount(garage);
        for (const model of formation) {
          await say("display", step, window.L.proper(cars_default[model].name), "title_view");
          if (halted()) return;
          shots.park(garage);
          step += 0.5;
        }
        garage.filmLineup = garage.collection;
        await compileViews(garage, garage.collection.map(car => car.root), step, 97, void 0, halted);
      }
      for (const time of rehearsals[id]) {
        if (halted()) return;
        draw(v, () => shots.render(time, garage));
        await loadTurn();
      }
    }
    if (halted()) return;
    v.showReady = true;
  } finally {
    undo();
    if (!boot.failed) {
      if (!show && !boot.drive) garage.render(0, v.width, v.height, 0);
      await r.waitForGPU();
    }
  }
}


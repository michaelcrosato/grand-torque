// src/view/road.ts
var TrackView = class {
  constructor(track, fast = false, pools, probe, defer = false) {
    this.track = track;
    this.fast = fast || !!globalThis.__matrixFast;
    this.steps = this.build(pools, probe);
    this.advance(defer);
  }
  track;
  fast;
  horizon;
  school;
  ridge;
  quay;
  root = new T90.Group();
  yard;
  land;
  coast;
  town;
  signs;
  people;
  field;
  atlas;
  wetPavement = [];
  version = -1;
  steps;
  // During a live session or an unattended film, let the clock tick
  // between groups of scenery. Normal loading builds in one pass.
  advance(defer = true) {
    const start2 = performance.now(), { unpainted: unpainted2 } = this, step6 = () => this.steps.next().done;
    do {
      if (defer && paintNext(unpainted2)) continue;
      if (this.built || (this.built = defer ? patiently(step6, unpainted2) : step6())) {
        if (!unpainted2.length || !defer) return true;
      }
    } while (!defer || performance.now() - start2 < 7);
    return false;
  }
  built = false;
  unpainted = [];
  *build(pools, probe) {
    const { fast, track } = this, t2 = track, n = t2.n;
    const root = this.root;
    const strips = Math.ceil(t2.L / 4);
    const field2 = this.field = new T90.DataTexture(new Uint8Array(7 * strips * 4), 7, strips);
    field2.minFilter = field2.magFilter = T90.LinearFilter;
    field2.wrapT = T90.RepeatWrapping;
    field2.needsUpdate = true;
    const { road, pitMat, atlas } = yield* tarmac(root, t2, field2, fast, t2.id === "yard" ? void 0 : pools);
    this.atlas = atlas;
    const pos = (i, d, h = 0) => {
      const p = t2.sample(i);
      return [p.x - d * p.fz, height(p, d) + h, p.z + d * p.fx];
    };
    const white2 = mat(14934745, 0.73);
    const geom = gridGeo(n, 12, (i, j) => pos(i, t2.sample(i).half * (j / 6 - 1)), true, (i, j) => [j / 12, i / n * Math.round(t2.L / 24)]);
    const bandUV = new Float32Array((n + 1) * 13 * 2), atlasUV = bandUV.slice();
    for (let i = 0; i <= n; i++) for (let j = 0; j <= 12; j++) {
      const index2 = (i * 13 + j) * 2;
      bandUV[index2] = (3.5 + (j / 6 - 1) * t2.sample(i).half * 0.455) / 7;
      bandUV[index2 + 1] = i / n + 0.5 / strips;
      atlasUV[index2] = j / 12;
      atlasUV[index2 + 1] = (i + 0.5) / t2.n;
    }
    geom.setAttribute("uv1", new T90.BufferAttribute(bandUV, 2));
    geom.setAttribute("uv2", new T90.BufferAttribute(atlasUV, 2));
    this.wetPavement.push(mesh(root, geom, road, 0, 0, 0, false));
    this.wetPavement[0].layer = -1;
    yield;
    yield* runoff(root, t2, field2, fast);
    if (globalThis.__torqueVR) this.roadMeshes = root.children.slice();
    yield;
    if (t2.id !== "yard") {
      this.quay = new Quay(root, t2, fast);
      const span5 = 221;
      const pitUV = new Float32Array((span5 * 2 + 1) * 8);
      const lane = gridGeo(span5 * 2, 3, (i, j) => {
        const p = t2.at(i - span5);
        pitUV[i * 8 + j * 2] = 0.5 + 0.42857 * t2.dir;
        pitUV[i * 8 + j * 2 + 1] = (i - span5) / t2.L + 0.5 / strips;
        const width = Math.min(18.28, (t2.dir > 0 ? p.right : p.left) - 0.08) - p.half;
        const blend = smooth(span5, 142, Math.abs(i - span5));
        const d = p.half + 0.025 + (width - 0.025) * j / 3 * Math.max(1e-3, blend);
        const v = xyz(p, t2.dir * d, 0.01);
        return [v.x, v.y, v.z];
      }, t2.dir > 0, (i, j) => [j * 0.56 * Math.max(1e-3, smooth(span5, 142, Math.abs(i - span5))), i * 0.079]);
      lane.setAttribute("uv1", new T90.BufferAttribute(pitUV, 2));
      this.wetPavement.push(mesh(root, lane, pitMat, 0, 0, 0, false));
      const marks2 = group(root);
      for (let j = 0; j < 14; j++) {
        const s = -4 - j * 4.85, d = (j % 2 ? 1 : -1) * 2.15;
        const v = t2.pos(s, d, 0.024);
        box(marks2, white2, 0.13, 9e-3, 2.78, v.x, v.y, v.z);
        for (const dz of [-1.35, 1.35]) box(marks2, white2, 1.74, 9e-3, 0.103, v.x - 0.87 * t2.dir, v.y, v.z + dz);
      }
      for (let j = -15; j < 15; j++) for (let k = 0; k < 2; k++) if ((j + k) % 2 === 0) box(marks2, white2, 0.5, 8e-3, 0.5, k * 0.5, 0.024 + 6, (j + 0.5) * 0.5);
      batch(marks2);
    }
    if (t2.id === "yard") {
      this.yard = new Yard(root, t2, fast);
      return;
    }
    yield;
    this.land = new Landscape(root, t2, fast);
    const firstGround = root.children.length;
    yield* this.land.build();
    if (globalThis.__torqueVR) this.terrain = new Set(root.children.slice(firstGround).filter(o => !o.isInstancedMesh));
    yield;
    const stone = new Limestone(fast, root);
    this.coast = new Coastline(root, t2, this.land, fast, stone);
    yield;
    const trees = new TreeStock(root);
    this.town = new District(root, t2, this.land, fast, trees);
    yield;
    new Passage(root, t2, this.land, fast, stone);
    yield;
    this.signs = new Markers(root, t2, this.town, fast);
    yield;
    if (!globalThis.__matrixSafe) this.people = new Spectators(root, t2, this.town, fast);
    yield;
    if (!globalThis.__matrixSafe) new Foliage(root, t2, this.land, fast, this.town.near, trees);
    this.town.cloth.commit();
    yield;
    if (t2.id === "ridge") this.ridge = new Ridge(root, t2, this.land, fast, stone, trees);
    yield;
    bluff(root, this.land, this.town, stone, fast);
    yield;
    if (probe) this.horizon = new Horizon(root, this.land, track, probe, this.coast.ferry);
    yield;
    if (globalThis.__torqueVR) yield* combine2(root, fast);
    else yield* settleScenery(root, !globalThis.__matrixFast, handOver);
    yield;
    groupByLocation(root, fast);
    this.rest();
  }
  /** What stands still has its place worked out here, once. Only what moves or is added later is asked again. */
  rest() {
    const { root } = this, moving = (o) => o.userData.moves || o.children.some(moving);
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o instanceof Neighbourhood) o.fixed = true;
    });
    const still = new Set(root.children.filter((o) => !moving(o)));
    // The headset has a way of its own, for two eyes: see RoadSectors.
    const known = /* @__PURE__ */ new Set();
    if (!globalThis.__torqueVR) for (const o of still) o.traverse((kid) => settleIn(kid, known));
    root.updateMatrixWorld = function(force) {
      for (const o of this.children) if (!still.has(o)) o.updateMatrixWorld(force);
    };
  }
  update(w) {
    this.people?.update(w);
    this.quay?.audience.update(w.time);
    this.signs?.update(w.spec.light === "night" ? 1 : w.spec.light === "dusk" ? 0.56 : w.weather.rain * 0.6);
    this.town?.update(w.time, w.spec.light === "night" ? 1 : w.spec.light === "dusk" ? 0.559 : 0);
    this.coast?.update(w);
    this.ridge?.update(w.time);
    this.yard?.update(w.time);
    if (this.school?.test !== w.goal?.test) {
      if (this.school && this.school === this.weave) this.school.root.removeFromParent();
      else this.school?.dispose();
      const test = w.goal?.test;
      if (test?.id === "weave") {
        this.school = this.weave ??= new SchoolCourse(this.root, this.track, test, this.fast);
        if (!this.school.root.parent) this.root.add(this.school.root);
      } else this.school = test ? new SchoolCourse(this.root, this.track, test, this.fast) : void 0;
    }
    this.school?.update(w);
    if (this.version !== w.weather.version) {
      const a = this.field.image.data;
      w.weather.field.forEach((v, i) => a[i * 4] = Math.round(v * 255));
      this.field.needsUpdate = true;
      this.version = w.weather.version;
    }
  }
  dispose() {
    if (this.weave && this.weave !== this.school) this.weave.dispose();
    this.horizon?.dispose();
    this.field.dispose();
    this.atlas?.dispose();
    destroy(this.root);
  }
};


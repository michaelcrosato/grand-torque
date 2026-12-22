// src/director/portrait.ts
var storageKey = "album-portrait";
var size3 = { width: 1920, height: 1080 };
var light2 = "sunset";
var clock = 19.24;
var formation = ["leto", "miro", "vela", "sera", "brina"];
function sameCars(a, p) {
  const cars3 = a.cars;
  return Array.isArray(cars3) && cars3.length === formation.length && formation.every((id, i) => {
    const b = cars3[i], s = p.collection.find((c) => c.model === id);
    return b?.model === id && !!s && !!b.look && !!b.setup && Object.keys(s.look).every((k) => b.look[k] === s.look[k]) && Object.keys(s.setup).every((k) => b.setup[k] === s.setup[k]);
  });
}
async function decode2(src, w, h) {
  if (!jpegSource(src)) return;
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
  } catch {
    return;
  }
  if (img.naturalWidth === w && img.naturalHeight === h) return img;
}
var PortraitCamera = class {
  constructor(album) {
    this.album = album;
  }
  album;
  saved;
  practice;
  job;
  get game() {
    return this.album.photo.g;
  }
  get current() {
    const g = this.game, p = g.profile;
    if (!p.portrait) return;
    const a = g.store.sandbox && this.practice || this.saved;
    if (a && sameCars(a, p)) return a;
  }
  leave() {
    this.practice = void 0;
  }
  async load() {
    const store = this.game.store;
    if (!store.real.portrait) return;
    const a = await store.read(storageKey);
    const vector2 = (v, n) => Array.isArray(v) && v.length === n && Array.from(v).every(Number.isFinite);
    if (!a || a.version !== 1 || a.kind !== "collection" || !sameCars(a, store.real) || a.time !== clock || a.light !== light2 || !Number.isFinite(a.stamp) || a.stamp < 0 || a.stamp > 864e13 || !validLens(a.lens) || a.width !== size3.width || a.height !== size3.height || !vector2(a.eye, 3) || !vector2(a.rotation, 4)) return;
    const full = await decode2(a.jpeg, a.width, a.height);
    if (!full) return;
    if (!await decode2(a.thumb, 592, 333)) a.thumb = thumbnail(full, a.width, a.height);
    this.saved = a;
  }
  // Called when the fifth car is awarded or purchased. Also develops a
  // pre-existing collection if an older save has only the five car records.
  prepare(done) {
    const g = this.game, p = g.profile;
    // The picture is taken on the flat screen. With a headset on it waits until the player is back there.
    if (!p.portrait || this.current || g.vr.active) {
      done();
      return;
    }
    if (this.job) return;
    const phase = g.phase, token = ++g.token;
    g.phase = "media";
    g.input.clear();
    g.input.drive = false;
    g.gestures.reset();
    g.touch.set(false);
    g.sound.stopMotors();
    g.hud.clear();
    g.debug.text.hidden = true;
    g.menu.open({
      name: "portraitExposure",
      heading: false,
      className: "exposing arranging",
      choices: [],
      action: () => true,
      custom: (body) => {
        body.setAttribute("role", "status");
        div(body, "eyebrow", t("season.stamp"));
        div(body, "portraitTitle", t("tour.collection"));
        const sheet = div(body, "proofStrip");
        const strip2 = formation.map((id) => proof(sheet, id, p.collection.find((v) => v.model === id).look.paint));
        const counter = div(body, "shotCounter", "");
        const meter = div(div(body, "meter"), "progress");
        meter.style.width = "0%";
        this.job = { token, profile: p, phase, done, step: "setup", counter, meter, strip: strip2 };
        this.next(this.job, 0);
      }
    });
  }
  next(job, index2) {
    job.strip[index2].classList.add("active");
    const car2 = window.L.proper(cars_default[formation[index2]].name);
    job.counter.textContent = t("photo.prepare", { car: car2, step: index2 + 1, total: formation.length });
  }
  setup(job) {
    const g = this.game, s = g.view.garage, r = g.view.r;
    const restore = s.remember(), pic = s.hangar.table.pic, visible = pic.visible;
    job.restore = () => {
      pic.visible = visible;
      restore();
    };
    pic.visible = false;
    s.hangar.award.visible = false;
    s.lightAt(light2);
    s.beginLineup(true);
    const eye = V(0, 1.37, -10.54), target = V(0, 0.69, -2.42);
    const lens = {
      focal: 18.8,
      aperture: 5.6,
      ev: 0.1,
      auto: true,
      focus: eye.distanceTo(target),
      roll: 0,
      pan: 0,
      offset: target.y,
      height: eye.y,
      azimuth: Math.atan2(eye.z - target.z, eye.x) * 180 / Math.PI,
      range: Math.hypot(eye.x, eye.z - target.z)
    };
    const aspect = size3.width / size3.height;
    const cam = new T97.PerspectiveCamera(360 / Math.PI * Math.atan(18 / (lens.focal * aspect)), aspect, 0.43, 2640);
    cam.coordinateSystem = r.coordinateSystem;
    cam.position.copy(eye);
    cam.lookAt(target);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    job.exposure = new Exposure(r, lens, cam, size3);
    job.step = "park";
  }
  park(job) {
    const s = this.game.view.garage, i = s.collection.length, id = formation[i];
    const { look, setup: setup2 } = job.profile.collection.find((v) => v.model === id);
    s.advanceLineup({ ...entry(id, i, 0), look, setup: setup2 }, formation.length);
    job.step = "develop";
  }
  // Upload each car's textures and draw its paint and shadow separately.
  // These working images never enter the thirteen-sample exposure.
  develop(job) {
    const { garage: s, r } = this.game.view, f = job.exposure, target = r.getRenderTarget();
    try {
      r.setRenderTarget(f.image);
      s.animate(clock, 1);
      s.renderFrom(f.centre);
    } finally {
      r.setRenderTarget(target);
    }
    const n = s.collection.length;
    job.strip[n - 1].className = "proofCar developed";
    if (n < formation.length) {
      this.next(job, n);
      job.step = "park";
    } else job.step = "expose";
  }
  release(job) {
    const { exposure, restore } = job;
    job.exposure = void 0;
    job.restore = void 0;
    exposure?.dispose();
    restore?.();
  }
  expose(job) {
    const g = this.game, s = g.view.garage, r = g.view.r, film = job.exposure;
    const base2 = r.toneMappingExposure;
    try {
      r.toneMappingExposure = base2 * Math.pow(2, film.lens.ev);
      if (job.step === "expose") {
        s.animate(clock, 1);
        film.take((cam) => s.renderFrom(cam));
        g.menu.root.classList.remove("arranging");
        job.counter.textContent = t("photo.time", { step: film.count, total: film.total });
        job.meter.style.width = film.progress * 100 + "%";
        if (film.progress === 1) job.step = "save";
        return;
      }
      const image = film.save();
      if (!jpegSource(image.jpeg) || !jpegSource(image.thumb)) throw new Error("JPEG");
      const portrait2 = {
        ...image,
        version: 1,
        kind: "collection",
        stamp: Date.now(),
        light: light2,
        time: clock,
        cars: structuredClone(formation.map((id) => job.profile.collection.find((v) => v.model === id))),
        eye: film.centre.position.toArray(),
        rotation: film.centre.quaternion.toArray(),
        lens: film.lens
      };
      this.release(job);
      job.counter.textContent = t("photo.saving");
      if (g.store.sandbox) {
        this.practice = portrait2;
        job.step = "return";
      } else {
        this.saved = portrait2;
        job.step = "store";
        void g.store.put(storageKey, portrait2).then(() => {
          job.step = "return";
        });
      }
    } finally {
      r.toneMappingExposure = base2;
    }
  }
  render() {
    const g = this.game, job = this.job;
    if (!job) return;
    if (job.token !== g.token || job.profile !== g.profile) {
      this.job = void 0;
      this.release(job);
      return;
    }
    if (job.step === "store") return;
    if (job.step === "return") {
      this.job = void 0;
      this.album.refresh();
      g.phase = job.phase;
      job.done();
      return;
    }
    try {
      if (job.step === "setup") this.setup(job);
      if (job.step === "park") this.park(job);
      else if (job.step === "develop") this.develop(job);
      else this.expose(job);
    } catch (e2) {
      this.release(job);
      job.step = "return";
      g.notify(t("photo.unavailable"));
      console.warn(e2);
    }
  }
};


// src/platform/store.ts
var ROOTKEY = "grand-tour-de-torque:v1:";
var settingsDefault = {
  assists: { ...standard },
  large: false,
  hud: 0,
  // "Reduced motion" starts as the system has it.
  shake: !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
  // So does "High contrast".
  contrast: ["(prefers-contrast: more)", "(forced-colors: active)"].some((q2) => globalThis.matchMedia?.(q2)?.matches),
  fps: false,
  vibration: true,
  xbox: false,
  xboxManual: false,
  music: 0.1,
  effects: 0.86,
  voice: 0.88,
  throttle: true,
  hints: true,
  lightbar: true,
  trigger: true,
  touchpad: true,
  speaker: true,
  gyro: false,
  gyroManual: false,
  sensitivity: 1,
  view: 0
};
function initProfile() {
  return {
    collection: [],
    version: 1,
    credits: 3e3,
    cars: Object.fromEntries(models.map((m) => [m, { owned: m === "leto", look: original(m), setup: stock(m), slots: [null, null], parts: { gears: false, brakes: false, aero: false }, mileage: 0, starts: 0, wins: 0, lastPlace: 0 }])),
    selected: "leto",
    settings: structuredClone(settingsDefault),
    medals: {},
    tour: 0,
    complete: false,
    plate: false,
    portrait: false,
    points: [],
    active: null,
    activeModel: "leto",
    results: {},
    season: [],
    trials: {},
    runs: 0
  };
}
var record = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var number = (x, lo, hi, init = lo) => typeof x === "number" && Number.isFinite(x) ? clamp(x, lo, hi) : init;
var ticket = (s) => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
var trophy = (v) => typeof v === "boolean" && v;
function validateGarage(source2, tour = 0) {
  const a = initProfile(), v = { cars: record(source2) ? source2 : {} };
  a.tour = tour;
  a.complete = tour === 4;
  for (const m of models) {
    const src = v.cars?.[m], t2 = a.cars[m];
    t2.owned = m === "leto" || a.tour >= 1 && m === "sera" || a.tour >= 2 && m === "brina" || a.complete && m === "vela" || src?.owned === true;
    if (!record(src) || !t2.owned) continue;
    for (const key2 of ["starts", "wins", "mileage", "lastPlace"]) t2[key2] = number(src[key2], 0, 1e10);
    const p = src.look;
    if (record(p)) {
      if (typeof p.paint === "string" && /^#[0-9a-f]{6}$/i.test(p.paint)) t2.look.paint = p.paint;
      t2.look.finish = number(p.finish, 0, 2) | 0;
      t2.look.number = number(p.number, 0, 99, t2.look.number) | 0;
      t2.look.rim = number(p.rim, 0, 4, t2.look.rim) | 0;
      t2.look.stripe = number(p.stripe, 0, 4) | 0;
    }
    for (const key2 of ["gears", "brakes", "aero"]) t2.parts[key2] = src.parts?.[key2] === true;
    const tune = (u) => {
      const j = stock(m);
      if (!record(u)) return j;
      for (const key2 of ["gears", "brakes", "aero"]) j[key2] = t2.parts[key2] && u[key2] === true;
      j.tyre = tyreNames.includes(u.tyre) ? u.tyre : j.tyre;
      j.bias = number(u.bias, 0.45, 0.75, j.bias);
      j.final = number(u.final, 2.4, 5.8, j.final);
      return j;
    };
    t2.setup = tune(src.setup);
    const last = src.last;
    if (t2.starts && record(last) && ["quay", "ridge", "final1", "final2"].includes(last.id) && record(last.starting) && tyreNames.includes(last.finish) && Number.isFinite(last.time) && last.time > 0 && last.time <= 1e8) {
      t2.last = {
        id: last.id,
        time: last.time,
        best: number(last.best, 0, last.time),
        starting: tune(last.starting),
        finish: last.finish,
        clean: trophy(last.clean),
        earned: Math.floor(number(last.earned, 0, 1e4))
      };
    }
    for (let i = 0; i < 2; i++) if (record(src.slots?.[i])) t2.slots[i] = tune(src.slots[i]);
  }
  return a.cars;
}
function preferences(s, offline) {
  const a = structuredClone(settingsDefault);
  if (!record(s)) return a;
  for (const k of Object.keys(a)) {
    if (typeof a[k] === "boolean" && typeof s[k] === "boolean") Object.assign(a, { [k]: s[k] });
  }
  for (const key2 of ["music", "voice", "effects"]) a[key2] = number(s[key2], 0, 1, a[key2]);
  a.sensitivity = number(s.sensitivity, 0.4, 2, 1);
  a.hud = number(s.hud, 0, 1) | 0;
  a.view = number(s.view, 0, 3) | 0;
  if (offline && record(s.assists)) for (const key2 of Object.keys(standard)) {
    const q2 = s.assists[key2];
    if (typeof q2 === typeof standard[key2]) Object.assign(a.assists, { [key2]: typeof q2 === "number" ? number(q2, 0, 2) | 0 : q2 });
  }
  return a;
}
var preferenceName = ROOTKEY + "preferences";
var bucket = "player";
var slot = "settings";
function preferenceDB(write) {
  return new Promise((resolve) => {
    try {
      const r = indexedDB.open(preferenceName, 1);
      let blocked = false;
      r.onupgradeneeded = () => {
        if (write && !blocked) r.result.createObjectStore(bucket);
        else r.transaction?.abort();
      };
      r.onblocked = r.onerror = () => {
        blocked = true;
        resolve(null);
      };
      r.onsuccess = () => {
        const db = r.result;
        if (blocked) {
          db.close();
          return;
        }
        db.onversionchange = () => db.close();
        resolve(db);
      };
    } catch {
      resolve(null);
    }
  });
}
function personal(s) {
  const {
    music,
    voice: voice2,
    effects,
    xbox,
    xboxManual,
    large,
    hud,
    shake,
    contrast,
    fps,
    vibration,
    throttle,
    hints,
    lightbar,
    trigger,
    touchpad,
    speaker,
    gyro,
    gyroManual,
    sensitivity,
    view
  } = s;
  return {
    music,
    voice: voice2,
    effects,
    xbox,
    xboxManual,
    large,
    hud,
    shake,
    contrast,
    fps,
    vibration,
    throttle,
    hints,
    lightbar,
    trigger,
    touchpad,
    speaker,
    gyro,
    gyroManual,
    sensitivity,
    view
  };
}
async function readPreferences() {
  const db = await preferenceDB(false);
  if (!db) return;
  try {
    return await new Promise((resolve) => {
      const r = db.transaction(bucket, "readonly").objectStore(bucket).get(slot);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve(void 0);
    });
  } catch {
    return;
  } finally {
    db.close();
  }
}
async function sessionSettings() {
  try {
    const raw = localStorage.getItem(ROOTKEY + "profile");
    if (raw) {
      const v = JSON.parse(raw);
      if (record(v) && v.version === 1 && record(v.settings)) return preferences(v.settings, false);
    }
  } catch {
  }
  let alarm = 0;
  const deadline = new Promise((resolve) => {
    alarm = window.setTimeout(() => resolve(void 0), 800);
  });
  const s = await Promise.race([readPreferences(), deadline]);
  clearTimeout(alarm);
  return preferences(s, false);
}
function validated(v) {
  const a = initProfile();
  if (!record(v) || v.version !== 1) return a;
  a.credits = Math.floor(number(v.credits, 0, 1e9, a.credits));
  a.tour = Math.round(number(v.tour, 0, 4));
  a.complete = a.tour === 4;
  a.plate = a.complete && trophy(v.plate);
  a.settings = preferences(v.settings, true);
  a.cars = validateGarage(v.cars, a.tour);
  a.selected = models.includes(v.selected) && a.cars[v.selected].owned ? v.selected : "leto";
  a.activeModel = models.includes(v.activeModel) && a.cars[v.activeModel].owned ? v.activeModel : a.selected;
  a.portrait = models.every((m) => a.cars[m].owned);
  if (a.portrait) {
    const photos = Array.isArray(v.collection) ? v.collection : [];
    const frozen = initProfile();
    for (const m of models) {
      const item = photos.find((i) => i?.model === m);
      frozen.cars[m] = { ...a.cars[m], owned: true, look: item?.look ?? a.cars[m].look, setup: item?.setup ?? a.cars[m].setup };
    }
    const checked = validateGarage(frozen.cars);
    a.collection = models.map((model2) => ({ model: model2, look: checked[model2].look, setup: checked[model2].setup }));
  }
  if (a.tour >= 3 && Array.isArray(v.points) && v.points.length === 12 && v.points.every(Number.isInteger) && v.points.slice().sort((b, c) => c - b).every((n, i) => n === conditions_default.points[i])) a.points = v.points.slice();
  if (record(v.results)) for (const [k, item] of Object.entries(v.results).slice(-24)) {
    if (!ticket(k) || !record(item) || item.id !== k || !Number.isSafeInteger(item.amount)) continue;
    a.results[k] = {
      id: k,
      amount: number(item.amount, 0, 1e4),
      rank: number(item.rank, 1, 12) | 0,
      car: models.includes(item.car) ? item.car : void 0,
      plate: trophy(item.plate),
      portrait: trophy(item.portrait),
      overall: number(item.overall, 0, 12) | 0,
      totals: Array.isArray(item.totals) ? item.totals.slice(0, 12).map((x) => number(x, 0, 30) | 0) : []
    };
  }
  for (const t2 of tests_default) if (v.medals?.[t2.id]) a.medals[t2.id] = number(v.medals[t2.id], 0, 3) | 0;
  if (record(v.trials)) {
    for (const [k, t2] of Object.entries(v.trials)) if (/^(best|practice)-[0-9a-z.-]{1,150}$/.test(k) && typeof t2 === "number" && t2 > 0 && t2 < 1e6) a.trials[k] = t2;
  }
  a.runs = number(v.runs, 0, 1e9);
  if (Array.isArray(v.season)) a.season = v.season.filter((x) => record(x) && typeof x.id === "string" && Object.hasOwn(events_default, x.id) && models.includes(x.model) && Number.isFinite(x.time) && x.time > 0 && Number.isInteger(x.place) && x.place >= 1 && x.place <= 12).slice(-16).map(({ id, model: model2, time, place: place3 }) => ({ id, model: model2, time, place: place3 }));
  if (record(v.active) && v.active.version === 1 && ticket(v.active.token) && !a.results[v.active.token]) {
    const ids = ["quay", "ridge", "final1", "final2"];
    const id = v.active.id, i = ids.indexOf(id);
    if (i >= 0 && i <= a.tour && (i !== 3 || a.points.length === 12) && (i !== 2 || !a.points.length)) {
      const model2 = i === 0 ? "leto" : i === 1 ? "sera" : a.activeModel;
      const pla = a.cars[model2];
      if (pla.owned) a.active = event({ id, model: model2, token: v.active.token, assists: a.settings.assists, look: pla.look, setup: pla.setup });
    }
  }
  return a;
}
function refill(into, from) {
  for (const k of Object.keys(into)) if (!Object.hasOwn(from, k)) delete into[k];
  for (const [k, v] of Object.entries(from)) if (record(v) && record(into[k])) refill(into[k], v);
  else into[k] = v;
}
var Store = class {
  constructor(online = false) {
    this.online = online;
    if (!online) try {
      const raw = localStorage.getItem(ROOTKEY + "profile");
      if (raw) {
        this.real = validated(JSON.parse(raw));
        this.prior = "";
        this.savePreferences();
      }
    } catch {
      this.warn();
    }
    this.db = online ? Promise.resolve(null) : this.open();
    if (!online) {
      addEventListener("storage", (e2) => this.share(e2));
      // Back to this page with the browser's own button: it slept through whatever was saved since.
      addEventListener("pageshow", (e2) => {
        if (e2.persisted) try {
          this.share({ key: ROOTKEY + "profile", newValue: localStorage.getItem(ROOTKEY + "profile") });
        } catch {
        }
      });
    }
  }
  online;
  real = initProfile();
  sandbox = null;
  db;
  mem = /* @__PURE__ */ new Map();
  warning = false;
  onWarning = () => {
  };
  /** The Tour race this tab is in. */
  racing;
  onShared = () => {
  };
  /** The game in another tab has saved. This one goes on from there, or its next save would undo that. */
  share({ key: key2, newValue }) {
    if (key2 !== ROOTKEY + "profile" || !newValue) return;
    let next;
    try {
      const saved = JSON.parse(newValue);
      if (saved?.version === 1) next = validated(saved);
    } catch {
    }
    if (!next) return;
    const { active, activeModel } = this.real;
    if (active && active.token === this.racing && !next.results[active.token]) Object.assign(next, { active, activeModel });
    // In place: an open menu holds on to its parts.
    refill(this.real, next);
    this.onShared();
  }
  prefs;
  prior = JSON.stringify(personal(settingsDefault));
  get profile() {
    return this.sandbox || this.real;
  }
  get settings() {
    return this.profile.settings;
  }
  practice() {
    this.sandbox ??= structuredClone(this.real);
    return this.sandbox;
  }
  leave() {
    this.sandbox = null;
  }
  warn() {
    if (!this.warning) {
      this.warning = true;
      this.onWarning();
    }
  }
  save() {
    if (this.online || this.sandbox) return;
    try {
      localStorage.setItem(ROOTKEY + "profile", JSON.stringify(this.real));
      this.savePreferences();
    } catch {
      this.warn();
    }
  }
  async savePreferences() {
    if (typeof window === "undefined" || this.online || this.sandbox || window.AIHub?.active) return;
    const data = personal(this.real.settings), key2 = JSON.stringify(data);
    if (key2 === this.prior) return;
    this.prior = key2;
    const db = await (this.prefs ??= preferenceDB(true));
    if (key2 !== this.prior) return;
    try {
      if (!db) throw new Error();
      let tx;
      try {
        tx = db.transaction(bucket, "readwrite");
      } catch {
        tx = (await (this.prefs = preferenceDB(true))).transaction(bucket, "readwrite");
      }
      tx.objectStore(bucket).put(data, slot);
      tx.onabort = tx.onerror = () => {
        this.prior = "";
        this.warn();
      };
      tx.commit?.();
    } catch {
      this.prior = "";
      this.prefs = void 0;
      this.warn();
    }
  }
  open() {
    return new Promise((resolve) => {
      try {
        const r = indexedDB.open(ROOTKEY + "archive", 1);
        r.onupgradeneeded = () => {
          if (!r.result.objectStoreNames.contains("media")) r.result.createObjectStore("media");
        };
        r.onblocked = r.onerror = () => {
          this.warn();
          resolve(null);
        };
        r.onsuccess = () => {
          r.result.onversionchange = () => r.result.close();
          resolve(r.result);
        };
      } catch {
        this.warn();
        resolve(null);
      }
    });
  }
  /** A phone may cut the archive's connection while the page is put away. Then what `work` does is done on a new one. */
  async archive(work) {
    try {
      return await work(await this.db);
    } catch {
      const db = await (this.db = this.open());
      if (!db) throw new Error("archive");
      return work(db);
    }
  }
  async read(key2) {
    if (this.mem.has(key2)) return this.mem.get(key2);
    if (!await this.db || this.online) return null;
    try {
      return await this.archive((db) => new Promise((resolve, reject) => {
        const req = db.transaction("media").objectStore("media").get(key2);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = reject;
      }));
    } catch {
      this.warn();
      return null;
    }
  }
  async put(key2, item) {
    if (this.online) return;
    if (this.sandbox && !key2.startsWith("practice-")) return;
    this.mem.set(key2, item);
    // False: it's only here until the page closes.
    if (await this.db) try {
      await this.archive((db) => new Promise((resolve, reject) => {
        const tx = db.transaction("media", "readwrite");
        const bucket2 = tx.objectStore("media");
        if (item === null) bucket2.delete(key2);
        else bucket2.put(item, key2);
        tx.oncomplete = () => resolve();
        tx.onabort = tx.onerror = reject;
        tx.commit?.();
      }));
      if (this.mem.get(key2) === item) this.mem.delete(key2);
      return true;
    } catch {
      this.warn();
    }
    return false;
  }
};


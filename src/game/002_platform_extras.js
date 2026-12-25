// src/platform/extras.ts
var left = { kind: "resist", from: 0.24, strength: 0.55 };
var right = { kind: "resist", from: 0.18, strength: 0.22 };
var abs = { kind: "vibrate", from: 0.25, strength: 0.42, frequency: 32 };
var slip = { kind: "vibrate", from: 0.22, strength: 0.31, frequency: 22 };
function safely(action) {
  try {
    const value = action();
    if (value instanceof Promise) value.catch(() => {
    });
  } catch {
  }
}
var degrees = 180 / Math.PI;
var read = (n) => Number.isFinite(n) ? Number(n) : 0;
var PadEffects = class {
  constructor(input) {
    this.input = input;
    this.hub?.addEventListener?.("change", this.update);
    addEventListener("blur", this.stop);
    addEventListener("focus", this.resume);
    document.addEventListener("visibilitychange", this.visible);
  }
  input;
  settings;
  hub = window.AIHubSettings;
  device;
  holder = -1;
  held = /* @__PURE__ */ new Map();
  fingers = /* @__PURE__ */ new Map();
  limit = /* @__PURE__ */ new Set();
  L;
  R;
  tint;
  last = 0;
  allowed = true;
  zero = 0;
  calibrated = false;
  steer = 0;
  roll = 0;
  onChange = () => {
  };
  get d() {
    return this.hub?.dualsense;
  }
  get enabled() {
    return !!(this.d?.connected && this.d.motion);
  }
  get motion() {
    return this.enabled && (this.settings?.gyroManual ? !!this.settings.gyro : !!this.d.aim);
  }
  get touch() {
    return !!(this.d?.connected && this.d.touchpad && this.settings?.touchpad);
  }
  get permission() {
    const d = this.d;
    return {
      lightbar: !!(d?.connected && d.lightbar),
      trigger: !!(d?.connected && d.triggers),
      gyro: this.enabled,
      touchpad: !!(d?.connected && d.touchpad),
      speaker: !!(this.hub?.mic && d?.connected && d.speaker)
    };
  }
  set(s) {
    this.settings = s;
    this.check();
  }
  update = () => {
    this.check();
    this.onChange();
  };
  stop = () => {
    this.allowed = false;
    this.release();
  };
  resume = () => {
    this.allowed = true;
    this.last = 0;
  };
  visible = () => {
    if (document.hidden) this.stop();
    else this.resume();
  };
  offTrigger() {
    if (this.L || this.R) safely(() => this.device?.trigger?.("both", null));
    this.L = this.R = void 0;
  }
  offTint() {
    if (this.tint) safely(() => this.device?.light?.(null));
    this.tint = void 0;
  }
  check() {
    if (this.device !== this.d) {
      this.offTrigger();
      this.offTint();
      this.device = this.d;
      this.holder = -1;
      this.calibrated = false;
    }
    const flags2 = this.permission, s = this.settings;
    if (!flags2.lightbar || !s?.lightbar) this.offTint();
    if (!flags2.trigger || !s?.trigger) this.offTrigger();
    if (!this.motion) {
      this.steer = 0;
      this.calibrated = false;
    }
    if (!this.touch) this.fingers.clear();
    if (!s?.vibration) this.silence();
  }
  padId() {
    const a = this.input.pads.filter((p) => !!p?.connected);
    return (a.find((p) => /dualsense|054c|wireless controller/i.test(p.id)) || a[0])?.index ?? -1;
  }
  gravity() {
    const a = this.d.accel;
    const x = read(a?.x), y = read(a?.y), z = read(a?.z);
    const g = Math.hypot(x, y, z);
    return g > 0.75 && g < 1.22 && Math.hypot(x, y) > 0.42 ? Math.atan2(x, y) * degrees : NaN;
  }
  recenter = () => {
    if (!this.motion) return;
    const g = this.gravity();
    this.zero = Number.isFinite(g) ? g : this.roll;
    this.roll = this.zero;
    this.steer = 0;
    this.calibrated = true;
    this.last = performance.now();
  };
  sample(now) {
    if (this.input.xr?.live) return;
    for (const [id2, h] of this.held) if (!this.input.pads[id2]?.connected) {
      safely(() => h.pad.vibrationActuator?.reset?.());
      this.held.delete(id2);
    }
    if (!this.settings || !this.allowed || this.input.disabled) return;
    if (!this.input.drive || !this.d?.connected) {
      if (this.tint || this.L || this.R) this.release();
      this.steer = 0;
      this.last = 0;
      this.fingers.clear();
      return;
    }
    this.check();
    const id = this.padId();
    if (this.holder !== id) {
      this.release();
      this.holder = id;
    }
    if (id < 0 || this.input.seats.length && !this.input.seats.includes(id)) return;
    const dt = this.last ? clamp((now - this.last) / 1e3, 0, 0.096) : 0;
    this.last = now;
    if (this.motion && (this.input.owner() === id || this.input.seats.includes(id))) {
      const rate2 = read(this.d.gyro?.z);
      const gravity = this.gravity();
      if (!this.calibrated) {
        this.roll = Number.isFinite(gravity) ? gravity : this.zero;
        this.calibrated = true;
      }
      this.roll = clamp(this.roll + dt * rate2, -174, 174);
      if (Number.isFinite(gravity)) this.roll = lerp(this.roll, gravity, 1 - Math.exp(-dt * 1.34));
      const delta = this.zero - this.roll;
      this.steer = clamp(Math.sign(delta) * Math.max(0, Math.abs(delta) - 0.84) * this.settings.sensitivity / 34, -1, 1);
    } else this.steer = 0;
    if (this.touch) {
      const touches = this.d.touches;
      const seen = /* @__PURE__ */ new Set();
      for (const f of (touches || []).slice(0, 2)) {
        if (![f.x, f.y, f.id].every(Number.isFinite)) continue;
        seen.add(f.id);
        const a = this.fingers.get(f.id);
        if (!a) {
          this.fingers.set(f.id, { x: f.x, y: f.y, time: now, travel: 0, acted: this.input.use("pad") });
          this.input.used = id;
        } else {
          a.travel = Math.max(a.travel, Math.hypot(f.x - a.x, f.y - a.y));
          if (!a.acted && a.travel > 0.291) {
            a.acted = true;
            if (!this.input.use("pad")) this.input.act("camera", id);
          }
        }
      }
      for (const [k, a] of this.fingers) if (!seen.has(k)) {
        if (!a.acted && a.travel < 0.089 && now - a.time < 357 && !this.input.use("pad")) this.input.act("hud", id);
        this.fingers.delete(k);
      }
    }
  }
  extra(id) {
    return this.holder === id && this.motion ? this.steer : 0;
  }
  rear(p) {
    return !!(p?.connected && p.index === this.holder && this.touch && p.buttons[17]?.pressed);
  }
  pulse(id, priority, params) {
    if (!this.allowed || !this.settings?.vibration || !this.input.drive || this.input.disabled) return;
    const pad = this.input.pads[id], now = performance.now(), prior = this.held.get(id);
    if (!pad?.connected || !pad.vibrationActuator?.playEffect || prior && prior.end > now && prior.priority >= priority) return;
    this.held.set(id, { pad, end: now + params.duration, priority });
    safely(() => pad.vibrationActuator.playEffect("dual-rumble", params));
  }
  event(e2, seat2 = 0) {
    const id = this.input.owner(seat2);
    if (id === "touch1" && !this.input.seats.length && (e2.kind === "contact" || e2.kind === "rail")) this.buzz(e2.value);
    if (typeof id !== "number") return;
    if (e2.kind === "shift") this.pulse(id, 2, { duration: 55, strongMagnitude: 0.136, weakMagnitude: 0.44 });
    if (e2.kind === "kerb") this.pulse(id, 1, { duration: 67, strongMagnitude: 0.27, weakMagnitude: 0.669 });
    if (e2.kind === "contact" || e2.kind === "rail") this.pulse(id, 4, { duration: 147, strongMagnitude: clamp(0.24 + e2.value * 0.083), weakMagnitude: 0.26 });
  }
  /** A phone in the hands is felt as a pad is, where the browser can (Android). */
  buzz(value) {
    const now = performance.now();
    if (!this.allowed || !this.settings?.vibration || !this.input.drive || this.input.disabled || value < 1 || now < this.buzzed) return;
    this.buzzed = now + 240;
    safely(() => navigator.vibrate?.(Math.round(clamp(16 + value * 7, 16, 60))));
  }
  buzzed = 0;
  frame(c, seat2 = 0) {
    if (!this.allowed || this.input.disabled || !this.input.drive || !this.settings) return;
    const id = this.input.owner(seat2);
    if (typeof id !== "number") {
      if (!this.input.seats.length && (this.tint || this.L || this.R)) this.release();
      return;
    }
    if (c.limiter > 3e-3) {
      if (!this.limit.has(id)) this.pulse(id, 3, { duration: 79, strongMagnitude: 0.213, weakMagnitude: 0.614 });
      this.limit.add(id);
    } else this.limit.delete(id);
    const d = this.d, s = this.settings;
    if (id !== this.holder || !d?.connected || !this.input.pads[id]?.connected) return;
    if (s.lightbar && d.lightbar) {
      const tint2 = c.service.state !== "out" ? "#2B81FD" : c.rpm / c.data.red > 0.922 ? "#DA412B" : c.entry.color;
      if (this.tint !== tint2) {
        this.tint = tint2;
        safely(() => d.light(tint2));
      }
    } else this.offTint();
    if (s.trigger && d.triggers) {
      const l = c.abs > 0.069 ? abs : left, r = c.tc > 0.12 || c.gas > 0.34 && c.slip > 0.22 ? slip : right;
      if (this.L !== l) {
        this.L = l;
        safely(() => d.trigger("left", { ...l }));
      }
      if (this.R !== r) {
        this.R = r;
        safely(() => d.trigger("right", { ...r }));
      }
    } else this.offTrigger();
  }
  silence() {
    for (const h of this.held.values()) safely(() => h.pad.vibrationActuator?.reset?.());
    this.held.clear();
    this.limit.clear();
  }
  release() {
    this.offTrigger();
    this.offTint();
    this.silence();
    this.fingers.clear();
    this.last = 0;
    this.steer = 0;
  }
  dispose() {
    this.release();
    this.allowed = false;
    this.hub?.removeEventListener?.("change", this.update);
    removeEventListener("blur", this.stop);
    removeEventListener("focus", this.resume);
    document.removeEventListener("visibilitychange", this.visible);
  }
};


// src/platform/input.ts
var el = (id) => document.getElementById(id);
var { t, lang, dir } = window.L;
var glyph = (code2) => window.L.control(code2);
var bound = /^(Arrow(Up|Down|Right|Left)|Key[A-Z]|Digit[0-9]|NumpadEnter|Enter|Escape|Space|ShiftRight|Backspace|End|Comma|Period|Slash|Tab|PageUp|PageDown|Home)$/;
var Presses = class {
  constructor(seats) {
    this.seats = seats;
  }
  seats;
  queues = /* @__PURE__ */ new Map();
  set(id, n) {
    const owners = this.seats(), slot3 = owners.length ? id : "solo";
    // Alone, the right half of the keyboard shifts and calls the pits too, as it steers.
    if (owners.length ? !owners.includes(id) : id === "touch2") return;
    let q2 = this.queues.get(slot3);
    if (!q2) {
      q2 = [];
      this.queues.set(slot3, q2);
    }
    if (q2.length < 8) q2.push({ from: id, value: n });
  }
  read(id, consume) {
    const slot3 = this.seats().length ? id : "solo";
    const q2 = this.queues.get(slot3);
    if (!q2) return 0;
    const result = q2[0].value;
    if (consume) {
      q2.shift();
      if (!q2.length) this.queues.delete(slot3);
    }
    return result;
  }
  clear() {
    this.queues.clear();
  }
  delete(id) {
    this.queues.delete(id);
    const q2 = this.queues.get("solo")?.filter((e2) => e2.from !== id);
    if (q2?.length) this.queues.set("solo", q2);
    else this.queues.delete("solo");
  }
};
// Solo wheel input. Use only axes and buttons already visible to the browser.
// Each endpoint is relative to rest, so an inverted pedal and two directions of
// a shared pedal axis use the same math. No stick curve or vendor assumptions.
class WheelProfiles {
  key = "grand-tour-de-torque:wheel:" + location.pathname;
  profiles = new Map();
  raw = [];
  constructor(input) {
    this.input = input;
    try {
      const saved = JSON.parse(localStorage.getItem(this.key));
      if (Array.isArray(saved)) for (const [id, profile] of saved) {
        if (typeof id === "string" && this.valid(profile)) this.profiles.set(id, profile);
      }
    } catch {}
  }
  id(p) {
    return JSON.stringify([p.id, p.mapping, p.axes.length, p.buttons.length]);
  }
  valid(q) {
    return q && [q.turn, q.gas, q.brake].every(a => a && Number.isInteger(a.axis) && a.axis >= 0 &&
      Number.isFinite(a.rest) && Number.isFinite(a.end) && Math.abs(a.end - a.rest) > .2) &&
      Number.isFinite(q.left) && (q.left - q.turn.rest) * (q.turn.end - q.turn.rest) < 0 &&
      q.steerZone >= 0 && q.steerZone <= .25 && q.pedalZone >= 0 && q.pedalZone <= .25;
  }
  value(p, a, zone, end = a.end) {
    const raw = a.button ? p.buttons[a.axis]?.value : p.axes[a.axis];
    if (!Number.isFinite(raw)) return 0;
    return clamp(((raw - a.rest) / (end - a.rest) - zone) / (1 - zone));
  }
  read(p, q) {
    return {
      steer: this.value(p, q.turn, q.steerZone) - this.value(p, q.turn, q.steerZone, q.left),
      gas: this.value(p, q.gas, q.pedalZone),
      brake: this.value(p, q.brake, q.pedalZone),
      up: !!p.buttons[q.up]?.pressed,
      down: !!p.buttons[q.down]?.pressed
    };
  }
  scan(raw, last) {
    this.raw = raw;
    const ui = this.menu?.name === "wheel";
    if (ui) this.monitor();
    if (!this.profiles.size && !ui) return raw;
    return raw.map(p => {
      if (!p?.connected) return p;
      if (ui && this.teaching && this.selected === p.index) return null;
      const id = this.id(p), q = this.profiles.get(id);
      if (!q) return p;
      const w = this.read(p, q);
      // Require neutral on attach or reconnect, including a held pedal.
      if (last[p.index]?.wheel !== id) this.input.swallowed.add(p.index);
      const buttons = Array.from({length:16}, (_, i) => {
        const pressed = (this.input.drive || this.input.immersive) && (i === 0 && w.up || i === 2 && w.down);
        return {pressed, value:i === 7 ? w.gas : i === 6 ? w.brake : Number(pressed)};
      });
      return {id:p.id, index:p.index, connected:true, wheel:id, axes:[w.steer,0,0,0], buttons};
    });
  }
  store(profile) {
    const id = this.id(this.raw[this.selected]);
    if (profile) this.profiles.set(id, structuredClone(profile));
    else this.profiles.delete(id);
    try {
      localStorage.setItem(this.key, JSON.stringify([...this.profiles]));
      notice(t(profile ? "menu.saved" : "menu.reset"), 3);
    } catch {
      notice(t("setting.storage"), 5);
    }
    this.open(this.menu, this.back);
  }
  get label() { return t("wheel.title"); }
  get devices() { return this.raw.filter(p => p?.connected && p.axes.length && p.mapping !== "xr-standard"); }
  open(menu, back) {
    this.menu = menu;
    this.back = back;
    this.teaching = false;
    const all = this.devices;
    const p = all.find(p => p.index === this.selected) || all[0];
    this.selected = p?.index;
    this.device = p && this.id(p);
    const q = this.draft = p && structuredClone(this.profiles.get(this.device));
    const choose = () => this.open(menu, back);
    const help = t("wheel.press");
    const choices = [button("back", back)];
    if (p) {
      const select = cycle("wheelDevice", t("menu.controller"), all.map(d => d.index), () => this.selected,
        index => { this.selected = index; choose(); }, index => "#" + (index + 1), help);
      choices.unshift(select, button("calibrate", () => this.teach(0), t("wheel.calibrate"), t("wheel.use")));
      if (q) choices.splice(2, 0, ...this.tuning(q), button("clearWheel", () => this.store(null), t("menu.reset")));
    } else choices.unshift(button("retry", choose, t("boot.retry"), help));
    this.panel(choices, back, p?.id || help, p ? 1 : 0);
  }
  panel(choices, back, caption, defaultIndex = 0) {
    this.menu.open({name:"wheel", title:this.label, sub:"Gamepad API", choices, back, defaultIndex, custom:body => {
      const panel = card(body, caption, t("menu.controls"));
      this.axes = div(panel, "cardCopy");
      this.preview = div(panel, "cardCopy");
      this.buttons = div(panel, "cardCopy");
      this.message = div(panel, "cardCopy");
    }});
    this.updated = 0;
    this.monitor();
  }
  monitor() {
    const now = performance.now();
    if (now < this.updated) return;
    this.updated = now + 70;
    const p = this.raw[this.selected];
    if (!this.device) {
      if (this.devices.length) this.open(this.menu, this.back);
      return;
    }
    if (!p?.connected || this.id(p) !== this.device) {
      this.open(this.menu, this.back);
      return;
    }
    this.axes.textContent = Array.from(p.axes, (v,i) => "A" + i + " " + v.toFixed(2)).join("   ·   ");
    this.buttons.textContent = Array.from(p.buttons, (b,i) => b.pressed ? "B" + i : "").filter(Boolean).join("  ");
    if (!this.valid(this.draft)) return;
    const w = this.read(p, this.draft);
    this.preview.textContent = ["steer", "gas", "brake"].map(k => t("control." + k) + " " + Math.round(w[k] * 100) + "%").join("  ·  ");
    if (w.up || w.down) this.preview.textContent += "  " + t(w.up ? "control.up" : "control.down");
  }
  tuning(q) {
    const dead = (key, name) => slider(key, name, 0, .25, .01, () => q[key], n => q[key] = n, "%", .03);
    return [dead("steerZone", t("wheel.steerzone")),
      dead("pedalZone", t("wheel.pedalzone")),
      button("saveWheel", () => {
        const p = this.raw[this.selected];
        if (p?.connected && this.id(p) === this.device) this.store(q);
      }, t("menu.save"), t("wheel.check"))];
  }
  teach(step) {
    this.teaching = true;
    const back = () => this.open(this.menu, this.back);
    const stages = [1, 2, 3, 4, 5, 6, 7].map((n) => t("wheel.step" + n));
    if (!step) this.draft = {steerZone:.03, pedalZone:.03};
    if (step === stages.length) return this.panel([...this.tuning(this.draft), button("cancel", back)], back, this.raw[this.selected].id, 2);
    const capture = () => {
      const p = this.raw[this.selected], q = this.draft;
      if (!p?.connected || this.id(p) !== this.device) return back();
      const invalid = () => this.message.textContent = t("wheel.invalid");
      const values = [...p.axes, ...p.buttons.map(b => b.value)];
      if (!step) this.rest = values;
      else if (step <= 4) {
        const n = p.axes.length;
        let best = .2, pick = -1;
        for (let i = 0; i < (step < 3 ? n : values.length); i++) {
          if (step >= 3 && i === q.turn.axis) continue;
          const delta = Math.abs(values[i] - this.rest[i]);
          if (delta > best) { best = delta; pick = i; }
        }
        if (pick < 0) return invalid();
        const signal = {axis:pick < n ? pick : pick - n, rest:this.rest[pick], end:values[pick], button:pick >= n};
        if (step === 1) { q.turn = signal; q.left = signal.end; }
        if (step === 2) {
          if (pick !== q.turn.axis || (signal.end - signal.rest) * (q.left - signal.rest) >= 0) return invalid();
          q.turn = signal;
        }
        if (step === 3) q.gas = signal;
        if (step === 4) {
          if (q.gas.button === signal.button && q.gas.axis === signal.axis &&
              (signal.end - signal.rest) * (q.gas.end - q.gas.rest) >= 0) return invalid();
          q.brake = signal;
        }
      } else {
        const i = p.buttons.findIndex((b,j) => b.pressed && !this.rest[p.axes.length+j]);
        if (i < 0 || i === q.up || [q.gas,q.brake].some(a => a.button && a.axis === i)) return invalid();
        q[step === 5 ? "up" : "down"] = i;
      }
      this.teach(step + 1);
    };
    this.panel([button("capture", capture, t("menu.confirm"), stages[step]),
      ...step >= 5 ? [button("skip", () => this.teach(step + 1), t("wheel.skip"))] : [],
      button("cancel", back)], back, step + 1 + " / 7");
  }
}


var Controls = class {
  device = matchMedia("(pointer:coarse)").matches ? "touch" : "keys";
  keys = /* @__PURE__ */ new Set();
  seats = [];
  pads = [];
  edges = /* @__PURE__ */ new Map();
  wheels = window.AIHub.active ? null : new WheelProfiles(this);
  used = 0;
  extras = new PadEffects(this);
  reserved = /* @__PURE__ */ new Set();
  lastUnlock = -Infinity;
  swallowed = /* @__PURE__ */ new Set();
  repeat = /* @__PURE__ */ new Map();
  /** What a pad's buttons are called: as the player chose (true for Xbox), or else as that pad has them. */
  labels = null;
  get xbox() {
    const id = typeof this.speaking === "number" ? this.speaking : this.used;
    return this.labels ?? /x-?box|xinput|045e/i.test(this.pads[id]?.id || "");
  }
  /** Which player a line is for, in split screen: it names the buttons in that one's hands, whoever pressed one last. */
  speaking = null;
  sayTo(id, line) {
    this.speaking = id;
    try {
      return t(line);
    } finally {
      this.speaking = null;
    }
  }
  repeatStart(k, action, id = -1) {
    if (!this.drive && ["up", "down", "left", "right"].includes(action)) this.repeat.set(k, { action, next: performance.now() + 407, id });
  }
  disabled = false;
  auto = true;
  drive = false;
  inputAt = 0;
  lookX = 0;
  lookY = 0;
  act = () => {
  };
  activity = () => false;
  change = () => {
  };
  cancelGesture = () => {
  };
  unlock = () => {
  };
  touch = [0, 1].map(() => ({ input: neutral(), engaged: false, lift: false, rear: false }));
  // Changing the last-used device in solo play changes the prompts.
  // It must not revoke a press between two simulation steps.
  shifts = new Presses(() => this.seats);
  pitPress = new Presses(() => this.seats);
  constructor() {
    // Keys go by their place. What's printed on them there differs: a French W is where others have a Z.
    let layout;
    try {
      navigator.keyboard?.getLayoutMap?.().then((map) => {
        layout = map;
        this.change();
      }).catch(() => {});
    } catch {}
    const cap = (c) => {
      const k = layout?.get("Key" + c);
      return k && /^[a-z]$/i.test(k) ? k.toUpperCase() : c;
    };
    window.L.control = (action) => {
      const keys = { ok: t("key.enter"), back: t("key.esc"), gas: cap("W"), brake: cap("S"), steer: cap("A") + "/" + cap("D"), hand: t("key.space"), camera: cap("C"), rear: cap("B"), pit: cap("P"), diagnostics: cap("V"), again: t("key.backspace"), compound: "1 / 2 / 3", hud: cap("H"), reset: cap("R"), prev: cap("Q"), next: cap("E"), look: t("key.drag"), pause: t("key.esc"), up: cap("E"), down: cap("Q"), zoom: t("key.wheel") };
      const pad = { ok: "✕", back: "○", gas: "R2", brake: "L2", steer: t("key.left"), hand: "○", camera: "△", rear: "R1", pit: "L1", diagnostics: "R3", again: t("key.dright"), compound: t("key.leftright"), hud: t("key.up"), reset: t("key.down"), prev: "L1", next: "R1", look: t("key.right"), pause: t("key.options"), up: "✕", down: "□", zoom: "L2 / R2" };
      if (this.xbox) Object.assign(pad, { ok: "A", back: "B", gas: "RT", brake: "LT", hand: "B", camera: "Y", rear: "RB", pit: "LB", diagnostics: "RS", prev: "LB", next: "RB", pause: t("key.menu"), up: "A", down: "X", zoom: "LT / RT" });
      const touch = { ok: t("key.tap"), back: t("menu.back"), gas: t(this.auto ? "hud.steer" : "hud.throttle"), look: t("key.drag"), up: "＋", down: "−", brake: t("hud.brake"), steer: t("hud.steer"), hand: t("hud.hand"), camera: t("hud.camera"), pit: t("hud.pit"), again: t("menu.restartlap"), compound: t("hud.choosepit"), reset: t("hud.reset"), pause: t("menu.pause") };
      keys.topic = pad.topic = "← →";
      keys.scroll = pad.scroll = "↑ ↓";
      keys.read = t("key.page");
      pad.read = pad.look;
      keys.restore = keys.reset;
      pad.restore = pad.down;
      touch.restore = t("menu.reset");
      // With a headset on, the hands' own buttons.
      if (this.xr?.met && this.xr.driving) {
        const hands = { ok: "A", back: "B", gas: t("vr.righttrigger"), brake: t("vr.lefttrigger"), steer: t("vr.wheel") + " / " + t("key.left"), hand: "A", pit: "X", reset: "Y", pause: "B", up: t("key.right") + " ↑", down: t("key.right") + " ↓", compound: t("key.right") + " ↔", camera: t("vr.recenter"), again: "B", hud: "VR" };
        if (hands[action]) return hands[action];
      }
      const fixed = {
        drive1: ["W", "A", "S", "D"].map(cap).join(" "),
        drive2: t("key.arrow"),
        hand1: keys.hand,
        hand2: t("key.rshift"),
        reset1: keys.reset,
        reset2: t("key.backspace"),
        padConfirm: pad.ok,
        padStick: pad.steer,
        padGas: pad.gas,
        padBrake: pad.brake,
        touchSteer: touch.steer,
        touchLift: t("hud.lift"),
        touchBrake: touch.brake,
        touchGas: touch.gas
      };
      const id = this.speaking;
      if (id === "keys2" && fixed[action + "2"]) return fixed[action + "2"];
      // Of a steering wheel only the pedals and the two paddles are known. The rest is on the keyboard.
      const wheel = this.device === "pad" && this.pads[this.used]?.wheel;
      const device = id === null ? wheel ? "keys" : this.device : typeof id === "number" ? this.pads[id]?.wheel ? "keys" : "pad" : /^touch/.test(id) ? "touch" : "keys";
      return fixed[action] || (device === "pad" ? pad : device === "touch" ? touch : keys)[action] || keys[action] || action;
    };
    addEventListener("keydown", (e2) => {
      const k = this.code(e2);
      if (this.disabled || e2.ctrlKey || e2.metaKey || e2.altKey) return;
      if (!bound.test(k)) {
        if (!e2.repeat) this.activity();
        return;
      }
      e2.preventDefault();
      if (e2.repeat) return;
      if (this.xr?.live) {
        if (k === "KeyM" || k === "Escape") return this.act("pause");
        this.xr.rest();
      }
      this.unlock();
      if (this.use("keys")) return;
      this.keys.add(k);
      if (this.immersive && (k === "KeyM" || k === "Backspace" && !this.drive)) {
        this.act(k === "KeyM" ? "pause" : "back");
        return;
      }
      const a = { Enter: "ok", NumpadEnter: "ok", Escape: "back", KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyD: "right", ArrowRight: "right", KeyA: "left", ArrowLeft: "left", KeyQ: "prev", KeyE: "next", PageUp: "prev", PageDown: "next", KeyC: "camera", KeyH: "hud", KeyP: "pit", End: "camera", KeyR: "menu", Tab: e2.shiftKey ? "up" : "down" };
      if (this.drive) {
        if (k === "KeyV") {
          this.act("diagnostics");
          return;
        }
        if (k === "Backspace" && !this.seats.length) this.act("again");
        if (k === "KeyQ" || k === "KeyE") this.shifts.set("keys1", k === "KeyE" ? 1 : -1);
        if (k === "Comma" || k === "Period") this.shifts.set("keys2", k === "Period" ? 1 : -1);
        if (/^Digit[123]$/.test(k)) this.pitPress.set("keys1", 1 + Number(k.slice(5)));
        if (k === "KeyP" || k === "Slash") this.pitPress.set(k === "Slash" ? "keys2" : "keys1", 1);
        if (!["Escape", "KeyC", "KeyH", "End", "Enter", "Space", "KeyR"].includes(k)) return;
      }
      if (!this.drive && (k === "Space" || k === "ShiftRight")) this.act(k === "Space" ? "joinkey" : "joinkey2", -1, k, e2.isTrusted);
      if (a[k]) {
        this.repeatStart(k, a[k]);
        this.act(a[k], -1, k, e2.isTrusted);
      }
    });
    addEventListener("keyup", (e2) => {
      // A Mac doesn't say when a key is let go of while ⌘ is down.
      if (e2.key === "Meta") {
        this.keys.clear();
        this.repeat.clear();
      }
      // The game has answered already: the button under the focus shouldn't as well.
      if (e2.code === "Space" && !this.disabled) e2.preventDefault();
      this.keys.delete(this.code(e2));
      this.repeat.delete(this.code(e2));
    });
    // A phone's own pen is one more finger. A desk's is a mouse.
    const finger = (e2) => e2.pointerType === "touch" || e2.pointerType === "pen" && matchMedia("(pointer:coarse)").matches;
    addEventListener("pointerdown", (e2) => {
      if (this.disabled) return;
      if (this.xr?.live) {
        if (e2.button === 2) this.act("pause");
        return;
      }
      this.unlock();
      if (this.use(finger(e2) ? "touch" : "keys")) {
        e2.preventDefault();
        e2.stopImmediatePropagation();
        return;
      }
      if (e2.button === 2) this.act("back");
      if (this.immersive && !this.drive && e2.button === 0 && e2.pointerType === "mouse") this.act("ok");
    }, true);
    // Browsers let a page start its sound when a finger lifts, not when it lands.
    for (const name of ["pointerup", "touchend", "click"]) addEventListener(name, () => {
      if (!this.disabled && !this.xr?.live) this.unlock();
    }, { capture: true, passive: true });
    addEventListener("pointermove", (e2) => {
      // Nobody drives with the mouse: a nudge of the desk mustn't take the car from the pad.
      if (this.disabled || finger(e2) || this.drive && this.device === "pad" || !e2.movementX && !e2.movementY) return;
      if (this.use("keys")) e2.stopImmediatePropagation();
    }, true);
    addEventListener("touchmove", (e2) => {
      if (!this.disabled && !this.drive && e2.changedTouches.length && this.activity()) e2.stopImmediatePropagation();
    }, { capture: true, passive: true });
    addEventListener("contextmenu", (e2) => e2.preventDefault());
    addEventListener("wheel", (e2) => {
      if (this.disabled) return;
      if (this.xr?.live) return;
      if (this.immersive && !this.drive && e2.deltaY) {
        e2.preventDefault();
        if (performance.now() - (this.scrolled ?? 0) > 150) {
          this.scrolled = performance.now();
          this.act(e2.deltaY < 0 ? "up" : "down");
        }
        return;
      }
      if (this.use("keys")) {
        e2.preventDefault();
        e2.stopImmediatePropagation();
      }
    }, { capture: true, passive: false });
    addEventListener("blur", () => this.suppressHeld());
  }
  code(e2) {
    const k = e2.code || e2.key;
    return /^[a-z]$/i.test(k) ? "Key" + k.toUpperCase() : k;
  }
  use(d) {
    if (this.xr?.live) return true;
    this.inputAt = performance.now();
    if (this.device !== d) {
      if (!this.seats.length) this.cancelGesture();
      this.device = d;
      if (!this.seats.length && d !== "touch") {
        this.touch[0].engaged = this.touch[0].lift = this.touch[0].rear = false;
        this.touch[0].input = neutral();
      }
      this.change();
    }
    return this.activity();
  }
  suppressHeld() {
    for (const p of this.pads) if (p?.connected && (p.buttons.some((q2) => q2.pressed || q2.value > 0.04) || p.axes.some((a) => Math.abs(a) > 0.123))) this.swallowed.add(p.index);
    this.clear();
  }
  clear() {
    this.xr?.boundary();
    this.keys.clear();
    this.pitPress.clear();
    this.shifts.clear();
    this.repeat.clear();
    this.extras.release();
    this.lookX = this.lookY = 0;
    for (const s of this.touch) {
      s.input = neutral();
      s.engaged = s.lift = s.rear = false;
    }
  }
  axis(p, i = 0) {
    if (p.wheel) return [!i ? p.axes[0] : 0, 0];
    // Unknown layouts often park a pedal at +1. Only a standard pad's stick
    // can navigate a solo menu. Keep D-pad buttons and local seats available.
    if (this.wheels && !this.seats.length && p.mapping !== "standard") {
      const x = p.axes[0] || 0;
      return !i && this.drive ? [Math.sign(x) * clamp((Math.abs(x) - .12) / .88), 0] : [0, 0];
    }
    const x = p.axes[i] || 0, y = p.axes[i + 1] || 0, r = Math.hypot(x, y);
    const k = r < 0.12 ? 0 : Math.pow(clamp((r - 0.12) / 0.88), 1.4) / r;
    return [x * k, y * k];
  }
  poll() {
    if (this.disabled) return;
    let raw;
    try {
      raw = Array.from(navigator.getGamepads?.() || []);
    } catch {
      raw = [];
    }
    // Ignore any tracked controllers exposed alongside conventional pads.
    for (let i = 0; i < raw.length; i++) {
      const p = raw[i];
      try {
        if (p && (p.mapping === "xr-standard" || this.xr?.pair.some((h) => h.source?.gamepad === p))) raw[i] = null;
      } catch { raw[i] = null; }
    }
    this.pads = this.wheels ? this.wheels.scan(raw, this.pads) : raw;
    for (const id of this.edges.keys()) if (!this.pads[id]?.connected) {
      this.disconnect?.(id);
      this.edges.delete(id);
      this.reserved.delete(id);
      this.swallowed.delete(id);
      this.shifts.delete(id);
      this.pitPress.delete(id);
      if (!this.xr?.live && this.used === id && this.device === "pad" && !this.seats.length) {
        this.device = matchMedia("(pointer:coarse)").matches ? "touch" : "keys";
        this.change();
      }
    }
    for (const p of this.pads) {
      if (!p || !p.connected) continue;
      const [x, y] = this.axis(p), [a, b] = this.axis(p, 2);
      const now2 = new Set(p.buttons.flatMap((b2, i) => i !== 16 && b2.pressed ? [i] : []));
      if (now2.has(8) && now2.has(9)) this.reserved.add(p.index);
      if (!now2.has(9)) this.reserved.delete(p.index);
      if (now2.has(8) || this.reserved.has(p.index)) now2.delete(9);
      if (now2.has(17) && !this.extras.touch) now2.delete(17);
      if (!this.drive && !p.wheel) {
        if (y < -0.42) now2.add(12);
        if (y > 0.42) now2.add(13);
        if (x < -0.42) now2.add(14);
        if (x > 0.42) now2.add(15);
      }
      const known = this.edges.has(p.index);
      const last = this.edges.get(p.index) || /* @__PURE__ */ new Set();
      this.edges.set(p.index, now2);
      if (this.xr?.live && !p.wheel && known && now2.has(9) && !last.has(9)) {
        this.act("pause", p.index);
        continue;
      }
      if (this.immersive && !known && now2.size) this.swallowed.add(p.index);
      if (this.swallowed.has(p.index)) {
        // Worn sticks and triggers never quite come to rest.
        if (now2.size === 0 && Math.hypot(x, y) < 0.15 && Math.hypot(a, b) < 0.15 && (p.buttons[6]?.value || 0) < 0.15 && (p.buttons[7]?.value || 0) < 0.15) this.swallowed.delete(p.index);
        else continue;
      }
      if (p.wheel && !this.drive) continue;
      const changes = [...now2].filter((i) => !last.has(i) && i !== 8);
      if (this.xr?.live) {
        // Taken up in place of the controllers, not just lying there.
        if (!changes.length && Math.abs(x) + Math.abs(y) < 0.35 && !(p.buttons[6]?.value > 0.3 || p.buttons[7]?.value > 0.3)) continue;
        this.xr.rest();
      }
      // A conflicting chord is not a menu confirmation. Preserve platform shortcuts above.
      if (this.immersive && !this.drive && changes.length !== 1) continue;
      // A worn stick leans a little by itself. That doesn't take over from the keys or the touch screen.
      const idle = this.device === "pad" ? 0.018 : 0.15, slack = this.device === "pad" ? 0.04 : 0.15;
      if (!changes.length && Math.abs(x) + Math.abs(y) + Math.abs(a) + Math.abs(b) < idle && !(p.buttons[6]?.value > slack || p.buttons[7]?.value > slack)) continue;
      if (changes.length || performance.now() - this.lastUnlock > 825) {
        this.unlock();
        this.lastUnlock = performance.now();
      }
      this.used = p.index;
      if (this.use("pad")) {
        this.swallowed.add(p.index);
        continue;
      }
      for (const key2 of changes) {
        if (this.drive) {
          if (key2 === 0 || key2 === 2) {
            this.shifts.set(p.index, key2 === 0 ? 1 : -1);
            if (key2 === 0) this.act("gearup", p.index);
          }
          if (key2 === 4) this.pitPress.set(p.index, 1);
          if (key2 === 15 && !this.seats.length) this.act("again", p.index);
          if (key2 === 14 || key2 === 15) this.pitPress.set(p.index, key2 === 14 ? -1 : 5);
          if (key2 === 3) this.act("camera", p.index);
          if (key2 === 13) this.act("menu", p.index);
          if (key2 === 12) this.act("hud", p.index);
          if (key2 === 11) this.act("diagnostics", p.index);
          if (key2 === 9) this.act("pause", p.index);
        } else {
          const action = { 0: "ok", 1: "back", 3: "hud", 4: "prev", 5: "next", 9: "pause", 2: "menu", 12: "up", 13: "down", 14: "left", 15: "right" };
          if (action[key2]) {
            this.repeatStart(p.index + ":" + key2, action[key2], p.index);
            this.act(action[key2], p.index);
          }
        }
      }
    }
    const now = performance.now();
    for (const [k, r] of this.repeat) {
      if (this.drive || r.id >= 0 && !this.edges.get(r.id)?.has(+k.split(":")[1])) {
        this.repeat.delete(k);
        continue;
      }
      if (now >= r.next) {
        this.inputAt = now;
        r.next = now + 111;
        if (!this.activity()) this.act(r.action, r.id, k);
      }
    }
    this.extras.sample(now);
  }
  availablePad(id = this.used) {
    const p = this.pads[id];
    return p?.connected && !this.swallowed.has(id) ? p : null;
  }
  owner(i = 0) {
    if (this.xr?.live && !this.seats.length) return "xr";
    return this.seats[i] ?? (this.device === "touch" ? "touch1" : this.device === "pad" ? this.used : "keys1");
  }
  read(i = 0, consume = true) {
    const id = this.owner(i), k = (s) => this.keys.has(s) ? 1 : 0;
    const o = neutral();
    if (this.disabled || this.immersive && !this.drive) return o;
    if (id === "xr") return this.xr.read(o, consume);
    if (id === "touch1" || id === "touch2") {
      const s = this.touch[id === "touch1" ? 0 : 1];
      Object.assign(o, s.input);
      if (this.auto) o.gas = s.engaged && !s.lift && !o.hand && !o.brake ? 1 : 0;
    } else {
      const solo = !this.seats.length;
      if (typeof id === "number") {
        const p = this.availablePad(id);
        if (p) {
          o.steer = p.wheel ? p.axes[0] : clamp(this.axis(p)[0] + this.extras.extra(id), -1, 1);
          o.gas = p.buttons[7]?.value || 0;
          o.brake = p.buttons[6]?.value || 0;
          o.hand = !!p.buttons[1]?.pressed;
          o.reset = !!p.buttons[13]?.pressed;
        }
      }
      // What a wheel hasn't got is on the keyboard, unless somebody else drives with that.
      const first = id === "keys1" || solo || !!this.pads[id]?.wheel && !this.seats.includes("keys1"), second = id === "keys2" || solo;
      if (first || second) {
        const turn = (first ? k("KeyD") - k("KeyA") : 0) + (second ? k("ArrowRight") - k("ArrowLeft") : 0);
        if (turn) o.steer = clamp(turn, -1, 1);
        if (first) {
          o.gas = Math.max(o.gas, k("KeyW"));
          o.brake = Math.max(o.brake, k("KeyS"));
          o.hand ||= !!k("Space");
          o.reset ||= !!k("KeyR");
        }
        if (second) {
          o.gas = Math.max(o.gas, k("ArrowUp"));
          o.brake = Math.max(o.brake, k("ArrowDown"));
          o.hand ||= !!k("ShiftRight");
          o.reset ||= !!k("Backspace");
        }
      }
    }
    o.shift = this.shifts.read(id, consume);
    o.pit = this.pitPress.read(id, consume);
    return o;
  }
};


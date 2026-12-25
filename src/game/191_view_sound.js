// src/view/sound.ts
var fx = ["ui_confirm", "ui_countdown", "ui_go", "ui_purchase", "amb_rain", "amb_ocean", "crowd_cheer", "thud", "metal_clang", "ui_move", "ui_back", "ui_pause", "ui_error", "ui_success", "ui_warning"];
// What a phone makes ready: the sounds that have to come on time. It makes the others when they're first asked for.
var fxFirst = ["ui_confirm", "ui_move", "ui_back", "ui_countdown", "ui_go", "thud", "metal_clang", "ui_warning", "ui_pause", "amb_ocean", "amb_rain"];
// How many versions of a sound there are. These are plain tones, or heard once in a race: more would sound the same.
var fxTakes = { ui_confirm: 1, ui_countdown: 1, ui_go: 1, ui_purchase: 1, ui_back: 1, ui_pause: 1, ui_error: 1, ui_success: 1, ui_warning: 1, crowd_cheer: 2 };
// The drums of the garage's tune always play at 0.55. Written into the tune, there's one recording to keep instead of two.
var loungeTune = (() => {
  const tune = structuredClone(gameScores["pit-lane"]);
  for (const part of tune.layers.groove) tune.parts[part].gain = (tune.parts[part].gain ?? 0) + 20 * Math.log10(0.55);
  tune.master.lufs -= 0.19;
  delete tune.layers;
  return tune;
})();
function mixOutput(ctx) {
  const input = ctx.createGain(), shape = ctx.createWaveShaper();
  input.gain.value = 0.25;
  const curve = new Float32Array(32769);
  for (let i = 0; i < curve.length; i++) {
    const x = (i - 16384) / 4096;
    curve[i] = Math.abs(x) <= 0.672 ? x : Math.sign(x) * (0.672 + 0.239 * Math.tanh((Math.abs(x) - 0.672) / 0.239));
  }
  shape.curve = curve;
  shape.oversample = "2x";
  input.connect(shape);
  return { input, shape };
}
var Sound = class {
  constructor(settings, online = false) {
    this.settings = settings;
    this.online = online;
  }
  settings;
  online;
  player;
  ctx;
  song = null;
  motors = /* @__PURE__ */ new Map();
  listener;
  wanted = "garage";
  active = false;
  ended = false;
  paused = false;
  layer = false;
  seq = 0;
  saying = null;
  beds = {};
  settled = false;
  composed = false;
  asleep = false;
  speaker;
  generation = 0;
  source;
  output;
  connecting = false;
  tried = false;
  async init() {
    const hub = window.AIHubSettings;
    try {
      const library = window.MyGameAudio ?? await window.__torqueSound;
      if (this.ended) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      try {
        this.ctx = new AC({ sampleRate: 44100, latencyHint: "interactive" });
      } catch {
        this.ctx = new AC();
      }
      const { input, shape } = mixOutput(this.ctx);
      const player = this.player = library.createPlayer({
        context: this.ctx,
        // Each tune renders entirely on a worker. Avoid mixing stems on a driving frame.
        workers: globalThis.__matrixLite || this.online ? 1 : 2,
        buses: { music: input, sfx: input, voice: input },
        cache: this.online || globalThis.__matrixLite ? false : "grand-tour-de-torque:v2"
      });
      for (const [name2, takes] of Object.entries(fxTakes)) player.define(name2, { ...library.SOUNDS[name2], takes });
      shape.connect(player.bus("master"));
      this.apply();
      hub?.addEventListener?.("change", this.apply);
      document.addEventListener("visibilitychange", this.away);
      // Prioritize the race. A smaller device only needs the lounge track
      // if the driver actually visits the menus. Neither delays the grid.
      const settle = () => {
        this.settled = true;
        this.compose();
        player.preload(globalThis.__matrixLite ? fxFirst : fx).catch(() => {});
      };
      // On a phone the tune is written while the menu shows: until then its processor is putting the race together.
      if (globalThis.__matrixLite && !this.online && document.body.dataset.ready !== "true") {
        const begin = (e2) => {
          if (e2.detail !== "loaded") return;
          window.removeEventListener("52in1:activity", begin);
          if (!this.ended) settle();
        };
        window.addEventListener("52in1:activity", begin);
      } else settle();
      try {
        // The first cache kept the garage's tune in two parts.
        if (!this.online && !globalThis.__matrixLite) indexedDB.deleteDatabase("grand-tour-de-torque:v1:my-game-audio");
      } catch {
      }
      // Whoever has touched the page while it loaded hears the countdown.
      if (this.online && navigator.userActivation?.hasBeenActive) this.unlock();
    } catch {
      this.player?.dispose();
      this.player = null;
      this.ctx?.close().catch(() => {
      });
    }
  }
  get musical() {
    return this.settings.music * (window.AIHubSettings?.music ?? 1) > 0;
  }
  /** The tunes are made for whoever has the music on, once the page has time for it. */
  compose() {
    if (!this.settled || this.composed || this.ended || !this.musical) return;
    this.composed = true;
    this.player.prepare(gameScores["night-run"]).then(() => this.late()).catch(() => {
      this.composed = false;
    });
    if (!this.online && !globalThis.__matrixLite) this.player.prepare(loungeTune).catch(() => {});
  }
  /** Nobody listens to a page that's put away. Not in a race with others: it goes on, and a silent page is slowed down. */
  away = () => {
    const { ctx } = this;
    if (this.ended) return;
    if (document.hidden) {
      if (this.online || globalThis.__torqueVR || ctx.state !== "running") return;
      this.asleep = true;
      ctx.suspend().catch(() => {});
    // A phone may have stopped it on its own, for a call or another app.
    } else if (this.asleep || this.active && ctx.state !== "running") {
      this.asleep = false;
      ctx.resume().catch(() => {});
    }
  };
  unlock = () => {
    const p = this.player;
    if (!p || this.ended) return;
    const state = this.ctx.state;
    if (state === "running") this.enable();
    else if (state !== "closed") {
      const resumed = state === "suspended" ? p.unlock() : this.ctx.resume();
      resumed.then(() => this.enable()).catch(() => {
      });
    }
  };
  enable() {
    if (this.ended || this.active || this.ctx.state !== "running") return;
    this.active = true;
    this.room();
    this.sink();
    // A pointer press can unlock sound just before its click chooses Drive.
    // Let the menu settle before starting an otherwise unused lounge render.
    if (this.wanted === "garage") setTimeout(() => this.switch(), 140);
    else this.switch();
  }
  sink() {
    const hub = window.AIHubSettings, d = hub?.dualsense;
    const permit = !!(this.active && !this.ended && hub?.mic && d?.connected && d?.speaker && this.settings.speaker);
    if (!permit || d !== this.source) {
      this.generation++;
      this.source = d;
      this.connecting = false;
      if (this.speaker) {
        try {
          this.player.bus("voice").disconnect(this.speaker);
          this.speaker.disconnect();
        } catch {
        }
        this.speaker = void 0;
        this.output = void 0;
      }
      this.tried = false;
      if (!permit) return;
    }
    if (this.connecting || this.tried || this.output || typeof d.openSpeaker !== "function") return;
    const generation = ++this.generation;
    this.connecting = this.tried = true;
    try {
      Promise.resolve(d.openSpeaker(this.ctx)).then((node) => {
        if (!node || generation !== this.generation || d !== window.AIHubSettings?.dualsense || this.ended || !hub.mic || !d.connected || !d.speaker || !this.settings.speaker) return;
        const gain = this.ctx.createGain();
        gain.gain.value = 0.74;
        gain.connect(node);
        this.player.bus("voice").connect(gain);
        this.speaker = gain;
        this.output = node;
      }).catch(() => {
      }).finally(() => {
        if (generation === this.generation) this.connecting = false;
      });
    } catch {
      this.connecting = false;
    }
  }
  apply = () => {
    if (!this.player || this.ended) return;
    const hub = window.AIHubSettings;
    this.player.volume("music", this.settings.music * (hub?.music ?? 1));
    this.player.volume("sfx", this.settings.effects * (hub?.effects ?? 1));
    this.player.volume("voice", this.settings.voice * (hub?.effects ?? 1));
    this.sink();
    this.compose();
    this.switch();
  };
  /** The race's tune is done after the race began: start it now. */
  late() {
    if (this.wanted !== "race" && this.wanted !== "rain" || this.player.cur) return;
    this.song = void 0;
    this.switch();
  }
  switch() {
    if (!this.active || this.ended) return;
    if (window.boot.drive && document.body.dataset.ready !== "true") return;
    const race = this.wanted === "rain" || this.wanted === "race";
    const song = this.wanted === "grid" || !this.musical ? null : race ? gameScores["night-run"] : loungeTune;
    // Rain and dry running share the same take. Never restart on a weather
    // threshold, or bring in a late render halfway through a lap.
    if (song === this.song) return;
    this.song = song;
    if (!song || !this.player.ready(song)) {
      // End the previous song even when a quick return from a replay
      // finds the lounge loop still rendering. Let only the menu stream in.
      this.player.stop({ fade: 0.3 });
      if (race) this.compose();
      if (!song || race) return;
    }
    const layers = race ? { push: this.layer ? 0.6 : 0 } : void 0;
    // The player's music() and stop() invalidate any prior pending start.
    this.player.music(song, { fade: 0.45, layers }).catch(() => {
      if (this.song === song && !this.ended) this.player.stop({ fade: 0.3 });
    });
  }
  /** A sound that goes on for as long as it's heard. */
  bed(name2, volume) {
    const old = this.beds[name2];
    if (volume < 1e-3) {
      old?.sound.stop(0.08);
      delete this.beds[name2];
    } else if (!old || Math.abs(volume - old.volume) > 5e-4) {
      const { sound } = this.beds[name2] = { volume, sound: old?.sound ?? this.player.sfx(name2, { volume: 0, loop: true }) };
      sound.set({ volume });
    }
  }
  room() {
    if (!this.active) return;
    this.bed("amb_rain", 0);
    this.bed("amb_ocean", this.paused ? 0 : this.wanted === "garage" ? 0.064 : this.wanted === "return" ? 0.027 : 0);
  }
  cue(name2) {
    const change = this.wanted !== name2;
    if (name2 !== "race" && name2 !== "rain") this.layer = false;
    this.wanted = name2;
    if (change && !this.motors.size) this.room();
    this.switch();
  }
  effect(name2, volume = 0.48, pan2 = 0, pitch2 = 1) {
    if (!this.active || this.ended || !this.player.volume("sfx")) return;
    return this.player.sfx(name2, { volume, pan: clamp(pan2, -1, 1), pitch: pitch2 });
  }
  async say(text2, teo = false, id = "") {
    if (!this.active || this.ended || !this.player.volume("voice")) return;
    const seq = ++this.seq;
    this.saying?.stop?.();
    try {
      const voice2 = phrase(text2, window.L.original(id), teo);
      if (!voice2) return;
      const spoken = await this.player.say(voice2.text, voice2.character, { seed: voice2.seed, emotion: "neutral", volume: 0.68, pan: -0.049 });
      if (seq !== this.seq || this.ended) spoken.stop();
      else this.saying = spoken;
    } catch {
    }
  }
  // Single-shot contacts use the same reference and stereo law as engines.
  contact(event2, actor, seats) {
    const { len, pan: pan2 } = placement(actor, seats, this.listener);
    if (len < 42) this.event(event2, len, pan2);
  }
  event(event2, dist = 0, pan2 = 0, rate2 = 1) {
    const k = clamp(1 / (1 + dist * 0.141));
    if (event2.kind === "contact") this.effect("thud", k * clamp(event2.value * 0.113, 0.16, 0.78), pan2, rate2);
    if (event2.kind === "rail") this.effect("metal_clang", k * clamp(event2.value * 0.091, 0.08, 0.7), pan2, rate2);
    if (event2.kind === "kerb") this.effect("thud", 0.14 * k, pan2, 0.539 * rate2);
    if (event2.kind === "cut" && dist < 1.5) this.effect("ui_warning", 0.214);
    if (event2.kind === "pulse") this.effect("ui_countdown", 0.54);
    if (event2.kind === "finish" && dist < 1.5) {
      this.effect("crowd_cheer", 0.49);
    }
  }
  pause(pause) {
    if (this.ended || this.paused === pause) return;
    this.paused = pause;
    this.player?.duck(pause, { depth: 0.23, fade: 0.11 });
    // Engines that nobody hears still cost a phone's battery, and a pause can be long.
    this.stopMotors();
    if (pause) {
      this.saying?.stop?.();
      this.seq++;
    }
  }
  update(w, seats, inside = false, rate2 = 1, shot) {
    // The countdown and parked VR grid have live engine sounds at tick zero.
    const target = this.wanted === "grid" && !w.tick ? "grid" : w.weather.rain > 0.115 ? "rain" : "race";
    if (this.wanted !== target) this.cue(target);
    if (!this.active || this.ended || this.paused || !w.cars.length) return;
    const humans = seats.map((i) => w.cars[i]).filter(Boolean);
    if (!humans.length) return;
    const me = humans[0], last = w.spec.laps > 1 && me.timing.lap >= w.spec.laps - 1;
    if (last !== this.layer) {
      this.layer = last;
      if (this.player.cur?.song === gameScores["night-run"]) this.player.layer("push", last ? 0.6 : 0, 0.65);
    }
    if (!this.player.volume("sfx")) {
      if (this.motors.size) this.stopMotors();
      return;
    }
    const interior = (c) => Array.isArray(inside) ? !!inside[humans.indexOf(c)] : inside;
    const eye = this.listener = shot ? listen(w, shot, this.listener) : void 0;
    const exposed = eye ? (1 - 0.92 * eye.cover) * 0.356 : humans.reduce((v, c) => v + (1 - 0.92 * shelter(w.track, c.s)) * (interior(c) ? 0.253 : 0.356), 0) / humans.length;
    this.bed("amb_rain", w.weather.rain * exposed);
    const speed = eye ? Math.hypot(eye.vx, eye.vz) : me.speed;
    this.bed("amb_ocean", 0.021 * clamp(1 - speed / 22) * clamp(1 - Math.abs(w.track.rel(eye?.s ?? me.s)) / 307));
    const sorted = w.cars.filter((c) => c.active && !c.ghost).map((c) => placement(c, humans, eye)).filter((a) => a.gain > 0).sort((a, b) => a.priority - b.priority).slice(0, 6);
    for (const [id, motor] of this.motors) if (!sorted.some((a) => a.c.entry.id === id)) {
      motor.stop();
      this.motors.delete(id);
    }
    // Leave space for the beat under acceleration. Only reduce the two
    // sustained engine tones, preserving tire, shift, pit and radio cues.
    const engineGain = this.player.cur?.song === gameScores["night-run"]
      ? 1 - 0.5 * clamp(this.player.volume("music") * 10) : 1;
    for (const { c, near, local: local2, gain, pan: pan2, doppler } of sorted) {
      const id = c.entry.id;
      let motor = this.motors.get(id);
      if (!motor || motor.model !== c.entry.model) {
        motor?.stop();
        motor = new Motor(this.ctx, c.entry.model, this.player.bus("sfx"), id);
        this.motors.set(id, motor);
      }
      motor.update(
        c.now,
        c.boost,
        gain,
        pan2,
        doppler,
        !eye && interior(near),
        w.track.id === "ridge" && shelter(w.track, c.s) > 0.257,
        rate2,
        c.limiter > 1e-3,
        contacts(w.track, c.now, c.wheels),
        local2, engineGain
      );
    }
  }
  stopMotors() {
    this.listener = void 0;
    for (const motor of this.motors.values()) motor.stop();
    this.motors.clear();
    this.room();
  }
  end() {
    if (this.ended) return;
    this.ended = true;
    this.active = false;
    this.seq++;
    window.AIHubSettings?.removeEventListener?.("change", this.apply);
    document.removeEventListener("visibilitychange", this.away);
    this.sink();
    if (!this.player) return;
    this.player.mute("master", true);
    this.stopMotors();
    this.saying?.stop?.();
    for (const { sound } of Object.values(this.beds)) sound.stop(0);
    this.player.stop({ fade: 0 });
    this.player.dispose();
    const ctx = this.ctx;
    setTimeout(() => {
      if (ctx.state !== "closed") ctx.close().catch(() => {
      });
    }, 280);
  }
};


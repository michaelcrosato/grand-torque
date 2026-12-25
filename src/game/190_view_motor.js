// src/view/motor.ts
var glide = (param, val, time, fade = 0.024) => {
  const aim = Number.isFinite(val) ? val : 0;
  if (param.aim === aim) return;
  param.aim = aim;
  param.setTargetAtTime(aim, time, fade);
};
// A browser works out a tone's tables for every wave it's given: a few milliseconds and half a megabyte each time.
var toneBank = /* @__PURE__ */ new WeakMap();
function toneWave(ctx, shape) {
  let bank = toneBank.get(ctx);
  if (!bank) toneBank.set(ctx, bank = /* @__PURE__ */ new Map());
  const key2 = shape.join();
  let made = bank.get(key2);
  if (!made) {
    const imag = new Float32Array([0, ...shape]);
    bank.set(key2, made = ctx.createPeriodicWave(new Float32Array(imag.length), imag));
  }
  return made;
}
var noises = /* @__PURE__ */ new WeakMap();
function noiseBuffer(ctx) {
  let buf = noises.get(ctx);
  if (!buf) {
    const rng = new Random(301, "tarmac");
    buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const a = buf.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = rng.range(-1, 1);
    noises.set(ctx, buf);
  }
  return buf;
}
function voice(ctx, dest, shape, offset = 0) {
  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(dest);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 710;
  filter.Q.value = 0.51;
  // It glides all the time. Once per block is as smooth to the ear as at every sample, for far less work.
  filter.frequency.automationRate = "k-rate";
  filter.connect(level);
  if (Array.isArray(shape)) {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(toneWave(ctx, shape));
    osc.frequency.value = 74;
    osc.connect(filter);
    // Two of the same car never sing in step.
    osc.start(ctx.currentTime + offset % 1 / 74);
    return { osc, level, filter };
  } else {
    const stock5 = typeof shape === "string";
    filter.type = stock5 ? shape : "lowpass";
    const osc = ctx.createBufferSource();
    osc.buffer = stock5 ? noiseBuffer(ctx) : shape;
    osc.loop = true;
    osc.connect(filter);
    osc.start(0, (ctx.currentTime + offset) % osc.buffer.duration);
    return { osc, level, filter };
  }
}
function rolling(ctx, mix16, kind, id) {
  const pan2 = ctx.createStereoPanner();
  pan2.connect(mix16);
  const tone = kind === "kerb" ? [0.79, 1, 0.91, 0.72, 0.58, 0.47, 0.386, 0.27, 0.24, 0.198, 0.14, 0.113, 0.079, 0.054, 0.03] : scatter(ctx, kind);
  const v = voice(ctx, pan2, tone, id * 1.153);
  return { ...v, pan: pan2 };
}
function serviceTools(ctx, mix16, bus, id) {
  const stereo = ctx.createStereoPanner();
  stereo.connect(bus);
  const phase = id * 0.714;
  const tool = voice(ctx, stereo, sockets(ctx), phase);
  const pump = voice(ctx, mix16, [0.68, 0.5, 0.37, 0.201, 0.17, 0.091, 0.044, 0.051, 0.035, 0.028, 0.017], phase);
  const air = voice(ctx, mix16, "bandpass", 0.147 + phase);
  const roller = voice(ctx, mix16, "lowpass", 1.136 + phase);
  const seat2 = voice(ctx, mix16, [1, 0.35, 0.62, 0.191, 0.075, 0.043, 0.04, 0.029, 0.031], phase * 0.716);
  air.filter.Q.value = 0.836;
  roller.filter.Q.value = 1.556;
  seat2.filter.Q.value = 0.88;
  const all = [tool, pump, air, roller, seat2];
  return {
    stereo,
    tool,
    pump,
    air,
    roller,
    seat: seat2,
    follow(t2, rate2, pan2, inside) {
      const { spin: spin2, throttle, pump: lift, valve: valve2, roll, fit, seat: hit2 } = workshop(t2);
      const now = ctx.currentTime;
      const factor = inside ? 0.57 : 1;
      const set2 = (v, gain, hz, pitch2) => {
        glide(v.level.gain, gain * (inside ? 0.76 : 1), now, 0.015);
        glide(v.filter.frequency, factor * hz, now, 0.019);
        const p = v.osc instanceof OscillatorNode ? v.osc.frequency : v.osc.playbackRate;
        glide(p, pitch2 * rate2, now, 0.02);
      };
      glide(stereo.pan, clamp(pan2, -1, 1), now, 0.026);
      set2(tool, spin2 * 0.338, 4935, 0.89 + 0.26 * throttle);
      set2(pump, 0.067 * lift, 1644, 137 + 141 * lift);
      set2(air, 0.132 * valve2 + 0.044 * spin2 + 0.041 * fit, 1547 + 826 * spin2 + 177 * fit, 1);
      set2(roller, 0.147 * roll + 0.061 * fit + 0.16 * hit2, 153 + roll * 166 + hit2 * 410, 0.639 + 0.75 * roll);
      set2(seat2, 0.119 * hit2, 1402, 81 + 63 * hit2);
    },
    release() {
      const t2 = ctx.currentTime;
      tool.osc.onended = () => stereo.disconnect();
      for (const v of all) {
        glide(v.level.gain, 0, t2, 0.015);
        v.osc.stop(t2 + 0.118);
      }
    }
  };
}
var Motor = class {
  constructor(ctx, model2, dest, id = 0) {
    this.ctx = ctx;
    this.model = model2;
    this.id = id;
    const d = cars_default[model2], a = d.acoustic;
    const mix16 = this.pan = ctx.createStereoPanner(), out = this.out = ctx.createGain();
    out.gain.value = 0;
    mix16.connect(out);
    out.connect(dest);
    this.echo = ctx.createDelay(0.25);
    this.echo.delayTime.value = 0.082;
    this.echoGain = ctx.createGain();
    this.echoGain.gain.value = 0;
    out.connect(this.echo);
    this.echo.connect(this.echoGain);
    this.echoGain.connect(dest);
    const phase = id * 0.381966;
    this.power = voice(ctx, mix16, [0.94, 0.57, a[1] * 0.61, 0.34, 0.177, 0.112, a[2] * 0.167, 0.104, 0.086, 0.072, 0.044, 0.036, 0.04, 0.023, 0.016], phase * 2);
    this.exhaust = voice(ctx, mix16, [0.65, 1, 0.25, a[2] * 0.71, 0.091, 0.036, 0.03, 0.1, 0.04, 0.014], phase);
    this.intake = voice(ctx, mix16, "bandpass", phase * 1.372);
    this.intake.filter.Q.value = 1.7;
    this.whine = voice(ctx, mix16, [1, 0.26, 0.08, 0.075], phase * 1.593);
    this.whistle = d.drive === "AWD" && voice(ctx, mix16, [1, 0.46, 0.56, 0.11, 0.14], phase * 2.26);
    this.scrub = voice(ctx, mix16, "bandpass", phase * 1.828 + 0.619);
    this.scrub.filter.Q.value = 5.7;
    this.tread = voice(ctx, mix16, "lowpass", phase * 1.241 + 1.527);
    this.tread.filter.Q.value = 0.48;
    this.voices = [this.power, this.exhaust, this.intake, this.whine, this.scrub, this.tread];
    if (this.whistle) this.voices.push(this.whistle);
  }
  ctx;
  model;
  id;
  power;
  exhaust;
  intake;
  whine;
  whistle;
  scrub;
  tread;
  out;
  pan;
  echo;
  echoGain;
  voices;
  road = {};
  bay;
  prev = 0;
  hiss = 0;
  last = 0;
  update(v, boost, level, pan2, doppler, inside, tunnel3, rate2, limiter, road, local2, engineGain) {
    const time = this.ctx.currentTime;
    const d = cars_default[this.model], a = d.acoustic;
    const freq = v.rpm * a[0] / 120 * clamp(doppler, 0.76, 1.28) * clamp(rate2, 0.63, 1.36);
    const ratio2 = clamp(v.rpm / d.red);
    const load = v.gas * (v.shift > 0.033 ? 0.097 : limiter ? 0.039 : 1);
    const tone = inside ? 0.71 : 1;
    const speed = clamp(v.speed / 65);
    glide(this.pan.pan, clamp(pan2, -1, 1), time, 0.05);
    glide(this.out.gain, level, time, 0.042);
    glide(this.echoGain.gain, tunnel3 ? 0.37 : 0.028, time, 0.123);
    const param = (a2, gain, hz, pitch2 = 0) => {
      if (!gain && a2.level.gain.aim === 0) return;
      glide(a2.filter.frequency, hz * tone, time, 0.028);
      glide(a2.level.gain, gain, time, 0.018);
      if (a2.osc instanceof OscillatorNode) glide(a2.osc.frequency, pitch2, time, 0.016);
    };
    const tremolo = 1 + Math.sin(time * TAU * 12.8) * 3e-3 + Math.sin(time * TAU * 15.2) * 27e-4;
    param(this.power, engineGain * (0.086 + load * 0.152 + ratio2 * 0.038) * (v.shift ? 0.39 : limiter ? 0.169 : 1), 630 + (1660 + 1980 * load) * ratio2, freq * tremolo);
    param(this.exhaust, engineGain * (0.114 + 0.068 * load) * (limiter ? 0.58 : 1), a[3] + load * 107 + freq * 1.62, freq * 0.5);
    param(this.whine, 47e-4 + speed * 0.019, 4400, Math.max(106, (v.speed * 25 + freq * 1.3) * a[4]));
    this.hiss = Math.max(this.hiss * Math.exp(-9.9 * (time - this.last)), (this.prev - load) * boost);
    this.last = time;
    this.prev = load;
    param(this.intake, 0.022 * ratio2 + 0.071 * load + 0.11 * this.hiss, 517 + 2650 * ratio2 + this.hiss * 2211);
    if (this.whistle) param(this.whistle, 0.012 * boost * boost, 4150, 640 + boost * 1880);
    const skid = smooth(0.085, 0.38, v.slip) * smooth(1, 8, v.speed);
    const hard = 1 - 0.79 * road.loose;
    param(this.scrub, skid * 0.207 * hard, 954 + 172 * Math.sin(v.s * 0.071) + 218 * skid);
    param(this.tread, Math.sqrt(speed) * (0.111 * hard + 0.167 * v.wet), 282 + 1384 * speed + 1855 * v.wet);
    if (v.boxTime >= 0 && v.boxTime < 5) {
      this.bay ??= serviceTools(this.ctx, this.pan, this.out, this.id);
      this.bay.follow(v.boxTime, clamp(rate2, 0.25, 2) * clamp(doppler, 0.76, 1.28), pan2, inside);
    } else this.release();
    for (const key2 of textures) {
      const p = road[key2];
      let node = this.road[key2];
      if (!node) {
        if (!p.level) continue;
        this.road[key2] = node = rolling(this.ctx, this.out, key2, this.id);
        this.voices.push(node);
      }
      glide(node.level.gain, p.level * (key2 === "kerb" ? 0.193 : key2 === "grass" ? 0.266 : 0.324), time, 0.017);
      if (!p.level) continue;
      glide(node.pan.pan, clamp(pan2 + (local2 ? p.pan * 0.52 * (1 - Math.abs(pan2)) : 0), -1, 1), time, 0.028);
      const pass = clamp(doppler, 0.76, 1.28) * clamp(rate2, 0.25, 2);
      const hz = key2 === "kerb" ? 593 + 660 * speed : key2 === "grass" ? 1444 + 1205 * speed : 3953 + 1820 * speed;
      glide(node.filter.frequency, hz * (inside ? 0.617 : 1), time);
      if (node.osc instanceof OscillatorNode) glide(node.osc.frequency, road.hz * pass, time, 0.017);
      else glide(node.osc.playbackRate, (0.56 + 0.904 * speed) * pass, time, 0.024);
    }
  }
  release() {
    this.bay?.release();
    this.bay = void 0;
  }
  stop() {
    this.release();
    const t2 = this.ctx.currentTime;
    glide(this.out.gain, 0, t2, 0.016);
    this.voices.forEach((a, i) => {
      if (!i) a.osc.onended = () => {
        this.out.disconnect();
        this.echo.disconnect();
        this.echoGain.disconnect();
        this.pan.disconnect();
        for (const k of textures) this.road[k]?.pan.disconnect();
      };
      a.osc.stop(t2 + 0.12);
    });
  }
};


// src/view/airtool.ts
function hammer(seed, sr) {
  const n = Math.round(sr * 0.734), samples = new Float32Array(n);
  const rng = new Random(seed, "air");
  const teeth = rng.pick([642, 669, 675, 687]);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n;
    const wind2 = rng.range(-1, 1);
    samples[i] = 0.026 * (wind2 - prev) + 0.043 * Math.sin(a * teeth + 0.574 * Math.sin(17 * a)) + 0.016 * Math.sin(3 * teeth * a);
    prev = wind2;
  }
  for (let k = 0; k < 2; k++) {
    const count2 = k === 0 ? 17 : 22;
    for (let j = 0; j < count2; j++) {
      const start2 = Math.floor((j + rng.range(0.089, 0.291) + k * 0.429) * n / count2);
      const f0 = TAU * rng.range(469, 505) / sr, f1 = TAU * rng.range(2355, 2480) / sr;
      const gain = (k ? 0.613 : 1) * rng.range(0.68, 1);
      const m = Math.floor(sr * 0.036);
      for (let i = 0; i < m; i++) {
        const f = i / m;
        const pop = 0.266 * rng.range(-1, 1) * Math.exp(-21 * f);
        const metal2 = 0.436 * Math.sin(f0 * i) * Math.exp(-4.8 * f) + 0.348 * Math.sin(f1 * i) * Math.exp(-7.1 * f);
        samples[(start2 + i) % n] += gain * (pop + metal2) * (1 - f);
      }
    }
  }
  let peak = 1e-3;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  for (let i = 0; i < n; i++) samples[i] *= 0.968 / peak;
  return samples;
}
var tools = /* @__PURE__ */ new WeakMap();
function sockets(ctx) {
  let buf = tools.get(ctx);
  if (!buf) {
    const sr = ctx.sampleRate;
    buf = ctx.createBuffer(2, Math.round(sr * 0.734), sr);
    for (let i = 0; i < 2; i++) buf.getChannelData(i).set(hammer(i + 91, sr));
    tools.set(ctx, buf);
  }
  return buf;
}


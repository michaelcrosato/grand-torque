// A shakedown run: a few milliseconds of the game's own kind of work on this device's graphics chip and processor, while
// the game is still on its way here. page/graphics.js chooses the graphics from it before anything is loaded or built.
//
// Everything is relative to an RTX 3060 Ti and one fast core of a Core i9-13900K, where the game itself was timed:
//   shapes   how many times longer it takes to place triangles
//   paint    how many times longer to colour in pixels
//   thread   how many times longer the page's own sums take
globalThis.__torqueShakedown = (() => {
  const now = () => performance.now();
  // What three asks a device for (r180): the game is given the device tested here, so it has to have all of it.
  const features = ["core-features-and-limits", "depth-clip-control", "depth32float-stencil8", "texture-compression-bc",
    "texture-compression-bc-sliced-3d", "texture-compression-etc2", "texture-compression-astc",
    "texture-compression-astc-sliced-3d", "timestamp-query", "indirect-first-instance", "shader-f16",
    "rg11b10ufloat-renderable", "bgra8unorm-storage", "float32-filterable", "float32-blendable", "clip-distances",
    "dual-source-blending", "subgroups", "texture-formats-tier1", "texture-formats-tier2"];
  let opened;
  /** The game's WebGPU device, opened early: the browser takes a while over it, and the scripts are still downloading. */
  const open = () => opened ??= (async () => {
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) return null;
    const device = await adapter.requestDevice({ requiredFeatures: features.filter((f) => adapter.features.has(f)) });
    return { adapter, device };
  })().catch(() => null);

  const size = 512, grid = 128, corners = (grid + 1) ** 2, indices = grid * grid * 6;
  // Megapixels to a layer of paint, and million triangles to a sheet of shapes.
  const layer = size * size / 1e6, sheet = indices / 3e6;
  // The 3060 Ti's own times for one of each, and that core's for one go at the sums, in ms.
  const own = { paint: 0.034, shapes: 0.254, thread: 0.134 };
  const net = () => {
    const list = new Uint16Array(indices);
    for (let y = 0, i = 0; y < grid; y++) for (let x = 0; x < grid; x++) {
      const a = y * (grid + 1) + x, b = a + grid + 1;
      list.set([a, a + 1, b, a + 1, b + 1, b], i);
      i += 6;
    }
    return list;
  };
  const speckle = () => {
    const px = new Uint32Array(128 * 128);
    for (let i = 0, s = 7; i < px.length; i++) px[i] = s = Math.imul(s, 1664525) + 1013904223;
    return px;
  };
  // One light, a rough reflection looked up four times and a haze, over a texture: what most of the game's surfaces do.
  const wgsl = `
struct Out { @builtin(position) at: vec4f, @location(0) uv: vec2f, @location(1) n: vec3f, @location(2) v: vec3f, @location(3) c: vec4f }
@group(0) @binding(0) var<uniform> m: array<mat4x4f, 4>;
@group(0) @binding(1) var pic: texture_2d<f32>;
@group(0) @binding(2) var lin: sampler;
@vertex fn cover(@builtin(vertex_index) i: u32) -> Out {
  let p = vec2f(f32(i & 1u) * 4 - 1, f32(i >> 1u) * 4 - 1);
  return Out(vec4f(p, .5, 1), p * 3, vec3f(p * .3, 1), vec3f(p * .2, 1), vec4f(.4, .3, .2, .4));
}
@fragment fn paint(o: Out) -> @location(0) vec4f {
  let n = normalize(o.n); let v = normalize(o.v); let l = normalize(m[3][0].xyz + vec3f(.3, .5, .8)); let h = normalize(l + v);
  let base = textureSample(pic, lin, o.uv).rgb * o.c.rgb; let r = clamp(textureSample(pic, lin, o.uv * .37).g, .05, 1.);
  let nl = max(dot(n, l), 0.); let nv = max(dot(n, v), .001); let nh = max(dot(n, h), 0.); let vh = max(dot(v, h), 0.);
  let a = r * r; let a2 = a * a; let d = nh * nh * (a2 - 1) + 1;
  let k = .5 / max(nl * sqrt(a2 + (1 - a2) * nv * nv) + nv * sqrt(a2 + (1 - a2) * nl * nl), 1e-4);
  let f = vec3f(.04) + vec3f(.96) * pow(1 - vh, 5); var c = (base * .318 + f * (a2 / (3.14159 * d * d)) * k) * nl * 2.2;
  let e = reflect(-v, n);
  for (var i = 0; i < 4; i++) {
    let q = abs(e) + f32(i) * .13; let big = max(q.x, max(q.y, q.z));
    let face = select(select(e.xy, e.xz, q.y == big), e.yz, q.x == big) / big;
    c += textureSampleLevel(pic, lin, face * (.5 + r * f32(i)), 0).rgb * mix(base, f, r) * .2;
  }
  return vec4f(mix(c, vec3f(.6, .7, .8), 1 - exp(-length(o.v) * .03)), o.c.a);
}
@vertex fn place(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Out {
  let x = f32(i % ${grid + 1}u) / 64 - 1; let y = f32(i / ${grid + 1}u) / 64 - 1;
  let e = m[1] * (m[0] * vec4f(x, y, sin(x * 9 + f32(k)) * cos(y * 7) * .1, 1)); let at = m[2] * e;
  let n = normalize((m[1] * (m[0] * vec4f(cos(x * 9), sin(y * 7), 1, 0))).xyz);
  return Out(vec4f(at.xy, .5, 1), vec2f(x, y) * 3, n, -e.xyz, vec4f(n * .5 + .5, 1));
}
@fragment fn tint(o: Out) -> @location(0) vec4f { return vec4f(o.c.rgb * max(dot(normalize(o.n), vec3f(.3, .5, .8)), 0.), 1); }`;

  async function onWebGPU({ adapter, device }) {
    const about = adapter.info ?? {};
    const module = device.createShaderModule({ code: wgsl }), format = "rgba16float";
    const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: {} }, { binding: 1, visibility: 2, texture: {} }, { binding: 2, visibility: 2, sampler: {} }] });
    const over = { operation: "add", srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha" };
    const program = (vertex, fragment, blend) => device.createRenderPipelineAsync({
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
      vertex: { module, entryPoint: vertex },
      fragment: { module, entryPoint: fragment, targets: [{ format, blend }] },
      primitive: { topology: "triangle-list" }
    });
    const programs = await Promise.all([program("cover", "paint", { color: over, alpha: over }), program("place", "tint")]);
    const target = device.createTexture({ size: [size, size], format, usage: 16 });
    const pic = device.createTexture({ size: [128, 128], format: "rgba8unorm", usage: 6 });
    device.queue.writeTexture({ texture: pic }, speckle(), { bytesPerRow: 512 }, [128, 128]);
    const matrices = device.createBuffer({ size: 256, usage: 72 }), index = device.createBuffer({ size: indices * 2, usage: 24 });
    device.queue.writeBuffer(matrices, 0, Float32Array.from({ length: 64 }, (_, i) => i % 16 % 5 ? 0 : 1));
    device.queue.writeBuffer(index, 0, net());
    const sampler = device.createSampler({ magFilter: "linear", minFilter: "linear", addressModeU: "repeat", addressModeV: "repeat" });
    const group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: matrices } }, { binding: 1, resource: pic.createView() }, { binding: 2, resource: sampler }] });
    // The chip's own clock where there is one. Otherwise the wait for it, which has the browser's errands in it too.
    const stamped = device.features.has("timestamp-query");
    const stamps = stamped && device.createQuerySet({ type: "timestamp", count: 2 });
    const [found, read] = stamped ? [device.createBuffer({ size: 16, usage: 516 }), device.createBuffer({ size: 16, usage: 9 })] : [];
    const view = target.createView();
    return {
      gpu: [about.vendor, about.architecture, about.device, about.description].filter(Boolean).join(" "),
      software: !!(about.isFallbackAdapter ?? adapter.isFallbackAdapter),
      stamped,
      async run(kind, amount) {
        const t = now(), encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [{ view, loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 0] }],
          ...stamped && { timestampWrites: { querySet: stamps, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 } }
        });
        pass.setPipeline(programs[kind === "paint" ? 0 : 1]);
        pass.setBindGroup(0, group);
        if (kind === "paint") pass.draw(3, amount);
        else {
          pass.setIndexBuffer(index, "uint16");
          pass.drawIndexed(indices, amount);
        }
        pass.end();
        if (!stamped) {
          device.queue.submit([encoder.finish()]);
          await device.queue.onSubmittedWorkDone();
          return now() - t;
        }
        encoder.resolveQuerySet(stamps, 0, 2, found, 0);
        encoder.copyBufferToBuffer(found, 0, read, 0, 16);
        device.queue.submit([encoder.finish()]);
        await read.mapAsync(1);
        const [a, b] = new BigInt64Array(read.getMappedRange());
        read.unmap();
        return Number(b - a) / 1e6;
      },
      done() {
        for (const o of [target, pic, matrices, index, stamps, found, read]) o?.destroy?.();
      }
    };
  }

  async function onWebGL() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "high-performance" });
    if (!gl) return null;
    const named = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = String(gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    const program = (vertex, fragment) => {
      const p = gl.createProgram();
      for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + code);
        gl.compileShader(s);
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      return p;
    };
    const outs = "vec2 uv; IO vec3 n; IO vec3 v; IO vec4 c;";
    const programs = [program(`
out ${outs.replace(/IO/g, "out")}
void main() {
  vec2 p = vec2(float(gl_VertexID & 1) * 4. - 1., float(gl_VertexID >> 1) * 4. - 1.);
  uv = p * 3.; n = vec3(p * .3, 1); v = vec3(p * .2, 1); c = vec4(.4, .3, .2, .4); gl_Position = vec4(p, .5, 1);
}`, `
uniform sampler2D pic; uniform mat4 m[4]; out vec4 o;
in ${outs.replace(/IO/g, "in")}
void main() {
  vec3 N = normalize(n), V = normalize(v), l = normalize(m[3][0].xyz + vec3(.3, .5, .8)), h = normalize(l + V);
  vec3 base = texture(pic, uv).rgb * c.rgb; float r = clamp(texture(pic, uv * .37).g, .05, 1.);
  float nl = max(dot(N, l), 0.), nv = max(dot(N, V), .001), nh = max(dot(N, h), 0.), vh = max(dot(V, h), 0.);
  float a = r * r, a2 = a * a, d = nh * nh * (a2 - 1.) + 1.;
  float k = .5 / max(nl * sqrt(a2 + (1. - a2) * nv * nv) + nv * sqrt(a2 + (1. - a2) * nl * nl), 1e-4);
  vec3 f = vec3(.04) + vec3(.96) * pow(1. - vh, 5.), s = (base * .318 + f * (a2 / (3.14159 * d * d)) * k) * nl * 2.2, e = reflect(-V, N);
  for (int i = 0; i < 4; i++) {
    vec3 q = abs(e) + float(i) * .13; float big = max(q.x, max(q.y, q.z));
    vec2 face = (q.x == big ? e.yz : q.y == big ? e.xz : e.xy) / big;
    s += textureLod(pic, face * (.5 + r * float(i)), 0.).rgb * mix(base, f, r) * .2;
  }
  o = vec4(mix(s, vec3(.6, .7, .8), 1. - exp(-length(v) * .03)), c.a);
}`), program(`
uniform mat4 m[4]; out ${outs.replace(/IO/g, "out")}
void main() {
  float x = float(gl_VertexID % ${grid + 1}) / 64. - 1., y = float(gl_VertexID / ${grid + 1}) / 64. - 1.;
  vec4 e = m[1] * (m[0] * vec4(x, y, sin(x * 9. + float(gl_InstanceID)) * cos(y * 7.) * .1, 1)), at = m[2] * e;
  n = normalize((m[1] * (m[0] * vec4(cos(x * 9.), sin(y * 7.), 1, 0))).xyz);
  uv = vec2(x, y) * 3.; v = -e.xyz; c = vec4(n * .5 + .5, 1); gl_Position = vec4(at.xy, .5, 1);
}`, `
out vec4 o; in ${outs.replace(/IO/g, "in")}
void main() { o = vec4(c.rgb * max(dot(normalize(n), vec3(.3, .5, .8)), 0.), 1); }`)];
    // The browser compiles on another thread, if it can say when that's done.
    const parallel = gl.getExtension("KHR_parallel_shader_compile"), patience = now() + 500;
    while (parallel && now() < patience && !programs.every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) await new Promise((next) => setTimeout(next, 6));
    const half = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
    const texture = (...image) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, ...image);
      return t;
    };
    const target = texture(half ? gl.RGBA16F : gl.RGBA8, size, size, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
    texture(gl.RGBA8, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(speckle().buffer));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, net(), gl.STATIC_DRAW);
    gl.viewport(0, 0, size, size);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const p of programs) {
      gl.useProgram(p);
      const matrices = Float32Array.from({ length: 64 }, (_, i) => i % 16 % 5 ? 0 : 1);
      gl.uniformMatrix4fv(gl.getUniformLocation(p, "m"), false, matrices);
    }
    const pixel = half ? new Float32Array(4) : new Uint8Array(4);
    // Asking for a pixel back is the one wait for the chip that every browser honours.
    const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, half ? gl.FLOAT : gl.UNSIGNED_BYTE, pixel);
    return {
      gpu, software: /swiftshader|llvmpipe|softpipe|basic render|software/i.test(gpu), stamped: false,
      async run(kind, amount) {
        gl.useProgram(programs[kind === "paint" ? 0 : 1]);
        finish();
        const t = now();
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (kind === "paint") {
          gl.enable(gl.BLEND);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, amount);
        } else {
          gl.disable(gl.BLEND);
          gl.drawElementsInstanced(gl.TRIANGLES, indices, gl.UNSIGNED_SHORT, 0, amount);
        }
        finish();
        return now() - t;
      },
      done() {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }

  /** The page's own thread: the sums done for everything that's drawn. Its best of a few goes, once the browser has warmed to it. */
  function thread() {
    const all = Array.from({ length: 64 }, (_, i) => ({ id: i, elements: Array.from({ length: 16 }, (_, k) => 1 / (1 + i + k)), radius: i % 7 }));
    const known = new Map(all.map((o) => [o, { radius: o.radius }]));
    let best = Infinity, seen = 0;
    const go = () => {
      for (let k = 0; k < 90; k++) for (let i = 0; i < 64; i++) {
        const o = all[i], a = o.elements, b = all[i * 7 + k & 63].elements, c = all[i + 1 & 63].elements;
        for (let j = 0; j < 16; j += 4) for (let r = 0; r < 4; r++) c[j + r] = (a[r] * b[j] + a[r + 4] * b[j + 1] + a[r + 8] * b[j + 2] + a[r + 12] * b[j + 3]) * .3 + .1;
        if (c[12] * c[12] + c[13] * c[13] > known.get(o).radius) seen++;
      }
    };
    // Safari's clock and Firefox's go by whole milliseconds, and by far more for whoever asks for privacy: then there's no telling.
    let step = Infinity;
    for (let i = 0; i < 3; i++) {
      const t = now(), patience = Date.now() + 25;
      let next = t;
      while (next === t && Date.now() < patience) next = now();
      if (next === t) return 0;
      step = Math.min(step, next - t);
    }
    if (step > 4) return 0;
    for (let i = 0; i < 24; i++) go();
    for (let round = 0; round < 3; round++) {
      const t = now(), until = t + Math.max(2.4, 8 * step);
      let done = 0;
      do {
        for (let k = 0; k < 4; k++) go();
        done += 4;
      } while (now() < until);
      best = Math.min(best, (now() - t) / done);
    }
    return best / own.thread + seen * 0;
  }

  /**
   * Runs both kinds of work, more and more of it until it can be timed, and again while the chip is still waking up.
   * `enough(result)` says that no more needs to be known.
   */
  async function run({ processor = false, webgpu = true, enough = () => false, within = 160 } = {}) {
    const began = now(), result = { shapes: 0, paint: 0, thread: 0 };
    const opening = webgpu ? open() : null;
    if (processor) result.thread = thread();
    const device = await opening;
    const bench = await (device ? onWebGPU(device) : onWebGL());
    if (!bench) return null;
    result.gpu = bench.gpu;
    result.software = bench.software;
    result.api = device ? "WebGPU" : "WebGL2";
    result.ready = Math.round(now() - began);
    // Without the chip's own clock there's a millisecond or two of errands in every time: the work has to outweigh it.
    const plenty = bench.stamped ? 1.5 : 7;
    let idle = 0;
    if (!bench.stamped) {
      // The first time either is asked for, it may still have to be compiled.
      await bench.run("paint", 1);
      await bench.run("shapes", 1);
      idle = Math.min(await bench.run("shapes", 1), await bench.run("shapes", 1), await bench.run("shapes", 1));
    }
    const until = now() + within;
    const best = { paint: Infinity, shapes: Infinity }, amount = { paint: 4, shapes: 6 }, most = { paint: 96, shapes: 160 };
    result.rounds = 0;
    for (let still = 0; still < 3 && now() < until;) {
      let better = false;
      for (const kind of ["paint", "shapes"]) {
        const ms = await bench.run(kind, amount[kind]);
        // Too short to tell from the page's own clock, which some browsers round on purpose: more of it, please.
        if (!bench.stamped && ms < 2 && amount[kind] < most[kind]) better = true;
        else {
          const each = Math.max(ms - idle, ms * 0.3) / amount[kind];
          if (each < best[kind] * .95) better = true;
          best[kind] = Math.min(best[kind], each);
        }
        if (ms < plenty) amount[kind] = Math.min(most[kind], amount[kind] * (ms * 4 < plenty ? 4 : 2));
      }
      result.rounds++;
      result.paint = best.paint / layer / own.paint;
      result.shapes = best.shapes / sheet / own.shapes;
      if (enough(result)) break;
      still = better ? 0 : still + 1;
    }
    bench.done();
    result.took = Math.round(now() - began);
    return Number.isFinite(result.paint + result.shapes) ? result : null;
  }
  return { open, run };
})();

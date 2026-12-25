// src/view/tarmac.ts
const T89=__webgpu;
const N18=__tsl;
function asphalt(size4) {
  const random = new Random(206, "asphalt");
  return tile(fabric(size4, size4 * 2, (ctx, w, h) => {
    const pixels2 = ctx.createImageData(w, h);
    const row2 = Array.from({ length: w }, (_, x) => {
      const u = x / w * 2 - 1;
      return 79 + random.range(-2, 2) - 4 * Math.exp(-sq((Math.abs(u) - 0.264) * 14)) - 4 * Math.exp(-sq((Math.abs(u) - 0.57) * 15)) + Math.abs(u) ** 7 * 18 + (Math.cos(u * 69) + Math.sin(u * 33)) * 1.4;
    });
    for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
      const grit = (random.next() + random.next() + random.next() - 1.5) * 24;
      const val = row2[k] + grit + Math.sin(k * 0.064 + j * 0.031) + Math.sin(k * 0.025 - j * 6e-3) * 1.32;
      pixels2.data[i] = val - 1;
      pixels2.data[i + 1] = val;
      pixels2.data[i + 2] = val + 1;
      pixels2.data[i + 3] = 255;
    }
    ctx.putImageData(pixels2, 0, 0);
    for (let i = 0; i < 238; i++) {
      ctx.fillStyle = i % 2 ? "#fff1d609" : "#0e12220b";
      ctx.fillRect(random.next() * w, random.next() * h, random.range(0.35, 4), random.range(15, 280));
    }
    for (let i = 0; i < 15; i++) {
      ctx.beginPath();
      let x = random.range(0, w), y = random.range(0, h);
      ctx.moveTo(x, y);
      for (let k = 0; k < 14; k++) {
        x += random.range(-9, 11);
        y += random.range(-9, 20);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#19181757";
      ctx.lineWidth = random.range(0.55, 1.7);
      ctx.stroke();
    }
  }, true, false, few("", "asphalt")));
}
function normals(n) {
  const m = n * 2, rng = new Random(11, "aggregate");
  const heights = new Float32Array(n * m);
  for (let i = 0; i < heights.length; i++) heights[i] = rng.next() * 0.45 + 0.189 * noise(i % n * 0.25, Math.floor(i / n) * 0.269);
  const rgb = new Uint8Array(4 * n * m);
  for (let j = 0, p = 0; j < m; j++) for (let i = 0; i < n; i++, p += 4) {
    const x = heights[j * n + (i + n - 1) % n] - heights[j * n + (i + 1) % n];
    const y = heights[(j + m - 1) % m * n + i] - heights[(j + 1) % m * n + i];
    rgb[p] = 128 + 126 * x;
    rgb[p + 1] = 128 + 126 * y;
    rgb[p + 2] = 255 - 66 * (x * x + y * y);
    rgb[p + 3] = 255;
  }
  const tex = tile(new T89.DataTexture(rgb, n, m));
  tex.magFilter = T89.LinearFilter;
  tex.minFilter = T89.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
function* makeAtlas(r, fast) {
  const n = fast ? 64 : 128, m = r.n, texels = new Uint8Array(n * m * 4), rng = new Random(37, "patch");
  for (let i = 0; i < m; i++) {
    if (i && i % 500 === 0) yield;
    const p = r.sample(i), bend = smooth(1e-3, 0.018, Math.abs(p.k));
    const buried = shelter(r, p.s), s = r.world(p.s);
    const pit4 = Math.abs(r.rel(p.s));
    const joints = 0.97 + 0.054 * noise(i * 0.045, 32);
    const edge3 = smooth(0.15, 0.84, bend);
    const approach3 = smooth(3e-3, 0.021, Math.abs(r.sample(i + 27).k));
    const beam2 = r.id === "ridge" ? buried : 0;
    const lamps2 = Math.cos((s - tunnel.a - 3) * TAU / 6);
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) * 2 / n - 1, d = u * p.half;
      const a = noise(d * 0.68 + 8, s * 0.32), b = noise(d * 0.364 - 11, s * 0.105), macro = noise(d * 0.17, s * 0.043 + 71);
      const track = Math.abs(p.line - d);
      const shine3 = Math.exp(-sq((track - 0.813) * 2.666));
      const grain5 = lerp(0.59, 1.16, a);
      const deposits = clamp((0.09 + edge3 * 0.215 + approach3 * 0.165) * shine3 + 0.19 * Math.exp(-sq(track / 1.821)));
      const outside = 0.17 * smooth(0.83, 0.994, Math.abs(u)) * smooth(0.42, 0.79, b);
      const repairs = smooth(0.756, 0.811, b * 0.58 + macro * 0.42) * (0.16 + a * 0.13);
      const oil = pit4 < 82 ? 0.139 * smooth(0.566, 0.767, a) * Math.exp(-sq((Math.abs(d) - 2.16) * 3.11)) : 0;
      const albedo = clamp((1.041 - (deposits + outside + repairs + oil) * grain5) * joints + 0.139 * (macro - 0.5), 0.34, 1.21);
      const rough = clamp(0.187 + a * 0.314 + b * 0.402 + macro * 0.126 - deposits * 0.263);
      const puddle = clamp((1 - rough) * 0.796 + (1 - p.drain) * 0.32 + 0.118 * Math.cos(s * 0.639 + u * 18));
      const spill = beam2 * (0.54 + 0.23 * lamps2) * (0.673 + 0.53 * Math.exp(-sq((Math.abs(d) - 4.25) * 0.528)));
      const q2 = (i * n + j) * 4;
      texels[q2] = 202 * albedo;
      texels[q2 + 1] = rough * 255;
      texels[q2 + 2] = clamp(puddle) * 255;
      texels[q2 + 3] = clamp(spill) * 255;
    }
  }
  const map = new T89.DataTexture(texels, n, m);
  map.magFilter = T89.LinearFilter;
  map.minFilter = T89.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.wrapT = T89.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}
function* tarmac(root, t2, field2, fast, pools) {
  const map = sharedTexture(root, "asphalt/" + fast, () => asphalt(fast ? 512 : 1024));
  const norm = sharedTexture(root, "grit/" + fast, () => normals(fast ? 256 : 512));
  const road = new T89.MeshStandardNodeMaterial({ map, normalMap: norm, roughness: 0.89, metalness: 0.039 });
  yield;
  const atlas = yield* makeAtlas(t2, fast);
  const wet = N18.texture(field2, N18.uv(1)).r;
  const surface4 = N18.texture(atlas, N18.uv(2));
  const pool = N18.smoothstep(0.517, 0.695, surface4.b.add(wet.mul(0.24))).mul(wet);
  const rough = N18.mix(N18.float(0.695), N18.float(0.147), wet).add(surface4.g.mul(0.17)).sub(pool.mul(0.151));
  const texture10 = N18.texture(map);
  road.roughnessNode = N18.max(0.065, rough.add(texture10.r.mul(0.19)));
  road.colorNode = texture10.rgb.mul(N18.float(1).sub(wet.mul(0.419))).mul(surface4.r.mul(1.26));
  road.normalNode = N18.normalMap(N18.texture(norm), N18.vec2(0.39).mul(N18.oneMinus(pool.mul(0.864))));
  road.emissiveNode = N18.color(16423491).mul(0.121).mul(surface4.a).mul(N18.float(1).add(wet));
  const pitMat = new T89.MeshStandardNodeMaterial({ color: 12433836, roughness: 0.73, metalness: 0.08, map, normalMap: norm, normalScale: new T89.Vector2(0.404, 0.404) });
  pitMat.roughnessNode = N18.mix(0.776, 0.242, N18.texture(field2, N18.uv(1)).r);
  pools?.finish(road, field2, norm, atlas);
  pools?.finish(pitMat, field2, norm);
  for (const m of [road, pitMat]) {
    const program = m.customProgramCacheKey.bind(m);
    m.customProgramCacheKey = () => program() + ".road" + field2.id;
  }
  return { road, pitMat, atlas };
}


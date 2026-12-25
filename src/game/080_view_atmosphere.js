// src/view/atmosphere.ts
const T20=__webgpu;
const N5=__tsl;
let cloudPixels;
function cloudField(n = 512) {
  if (cloudPixels?.length === n * n * 4) return cloudTexture(cloudPixels, n);
  const density = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
  const octave = (f, scale2, seed) => {
    const lattice2 = Float32Array.from({ length: f * f }, (_, j) => hash(j % f + seed, Math.floor(j / f) - seed));
    const div4 = f / n, left2 = new Uint16Array(n), right = new Uint16Array(n), across = new Float64Array(n);
    for (let x = 0; x < n; x++) {
      const i = x * div4, u = left2[x] = Math.floor(i);
      right[x] = (u + 1) % f;
      across[x] = smooth(0, 1, i - u);
    }
    for (let y = 0, k = 0; y < n; y++) {
      const j = y * div4, v = Math.floor(j), ty = smooth(0, 1, j - v), row2 = f * v, next = f * ((v + 1) % f);
      for (let x = 0; x < n; x++, k++) {
        const u = left2[x], r = right[x], tx = across[x], a = lattice2[row2 + u], b = lattice2[next + u];
        const c = a + (lattice2[row2 + r] - a) * tx, e2 = b + (lattice2[next + r] - b) * tx;
        density[k] += scale2 * (c + (e2 - c) * ty);
      }
    }
  };
  for (let i = 0; i < 7; i++) octave(7 << i, 0.442 * 0.577 ** i, 137 + 897 * i);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const tap = (x, y) => density[(j + y + n) % n * n + (i + x + n) % n];
    const ix = (j * n + i) * 4;
    d[ix] = 255 * clamp(tap(0, 0));
    d[ix + 1] = 255 * clamp(tap(4, -1) * 0.46 + tap(13, -5) * 0.36 + tap(22, -9) * 0.18);
    d[ix + 2] = 255 * clamp(tap(-4, 1) * 0.46 + tap(-13, 5) * 0.36 + tap(-22, 9) * 0.18);
    d[ix + 3] = 255 * clamp(tap(-137, 167));
  }
  return cloudTexture(cloudPixels = d, n);
}
function cloudTexture(d, n) {
  const t2 = new T20.DataTexture(d, n, n);
  t2.generateMipmaps = true;
  t2.minFilter = T20.LinearMipmapLinearFilter;
  t2.magFilter = T20.LinearFilter;
  t2.needsUpdate = true;
  return tile(t2);
}
var Atmosphere = class {
  material = new T20.MeshBasicNodeMaterial({ side: T20.BackSide, fog: false, toneMapped: false, depthWrite: false });
  zenith = N5.uniform(new T20.Color());
  sky = N5.uniform(new T20.Color());
  haze = N5.uniform(new T20.Color());
  bright = N5.uniform(new T20.Color());
  shadow = N5.uniform(new T20.Color());
  sun = N5.uniform(new T20.Color());
  direction = N5.uniform(V());
  wind = N5.uniform(new T20.Vector2());
  over = N5.uniform(0);
  rain = N5.uniform(0);
  shade = N5.uniform(0);
  // Project the low cloud deck onto all opaque and clear-coated objects.
  // The sun direction, curvature correction and drift refer to the same
  // density tile visible overhead. The mask is in world coordinates, so
  // adjacent cars, all split lenses and their reflections agree.
  apply(light4) {
    const incoming = N5.uniform(new T20.Color()).setGroup(N5.renderGroup);
    for (const n of [this.direction, this.wind, this.shade]) n.setGroup(N5.renderGroup);
    incoming.onRenderUpdate(() => incoming.value.copy(light4.color).multiplyScalar(light4.intensity));
    const angle2 = N5.sqrt(this.direction.y.mul(this.direction.y).add(0.013));
    const world = N5.positionWorld;
    const altitude = 266;
    const hit2 = world.xz.add(this.direction.xz.mul(N5.float(altitude).sub(world.y).div(angle2)));
    const uv8 = hit2.mul(N5.vec2(0.109 / altitude, 0.16 / altitude)).add(this.wind);
    const profile2 = N5.texture(this.material.map, uv8).level(N5.float(1.73));
    const offset = N5.mix(profile2.b, profile2.g, N5.smoothstep(-0.7, 0.7, this.direction.x));
    const cover = N5.smoothstep(0.457, 0.697, profile2.r.mul(0.79).add(offset.mul(0.21)));
    const shadow = N5.oneMinus(N5.vec3(1, 0.963, 0.87).mul(this.shade).mul(cover));
    Object.assign(light4, { colorNode: incoming.mul(shadow) });
  }
  constructor() {
    const m = this.material;
    const knots = m.map = cloudField();
    const ray = N5.normalize(N5.positionWorld.sub(N5.cameraPosition));
    const altitude = N5.max(ray.y, 0);
    const aim = N5.saturate(N5.dot(ray, this.direction));
    const disc = N5.oneMinus(N5.smoothstep(8e-3, 0.01, N5.distance(ray, this.direction)));
    const p = ray.xz.div(N5.sqrt(altitude.mul(altitude).add(0.013)));
    const upper3 = N5.texture(knots, p.mul(N5.vec2(0.06, 0.138)).add(this.wind.mul(0.46)).add(N5.vec2(0.25, 0.3)));
    const drift = upper3.a.sub(0.5).mul(0.012);
    const lower2 = N5.texture(knots, p.mul(N5.vec2(0.109, 0.16)).add(this.wind).add(drift));
    const contrast = N5.mix(0.55, 0.285, this.over);
    const den = lower2.r.mul(0.78).add(upper3.a.mul(0.22));
    const cirrus = N5.smoothstep(0.39, 0.69, upper3.r.add(lower2.a.sub(0.5).mul(0.25)));
    const body = N5.smoothstep(contrast.sub(0.047), contrast.add(0.122), den);
    const edge3 = N5.smoothstep(contrast.sub(0.12), contrast.add(0.06), den);
    const away = N5.mix(lower2.b, lower2.g, N5.smoothstep(-0.7, 0.7, this.direction.x));
    const depth = N5.smoothstep(contrast.sub(0.115), contrast.add(0.21), away.mul(0.66).add(den.mul(0.34)));
    const lobe = N5.pow(aim, 9);
    const halo = N5.pow(aim, 65);
    const glow12 = N5.pow(aim, 470);
    const base2 = N5.mix(this.sky, this.zenith, N5.pow(N5.saturate(altitude.mul(1.25)), 0.72));
    const faint = N5.mix(base2, this.bright, cirrus.mul(0.24));
    const facing = this.sun.mul(lobe.mul(0.13).add(halo.mul(0.29)));
    const falloff = N5.oneMinus(this.over.mul(0.88));
    const silver3 = this.sun.mul(N5.oneMinus(depth)).mul(lobe.add(0.13)).mul(0.63);
    const lit = N5.mix(this.bright, this.shadow, depth);
    const shade2 = lit.add(silver3.mul(falloff)).mul(N5.oneMinus(this.rain.mul(N5.float(0.28).add(upper3.r.mul(0.21)))));
    const sky = faint.add(facing.mul(falloff));
    const deck2 = N5.mix(sky, shade2, body.mul(0.84).add(edge3.mul(0.16)));
    const spot = halo.mul(0.15).add(glow12.mul(0.46)).add(disc.mul(1.25));
    const corona = this.sun.mul(spot).mul(N5.oneMinus(body.mul(0.72))).mul(falloff);
    const mist = N5.pow(N5.oneMinus(N5.smoothstep(this.over.mul(0.089), N5.float(0.218).add(this.over.mul(0.186)), ray.y)), N5.float(1.63).sub(this.over.mul(0.63)));
    m.colorNode = N5.mix(deck2, this.haze, mist).add(corona);
  }
  update(c, key2, dir3, over, rain, t2, haze) {
    this.direction.value.copy(dir3);
    this.wind.value.set(-201e-5 * t2, 92e-5 * t2);
    this.shade.value = (key2 === "night" ? 0.161 : key2 === "dusk" ? 0.39 : 0.512) * (1 - over * 0.872);
    this.over.value = over;
    this.rain.value = rain;
    const dusk = key2 === "dusk", night = key2 === "night", warm2 = key2 === "sunset" || dusk;
    const tint2 = new T20.Color(night ? 2571612 : dusk ? 5857923 : warm2 ? 9076360 : 8558250);
    this.zenith.value.set(c.top).lerp(tint2, over * 0.42);
    this.sky.value.set(c.high).lerp(tint2, over * 0.92);
    this.haze.value.copy(haze).multiplyScalar(1 + 0.346 * over);
    this.sun.value.set(c.sun).multiplyScalar(night ? 0.48 : 1.06);
    this.bright.value.set(night ? 6980778 : dusk ? 16756618 : warm2 ? 16766364 : 16774628).lerp(tint2, over * 0.65);
    this.shadow.value.set(night ? 1583168 : dusk ? 6706036 : warm2 ? 9009540 : 10334655).lerp(tint2.multiplyScalar(0.63), over);
  }
};
var HarborSky = class {
  material = new T20.MeshBasicNodeMaterial({ side: T20.BackSide, fog: false, depthWrite: false, toneMapped: false });
  axis = N5.uniform(V());
  wind = N5.uniform(new T20.Vector2());
  high = N5.uniform(new T20.Color());
  horizon = N5.uniform(new T20.Color());
  pale = N5.uniform(new T20.Color());
  dark = N5.uniform(new T20.Color());
  sun = N5.uniform(new T20.Color());
  amber = N5.uniform(new T20.Color());
  radius = N5.uniform(0.023);
  constructor() {
    const m = this.material, field2 = m.map = cloudField(512);
    const ray = N5.normalize(N5.positionWorld.sub(N5.cameraPosition));
    const alt = N5.saturate(ray.y);
    const band2 = N5.smoothstep(-0.041, 0.247, ray.y);
    const sky = N5.mix(this.horizon, this.high, band2);
    const dist = N5.distance(ray, this.axis);
    const glow12 = N5.exp(dist.mul(-4.089));
    const p = ray.xz.div(N5.sqrt(alt.mul(alt).add(0.099)));
    const upper3 = N5.texture(field2, p.mul(N5.vec2(0.163, 0.47)).add(this.wind).add(N5.vec2(0.632, 0.147)));
    const under = N5.texture(field2, p.mul(N5.vec2(0.39, 0.81)).add(this.wind.mul(1.38)).add(N5.vec2(0.2, 0.29)));
    const raw = upper3.r.mul(0.83).add(under.a.mul(0.24));
    const density = N5.smoothstep(0.463, 0.716, raw);
    const fringe = N5.smoothstep(0.412, 0.521, raw).mul(N5.oneMinus(N5.smoothstep(0.517, 0.656, raw)));
    const shadow = N5.smoothstep(0.294, 0.712, upper3.b.mul(0.87).add(under.a.mul(0.25)));
    const edge3 = N5.mix(this.pale, this.dark, shadow).add(this.amber.mul(fringe.mul(0.113)));
    const clouds = N5.mix(sky, edge3, density.mul(0.87).mul(N5.smoothstep(-0.018, 0.106, ray.y)));
    const air = clouds.add(this.amber.mul(glow12.pow(1.7)).mul(N5.float(0.328).sub(density.mul(0.097))));
    const horizontal = N5.abs(ray.y.sub(this.axis.y)).mul(18.5);
    const glare = N5.exp(dist.mul(-36)).mul(0.81).add(glow12.pow(2).mul(N5.exp(horizontal.negate())).mul(0.156));
    const ambient = air.add(this.amber.mul(glare));
    const solar = N5.oneMinus(N5.smoothstep(this.radius.sub(64e-5), this.radius.add(64e-5), dist));
    const limb = N5.smoothstep(this.radius.mul(0.66), this.radius, dist);
    const rim3 = N5.mix(this.sun, this.sun.mul(this.amber.add(0.26)), limb.mul(0.385));
    m.colorNode = N5.mix(ambient, rim3, solar);
  }
  configure(key2, axis) {
    const tones3 = {
      morning: [2448520, 16758636, 16762241, 5464954, 16749603, 16763251],
      noon: [3698608, 11853043, 16383231, 9216955, 16770237, 16776689],
      sunset: [4740238, 16756086, 15965310, 6182011, 16745297, 16763522],
      dusk: [3156829, 15564900, 13858938, 4207191, 16665640, 16751205],
      night: [594470, 3426148, 2504275, 923437, 7242392, 15069692]
    }[key2];
    this.high.value.set(tones3[0]);
    this.horizon.value.set(tones3[1]);
    this.pale.value.set(tones3[2]);
    this.dark.value.set(tones3[3]);
    this.amber.value.set(tones3[4]);
    this.sun.value.set(tones3[5]).multiplyScalar(key2 === "dusk" ? 2.31 : 4.42);
    this.axis.value.copy(axis);
    this.radius.value = key2 === "morning" ? 0.02384 : 0.0173;
  }
  update(t2) {
    this.wind.value.set(-t2 * 182e-5, t2 * 284e-6);
  }
};


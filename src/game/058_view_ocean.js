// src/view/ocean.ts
function oceanField() {
  const n = 256, mask = n - 1;
  const wave = new Float32Array(n * n), chop = new Float32Array(n * n);
  const rand = new Random(1874, "gozzo");
  const table3 = Float32Array.from({ length: n }, (_, i) => Math.cos(TAU * i / n));
  for (let j = 0; j < 44; j++) {
    const w = rand.range(0.5, 1.4);
    const a = Math.round(rand.range(3, 34) * w), b = Math.round(rand.range(-0.427, 0.548) * a);
    const phase = Math.floor(rand.next() * n);
    const mag = 0.79 / Math.sqrt(a * a + b * b);
    for (let z = 0, i = 0; z < n; z++) {
      let u = phase + a * z;
      for (let x = 0; x < n; x++, u += b, i++) {
        wave[i] += table3[u & mask] * mag;
        chop[i] += table3[u * 3 + phase & mask] * 0.0461;
      }
    }
  }
  const rgba = new Uint8Array(n * n * 4);
  for (let z = 0, i = 0; z < n; z++) for (let x = 0; x < n; x++, i++) {
    const dx2 = wave[z * n + (x + 1 & mask)] - wave[z * n + (x - 1 & mask)];
    const dz = wave[(z + 1 & mask) * n + x] - wave[(z - 1 & mask) * n + x];
    rgba[i * 4] = 255 * clamp(0.5 + dx2 * 2.91);
    rgba[i * 4 + 1] = 255 * clamp(0.5 + dz * 0.919);
    rgba[i * 4 + 2] = 255 * clamp(0.5 + wave[i] * 0.445);
    rgba[i * 4 + 3] = 255 * clamp(0.5 + chop[i]);
  }
  const tex = new T6.DataTexture(rgba, n, n);
  tex.minFilter = T6.LinearMipmapLinearFilter;
  tex.magFilter = T6.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  tex.anisotropy = 4;
  return tile(tex);
}
var WaterView = class {
  lights = new Lanterns();
  clock = N2.uniform(0);
  color = N2.uniform(new T6.Color(2647177));
  haze = N2.uniform(new T6.Color(10007741));
  highlight = N2.uniform(new T6.Color(16757610));
  solar = N2.uniform(V(0.85, 0.367, -0.34).normalize());
  ferry = N2.uniform(new T6.Vector4(1e4, 1e4, 1, 0));
  plane;
  constructor(parent, size4 = 3100, promenade = false, berths2) {
    const field2 = sharedTexture(parent, "waves", oceanField), mat7 = new T6.MeshBasicNodeMaterial();
    const uv8 = N2.positionWorld.xz;
    const p = N2.vec2(uv8.x.mul(0.8587).add(uv8.y.mul(0.5125)), uv8.y.mul(0.8587).sub(uv8.x.mul(0.5125)));
    const q2 = N2.vec2(uv8.x.mul(0.6).sub(uv8.y.mul(0.8)), uv8.x.mul(0.8).add(uv8.y.mul(0.6)));
    const cap = N2.texture(field2, q2.mul(0.0584).add(N2.vec2(6e-3, 0.021).mul(this.clock)));
    const swell = N2.texture(field2, p.mul(0.0168).sub(N2.vec2(18e-4, -86e-4).mul(this.clock)));
    const wind2 = N2.texture(field2, uv8.yx.mul(799e-5).add(N2.vec2(324e-5, 51e-5).mul(this.clock)));
    const view = N2.normalize(N2.positionWorld.sub(N2.cameraPosition));
    const a = cap.xy.sub(0.5), b = swell.xy.sub(0.5);
    const short = N2.vec2(a.x.mul(0.6).add(a.y.mul(0.8)), a.y.mul(0.6).sub(a.x.mul(0.8)));
    const long = N2.vec2(b.x.mul(0.8587).sub(b.y.mul(0.5125)), b.y.mul(0.8587).add(b.x.mul(0.5125)));
    const incline = short.mul(0.289).add(long.mul(0.271)).add(wind2.yx.sub(0.5).mul(0.156));
    const normal = N2.normalize(N2.vec3(incline.x, 1, incline.y));
    const fresnel = N2.oneMinus(N2.saturate(N2.dot(view.negate(), normal))).pow(5);
    const height3 = wind2.b.mul(0.283).add(swell.b.mul(0.432)).add(cap.b.mul(0.285));
    const change = height3.sub(0.5).mul(0.637).add(incline.y.mul(0.485));
    const water = N2.mix(this.color.mul(0.631), this.haze, fresnel.mul(0.592).add(0.086));
    const under = water.mul(change.add(0.905));
    const h = N2.normalize(this.solar.sub(view));
    const facing = N2.saturate(N2.dot(normal, h));
    const glint = facing.pow(298).mul(2.421).add(facing.pow(48).mul(0.479));
    const light4 = under.add(this.highlight.mul(glint).mul(N2.smoothstep(0.046, 0.924, cap.a).add(0.09)));
    const axis = this.ferry.zw, side2 = N2.vec2(axis.y.negate(), axis.x);
    const offset = uv8.sub(this.ferry.xy);
    const eye = N2.normalize(view.xz.add(1e-6));
    const behind = N2.dot(offset, eye).negate();
    const rise2 = behind.mul(N2.abs(view.y)).div(N2.max(N2.length(view.xz), 0.105)).add(change.mul(14));
    const beam2 = N2.abs(offset.x.mul(eye.y).sub(offset.y.mul(eye.x)).add(incline.x.mul(29)));
    const span5 = N2.abs(N2.dot(eye, side2)).mul(25).add(8.39);
    const reflect = N2.oneMinus(N2.smoothstep(span5.mul(0.793), span5, beam2)).mul(N2.smoothstep(0, 3, behind)).mul(N2.oneMinus(N2.smoothstep(10.2, 14.4, rise2))).mul(N2.oneMinus(N2.smoothstep(45, 147, behind)));
    const stripe2 = N2.smoothstep(4.5, 6.1, rise2).mul(N2.oneMinus(N2.smoothstep(8.4, 10.3, rise2)));
    const reflected2 = N2.mix(this.color.mul(0.153), this.haze.mul(0.856), stripe2);
    const wet = N2.mix(light4, reflected2, reflect.mul(0.812));
    const along = N2.dot(offset, axis);
    const across = N2.abs(N2.dot(offset, side2).add(change.mul(2.67)));
    const edge3 = N2.abs(across.sub(N2.max(N2.float(34.9).sub(along), 0).pow(0.713).mul(0.864).add(1.3)));
    const bow = N2.oneMinus(N2.smoothstep(0.284, 3.23, edge3)).mul(N2.smoothstep(-72, 17, along)).mul(N2.oneMinus(N2.smoothstep(30.3, 35, along)));
    const screw = N2.oneMinus(N2.smoothstep(2.7, 10.3, across)).mul(N2.smoothstep(-94, -37, along)).mul(N2.oneMinus(N2.smoothstep(-33, -30, along)));
    const wash = cap.a.add(swell.a.mul(0.467)).add(change);
    const foam = N2.max(bow, screw).mul(N2.smoothstep(0.336, 1.147, wash));
    const froth = N2.mix(this.haze.mul(1.442), this.highlight, 0.16);
    const port = this.lights;
    const sails = N2.smoothstep(0.29, 0.829, cap.a.add(change.mul(0.347)));
    const ratio2 = N2.abs(view.y).div(N2.max(0.105, N2.length(view.xz)));
    const litDepth = behind.mul(ratio2).add(change.mul(39));
    const decks2 = N2.oneMinus(N2.smoothstep(1.5, 10.2, N2.abs(litDepth.sub(9.1))));
    const band2 = N2.oneMinus(N2.smoothstep(0.54, 1, beam2.div(span5)));
    const ripple = N2.sin(beam2.mul(3.95).add(change.mul(47))).mul(0.46).add(0.54);
    const ferryLamp = band2.mul(decks2).mul(sails).mul(ripple).mul(N2.smoothstep(2.4, 11, behind)).mul(N2.oneMinus(N2.smoothstep(63, 169, behind))).mul(0.54);
    const point = port.origin.xz.sub(uv8);
    const depth = N2.dot(point, eye);
    const cross2 = N2.abs(point.x.mul(eye.y).sub(point.y.mul(eye.x)).add(incline.x.mul(45)));
    const cone = N2.abs(N2.dot(port.axis, eye)).pow(96);
    const tower = depth.mul(ratio2).add(change.mul(69)).sub(port.origin.y.sub(N2.positionWorld.y));
    const strip2 = N2.oneMinus(N2.smoothstep(0.77, 4.59, cross2)).mul(N2.oneMinus(N2.smoothstep(2.2, 20.8, N2.abs(tower))));
    const flash = strip2.mul(N2.smoothstep(8, 22, depth)).mul(N2.oneMinus(N2.smoothstep(112, 221, depth))).mul(sails).mul(cone.mul(1.89).add(0.174));
    let path2 = ferryLamp.add(flash);
    if (promenade) {
      const reach2 = N2.float(270).sub(uv8.y).div(N2.max(0.04, eye.y));
      const column3 = N2.abs(uv8.x.add(reach2.mul(eye.x)).add(incline.x.mul(51))).sub(61);
      const centre3 = N2.abs(N2.fract(column3.div(10.62).add(0.5)).sub(0.5)).mul(10.62);
      const mask = N2.smoothstep(-2, 0, column3).mul(N2.oneMinus(N2.smoothstep(307, 310, column3)));
      const height4 = reach2.mul(ratio2).add(change.mul(42)).sub(7.281);
      const glitter = mask.mul(N2.oneMinus(N2.smoothstep(0, 3.16, centre3))).mul(N2.smoothstep(0.1, 0.45, eye.y)).mul(N2.oneMinus(N2.smoothstep(0.9, 13, N2.abs(height4)))).mul(sails).mul(N2.oneMinus(N2.smoothstep(61, 203, reach2))).mul(N2.smoothstep(0, 8, reach2));
      path2 = path2.add(glitter.mul(0.42));
    }
    const lamps2 = N2.vec3(1, 0.611, 0.252).mul(path2).mul(port.power);
    const surface4 = N2.mix(wet.add(lamps2), froth, foam);
    if (berths2) {
      const origin = N2.vec2(236, 698), area = N2.vec2(256, 160);
      const mooring = uv8.add(origin);
      const dwell = N2.texture(berths2, mooring.div(area)).r;
      const angle2 = N2.float(1).div(N2.max(ratio2, 0.116));
      const skew = incline.mul(6.15).add(eye.mul(angle2.mul(change.mul(6.1).add(1.293))));
      const seen = N2.texture(berths2, mooring.add(skew).div(area));
      const ray = eye.mul(angle2.mul(change.mul(18).add(4.761))).add(incline.mul(19));
      const glow12 = N2.texture(berths2, mooring.add(ray).div(area)).b;
      const dock = N2.mix(this.color.mul(0.16), this.haze.mul(0.952), seen.g);
      const bronze = N2.vec3(1, 0.52, 0.23).mul(glow12).mul(sails).mul(port.power.mul(1.08));
      const reflected3 = N2.mix(surface4, dock, seen.a.mul(0.77));
      mat7.colorNode = reflected3.mul(N2.oneMinus(dwell.mul(0.578))).add(bronze);
      Object.assign(mat7, { berths: berths2 });
    } else mat7.colorNode = surface4;
    mat7.map = field2;
    this.plane = mesh(parent, new T6.PlaneGeometry(size4, size4), mat7, 0, 0, 0, false);
    this.plane.rotation.x = -Math.PI / 2;
  }
  update(t2, subject, zone, light4 = "morning", cloud = 0) {
    const q2 = sail(subject, t2, zone);
    this.clock.value = t2;
    this.lights.update(t2, light4, cloud);
    this.ferry.value.set(q2.x, q2.z, q2.fx, q2.fz);
  }
};


// src/view/audience.ts
const T85=__webgpu;
const N17=__tsl;
var silver2 = 8885657;
var navy = 1384749;
var orange = 14633244;
var shirts = [2114400, 15025433, 15657694, 9218477, 8797748, 14204324, 2174010, 6651802, 2389619, 3694519, 15837746, 2122382, 4415824, 8922151, 3686726, 15297065];
var skins = [11432785, 12947042, 15842704, 7621938, 8537641, 13932140, 15247993];
var faces = [2365202, 4663832, 3481114, 15448177, 1709846, 11181189, 2301989];
var pants = [2304305, 3422280, 3495795, 7759953, 4540229, 2434086];
var fanCount = shirts.length;
var seatedY = 0.418;
function seatFrame(slim) {
  const f = new Figure();
  f.slim ||= slim;
  // From a distance the seats' legs are hidden behind the row in front.
  for (const x of f.slim ? [] : [-0.157, 0.157]) {
    f.joint(silver2, [x, 5e-3, -0.109], [x, 0.401, -0.133], 0.027, 0.026, 4);
    f.joint(silver2, [x, 0.37, -0.132], [x, 0.765, -0.226], 0.022, 0.024, 4);
    f.joint(silver2, [x, 0.36, -0.135], [x, 0.38, 0.098], 0.023, 0.018, 4);
  }
  f.loft(13290962, 10, [[0, 0.367, -0.018, 0.187, 0.171], [0, 0.393, -0.011, 0.238, 0.218], [0, seatedY, -0.02, 0.237, 0.212]]);
  f.loft(16119016, 8, [[0, 0.44, -0.161, 0.212, 0.046], [0, 0.72, -0.207, 0.237, 0.057], [0, 0.823, -0.218, 0.204, 0.04]]);
  return f.finish("Terrace chair", true);
}
function fan(index2, fast = false, slim = false) {
  const rng = new Random(3481 + index2 * 27), f = new Figure();
  // From the road a hand or a hat's brim is a pixel of a phone's.
  if (f.slim) f.least = 0.12;
  f.slim ||= slim;
  const shirt = f.cloth = shirts[index2], skin2 = rng.pick(skins), trousers2 = rng.pick(pants), hair2 = rng.pick(faces);
  const dark3 = rng.pick([tire, navy, 3153435]), white2 = rng.pick([15723491, 11910848, 16050631]);
  const h = rng.range(0.908, 1.098), broad = rng.range(0.88, 1.08);
  const hat = index2 % 3 === 1 || index2 % 4 === 2;
  const slope2 = rng.range(-0.041, 0.076), lean = rng.range(-0.037, 0.035);
  const hem = seatedY + 0.085, shoulder2 = hem + 0.473 * h, neck2 = hem + 0.558 * h;
  const head = neck2 + 0.166 * h;
  const face4 = slope2 + 0.032;
  const mode = index2 % 6;
  for (const s of [-1, 1]) {
    const x = 0.108 * s;
    const k = [x * 1.19, hem - 0.023, 0.264], ankle = [x * 1.22, 0.084, 0.26 + rng.range(-0.055, 0.033)];
    f.joint(trousers2, [x * 0.868, hem, -0.071], k, 0.092, 0.083, 6);
    f.joint(trousers2, k, ankle, 0.073, 0.054, 6);
    if (!f.slim) f.loft(dark3, 6, [[ankle[0], 0, ankle[2] + 0.039, 0.066, 0.119], [ankle[0], 0.063, ankle[2] + 0.044, 0.073, 0.125], [ankle[0], 0.119, ankle[2], 0.059, 0.065]]);
  }
  f.loft(shirt, 8, [
    [0, hem - 0.087, -0.019, 0.132, 0.106],
    [0, hem + 0.039, -0.022, 0.182 * broad, 0.133],
    [lean * 0.71, shoulder2 - 0.104, slope2 * 0.77, 0.196 * broad, 0.139],
    [lean, shoulder2, slope2, 0.222 * broad, 0.129],
    [lean, shoulder2 + 0.066, slope2, 0.095, 0.097]
  ]);
  if (index2 % 3 === 0) {
    f.loft(white2, 8, [[lean * 0.74, shoulder2 - 0.14, slope2 * 0.68, 0.202 * broad, 0.147], [lean * 0.91, shoulder2 - 0.081, slope2 * 0.812, 0.211 * broad, 0.145]]);
  }
  f.joint(skin2, [lean, shoulder2 + 0.03, slope2], [lean, head - 0.07, face4], 0.068, 0.067, 6);
  f.head = 1;
  f.loft(skin2, 8, [
    [lean, head - 0.144, face4 + 0.033, 0.054, 0.064],
    [lean, head - 0.041, face4, 0.098, 0.122],
    [lean, head + 0.041, face4 - 6e-3, 0.113, 0.121],
    [lean, head + 0.142, face4 - 0.016, 0.073, 0.079]
  ]);
  if (!fast) {
    f.bevel(skin2, lean, head - 0.013, face4 + 0.113, 0.021, 0.032, 0.029, 6);
    const beard = index2 % 5 === 1;
    if (beard) f.loft(hair2, 8, [[lean, head - 0.152, face4 + 0.037, 0.053, 0.067], [lean, head - 0.108, face4 + 0.021, 0.085, 0.093], [lean, head - 0.054, face4 + 0.018, 0.092, 0.111]]);
    f.bevel(beard ? 3152407 : 6761769, lean, head - 0.078, face4 + (beard ? 0.127 : 0.114), 0.033, 8e-3, 0.012, 5);
    for (const s of [-1, 1]) f.bevel(skin2, lean + s * 0.107, head - 0.018, face4 - 0.017, 0.019, 0.039, 0.024, 5);
  }
  const cap = hat ? rng.pick([shirt, navy, orange, white2]) : hair2;
  f.loft(cap, 8, [
    [lean, head + 0.017, face4 - 0.038, 0.104, 0.109],
    [lean, head + 0.094, face4 - 0.023, 0.123, 0.139],
    [lean, head + 0.154, face4 - 0.022, 0.079, 0.08]
  ]);
  if (hat) f.bevel(cap, lean, head + 0.061, face4 + 0.111, 0.116, 0.018, 0.102);
  if (!fast && index2 % 5 === 0) f.bevel(hair2, lean, head - 0.054, face4 - 0.142, 0.101, 0.102, 0.076);
  if (index2 % 4 !== 3 || fast) {
    f.bevel(1384747, lean, head + 0.013, face4 + 0.086, 0.113, 0.031, 0.048, 8);
    if (!fast && index2 % 3 !== 2) f.bevel(4084057, lean, head + 0.028, face4 + 0.098, 0.107, 7e-3, 0.038, 6);
  } else for (const s of [-1, 1]) {
    f.bevel(2300695, lean + s * 0.042, head + 0.015, face4 + 0.104, 0.013, 9e-3, 0.012, 4);
    f.bevel(hair2, lean + s * 0.042, head + 0.034, face4 + 0.106, 0.028, 6e-3, 0.012, 5);
  }
  f.head = 0;
  for (const s of [-1, 1]) {
    const arm3 = [lean + s * 0.169 * broad, shoulder2 - 0.034, slope2];
    const cheers = mode === 0 && s === 1 || mode === 2 && s === -1 || mode === 5;
    const filming = mode === 4;
    const joint2 = cheers ? [s * 0.239, shoulder2 + 0.072, slope2 + 0.24] : filming ? [s * 0.189, shoulder2 - 0.105, 0.237] : [s * 0.226, shoulder2 - 0.251, 0.098];
    const hand2 = cheers ? [s * 0.187, shoulder2 + 0.337, slope2 + 0.257] : filming ? [s * 0.073, shoulder2 + 0.109, 0.307] : [s * (mode === 3 ? 0.16 : 0.087), hem + 0.107, 0.27];
    f.joint(shirt, arm3, joint2, 0.082, 0.063, 6);
    if (cheers) f.pivot = joint2;
    f.joint(index2 % 3 === 0 ? shirt : skin2, joint2, hand2, 0.062, 0.039, 6);
    f.bevel(skin2, ...hand2, 0.049, 0.064, 0.045, 6);
    if (cheers && !fast) f.bevel(skin2, hand2[0] - s * 0.033, hand2[1] + 6e-3, hand2[2] + 0.031, 0.024, 0.037, 0.024, 5);
    f.pivot = void 0;
  }
  if (mode === 4) f.loft(1316889, 6, [[0, shoulder2 + 0.092, 0.33, 0.093, 0.018], [0, shoulder2 + 0.197, 0.33, 0.093, 0.018]]);
  return f.finish("Seated " + index2, true);
}
var Audience = class {
  choices;
  near;
  far;
  rng = new Random(280413);
  time = N17.uniform(0);
  poses;
  constructor(root, fast) {
    this.fast = fast;
    const lod = this.choices = new T85.LOD(), a = new T85.Group(), b = new T85.Group();
    root.add(lod);
    lod.position.set(0, 6, -18);
    lod.addLevel(a, 0);
    lod.addLevel(b, globalThis.__matrixLite ? 74 : fast ? 88 : 156, 0.08);
    const near = this.near = new Kit(a, fast);
    this.far = new Kit(b, true);
    near.place(0, 0, 18);
    this.far.place(0, 0, 18);
    near.shapes.set("chair", seatFrame());
    const base2 = mat(16777215, 0.73, 0.113, { vertexColors: true });
    base2.name = "Chairs";
    near.materials.set("pan", base2);
    const cloth = new T85.MeshStandardNodeMaterial({ color: 16777215, roughness: 0.899, vertexColors: true });
    cloth.name = "Audience";
    near.materials.set("jersey", cloth);
    const pivot = N17.attribute("pivot", "vec2");
    const pos = N17.positionGeometry;
    const phase = N17.float(N17.instanceIndex).mul(2.119).add(N17.positionLocal.x.sub(pos.x).mul(0.23));
    const t2 = this.time.mul(N17.sin(phase).mul(0.492).add(3.24)).add(phase);
    const angle2 = N17.sin(t2).mul(0.246).mul(N17.step(0, pivot.y));
    const v = pos.xy.sub(pivot), cs = N17.cos(angle2), sn = N17.sin(angle2);
    const spin2 = N17.vec2(v.x.mul(cs).sub(v.y.mul(sn)), v.y.mul(cs).add(v.x.mul(sn)));
    const panel5 = N17.attribute("features", "vec2");
    const watching = N17.sin(phase.mul(1.391)).mul(0.319).add(N17.sin(this.time.mul(0.932).add(phase.mul(0.86))).mul(0.149));
    const torso = N17.sin(phase).mul(0.054).mul(N17.smoothstep(0.506, 0.94, pos.y));
    const turn = torso.add(watching.mul(panel5.x));
    const x = pos.x.add(spin2.x.sub(v.x)), z = pos.z.sub(0.023);
    const moved = N17.vec3(
      N17.cos(turn).mul(x).add(N17.sin(turn).mul(z)).sub(pos.x),
      spin2.y.sub(v.y),
      N17.cos(turn).mul(z).sub(N17.sin(turn).mul(x)).sub(z)
    );
    cloth.positionNode = N17.positionLocal.add(moved);
    const tone = N17.varying(N17.sin(phase.mul(1.72)).mul(panel5.y));
    cloth.colorNode = N17.vec3(1).add(N17.vec3(-0.22, 0.19, 0.274).mul(tone));
    this.poses = fast ? 9 : fanCount;
    for (let j = 0; j < this.poses; j++) near.shapes.set("person" + j, fan(j, fast));
  }
  row(x, y, z, index2) {
    const seatY = y - 0.0245, back = z - 0.088;
    const tint2 = index2 % 4 < 2 ? 3371169 : 12040891;
    for (let i = 0; i < 22; i++) {
      const px2 = x + (i - 10.5) * 0.661;
      if (!index2 && Math.abs(x) <= 32 && i >= 9 && i <= 12) continue;
      this.near.unit("chair", tint2, px2, seatY, back, 1, 1, 1, "pan", void 0, false);
      const rng = this.rng;
      if (rng.next() < 0.149) continue;
      const id = Math.floor(rng.next() * this.poses);
      const shade2 = new T85.Color(rng.pick([15921407, 16773094, 15135999, 16774380, 16776943])).multiplyScalar(rng.range(0.798, 1.256));
      this.near.unit("person" + id, shade2, px2, seatY, back, 1, 1, 1, "jersey", void 0, false);
      this.far.unit("stone", shirts[id], px2, seatY + 0.771, back, 0.465, 0.918, 0.373, "shell", void 0, false);
      this.far.unit("stone", skins[id % skins.length], px2, seatY + 1.171, back, 0.244, 0.371, 0.262, "shell", void 0, false);
    }
  }
  finish() {
    const a = this.near.commit().root;
    this.far.commit();
    if (globalThis.__matrixLite) return;
    // The same people on the same seats, a little less finely made: from a few cars' lengths on nobody can tell.
    const b = new T85.Group();
    for (const near of a.children) {
      const slim = near.geometry.name === "Terrace chair" ? seatFrame(true) : fan(Number(near.geometry.name.slice(7)), this.fast, true);
      const m = new Crowd(slim, near.material, 1);
      m.count = near.count;
      m.instanceMatrix = near.instanceMatrix;
      m.instanceColor = near.instanceColor;
      for (let i = 0; i < 4; i++) m.geometry.setAttribute("place" + i, near.geometry.attributes["place" + i]);
      m.boundingSphere = near.boundingSphere;
      m.castShadow = near.castShadow;
      m.receiveShadow = near.receiveShadow;
      b.add(m);
    }
    this.choices.addLevel(b, 26, 0.08);
  }
  update(t2) {
    this.time.value = t2;
  }
};


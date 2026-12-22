// src/view/lantern.ts
const T5=__webgpu;
const N=__tsl;
var rotationTime = 17.8;
function bearing(t2) {
  return 0.411 + TAU * t2 / rotationTime;
}
function portLight(light4, cloud) {
  return light4 === "night" ? 1 : light4 === "dusk" ? 0.734 : light4 === "sunset" ? 0.26 : clamp((cloud - 0.41) * 0.45);
}
var Lanterns = class {
  origin = N.uniform(V(1e4, 0, 1e4));
  axis = N.uniform(new T5.Vector2(1, 0));
  power = N.uniform(0);
  scatter = N.uniform(0);
  salons = [];
  beam;
  optic;
  update(t2, key2, cloud) {
    const a = bearing(t2), gain = portLight(key2, cloud);
    this.axis.value.set(Math.cos(a), Math.sin(a));
    this.power.value = gain;
    this.scatter.value = gain * (0.47 + 0.76 * cloud);
    for (const deck2 of this.salons) {
      const glass12 = deck2.material;
      glass12.opacity = gain;
      deck2.visible = gain > 0;
    }
    if (this.beam) this.beam.visible = gain > 0;
    if (this.optic) this.optic.rotation.y = -a;
  }
  tower(parent, iron3, fast) {
    const pivot = this.optic = group(parent, 0, 22.38, 0);
    pivot.userData.moves = true;
    pivot.getWorldPosition(this.origin.value);
    const glass12 = new T5.MeshBasicNodeMaterial();
    const local2 = N.positionLocal;
    const bands = N.fract(local2.y.abs().sub(0.216).div(0.081));
    const relief = N.smoothstep(0.216, 0.235, local2.y.abs()).mul(N.smoothstep(0.16, 0.94, bands));
    const axle = N.vec3(this.axis.x, 0, this.axis.y);
    const direct = N.normalize(N.cameraPosition.sub(this.origin));
    const viewer = N.abs(N.dot(axle, direct));
    const window2 = N.abs(N.normalize(local2.xz).x);
    const outer = N.vec3(0.028, 0.065, 0.079).add(N.vec3(0.19, 0.291, 0.258).mul(relief));
    const ringLight = relief.mul(0.71).add(0.29);
    const lens = window2.pow(5).mul(0.75).add(0.126);
    const glow12 = lens.mul(viewer.pow(174).mul(11).add(viewer.pow(8).mul(0.66)).add(0.257));
    glass12.colorNode = outer.add(N.vec3(1, 0.769, 0.425).mul(ringLight).mul(glow12).mul(this.power.mul(1.5).add(0.571)));
    const profile2 = [];
    for (let side2 = -1; side2 <= 1; side2 += 2) {
      const half2 = [];
      for (let j = 0; j <= 5; j++) half2.push(new T5.Vector2(1.237 + 0.076 * Math.cos(Math.PI * j / 10), 0.216 * j / 5 * side2));
      for (let j = 0; j < 9; j++) {
        half2.push(new T5.Vector2(1.216, 0.223 * side2 + 0.081 * j * side2), new T5.Vector2(1.284 - 3e-3 * j, 0.291 * side2 + 0.081 * j * side2));
      }
      profile2.push(...side2 === 1 ? half2.slice(1) : half2.reverse());
    }
    const prism2 = mesh(pivot, new T5.LatheGeometry(profile2, fast ? 24 : 60), glass12, 0, 0, 0, false);
    prism2.name = "dioptric";
    for (const s of [-1, 1]) {
      cyl(pivot, iron3, 1.41, 0.143, 0, s * 0.997, 0);
      ring(pivot, iron3, 1.293, 0.028, 0, s * 0.603, 0, "y", 32);
    }
    const mist = new T5.MeshBasicNodeMaterial();
    mist.transparent = true;
    mist.depthWrite = false;
    mist.fog = false;
    mist.blending = T5.AdditiveBlending;
    const hit2 = N.positionWorld.sub(this.origin);
    const ray = N.normalize(N.positionWorld.sub(N.cameraPosition));
    const dir3 = N.dot(axle, ray);
    const cross2 = ray.sub(axle.mul(dir3));
    const ortho = hit2.sub(axle.mul(N.dot(hit2, axle)));
    const chord = N.max(0, N.dot(ortho, cross2).negate().div(N.dot(cross2, cross2).add(35e-5)));
    const closest = hit2.add(ray.mul(chord));
    const d = N.dot(closest, axle);
    const depth = N.abs(d);
    const fraction = N.length(closest.sub(axle.mul(d))).div(depth.mul(0.057).add(0.94));
    const inside = N.oneMinus(N.smoothstep(0.017, 1, fraction));
    const end2 = N.oneMinus(N.smoothstep(12, 129, depth));
    const dust = N.smoothstep(1, 4, depth).mul(end2).mul(inside).mul(this.scatter);
    const energy = N.float(0.228).div(depth.mul(0.027).add(1)).add(0.053);
    const distance4 = N.length(hit2.sub(N.cameraPosition.sub(this.origin)));
    const falloff = N.oneMinus(N.smoothstep(124, 519, distance4));
    mist.colorNode = N.vec3(1, 0.835, 0.573);
    mist.opacityNode = dust.mul(energy).mul(falloff);
    const tube = new T5.LatheGeometry([new T5.Vector2(8.52, -132), new T5.Vector2(0.981, 0), new T5.Vector2(8.52, 132)], 24).rotateZ(-Math.PI / 2);
    const beam2 = this.beam = mesh(pivot, tube, mist, 0, 0, 0, false);
    beam2.name = "mist";
    beam2.visible = false;
    beam2.renderOrder = 1;
  }
  ship(parent) {
    const light4 = deckLights();
    this.salons.push(light4);
    light4.visible = false;
    parent.add(light4);
  }
};
function deckLights() {
  const pos = [], colors2 = [], faces2 = [];
  const rng = new Random(15364, "cabins");
  const pane = (x, y, z, side2, w, h, bridge = false, end2 = false) => {
    if (!bridge && rng.next() < (y < 8 ? 0.47 : 0.173)) return;
    const c = new T5.Color(bridge ? rng.pick([10076089, 10864860, 13490382]) : rng.pick([16561001, 16761969, 16767126, 16771773, 16769442]));
    const value = bridge ? rng.range(0.396, 0.863) : rng.range(0.441, 1.69);
    const open = bridge ? 0.97 : rng.range(0.54, 1);
    const line5 = rng.range(0.21, 0.49);
    const rows2 = [[0, 0.1], [line5 - 0.06, 0.235], [line5, 1], [0.832, 1.22], [0.968, 1.48], [1, 0.57]];
    const cols = [[0, 0.164], [1 - open, 0.351], [1 - open * 0.944, 1], [0.941, 0.89], [1, 0.351]];
    const start2 = pos.length / 3;
    for (let i = 0; i < cols.length; i++) for (let j = 0; j < rows2.length; j++) {
      const [s, u] = cols[i], [t2, v] = rows2[j], a = side2 * w * (s - 0.5);
      if (end2) pos.push(x, y + h * (t2 - 0.5), z - a);
      else pos.push(x + a, y + h * (t2 - 0.5), z);
      const k = value * u * v;
      colors2.push(c.r * k, c.g * k, c.b * k);
      const b = start2 + i * rows2.length + j, d = b + rows2.length;
      if (j < rows2.length - 1 && i < cols.length - 1) faces2.push(b, d, d + 1, b, d + 1, b + 1);
    }
  };
  for (const s of [-1, 1]) {
    for (let j = 0; j < 33; j++) {
      const x = -29 + j * 1.5;
      pane(x + 0.75, 9.2, s * 7.619, s, 1.326, 0.853);
      if (j < 12 || j > 23) pane(x, 6.9, s * 7.629, s, 0.824, 0.642);
    }
    pane(20.5, 6.9, s * 7.629, s, 0.824, 0.642);
    for (let j = 0; j < 24; j++) pane(-18 + (j + 0.5) * 1.51, 11.32, s * 7.122, s, 1.26, 0.918);
    for (let j = 0; j < 5; j++) pane(14.3 + (j + 0.5) * 1.04, 13.24, s * 8.497, s, 0.914, 0.886, true);
  }
  for (let j = 0; j < 8; j++) {
    const a = j - 3.5;
    pane(20.81, 13.2, a * 2, 1, 1.56, 1.064, true, true);
    pane(-20.13, 11.041, a * 1.67, -1, 1.224, 0.902, false, true);
    pane(22.629, 9.2, a * 1.829, 1, 1.294, 0.911, false, true);
    pane(-30.665, 9.43, a * 1.807, -1, 1.346, 0.751, false, true);
  }
  const geometry = new T5.BufferGeometry();
  geometry.setAttribute("position", new T5.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new T5.Float32BufferAttribute(colors2, 3));
  geometry.setIndex(faces2);
  geometry.computeVertexNormals();
  const glass12 = unlit(16777215, { vertexColors: true, transparent: true, depthWrite: false });
  glass12.name = "salon";
  const deck2 = new T5.Mesh(geometry, glass12);
  deck2.name = "salons";
  return deck2;
}


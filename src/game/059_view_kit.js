// src/view/kit.ts
const T7=__webgpu;
var Y2 = V(0, 1, 0);
var rot = new T7.Quaternion();
var trans = new T7.Matrix4();
var orient = new T7.Euler();
var Kit = class {
  constructor(root, fast = false, seed = 19) {
    this.root = root;
    this.fast = fast;
    this.rng = new Random(seed, "kit");
    this.shapes.set("cube", new T7.BoxGeometry(1, 1, 1));
    this.shapes.set("rod", new T7.CylinderGeometry(0.5, 0.5, 1, fast ? 6 : 10));
    this.shapes.set("mast", new T7.CylinderGeometry(0.245, 0.5, 1, 8));
    this.shapes.set("cone", new T7.ConeGeometry(0.5, 1, 8));
    this.shapes.set("bulb", new T7.SphereGeometry(0.5, fast ? 5 : 10, fast ? 4 : 7));
    this.shapes.set("stone", new T7.IcosahedronGeometry(0.5, 0));
    this.shapes.set("crown", weld(new T7.IcosahedronGeometry(0.5, 1)));
    this.shapes.set("panel", new T7.PlaneGeometry(1, 1));
    this.materials.set("shell", mat(16777215, 0.84));
    this.materials.set("steel", mat(16777215, 0.454, 0.461));
    this.materials.set("glass", mat(16777215, 0.167, 0.59));
    this.materials.set("light", unlit(16777215));
    this.materials.set("land", mat(16777215, 1));
    for (const [name2, m] of this.materials) m.name = name2;
  }
  root;
  fast;
  units = /* @__PURE__ */ new Map();
  materials = /* @__PURE__ */ new Map();
  shapes = /* @__PURE__ */ new Map();
  frame = new T7.Matrix4();
  rng;
  place(x = 0, y = 0, z = 0, yaw = 0, pitch2 = 0, roll = 0) {
    this.frame.makeRotationFromEuler(orient.set(-roll, -yaw, pitch2, "YZX"));
    this.frame.setPosition(x, y, z);
  }
  unit(shape, color5, x, y, z, sx, sy, sz, material = "shell", rotation2, cast2 = true) {
    const key2 = shape + "/" + material + "/" + (cast2 ? 1 : 0);
    if (!this.units.has(key2)) this.units.set(key2, { g: this.shapes.get(material) ?? this.shapes.get(shape), m: this.materials.get(material), instances: [], colors: [], cast: cast2 });
    if (rotation2) trans.makeRotationFromQuaternion(rotation2);
    else trans.identity();
    trans.scale(V(sx, sy, sz)).setPosition(x, y, z).premultiply(this.frame);
    const u = this.units.get(key2);
    u.instances.push(trans.clone());
    u.colors.push(new T7.Color(color5));
  }
  solid(color5, w, h, d, x, y, z, material = "shell", yaw = 0, pitch2 = 0, roll = 0, cast2 = true) {
    this.unit("cube", color5, x, y, z, w, h, d, material, yaw || pitch2 || roll ? rot.setFromEuler(orient.set(-roll, -yaw, pitch2, "YZX")) : void 0, cast2);
  }
  pole(color5, r, h, x, y, z, material = "steel", taper = false) {
    this.unit(taper ? "mast" : "rod", color5, x, y, z, 2 * r, h, 2 * r, material);
  }
  beam(color5, a, b, w, d = w, material = "steel", cylinder = false) {
    const start2 = V(...a), end2 = V(...b), diff = end2.clone().sub(start2), mid2 = start2.lerp(end2, 0.5);
    const q2 = rot.setFromUnitVectors(Y2, diff.clone().normalize());
    this.unit(cylinder ? "rod" : "cube", color5, mid2.x, mid2.y, mid2.z, w, diff.length(), d, material, q2);
  }
  card(key2, x, y, z, w, h, face4, pitch2 = 0, color5 = 16777215) {
    this.unit("panel", color5, x, y, z, w, h, 1, key2, rot.setFromEuler(orient.set(pitch2, Math.PI / 2 - face4, 0, "YXZ")), false);
  }
  decal(key2, w, h, draw, lit = false, cut2 = 0, common = false, later = false) {
    if (this.materials.has(key2)) return;
    const map = common ? sharedTexture(this.root, `sign/${key2}/${w}/${h}`, () => fabric(w, h, draw)) : fabric(w, h, draw, true, false, "", later);
    const props = { map, alphaTest: cut2, side: T7.DoubleSide };
    // A sign lies millimetres in front of its board. From far away the graphics chip can't tell the two apart.
    if (!cut2) Object.assign(props, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    const m = lit ? unlit(16777215, props) : mat(16777215, 0.6, 0.116, props);
    m.name = key2;
    this.materials.set(key2, m);
  }
  common(key2, w, h, draw, lit = false, cut2 = 0) {
    this.decal(key2, w, h, draw, lit, cut2, true);
  }
  commit() {
    for (const unit of this.units.values()) {
      const count2 = unit.instances.length;
      if (!count2) continue;
      const inst = new Crowd(unit.g, keyedMap(unit.m), count2);
      for (let i = 0; i < count2; i++) {
        inst.setMatrixAt(i, unit.instances[i]);
        inst.setColorAt(i, unit.colors[i]);
      }
      inst.castShadow = unit.cast;
      inst.receiveShadow = true;
      inst.computeBoundingSphere();
      this.root.add(inst);
    }
    this.units.clear();
    return this;
  }
};
var chalk = 15460574;
var slate = 2897988;
var signal = 14895403;
var blue = 2313071;
var sandstone = 13155485;
var steel = 10068898;
var tire = 2304044;
var ochre = 14326598;
var cream = 16772562;
function clubText(ctx, w, h, ink7, title2 = "CALA SERA", emblem2 = true) {
  ctx.save();
  ctx.fillStyle = ink7;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.translate(w * 0.5, h * 0.54);
  ctx.transform(1, 0, -0.186, 1, 0, 0);
  ctx.font = "1000 " + Math.min(h * 0.7, w / (title2.length * 0.82)) + "px Arial";
  ctx.letterSpacing = w * 9e-3 + "px";
  ctx.fillText(title2, emblem2 ? w * 0.059 : 0, 0, w * (emblem2 ? 0.745 : 0.95));
  if (emblem2) {
    ctx.fillStyle = "#ff4c2b";
    const dx2 = w * 0.022;
    ctx.fillRect(-w * 0.42, -h * 0.325, dx2 * 1.8, h * 0.566);
    ctx.fillRect(-w * 0.42 + dx2 * 2.5, -h * 0.325, dx2 * 0.81, h * 0.566);
  }
  ctx.restore();
}
function signage(k) {
  k.common("header", 2048, 256, (g, w, h) => {
    g.fillStyle = "#152831";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#2f4853";
    for (let j = 0; j < 8; j++) g.fillRect(0, h * j / 8, w, 1.7);
    g.fillStyle = "#ff4526";
    g.fillRect(0, 0, w, 0.036 * h);
    clubText(g, w, h, "#fbf7ed");
  });
  for (const [i, bg, fg] of [[0, "#e54a2c", "#fff9ec"], [1, "#faf4db", "#19282e"], [2, "#18354d", "#ffecd3"], [3, "#1c463f", "#dfffc3"]]) {
    k.common("wall" + i, 1024, 180, (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      clubText(g, w, h, fg, i === 2 ? "SERA  26" : i === 3 ? "VELA   R" : "CALA SERA", i % 2 === 1);
      g.fillStyle = fg;
      g.fillRect(0, h - 11, w, 3);
      for (let j = 0; j < 22; j++) {
        g.fillStyle = "rgba(0,0,0,.05)";
        g.fillRect(j * w / 22, 0, 3, h);
      }
    });
  }
  k.common("chevron", 128, 128, (g, w, h) => {
    g.fillStyle = "#efdfac";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#111b20";
    g.beginPath();
    g.moveTo(12, 0);
    g.lineTo(65, 0);
    g.lineTo(118, 64);
    g.lineTo(65, 128);
    g.lineTo(12, 128);
    g.lineTo(66, 64);
    g.fill();
  });
  const cell = 256, row2 = 154;
  k.common("bays", 4 * cell, 4 * row2, (g, W, H) => {
    g.fillStyle = "#243a43";
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      g.save();
      g.translate(cell * (i % 4), row2 * Math.floor(i / 4));
      g.fillStyle = "#fff3de";
      g.font = "bold italic 136px Arial";
      g.textAlign = "center";
      g.fillText(String(i + 1).padStart(2, "0"), cell / 2, 123);
      g.fillStyle = "#ea502a";
      g.fillRect(2, 0, 16, row2);
      g.restore();
    }
  });
  for (let i = 0; i < 14; i++) {
    const g = new T7.PlaneGeometry(1, 1), p = g.attributes.uv;
    for (let j = 0; j < p.count; j++) p.setXY(j, (p.getX(j) * 0.976 + 0.012 + i % 4) / 4, (p.getY(j) * 0.962 + 0.019 + 3 - Math.floor(i / 4)) / 4);
    const name2 = "bay" + (i + 1);
    k.shapes.set(name2, g);
    k.materials.set(name2, k.materials.get("bays"));
  }
  for (const n of [150, 100, 50]) {
    k.common("board" + n, 384, 256, (g, w, h) => {
      g.fillStyle = "#f9f6e8";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#181e21";
      g.font = "bold 193px Arial";
      g.textAlign = "center";
      g.fillText(String(n), w / 2, 194);
      g.fillStyle = "#d53819";
      g.fillRect(0, h - 26, w, 26);
    });
  }
}


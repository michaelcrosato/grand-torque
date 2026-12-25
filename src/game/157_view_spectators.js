// src/view/spectators.ts
var jackets = [12046038, 8402972, 5004663, 2979989, 13709353, 11844728, 15195602, 3557439, 15250001, 3490144, 2435627, 3884416];
var skin = [15842706, 8209714, 11892051, 16174506, 13010525];
var hair = [3351320, 8676162, 14538952, 2826008, 1642252];
var marshal = 15484178;
var Extras = class {
  constructor(root, fast) {
    this.root = root;
    this.k = new Kit(root, fast, 413);
    const m = mat(16777215, 0.811, 0, { vertexColors: true });
    m.name = "Work boots";
    this.k.shapes.set("shoe", shoes());
    this.k.materials.set("sole", m);
  }
  root;
  k;
  arms = [];
  groups = /* @__PURE__ */ new Map();
  sleeves;
  fists;
  person(x, y, z, yaw, staff = false, waves = true) {
    const k = this.k, r = k.rng;
    k.place(x, y, z, yaw);
    const h = r.range(0.906, 1.076), tint2 = staff ? marshal : r.pick(jackets), head = r.pick(skin);
    const trousers2 = staff ? marshal : r.pick([slate, 3359586, 9141349, 4211014, 2172204]);
    const tone = staff ? chalk : r.pick(hair);
    const cap = staff || r.next() < 0.31;
    const lean = r.range(-0.082, 0.063);
    const sides2 = [];
    for (const side2 of [-1, 1]) {
      const knee = [r.range(0.013, 0.094), h * 0.492, 0.115 * side2];
      const ankle = [r.range(-0.181, 0.091), 0.089, 0.152 * side2];
      k.unit("shoe", 16777215, ankle[0], -15e-4, ankle[2], 1, 1, 1, "sole");
      const wave = waves && (side2 > 0 || !staff && r.next() < 0.64);
      const elbow = [wave ? 0.151 : 0.034, h * (wave ? 1.555 : 1.106), side2 * (wave ? 0.45 : 0.264)];
      if (wave) this.arms.push({ elbow: V(...elbow).applyMatrix4(k.frame), side: side2, phase: r.next() * TAU, azimuth: yaw, skin: staff ? cream : head, sleeve: staff ? marshal : head, marshal: staff });
      sides2.push({ elbow, wave, knee, ankle });
    }
    const sector = Math.floor(x / 33) * 1024 + Math.floor(z / 33);
    let profile2 = this.groups.get(sector);
    if (!profile2) {
      profile2 = new Figure();
      profile2.least = 0.075;
      this.groups.set(sector, profile2);
    }
    const first = profile2.vertices.length;
    outfit(profile2, { h, shirt: tint2, head, trousers: trousers2, hair: tone, cap, lean, staff }, sides2, k.fast);
    const p = V();
    for (let j = first; j < profile2.vertices.length; j += 3) p.fromArray(profile2.vertices, j).applyMatrix4(k.frame).toArray(profile2.vertices, j);
  }
  finish() {
    this.k.commit();
    const material = mat(16777215, 0.781, 0, { vertexColors: true });
    material.name = "Trackside";
    for (const profile2 of this.groups.values()) mesh(this.root, profile2.finish("Standing"), material);
    this.groups.clear();
    const sleeves = this.sleeves = new Crowd(sleeve2(), material, this.arms.length);
    const fists = this.fists = new Crowd(raisedHand(), material, this.arms.length);
    for (const m of [sleeves, fists]) {
      m.receiveShadow = true;
      m.castShadow = false;
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(T68.DynamicDrawUsage);
      this.root.add(m);
    }
    this.arms.forEach((a, i) => {
      sleeves.setColorAt(i, new T68.Color(a.sleeve));
      fists.setColorAt(i, new T68.Color(a.skin));
    });
    this.update(0);
  }
  update(t2) {
    const m = new T68.Matrix4(), q2 = new T68.Quaternion(), arm3 = V(), centre3 = V(), axis = V(0, 1, 0), dims = V(1, 0.334, 1);
    this.arms.forEach(({ elbow, side: side2, phase, azimuth: azimuth2, marshal: marshal2 }, i) => {
      const a = 0.644 * Math.sin(phase + t2 * (marshal2 ? 4.12 : 5.28 + phase * 0.24)), s = Math.sin(a) * side2;
      const co = Math.cos(azimuth2), si = Math.sin(azimuth2), forward = 0.255 + 0.235 * Math.cos(t2 * 1.791 + phase);
      arm3.set(co * forward - si * s, Math.cos(a), si * forward + co * s).normalize();
      q2.setFromUnitVectors(axis, arm3);
      centre3.copy(elbow).addScaledVector(arm3, 0.164);
      this.sleeves.setMatrixAt(i, m.compose(centre3, q2, dims));
      this.fists.setMatrixAt(i, m.makeRotationFromQuaternion(q2).setPosition(centre3.addScaledVector(arm3, 0.201)));
    });
    this.sleeves.instanceMatrix.needsUpdate = this.fists.instanceMatrix.needsUpdate = true;
  }
};
var Flag = class {
  constructor(parent, people, index2) {
    this.people = people;
    this.index = index2;
    const root = this.root = group(parent);
    root.userData.moves = true;
    rod(root, mat(4276545, 0.35, 0.5), [0, -0.13, 0.113], [0, 1.632, -1.15], 0.022, 0.019, 10);
    const pattern2 = fabric(256, 192, (ctx, w, h) => {
      for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 ? "#171820" : "#fffaf0";
        ctx.fillRect(x * 32, y * 32, 32, 32);
      }
    });
    const cloth = this.cloth = gridGeo(24, 12, (i, j) => [0, 0.56 + j * 0.088 - i * 8e-3, -0.407 - j * 0.0615 - i * 0.0646]);
    mesh(root, cloth, mat(16777215, 0.896, 0, { map: pattern2, side: T68.DoubleSide }));
    root.visible = false;
  }
  people;
  index;
  root;
  cloth;
  wrist = new T68.Matrix4();
  update(w) {
    const spec = w.spec;
    const wave = !w.goal && spec.laps > 0 && w.cars.some((c) => !c.ghost && c.active && (c.timing.finish >= 0 || c.s >= spec.laps * w.track.L - 96));
    this.root.visible = wave;
    if (!wave) return;
    const t2 = w.time;
    this.people.fists.getMatrixAt(this.index, this.wrist);
    this.root.position.setFromMatrixPosition(this.wrist);
    this.root.rotation.x = -0.21 + 0.443 * Math.sin(t2 * 4.12);
    this.root.rotation.y = 0.36 * Math.sin(t2 * 4.12 - 1.31);
    const p = this.cloth.attributes.position;
    for (let j = 0; j <= 12; j++) for (let i = 0; i <= 24; i++) {
      const k = i / 24;
      p.setX(i * 13 + j, k * (0.273 * Math.sin(t2 * 9.2 - i * 0.362) + 0.056 * Math.sin(t2 * 13.1 + j * 0.27 - i * 0.617)));
    }
    p.needsUpdate = true;
    this.cloth.computeVertexNormals();
  }
};
var Spectators = class {
  constructor(root, r, district, fast) {
    this.r = r;
    this.district = district;
    this.fast = fast;
    this.k = new Kit(root, fast, 216);
    this.act = new Extras(root, fast);
    this.footbridge();
    this.sideRoad(root, true);
    this.sideRoad(root, false);
    this.trackCrew();
    this.place(0, 9.237);
    this.k.solid(slate, 1.52, 1.215, 0.758, 0, 0.606, 0, "steel");
    this.k.solid(cream, 1.56, 0.089, 0.811, 0, 1.236, 0);
    this.k.solid(3422514, 1.481, 0.014, 0.743, 0, 1.2835, 0);
    for (const x of [-0.687, 0.687]) {
      this.k.pole(steel, 0.032, 1.158, x, 1.85, 0.337);
      this.k.solid(signal, 0.127, 0.078, 0.781, x, 1.237, 0.016);
    }
    for (const h of [1.625, 2.017, 2.41]) this.k.beam(steel, [-0.705, h, 0.337], [0.705, h, 0.337], 0.043, 0.043, "steel", true);
    const f = this.r.pos(0, 9.26 * this.r.dir, 1.292);
    this.act.person(f.x, f.y, f.z, -Math.PI / 2, true, true);
    this.flag = new Flag(root, this.act, this.act.arms.length - 1);
    this.k.commit();
    this.act.finish();
  }
  r;
  district;
  fast;
  act;
  k;
  flag;
  place(s, d = 0, h = 0) {
    const a = this.r.at(s * this.r.dir), p = xyz(a, d * this.r.dir, h);
    const yaw = a.yaw + (this.r.dir < 0 ? Math.PI : 0);
    this.k.place(p.x, p.y, p.z, yaw);
    return yaw;
  }
  footbridge() {
    const { r, k, act } = this, s = r.L - 388;
    const p = r.at(s * r.dir), heading = this.place(s);
    const location2 = (x, y, z) => V(x, y, z).applyMatrix4(k.frame);
    const span5 = 37;
    k.solid(4608864, 3.684, 0.722, span5, 0, 5.544, 0, "steel");
    k.solid(chalk, 4.04, 0.193, span5 + 0.58, 0, 5.984, 0);
    k.solid(7369337, 3.624, 0.15, span5 + 0.21, 0, 6.037, 0);
    k.decal("strip", 2048, 192, (g, w, h) => {
      g.fillStyle = "#f0e8d3";
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 3; j++) {
        g.save();
        g.translate(w * j / 3 + 16, 0);
        if (j === 1) {
          g.fillStyle = "#172937";
          g.fillRect(-16, 0, w / 3, h);
        }
        clubText(g, w / 3 - 32, h, j === 1 ? "#f7f3e2" : "#23334a");
        g.restore();
      }
    });
    for (const side2 of [-1, 1]) {
      const face4 = side2 === 1 ? 0 : Math.PI;
      k.solid(signal, 0.248, 1.548, span5, side2 * 1.881, 5.938, 0, "steel");
      k.solid(chalk, 0.238, 0.095, span5 + 0.38, side2 * 1.884, 6.731, 0, "steel");
      k.card("strip", 2.118 * side2, 5.936, 0, 16.92, 1.378, face4);
      for (const sz of [-1, 1]) {
        k.solid(slate, 0.334, 1.55, 6.91, side2 * 1.881, 5.932, sz * 12);
        for (let i = 0; i < 4; i++) k.solid(chalk, 0.051, 1.017, 0.448, side2 * 2.055, 5.886, sz * (10.539 + i * 0.87), "shell", 0, 0, -0.194);
      }
      for (const h of [7.667, 7.148, 6.837]) k.solid(steel, 0.065, 0.061, span5, side2 * 1.751, h, 0, "steel");
      for (let i = -12; i <= 12; i++) k.pole(steel, 0.041, 1.631, 1.741 * side2, 6.886, i * 1.521);
      k.solid(steel, 2.07, 17, 1.119, 0, -2.99, side2 * 15.97);
      k.solid(sandstone, 3.74, 15.155, 3.24, 0, -6, side2 * 15.97);
      k.beam(steel, [0, 2.67, side2 * 15.97], [0, 5.431, side2 * 12.538], 0.771, 1.711);
      k.solid(signal, 2.24, 0.641, 1.298, 0, 1.881, side2 * 15.97);
      k.solid(slate, 3.31, 1.133, 3.675, 0.062, 5.527, side2 * 19.69);
      for (let i = 0; i < 35; i++) {
        const h = 6.049 - i * 0.168;
        k.solid(13025201, 3.022, 0.175, 0.368, 0, h, (21.39 + i * 0.343) * side2);
        if (i % 5 === 0) for (const q2 of [-1, 1]) k.pole(steel, 0.054, 1.19, q2 * 1.434, h + 0.58, (21.39 + i * 0.343) * side2);
      }
      for (const q2 of [-1, 1]) {
        k.beam(slate, [q2 * 1.195, 5.33, side2 * 20.77], [q2 * 1.195, -0.369, side2 * 33.114], 0.294, 0.623);
        k.beam(steel, [q2 * 1.414, 7.38, side2 * 21.11], [q2 * 1.414, 1.219, side2 * 32.94], 0.071);
      }
      k.solid(10785657, 4.3, 9.7, 4.6, 0, -4.699, side2 * 33.17);
      k.pole(chalk, 0.109, 6.283, 0.5, 9.18, side2 * 15.328, "steel", true);
      const v = location2(0.5, 11.645, side2 * 15.328);
      this.district.cloth.flag(v.x, v.y, v.z, side2 > 0 ? signal : blue, 2.718, 1.34, -0.411);
    }
    for (const q2 of [-1, 1]) for (let i = -18; i <= 18; i++) {
      if (k.rng.next() < 0.219) continue;
      const loc = location2(q2 * 1.293, 6.1135, i * 0.891 + k.rng.range(-0.081, 0.081));
      act.person(loc.x, loc.y, loc.z, heading + (q2 === 1 ? 0 : Math.PI) + k.rng.range(-0.29, 0.29), false, k.rng.next() > 0.514);
    }
    for (const first of [-1, 1]) {
      for (let j = 0; j < (this.fast ? 18 : 32); j++) {
        const pos = s + first * (10 + j * 0.896), az = this.place(pos, -15.84);
        k.solid(sandstone, 1.824, 4, 2.964, 0, -1.359, 0);
        k.solid(chalk, 0.928, 0.169, 2.974, 0, 0.7155, 0);
        k.solid(signal, 1.725, 0.882, 0.264, 0, 1.118, 1.28);
        k.solid(chalk, 1.733, 0.085, 0.283, 0, 1.58, 1.28);
        const v = location2(0, 0.8015, 0.19);
        act.person(v.x, v.y, v.z, az + 1.491 + k.rng.range(-0.322, 0.325), false, j % 3 === 0);
      }
    }
  }
  sideRoad(root, out) {
    const { k, r, district } = this;
    const { high, sgn, anchor, way, axis, side: side2, join, pitch: pitch2, grade: grade2 } = junction(r, out);
    k.place(join.x, join.y, join.z, axis);
    const pt = (x, y, z) => V(x, y, z).applyMatrix4(k.frame);
    const deck2 = mat(7499107, 0.965, 0, { map: grain(192, 415, 0.63), side: T68.DoubleSide });
    const gradeAngle = Math.atan(grade2);
    mesh(root, gridGeo(12, 2, (i, j) => {
      const x = i * 3.13;
      const v = pt(x, pitch2(x) + 0.024, (j - 1) * 5.52);
      return [v.x, v.y, v.z];
    }, true, (i, j) => [i, j]), deck2);
    k.solid(11181186, 37.361, 13.86, 10.72, 18.78, pitch2(18.78) - 7.738, 0, "shell", 0, gradeAngle);
    mesh(root, gridGeo(12, 3, (i, j) => {
      const x = i * 3.13, z = [-5.502, -5.46, 5.46, 5.502][j];
      const v = pt(x, pitch2(x) + (j === 0 || j === 3 ? 6e-3 : -13.821), z);
      return [v.x, v.y, v.z];
    }, false, (i, j) => [i, j]), deck2);
    for (const x of [0, 37.56]) k.solid(10589056, 0.148, 14.5, 10.963, x, pitch2(x) - 7.276, 0);
    for (let j = 0; j < 4; j++) {
      const x = 5 + j * 9;
      k.solid(boardTint(j), 3.688, 0.017, 0.187, x, pitch2(x) + 0.041, 0, "shell", 0, gradeAngle * smooth(4, 12, x));
    }
    for (let j = 0; j < 7; j++) {
      const z = (j - 3) * 1.62, color5 = j % 2 ? chalk : signal;
      k.solid(color5, 0.923, 0.579, 1.594, 3.89, 0.345, z);
      k.solid(color5, 0.539, 0.641, 1.574, 3.89, 0.746, z);
      k.solid(tire, 0.563, 0.071, 0.453, 3.89, 1.062, z);
      if (j % 3 === 0) {
        k.solid(15221281, 0.154, 1.306, 0.134, 4.162, 1.413, z);
        k.pole(16758036, 0.167, 0.209, 4.174, 2.038, z, "light");
      }
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const x = i * 3.13, h = pitch2(x), dy2 = pitch2(x + 3.13) - h;
        const a = sign * 5.441;
        k.solid(chalk, Math.hypot(3.13, dy2) + 0.039, 1.166, 0.533, x + 1.565, h + dy2 * 0.5 + 0.369, a, "shell", 0, Math.atan(dy2 / 3.13));
        k.solid(8681319, 3.185, 0.088, 0.587, x + 1.565, h + dy2 * 0.5 + 0.992, a, "shell", 0, Math.atan(dy2 / 3.13));
        if (i > 2) k.solid(15059034, 0.298, 0.138, 0.08, x, h + 0.788, a - sign * 0.268, "light");
      }
      k.pole(steel, 0.072, 5.68, 6.04, 2.78, sign * 3.941);
      k.solid(slate, 0.186, 0.73, 1.181, 6.04, 3.533, sign * 3.941);
      const at3 = pt(6.04, 5.386, sign * 3.941);
      district.cloth.flag(at3.x, at3.y, at3.z, sign > 0 ? signal : blue);
    }
    k.solid(chalk, 0.341, 0.921, 8.135, 6.04, 3.557, 0);
    for (let j = 0; j < 16; j++) k.solid(signal, 0.081, 0.955, 0.218, 5.844, 3.557, j * 0.5 - 3.75, "shell", 0, 0, -0.227);
    for (const s of [-1, 1]) {
      const h = pitch2(36);
      k.solid(sandstone, 2.246, 6.68, 1.067, 36, h + 2.059, s * 4.843);
      k.solid(5138804, 0.186, 4.416, 4.387, 36, h + 2.182, s * 2.211);
      k.solid(steel, 0.288, 4.758, 0.147, 35.904, h + 2.289, s * 0.142);
      for (let j = 0; j < 8; j++) k.solid(8227214, 0.14, 0.084, 4.114, 35.886, h + j * 0.5 + 0.42, s * 2.22);
      k.solid(ochre, 0.143, 0.192, 3.713, 35.744, h + 1.522, s * 2.138);
    }
    k.solid(chalk, 2.271, 1.058, 10.91, 36, pitch2(36) + 4.951, 0);
    k.solid(slate, 2.385, 0.225, 11.214, 36, pitch2(36) + 5.582, 0);
    const v1 = pt(17.62, pitch2(17.62) + 0.026, -1.341);
    k.place(v1.x, v1.y, v1.z, axis, gradeAngle);
    k.frame.multiply(new T68.Matrix4().makeRotationY(-0.371));
    serviceVan(k, 16767826);
    for (let j = 0; j < 12; j++) {
      const u = anchor + (j - 5.5) * 2.021, p = r.at(u * r.dir), edge3 = side2 > 0 ? p.right : p.left;
      const d = sgn * (edge3 + 0.528);
      this.place(u, d);
      k.solid(j % 2 ? signal : chalk, 2.077, 0.534, 1.034, 0, 0.238, 0);
      k.solid(j % 2 ? signal : chalk, 2.049, 0.736, 0.669, 0, 0.77, 0);
      k.solid(slate, 0.566, 0.112, 0.342, 0, 1.184, 0);
    }
    const post = anchor - 12.01 * way;
    this.marshal(post, sgn);
    const label2 = out === (r.dir === 1);
    if (label2) {
      const u = r.at((anchor - 25 * way) * r.dir), q2 = xyz(u, side2 * ((side2 > 0 ? u.right : u.left) + 0.82));
      k.place(q2.x, q2.y, q2.z, u.yaw + 0.283 * side2);
      k.pole(slate, 0.092, 4.68, 0, 1.881, 0);
      k.solid(blue, 0.177, 1.752, 3.07, 0, 3.268, 0);
      k.decal("branch", 512, 300, (g, w, h) => {
        g.fillStyle = high ? "#3f5b48" : "#277997";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "#fff";
        g.lineWidth = 12;
        g.strokeRect(5, 5, w - 10, h - 10);
        g.fillStyle = "#f9c167";
        g.beginPath();
        g.arc(w * 0.21, h * 0.37, 52, 0, TAU);
        g.fill();
        g.fillStyle = "#fff";
        if (high) {
          g.beginPath();
          for (const [x, y] of [[0.074, 0.79], [0.223, 0.394], [0.332, 0.574], [0.411, 0.34], [0.56, 0.79]]) g.lineTo(x * w, y * h);
          g.fill();
        } else for (let j = 0; j < 2; j++) {
          g.beginPath();
          for (let i = 0; i <= 67; i++) g.lineTo(0.074 * w + i * 3.57, h * (0.624 + j * 0.151 + 0.044 * Math.sin(i * 0.24)));
          g.stroke();
        }
        g.translate(379, 152);
        g.scale(-side2, 1);
        g.lineWidth = 31;
        g.beginPath();
        g.moveTo(-35, 99);
        g.lineTo(-35, 21);
        g.lineTo(21, -37);
        g.lineTo(21, -59);
        g.stroke();
        g.beginPath();
        g.moveTo(21, -117);
        g.lineTo(-45, -33);
        g.lineTo(88, -33);
        g.fill();
      }, true);
      k.card("branch", -0.101, 3.269, 0, 3.052, 1.744, Math.PI);
    }
  }
  marshal(s, side2) {
    const { r, k, district } = this, p = r.at(s * r.dir);
    const d = (side2 * r.dir > 0 ? p.right : p.left) + 2.21;
    const az = this.place(s, side2 * d);
    const coords = (x, y, z) => V(x, y, z).applyMatrix4(k.frame);
    k.solid(sandstone, 4.72, 5.6, 2.99, 0, -2.289, 0);
    k.solid(slate, 4.841, 0.079, 3.12, 0, 0.539, 0);
    for (const x of [-1, 1]) {
      const v = coords(x * 0.641, 0.58, -0.383 * side2);
      this.act.person(v.x, v.y, v.z, az - side2 * Math.PI * 0.5 + 0.261 * x, true, x > 0);
      k.pole(slate, 0.055, 3.218, x * 2, 1.782, side2 * 1.194);
      k.solid(slate, 0.345, 0.712, 0.273, x * 1.958, 0.959, 0);
    }
    k.solid(signal, 4.62, 0.247, 2.76, 0, 3.457, 0.294 * side2, "shell", 0, 0, -side2 * 0.117);
    k.solid(chalk, 4.47, 0.166, 2.76, 0, 3.275, 0.294 * side2, "shell", 0, 0, -side2 * 0.117);
    k.pole(steel, 0.047, 4.994, -1.96, 2.648, -side2 * 0.71);
    k.solid(ochre, 0.56, 0.469, 0.65, 1.83, 0.804, 0);
    const f = coords(-1.96, 4.679, -side2 * 0.71);
    district.cloth.flag(f.x, f.y, f.z, 1225575, 1.376, 0.764);
  }
  trackCrew() {
    const { r, k } = this;
    for (const [s, d] of [[257, -1], [457, 1], [685, 1], [r.L - 674, -1], [r.L - 294, -1], ...r.id === "ridge" ? [[1148, -1], [1575, 1], [1956, -1], [2224, 1]] : [[983, -1]]]) {
      this.marshal(s, d);
    }
    for (let i = -2; i <= 2; i++) {
      for (const side2 of [-1, 1]) this.act.person(16 * i + 0.639 * side2, 8.703, -12.942, 1.611 + side2 * 0.197, false, true);
      const bay2 = [-71.5, -38.5, -16.5, 38.5, 71.5][i + 2];
      for (const side2 of [-1, 1]) this.act.person(bay2 + side2 * 1.037, 6.046, 19.741, -1.573 + side2 * 0.193, true, true);
    }
  }
  update(w) {
    this.act.update(w.time);
    this.flag.update(w);
  }
};
function boardTint(index2) {
  return index2 === 0 ? 16044364 : chalk;
}


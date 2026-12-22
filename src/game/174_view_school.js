// src/view/school.ts
const T82=__webgpu;
var amber3 = 16754457;
var bright = 16054250;
var ink6 = 1188912;
var blue8 = 1492977;
var SchoolCourse = class {
  constructor(parent, r, test, fast) {
    this.r = r;
    this.test = test;
    const k = new Kit(this.root = group(parent), fast, 923), a = test;
    const guides = !window.boot.noui;
    const paint2 = group(this.root), white2 = mat(16053990, 0.59), teal2 = mat(2341778, 0.43), red = mat(15680544, 0.53), black4 = mat(ink6, 0.34);
    const gap = mat(4257501, 0.34, 0, { transparent: true, opacity: 0.24, depthWrite: false });
    const shade2 = mat(3644907, 0.426, 0, { transparent: true, opacity: 0.212, depthWrite: false });
    const azure = glow(blue8, 1.5), yellow2 = mat(16162610, 0.42);
    const align = (s, d) => {
      const p = r.at(s), q2 = r.pos(s, d);
      k.place(q2.x, q2.y, q2.z, p.yaw, Math.atan(p.slope), p.bank);
    };
    const patch3 = (m, s, z, d1, d2, h = 0.044) => {
      const n = Math.max(1, Math.ceil((z - s) / 1.761)), q2 = Math.max(1, Math.ceil((d2 - d1) * 0.775));
      mesh(paint2, gridGeo(n, q2, (i, j) => {
        const p = r.pos(lerp(s, z, i / n), lerp(d1, d2, j / q2), h);
        return [p.x, p.y, p.z];
      }, true), m, 0, 0, 0, false);
    };
    const cone = (s, d, large = false) => {
      align(s, d);
      k.solid(3156776, 0.394, 0.065, 0.394, 0, 0.057, 0);
      k.solid(signal, 0.366, 0.049, 0.366, 0, 0.108, 0);
      const h = large ? 1.18 : 0.743;
      for (let j = 0; j < 4; j++) {
        const radius2 = lerp(0.153, 0.036, j / 3);
        k.pole(j % 2 ? chalk : signal, radius2, h * 0.328, 0, 0.124 + h * (j + 0.6) / 4, 0, "shell", true);
      }
      k.unit("cone", signal, 0, h + 0.124, 0, 0.094, 0.139, 0.094);
    };
    const number2 = (s, d, n, bg) => {
      const label2 = "g" + n + bg;
      k.decal(label2, 256, 256, (ctx, w, h) => {
        ctx.fillStyle = "#" + bg.toString(16).padStart(6, "0");
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#fff9ec";
        ctx.font = "900 italic 178px Arial";
        ctx.textAlign = "center";
        ctx.fillText(String(n), 123, 194, 225);
      });
      k.solid(ink6, 0.119, 1.236, 1.231, 0, 1.55, 0, "steel");
      k.card(label2, -0.062, 1.55, 0, 1.128, 1.128, Math.PI);
    };
    const flag = (s, d, hue, gate) => {
      align(s, d);
      const sign = Math.sign(d);
      k.solid(ink6, 0.411, 0.211, 0.456, 0, 0.115, 0);
      k.pole(steel, 0.043, 3.606, 0, 1.822, 0);
      k.solid(hue, 0.087, 2.777, 0.424, 0, 2.008, sign * 0.193);
      for (let i = 0; i < 3; i++) k.solid(bright, 0.098, 0.116, 0.434, 0, 2.661 + 0.212 * i, sign * 0.193);
      k.unit("bulb", hue, 0, 3.583, 0, 0.212, 0.186, 0.206, "light");
      if (guides && gate) number2(s, d, gate, 1321270);
    };
    const stripe2 = (s, color5 = teal2, flags2 = true) => {
      const width = r.at(s).half - 0.33;
      patch3(color5, s - 0.316, s + 0.316, -width, width, 0.067);
      patch3(white2, s - 0.46, s - 0.344, -width, width, 0.07);
      patch3(white2, s + 0.344, s + 0.46, -width, width, 0.07);
      if (flags2) for (const sign of [-1, 1]) flag(s, sign * (width + 0.572), 1224074);
    };
    if (a.id === "launch") {
      const w = a.width / 2;
      for (const sign of [-1, 1]) {
        patch3(white2, a.start - 5, a.end, sign * w - 0.071, sign * w + 0.071, 0.051);
        for (let s = a.start + 9; s < a.end - 8; s += 16) cone(s, sign * (w + 0.37));
      }
      stripe2(a.end, red, false);
      for (const sign of [-1, 1]) flag(a.end, sign * (w + 0.771), signal, a.target);
    }
    if (a.id === "box") {
      const [s, z] = a.box, w = a.width / 2;
      if (guides) patch3(gap, s, z, -w, w, 0.049);
      for (const sign of [-1, 1]) {
        patch3(white2, s, z, sign * w - 0.12, sign * w + 0.12, 0.059);
        for (const p of [s, z]) flag(p, (w + 0.58) * sign, p === s ? 899484 : signal);
        for (const st of [s + 2.5, s + 5.5, s + 8.5, s + 11.5, s + 14.5]) cone(st, (w + 0.244) * sign);
      }
      patch3(teal2, s, s + 0.206, -w, w, 0.058);
      patch3(white2, s + 0.27, s + 0.421, -w, w, 0.058);
      patch3(red, z - 0.544, z, -w, w, 0.063);
      for (let j = 0; j < 8; j++) patch3(white2, s + 8.81, s + 9.19, -w + j * w / 4, -w + j * w / 4 + 0.47, 0.056);
      if (guides) for (let j = 0; j < 4; j++) for (const sign of [-1, 1]) {
        const q2 = r.pos(s - 3.08 - j * 6, sign * 0.611, 0.045), p = r.at(s - 3.08 - j * 6);
        const b = box(paint2, white2, 1.327, 0.011, 0.26, q2.x, q2.y, q2.z);
        b.rotation.y = -(p.yaw + sign * 0.592);
      }
    }
    if (a.gates) for (const [i, [s, d, width]] of a.gates.entries()) {
      const slalom = a.id === "weave";
      if (guides) patch3(shade2, s - 1.342, s + 1.342, d - width * 0.5, d + width * 0.5, 0.05);
      patch3(azure, s - 0.143, s + 0.143, d - width * 0.5, d + width * 0.5, 0.067);
      for (const sign of [-1, 1]) {
        const v = d + sign * (width * 0.5 + (a.radius ?? 0.24));
        if (slalom) cone(s, v);
        else {
          align(s, v);
          k.solid(ink6, 0.383, 0.165, 0.383, 0, 0.114, 0);
          for (let j = 0; j < 4; j++) k.pole(j % 2 ? chalk : 1609668, 0.102, 0.29, 0, 0.323 + 0.29 * j, 0, "shell");
        }
        const q2 = r.pos(s, v, 0.819), m = glow(6612218, 1.921);
        this.active.push(m);
        cyl(this.root, m, 0.093, 0.088, q2.x, q2.y + (slalom ? 0.086 : 0.518), q2.z, "y", 12);
      }
      const outer = d > 0 ? 1 : -1;
      flag(s, (r.at(s).half + 0.7) * outer, 1478330, i + 1);
    }
    if (a.id === "rain") {
      const surface4 = new T82.MeshPhysicalNodeMaterial({ color: 2115172, metalness: 0.421, roughness: 0.034, clearcoat: 1, clearcoatRoughness: 0.015 });
      for (const [i, [s, side2]] of a.pools.entries()) {
        const l = a.poolLength * 0.5, b = a.poolWidth;
        const [left2, right2] = side2 > 0 ? [0, b] : [-b, 0];
        patch3(surface4, s - l, s + l, left2, right2, 0.052);
        for (const q2 of [s - l, s + l]) {
          for (let j = 0; j < 11; j++) patch3(j % 2 ? black4 : yellow2, q2 - 0.175, q2 + 0.175, lerp(left2, right2, j / 11), lerp(left2, right2, (j + 1) / 11), 0.073);
        }
        patch3(yellow2, s - l, s + l, -0.08, 0.08, 0.076);
        flag(s - l, side2 * (b + 0.4), signal, i + 1);
        for (let j = 0; j < 22; j++) {
          const p = r.pos(s + k.rng.range(-l + 0.407, l - 0.42), side2 * k.rng.range(0.509, b - 0.48), 0.077);
          const wave = ring(paint2, shade2, k.rng.range(0.043, 0.242), 0.018, p.x, p.y, p.z, "y", 12);
          wave.castShadow = false;
          wave.rotation.z = Math.atan(r.at(s).slope);
        }
      }
    }
    if (a.id === "pulse") {
      for (const [i, [s, t2]] of a.beats.entries()) {
        const mat7 = glow(amber3, 0.862);
        this.bars.push(mat7);
        const w = r.at(s).half - 0.31;
        patch3(mat7, s - 0.253, s + 0.253, -w, w, 0.062);
        for (const sign of [-1, 1]) {
          const p = r.pos(s, sign * (w + 0.55));
          flag(s, (w + 0.551) * sign, 12473633, t2);
          box(this.root, mat7, 0.541, 0.959, 0.541, p.x, p.y + 2.846, p.z, 0.061);
        }
      }
    }
    if (guides && a.id === "pulse") {
      const beam2 = this.moving = group(this.root);
      for (const off of [0, -1.168, -2.441]) {
        const m = unlit(3135209, { transparent: true, opacity: off === 0 ? 0.85 : 0.285, depthWrite: false });
        box(beam2, m, 0.471, 0.039, 10.839, off, 0.119, 0);
      }
      for (const side2 of [-1, 1]) box(beam2, azure, 0.32, 1.372, 0.317, 0, 0.68, side2 * 5.449);
    }
    if (guides && a.id === "draft") {
      const band2 = this.moving = group(this.root);
      const [near, far, d] = a.gap;
      box(band2, gap, far - near, 0.01, d * 2, -(near + far) * 0.5, 0.047, 0);
      for (const side2 of [-1, 1]) for (let s = near; s < far; s += 2.41) box(band2, azure, 1.521, 0.02, 0.067, -s - 0.512, 0.061, d * side2);
      for (const s of [near, far]) box(band2, azure, 0.116, 0.02, d * 2, -s, 0.053, 0);
    }
    if (a.end && a.id !== "launch") stripe2(a.end, a.id === "pass" ? red : teal2);
    batch(paint2);
    k.commit();
  }
  r;
  test;
  root;
  moving;
  bars = [];
  active = [];
  update(w) {
    const g = w.goal, t2 = w.time;
    if (this.moving) {
      const a = this.test, object = this.moving;
      if (a.id === "pulse") {
        const q2 = this.r.at(lightStation(a, t2));
        object.position.set(q2.x, q2.y, q2.z);
        object.rotation.set(-q2.bank, -q2.yaw, Math.atan(q2.slope), "YZX");
      } else {
        const lead = w.cars[1], q2 = lead.now;
        object.position.set(q2.x, q2.y, q2.z);
        object.rotation.set(-q2.roll, -q2.yaw, q2.pitch, "YZX");
      }
    }
    this.active.forEach((m, j) => m.color.set(j < g.index * 2 ? 3473304 : j < g.index * 2 + 2 ? 1697535 : 14605765).multiplyScalar(j < g.index * 2 + 2 ? 1.86 : 0.741));
    this.bars.forEach((m, i) => {
      const delta = Math.abs(t2 - this.test.beats[i][1]);
      m.color.set(delta < 0.19 ? 16777215 : delta < 1 ? 2359186 : i < g.index ? 2657169 : 16742689).multiplyScalar(delta < 0.19 ? 6 : delta < 1 ? 2.7 : 0.992);
    });
  }
  dispose() {
    destroy(this.root);
  }
};


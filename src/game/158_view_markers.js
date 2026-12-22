// src/view/markers.ts
const T69=__webgpu;
var pole = 6908257;
function groups(t2) {
  const result = [];
  for (const bend of t2.bends) {
    const prev = result[result.length - 1];
    if (Math.abs(bend.k) < 938e-5 || prev && bend.s - prev.s < 181) continue;
    result.push(bend);
  }
  return result;
}
var Markers = class {
  constructor(root, r, town, fast) {
    this.r = r;
    this.town = town;
    this.fast = fast;
    const k = this.k = new Kit(root, fast, 4245);
    this.lamps.userData.live = true;
    this.lamps.name = "light";
    this.markers();
    this.timing();
    this.edges(root);
    k.commit();
  }
  r;
  town;
  fast;
  k;
  lamps = new T69.MeshBasicMaterial();
  boards = [];
  timing() {
    const r = this.r, k = this.k;
    for (const [n, s] of r.sections.entries()) {
      const key2 = "sector" + n;
      k.decal(key2, 370, 285, (g, w, h) => {
        g.fillStyle = "#102335";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#70f2dd";
        g.fillRect(0, 0, w, 20);
        g.fillStyle = "#fdfdf7";
        g.font = "bold italic 192px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("S" + (n + 1), w * 0.473, h * 0.506, w - 43);
        for (let j = 0; j < 10; j++) g.fillRect(37 * j, h - 18 - 19 * (j % 2), 37, 18);
      }, true);
      for (const side2 of [-1, 1]) {
        const p = r.at(s), d = side2 * ((side2 < 0 ? p.left : p.right) + 1.202);
        const v = xyz(p, d);
        k.place(v.x, v.y, v.z, p.yaw + side2 * 0.171);
        k.pole(steel, 0.105, 5.62, 0, 1.447, 0);
        k.solid(slate, 0.22, 1.542, 1.95, -0.083, 3.359, 0);
        k.solid(5696991, 0.273, 0.088, 2.026, -0.08, 4.149, 0, "light");
        k.card(key2, -0.211, 3.359, 0, 1.882, 1.464, Math.PI);
        for (const dy2 of [1.13, 1.564, 1.998]) {
          k.solid(slate, 0.302, 0.284, 0.427, -0.078, dy2, 0, "steel");
          k.solid(8515290, 0.05, 0.103, 0.32, -0.248, dy2, 0, "light");
        }
        k.solid(steel, 0.226, 0.638, 0.258, 0.22, 3.624, 0, "steel");
      }
      for (const [x, wd] of [[-0.29, 0.114], [0.29, 0.114], [0, 0.296]]) {
        const band2 = gridGeo(1, 16, (i, j) => {
          const p = r.at(s + x + wd * (i - 0.5)), v = xyz(p, (p.half - 0.25) * (j / 8 - 1), 0.018);
          return [v.x, v.y, v.z];
        }, true);
        const m = mesh(k.root, band2, mat(!x ? 3247771 : 14740455, 0.79), 0, 0, 0, false);
        m.receiveShadow = true;
      }
    }
  }
  markers() {
    const r = this.r, k = this.k;
    for (const meters of [50, 100, 150]) k.decal("turn" + meters, 384, 232, (c, w, h) => {
      c.fillStyle = "#152132";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#fffaec";
      c.fillRect(6, 6, w - 12, h - 12);
      c.fillStyle = meters === 50 ? "#ed3d10" : "#1e4281";
      c.fillRect(6, h - 29, w - 12, 23);
      c.fillStyle = "#132033";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "900 193px Arial";
      c.fillText(String(meters), w * 0.5, h * 0.493, w * 0.94);
    }, true);
    for (const turn of [-1, 1]) k.decal("bend" + turn, 172, 204, (c, w, h) => {
      c.fillStyle = "#172026";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffdd64";
      c.translate(w * 0.5, 0);
      c.scale(turn, 1);
      c.beginPath();
      for (const [x, y] of [[-0.48, 0], [-0.087, 0], [0.46, 0.5], [-0.087, 1], [-0.48, 1], [0.056, 0.5]]) c.lineTo(w * x, h * y);
      c.fill();
    }, true);
    for (const b of groups(r)) {
      const side2 = b.k > 0 ? -1 : 1;
      for (const meters of [150, 100, 50]) {
        const s = b.s - meters, p = r.at(s);
        const edge3 = side2 > 0 ? p.right : p.left, d = side2 * (edge3 + 1.286);
        const a = xyz(p, d);
        k.place(a.x, a.y, a.z, p.yaw + side2 * 0.143);
        for (const sign of [-1, 1]) {
          k.solid(pole, 0.089, 3.99, 0.089, 0.071, 1.11, 0.523 * sign, "steel");
          k.solid(steel, 0.161, 0.132, 0.14, 0.081, 2.172, 0.523 * sign, "steel");
        }
        k.solid(slate, 0.11, 1.27, 2.075, 0, 2.324, 0);
        k.card("turn" + meters, -0.069, 2.324, 0, 2.059, 1.27, Math.PI);
        if (meters === 50) {
          k.pole(steel, 0.047, 4.51, 0.38, 2.064, 0.763 * side2);
          const v = V(0.38, 4.106, 0.763 * side2).applyMatrix4(k.frame);
          this.town.cloth.flag(v.x, v.y, v.z, signal, 1.531, 0.749, 0.231);
        }
        this.boards.push({ s, apex: b.s, d, meters });
      }
      for (let j = 0; j < 5; j++) {
        const p = r.at(b.s - 5 + j * 7.456), d = side2 * ((side2 > 0 ? p.right : p.left) + 0.846);
        const a = xyz(p, d);
        k.place(a.x, a.y, a.z, p.yaw + side2 * 0.886);
        k.solid(steel, 0.076, 2.245, 0.076, 0, 1.01, 0, "steel");
        k.solid(slate, 0.081, 1.186, 1.127, 0, 1.673, 0);
        k.card("bend" + -side2, -0.054, 1.673, 0, 1.113, 1.158, Math.PI);
      }
    }
    for (const b of r.bends) {
      const side2 = Math.sign(b.k);
      for (let j = -1; j < 2; j++) {
        const p = r.at(b.s + 3.54 * j), a = xyz(p, side2 * (p.half + 1.248));
        k.place(a.x, a.y, a.z, p.yaw, p.slope, p.bank);
        k.pole(tire, 0.128, 0.102, 0, 0.049, 0, "shell");
        k.pole(14304270, 0.074, 0.716, 0, 0.413, 0, "shell");
        for (let n = 0; n < 2; n++) k.pole(16643547, 0.076, 0.139, 0, 0.43 + 0.237 * n, 0, "light");
      }
    }
  }
  edges(root) {
    const r = this.r, k = this.k, fast = this.fast;
    const meshFrame = group(root);
    const wire = fabric(192, 192, (g, w, h) => {
      g.lineWidth = 2.258;
      g.strokeStyle = "#757d7b";
      for (let j = -1; j < 2; j += 0.125) for (const dir3 of [-1, 1]) {
        g.beginPath();
        g.moveTo(j * w, 0);
        g.lineTo((j + dir3) * w, h);
        g.stroke();
      }
    });
    const screen = mat(12106167, 0.636, 0.218, { map: tile(wire), side: T69.DoubleSide, alphaTest: 0.29, alphaToCoverage: !globalThis.__matrixLite });
    screen.map.anisotropy = 4;
    const recess2 = (s, side2) => {
      let d = 0;
      for (const b of this.boards) {
        if (Math.sign(b.d) !== side2) continue;
        d = Math.max(d, smooth(15, 5, Math.abs(r.rel(s - b.s))));
      }
      for (const q2 of r.sections) d = Math.max(d, smooth(15, 5, Math.abs(r.rel(s - q2))));
      if (side2 === r.dir) d = Math.max(d, smooth(20, 8, Math.abs(r.rel(s + 246))) * 1.74);
      return d;
    };
    const net = (s, side2, end2) => {
      const n = Math.ceil((end2 - s) / 3);
      let last;
      for (let i = 0; i <= n; i++) {
        const p = r.at(r.dir * lerp(s, end2, i / n));
        const d = (side2 * r.dir > 0 ? p.right : p.left) + 1.353 + 1.672 * recess2(p.s, side2 * r.dir), q2 = xyz(p, side2 * r.dir * d);
        k.place(q2.x, q2.y, q2.z, p.yaw);
        k.solid(steel, 0.102, 6.182, 0.106, 0, 0.724, 0, "steel");
        k.beam(steel, [0, 3.796, 0], [0, 4.514, -side2 * r.dir * 0.684], 0.106);
        k.place();
        const pt = [q2.x, q2.y, q2.z];
        if (last) {
          for (const h of [1.659, 3.595]) k.beam(steel, [last[0], last[1] + h, last[2]], [pt[0], pt[1] + h, pt[2]], 0.043);
        }
        last = pt;
      }
      const g = gridGeo(n, 2, (i, j) => {
        const p = r.at(r.dir * lerp(s, end2, i / n)), d = (side2 * r.dir > 0 ? p.right : p.left) + 1.353 + 1.672 * recess2(p.s, side2 * r.dir);
        const a = xyz(p, side2 * r.dir * (d - (j === 2 ? 0.682 : 0)), [0.28, 3.812, 4.517][j]);
        return [a.x, a.y, a.z];
      }, false, (i, j) => [i * 3, [0.29, 3.812, 4.528][j]]);
      mesh(meshFrame, g, screen, 0, 0, 0, false);
    };
    const L = r.L;
    for (const [a, b, s] of [
      [198, 271, -1],
      [292, 390, 1],
      [521, 618, 1],
      [626, 696, -1],
      ...r.id === "coast" ? [[796, 838, -1], [1023, 1076, -1], [1117, 1161, 1]] : [[796, 835, -1], [1086, 1169, 1], [1197, 1265, 1], [1812, 1907, 1], [2218, 2292, -1]],
      [L - 664, L - 537, 1],
      [L - 451, L - 279, -1],
      [L - 302, L - 201, 1]
    ]) net(a, s, b);
    batch(meshFrame);
    k.materials.set("beam", this.lamps);
    for (const { foot: foot2, s, side: side2, quay } of lamps(r)) {
      if (quay) continue;
      const p = r.at(s);
      k.place(foot2.x, foot2.y, foot2.z, p.yaw, p.slope);
      const leg = side2 * (1.169 + 2.26 * recess2(s, side2));
      k.pole(steel, 0.142, 12.891, 0, 3.23, leg, "steel", true);
      k.beam(8752269, [0, 9.541, leg], [0, 10.161, -side2 * 3.211], 0.123, 0.137);
      k.solid(slate, 0.533, 0.284, 2.141, 0, 10.185, -side2 * 3.517);
      k.solid(16773066, 0.478, 0.082, 2.054, 0, 10.012, -side2 * 3.517, "beam");
    }
    for (const side2 of [-1, 1]) {
      for (let j = 0; j < r.n; j += 4) {
        const p = r.sample(j), s = r.world(p.s);
        if (Math.abs(r.rel(s)) < 206) continue;
        const d = side2 > 0 ? p.right : p.left, pt = xyz(p, side2 * d);
        k.place(pt.x, pt.y, pt.z, p.yaw, p.slope);
        if (j % 12 === 0) {
          k.solid(tire, 0.129, 0.35, 0.218, 0, 0.927, 0.049 * side2);
          k.solid(side2 > 0 ? 16730382 : 16770723, 0.143, 0.139, 0.142, 0, 1.009, 0.024 * side2, "light");
        }
        if (!fast) {
          for (const y of [0.301, 0.611]) k.solid(6909806, 0.067, 0.053, 0.038, 0, y, -side2 * 0.102, "steel");
          k.solid(steel, 0.28, 0.046, 0.237, 0, 0.937, 0.089 * side2, "steel");
        }
      }
      for (let i = 0; i < r.n; i += 15) {
        const p = r.sample(i);
        if (Math.abs(r.rel(p.s)) < 197 || p.kerb === side2) continue;
        const d = side2 * (p.half + 0.376), a = xyz(p, d);
        k.place(a.x, a.y, a.z, p.yaw, p.slope, p.bank);
        k.solid(2895924, 1.052, 0.044, 0.483, 0, -6e-3, 0, "steel", 0, 0, 0, false);
        for (let j = -4; j <= 4; j++) k.solid(6842471, 0.061, 0.019, 0.427, j * 0.113, 0.017, 0, "steel", 0, 0, 0, false);
      }
    }
  }
  update(dark3) {
    this.lamps.color.setScalar(1 + dark3 * 4.469);
  }
};


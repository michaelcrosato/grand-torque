// src/view/hangar.ts
var ink5 = 1451055;
var iron2 = 6580324;
function slateTiles() {
  const r = new Random(972, "tiles");
  return tile(fabric(1024, 1024, (g, w, h) => {
    const img = g.createImageData(w, h);
    const atlas = new Float32Array(256 * 256);
    for (let i = 0; i < atlas.length; i++) atlas[i] = fbm(i % 256 / 14, Math.floor(i / 256) / 21);
    const rand = () => r.next() - 0.5;
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j += 4) {
      const a = atlas[(x >> 2) + (y >> 2) * 256], b = atlas[(x & 255) + ((y & 255) << 8)], c = atlas[(y >> 1) + (x >>> 2) * 256];
      const m = clamp((0.54 * a + 0.2 * b + 0.22 * c - 0.154) * 1.68 + 0.131 * rand());
      const t2 = (x >> 8) * 1.2 + (y >> 8) * 3.5;
      const gap = Math.min(x % 256, y % 256);
      const v = (0.4 + 0.41 * a + 0.25 * b + 0.09 * Math.sin(x * 0.235 + y * 8e-3) + 0.066 * Math.sin(t2) + 0.22 * rand()) * (gap < 1 ? 0.52 : gap < 2 ? 1.45 : 1);
      img.data[j] = v * 185;
      img.data[j + 1] = (gap < 2 ? 0.035 : m) * 255;
      img.data[j + 2] = (b * 0.62 + 0.28 + 0.16 * rand()) * 255;
      img.data[j + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 4400; i++) {
      const x = r.next() * w, y = r.next() * h;
      g.fillStyle = r.pick(["#aaaaaa35", "#7c7c7c31", "#86868629"]);
      g.fillRect(x, y, r.range(0.25, 14), r.range(0.5, 1.36));
    }
  }, false, false, few("", "slate")), 5, 5);
}
function deck(root) {
  const stone = slateTiles();
  const material = new T17.MeshStandardNodeMaterial({ map: stone, metalness: 0.042, envMapIntensity: 0.148 });
  const tex = N3.texture(stone), moist = tex.g;
  const reflect = N3.reflector({ resolutionScale: 0.58, bounces: false, generateMipmaps: true, depth: true });
  reflect.reflector.updateBeforeType = T17.NodeUpdateType.RENDER;
  const rise2 = N3.smoothstep(1e-3, 0.311, reflect.getDepthNode().r);
  const dry2 = N3.oneMinus(N3.smoothstep(0.14, 0.9, moist));
  const noise5 = tex.rb.sub(N3.vec2(0.48, 0.57));
  const wave = noise5.mul(N3.vec2(0.013, 0.024)).mul(rise2).mul(dry2.add(0.26));
  reflect.uvNode = N3.screenUV.flipX().add(wave);
  const scale2 = N3.max(N3.log2(N3.screenSize.x.div(1240)), 0);
  reflect.levelNode = rise2.mul(dry2.mul(1.93).add(0.78).add(scale2)).add(dry2.mul(0.81));
  const graze = N3.oneMinus(N3.abs(N3.positionViewDirection.dot(N3.normalView)));
  const tileShade = tex.r.mul(N3.color(2831682)).mul(N3.oneMinus(moist.mul(0.48)));
  const dist = N3.min(N3.float(11.94).sub(N3.abs(N3.positionWorld.x)), N3.positionWorld.z.add(11.14));
  const shade2 = N3.smoothstep(0.01, 1.02, dist).mul(0.61).add(0.39);
  material.colorNode = tileShade.mul(shade2);
  material.roughnessNode = N3.mix(N3.float(0.67), N3.float(0.391), moist);
  if (!globalThis.__matrixFast) material.emissiveNode = reflect.rgb.mul(N3.mix(N3.float(0.076), N3.float(0.402), moist)).mul(graze.mul(0.82).add(0.32)).mul(shade2);
  const floor3 = mesh(root, new T17.PlaneGeometry(24, 24), material, 0, 0, -6.5, false);
  floor3.add(reflect.target);
  floor3.rotation.x = -Math.PI / 2;
  return { reflect, stone };
}
function face3(parent) {
  box(parent, mat(iron2, 0.33, 0.51), 0.342, 0.071, 0.155, -3.485, 2.601, 4.258, 0.013);
  const pivot = group(parent, -3.382, 2.601, 4.139);
  pivot.scale.setScalar(0.82);
  pivot.rotation.y = Math.PI;
  const surface4 = fabric(512, 512, (g, w, h) => {
    g.fillStyle = "#f7edd9";
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 38px Arial";
    for (let j = 0; j < 120; j++) {
      const a = j / 120 * TAU;
      g.fillStyle = j === 0 ? "#f04227" : "#113345";
      g.save();
      g.rotate(a);
      g.fillRect(j % 5 ? -1.5 : -3.4, -238, j % 5 ? 3 : 6.8, j % 5 ? 10 : 24);
      g.restore();
      if (j % 5 === 0) g.fillText(String(j / 5 || 24), Math.sin(a) * 182, -Math.cos(a) * 182);
    }
    g.fillStyle = "#c54426";
    g.font = "italic bold 32px Arial";
    g.fillText("CALA SERA", 0, 77);
  });
  const brass3 = mat(9660724, 0.35, 0.6), m = mat(ink5, 0.55, 0.6);
  cyl(pivot, m, 0.57, 0.143, 0, 0, 0, "z", 56);
  ring(pivot, brass3, 0.535, 0.017, 0, 0, 0.074, "z", 56);
  mesh(pivot, new T17.CircleGeometry(0.518, 72), unlit(15525079, { map: surface4 }), 0, 0, 0.075, false);
  cyl(pivot, brass3, 0.032, 0.052, 0, 0, 0.099, "z", 20);
  return [0.198, 0.31, 0.462].map((h, j) => {
    const hand2 = group(pivot, 0, 0, 0.084 + j * 0.01);
    hand2.userData.moves = true;
    box(hand2, j === 2 ? mat(signal) : m, j === 2 ? 8e-3 : j === 1 ? 0.017 : 0.025, h + 0.085, 7e-3, 0, h * 0.5 - 0.043, 0);
    return hand2;
  });
}
function dress(k) {
  for (const x of [5.794, -9.68]) {
    k.solid(ink5, 1.94, 0.95, 0.67, x, 0.605, 3.795, "steel");
    k.solid(signal, 1.916, 0.88, 0.707, x, 0.605, 3.795, "steel");
    k.solid(ink5, 2, 0.06, 0.74, x, 1.089, 3.795);
    k.solid(steel, 1.948, 0.022, 0.706, x, 1.121, 3.795, "steel");
    for (let j = 0; j < 6; j++) {
      k.solid(11218455, 1.85, 0.118, 0.03, x, 0.288 + j * 0.134, 3.439, "steel");
      k.solid(steel, 1.825, 0.035, 0.051, x, 0.325 + j * 0.134, 3.417, "steel");
    }
    for (const i of [-1, 1]) for (const j of [-1, 1]) k.beam(tire, [x + 0.78 * i, 0.086, 3.766 + 0.295 * j], [x + 0.78 * i, 0.086, 3.806 + 0.295 * j], 0.169, 0.169, "shell", true);
    for (let i = 0; i < 5; i++) {
      const u = x + 0.594 - i * 0.174;
      k.pole(i % 2 ? chalk : blue, 0.063, 0.257, u, 1.257, 3.806);
      k.pole(i % 2 ? signal : steel, 0.064, 0.057, u, 1.39, 3.806);
    }
  }
  for (const [x, z, angle2] of [[-9.163, 4.805, 0.237], [3.872, -2.925, -0.12], [-0.27, 4.821, 0.28]]) {
    k.place(x, 0, z, angle2);
    k.solid(slate, 0.87, 0.069, 0.87, 0, 0.114, 0, "steel");
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.beam(tire, [a * 0.322, 0.054, b * 0.314], [a * 0.322, 0.054, b * 0.36], 0.115, 0.115, "shell", true);
    for (const side2 of [-1, 1]) k.pole(steel, 0.023, 1.238, 0.384, 0.717, side2 * 0.312);
    k.solid(iron2, 0.061, 0.068, 0.662, 0.384, 1.318, 0, "steel");
    for (let i = 0; i < 4; i++) {
      const y = 0.276 + i * 0.266;
      k.pole(tire, 0.386, 0.232, 0.017 * (i % 2), y, 0, "shell");
      k.pole(4342337, 0.325, 0.243, 0, y, 0, "shell");
      k.pole(iron2, 0.254, 0.251, 0, y, 0, "steel");
      k.pole(ink5, 0.237, 0.255, 0, y, 0);
      for (let j = -1; j <= 1; j++) k.pole(ink5, 0.392, 9e-3, 0, y + 0.056 * j, 0, "shell");
      k.solid(i === 2 ? signal : ochre, 0.069, 0.149, 0.024, 0, y, -0.384);
    }
  }
  k.commit();
}
function engraved(parent) {
  const panel5 = group(parent, -6.31, 2.74, 4.229);
  panel5.rotation.y = Math.PI;
  const board = mat(5322281, 0.57, 0.25), band2 = mat(14721109, 0.383, 0.49);
  box(panel5, board, 2.011, 0.703, 0.11, 0, 0, 0, 0.05);
  box(panel5, band2, 1.948, 0.624, 0.061, 0, 0, 0.072, 0.019);
  const texture10 = fabric(1024, 272, (c, W, H) => {
    const fill = c.createLinearGradient(0, 0, W, H);
    fill.addColorStop(0, "#b37632");
    fill.addColorStop(0.38, "#ffe0a1");
    fill.addColorStop(1, "#d99745");
    c.fillStyle = fill;
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#563820";
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 4;
    c.strokeRect(14, 14, W - 28, H - 28);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? "#ae622b" : "#fff1b9";
      c.fillRect(180 + i * 42, 191, 35, 18);
    }
    for (const d of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const a = 1.293 + i / 8 * 3.481;
        c.save();
        c.translate(W * 0.5 + d * (432 + 62 * Math.cos(a)), 146 + 77 * Math.sin(a));
        c.rotate(d * a);
        c.fillStyle = "#51371c";
        c.beginPath();
        c.ellipse(0, 0, 8, 17, 0.44, 0, TAU);
        c.fill();
        c.restore();
      }
    }
    c.fillStyle = "#322014";
    c.font = "italic 900 89px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(t("tour.plate"), W * 0.5, 126, 673);
  });
  mesh(panel5, new T17.PlaneGeometry(1.898, 0.586), mat(16777215, 0.34, 0.34, { map: texture10 }), 0, 0, 0.105);
  for (const x of [-0.929, 0.929]) for (const y of [-0.261, 0.261]) cyl(panel5, band2, 0.019, 0.042, x, y, 0.114, "z", 14);
  panel5.visible = false;
  return panel5;
}
var Hangar = class {
  award;
  root;
  floor;
  hands;
  table;
  lift;
  routes;
  gates = [];
  constructor(parent) {
    const root = this.root = group(parent);
    this.floor = deck(root);
    this.award = engraved(root);
    this.hands = face3(root);
    this.table = table2(root);
    this.lift = new Lift(root);
    dress(new Kit(group(root, 4.82, 0, -0.9)));
    this.routes = routeMap(root);
    const k = new Kit(root), enamel2 = 13223607;
    const wall = (x, y, z, len, yaw) => {
      k.place(x, y, z, yaw);
      k.solid(enamel2, len, 6.88, 0.195, 0, 3.44, 0.316);
      k.solid(4677992, len, 1.39, 0.247, 0, 0.695, 0.28, "steel");
      k.solid(iron2, len, 0.109, 0.268, 0, 0.053, 0.275, "steel");
      k.solid(steel, len, 0.086, 0.249, 0, 1.46, 0.263, "steel");
      for (let i = -len / 2 + 0.14; i < len * 0.5; i += 0.277) k.solid(11184025, 0.068, 5.49, 0.063, i, 4.21, 0.213, "steel");
      for (const h of [3.4, 4.68, 6.3]) k.solid(9474444, len, 0.083, 0.114, 0, h, 0.145, "steel");
      k.solid(ink5, len - 0.16, 1.3, 0.113, 0, 5.52, 0.153, "steel");
      for (let i = -len / 2 + 0.52; i < len / 2; i += 0.72) {
        for (const y2 of [5.217, 5.811]) k.solid(k.rng.pick([7833230, 11970960, 9081748]), 0.661, 0.531, 0.046, i, y2, 0.084, "glass");
      }
    };
    wall(-7.746, 0, 4.49, 8.38, 0);
    wall(8.75, 0, 4.49, 6.46, 0);
    wall(0, 0, -11, 24.64, Math.PI);
    for (const s of [-1, 1]) wall(s * 11.75, 0, -3.25, 16.48, -s * Math.PI / 2);
    k.place();
    k.solid(slate, 24, 0.177, 16, 0, 6.77, -3.12, "steel");
    k.solid(iron2, 9.3, 2.08, 0.247, 1, 5.828, 4.68, "steel");
    for (let i = -3; i < 6; i++) k.solid(ink5, 0.043, 2.05, 0.061, i, 5.83, 4.536);
    for (const x of [-3.572, 5.57, -9.28, 9.28]) {
      for (const z of [4.49, -10.75]) {
        k.solid(ink5, 0.248, 6.67, 0.399, x, 3.33, z, "steel");
        k.solid(iron2, 0.33, 6.676, 0.055, x, 3.33, z - 0.182, "steel");
        k.solid(ochre, 0.347, 1.13, 0.08, x, 0.593, z - 0.198, "steel");
        for (let i = 0; i < 4; i++) k.solid(slate, 0.27, 0.113, 0.032, x, 0.187 + 0.263 * i, z - 0.236, "steel", 0, 0.47);
        k.solid(slate, 0.536, 0.108, 0.627, x, 0.055, z, "steel");
      }
    }
    for (const z of [4.172, 0.852, -2.47, -5.79, -9.11]) {
      for (const y of [5.26, 6.35]) k.solid(iron2, 23.6, 0.178, 0.148, 0, y, z, "steel");
      for (let i = 0; i < 20; i++) k.beam(iron2, [i * 1.18 - 11.8, i % 2 ? 6.34 : 5.27, z], [i * 1.18 - 10.62, i % 2 ? 5.27 : 6.34, z], 0.087, 0.088);
      for (const x of [-9, -3, 3, 9]) {
        k.solid(ink5, 5.526, 0.168, 0.259, x, 5.017, z, "steel");
        k.solid(cream, 5.263, 0.039, 0.205, x, 4.926, z, "light");
        for (const s of [-1, 1]) k.solid(steel, 0.025, 0.386, 0.053, x + s * 1.91, 5.113, z, "steel");
      }
    }
    for (const z of [4.692, 4.9]) k.solid(tire, 21, 0.02, 0.06, 0, 0.01, z, "steel");
    k.solid(8356737, 24, 0.18, 2, 0, -0.11, 6.5);
    k.solid(iron2, 24, 0.26, 0.24, 0, -0.104, 7.47, "steel");
    for (let i = -3; i <= 3; i++) {
      const x = i * 3.18;
      k.pole(iron2, 0.038, 1.046, x, 0.527, 7.35);
      k.solid(steel, 0.141, 0.151, 0.137, x, 0.078, 7.35, "steel");
      k.pole(ochre, 0.042, 0.136, x, 0.878, 7.35);
      if (i < 3) for (const h of [0.406, 0.776, 1.026]) {
        if (h > 1) k.beam(iron2, [x, h, 7.35], [x + 3.18, h, 7.35], 0.043, 0.043, "steel", true);
        else for (let j = 0; j < 5; j++) {
          const pt = (n) => [x + n * 0.636, h - 0.06 * Math.sin(n / 5 * Math.PI), 7.35];
          k.beam(iron2, pt(j), pt(j + 1), 0.013);
        }
      }
    }
    fitOut(k);
    k.commit();
    const canvas = mat(11774348, 0.82, 0.046, { side: T17.DoubleSide, map: grain(128, 5, 0.5) });
    for (const side2 of [-1, 1]) {
      const gate = group(root, 1, 0, 4.886);
      gate.userData.moves = true;
      this.gates.push(gate);
      const k2 = new Kit(gate);
      k2.solid(7505291, 4.575, 4.97, 0.199, 2.28 * side2, 2.504, 0, "steel");
      for (let i = 0; i < 19; i++) {
        const x = (0.115 + i * 0.238) * side2;
        k2.solid(9806502, 0.061, 4.65, 0.076, x, 2.353, -0.105, "steel");
      }
      for (const y of [0.155, 1.33, 3.076, 4.68]) k2.solid(iron2, 4.537, 0.118, 0.076, 2.28 * side2, y, -0.145, "steel");
      for (let j = 0; j < 6; j++) k2.solid(10797007, 0.682, 0.86, 0.089, (0.405 + j * 0.747) * side2, 3.748, -0.147, "glass");
      for (const x of [0.124, 2.28, 4.452]) k2.solid(iron2, 0.105, 4.767, 0.098, x * side2, 2.417, -0.14, "steel");
      k2.solid(tire, 0.043, 4.798, 0.211, 0.026 * side2, 2.4, 0);
      k2.solid(ochre, 0.061, 0.49, 0.061, 0.266 * side2, 1.65, -0.203, "steel");
      k2.commit();
      grid(root, canvas, 78, 12, (u, v) => {
        const z = 0.096 * Math.sin(u * 59 + v * 2) + 0.041 * Math.cos(u * 27 - v);
        return [1 + side2 * (4.68 + u * (0.857 + 0.19 * v) + 0.12 * v * v), 4.734 - 0.976 * v - 0.115 * v * Math.sin(u * 4 + 1), 4.135 + z];
      });
    }
  }
  update(time, opening) {
    for (let i = 0; i < this.gates.length; i++) this.gates[i].position.x = 1 + (i === 0 ? -1 : 1) * lerp(0.08, 4.61, opening);
    for (let i = 0; i < 3; i++) this.hands[i].rotation.z = -(time + 6 * 3600 + 22 * 60 + 33) * TAU / [86400, 3600, 60][i];
  }
};


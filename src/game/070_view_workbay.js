// src/view/workbay.ts
const T13=__webgpu;
var ink = 1583410;
var panel = 12108477;
var aluminium = 7897988;
var trim = 15327175;
var drawers = 11353643;
var face = Math.PI * 0.5;
function graphics(k) {
  const noise5 = new Random(41, "service boards");
  const enamel2 = (g, w, h) => {
    for (let j = 0; j < 5900; j++) {
      g.fillStyle = noise5.next() < 0.61 ? "#1723201b" : "#f5f2ea20";
      g.fillRect(noise5.next() * w, noise5.next() * h, noise5.range(0.7, 4), noise5.range(0.4, 2));
    }
  };
  for (const n of [1, 2]) k.decal("door" + n, 768, 584, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, "#758183");
    wash.addColorStop(0.15, "#a9b4b6");
    wash.addColorStop(0.67, "#bfcbc8");
    wash.addColorStop(0.85, "#a8b3af");
    wash.addColorStop(1, "#849594");
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#374e58";
    g.fillRect(0, h * 0.76, w, h * 0.24);
    g.fillStyle = "#c9c0a8";
    g.fillRect(0, h * 0.72, w, 14);
    g.fillStyle = "#ad4732";
    g.fillRect(0, h * 0.747, w, 5);
    g.fillStyle = "#31414b";
    g.font = "900 164px sans-serif";
    g.textAlign = "center";
    g.save();
    g.translate(w * 0.5, h * 0.536);
    g.scale(0.857, 1);
    g.fillText("0" + n, 0, 0);
    g.restore();
    for (let i = 0; i < h; i += 19) {
      g.fillStyle = "#39484d81";
      g.fillRect(0, i, w, 2);
      g.fillStyle = "#ecefeb76";
      g.fillRect(0, i + 2, w, 2);
      if (i % 76 === 0) {
        g.fillStyle = "#324049a8";
        g.fillRect(0, i, w, 2);
      }
    }
    enamel2(g, w, h);
  }, false, 0, false, true);
  k.decal("club-wall", 1024, 184, (g, w, h) => {
    g.fillStyle = "#152935";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#84908a";
    g.lineWidth = 3;
    g.strokeRect(9, 9, w - 18, h - 18);
    clubText(g, w, h, "#f9f3e4");
    enamel2(g, w, h);
  }, false, 0, false, true);
  k.decal("sketch", 768, 432, (g, w, h) => {
    g.fillStyle = "#25435a";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 16) {
      g.fillStyle = i % 64 ? "#aec3cc1f" : "#c7d8dd33";
      g.fillRect(i, 0, 1, h);
      g.fillRect(0, i, w, 1);
    }
    g.strokeStyle = "#ece6ce";
    g.fillStyle = "#ece6ce";
    g.lineWidth = 2;
    g.strokeRect(18, 18, w - 36, h - 36);
    const plot4 = (a) => {
      g.beginPath();
      for (const [x, y] of a) g.lineTo(x, y);
      g.stroke();
    };
    plot4([
      [88, 269],
      [89, 213],
      [111, 186],
      [219, 161],
      [299, 105],
      [432, 100],
      [527, 157],
      [625, 177],
      [665, 211],
      [683, 258],
      [664, 271],
      [613, 272],
      [593, 217],
      [572, 197],
      [535, 197],
      [510, 220],
      [493, 272],
      [254, 272],
      [242, 221],
      [215, 197],
      [182, 197],
      [155, 216],
      [138, 270],
      [88, 269]
    ]);
    plot4([[250, 161], [309, 116], [427, 113], [492, 159], [250, 161]]);
    plot4([[377, 116], [377, 161], [371, 167], [371, 248], [474, 248], [468, 168], [231, 168]]);
    plot4([[100, 200], [222, 177], [571, 167]]);
    plot4([[86, 338], [680, 338]]);
    for (const x of [196, 553]) {
      plot4([[x, 176], [x, 357]]);
      for (const r of [52, 38, 14]) {
        g.beginPath();
        g.arc(x, 250, r, 0, TAU);
        g.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6;
        plot4([[x + 14 * Math.cos(a), 250 + 14 * Math.sin(a)], [x + 38 * Math.cos(a), 250 + 38 * Math.sin(a)]]);
      }
    }
    g.font = "bold 20px monospace";
    g.fillText("2 620 mm", 337, 362);
    g.font = "bold italic 24px Arial";
    g.fillText("SERA 26", 49, 60);
    for (let i = 0; i < 5; i++) g.strokeRect(w - 151, 36 + 8 * i, 108, 8);
  });
  const shadow = fabric(128, 64, (g, w, h) => {
    g.scale(1, h / w);
    const grad = g.createRadialGradient(64, 64, 7, 64, 64, 64);
    grad.addColorStop(0, "#00070cdb");
    grad.addColorStop(0.44, "#02060abc");
    grad.addColorStop(0.73, "#01040870");
    grad.addColorStop(1, "#00000000");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
  });
  k.materials.set("cabinet-shadow", unlit(16777215, { map: shadow, transparent: true, depthWrite: false, side: T13.DoubleSide }));
}
function base(k, x, z, width, depth) {
  k.card("cabinet-shadow", x, 6e-3, z, width * 1.47, depth * 2.46, face, -face);
}
function shutter(k, x, n) {
  const w = 4.84;
  k.solid(ink, w + 0.24, 3.944, 0.252, x, 1.96, 0, "steel");
  k.card("door" + n, x, 1.876, 0.132, w, 3.668, face);
  k.solid(slate, w + 0.59, 0.371, 0.372, x, 3.923, 0.064, "steel");
  k.solid(aluminium, w + 0.53, 0.28, 0.34, x, 3.95, 0.085, "steel");
  k.solid(ink, w + 0.18, 0.121, 0.114, x, 0.061, 0.142, "steel");
  for (const s of [-1, 1]) {
    const post = x + s * (w * 0.5 + 0.02);
    k.solid(aluminium, 0.169, 3.91, 0.179, post, 1.925, 0.168, "steel");
    k.solid(slate, 0.036, 3.8, 0.181, post + s * 0.068, 1.94, 0.172, "steel");
    k.solid(steel, 0.384, 0.042, 0.059, x + s * 1.353, 0.72, 0.164, "steel");
    k.solid(ink, 0.24, 0.094, 0.11, x + s * 1.353, 0.672, 0.147);
    k.pole(ochre, 0.086, 0.919, post, 0.461, 0.55);
    for (const j of [0, 1]) k.pole(ink, 0.087, 0.108, post, 0.525 + 0.245 * j, 0.55);
    k.pole(ink, 0.166, 0.043, post, 0.028, 0.55);
    base(k, post, 0.47, 0.542, 0.68);
  }
  for (let j = -2; j <= 2; j++) {
    const u = x + j * 0.83;
    k.solid(ink, 0.738, 0.349, 0.034, u, 1.393, 0.148);
    k.solid(j === 1 ? 5663089 : 4545894, 0.683, 0.297, 0.039, u, 1.393, 0.156, "glass");
    k.solid(steel, 0.683, 0.038, 0.021, u, 1.525, 0.17, "steel");
  }
  k.solid(ink, 0.256, 0.456, 0.144, x + w * 0.5 + 0.332, 1.239, 0.052, "steel");
  k.solid(panel, 0.193, 0.352, 0.139, x + w * 0.5 + 0.332, 1.24, 0.073);
  for (const s of [-1, 1]) k.solid(s > 0 ? signal : 3509369, 0.09, 0.09, 0.032, x + w * 0.5 + 0.332, 1.24 + 0.081 * s, 0.15);
}
function cabinet(k, x, open = false) {
  const paint2 = open ? blue : drawers;
  base(k, x, 0.27, 1.126, 0.684);
  for (const s of [-1, 1]) for (const z of [0.038, 0.547]) {
    const at3 = x + s * 0.437;
    k.beam(tire, [at3 - 0.034, 0.086, z], [at3 + 0.034, 0.086, z], 0.123, 0.123, "shell", true);
    k.solid(steel, 0.049, 0.08, 0.138, at3, 0.136, z, "steel");
  }
  k.solid(paint2, 1.106, 0.75, 0.611, x, 0.528, 0.275, "steel");
  k.solid(ink, 1.139, 0.05, 0.64, x, 0.924, 0.275);
  k.solid(12032117, 1.127, 0.028, 0.635, x, 0.957, 0.275);
  for (let j = 0; j < 5; j++) {
    const y = 0.243 + j * 0.144, z = 0.591 + Number(open && j === 3) * 0.323;
    if (z > 0.7) {
      k.solid(slate, 0.936, 0.098, 0.304, x, y, 0.746, "steel");
      for (let i = 0; i < 6; i++) k.solid(i % 2 ? steel : ink, 0.07, 0.091, 0.277, x + 0.14 * (i - 2.5), y + 0.027, 0.736, "steel");
    }
    k.solid(paint2, 1.024, 0.131, 0.066, x, y, z, "steel");
    k.solid(ink, 1.021, 0.038, 0.024, x, y + 0.036, z + 0.037);
    k.solid(steel, 0.983, 0.021, 0.05, x, y + 0.05, z + 0.059, "steel");
  }
  for (let j = 0; j < 4; j++) {
    const q2 = x - 0.39 + j * 0.203;
    k.pole([chalk, tire, aluminium, slate][j], 0.059, 0.201, q2, 1.071, 0.16);
    k.pole(j === 2 ? signal : trim, 0.052, 0.04, q2, 1.19, 0.16);
    k.pole(j % 2 === 0 ? blue : signal, 0.0599, 0.072, q2, 1.06, 0.16);
  }
}
function personnel(k, x) {
  k.solid(slate, 1.211, 2.43, 0.19, x, 1.207, 0.053, "steel");
  k.solid(5796737, 1.04, 2.308, 0.13, x, 1.159, 0.106, "steel");
  k.solid(ink, 0.763, 0.82, 0.034, x, 1.687, 0.171);
  k.solid(5665415, 0.714, 0.772, 0.024, x, 1.687, 0.188, "glass");
  k.solid(steel, 0.764, 0.056, 0.072, x, 1.291, 0.172, "steel");
  k.solid(steel, 0.241, 0.035, 0.089, x + 0.29, 0.992, 0.213, "steel");
  k.solid(aluminium, 0.978, 0.293, 0.043, x, 0.173, 0.169, "steel");
  k.solid(2389858, 0.407, 0.184, 0.09, x, 2.56, 0.128, "light");
  k.solid(cream, 0.226, 0.034, 0.035, x, 2.56, 0.171, "light");
  for (const s of [-1, 1]) k.solid(cream, 0.094, 0.026, 0.034, x + 0.085, 2.56 + s * 0.027, 0.171, "light", 0, -s * 0.674);
}
function office(k, x) {
  const span5 = 4.352;
  k.solid(ink, span5, 1.578, 0.153, x, 1.825, 0.057, "steel");
  for (let j = -1; j <= 1; j++) {
    const a = x + j * 1.408;
    k.solid(j ? 5796736 : 6652556, 1.344, 1.452, 0.032, a, 1.844, 0.132, "glass");
    k.solid(11906977, 1.31, 0.164, 0.014, a, 2.426, 0.155, "steel");
    for (let i = 0; i < 9; i++) {
      k.solid(10462623, 1.344, 0.036, 0.035, a, 2.334 - 0.066 * i, 0.164, "steel");
    }
    for (const s of [-1, 1]) k.solid(slate, 0.01, 0.757, 0.022, a + 0.553 * s, 2.138, 0.185, "steel");
  }
  k.solid(steel, span5 + 0.12, 0.062, 0.282, x, 1.047, 0.111, "steel");
}
function lockers(k, x, n = 4) {
  for (let i = 0; i < n; i++) {
    const a = x + (0.5 + i - n * 0.5) * 0.411;
    k.solid(slate, 0.41, 1.85, 0.473, a, 0.988, 0.16, "steel");
    k.solid(i % 3 ? panel : 9872030, 0.399, 1.76, 0.03, a, 0.98, 0.407, "steel");
    k.solid(trim, 0.164, 0.072, 0.013, a, 1.736, 0.425);
    for (const z of [0.242, 1.462]) for (let j = 0; j < 4; j++) k.solid(slate, 0.193, 0.015, 0.015, a, z + 0.035 * j, 0.424);
    k.solid(ink, 0.05, 0.183, 0.039, a + 0.136, 0.938, 0.428);
  }
  base(k, x, 0.216, n * 0.411, 0.77);
}
function bench(k, x) {
  const w = 3.63;
  base(k, x, 0.249, w, 0.9);
  k.solid(10713938, w, 0.086, 0.72, x, 0.953, 0.244);
  k.solid(slate, w - 0.02, 0.082, 0.643, x, 0.869, 0.244, "steel");
  k.solid(4544349, w - 0.063, 1.227, 0.094, x, 1.611, 0.037);
  for (const s of [-1, 1]) {
    for (const z of [9e-3, 0.504]) k.solid(aluminium, 0.092, 0.88, 0.101, x + s * 1.701, 0.436, z, "steel");
    k.solid(aluminium, 0.058, 1.321, 0.167, x + s * 1.754, 1.607, 0.051, "steel");
    k.solid(ochre, 0.023, 0.035, 0.48, x + s * 1.701, 0.352, 0.237, "steel");
    for (let i = 0; i < 5; i++) {
      const at3 = x + s * (1.693 - i * 0.128);
      const top3 = s === -1 ? 1.851 : 1.805, low = top3 - (i * 0.042 + 0.297);
      k.beam(steel, [at3, top3, 0.111], [at3, low, 0.111], 0.035, 0.025);
      k.solid(i % 3 === 1 ? signal : ink, 0.069, 0.191, 0.053, at3, low, 0.13);
      k.solid(steel, 0.118, 0.036, 0.062, at3, top3, 0.126, "steel");
    }
  }
  k.solid(blue, 1.74, 0.94, 0.054, x, 1.665, 0.112, "steel");
  k.card("sketch", x, 1.665, 0.142, 1.68, 0.913, face);
  k.solid(ink, w, 0.142, 0.38, x, 2.25, 0.097, "steel");
  k.solid(cream, w - 0.134, 0.048, 0.069, x, 2.192, 0.257, "light");
  for (const s of [-1, 1]) {
    const a = x + s * 0.912;
    k.solid(blue, 1.236, 0.249, 0.536, a, 0.212, 0.233);
    k.solid(ink, 1.25, 0.03, 0.556, a, 0.343, 0.233);
    k.solid(steel, 0.26, 0.039, 0.034, a, 0.23, 0.511, "steel");
    k.solid(blue, 0.72, 0.102, 0.37, a, 1.046, 0.198);
    k.solid(steel, 0.71, 0.027, 0.38, a, 1.105, 0.198, "steel");
  }
}
function rack(k, x) {
  k.solid(ink, 3.304, 2.169, 0.123, x, 1.126, 0.03, "steel");
  for (const s of [-1, 1]) k.solid(aluminium, 0.104, 2.301, 0.77, x + 1.683 * s, 1.15, 0.265, "steel");
  for (let i = 0; i < 3; i++) k.solid(10192490, 3.276, 0.067, 0.765, x, 0.13 + i * 0.992, 0.26, "steel");
  for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) {
    if (i === 4 && j === 0) continue;
    const at3 = x + (i - 4) * 0.349, y = 0.535 + j * 0.992;
    k.beam(tire, [at3 - 0.149, y, 0.296], [at3 + 0.149, y, 0.296], 0.736, 0.736, "shell", true);
    for (const s of [-1, 0, 1]) k.beam(ink, [at3 + 0.078 * s - 0.012, y, 0.296], [at3 + 0.078 * s + 0.012, y, 0.296], 0.742, 0.742, "shell", true);
    k.solid(i % 4 === 0 ? signal : cream, 0.1, 0.12, 0.011, at3, y, 0.65);
  }
  base(k, x, 0.27, 3.51, 0.83);
}
function spool(k, x) {
  k.beam(slate, [x, 1.78, 0.023], [x, 1.78, 0.22], 0.74, 0.74, "steel", true);
  k.beam(11684654, [x, 1.78, 0.219], [x, 1.78, 0.265], 0.721, 0.721, "steel", true);
  k.beam(ink, [x, 1.78, 0.258], [x, 1.78, 0.297], 0.149, 0.149, "steel", true);
  const loop = (i) => [x + 0.233 * Math.cos(i / 15 * TAU), 0.885 + 0.491 * Math.sin(i / 15 * TAU), 0.239];
  for (let i = 0; i < 15; i++) k.beam(tire, loop(i), loop(i + 1), 0.042, 0.042, "shell", true);
  k.beam(tire, [x + 0.117, 1.78, 0.281], loop(4), 0.042, 0.042, "shell", true);
  k.beam(steel, loop(3), [x + 0.224, 1.078, 0.28], 0.05, 0.05, "steel", true);
}
function fitOut(k) {
  graphics(k);
  k.place(-11.72, 0, -3.25, -face);
  shutter(k, -4.616, 1);
  shutter(k, 1.203, 2);
  personnel(k, 5.17);
  spool(k, 6.592);
  k.place(11.72, 0, -3.25, face);
  rack(k, -5.332);
  bench(k, -1.381);
  cabinet(k, 1.316);
  lockers(k, 3.436, 5);
  personnel(k, 5.893);
  k.place(0, 0, -10.939);
  office(k, -6.42);
  personnel(k, -10.34);
  bench(k, 3.08);
  cabinet(k, -2.003, true);
  spool(k, -2.959);
  lockers(k, 7.336, 6);
  k.solid(slate, 5.872, 1.081, 0.12, 0.232, 3.426, 0.023, "steel");
  k.card("club-wall", 0.232, 3.426, 0.089, 5.828, 1.041, face);
  for (const x of [-2.605, 3.064]) for (const y of [2.987, 3.881]) k.solid(steel, 0.046, 0.046, 0.023, x, y, 0.094, "steel");
  k.place();
}


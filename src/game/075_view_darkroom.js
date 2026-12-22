// src/view/darkroom.ts
const T15=__webgpu;
var brass2 = 12293470;
var ink3 = 1648690;
var black = 1186850;
var wood = 10841936;
var iron = 6647151;
var X2 = -7.268;
var Z2 = 2.35;
var face2 = Math.PI * 0.5;
var lightDesk = { x: X2, z: Z2 };
var top = 0.065;
function prints2(k) {
  const rng = new Random(76, "archive");
  for (let j = 0; j <= 1; j++) k.decal("postcard" + j, 384, 243, (g, w, h) => {
    const horizon = g.createLinearGradient(0, 0, 0, h);
    horizon.addColorStop(0, j ? "#6b7587" : "#717876");
    horizon.addColorStop(0.48, j ? "#fac895" : "#efdcad");
    horizon.addColorStop(1, j ? "#d47946" : "#dcb785");
    g.fillStyle = horizon;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff0cc";
    g.beginPath();
    g.arc(j ? 284 : 63, 87, 31, 0, TAU);
    g.fill();
    for (let band2 = 0; band2 < 3; band2++) {
      g.beginPath();
      g.moveTo(0, h);
      for (let i = 0; i < w + 4; i += 4) g.lineTo(i, 99 + band2 * 31 + 38 * Math.sin(i * 0.015 + j + band2) + 5 * Math.sin(i * 0.13 + band2));
      g.lineTo(w, h);
      g.fillStyle = j ? ["#917a78", "#735749", "#32383f"][band2] : ["#a48e76", "#76645c", "#36413e"][band2];
      g.fill();
    }
    g.fillStyle = j ? "#374d5c" : "#313c38";
    g.fillRect(0, 154, w, 89);
    for (let i = 0; i < 235; i++) {
      g.fillStyle = i % 2 ? "#b8a8958e" : "#e4d4ae99";
      g.fillRect(w * rng.next(), 154 + rng.next() * 89, rng.next() * 30, 1.6);
    }
    if (j) {
      g.fillStyle = "#1e2a38";
      g.fillRect(27, 174, 203, 24);
      g.fillStyle = "#f6e7c8";
      g.fillRect(44, 148, 172, 25);
      g.fillStyle = "#162935";
      g.fillRect(53, 154, 158, 6);
      g.fillRect(80, 126, 39, 22);
      g.fillRect(189, 124, 4, 24);
      g.fillStyle = "#ad6331";
      g.fillRect(80, 134, 39, 14);
      g.fillStyle = "#e89c58";
      g.fillRect(114, 198, 18, 27);
    } else {
      g.fillStyle = "#e6dab9";
      g.fillRect(266, 81, 27, 110);
      g.fillStyle = "#762e22";
      g.fillRect(261, 87, 37, 12);
      g.fillRect(266, 120, 27, 18);
      g.fillStyle = "#212929";
      g.fillRect(267, 61, 25, 23);
      g.fillStyle = "#f8eaba";
      g.fillRect(271, 63, 17, 13);
      g.fillStyle = "#534036";
      g.fillRect(257, 57, 45, 5);
      g.fillRect(262, 54, 35, 3);
    }
    for (let j2 = 0; j2 < 4800; j2++) {
      g.fillStyle = j2 % 2 ? "#3e351a4d" : "#fff1d842";
      g.fillRect(rng.next() * w, rng.next() * h, 1.43, 1.34);
    }
  }, true);
  k.decal("glass-top", 896, 432, (g, w, h) => {
    g.fillStyle = "#ffefd7";
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 96; j++) {
      const dx2 = w / 96 * j;
      g.fillStyle = j % 4 ? "#3441421b" : "#34414239";
      g.fillRect(dx2, 0, 1, h);
      g.fillRect(0, dx2, w, 1);
      g.fillStyle = "#2f36399a";
      for (const y of [4, h - 4]) g.fillRect(dx2, y, 1.24, (j % 8 ? 6 : 13) * (y === 4 ? 1 : -1));
    }
    const shade2 = (x, y, a, b, r) => {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      g.scale(a, b);
      const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, "#140e08cd");
      gradient.addColorStop(0.48, "#3022229e");
      gradient.addColorStop(0.75, "#37302752");
      gradient.addColorStop(1, "#41291400");
      g.fillStyle = gradient;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    };
    shade2(w * 0.51, h * 0.61, w * 0.416, h * 0.584, -0.02);
    shade2(95, 312, 58, 52, -0.26);
    shade2(88, 133, 99, 82, 0.3);
    shade2(812, 135, 119, 92, -0.2);
    shade2(779, 311, 46, 125, -0.13);
  }, true);
  k.decal("proof", 168, 472, (g, w, h) => {
    g.fillStyle = "#27252b";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 29; i++) for (const x of [4, w - 16]) {
      g.fillStyle = "#f5dfc0";
      g.fillRect(x, 5 + i * 16, 12, 9);
    }
    for (let i = 0; i < 5; i++) {
      const y = 9 + 92 * i;
      g.fillStyle = i % 2 ? "#8c8474" : "#837369";
      g.fillRect(22, y, 124, 84);
      g.fillStyle = "#404245";
      g.fillRect(22, y, 124, 43);
      const x = 35 + 7 * i, c = 61 - i * 5;
      g.fillStyle = "#f8dcc1";
      g.fillRect(x, y + 33, c, 26);
      g.fillStyle = "#a5927f";
      g.fillRect(x + 7, y + 25, c - 16, 13);
      g.fillStyle = "#44433f";
      g.fillRect(x + 12, y + 28, c - 24, 7);
      for (const u of [x + 10, x + c - 10]) {
        g.beginPath();
        g.arc(u, y + 57, 6, 0, TAU);
        g.fill();
      }
    }
  }, true);
  k.decal("drawer-make", 512, 97, (g, w, h) => {
    g.fillStyle = "#1d303c";
    g.fillRect(0, 0, w, h);
    clubText(g, w, h, "#efe1be");
  });
}
function lightbox(k) {
  for (const x of [-0.91, 0.91]) for (const z of [-0.416, 0.416]) {
    k.solid(iron, 0.068, 0.954, 0.068, x, -0.497, z, "steel");
    k.solid(ink3, 0.105, 0.073, 0.105, x, -0.946, z);
  }
  for (const x of [-0.91, 0.91]) k.solid(iron, 0.044, 0.052, 0.81, x, -0.636, 0, "steel");
  k.solid(iron, 1.79, 0.043, 0.042, 0, -0.634, -0.398, "steel");
  k.solid(wood, 2.05, 0.095, 1.035, 0, -0.0475, 0);
  k.solid(ink3, 2.045, 0.052, 1.011, 0, 0.023, 0);
  k.solid(ink3, 1.98, 0.017, 0.947, 0, 0.056, 0);
  k.card("glass-top", 0, top, 0, 1.953, 0.926, face2, -face2);
  k.card("drawer-make", 0, -0.046, 0.519, 0.369, 0.073, face2);
  for (const x of [-0.979, 0.979]) {
    k.solid(slate, 0.047, 0.81, 0.057, x, 0.387, -0.409, "steel");
    k.pole(ink3, 0.067, 0.01, x, 0.781, -0.407);
    k.pole(steel, 0.034, 7e-3, x, 0.788, -0.407);
    k.solid(ink3, 0.046, 9e-3, 5e-3, x, 0.791, -0.407);
    k.solid(steel, 0.016, 0.669, 8e-3, x, 0.398, -0.377, "steel");
    k.solid(ink3, 0.091, 0.077, 0.09, x, 0.084, -0.407);
    k.solid(iron, 0.035, 0.039, 0.734, x, 0.056, 0.013, "steel");
    k.solid(steel, 0.016, 0.012, 0.739, x, 0.072, 0.014, "steel");
    k.beam(iron, [x, 0.712, -0.393], [x, 0.663, -0.301], 0.026, 0.026, "steel", true);
    for (const z of [-0.305, 0.332]) k.pole(black, 0.011, 0.012, x, 0.078, z, "steel");
  }
  k.solid(iron, 2, 0.061, 0.091, 0, 0.75, -0.408, "steel");
  k.solid(steel, 1.914, 0.017, 0.063, 0, 0.777, -0.366, "steel");
  k.solid(cream, 1.862, 0.029, 0.044, 0, 0.704, -0.362, "light");
  k.solid(black, 1.923, 0.011, 0.027, 0, 0.724, -0.352);
  for (let i = 0; i < 16; i++) k.solid(slate, 0.041, 7e-3, 0.043, i * 0.064 - 0.5, 0.786, -0.421, "steel");
  k.solid(signal, 0.042, 0.021, 0.018, 0.863, 0.754, -0.361, "light");
  k.solid(ink3, 0.048, 0.019, 0.019, 0.795, 0.754, -0.361);
  for (const x of [-0.441, 0.441]) {
    k.solid(slate, 0.041, 0.021, 0.802, x, 0.075, 0, "steel");
    k.solid(slate, 0.033, 0.27, 0.041, x, 0.22, -0.363, "steel");
    k.beam(iron, [x, 0.08, -0.126], [x, 0.332, -0.363], 0.027, 0.032, "steel");
  }
  k.solid(ink3, 1.246, 0.042, 0.06, 0, 0.085, 0.378, "steel");
  k.solid(brass2, 1.232, 9e-3, 0.023, 0, 0.104, 0.402, "steel");
}
function archive(k) {
  for (const [x, z, j] of [[-0.785, -0.169, 0], [0.787, -0.198, 1]]) {
    for (let i = 0; i < 3; i++) {
      k.place(x - 5e-3 * i, top + 1e-3 + i * 5e-3, z + 2e-3 * i, (i * 0.115 - 0.062) * (j ? 1 : -1));
      k.solid(i === 2 ? chalk : 13878963, 0.277, 4e-3, 0.194, 0, 1e-3, 0);
      k.card("postcard" + j, 0, 36e-4, -6e-3, 0.257, 0.161, face2, -face2);
    }
  }
  k.place(0.73, top + 2e-3, 0.196, -0.157);
  k.card("proof", 0, 3e-3, 0, 0.137, 0.385, face2, -face2);
  k.place(0.883, top + 0.013, 0.214, 0.158);
  k.solid(signal, 0.021, 0.022, 0.311, 0, 0, 0);
  k.solid(15780240, 0.015, 0.018, 0.029, 0, 0, -0.166);
  k.solid(ink3, 7e-3, 0.01, 0.017, 0, 0, -0.184);
  k.solid(brass2, 0.026, 0.026, 0.036, 0, 0, 0.149, "steel");
  k.solid(13943459, 0.023, 0.024, 0.021, 0, 0, 0.171);
  k.place();
}
function loupe(g) {
  const k = new Kit(g), x = -0.793, z = 0.209;
  const shade2 = mat(1384750, 0.48, 0.324), metal2 = mat(5858154, 0.326, 0.6);
  cyl(g, shade2, 0.091, 0.212, x, 0.172, z, "y", 32);
  cyl(g, metal2, 0.077, 0.039, x, 0.269, z, "y", 36);
  cyl(g, shade2, 0.067, 0.036, x, 0.274, z, "y", 36);
  cyl(g, mat(2638170, 0.137, 0.647), 0.056, 3e-3, x, 0.293, z, "y", 32);
  ring(g, shade2, 0.059, 6e-3, x, 0.296, z, "y", 32);
  for (const y of [0.078, 0.159, 0.225, 0.28]) ring(g, metal2, 0.089, 3e-3, x, y, z, "y", 32);
  ring(g, mat(signal), 0.09, 4e-3, x, 0.248, z, "y", 32);
  for (let i = 0; i < 40; i++) {
    const a = i * TAU / 40;
    k.solid(ink3, 8e-3, 0.065, 0.011, x + 0.091 * Math.cos(a), 0.116, z + 0.091 * Math.sin(a), "steel", a);
    if (i % 2 === 0) k.solid(cream, 4e-3, i % 4 ? 9e-3 : 0.021, 5e-3, x + 0.091 * Math.cos(a), 0.194, z + 0.091 * Math.sin(a), "light", a);
  }
  k.solid(cream, 0.024, 1e-3, 8e-3, x + 0.018, 0.295, z - 0.023, "light", 0.417);
  k.commit();
}
function printStand(pivot) {
  const holder = group(pivot, 0, 0.252, 0);
  holder.rotation.x = -face2 + 0.355;
  box(holder, mat(ink3, 0.7), 1.242, 0.829, 0.022, 0, 0, -0.011, 8e-3);
  box(holder, mat(chalk, 0.82), 1.207, 0.803, 8e-3, 0, 0, 4e-3, 4e-3);
  const pic = mesh(holder, new T15.PlaneGeometry(1.118, 0.69), unlit(16777215), 0, 0.017, 9e-3, false);
  pic.userData.live = true;
  const k = new Kit(holder);
  for (const side2 of [-1, 1]) {
    k.solid(iron, 0.015, 0.814, 0.011, side2 * 0.612, 0, 4e-3, "steel");
    for (const sign of [-1, 1]) {
      const x2 = side2 * 0.561, y2 = sign * 0.376;
      k.solid(ink3, 0.034, 0.015, 3e-3, x2, y2, 9e-3);
      k.solid(ink3, 6e-3, 0.025, 3e-3, side2 * 0.579, sign * 0.368, 9e-3);
    }
    const x = side2 * 0.394, y = 0.386;
    k.solid(slate, 0.117, 0.035, 0.023, x, y, 0.021, "steel");
    k.beam(brass2, [x - 0.067, 0.399, 0.031], [x + 0.067, 0.399, 0.031], 0.013, 0.013, "steel", true);
    for (const s of [-1, 1]) k.beam(iron, [x + 0.04 * s, y + 0.017, 0.027], [x + 0.027 * s, y + 0.075, 0.017], 6e-3, 6e-3, "steel", true);
    k.beam(steel, [x - 0.029, y + 0.075, 0.017], [x + 0.029, y + 0.075, 0.017], 6e-3, 6e-3, "steel", true);
  }
  k.commit();
  return pic;
}
function table2(root) {
  const pivot = group(root, X2, 0.987, Z2);
  pivot.userData.moves = true;
  pivot.rotation.y = 2.51;
  const k = new Kit(pivot);
  prints2(k);
  lightbox(k);
  archive(k);
  k.commit();
  loupe(pivot);
  return { pivot, pic: printStand(pivot) };
}


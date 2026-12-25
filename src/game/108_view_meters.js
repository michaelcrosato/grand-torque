// src/view/meters.ts
const T41=__webgpu;
function vintageConsole(p, e2, m, x, y, w) {
  const steel6 = mat(14539729, 0.231, 0.84), black4 = mat(2300695, 0.382, 0.213);
  const veneer = sharedTexture(p, "veneer", () => fabric(1024, 128, function* (c, W, H) {
    c.fillStyle = "#9f5024";
    c.fillRect(0, 0, W, H);
    for (let j = 0; j < 213; j++) {
      if (j % 36 === 35) yield;
      c.strokeStyle = j % 4 === 1 ? "#f5ca8521" : "#53200726";
      c.lineWidth = 1.6 + 1.15 * Math.sin(j * 49.83);
      c.beginPath();
      for (let i = 0; i <= W; i += 4) {
        const v = j * 0.75 + 12 * Math.sin(j * 0.05 + Math.sin(i * 0.016) * 0.55 + i * 0.018) + 4 * Math.sin(0.07 * i + Math.sin(j * 1.803));
        c.lineTo(i, v);
      }
      c.stroke();
    }
  }));
  const wood2 = mat(15853519, 0.34, 0.34, { map: veneer });
  const cover = mesh(p, new T41.PlaneGeometry(w * 1.5, 0.164), wood2, x - 0.116, y - 0.048, 0);
  cover.rotation.y = -Math.PI / 2;
  for (const dy2 of [0.038, -0.132]) box(p, steel6, 0.024, 8e-3, w * 1.53, x - 0.115, y + dy2, 0, 3e-3);
  box(p, black4, 8e-3, 0.091, 0.374, x - 0.125, y - 0.048, w * 0.442, 0.013);
  box(p, wood2, 8e-3, 0.086, 0.369, x - 0.128, y - 0.048, w * 0.442, 0.012);
  box(p, steel6, 0.01, 0.011, 0.08, x - 0.139, y - 0.026, w * 0.442, 5e-3);
  const face4 = fabric(512, 160, (g, W, H) => {
    g.fillStyle = "#2d271d";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#eadaaa";
    g.font = "bold 29px Arial";
    g.textAlign = "center";
    for (let k = 0; k < 71; k++) {
      g.fillRect(k * 6.6 + 19, 53, 3, k % 10 === 0 ? 67 : 37);
      if (k % 10 === 0) g.fillText(String(88 + k * 0.25), k * 6.6 + 19, 42);
    }
    g.fillStyle = "#fa532a";
    g.fillRect(127, 6, 6, 147);
  });
  const bezel = group(p, x - 0.189, y - 0.126, 0);
  box(bezel, steel6, 0.052, 0.079, 0.204, 0, 0, 0, 0.013);
  box(bezel, black4, 0.055, 0.073, 0.195, 0, 0, 0, 8e-3);
  mesh(bezel, new T41.PlaneGeometry(0.124, 0.037), unlit(16777215, { map: face4 }), -0.031, 6e-3, 0).rotation.y = -Math.PI / 2;
  for (const s of [-1, 1]) {
    cyl(bezel, steel6, 0.021, 0.03, -0.035, 0, 0.081 * s, "x", 19);
    cyl(bezel, black4, 0.017, 0.016, -0.045, 0, 0.081 * s, "x", 20);
    ring(bezel, steel6, 0.014, 1e-3, -0.054, 0, 0.081 * s, "x", 19);
  }
  for (let j = -2; j <= 2; j++) {
    box(bezel, steel6, 0.017, 9e-3, 0.018, -0.031, -0.024, 0.022 * j, 2e-3);
    cyl(bezel, black4, 0.01, 0.021, -0.052, -0.096, 0.045 * j, "x", 18);
    rod(bezel, steel6, [-0.062, -0.096, 0.045 * j], [-0.086, j % 2 ? -0.087 : -0.111, 0.045 * j], 36e-4);
    sphere(bezel, black4, 9e-3, 8e-3, 8e-3, -0.086, j % 2 ? -0.087 : -0.111, 0.045 * j, 10);
  }
  batch(bezel, true);
}
function bolster(p, e2, m, x, y, z, hw, needles, mount) {
  const key2 = e2.model;
  const clip = mat(10001047, 0.418, 0.622);
  const accent2 = key2 === "brina" ? mat(2702711, 0.431, 0.5) : key2 === "leto" ? mat(13225682, 0.324, 0.61) : key2 === "vela" ? mat(15182630, 0.419, 0.451) : mat(8726047, 0.513, 0.273);
  if (key2 === "miro") {
    vintageConsole(p, e2, m, x, y, hw);
    return;
  }
  if (key2 === "brina" || key2 === "vela") {
    const base2 = floorHeight(cars_default[key2]) + 4e-3;
    for (const side2 of [-1, 1]) {
      const a = [x - 0.945, y + 0.316, hw * 0.642 * side2], b = [x - 0.969, base2, hw * 0.764 * side2];
      rod(p, accent2, a, b, 0.023);
      rod(p, accent2, b, [x - 0.099, y - 0.321, hw * 0.763 * side2], 0.023);
      rod(p, accent2, a, [x - 1.439, y - 0.329, hw * 0.568 * side2], 0.025);
      if (side2 < 0) rod(p, clip, a, [x - 0.954, base2, hw * 0.584], 0.019);
    }
    rod(p, accent2, [x - 0.945, y + 0.31, -hw * 0.642], [x - 0.945, y + 0.31, hw * 0.642], 0.026);
  }
  const left2 = key2 === "leto" ? 0.053 : 0.026;
  const curve = (u, v) => {
    const a = v - 0.5, c = (u - 0.5) * 1.36;
    const w = 1 - Math.pow(2 * u - 1, 4);
    return [x - 0.119 - 0.019 * Math.cos(u * TAU), y - 0.077 + (key2 === "leto" ? -0.031 : 0.029) * Math.cos(u * TAU) + left2 * a * w, c * hw];
  };
  grid(p, accent2, 28, 4, curve, true);
  line(p, clip, Array.from({ length: 29 }, (_, j) => curve(j / 28, 0.02)), 23e-4, 4, 30);
  if (key2 === "brina") {
    for (let j = 0; j < 3; j++) {
      const f = group(p, x - 0.088, y + 0.032, 0.021 + 0.082 * j);
      cyl(f, m.dark, 0.038, 0.081, 0, 0, 0, "x");
      ring(f, clip, 0.034, 26e-4, -0.042, 0, 0, "x");
      for (let k = 0; k < 9; k++) {
        const a = (k - 4) * 0.567;
        box(f, k === 8 ? m.amber : m.white, 2e-3, 5e-3, 19e-4, -0.043, 0.028 * Math.cos(a), 0.028 * Math.sin(a)).rotation.x = a;
      }
      const n = group(mount, x - 0.133, y + 0.032, 0.021 + 0.082 * j);
      rod(n, m.brake, [0, -4e-3, 0], [0, 0.026, 0], 15e-4);
      needles.push(n);
      batch(f);
    }
  }
  if (key2 === "leto") {
    box(p, clip, 0.039, 0.108, 0.248, x - 0.191, y - 0.138, 0, 0.027).rotation.z = -0.32;
    for (let j = 0; j < 4; j++) box(p, m.trim, 0.012, 0.018, 0.029, x - 0.17, y - 0.063, -0.061 + j * 0.042, 4e-3);
  }
  if (key2 === "vela") {
    box(p, m.dark, 0.115, 0.206, 0.446, x - 0.152, y + 0.035, z, 0.048);
    box(p, accent2, 0.129, 0.019, 0.388, x - 0.128, y - 0.053, z, 8e-3);
    for (let j = -2; j <= 2; j++) box(p, j === 0 ? accent2 : m.trim, 0.016, 0.023, 0.026, x - 0.193, y - 0.064, 0.036 * j, 4e-3);
  }
}
function displayPanel(node, e2, v) {
  const c = node.userData.surface;
  const speed = Math.round(v.speed * 3.6), gear = v.gear < 0 ? "R" : String(v.gear), vela = e2.model === "vela";
  c.fillStyle = e2.model === "miro" ? "#150e0c" : e2.model === "leto" ? "#0e2837" : e2.model === "brina" ? "#101935" : "#0a0f14";
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.textAlign = "center";
  if (vela) {
    const load = v.rpm / cars_default.vela.red;
    for (let j = 0; j < 46; j++) {
      c.fillStyle = j / 45 > load ? "#414648" : j > 40 ? "#ff441e" : j > 33 ? "#f7ac1e" : "#f5f5e2";
      c.fillRect(28 + j * 21, 48 - j * 0.46, 17, 32 + j * 0.46);
    }
    c.fillStyle = "#e7e8df";
    c.font = "bold italic 55px Arial";
    c.fillText("V8", 96, 169);
    c.font = "bold 63px Arial";
    c.fillText(String(Math.round(v.rpm / 10) * 10), 156, 276);
    c.fillStyle = "#a3c2ca";
    c.font = "bold 29px Arial";
    c.fillText("1/min", 175, 325);
    c.fillStyle = "#f8ba23";
    c.fillRect(349, 98, 224, 193);
    c.fillStyle = "#1c1d22";
    c.font = "bold italic 211px Arial";
    c.fillText(gear, 448, 272);
    c.fillStyle = "#faf7ea";
    c.font = "bold italic 182px Arial";
    c.fillText(String(speed), 783, 279);
    c.font = "bold 38px Arial";
    c.fillText("km/h", 854, 338);
  } else if (e2.model === "miro") {
    c.fillStyle = "#c0b79e";
    c.fillRect(14, 70, 228, 225);
    c.fillStyle = "#281814";
    c.fillRect(21, 77, 214, 211);
    c.fillStyle = "#f1e3c6";
    c.font = "bold 175px Georgia, serif";
    c.fillText(gear, 128, 239);
  } else {
    c.fillStyle = e2.model === "brina" ? "#6ae7fe" : e2.model === "leto" ? "#e7e6cf" : "#ff4b23";
    c.fillRect(10, 10, 236, 8);
    c.fillStyle = "#e6f2e9";
    c.font = "bold 146px Arial";
    c.fillText(gear, 128, 137);
    c.font = "bold 89px Arial";
    c.fillText(String(speed).padStart(3, "0"), 128, 215);
    c.font = "bold 34px Arial";
    c.fillText("km/h", 128, 254);
  }
  if (v.hand && vela) brakeSymbol(c, 255, 148, 43);
  pixels(c, node);
}


// src/view/bays.ts
const T86=__webgpu;
function bayFinish(k, t2) {
  k.materials.set("interior", new T86.MeshStandardMaterial({ roughness: 0.65, color: 16777215, emissive: 2630685, emissiveIntensity: 0.63 }));
  k.common("baylight", 1024, 360, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    for (const [at3, color5] of [[0, "#464741"], [0.21, "#acac99"], [0.65, "#726d65"], [0.7, "#46484a"], [1, "#242c2e"]]) grad.addColorStop(at3, color5);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      const x = w * (i + 0.5) / 3;
      const halo = g.createRadialGradient(x, 0, 0, x, 36, h * 0.82);
      halo.addColorStop(0, "#fffcdc85");
      halo.addColorStop(1, "#fff5cb00");
      g.fillStyle = halo;
      g.fillRect(0, 0, w, h);
    }
    for (let i = 0; i <= 30; i++) {
      const x = w * i / 30;
      g.fillStyle = "#151b1b40";
      g.fillRect(x, 0, 2, h);
      g.fillStyle = "#ffffee33";
      g.fillRect(x + 2, 0, 1, h);
    }
    g.fillStyle = "#343638";
    g.fillRect(0, h * 0.65, w, 22);
    g.fillStyle = "#d43918";
    g.fillRect(0, h * 0.648, w, 6);
  }, true);
  k.decal("timingMonitor", 512, 288, (g, w, h) => {
    g.fillStyle = "#101a25";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#253840";
    g.fillRect(4, 4, w - 8, 34);
    g.fillStyle = "#ed4729";
    g.fillRect(8, 6, 51, 30);
    g.fillStyle = "#75ddd7";
    g.fillRect(w - 92, 14, 64, 14);
    g.lineWidth = 1.6;
    g.strokeStyle = "#3d5254";
    g.beginPath();
    for (let i = 0; i < 11; i++) {
      g.moveTo(224 + i * 27, 55);
      g.lineTo(224 + i * 27, 260);
    }
    for (let i = 0; i < 7; i++) {
      g.moveTo(221, 57 + 33 * i);
      g.lineTo(w - 14, 57 + 33 * i);
    }
    g.stroke();
    const road = t2.points, xs = road.map((p) => p.x), zs = road.map((p) => p.z);
    const left2 = Math.min(...xs), top3 = Math.min(...zs), size4 = Math.max(Math.max(...xs) - left2, Math.max(...zs) - top3);
    g.lineWidth = 5;
    g.strokeStyle = "#d4e3dc";
    g.beginPath();
    for (let i = 0; i < road.length; i += 5) {
      const p = road[i];
      g.lineTo(14 + (p.x - left2) / size4 * 182, 85 + (p.z - top3) / size4 * 182);
    }
    g.closePath();
    g.stroke();
    g.lineWidth = 3.2;
    for (let line5 = 0; line5 < 2; line5++) {
      g.strokeStyle = line5 ? "#ffa63f" : "#61edc7";
      g.beginPath();
      for (let i = 0; i < 270; i++) {
        const p = t2.at(i * t2.L / 270);
        g.lineTo(224 + i, line5 ? 223 - Math.min(62, Math.abs(p.k) * 1771) : 162 - Math.min(102, p.limit * 1.74));
      }
      g.stroke();
    }
  }, true);
  k.common("setupMonitor", 512, 288, (g, w, h) => {
    g.fillStyle = "#122632";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#233e4c";
    g.fillRect(0, 0, w, 32);
    g.fillStyle = "#ff6b33";
    g.fillRect(9, 6, 50, 19);
    const car2 = cars_default.sera;
    g.lineWidth = 4;
    g.strokeStyle = "#b0dbf2";
    g.beginPath();
    for (const sign of [-1, 1]) {
      const points = sign === 1 ? car2.body : [...car2.body].reverse();
      for (const [x, u] of points) g.lineTo(w * 0.5 - 51 * u * sign, 158 - x * 49);
    }
    g.closePath();
    g.stroke();
    for (const [i, x] of car2.axles.entries()) for (const side2 of [-1, 1]) {
      g.fillStyle = i ? "#ffc364" : "#3acebb";
      g.fillRect(w * 0.5 + side2 * 48 - 9, 158 - x * 49 - 18, 18, 36);
      const start2 = side2 > 0 ? 345 : 33;
      for (let j = 0; j < 4; j++) {
        g.fillStyle = j === 0 ? i ? "#ffc364" : "#3acebb" : "#87a9b5";
        g.fillRect(start2, 158 - 49 * x - 36 + j * 18, 130 * (0.86 - 0.074 * j), 8);
      }
    }
  }, true);
  k.common("engineMonitor", 512, 288, (g, w, h) => {
    g.fillStyle = "#15202c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#263e49";
    g.fillRect(0, 0, w, 35);
    g.fillStyle = "#ed4729";
    g.fillRect(8, 6, 51, 23);
    for (let i = 0; i <= 9; i++) for (let j = 0; j <= 4; j++) {
      g.fillStyle = "#46586a";
      g.fillRect(18 + 48 * i, 58 + 43 * j, 46, 41);
      g.fillStyle = "#14202c";
      g.fillRect(21 + 48 * i, 60 + 43 * j, 46, 41);
    }
    const car2 = cars_default.sera;
    for (const i of [0, 1]) {
      g.strokeStyle = i ? "#ffb649" : "#3edebd";
      g.lineWidth = 6.1;
      g.beginPath();
      for (const [x, torque] of car2.torque) {
        const f = i ? torque * x / 9549 / car2.power : torque / car2.peak;
        g.lineTo(18 + 480 * x / car2.red, 264 - 188 * f);
      }
      g.stroke();
    }
  }, true);
  for (const f of [-1, 1]) {
    const u = f * 78.73;
    for (let i = 0; i < 4; i++) {
      k.solid(i % 2 ? signal : chalk, 0.57, 0.808, 0.634, u + f * 0.577 * i, 0.414, 18.531);
      k.solid(slate, 0.433, 0.048, 0.521, u + f * 0.577 * i, 0.841, 18.531, "steel");
    }
    k.pole(ochre, 0.109, 1.032, u, 0.855, 18.539);
    k.pole(cream, 0.116, 0.193, u, 1.207, 18.539, "light");
  }
}
var tones2 = [2316140, 12204325, 1206102, 3360350];
function equipment(k, x, i, lift) {
  const team = tones2[i % tones2.length];
  const drape = i % 5 === 0 ? slate : team;
  k.solid(7434864, 10.968, 0.059, 11, x, 0.015, 24.785, "interior");
  k.solid(5724513, 0.178, 3.8, 8.176, x + 5.45, 1.9, 25.2, "interior");
  k.solid(5724513, 0.178, 3.8, 8.176, x - 5.45, 1.9, 25.2, "interior");
  k.solid(slate, 10.846, 0.348, 0.209, x, 3.58, 21.869, "interior");
  k.solid(drape, 10.81, 0.113, 0.913, x, 3.74, 22.577, "interior");
  k.card("baylight", x, 1.932, 29.164, 10.814, 3.84, -Math.PI / 2);
  k.solid(team, 10.52, 0.286, 0.264, x, 2.473, 28.835, "interior");
  k.card("bay" + (i + 1), x - 3.968, 2.142, 28.587, 1.613, 0.985, -Math.PI / 2);
  for (const s of [-1, 1]) {
    k.solid(steel, 0.182, 3.662, 0.173, x + 5.237 * s, 1.835, 21.991, "interior");
    k.solid(drape, 0.244, 1.338, 0.221, x + 5.253 * s, 0.691, 21.86, "interior");
    k.solid(chalk, 0.082, 9e-3, 6.482, x + 1.547 * s, 0.049, 25.229, "interior", 0, 0, 0, false);
    k.solid(steel, 3.866, 0.206, 0.35, x + 2.225 * s, 3.495, 23.071, "interior");
    k.solid(16773852, 3.62, 0.107, 0.165, x + 2.225 * s, 3.397, 22.947, "light");
    k.solid(steel, 0.42, 0.304, 4.624, x + 3.986 * s, 3.574, 26.572, "interior");
    k.solid(16773852, 0.354, 0.083, 4.236, x + 3.986 * s, 3.397, 26.572, "light");
  }
  k.solid(4474953, 6.589, 0.794, 1.237, x + 0.116, 0.486, 27.887, "interior");
  k.solid(steel, 6.839, 0.128, 1.393, x + 0.116, 0.944, 27.845, "interior");
  for (let j = -1; j <= 1; j++) {
    const px2 = x + 0.181 + j * 1.78;
    k.solid(team, 1.728, 0.778, 0.26, px2, 0.464, 27.211, "interior");
    k.solid(steel, 0.615, 0.046, 0.064, px2, 0.662, 27.045, "interior");
    k.solid(1648171, 1.651, 1.017, 0.123, px2, 1.929, 28.148, "interior");
    k.card(j === -1 ? "engineMonitor" : j === 0 ? "timingMonitor" : "setupMonitor", px2, 1.929, 28.066, 1.562, 0.929, -Math.PI / 2);
  }
  if (lift > 2.6) return;
  const direction = i % 2 ? -1 : 1;
  const u = x + direction * 4.208;
  for (const side2 of [-1, 1]) {
    k.solid(steel, 0.089, 2.411, 0.116, u + side2 * 0.883, 1.215, 24.59, "interior");
    k.solid(steel, 0.089, 2.411, 0.116, u + side2 * 0.883, 1.215, 25.414, "interior");
  }
  for (let j = 0; j < 3; j++) {
    k.solid(drape, 1.83, 0.074, 1.074, u, 0.28 + j * 0.926, 24.993, "interior");
    if (j === 2) continue;
    const axis = new T86.Quaternion().setFromAxisAngle(new T86.Vector3(0, 0, 1), Math.PI / 2);
    for (let h = 0; h < (k.fast ? 3 : 5); h++) {
      const dx2 = h * (k.fast ? 0.46 : 0.293) - 0.57;
      k.unit("rod", 1448220, u + dx2, 0.701 + j * 0.926, 24.953, k.fast ? 0.72 : 0.741, k.fast ? 0.4 : 0.274, 0.74, "interior", axis);
      k.unit("rod", j % 2 ? 3976647 : 15436072, u + dx2 + 0.02, 0.701 + j * 0.926, 24.953, 0.752, 0.024, 0.752, "interior", axis);
    }
  }
  const area = x - direction * 3.99;
  k.solid(team, 1.942, 1.82, 1.792, area, 0.963, 24.786, "interior");
  k.solid(3224373, 2.024, 0.097, 1.876, area, 1.92, 24.786, "interior");
  for (const side2 of [-1, 1]) {
    k.solid(6583681, 0.919, 1.43, 0.158, area + 0.478 * side2, 0.91, 23.836, "interior");
    k.solid(cream, 0.149, 0.688, 0.061, area + 0.116 * side2, 0.99, 23.731, "interior");
  }
  if (k.fast) return;
  for (let j = 0; j < 4; j++) {
    const height3 = 0.281 + (j * 3 + i) % 4 * 0.065;
    const xx = area - 0.72 + j * 0.48;
    k.solid(j % 2 ? chalk : ochre, 0.307, height3, 0.263, xx, 1.956 + height3 * 0.5, 24.278, "interior");
    k.solid(slate, 0.14, 0.067, 0.172, xx + 0.045, 1.968 + height3, 24.235, "interior");
  }
  k.solid(blue, 1.881, 0.102, 1.245, x, 3.308, 25.875, "interior");
  k.solid(16772566, 1.657, 0.039, 1.142, x, 3.251, 25.881, "light");
  const clip = x + direction * 2.293;
  k.solid(slate, 0.172, 0.451, 0.292, clip, 3.328, 22.759, "interior");
  k.pole(3421497, 0.032, 0.891, clip, 2.682, 22.759, "interior");
  for (let j = 0; j < 18; j++) {
    const a = j * TAU / 18, b = (j + 1) * TAU / 18;
    k.beam(11891241, [clip + 0.251 * Math.sin(a), 1.96 + 0.274 * Math.cos(a), 22.759], [clip + 0.251 * Math.sin(b), 1.96 + 0.274 * Math.cos(b), 22.759], 0.043, 0.073, "interior");
  }
}


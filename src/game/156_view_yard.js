// src/view/yard.ts
function container(k, x, y, z, color5, long = false) {
  const w = long ? 12.16 : 6.04;
  k.solid(color5, w, 2.55, 2.417, x, y + 1.275, z, "steel");
  for (const side2 of [-1, 1]) {
    k.solid(5002069, w, 0.083, 0.128, x, y + 2.541, z + side2 * 1.151, "steel");
    for (const q2 of [-1, 1]) {
      k.solid(steel, 0.148, 2.54, 0.157, x + side2 * (w * 0.5 - 0.082), y + 1.296, z + q2 * 1.143, "steel");
      k.solid(slate, 0.112, 0.079, 0.132, x + side2 * (w * 0.5 - 0.082), y + 2.557, z + q2 * 1.143, "steel");
    }
  }
  const line5 = new T67.Color(color5).multiplyScalar(1.2);
  for (let i = -w / 2 + 0.39; i < w / 2 - 0.24; i += 0.318) k.solid(line5, 0.105, 0.062, 2.27, x + i, y + 2.576, z, "steel", 0, 0, 0, false);
  k.solid(cream, 1.34, 0.061, 0.64, x + w * 0.5 - 1.23, y + 2.622, z - 0.589, "shell", 0, 0, 0, false);
}
function terminalDeck() {
  const rng = new Random(912, "apron");
  return fabric(3072, 1664, (g, w, h) => {
    g.scale(w / 174, h / 94);
    g.translate(90, 44);
    g.fillStyle = "#adaeab";
    g.fillRect(-90, -44, 174, 94);
    for (let x = -90; x < 84; x += 5.8) for (let z = -44; z < 50; z += 7.8) {
      const c = Math.floor(rng.range(148, 163));
      g.fillStyle = `rgb(${c},${c + 1},${c + 1})`;
      g.fillRect(x, z, 5.862, 7.821);
      g.fillStyle = "#656562c5";
      g.fillRect(x, z, 5.79, 0.054);
      g.fillRect(x, z, 0.046, 7.81);
      g.fillStyle = "#e6e4db55";
      g.fillRect(x, z + 0.062, 5.79, 0.055);
    }
    for (let i = 0; i < 430; i++) {
      const x = rng.range(-87, 84), z = rng.range(-43, 50), a = rng.range(-0.3, 0.3);
      g.save();
      g.translate(x, z);
      g.rotate(a);
      g.scale(rng.range(0.6, 4.8), rng.range(0.193, 1.73));
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0, i % 2 ? "#3b384637" : "#3331322c");
      grad.addColorStop(1, "#514c4900");
      g.fillStyle = grad;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    for (let i = 0; i < 68; i++) {
      const x = rng.range(-79, 72), z = rng.range(-36, 41);
      const r = rng.range(6, 19), a = rng.next() * 6, b = a + rng.range(0.24, 2.4);
      g.lineWidth = 0.237;
      g.strokeStyle = "#3334361c";
      for (const rad of [r, r + 1.74]) {
        g.beginPath();
        g.arc(x, z, rad, a, b);
        g.stroke();
      }
    }
    function area(x, z, a, n, id) {
      g.save();
      g.translate(x, z);
      g.rotate(a);
      g.strokeStyle = "#f4eddbc7";
      g.lineWidth = 0.132;
      const half2 = n * 1.89;
      g.strokeRect(-half2, -6.436, 2 * half2, 12.872);
      for (let i = 0; i <= n; i++) {
        const px2 = -half2 + i * 3.78;
        if (i !== 0 && i !== n) g.strokeRect(px2, -6.39, 0.024, 12.782);
        if (i === n) continue;
        g.textAlign = "center";
        g.fillStyle = "#fff8eaca";
        g.font = "bold 1.28px Arial";
        g.fillText(id + " " + (i + 1), px2 + 1.89, 5.62, 2.82);
      }
      g.strokeStyle = "#e8b764";
      g.lineWidth = 0.205;
      g.strokeRect(-half2, -8.113, 2 * half2, 1.42);
      for (let i = -half2; i < half2 - 1.2; i += 1.36) {
        g.beginPath();
        g.moveTo(i, -6.69);
        g.lineTo(i + 1.275, -8.113);
        g.stroke();
      }
      g.restore();
    }
    area(-32, 0, 0, 6, "C");
    area(27, 1, 0, 5, "S");
    g.lineWidth = 0.13;
    g.strokeStyle = "#f9df8c";
    g.beginPath();
    g.moveTo(-45, 11);
    g.lineTo(43, 11);
    g.stroke();
    g.strokeStyle = "#fffff3";
    g.setLineDash([2, 1.7]);
    g.lineWidth = 0.19;
    g.beginPath();
    g.moveTo(-44, 14);
    g.lineTo(42, 14);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#275970b7";
    g.beginPath();
    g.roundRect(-14, 3.6, 24, 5, 0.34);
    g.fill();
    g.textAlign = "center";
    g.font = "italic 900 3.68px Arial";
    g.fillStyle = "#f7f4e3";
    g.fillText("CALA SERA", -1.97, 7.46, 21.6);
    g.fillStyle = "#c94729";
    g.fillRect(-13.94, 8.74, 23.88, 0.44);
    const pixels2 = g.getImageData(0, 0, w, h);
    const u = pixels2.data;
    for (let i = 0; i < u.length; i += 4) {
      const d = (rng.next() + rng.next() - 1) * 28;
      u[i] += d;
      u[i + 1] += d;
      u[i + 2] += d;
    }
    g.putImageData(pixels2, 0, 0);
  });
}
function freight(k, r) {
  const picks = [11813669, 2974050, 2703710, 11843759, 10969892];
  const pad = (x, z) => r.project(x, z).dist;
  for (const [x, n] of [[-32, 6], [27, 5]]) {
    for (let i = 0; i < n; i++) {
      const cx = x + (i + 0.5 - n * 0.5) * 3.78, z = i % 2 ? -2.82 : -1.212;
      if (i === 1 || i === 4 && x > 0) continue;
      if (Math.min(...[-3, 0, 3].map((a) => pad(cx, z + a))) < 10.7) continue;
      k.place(cx, 5.94, z, Math.PI / 2);
      if (i === 3) {
        serviceVan(k, 15063487);
        continue;
      }
      for (let j = 0; j < (x > 0 ? 1 : i % 2 ? 1 : 2); j++) container(k, 0, j * 2.615, 0, picks[(i + j + (x > 0 ? 2 : 1)) % picks.length]);
    }
  }
  for (const [x, yaw] of [[-35, 0], [33, Math.PI]]) {
    if (pad(x, 8) < 11.7) continue;
    k.place(x, 5.939, 8, yaw);
    forkTruck(k);
  }
}
var Yard = class {
  water;
  ferries = [];
  cranes = [];
  constructor(root, r, fast) {
    const area = group(root), k = new Kit(area, fast, 245);
    this.water = new WaterView(area, 1800);
    this.water.highlight.value.set(9419463);
    const deck2 = mat(16777215, 0.81, 0.04, { map: terminalDeck() });
    box(area, deck2, 174, 7, 94, -3, 2.434, 3);
    freight(k, r);
    k.place(-3, 5.94, 3);
    for (const sign of [-1, 1]) {
      k.solid(7239543, 174, 0.2, 0.455, 0, 0, sign * 46.7);
      k.solid(ochre, 174, 0.22, 0.126, 0, 0, sign * 46.45);
      k.solid(steel, 0.42, 0.26, 94, 86.723 * sign, 0, 0, "steel");
      for (let j = -10; j <= 10; j++) {
        const px2 = j * 8.43;
        k.pole(3229267, 0.35, 0.55, px2, 0.278, sign * 46.117);
        k.pole(ochre, 0.46, 0.141, px2, 0.589, sign * 46.117);
        k.solid(tire, 2.067, 3.246, 0.75, px2, -1.446, sign * 47.297);
      }
      for (let j = -5; j <= 5; j++) k.solid(tire, 0.816, 3.113, 2.163, sign * 87.36, -1.421, j * 8.74);
      for (let j = 0; j < 2; j++) k.solid(chalk, 0.082, 0.019, 86, sign * (77 + j * 5), 0.013, 0);
      for (let j = -12; j <= 12; j++) {
        k.solid(ochre, 4.86, 0.022, 0.141, sign * 79.5, 0.016, j * 3.268);
        k.solid(chalk, 3.827, 0.022, 0.141, j * 6.32, 0.016, sign * 36.62);
      }
      for (let j = 0; j < 5; j++) {
        const x = (31.378 + j * 2.73) * sign;
        k.solid(9080972, 2.312, 0.023, 1.12, x, 0.016, 41.112 * sign);
      }
    }
    const paint2 = [2845025, 12338737, 4088438, 12371386, 12481315, 4678282];
    for (let a = -1; a <= 1; a += 2) for (let j = 0; j < 11; j++) {
      const x = (j - 5) * 14.46;
      if (j % 4 === 1 || a > 0 && j > 3 && j < 9) continue;
      for (let i = 0; i < 1 + j % 3; i++) {
        for (let b = 0; b < (i > 0 ? 1 : 2); b++) container(k, x + (b ? 1.05 : 0), i * 2.608, (43.53 - b * 2.78) * a, k.rng.pick(paint2), j % 2 === 0);
      }
    }
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
      const z = (j - 2) * 11.412;
      k.place(s * 77, 5.968, z, Math.PI * 0.5);
      container(k, 0, 0, 0, k.rng.pick(paint2));
    }
    k.place();
    for (const d of [0, -0.334]) for (let i = 0; i < 17; i++) {
      const b = r.at(0);
      const point = r.pos(d, (i - 8) * 0.498, 0.059);
      k.solid((i + (d ? 1 : 0)) % 2 ? chalk : slate, 0.332, 0.025, 0.495, point.x, point.y, point.z, "shell", b.yaw);
    }
    for (let i = 0; i < 4; i++) {
      const s = -(3 + Math.floor(i / 2) * 7 + i % 2 * 1.7), d = (i % 2 ? 1 : -1) * 1.65;
      for (let j = 0; j < 2; j++) {
        const q3 = r.pos(s + 0.54, d + (j - 0.5) * 2.436, 0.032);
        k.solid(chalk, 0.92, 0.022, 0.102, q3.x, q3.y, q3.z, "shell", r.at(s).yaw);
      }
      const q2 = r.pos(s + 1, d, 0.033);
      k.solid(chalk, 0.141, 0.025, 2.542, q2.x, q2.y, q2.z, "shell", r.at(s + 1).yaw);
    }
    for (let s = 0; s < r.L; s += 1.84) {
      const p = r.at(s);
      for (const sign of [-1, 1]) {
        const gap = sign > 0 ? p.right : p.left, d = (gap + 0.28) * sign;
        const q2 = r.pos(s, d);
        if (r.project(q2.x, q2.z).dist < 6.7) continue;
        const len = clamp(1.877 * (1 - p.k * d), 0.26, 3.11);
        k.solid(Math.floor(s / 3.68) % 2 ? signal : chalk, len, 0.917, 0.65, q2.x, q2.y + 0.445, q2.z, "shell", p.yaw);
        k.solid(slate, len, 0.113, 0.294, q2.x, q2.y + 0.947, q2.z, "steel", p.yaw);
      }
    }
    for (let s = 11; s < r.L; s += 26.93) {
      for (const step6 of [0, 1.332]) {
        const p = r.at(s + step6), q2 = r.pos(s + step6, 0, 0.05);
        k.place(q2.x, q2.y, q2.z, p.yaw);
        for (const sign of [-1, 1]) k.solid(14673632, 1.621, 0.028, 0.284, 0, 0, sign * 0.57, "shell", -sign * 0.785, 0, 0, false);
      }
    }
    for (const [x, z, yaw] of [[-18, 5, 0.15], [11, -29, 0.69], [42, 43, 2.932], [-82, -17, 1.526]]) {
      if (r.project(x, z).dist < 11.41) continue;
      k.place(x, 5.94, z, yaw);
      serviceVan(k, chalk);
    }
    for (const sign of [-1, 1]) {
      const x = 42 * sign - 3, z = 45 * sign + 3;
      const base2 = group(area, x, 5.978, z);
      const boom = group(base2, 0, 5.23, 0);
      this.cranes.push(boom);
      const crane = new Kit(boom, fast, 530);
      crane.solid(13338409, 16, 1.134, 2.96, 5, 0.39, 0);
      crane.solid(slate, 3.162, 1.747, 3.378, -2.267, 0.581, 0, "steel");
      crane.solid(cream, 2.481, 1.967, 2.225, 0.446, 1.63, 0);
      for (const side2 of [-1, 1]) {
        crane.beam(ochre, [0, 1, side2 * 1.14], [9, 5.14, side2 * 1.14], 0.481, 0.383);
        crane.beam(ochre, [9, 5.14, side2 * 1.14], [16, 0.34, side2 * 1.14], 0.382, 0.327);
        crane.beam(slate, [16, 0.343, side2 * 1.141], [16, -4.232, side2 * 1.141], 0.081);
      }
      crane.solid(steel, 1.43, 0.42, 2.932, 16, -4.23, 0, "steel");
      crane.commit();
      k.place(x, 5.95, z);
      k.pole(ochre, 1.83, 5.42, 0, 2.687, 0, "shell", true);
      k.pole(slate, 2.47, 1.13, 0, 0.597, 0);
    }
    for (const [x, z, sign] of [[-35, 51, 1], [-7, 51, 1], [18, -45, -1], [34, -45, -1]]) {
      k.place(x, 5.705, z, sign > 0 ? 0 : Math.PI);
      k.solid(steel, 5.582, 0.387, 7.5, 0, 0, 1.27, "steel", 0, 0, -0.068);
      for (let j = 0; j < 12; j++) k.solid(slate, 4.732, 0.047, 0.123, 0, 0.323 - 0.037 * j, -1.647 + 0.539 * j, "steel");
      for (const side2 of [-1, 1]) {
        k.solid(ochre, 0.383, 0.35, 7.483, side2 * 2.579, 0.284, 1.274, "shell", 0, 0, -0.068);
        k.solid(slate, 0.094, 0.094, 7.354, side2 * 2.579, 1.39, 1.274, "steel", 0, 0, -0.068);
        for (let j = 0; j < 4; j++) k.pole(chalk, 0.063, 1.224, side2 * 2.579, 1.024 - j * 0.166, -2 + j * 2.254);
      }
    }
    k.commit();
    for (let j = 0; j < 4; j++) {
      const s = ship(area, true);
      s.rotation.y = j === 1 ? Math.PI : Math.PI / 2 * (j === 2 ? 1 : -1);
      this.ferries.push(s);
    }
    this.update(0);
  }
  update(t2) {
    this.water.update(t2, this.ferries[3], "yard");
    this.cranes.forEach((g, i) => g.rotation.y = (i ? -0.5 : 0.5) * Math.PI + Math.sin(t2 * 0.116 + i) * 0.28);
    const [a, b, c] = this.ferries;
    a.rotation.y = -0.014;
    b.rotation.y = Math.PI + 3e-3;
    a.position.set(-25, 0.1 * Math.sin(t2), 63);
    b.position.set(14, 0.11 * Math.cos(t2), -58);
    c.position.set(-103, 0.18 * Math.cos(t2 * 0.64), -15);
  }
};


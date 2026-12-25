// src/view/apron.ts
const T87=__webgpu;
function apron(k, r) {
  const dir3 = r.dir;
  const paint2 = 6079157;
  k.decal("pitCall", 768, 320, (g, w, h) => {
    g.fillStyle = "#131e29";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#6bedd1";
    g.fillRect(0, 0, w, 16);
    g.translate(w / 2 + dir3 * -132, 162);
    g.fillStyle = "#f6f5e9";
    g.font = "bold italic 224px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t("hud.pit").toLocaleUpperCase(window.L.lang), 0, 11, 396);
    g.translate(dir3 * 346, 5);
    g.rotate(dir3 * 0.724);
    g.beginPath();
    g.moveTo(-31, 121);
    g.lineTo(-31, 0);
    g.lineTo(-114, 0);
    g.lineTo(0, -128);
    g.lineTo(114, 0);
    g.lineTo(31, 0);
    g.lineTo(31, 121);
    g.closePath();
    g.fillStyle = "#6bedd1";
    g.fill();
  });
  k.common("limit", 384, 384, (g, w, h) => {
    g.fillStyle = "#173142";
    g.fillRect(0, 0, w, h);
    for (const [rx, c] of [[181, "#eb4321"], [148, "#f9f6e8"]]) {
      g.beginPath();
      g.arc(w / 2, h / 2, rx, 0, Math.PI * 2);
      g.fillStyle = c;
      g.fill();
    }
    g.fillStyle = "#131e2a";
    g.font = "bold 185px Arial";
    g.textAlign = "center";
    g.fillText(String(Math.floor(pit.limit * 3.6)), w / 2, 256);
  });
  const a = r.at(pit.lane + 10);
  k.place(a.x, a.y, a.z, a.yaw);
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.711;
    k.solid(j % 2 ? 15355682 : chalk, 0.719, 0.985, 0.785, x + 1.83, 0.518, dir3 * 9.21);
    k.solid(slate, 0.606, 0.035, 0.517, x + 1.83, 1.025, dir3 * 9.21);
  }
  for (let i = 0; i < 3; i++) {
    const d = dir3 * (9.18 + 0.038 * i);
    k.pole(i === 2 ? signal : ochre, 0.334, 0.89, -i * 0.7, 0.461, d, "shell");
    k.pole(chalk, 0.339, 0.115, -i * 0.7, 0.675, d, "shell");
    k.pole(chalk, 0.339, 0.045, -i * 0.7, 0.281, d, "shell");
  }
  for (const d of [9.21, 17.931]) {
    k.pole(slate, 0.125, 4.378, 0.55, 2.208, dir3 * d);
    k.pole(signal, 0.174, 0.428, 0.55, 1.397, dir3 * d, "shell");
  }
  k.solid(slate, 0.406, 0.846, 9.144, 0.554, 4.28, dir3 * 13.61);
  k.solid(paint2, 0.445, 0.074, 9.149, 0.555, 3.865, dir3 * 13.61, "light");
  k.card("pitCall", 0.344, 4.268, dir3 * 13.56, 2.84, 1.084, Math.PI);
  for (const i of [-1, 1]) {
    const pos = dir3 * (13.567 + i * 3.294);
    k.card("limit", 0.331, 4.271, pos, 1.298, 1.298, Math.PI);
    k.solid(steel, 0.475, 1.318, 1.333, 0.591, 4.265, pos);
  }
  for (let j = 0; j < 7; j++) {
    const x = -5.851 - 2.644 * j, d = dir3 * (9.209 + 0.095 * j);
    k.pole(tire, 0.144, 0.072, x, 0.064, d, "shell");
    k.pole(signal, 0.081, 0.596, x, 0.381, d, "shell");
    k.pole(chalk, 0.083, 0.109, x, 0.519, d, "shell");
  }
  // Where the drawn rail makes room for the pit lane, whoever isn't on the way to a stop is held at this line. Whoever is drives over the posts.
  for (const [from, to] of [[-228, -139], [114.5, 228]]) for (let s = from; s < to; s += 5.5) {
    const p = r.at(s), a2 = xyz(p, dir3 * ((dir3 > 0 ? r.bounds(p).right : r.bounds(p).left) + 0.12));
    k.place(a2.x, a2.y, a2.z, p.yaw);
    k.pole(tire, 0.144, 0.072, 0, 0.036, 0, "shell");
    k.pole(signal, 0.081, 0.596, 0, 0.353, 0, "shell");
    k.pole(chalk, 0.083, 0.109, 0, 0.491, 0, "shell");
  }
  for (const [station, tall, side2] of [[-246, 2.42, 1], [-186, 3.12, 1], [146, 2.641, 1]]) {
    const p = r.at(station);
    k.place(p.x, p.y, p.z, p.yaw);
    const z = (dir3 > 0 ? p.right : p.left) * dir3 * side2 + 2.039 * dir3;
    k.pole(steel, 0.084, tall + 0.9, 0, tall * 0.5 + 0.324, z);
    k.solid(slate, 0.176, 1.381, 3.442, 0, tall, z);
    k.card(station < 0 ? "pitCall" : "wall2", -0.092, tall, z, 3.412, 1.351, Math.PI);
  }
  function line5(start2, end2, offset, width, clr, dotted = false) {
    for (let s = start2; s < end2; s += 2) {
      if (dotted && s % 4 === 0) continue;
      const b = (q2) => {
        const a2 = r.pos(q2, offset(q2) * dir3, 0.035);
        return [a2.x, a2.y, a2.z];
      };
      k.beam(clr, b(s), b(s + 2.016), 0.013, width, "shell");
    }
  }
  k.place(0, 0, 0);
  line5(-206, -114, (s) => 8.193 + 2.673 * smooth(-205, -128, s), 0.17, chalk);
  line5(-204, -116, (s) => 8.588 + 2.581 * smooth(-205, -128, s), 0.125, paint2);
  line5(112, 198, (s) => 10.847 - 3.416 * smooth(118, 196, s), 0.174, chalk);
  line5(-256, -206, (s) => r.at(s).half - 0.629, 0.14, paint2, true);
  for (const s of [-200, -191, -182, -173, -164, -155, -146, -137, -128]) {
    const p = r.at(s), a2 = xyz(p, dir3 * (9.117 + 4.715 * smooth(-208, -151, s)), 0.046);
    k.place(a2.x, a2.y, a2.z, p.yaw + dir3 * 0.12);
    for (const j of [-1, 1]) k.solid(paint2, 2.35, 0.012, 0.35, 0, 0, 0.442 * j, "shell", -0.438 * j, 0, 0, false);
  }
  const rect = new T87.Quaternion().setFromEuler(new T87.Euler(-Math.PI * 0.5, 0, -Math.PI / 2, "YXZ"));
  for (let j = 0; j < 12; j++) {
    const s = pit.first + j * pit.spacing;
    const n = Math.round(7.5 + s * dir3 / pit.spacing);
    const a2 = r.pos(s, 15.65 * dir3);
    k.place(a2.x, a2.y, a2.z, r.at(s).yaw);
    for (const e2 of [-1, 1]) {
      k.solid(chalk, 0.092, 0.012, 1.95, e2 * 2.98, 0.041, 0, "shell", 0, 0, 0, false);
      for (const f of [-1, 1]) k.solid(ochre, 1.491, 0.014, 0.104, e2 * 2.249, 0.042, f * 1.455, "shell", 0, 0, 0, false);
    }
    k.unit("panel", 16777215, -3.721, 0.051, 0, 1.541, 0.966, 1, "bay" + n, rect, false);
    k.pole(steel, 0.045, 3.217, 2.873, 1.642, 3.318 * dir3);
    k.solid(slate, 0.107, 0.943, 1.41, 2.861, 3.167, 2.756 * dir3);
    k.card("bay" + n, 2.793, 3.167, 2.756 * dir3, 1.399, 0.924, Math.PI);
  }
  k.place(0, 6, 0);
}


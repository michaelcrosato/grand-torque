// src/view/survey.ts
var brass = 13210713;
var ink2 = 1583926;
var colours = ["#dc3820", "#12648a"];
var roadIds = ["coast", "ridge"];
// Sample the garage map near its final texture size (168 x 3 = 504 px).
var px = globalThis.__matrixLite ? 3 : 7;
function print(model2) {
  const { n, m, step: step6 } = chart, stride = n * px;
  return fabric(stride, m * px, (g, w, h) => {
    const rng = new Random(186, "coastal chart");
    const field2 = new Float32Array(w * h), img = g.createImageData(w, h);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      const a = (i + 0.5) / px, b = (j + 0.5) / px;
      field2[k] = model2.surface(a, b);
    }
    const leaf2 = [
      [202, 205, 150],
      [188, 193, 137],
      [151, 167, 115],
      [137, 161, 107],
      [132, 148, 101],
      [169, 158, 108],
      [190, 162, 110],
      [204, 171, 122],
      [212, 186, 135],
      [230, 211, 169],
      [246, 229, 197]
    ];
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      const x = (i + 0.5) / px, y = (j + 0.5) / px;
      const alt = field2[k], k2 = k - w * 3 - 2, k3 = k + w * 3 + 2;
      const noise5 = (rng.next() - 0.5) * 12;
      const rim3 = lerp(0.617, 1, smooth(1, 17, Math.min(i, w - 1 - i, j, h - 1 - j)));
      let red = 0, green2 = 0, blue10 = 0;
      if (alt <= 0) {
        const dist = model2.sounding(x, y);
        const shade2 = smooth(116, 1, dist);
        const band2 = 1 - smooth(0.1, 1.61, Math.abs(mod(dist + 9, 18) - 9));
        const foam = 1 - smooth(1, 6.04, dist);
        const sun = 8 * Math.sin(i * 0.132 + j * 0.055) + 4 * Math.cos(i * 0.053 - j * 0.027);
        red = 30 + 53 * shade2 + band2 * 31 + foam * 73 + sun * 0.5;
        green2 = 87 + 78 * shade2 + band2 * 24 + foam * 61 + sun;
        blue10 = 106 + 59 * shade2 + band2 * 22 + foam * 66 + sun;
      } else {
        const index2 = Math.min(leaf2.length - 1, Math.floor(alt / 6));
        const dark3 = field2[k2] ?? alt, light4 = field2[k3] ?? alt;
        const down = smooth(0.02, 2.86, dark3 - alt), up4 = smooth(0.01, 3.31, light4 - alt);
        const edge3 = Math.min(mod(alt, 6), 6 - mod(alt, 6));
        const weight = smooth(0.26, 1.26, Math.abs(light4 - dark3));
        const line5 = (1 - smooth(0.067, 0.51, edge3)) * weight;
        const lit = 0.974 + up4 * 0.19 - down * 0.314 - line5 * 0.246;
        const sand = smooth(4.38, 1.2, alt);
        const coast = smooth(1.27, 0.23, alt);
        const tone = leaf2[index2];
        red = lerp(tone[0], 241, sand) * lit + 18 * coast;
        green2 = lerp(tone[1], 210, sand) * lit + 28 * coast;
        blue10 = lerp(tone[2], 166, sand) * lit + 44 * coast;
      }
      img.data[k * 4] = red * rim3 + noise5;
      img.data[k * 4 + 1] = green2 * rim3 + noise5;
      img.data[k * 4 + 2] = blue10 * rim3 + noise5;
      img.data[k * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.save();
    const zoom = px / step6;
    g.scale(zoom, zoom);
    g.translate(-chart.x, -chart.z);
    g.strokeStyle = "#162e3438";
    g.lineWidth = 0.82;
    for (let i = -700; i < 600; i += 50) {
      g.beginPath();
      g.moveTo(i, -700);
      g.lineTo(i, 150);
      g.moveTo(-600, i);
      g.lineTo(600, i);
      g.stroke();
    }
    for (let j = 0; j < 867; j++) {
      const x = chart.x + rng.next() * n * step6, z = chart.z + rng.next() * m * step6;
      if (model2.at(x, z) > chart.base) continue;
      g.fillStyle = j % 3 ? "#d9e6cc77" : "#173a4358";
      g.fillRect(x, z, rng.range(3.6, 24), rng.range(0.56, 1.65));
    }
    g.lineJoin = g.lineCap = "round";
    for (const id of roadIds) {
      const r = course(id), ridge = id === "ridge";
      g.beginPath();
      for (let s = ridge ? branch[0] : 0; s < (ridge ? branch[1] : r.L); s += 2) {
        const p = r.nearest(s);
        g.lineTo(p.x, p.z);
      }
      if (!ridge) g.closePath();
      g.save();
      g.translate(3.2, 5.7);
      g.strokeStyle = "#2d301b5f";
      g.lineWidth = 25;
      g.stroke();
      g.translate(-1.43, -2.46);
      g.lineWidth = 20.84;
      g.stroke();
      g.restore();
      g.strokeStyle = "#faf2da";
      g.lineWidth = 21.65;
      g.stroke();
    }
    g.fillStyle = "#cfbc9e";
    g.fillRect(-172, -49, 301, 29);
    g.fillStyle = "#d8cab2";
    g.fillRect(-144, 19, 292, 15);
    for (let i = 0; i < 5; i++) {
      const w2 = 13 + jitter(i) * 9;
      g.lineWidth = w2;
      g.strokeStyle = i % 2 ? "#55654298" : "#617250bc";
      g.beginPath();
      g.moveTo(109 + 24 * i, -313 - i * 7);
      g.quadraticCurveTo(173 + i * 22, -298 - i * 8, 200 + i * 14, -380 - 4 * i);
      g.stroke();
      g.lineWidth = 2.6;
      g.strokeStyle = "#ddce89b3";
      g.stroke();
    }
    g.restore();
  });
}
var jitter = (i) => 0.5 + 0.5 * Math.sin(i * 7.341);
function ribbon(parent, m, ridge) {
  const r = course(ridge ? "ridge" : "coast");
  const a = ridge ? branch[0] : 0, b = ridge ? branch[1] : r.L, segments = Math.ceil((b - a) / few(2.56, 6));
  const widths = [-10, -10, -9.3, -6.78, -6.41, -5.2, 4.54, 6.41, 6.78, 9.3, 10, 10];
  const drops = [-0.029, -5e-3, -3e-3, -3e-3, 0, 13e-4, 13e-4, -1e-4, -3e-3, -3e-3, -5e-3, -0.029];
  const stripe2 = ridge ? [1197668, 1527655, 1475503] : [9840150, 13711647, 16471598];
  const swatch = [ink2, ink2, 14929584, 16314319, stripe2[0], stripe2[2], stripe2[1], stripe2[0], 14932415, 16773332, ink2, ink2].map((c) => new T14.Color(c));
  const colors2 = new Float32Array((segments + 1) * swatch.length * 3);
  const path2 = Array.from({ length: segments + 1 }, (_, i) => r.at(lerp(a, b, i / segments)));
  const geom = gridGeo(segments, widths.length - 1, (i, j) => {
    const p = path2[i], u = widths[j];
    swatch[j].toArray(colors2, (i * swatch.length + j) * 3);
    return [horiz(p.x - u * p.fz), vert(p.z + u * p.fx), m.ribbon(p.x, p.z, ridge) + drops[j]];
  }, true);
  geom.setAttribute("color", new T14.BufferAttribute(colors2, 3));
  mesh(parent, geom, unlit(16777215, { vertexColors: true, side: T14.DoubleSide }), 0, 0, 0, false);
}
function plate(pivot) {
  const x = horiz(351), y = vert(-519), z = 0.231;
  box(pivot, mat(ink2, 0.45, 0.22), 1.008, 0.749, 0.17, x, y, z - 0.09, 0.018);
  const glaze = fabric(764, 557, (g, w, h) => {
    g.fillStyle = "#122738";
    g.fillRect(0, 0, w, h);
    g.lineWidth = 6;
    g.strokeStyle = "#debd8e";
    g.strokeRect(6, 6, w - 12, h - 12);
    g.lineWidth = 2;
    g.strokeStyle = "#b6977a";
    g.strokeRect(19, 19, w - 38, h - 38);
    g.save();
    g.translate(28, 30);
    clubText(g, w - 56, 157, "#fdf2dc");
    g.restore();
    g.fillStyle = "#d4bd99";
    g.fillRect(53, 186, w - 106, 5);
    g.textBaseline = "middle";
    g.direction = dir === "rtl" ? "rtl" : "ltr";
    for (const [i, id] of roadIds.entries()) {
      const t0 = 268 + i * 151;
      g.fillStyle = colours[i];
      g.fillRect(55, t0 - 43, 28, 82);
      g.fillStyle = i ? "#27a4dc" : "#ff5532";
      g.fillRect(55, t0 - 43, 9, 82);
      g.fillStyle = "#fff3d8";
      g.font = "bold 76px Arial";
      g.textAlign = "left";
      g.fillText(t("course." + id), 115, t0, 244);
      g.fillStyle = "#ffefd4";
      g.font = "64px Arial";
      g.textAlign = "right";
      g.fillText(t("hud.progress", { distance: Math.round(course(id).L) }), w - 54, t0, 294);
    }
    g.fillStyle = "#d4bd99a5";
    g.fillRect(56, 344, w - 112, 2);
    for (const x2 of [29, w - 29]) for (const y2 of [29, h - 29]) {
      g.fillStyle = "#bea77f";
      g.beginPath();
      g.arc(x2, y2, 8, 0, TAU);
      g.fill();
      g.fillStyle = "#2f2719";
      g.fillRect(x2 - 6, y2 - 2, 12, 4);
    }
  });
  mesh(pivot, new T14.PlaneGeometry(0.992, 0.733), unlit(16777215, { map: glaze }), x, y, z, false);
}
function pins(k, m) {
  const disc = (x, y2, z2, r, c, h = 9e-3, material = "light") => k.beam(c, [x, y2, z2], [x, y2, z2 + h], r * 2, r * 2, material, true);
  for (const [i, id] of roadIds.entries()) {
    const ridge = !!i, r = course(id);
    for (const s of r.sections) {
      const p = r.at(s), x = horiz(p.x), y2 = vert(p.z), z2 = m.ribbon(p.x, p.z, ridge) + 0.012;
      disc(x, y2, z2 - 0.047, 0.047, ink2, 0.048, "steel");
      disc(x, y2, z2, 0.052, ink2);
      disc(x, y2, z2 + 9e-3, 0.043, 16774877);
      disc(x, y2, z2 + 0.018, 0.026, i ? 1332854 : 14890774);
      disc(x, y2, z2 + 0.027, 9e-3, cream);
    }
    for (const s of ridge ? [982, 1438, 1883, 2225] : [147, 533, 1037, 1433, 1684]) {
      const p = r.at(s), z2 = m.ribbon(p.x, p.z, ridge) + 6e-3;
      k.place(horiz(p.x), vert(p.z), z2, 0, -p.yaw);
      k.beam(16774609, [-0.013, -0.014, 0], [8e-3, 0, 0], 9e-3, 6e-3, "light");
      k.beam(16774609, [-0.013, 0.014, 0], [8e-3, 0, 0], 9e-3, 6e-3, "light");
    }
    k.place();
  }
  const flag = horiz(0), level = vert(0), front = m.ribbon(0, 0, false);
  disc(flag, level, front - 0.011, 0.057, ink2, 0.027);
  disc(flag, level, front + 0.016, 0.047, 16375195);
  disc(flag, level, front + 0.025, 0.036, ink2);
  k.solid(ink2, 0.023, 0.203, 0.015, flag, level + 0.09, front + 0.032, "light");
  k.solid(brass, 0.012, 0.197, 0.015, flag, level + 0.092, front + 0.04, "light");
  k.solid(ink2, 0.149, 0.098, 0.012, flag + 0.076, level + 0.133, front + 0.044, "light");
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) k.solid(cream, 0.0225, 0.021, 6e-3, flag + 0.02 + i * 0.0225, level + 0.101 + j * 0.021, front + 0.054, "light");
  const scaleLength = chart.scale * 200;
  const y = vert(56), z = 0.119;
  k.solid(ink2, scaleLength + 0.035, 0.052, 0.025, horiz(-407), y, z, "shell");
  for (let i = 0; i < 10; i++) k.solid(i % 2 ? ink2 : cream, scaleLength * 0.1, 0.033, 9e-3, horiz(-497 + 20 * i), y, z + 0.015, "light");
  k.decal("scale", 384, 128, (g, w, h) => {
    g.fillStyle = "#142937";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffefd5";
    g.font = "bold 96px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t("hud.progress", { distance: 200 }), 0.5 * w, 0.533 * h, 0.92 * w);
  }, true);
  k.card("scale", horiz(-257), y, 0.141, 0.305, 0.104, Math.PI * 0.5);
}
function miniature(k, m) {
  const pose4 = (x, z, rotation2 = 0) => k.place(horiz(x), vert(z), m.at(x, z) + 5e-3, 0, rotation2, -0.36);
  const support = (x, z, w, d) => {
    const h = m.at(x, z);
    k.solid(6380352, w, d, 0.041, horiz(x), vert(z), h - 6e-3);
  };
  for (const x of [-126, -65, 0, 63, 107]) {
    const b = x === 107 ? 0.112 : 0.176;
    const y = x === 0 ? -77 : -31;
    support(x, y, b + 0.014, 0.063);
    pose4(x, y);
    k.solid(chalk, b, 0.047, 0.038, 0, 4e-3, 0.019);
    k.solid(ink2, b, 0.017, 0.021, 0, 4e-3, 0.042);
    k.solid(16311483, b + 9e-3, 0.015, 0.057, 0, 0.027, 0.034);
    for (let i = -1; i <= 1; i++) k.solid(signal, b * 0.128, 7e-3, 0.014, i * b * 0.276, 1e-3, 0.054, "light");
    k.place();
  }
  pose4(121, 66);
  k.solid(ink2, 0.633, 0.061, 0.053, 0, 0, 0.029);
  k.solid(signal, 0.618, 0.011, 0.041, 0, -0.035, 0.026);
  k.solid(chalk, 0.577, 0.087, 0.046, 4e-3, 0.037, 0.052);
  for (let i = 0; i < 3; i++) k.solid(blue, 0.533, 0.011, 0.016, 0, 0.012 + 0.027 * i, 0.075);
  for (let i = 0; i < 14; i++) k.solid(chalk, 6e-3, 0.068, 4e-3, i * 0.036 - 0.231, 0.037, 0.086);
  k.solid(cream, 0.524, 0.031, 0.048, 9e-3, 0.084, 0.071);
  k.solid(glazed, 0.184, 0.016, 0.016, 0.143, 0.082, 0.097);
  k.solid(ochre, 0.095, 0.068, 0.038, -0.128, 0.125, 0.075, "shell", 0, -0.192);
  k.solid(ink2, 0.104, 0.017, 0.041, -0.135, 0.155, 0.076, "shell", 0, -0.192);
  k.solid(cream, 0.013, 0.057, 0.023, 0.123, 0.127, 0.077);
  pose4(458, -15);
  k.solid(ink2, 0.123, 0.054, 0.087, 0, -6e-3, 0.026);
  for (let row2 = 0; row2 < 6; row2++) k.pole(row2 === 2 || row2 === 5 ? signal : chalk, 0.035 - row2 * 2e-3, 0.036, 0, 0.035 + row2 * 0.035, 0.057, "light");
  k.pole(ink2, 0.042, 0.013, 0, 0.221, 0.057, "light");
  k.pole(16767869, 0.028, 0.049, 0, 0.251, 0.057, "light");
  k.unit("cone", signal, 0, 0.293, 0.057, 0.098, 0.044, 0.098, "light");
  pose4(185, -566);
  k.pole(cream, 9e-3, 0.162, 0, 0.064, 0.036, "light");
  k.pole(signal, 0.011, 0.028, 0, 0.129, 0.036, "light");
  k.solid(slate, 0.139, 8e-3, 0.016, 9e-3, 0.11, 0.036, "light");
  for (const x of [-0.061, 0.077]) k.solid(ochre, 0.027, 0.035, 0.013, x, 0.126, 0.042, "light");
  k.unit("bulb", brass, 0, 0.158, 0.036, 0.034, 0.034, 0.034, "light");
  k.place();
  const foot2 = course("coast").at(-388);
  k.place(horiz(foot2.x), vert(foot2.z), m.ribbon(foot2.x, foot2.z, false) + 0.033, 0, -foot2.yaw);
  for (const s of [-1, 1]) k.solid(slate, 0.044, 0.042, 0.083, 0, s * 0.092, -0.029, "steel");
  k.solid(slate, 0.041, 0.208, 0.026, 0, 0, 0, "steel");
  k.solid(cream, 0.026, 0.21, 0.012, 0, 0, 0.015);
  for (let i = -4; i <= 4; i++) k.solid(brass, 0.039, 8e-3, 0.01, 0, i * 0.023, 0.023, "light");
  k.place();
  for (const [x, z] of [[-225, -109], [-344, -176], [232, -126], [33, -412]]) {
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 3; j++) {
      const a = x + i * 19 + j % 2 * 8, b = z - j * 19 + k.rng.range(-8, 5);
      if (m.gap(a, b) < 30) continue;
      const w = k.rng.range(0.042, 0.065), d = k.rng.range(0.037, 0.052), h = k.rng.range(0.026, 0.057);
      pose4(a, b, k.rng.range(-0.19, 0.19));
      k.solid(16773070, w, d, h, 0, 5e-3, h * 0.5);
      k.solid(4730662, w * 0.55, d * 0.69, 7e-3, 0, 5e-3, h + 2e-3);
      const roof = k.rng.pick([12807247, 14061153, 15775849]);
      for (const s of [-1, 1]) k.solid(roof, w + 9e-3, d * 0.61, 0.011, 0, 7e-3 + s * d * 0.272, h + 6e-3, "shell", 0, 0, s * 0.4);
    }
  }
  k.place();
  for (let i = 0; i < 320; i++) {
    const x = k.rng.range(-513, 443), z = k.rng.range(-616, -60), h = m.at(x, z);
    if (h < 0.095 || m.gap(x, z) < 25 || x > 197 && z < -373 || Math.hypot(x + 8, z + 292) < 91) continue;
    const r = k.rng.range(0.013, 0.035);
    k.unit("stone", k.rng.pick([5596221, 4611648, 5207892, 3298627]), horiz(x), vert(z), h + 0.011, 1.42 * r, 1.88 * r, 1.78 * r, "land");
  }
}
var glazed = 2771555;
var relief;
/** The land on the club's map: worked out once. */
var reliefNow = () => relief ??= new Relief();
function routeMap(root) {
  // On its own, like the table and the lift, so that a tap can find it.
  const pivot = group(root, 7.779, 1.994, 4.167);
  pivot.userData.moves = true;
  pivot.rotation.y = Math.PI;
  const k = new Kit(pivot), model2 = reliefNow();
  const wood2 = mat(7951167, 0.548, 0.217), metal2 = mat(1451826, 0.461, 0.48);
  box(pivot, metal2, boardWidth + 0.205, boardHeight + 0.205, 0.26, 0, 0, -0.064, 0.039);
  box(pivot, wood2, boardWidth + 0.152, boardHeight + 0.152, 0.163, 0, 0, -4e-3, 0.032);
  for (const s of [-1, 1]) {
    k.solid(ink2, boardWidth + 0.183, 0.069, 0.171, 0, (boardHeight / 2 + 0.057) * s, 0.092, "steel");
    k.solid(ink2, 0.069, boardHeight + 0.123, 0.171, (boardWidth / 2 + 0.057) * s, 0, 0.092, "steel");
    k.solid(brass, boardWidth + 0.094, 0.039, 0.085, 0, s * (boardHeight / 2 + 0.013), 0.108, "steel");
    k.solid(brass, 0.039, boardHeight + 0.069, 0.085, s * (boardWidth / 2 + 0.013), 0, 0.107, "steel");
    for (let i = -4; i <= 4; i++) k.beam(steel, [0.508 * i, (boardHeight / 2 + 0.056) * s, 0.164], [0.508 * i, (boardHeight / 2 + 0.056) * s, 0.184], 0.027, 0.027, "steel", true);
    for (let i = -2; i <= 2; i++) k.beam(steel, [(boardWidth / 2 + 0.056) * s, 0.506 * i, 0.164], [(boardWidth / 2 + 0.056) * s, 0.506 * i, 0.184], 0.027, 0.027, "steel", true);
  }
  const paper2 = gridGeo(chart.n, chart.m, (i, j) => [(i / chart.n - 0.5) * boardWidth, (0.5 - j / chart.m) * boardHeight, model2.rise(i, j)], true, (i, j) => [i / chart.n, 1 - j / chart.m]);
  const paint2 = print(model2);
  mesh(pivot, paper2, mat(16777215, 0.74, 0.03, { map: paint2, emissiveMap: paint2, emissive: 16777215, emissiveIntensity: 0.26 }), 0, 0, 0, false);
  ribbon(pivot, model2, true);
  ribbon(pivot, model2, false);
  miniature(k, model2);
  pins(k, model2);
  plate(pivot);
  k.commit();
  return pivot;
}


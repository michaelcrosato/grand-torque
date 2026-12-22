// src/view/masonry.ts
const T56=__webgpu;
function limestone(root, fast = false, seed = 725) {
  const rng = new Random(seed, "rock"), n = fast ? 256 : 512;
  const tex = sharedTexture(root, `wall/${n}/${seed}`, () => tile(fabric(n * 2, n, (g, w, h) => {
    g.fillStyle = "#75695b";
    g.fillRect(0, 0, w, h);
    const pitch2 = h / 12;
    for (let j = -1; j < 13; j++) {
      let x = rng.range(-pitch2 * 3, 0), y = pitch2 * j;
      while (x < w) {
        const d = pitch2 * rng.range(1.2, 3.48), v = rng.range(47, 75), b = rng.range(23, 39);
        const poly = [[0.026, 0.22], [0.087, 0.07], [0.86, 0.052], [0.975, 0.17], [0.976, 0.85], [0.932, 0.969], [0.15, 0.948], [0.02, 0.796]].map(([u, v2]) => [x + d * (u + rng.range(-0.03, 0.028)), y + pitch2 * (v2 + rng.range(-0.055, 0.061))]);
        const col = "hsl(" + b + ",21%," + v + "%)";
        for (let i = 0; i < 2; i++) {
          g.save();
          g.translate(i ? -w : 0, 0);
          g.fillStyle = col;
          g.beginPath();
          for (const [u, v2] of poly) g.lineTo(u, v2);
          g.closePath();
          g.fill();
          for (let i2 = 0; i2 < 2; i2++) {
            g.lineWidth = pitch2 * 0.049;
            g.beginPath();
            g.strokeStyle = i2 ? "#28262155" : "#ffefd088";
            for (let k = 0; k < 4; k++) g.lineTo(...poly[i2 * 4 + k]);
            g.stroke();
          }
          g.restore();
        }
        x += d;
      }
    }
    const pic = g.getImageData(0, 0, w, h), data = pic.data;
    for (let i = 0; i < data.length; i += 4) {
      const grain5 = 36 * (rng.next() + rng.next() - 0.99);
      for (let j = 0; j < 3; j++) data[i + j] += grain5;
    }
    g.putImageData(pic, 0, 0);
  })));
  const stone = mat(15130579, 0.89, 0, { map: tex, side: T56.DoubleSide });
  if (!fast) {
    stone.bumpMap = tex;
    stone.bumpScale = 0.047;
  }
  return stone;
}
function villa(k, variant = 0, col = 15390136) {
  const green2 = [1790017, 6060170, 7418147][variant % 3];
  const roof = [10242088, 11622451, 10373425][variant % 3], tile5 = 12346942;
  const trim4 = 14732974;
  const n = [5, 7, 4][variant % 3], w = n * 2.27, d = [8, 10, 8][variant % 3], levels = [2, 2, 3][variant % 3], h = levels * 3.22;
  k.solid(11379085, w + 0.28, 5, d + 0.27, 0, -2.23, 0);
  k.solid(col, w, h, d, 0, h * 0.5, 0);
  k.solid(trim4, w + 0.326, 0.35, d + 0.36, 0, h - 0.19, 0);
  for (const sign of [-1, 1]) {
    const angle2 = 0.368 * sign;
    k.solid(roof, w + 0.98, 0.31, d * 0.55 + 0.54, 0, h + 0.91, d * 0.25 * sign, "shell", 0, 0, -angle2);
    k.beam(tile5, [-w / 2 - 0.43, h + 1.76, 0], [w / 2 + 0.43, h + 1.76, 0], 0.27, 0.27, "shell", true);
    for (let j = 0; j < 6; j++) k.solid(col, w, 0.32, d * (1 - j / 6), 0, h + 0.146 + j * 0.27, 0);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) * 0.5) * 2.27;
      for (let level = 0; level < levels; level++) {
        const y = level * 3.21 + 1.82, door = level === 0 && i === 1, z = (d * 0.5 + 0.034) * sign;
        k.solid(trim4, 1.21, door ? 2.83 : 1.924, 0.135, x, y - (door ? 0.43 : 0), z);
        k.solid(door ? green2 : 2436656, 0.92, door ? 2.78 : 1.54, 0.145, x, y - (door ? 0.51 : 0), z + 0.038 * sign, "glass");
        if (!door) {
          for (const side2 of [-1, 1]) k.solid(green2, 0.36, 1.674, 0.146, x + side2 * 0.692, y, z + 0.125 * sign);
          k.solid(chalk, 0.036, 1.56, 0.07, x, y, z + 0.126 * sign);
          k.solid(chalk, 1.35, 0.109, 0.29, x, y - 0.811, z + 0.081 * sign);
        }
      }
    }
    for (let i = 1; i <= 3; i++) {
      const z = d * (i / 4 - 0.5);
      k.solid(2701370, 0.084, 1.39, 0.86, w * 0.5 * sign, h - 1.78, z, "glass");
      k.solid(green2, 0.18, 1.53, 0.34, (w * 0.5 + 0.044) * sign, h - 1.8, z + 0.636);
    }
  }
  for (const x of [-1, 1]) {
    k.solid(trim4, 0.64, 3.12, 0.69, x * w * 0.37, h + 0.952, 1.24);
    k.solid(roof, 0.875, 0.2, 0.89, x * w * 0.37, h + 2.472, 1.24);
  }
  if (variant === 1) {
    k.solid(sandstone, w * 0.77, 0.31, 2.7, -0.4, 3.39, d * 0.5 + 1.2);
    for (let i = -2; i <= 2; i++) k.pole(trim4, 0.149, 3.31, w * 0.17 * i - 0.4, 1.64, d * 0.5 + 2.32, "shell");
    k.solid(steel, w * 0.77, 0.082, 0.082, -0.4, 4.41, d * 0.5 + 2.39, "steel");
    for (let i = -15; i <= 15; i++) k.pole(slate, 0.025, 1, -0.4 + w * 0.024 * i, 3.96, d * 0.5 + 2.39);
  }
  if (variant === 2) {
    k.solid(col, 4.3, h + 5.16, 4, -w * 0.44, h * 0.5 + 0.71, -d * 0.47);
    k.unit("cone", roof, -w * 0.44, h + 4.41, -d * 0.47, 6.81, 2.94, 6.81, "shell");
    k.pole(slate, 0.061, 3.84, -w * 0.44, h + 5.68, -d * 0.47, "steel");
  }
}
function cypress(k, x, y, z, h) {
  k.pole(6506293, 0.259, h * 0.52, x, y + h * 0.191, z, "shell", true);
  const seed = k.rng.next();
  const color5 = new T56.Color(2177825).lerp(new T56.Color(4677165), seed);
  const rand = new Random(Math.floor(seed * 65536), "cypress");
  const narrow = rand.range(0.82, 1.164);
  const crown = (q2) => Math.max(0.014, 0.095 * Math.sin(Math.PI * Math.pow(q2, 0.771)) ** 0.53 * (1.166 - q2 * 0.481));
  const wind2 = rand.range(-0.043, 0.025);
  k.unit("clump", color5.clone().multiplyScalar(0.83), x, y + h * 0.553, z, h * 0.143 * narrow, h * 0.886, h * 0.14 * narrow, "needles");
  k.unit("clump", color5.clone().multiplyScalar(1.18), x + wind2 * h * 0.76, y + h * 0.81, z, h * 0.071, h * 0.394, h * 0.079, "needles");
  const count2 = k.fast ? 7 : 15;
  for (let i = 0; i < count2; i++) {
    const u = (i + 0.27) / count2, a = TAU * seed + i * 2.393;
    const r = h * crown(u) * narrow;
    const px2 = x + wind2 * u * u * h + 0.55 * r * Math.cos(a), pz = z + 0.481 * r * Math.sin(a), py = y + h * (0.239 + 0.697 * u);
    const bough = color5.clone().multiplyScalar(0.821 + 0.478 * u + rand.range(-0.121, 0.25));
    k.unit("clump", bough, px2, py, pz, r * 0.98, h * (0.354 - 0.169 * u), r * 0.809, "needles");
    const light4 = bough.clone().multiplyScalar(2.117);
    for (let j = 0; j < (k.fast ? 1 : 2); j++) {
      const tilt3 = a + 0.147 + j * 1.461;
      k.card("leaves", px2 + 0.228 * r * Math.cos(a), py + h * 0.017, pz + 0.228 * r * Math.sin(a), r * 1.539, h * (0.294 - 0.089 * u), tilt3, 0.118, light4);
    }
  }
}


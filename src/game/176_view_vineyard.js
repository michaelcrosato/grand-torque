// src/view/vineyard.ts
const T83=__webgpu;
function tendrils(k) {
  const rng = new Random(6124, "pinot");
  const leaf2 = new Path2D("M0 -4 Q-6 -10 -10 -7 L-9 -4 L-15 -3 L-10 2 L-12 6 L-5 6 L-3 10 L0 15 L5 7 L11 7 L10 3 L15 -2 L10 -3 L11 -8 Q4 -10 0 -4Z");
  const right2 = new Path2D("M0 -4 L0 15 L-3 10 L-5 6 L-12 6 L-10 2 L-15 -3 L-9 -4 L-10 -7 Q-6 -10 0 -4Z");
  const map = fabric(512, 304, (g, w, h) => {
    g.lineCap = "round";
    for (let j = 0; j < 46; j++) {
      const x = w * rng.range(0.093, 0.92), y = h * rng.range(0.24, 0.75);
      const v = rng.range(-0.091, 0.081) * h;
      g.strokeStyle = j % 2 ? "#88725a" : "#796038";
      g.lineWidth = rng.range(0.89, 3.2);
      g.beginPath();
      g.moveTo(x, y + v);
      g.quadraticCurveTo(w * 0.54, h * 0.591, x * 0.9 + w * 0.068, y);
      g.stroke();
    }
    for (let i = 0; i < 1092; i++) {
      const d = rng.next() ** 0.488, a = rng.next() * TAU;
      const u = Math.cos(a) * d, v = Math.sin(a) * d;
      const x = w * (0.5 + 0.469 * u), y = h * (0.523 + 0.416 * v + 0.028 * Math.cos(u * 13));
      const scale2 = rng.range(0.371, 0.995);
      const turn = rng.range(-1.921, 1.921);
      const value = 0.617 - 0.211 * v + 0.176 * i / 1e3 + rng.range(-0.244, 0.279);
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.scale(scale2, scale2 * rng.range(0.932, 1.225));
      const light4 = (f) => {
        const n = Math.floor(240 * f * value);
        return "rgb(" + n + " " + Math.floor(n * 0.999) + " " + Math.floor(n * 0.857) + ")";
      };
      g.fillStyle = light4(0.816);
      g.fill(leaf2);
      g.fillStyle = light4(1.126);
      g.fill(right2);
      if (i % 4 === 0) {
        g.lineWidth = 0.86;
        g.strokeStyle = light4(1.19);
        g.beginPath();
        g.moveTo(0, 9);
        g.lineTo(0, -3);
        g.lineTo(-6, 4);
        g.stroke();
      }
      g.restore();
    }
  });
  map.anisotropy = 4;
  k.materials.set("vine", mat(16777215, 0.938, 0, { map, alphaTest: 0.337, side: T83.DoubleSide, alphaToCoverage: !globalThis.__matrixLite }));
}
function espalier(k, r, stride, index2, row2, s) {
  const fall = 1 - 0.17 * smooth(930, 1010, s);
  const hue = r.range(0.81, 1.212) * fall;
  const shade2 = new T83.Color(row2 % 3 === 0 ? 6652473 : row2 % 3 === 1 ? 8228151 : 6648357).multiplyScalar(hue);
  const crown = 1.149 + 0.123 * Math.sin(s * 1.43 + row2) + r.range(-0.042, 0.063);
  const wide = 0.95 + r.next() * 0.236;
  const x = r.range(-0.081, 0.119);
  const d = r.range(-0.098, 0.098);
  const bark2 = r.pick([5388839, 7425583, 7097917]);
  k.unit("clump", shade2, x, crown, d, stride * 1.676, 1.205, wide, "needles");
  k.card("vine", x, crown + 0.047, 0.386 + d, stride * 1.663, 1.216, Math.PI * 0.5 + r.range(-0.216, 0.211), -0.136, shade2.clone().multiplyScalar(1.74));
  if (!k.fast) {
    const branch3 = r.range(-0.114, 0.153);
    if (row2 < 5) {
      k.beam(bark2, [0, -0.039, 0], [branch3, 0.717, 0.137], 0.079, 0.081, "shell");
      k.beam(bark2, [branch3, 0.472, 0.114], [branch3 - 0.521, 0.853, 0.134], 0.072, 0.058, "shell");
      k.beam(bark2, [branch3, 0.646, 0.137], [branch3 + 0.489, 0.821, 0.168], 0.07, 0.067, "shell");
    }
    k.unit("clump", shade2.clone().multiplyScalar(1.253), stride * 0.336, 1.357 + r.range(-0.197, 0.086), 0.066, stride * 1.131, 0.911, 1.006, "needles");
    k.card("vine", stride * 0.319, crown + 0.361, d + 0.263, stride * 1.429, 0.926, Math.PI * 0.627, -0.793, shade2.clone().multiplyScalar(1.767));
    k.card("vine", x, crown + 0.048, d - 0.386, stride * 1.794, 1.281, Math.PI * 1.449, -0.429, shade2.clone().multiplyScalar(1.57));
    if (row2 < 3) {
      k.card("vine", -0.136, crown - 0.093, 0.311, 1.216, 1.089, r.range(-0.376, 0.278), -0.102, shade2.clone().multiplyScalar(1.563));
      if (index2 % 3 !== 1) {
        const z = 0.414 + r.range(-0.061, 0.078), a = r.range(0.1, 0.31), b = r.range(0.49, 0.679);
        k.unit("stone", 3551299, a, b, z, 0.163, 0.241, 0.164, "land");
        k.unit("stone", 2366776, a, b - 0.097, z, 0.084, 0.17, 0.089, "land");
        k.unit("stone", 5588567, a - 0.069, b + 0.035, z, 0.124, 0.124, 0.127, "land");
      }
    }
  }
  if (index2 % (k.fast ? 1 : 2) === 0) {
    k.solid(index2 % 4 ? 8214325 : 10384976, 0.098, 1.977, 0.089, 0, 0.966, 0.298);
    if (!k.fast) k.solid(11902824, 0.095, 0.052, 0.092, 0, 1.973, 0.298);
  }
  if (row2 < 5) {
    k.solid(7694425, stride * 1.067, 0.012, 0.017, stride * 0.5, 0.708, 0.311, "steel", 0, 0, 0, false);
    k.solid(9603191, stride * 1.067, 0.014, 0.016, stride * 0.5, 1.752, 0.311, "steel", 0, 0, 0, false);
  }
}


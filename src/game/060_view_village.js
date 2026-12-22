// src/view/village.ts
function village(parent, seed) {
  const front = group(parent), k = new Kit(front, true, seed);
  const rng = k.rng;
  const wall = [15915965, 14140063, 16117211, 13538177, 15118744, 14664857, 15851975];
  const tiles2 = [8930095, 11753536, 13594961, 13465937, 10373428];
  const shades = [2775380, 7029557, 5332582, 2377034, 2903137];
  const lit = unlit(4936545);
  lit.userData.live = true;
  k.materials.set("lit", lit);
  const light4 = [16773026, 16031585, 16702879, 16042617];
  const solid = (col, w, h, d, x, y, z, mat7 = "land", tilt3 = 0) => {
    k.solid(col, w, h, d, x, y, z, mat7, 0, 0, tilt3, false);
  };
  for (const side2 of [-1, 1]) {
    solid(10125927, 318, 5.6, 126, side2 * 219, -0.62, 331);
    solid(14994871, 319, 0.431, 1.47, side2 * 219, 2.141, 268);
    solid(7302486, 318, 0.74, 1.35, side2 * 219, 2.24, 279);
    for (let j = 0; j < 3; j++) {
      const raised2 = [0, 3, 11][j];
      if (j) solid(10457454, 315, raised2, 56, side2 * 219, 2.137 + raised2 / 2, 277 + j * 24 + 25);
      let next = 60 + j * 4;
      for (let m = 0; m < 22; m++) {
        const id = j * 43 + m, style = (id + (side2 === 1 ? 2 : 0)) % 4;
        const w = rng.range(9.34, 17.8), d = rng.range(10.9, 16.9);
        const x = side2 * (next + w * 0.5);
        if (Math.abs(x) > 350) break;
        const z = 289 + 24 * j + rng.range(-1.79, 2.22);
        next += w + rng.range(0.15, style === 2 ? 6.39 : 1.33);
        k.place(x, 2.13 + raised2, z, rng.range(-0.086, 0.086));
        const floors = 2 + Math.floor(rng.range(0.33, 3.24) + j * 0.56);
        const h = floors * 3.48 + 0.52, roof = rng.pick(tiles2), ink7 = rng.pick(shades), facade = rng.pick(wall), face4 = -d * 0.5;
        solid(facade, w, h + 0.64, d, 0, h * 0.5 - 0.32, 0);
        solid(10587258, w + 0.26, 0.68, d + 0.23, 0, 0.21, 0);
        solid(chalk, w + 0.287, 0.321, d + 0.27, 0, h - 0.36, 0);
        solid(7625034, w + 0.315, 0.139, d + 0.38, 0, h - 0.099, 0);
        if (style === 1) {
          solid(16770756, w + 0.275, 0.424, d + 0.337, 0, h + 0.19, 0);
          solid(10059367, w * 0.73, 0.481, d * 0.84, 0, h + 0.24, 0);
          solid(facade, w * 0.44, 2.37, d * 0.52, w * 0.17, h + 1.433, 1.04);
          solid(roof, w * 0.46, 0.286, d * 0.58, w * 0.17, h + 2.61, 1.04);
        } else {
          solid(13796445, w * 0.937, 1.1, d * 0.761, 0, h + 0.49, 0);
          for (const near of [-1, 1]) solid(roof, w + 0.647, 0.297, d * 0.552 + 0.211, 0, h + d * 0.0694, near * d * 0.247, "land", near * -0.289);
        }
        solid(14994602, 1.15, 2.71, 1.19, -w * 0.312, h + 1.122, -d * 0.214);
        solid(roof, 1.354, 0.227, 1.46, -w * 0.312, h + 2.486, -d * 0.214);
        const cols = Math.max(3, Math.round(w / 3.571));
        for (let i = 0; i < floors; i++) {
          const y = h - i * 3.48 - 2.085;
          if (i && j < 2) solid(chalk, w + 0.13, 0.147, 0.194, 0, y - 1.321, face4 - 0.037);
          for (let c = 0; c < cols; c++) {
            const u = (c - (cols - 1) / 2) * w / cols;
            const glow12 = rng.next() < (j ? 0.199 : 0.342);
            solid(glow12 ? rng.pick(light4) : 2109502, 1.29, 1.811, 0.231, u, y, face4, glow12 ? "lit" : "land");
            if (j === 0) {
              solid(15195600, 1.7, 0.18, 0.57, u, y + 1.051, face4 - 0.11);
              solid(16642263, 1.571, 0.227, 0.63, u, y - 0.972, face4 - 0.121);
              for (const s of [-1, 1]) solid(ink7, 0.46, 1.846, 0.311, u + s * 0.87, y, face4);
              solid(9139550, 0.088, 1.788, 0.27, u, y, face4);
            }
          }
          if (j === 0 && i < floors - 1 && style !== 1) {
            const span5 = style === 0 ? w * 0.938 : w * 0.547;
            solid(cream, span5 + 0.159, 0.246, 1.71, 0, y - 1.374, face4 - 0.724);
            solid(slate, span5, 0.136, 0.15, 0, y - 0.289, face4 - 1.489);
            for (let u = -span5 / 2; u < span5 / 2 + 0.12; u += 0.846) solid(3422267, 0.117, 0.981, 0.135, u, y - 0.762, face4 - 1.481);
            if (i % 2 === 0) solid(style === 3 ? 11818034 : 15121806, span5 * 0.644, 0.138, 1.87, 0, y + 1.31, face4 - 0.779, "land", 0.26);
          }
          if (j < 2) for (let l = 0; l < 3; l++) solid(ink7, 0.241, 1.851, 1.268, -side2 * 0.5 * w, y, d * (l - 1) * 0.291);
        }
        if (style === 2 && j === 0) for (let c = -1; c <= 1; c++) {
          solid(3621707, w * 0.218, 2.64, 0.19, c * w * 0.296, 1.323, face4 - 0.28);
          solid(12807225, w * 0.239, 0.91, 2.14, c * w * 0.296, 2.748, face4 - 1.28, "land", 0.279);
        }
      }
    }
    k.place();
    for (let i = 0; i < 89; i++) {
      const x = side2 * (61 + i * 3.54);
      k.unit("stone", slate, x, -0.8, 267 + rng.range(-2, 2), 6.64, 4.367, 5.707, "land", void 0, false);
      if (i % 3 === 0) {
        solid(3756126, 0.231, 4.911, 0.24, x, 4.421, 270);
        solid(16768423, 0.657, 0.868, 0.74, x, 7.281, 270, "lit");
      }
      if (rng.next() > 0.551) continue;
      const tall = rng.next() < 0.56, depth = rng.range(272, 277), c = rng.pick([4674104, 3754294, 7042621, 3489315]);
      solid(4997944, 0.41, 4.22, 0.48, x, 3.9, depth);
      const h = rng.range(6.126, 9.43);
      if (tall) k.unit("crown", c, x, 2 + h * 0.54, depth, 1.8, h, 1.75, "land", void 0, false);
      else for (let l = -1; l <= 1; l++) k.unit("crown", c, x + l * 1.45, h - Math.abs(l) * 0.95, depth, 5.61, 3.37, 5.771, "land", void 0, false);
    }
  }
  k.place(87, 6, 315);
  solid(14401428, 7.85, 25.6, 7.47, 0, 12.8, 0);
  for (let i = 0; i < 3; i++) solid(cream, 8.47, 0.629, 8.07, 0, 23.94 - i * 7, 0);
  for (const s of [-1, 1]) {
    solid(slate, 1.36, 4.42, 0.34, s * 1.38, 20.41, -3.71);
    solid(slate, 0.34, 4.42, 1.36, -3.89, 20.41, s * 1.38);
  }
  k.unit("cone", 8017989, 0, 29.047, 0, 10.76, 7.32, 10.76, "land", void 0, false);
  k.commit();
  return (key2) => {
    lit.color.set(key2 === "night" ? 16772299 : key2 === "dusk" ? 14928299 : key2 === "morning" ? 8624810 : 6919343);
    if (key2 === "night") lit.color.multiplyScalar(1.45);
  };
}


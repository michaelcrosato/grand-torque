// src/view/bluff.ts
function bluff(root, land, town, stone, fast) {
  const rng = new Random(933, "scrub");
  const k = new Kit(root, fast, 788);
  k.materials.set("thicket", land.scrub.material);
  k.shapes.set("broom", land.scrub.g);
  const banks = /* @__PURE__ */ new Map();
  const beds = new Random(152, "bedding");
  const place3 = (x, z, main) => {
    if (!land.clear(x, z, 46) || town.near(x, z, 6.32)) return;
    const y = land.at(x, z);
    if (y < -0.68) return;
    const dx2 = land.at(x + 1.92, z) - land.at(x - 1.92, z);
    const dz = land.at(x, z + 1.92) - land.at(x, z - 1.92);
    const slope2 = Math.hypot(dx2, dz) / 3.84, angle2 = Math.atan2(dx2, -dz);
    const channel2 = noise(x * 0.046, z * 0.039 + 77), salt = smooth(7, 1, y), chalk6 = smooth(0.264, 0.915, slope2);
    if (y < 1.4 || rng.next() < 0.86 * salt + 0.63 * chalk6) {
      const h = rng.range(0.818, 2.183) * (1 + 0.407 * chalk6);
      if (!main && rng.next() < 0.282) return;
      const tint2 = rng.pick([9536889, 9601898, 11445387, 12036758]);
      const width = h * rng.range(2.959, 5.13), depth = h * rng.range(1.36, 2.6);
      const cell = Math.floor(x / 119) * 100 + Math.floor(z / 128);
      if (!banks.has(cell)) banks.set(cell, new Ledges(land, beds, fast));
      banks.get(cell).append(x, z, angle2, width, h, depth, tint2);
      land.shade(x, z, 1.642 * h, 0.592);
    } else if (y > 1.62 && slope2 < 0.95 && rng.next() < 0.32 + channel2) {
      const height3 = rng.range(1.12, 3.463);
      const width = height3 * rng.range(1.07, 2.327);
      k.place(x, y, z, rng.range(0, TAU));
      k.unit("broom", rng.pick([5663545, 4414525, 6120499, 7962945, 7898450]), 0, 0, 0, width, height3, width * 1.1, "thicket", void 0, false);
      land.shade(x, z, width * 0.908, 0.493);
    }
  };
  for (const [x0, z0, w, d, attempts] of [
    [234, -324, 353, 239, 1471],
    [-536, -249, 342, 139, 512],
    [-352, -563, 458, 228, 739],
    [-44, -731, 254, 135, 272]
  ]) {
    for (let i = 0; i < attempts * (fast ? 0.356 : 1); i++) {
      const x = x0 + w * rng.next(), z = z0 + d * rng.next(), y = land.at(x, z);
      if (y < -1 || y > 42 || !land.clear(x, z, 46)) continue;
      const bed = noise(x / 31, z / 24);
      if (bed < 0.38 && y > 3.64) continue;
      place3(x, z, true);
      const n = rng.range(1.652, 5.93);
      for (let j = 0; j < n; j++) {
        const a = rng.range(0, TAU), r = rng.range(1.564, 9.519);
        place3(x + Math.cos(a) * r, z + Math.sin(a) * r, false);
      }
    }
  }
  k.commit();
  for (const cut2 of banks.values()) cut2.finish(root, stone.surface);
}


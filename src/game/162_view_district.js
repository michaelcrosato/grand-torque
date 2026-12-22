// src/view/district.ts
var District = class {
  constructor(root, r, land, fast, trees) {
    this.r = r;
    this.land = land;
    this.fast = fast;
    this.windows.userData.live = true;
    r.points.forEach((p) => p.near.length = 0);
    this.cloth = new Cloth(root, fast);
    if (r.id === "ridge") {
      for (let s = 2030; s < 2180; s += 15) this.keep(s, 0, 18.5);
      for (let s = 1380; s < 1750; s += 12) this.keep(s, -20, 12);
      this.keep(1193, 31, 28);
    } else for (let s = 842; s < 934; s += 13) this.keep(s, 0, 21);
    this.keep(r.L - 385, 0, 26);
    this.keep(778, r.id === "ridge" ? -15 : 15, 18);
    for (const b of land.spurs) for (let x = 3; x <= 39; x += 6) {
      const pos = b.ground(x, 0);
      this.reserve(pos.x, pos.z, 8.47);
    }
    const layouts = [
      // physical station, side, frontage, spacing
      [304, -1, 35, 28, 44],
      [438, -1, 43, 28, 44],
      [512, -1, 25, 24, 49],
      [641, 1, 31, 23, 42],
      [664, -1, 31, 22, 45],
      [712, -1, 34, 23, 63],
      ...r.id === "ridge" ? [[864, -1, 40, 24, 56], [1107, -1, 46, 24, 52], [1774, 1, 44, 24, 62], [1900, -1, 37, 26, 54], [2186, -1, 35, 22, 43]] : [[801, -1, 27, 23, 47], [879, 1, 36, 24, 46], [953, -1, 31, 24, 46], [1018, 1, 29, 25, 41], [1089, 1, 36, 24, 52]],
      [r.L - 738, 1, 32, 25, 44],
      [r.L - 678, -1, 32, 24, 46],
      [r.L - 598, 1, 34, 23, 47],
      [r.L - 515, -1, 27, 22, 39],
      [r.L - 458, -1, 29, 24, 41],
      [r.L - 329, -1, 34, 24, 48],
      [r.L - 248, -1, 39, 24, 46]
    ];
    const rng = new Random(555, "houses");
    const wall = limestone(root, fast, 3011);
    wall.map.repeat.set(3.4, 2.1);
    let j = 0;
    for (const [s, side2, d, stride] of layouts) {
      const h = new Kit(root, fast, 159 + j);
      h.materials.set("glass", this.windows);
      h.materials.set("masonry", wall);
      let placed = 0;
      for (let i = 0; i < 5; i++) {
        const station = s + (i === 0 ? 0 : i % 2 ? 1 : -1) * stride * (i < 3 ? 1 : 0.7) + rng.range(-2, 2);
        const d2 = d + (i > 2 ? 23 : 0) + rng.next() * 4;
        const p = r.at(station * r.dir), q2 = xyz(p, side2 * r.dir * d2);
        if (!land.clear(q2.x, q2.z, 22) || this.near(q2.x, q2.z, 10.3)) continue;
        const dir3 = p.yaw + (side2 * r.dir > 0 ? Math.PI : 0) + (i === 0 ? 0 : rng.range(-0.167, 0.167));
        const y = land.at(q2.x, q2.z);
        if (y < 2 || y > p.y + 20 || y < p.y - 10) continue;
        const e2 = [-1, 1].flatMap((x) => [-1, 1].map((z) => land.at(q2.x + x * 8 * Math.cos(dir3) - z * 7 * Math.sin(dir3), q2.z + x * 8 * Math.sin(dir3) + z * 7 * Math.cos(dir3))));
        if (Math.max(...e2) - Math.min(...e2) > 10.6) continue;
        const parcel = grade(land, q2.x, q2.z, dir3, 19.5, 16.26);
        const high = parcel.high + 0.152, low = parcel.low - 0.477, depth = high - low;
        h.place(q2.x, high, q2.z, dir3);
        this.reserve(q2.x, q2.z, 10.1);
        land.shade(q2.x, q2.z, 17.7, 0.765);
        h.solid(16774620, 19.1, depth, 15.884, 0, -depth * 0.5, 0, "masonry");
        for (let x = -9; x < 10; x += 4.5) h.solid(13480852, 0.381, depth, 16.26, x, -depth * 0.5, 0);
        h.solid(14075050, 19.3, 0.236, 16.07, 0, 0, 0);
        h.solid(sandstone, 19.4, 0.68, 0.26, 0, 0.32, 7.85);
        h.solid(cream, 19.5, 0.132, 0.392, 0, 0.67, 7.85);
        const tone = rng.pick([16374455, 16183504, 14522482, 14792065, 16446693, 14525557, 15976882, 14524516]);
        villa(h, j % 3, tone);
        const front = j % 3 === 1 ? 5 : 4;
        if (j % 3 !== 2 && i < 3) {
          for (const side3 of [-1, 1]) {
            h.pole(4080968, 0.054, 2.85, 4.47 * side3, 4.38, 5.72);
            h.beam(slate, [4.47 * side3, 4.34, front], [4.47 * side3, 4.93, 5.74], 0.056);
          }
          h.beam(slate, [-4.48, 5.72, 5.72], [4.48, 5.72, 5.72], 0.032);
          this.cloth.laundry(h.frame);
        } else if (!fast) {
          const tint2 = j % 2 ? 11682082 : 3240539;
          for (let j2 = -7; j2 <= 7; j2++) h.solid(j2 % 2 ? tint2 : cream, 0.505, 0.042, 1.864, j2 * 0.51, 2.74, front + 1.04, "shell", 0, 0, -0.255);
        }
        if (i % 2 === 0) cypress(trees.install(h), -8.48, 0, 2.62, rng.range(6.58, 10.83));
        j++;
        placed++;
        if (placed > (fast ? 1 : 2)) break;
      }
      h.commit();
    }
    const k = new Kit(root, true, 1585);
    houseStock(k, wall, this.windows);
    for (let i = 0; i < (fast ? 148 : 226); i++) {
      const x = rng.range(-539, 468), z = rng.range(-441, -65), y = land.at(x, z);
      if (y < 4 || !land.clear(x, z, 58) || this.near(x, z, 8) || noise(x * 0.024 + 33, z * 0.022) < 0.354) continue;
      if (r.id === "ridge" && x > 6 && x < 165 && z < -218) continue;
      if (Math.abs(land.at(x + 6, z + 6) - land.at(x - 6, z - 6)) > 7) continue;
      const dir3 = rng.range(-0.6, 0.32), w = rng.range(8.42, 14.46), h = rng.range(5, 14.32), d = k.rng.range(7.32, 9.69);
      const tint2 = rng.pick([13739141, 15725022, 14725519, 13210482, 15190935, 16248009]);
      const radius2 = Math.hypot(w + 2.83, d + 3.78) * 0.5;
      if (this.near(x, z, radius2)) continue;
      const { low, high } = grade(land, x, z, dir3, w + 2.58, d + 3.34);
      if (high - low > 11.06 || low < 0.568) continue;
      const base2 = high + 0.186;
      k.place(x, base2, z, dir3);
      this.reserve(x, z, radius2);
      land.shade(x, z, 1.517 * radius2, 0.747);
      dwelling(k, i % 3, !fast, w, h, d, tint2, base2 - low + 0.443);
    }
    k.commit();
  }
  r;
  land;
  fast;
  sites = [];
  cloth;
  windows = new T72.MeshStandardMaterial({ color: 9021102, metalness: 0.33, roughness: 0.26 });
  keep(s, d, radius2) {
    const p = this.r.pos(s * this.r.dir, d * this.r.dir);
    this.reserve(p.x, p.z, radius2);
  }
  reserve(x, z, r) {
    const id = this.sites.push({ x, z, r }) - 1;
    const pt = this.r.project(x, z);
    if (pt.dist > 85) return;
    for (let j = -52; j <= 52; j++) {
      const q2 = this.r.sample(Math.round(pt.s / this.r.ds) + j);
      if (sq(x - q2.x) + sq(z - q2.z) < sq(47 + r)) q2.near.push(id);
    }
  }
  near = (x, z, r) => this.sites.some((b) => sq(x - b.x) + sq(z - b.z) < sq(r + b.r));
  update(t2, dark3) {
    this.cloth.update(t2);
    this.windows.emissive.set(16758605).multiplyScalar(dark3 * 0.72);
  }
};


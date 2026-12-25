// src/view/coastline.ts
/** Where a wall holds the road up above the water, on the course's own metres. */
function seaWalls(track) {
  return track.id === "ridge" ? [[242, 559], [1280, 1757]] : [[242, 559]];
}
var Coastline = class {
  constructor(root, track, land, fast, crag) {
    this.track = track;
    this.crag = crag;
    if (track.id === "ridge") this.small = new Marina(root, fast);
    this.sea = new WaterView(root, 5400, false, this.small ? basin(this.small.boats, fast) : void 0);
    this.foam = this.sea.clock;
    const k = new Kit(root, fast, 420);
    k.solid(6580069, 313, 7.8, 47, -1, 1.856, 42);
    k.solid(10721668, 317, 0.32, 2, -1, 5.644, 65.24);
    k.solid(sandstone, 163, 5.46, 36, 171, 2.33, 37);
    k.solid(7632246, 164, 0.52, 36.1, 171, 5.275, 37);
    for (let j = 0; j < 27; j++) {
      k.pole(ochre, 0.339, 0.81, 153 - j * 11.43, 6, 65.267, "steel");
      k.solid(tire, 1, 3, 0.773, 154 - j * 11.43, 3.1, 65.829);
    }
    for (let n = 0; n < 2; n++) {
      const x = 136 + n * 49;
      for (const sign of [-1, 1]) {
        const d = sign * 8.65 + x;
        k.solid(slate, 2.1, 12.72, 3, d, 11.46, 44, "steel");
        k.solid(signal, 1.387, 9.44, 3.31, d, 11.56, 44, "steel");
        k.solid(steel, 1.67, 1.03, 5.86, d, 18, 44, "steel");
        k.solid(chalk, 2.479, 0.935, 3.748, d, 17.019, 44, "steel");
        k.solid(ochre, 0.799, 0.469, 3.097, d, 18.677, 44, "light");
        for (const f of [60, 75, 84]) {
          k.beam(3751750, [d, 18, 44], [d, 7, f], 0.086);
          k.pole(slate, 0.288, 10, d, 4, f);
          k.pole(chalk, 0.301, 0.699, d, 8.5, f);
        }
        for (const y of [5.5, 11.69]) {
          k.solid(steel, 0.56, 0.94, 41, d, y - 0.53, 64, "steel", 0, 0, 0.047);
          k.solid(ochre, 0.086, 0.106, 41, d, y + 0.15, 64, "steel", 0, 0, 0.047);
        }
      }
      k.solid(chalk, 18.5, 1.76, 2, x, 16.37, 44);
      k.solid(blue, 13, 1.32, 2.12, x, 16.37, 44);
      for (const y of [5.53, 11.71]) {
        k.solid(8751755, 17, 0.492, 41, x, y - 0.94, 64, "steel", 0, 0, 0.047);
        k.solid(ochre, 17, 0.654, 1.4, x, y - 1.897, 84, "steel");
      }
      const run = 20, top3 = 10.22, bottom2 = 5.23, z0 = 23.6;
      const slope2 = Math.atan2(top3 - bottom2, run);
      k.solid(7566969, 16.1, 0.46, Math.hypot(run, top3 - bottom2), x, (top3 + bottom2) * 0.5, z0 + run * 0.5, "steel", 0, 0, slope2);
      for (const side2 of [-1, 1]) {
        const u = x + side2 * 7.73;
        for (const h of [0.176, 0.712, 1.286]) {
          k.beam(h < 0.5 ? slate : h < 1 ? steel : ochre, [u, bottom2 + h, z0], [u, top3 + h, z0 + run], 0.157, 0.17);
        }
        for (let i = 0; i <= 9; i++) {
          const z = z0 + run * i / 9, y = bottom2 + (top3 - bottom2) * i / 9;
          k.solid(steel, 0.123, 1.182, 0.134, u, y + 0.662, z, "steel");
          if (i % 3 === 2) k.solid(slate, 0.462, y - 4.9, 0.677, u, (y + 4.9) * 0.5, z, "steel");
        }
      }
      for (const dx2 of [-6, -2, 2, 6]) {
        k.solid(chalk, 0.114, 0.012, Math.hypot(run, top3 - bottom2), x + dx2, (top3 + bottom2) * 0.5 + 0.241, z0 + run * 0.5, "shell", 0, 0, slope2, false);
      }
    }
    k.commit();
    const rear = new Kit(root, fast, 472);
    const p = track.pos(track.dir * 346, track.dir * 17.6);
    rear.place(p.x, p.y, p.z, -0.39);
    rear.solid(sandstone, 4.7, 12, 5, 0, -5.324, 0);
    rear.pole(slate, 0.346, 17, 0, 8.47, 0, "steel", true);
    for (let i = 0; i < 4; i++) {
      rear.pole(i % 2 ? chalk : signal, 0.267, 2.05, 0, 7.181 + i * 2.05, 0, "shell");
      rear.solid(steel, 6, 0.113, 0.245, 0, 9.37 + i * 1.87, 0, "steel");
      rear.solid(blue, 4.044, 0.88, 0.66, 0, 9.1 + i * 1.87, 0);
      for (let j = -2; j <= 2; j++) rear.unit("bulb", new T79.Color(j < -1 ? signal : i < 3 ? 14318618 : 6741883).multiplyScalar(1.88), -0.026 + j * 0.78, 9.14 + i * 1.87, -0.347, 0.56, 0.56, 0.38, "light");
    }
    rear.solid(chalk, 0.406, 0.998, 0.46, 0, 16.26, 0, "light");
    rear.commit();
    lighthouse(root, 458, 0.3, -15, fast, this.sea.lights);
    const ferry = this.ferry = ship(root, fast, this.sea.lights);
    ferry.rotation.y = Math.PI / 2;
    const dock = ship(root, true, this.sea.lights);
    dock.position.set(134.5, 0, 120.9);
    dock.rotation.y = -Math.PI / 2;
    this.surf(root, fast);
    for (const [from, to] of seaWalls(track)) this.wall(root, track, from, to, fast);
  }
  track;
  crag;
  sea;
  ferry;
  small;
  foam;
  wall(root, track, from, to, fast) {
    const n = Math.ceil((to - from) * 0.75), dir3 = track.dir;
    const pt = (i, d, h) => {
      const s = lerp(from, to, i / n), p = track.at(s * dir3);
      const o = (dir3 > 0 ? p.right : p.left) + 0.655;
      const a = xyz(p, (o + d) * dir3, h);
      return [a.x, a.y, a.z];
    };
    const geo = gridGeo(n, 1, (i, j) => pt(i, j * 0.46, 0.39 - j * 62), false, (i, j) => [i * 0.145, j * 15]);
    mesh(root, geo, limestone(root, fast), 0, 0, 0, false);
    const stone = mat(12564386, 0.88, 0, { map: grain(128, 316, 0.75), side: T79.DoubleSide });
    for (const [a, b, c, d] of [[-0.42, -0.072, -0.42, 0.548], [-0.43, 0.543, 0.42, 0.536], [0.42, 0.544, 0.42, -0.31]]) {
      const g = gridGeo(n, 1, (i, j) => pt(i, j ? c : a, j ? d : b), false, (i, j) => [i * 0.277, j * 0.15]);
      mesh(root, g, stone, 0, 0, 0, false);
    }
  }
  surf(root, fast) {
    const k = new Kit(root, fast, 208);
    const bars = [];
    for (let j = 0; j < (fast ? 49 : 92); j++) {
      const s = k.rng.range(290, 518);
      const p = this.track.pos(s * this.track.dir, (24 + k.rng.next() ** 3 * 53) * this.track.dir);
      const r = k.rng.range(1.46, 5.733);
      bars.push([p.x, p.z, r]);
      for (let i = 0; i < 7; i++) {
        const x = k.rng.range(-r, r), z = k.rng.range(-r, r);
        this.crag.place(k, k.rng.pick([4473668, 8025702, 7168857, 6708567]), p.x + x, -0.38, p.z + z, r * 1.42, r * k.rng.range(0.39, 1.57), r * 2.17, false);
      }
    }
    bars.push([458, -15, 15]);
    k.commit();
    const surf = new T79.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T79.DoubleSide });
    const a = N15.positionWorld.xz.mul(0.13);
    const uv8 = N15.uv();
    const field2 = sharedTexture(root, "surf", () => tile(fabric(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let i = 0; i < img.data.length / 4; i++) {
        const f = fbm(i % w * 0.049, Math.floor(i / w) * 0.049);
        img.data[i * 4] = Math.round(f * 255);
        img.data[i * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }, false, false, few("", "surf"))));
    surf.map = field2;
    const ripple = N15.texture(field2, a.mul(0.54).add(this.foam.mul(0.026))).r;
    const tide = N15.sin(this.foam.mul(2.47).sub(uv8.y.mul(6)).add(ripple.mul(8)));
    surf.opacityNode = N15.oneMinus(uv8.y).mul(N15.smoothstep(0.38, 0.79, ripple.add(tide.mul(0.155)))).mul(0.93);
    surf.colorNode = N15.mix(this.sea.haze.mul(1.57), this.sea.highlight, 0.24);
    const edge3 = group(root);
    for (const [x, z, r] of bars) {
      const g = gridGeo(16, 2, (i, j) => [Math.cos(TAU * i / 16) * r * (0.74 + j * 0.99), 0.056 + k.rng.next() * 0.012, Math.sin(TAU * i / 16) * r * (0.71 + j * 0.85)]);
      mesh(edge3, g, surf, x, 0, z, false);
    }
    batch(edge3);
  }
  update(w) {
    const t2 = w.time;
    this.sea.update(t2, this.ferry, "coast", w.spec.light, w.weather.cloud);
    this.small?.update(t2, w.spec.light, w.weather.cloud);
    const sea = this.sea, l = w.spec.light, cloud = w.weather.cloud, dark3 = l === "night";
    const late = l === "sunset" || l === "dusk";
    sunlight(l, false, sea.solar.value);
    sea.haze.value.set(dark3 ? 1717329 : late ? 11635585 : 10007741);
    sea.color.value.set(dark3 ? 991549 : late ? 4743288 : 362138).lerp(new T79.Color(dark3 ? 1781065 : 3563641), cloud);
    sea.highlight.value.set(dark3 ? 6854349 : late ? 16759654 : 16773063).multiplyScalar(0.91 - 0.82 * cloud);
  }
};


// src/view/foliage.ts
const T74=__webgpu;
function nearGroup(root, x, y, z, r) {
  const chooser = new T74.LOD();
  chooser.position.set(x, y, z);
  const detailed = new T74.Group();
  chooser.addLevel(detailed, 0);
  chooser.addLevel(new T74.Group(), r, 0.135);
  root.add(chooser);
  return detailed;
}
function needleSpray(root) {
  const seed = new Random(511, "leaves");
  const map = sharedTexture(root, "spray", () => fabric(384, 256, (c, w, h) => {
    for (let i = 0; i < 230; i++) {
      const radius2 = seed.next() ** 0.48, a = seed.next() * TAU;
      const x = w * (0.5 + 0.42 * radius2 * Math.cos(a)), y = h * (0.5 + 0.338 * radius2 * Math.sin(a));
      const scale2 = seed.range(0.6, 1.65);
      const value = (1 - y / h) * 119 + seed.range(32, 142);
      for (let j = 0; j < 72; j++) {
        const a2 = seed.next() * TAU, b = seed.next() ** 0.42, u = x + Math.cos(a2) * b * 23 * scale2, v = y + Math.sin(a2) * b * 13 * scale2;
        const rnd = seed.range(-34, 33);
        const n = Math.min(255, value + rnd);
        c.fillStyle = "rgb(" + n + " " + n + " " + n + ")";
        c.beginPath();
        c.ellipse(u, v, seed.range(1, 3.9) * scale2, seed.range(1.12, 5) * scale2, a2 + seed.range(-2, 2), 0, TAU);
        c.fill();
      }
    }
  }, true, false, "spray"));
  map.anisotropy = 2;
  return mat(16777215, 0.983, 0, { map, alphaTest: 0.31, side: T74.DoubleSide, alphaToCoverage: !globalThis.__matrixLite });
}
function pineTexture(root) {
  const map = sharedTexture(root, "pine", () => tile(fabric(512, 512, (c, w, h) => {
    const pixels2 = c.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const scale2 = noise(i * 0.415, j * 0.415) * 0.15 + fbm(i * 0.062, j * 0.062, 5) * 0.85;
      const y = 172 + (scale2 - 0.5) * 336 + (noise(i * 3, j * 3) - 0.5) * 60;
      const o = (j * w + i) * 4;
      pixels2.data[o] = y;
      pixels2.data[o + 1] = y;
      pixels2.data[o + 2] = y;
      pixels2.data[o + 3] = 255;
    }
    c.putImageData(pixels2, 0, 0);
  })));
  map.anisotropy = 2;
  const surface4 = mat(16515058, 1, 0, { map, vertexColors: true });
  const clump = (detail, size4) => {
    const g = new T74.IcosahedronGeometry(0.5, detail), p = g.attributes.position;
    const rgb = new Float32Array(p.count * 3), v = V();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const scale2 = 0.739 + 0.497 * noise(v.x * 9 + v.y * 4, v.z * 14), far = scale2 * size4;
      p.setXYZ(i, v.x * far, v.y * far, v.z * far);
      new T74.Color(16776165).multiplyScalar(0.93 + 1.165 * (0.49 + v.y) + 0.51 * (scale2 - 0.98)).toArray(rgb, i * 3);
    }
    g.setAttribute("color", new T74.BufferAttribute(rgb, 3));
    return weld(g);
  };
  return (k) => {
    k.materials.set("needles", surface4);
    const near = clump(1, 1);
    // A rounder shape has more to it than one of 20 faces with the same corners.
    if (globalThis.__matrixLite && !globalThis.__torqueVR) farShapes.set(near.attributes.position, clump(0, 1.09));
    k.shapes.set("clump", near);
    return k;
  };
}
var TreeStock = class {
  constructor(root) {
    this.shape = pineTexture(root);
    this.detailed = needleSpray(root);
  }
  install(k) {
    this.shape(k);
    k.materials.set("leaves", this.detailed);
    return k;
  }
};
function fineGrass(root) {
  const rng = new Random(72, "grass");
  const map = sharedTexture(root, "grass", () => fabric(512, 128, (c, w, h) => {
    for (let i = 0; i < 752; i++) {
      const x = rng.range(0, w), lean = rng.range(-14, 21);
      const scale2 = rng.range(0.23, 0.98) * smooth(0, 0.144, Math.min(x, w - x) / w);
      const g = rng.range(85, 218);
      c.fillStyle = "rgb(" + g * 0.96 + " " + g + " " + g * 0.74 + ")";
      c.beginPath();
      c.moveTo(x - 2, h);
      c.lineTo(x + lean * 0.42, h - h * 0.61 * scale2);
      c.lineTo(x + lean, h - h * scale2);
      c.lineTo(x + 3, h);
      c.fill();
    }
  }));
  return mat(16777215, 1, 0, { map, alphaTest: 0.34, side: T74.DoubleSide, alphaToCoverage: !globalThis.__matrixLite });
}
var bark = 5719351;
var pineShades = [4215077, 5465897, 4347192, 5006382, 4872737, 6517055, 3426856];
function branch2(k, a, b, width, tint2, trunk = false) {
  const av = V(...a), bv = V(...b), v = bv.clone().sub(av), mid2 = av.lerp(bv, 0.5);
  const rot2 = new T74.Quaternion().setFromUnitVectors(V(0, 1, 0), v.clone().normalize());
  k.unit("mast", tint2, mid2.x, mid2.y, mid2.z, width, v.length() + width * 0.6, width, "land", rot2, trunk);
}
function canopy(k, top3, h, tint2, tall) {
  const r = k.rng, ang = r.range(0, TAU);
  const dx2 = r.range(-0.084, 0.125), dz = r.range(-0.11, 0.084);
  const b = [dx2 * h, h * (tall ? 0.315 : 0.482), dz * h];
  branch2(k, [0, -1.15, 0], b, h * 0.062, bark, true);
  const dry2 = new T74.Color(tint2);
  if (tall) {
    branch2(k, b, [b[0], h * 0.793, b[2]], h * 0.021, bark);
    k.unit("clump", dry2, b[0], h * 0.534, b[2], h * 0.192, h * 0.94, h * 0.167, "needles");
    for (let i = 0; i < 8; i++) {
      const a = i * 2.629, x = b[0] + h * (0.06 - i * 3e-3) * Math.cos(a), z = b[2] + h * (0.06 - i * 3e-3) * Math.sin(a);
      k.unit("clump", dry2.clone().multiplyScalar(0.71 + 0.1 * i), x, h * (0.342 + 0.076 * i), z, h * 0.134, h * 0.44, h * 0.123, "needles");
      top3.card("leaves", x, h * (0.42 + 0.064 * i), z, h * 0.218, h * 0.396, a, 0.033, dry2.clone().multiplyScalar(2.04));
    }
    return;
  }
  const count2 = k.fast ? 5 : 8;
  for (let i = 0; i < count2; i++) {
    const a = i * 2.4 + ang, d = i === 0 ? 0.037 : r.range(0.173, 0.316), scale2 = r.range(0.85, 1.25);
    const x = b[0] + h * Math.cos(a) * d, y = h * (0.912 - 0.627 * d + r.range(-0.064, 0.064)), z = b[2] + h * Math.sin(a) * d;
    const f = [lerp(b[0], x, 0.636), lerp(b[1], y, 0.594), lerp(b[2], z, 0.651)];
    const col = dry2.clone().multiplyScalar(y / h * r.range(0.78, 1.29));
    branch2(k, [b[0] * 0.971, b[1] - h * r.range(0, 0.089), b[2] * 0.965], f, h * 0.0264, bark, true);
    branch2(top3, f, [x, y, z], h * 0.017, bark);
    const dia = h * 0.35 * scale2;
    k.unit("clump", col, x, y, z, dia, dia * 0.481, dia * 0.85, "needles");
    k.unit("clump", col.clone().multiplyScalar(1.32), x + h * 0.037, y + dia * 0.061, z + 0.132, dia * 0.799, dia * 0.43, dia * 0.93, "needles");
    for (let j = 0; j < (k.fast ? 2 : 5); j++) {
      const rad = j * 2.472 + a, spread = j === 0 ? 0 : r.range(0.27, 0.47), lift = r.range(-0.075, 0.142);
      const xx = x + Math.cos(rad) * dia * spread, zz = z + Math.sin(rad) * dia * spread;
      const col2 = dry2.clone().multiplyScalar(r.range(1.62, 3.14));
      top3.card("leaves", xx, y + lift * dia, zz, dia * r.range(0.88, 1.28), dia * 0.657, rad + 0.291, -0.265, col2);
      if (j > 0 && j < 3) branch2(top3, f, [xx, y - 0.037 * dia, zz], 0.09, bark);
    }
  }
}
var Foliage = class {
  constructor(root, r, l, fast, reserve, stock5) {
    const rng = new Random(245, "trees");
    const { shape, detailed } = stock5, grass = fineGrass(root);
    const cells = /* @__PURE__ */ new Map(), span5 = 128;
    const occupied = /* @__PURE__ */ new Map();
    const add = (x, z, h, sharp, hero = false) => {
      const y = l.at(x, z), shade2 = rng.pick(pineShades), radius2 = sharp ? 1.38 : h * 0.278;
      if (y < 2.26 || !l.clear(x, z, 12.944 + radius2 * 0.43) || reserve(x, z, radius2) || x > -273 && x < 287 && z > -36 && z < 99) return;
      if (r.id === "ridge" && (x > 18 && x < 214 && z < -198 && z > -436 || Math.hypot(x - 180, z + 558) < 33)) return;
      const cell = Math.floor(x / 16) * 2e3 + Math.floor(z / 16);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const near = occupied.get(cell + i * 2e3 + j);
        if (near?.some(([u, v, scale2]) => sq(u - x) + sq(v - z) < sq(scale2 + radius2))) return;
      }
      const pts = occupied.get(cell) || [];
      pts.push([x, z, radius2]);
      occupied.set(cell, pts);
      const key2 = Math.floor(x / span5) * 2e3 + Math.floor(z / span5);
      const list = cells.get(key2) || [];
      list.push({ x, y, z, h, cypress: sharp, shade: shade2, silhouette: hero ? 0 : l.clear(x, z, 62) ? 2 : 1 });
      cells.set(key2, list);
    };
    for (const [start2, end2, side2, dmin] of [
      [251, 559, -1, 16],
      [539, 704, 1, 22],
      [653, 744, -1, 21],
      ...r.id === "coast" ? [[787, 876, -1, 18], [772, 878, 1, 22], [940, 1092, -1, 19], [973, 1116, 1, 18]] : [[757, 924, -1, 23], [1293, 1460, -1, 33], [1755, 1992, 1, 18], [1818, 2e3, -1, 20], [2196, 2301, 1, 22]],
      [r.L - 717, r.L - 592, 1, 18],
      [r.L - 742, r.L - 496, -1, 17],
      [r.L - 502, r.L - 363, -1, 19],
      [r.L - 368, r.L - 271, 1, 19]
    ]) {
      for (let s = start2; s < end2; s += rng.range(6, 16.7)) {
        const q2 = r.pos(s * r.dir, (dmin + rng.range(0, 13)) * side2 * r.dir);
        add(q2.x, q2.z, rng.range(8.1, 16.9), rng.next() < 0.119, true);
      }
    }
    const hills = shape(new Kit(root, fast, 197));
    const bush = new Random(634, "shrubs");
    hills.materials.set("leaves", detailed);
    hills.materials.set("undergrowth", l.scrub.material);
    hills.shapes.set("tuft", l.scrub.g);
    for (let j = 0; j < (fast ? 2963 : 5877); j++) {
      const x = rng.range(-615, 609), z = rng.range(-738, -15);
      const patch3 = noise(x / 51 + 8, z / 38);
      if (patch3 < 0.31 || l.at(x, z) < 4 || !l.clear(x, z, 24)) continue;
      if (!l.clear(x, z, 64)) add(x, z, rng.range(5, 13.4), rng.next() < 0.189);
      else if (!reserve(x, z, 4) && !(r.id === "ridge" && x > 10 && x < 179 && z < -273 && z > -490)) {
        const y = l.at(x, z);
        const h = rng.range(3.5, 10.49), tint2 = rng.pick(pineShades);
        const dark3 = new T74.Color(tint2).multiplyScalar(rng.range(0.57, 1.24));
        const rad = bush.range(-Math.PI, Math.PI), grove = bush.next();
        const angle2 = rad * 1.646, h1 = h * bush.range(0.79, 1.176);
        hills.place(x, y, z, rad);
        const tall = grove < 0.103;
        const width = tall ? h * 0.336 : h * bush.range(0.72, 1.235);
        if (tall) {
          hills.unit("clump", tint2, 0, h * 0.466, 0, width, h * 1.926, width, "needles", void 0, false);
          hills.unit("clump", dark3, 0.518, h * 0.35, 0, width * 0.633, h * 1.445, width * 0.541, "needles", void 0, false);
        } else {
          const raised2 = grove < 0.43;
          if (raised2) {
            hills.unit("mast", bark, 0, h * 0.332, 0, h * 0.067, h * 0.974, h * 0.059, "land", void 0, false);
            if (!fast) for (const k of [-1, 1]) hills.beam(bark, [0, h * 0.394, 0], [k * width * 0.286, h1 * 0.717, 0.11 * width], h * 0.044, h * 0.044, "land");
          }
          const y0 = raised2 ? h1 * 0.765 : h1 * 0.161;
          hills.unit("clump", dark3, 0, y0, 0, width * 0.894, h1 * (raised2 ? 0.366 : 0.737), width * 0.827, "needles", void 0, false);
          hills.unit("clump", tint2, h * 0.178, y0 + h1 * 0.12, h * 0.239, width * 0.71, h1 * (raised2 ? 0.316 : 0.559), width * 0.529, "needles", void 0, false);
          const sprig = dark3.clone().multiplyScalar(1.92);
          hills.unit("tuft", sprig, 0, raised2 ? h1 * 0.756 : h1 * 0.153, 0, width * 1.422, h1 * (raised2 ? 0.373 : 0.777), width * 1.416, "undergrowth", void 0, false);
          if (!fast) {
            const light4 = dark3.clone().multiplyScalar(2.13);
            for (let i = 0; i < 3; i++) {
              const a = i * 1.243 + angle2;
              hills.card("leaves", Math.cos(a) * width * 0.209, y0 + h1 * 0.115, Math.sin(a) * width * 0.257, width * 1.49, h1 * (raised2 ? 0.801 : 1.156), a, 0.12, light4);
            }
          }
        }
        l.shade(x, z, 0.946 * h + 2.418, 0.54);
      }
    }
    hills.commit();
    for (const [cell, trees] of cells) {
      const cx = (Math.round(trees[0].x / span5 - 0.5) + 0.5) * span5, cz = (Math.round(trees[0].z / span5 - 0.5) + 0.5) * span5;
      const base2 = group(root, cx, 0, cz);
      const k = shape(new Kit(base2, fast, 190 + cell));
      const fine = new Kit(nearGroup(root, cx, 28, cz, fast ? 176 : 260), fast, 42925 + cell);
      fine.materials.set("leaves", detailed);
      for (const tree of trees) {
        const { x, y, z, h, cypress: cypress2, shade: shade2 } = tree;
        k.place(x - cx, y, z - cz);
        fine.place(x - cx, y - 28, z - cz);
        l.shade(x, z, h * (cypress2 ? 0.569 : 0.932), 0.72);
        const amount = cypress2 ? 2 : fast ? 3 : 6;
        for (let i = 0; i < amount; i++) {
          const a = 2.41 * i + bush.range(-0.726, 0.726), d = bush.range(0.45, h * 0.449);
          const dx2 = Math.cos(a) * d, dz = Math.sin(a) * d, ground = l.at(x + dx2, z + dz) - y;
          if (!l.clear(x + dx2, z + dz, 10.15) || Math.abs(ground) > 3.2) continue;
          const height3 = bush.range(0.436, 1.667), w = bush.range(1.487, 3.393);
          const tone = new T74.Color(bush.pick(pineShades));
          k.unit("clump", tone, dx2, ground + height3 * 0.25, dz, w, height3 * 1.274, w * 0.82, "needles", void 0, false);
          const leaves = tone.multiplyScalar(2.445);
          for (let k2 = 0; k2 < 3; k2++) fine.card("leaves", dx2, ground + 0.48 * height3, dz, w * 1.42, height3 * 1.353, a + k2 * 1.091, -0.194, leaves);
        }
        if (tree.silhouette === 0 || !fast && tree.silhouette === 1 && k.rng.next() < 0.37) canopy(k, fine, h, shade2, cypress2);
        else {
          k.pole(bark, 0.241, h * 1.015, 0, h * 0.316, 0, "land", true);
          for (let i = 0; i < 5; i++) {
            const a = 2.45 * i, d = cypress2 ? 0.073 : 0.23;
            k.unit(
              "clump",
              new T74.Color(shade2).multiplyScalar(0.74 + 0.116 * i),
              Math.cos(a) * d * h,
              h * (cypress2 ? 0.27 + i * 0.144 : 0.735 + 0.047 * i),
              Math.sin(a) * d * h,
              h * (cypress2 ? 0.18 : 0.59),
              h * (cypress2 ? 0.546 : 0.308),
              h * (cypress2 ? 0.18 : 0.61),
              "needles"
            );
            if (!fast) {
              const u = Math.cos(a) * d * h, v = Math.sin(a) * d * h, y2 = h * (cypress2 ? 0.27 + i * 0.144 : 0.735 + 0.047 * i);
              const light4 = new T74.Color(shade2).multiplyScalar(2.16);
              fine.card("leaves", u, y2, v, h * (cypress2 ? 0.25 : 0.796), h * (cypress2 ? 0.584 : 0.472), a, 0.241, light4);
              fine.card("leaves", u, y2 + 0.132, v, h * (cypress2 ? 0.218 : 0.858), h * (cypress2 ? 0.579 : 0.448), a + 1.126, -0.266, light4);
              if (!cypress2) branch2(k, [0, 0.476 * h, 0], [u, y2, v], 0.14, bark);
            }
          }
        }
      }
      k.commit();
      fine.commit();
    }
    meadows(root, r, l, stock5, grass, fast);
    for (let i = 0; i < r.n; i += 144) {
      const a = r.sample(i + 72), edge3 = new Kit(nearGroup(root, a.x, a.y, a.z, fast ? 141 : 186), fast, 2690 + i);
      edge3.materials.set("grass", grass);
      for (let j = i; j < i + 144 && j < r.n; j += fast ? 1.48 : 0.737) {
        const p = r.sample(Math.floor(j));
        if (Math.abs(r.rel(p.s)) < 241) continue;
        for (const side2 of [-1, 1]) {
          if (p.gravel === side2) continue;
          const width = (side2 > 0 ? p.right : p.left) - p.half - 1.45;
          const d = (p.half + 1.44 + width * rng.next()) * side2;
          const q2 = xyz(p, d);
          const h = rng.range(0.082, 0.261);
          edge3.place(q2.x - a.x, q2.y - a.y, q2.z - a.z, p.yaw);
          const color5 = rng.pick([11974e3, 11707220, 12764823, 10467943, 10664280]);
          edge3.card("grass", 0, h * 0.33, 0, rng.range(1.42, 3.53), h, -side2 * 1.573 + rng.range(-0.38, 0.38), 0.074, color5);
        }
      }
      edge3.commit();
    }
  }
};


// src/view/meadow.ts
const T73=__webgpu;
function annuals(root) {
  const r = new Random(478, "seedlings");
  const tex = sharedTexture(root, "seedlings", () => fabric(512, 196, (g, w, h) => {
    g.lineCap = "round";
    for (let i = 0; i < 325; i++) {
      const x = r.range(16, w - 26), size4 = r.range(0.39, 0.962) * smooth(0, 0.152, Math.min(x, w - x) / w);
      const z = x + r.range(-25, 39) * size4, y = h * (1 - size4), a = r.range(-28, 23);
      g.strokeStyle = r.pick(["#766036", "#999446", "#b89f58", "#5c612e", "#b5a549"]);
      g.lineWidth = r.range(1.05, 2.83);
      g.beginPath();
      g.moveTo(x, h);
      g.quadraticCurveTo(x + a, y + (h - y) * 0.361, z, y);
      g.stroke();
      if (i % 4 === 1 && size4 > 0.66) {
        for (let l = 0; l < 4; l++) {
          const theta = TAU * l / 4 + 0.47;
          g.fillStyle = l % 2 ? "#fb6c23" : "#c12816";
          g.beginPath();
          g.ellipse(z + Math.sin(theta) * 4, y + Math.cos(theta) * 2.89, 5.54, 4.937, theta, 0, TAU);
          g.fill();
        }
        g.fillStyle = "#461212";
        g.beginPath();
        g.arc(z, y, 2.424, 0, TAU);
        g.fill();
      } else {
        g.fillStyle = i % 3 ? "#ffe28b" : "#ffe7b9";
        g.beginPath();
        g.ellipse(z, y, 1.7, 9.32, (x - z) * 0.012, 0, TAU);
        g.fill();
      }
    }
  }));
  return mat(16777215, 0.978, 0, { map: tex, alphaTest: 0.31, side: T73.DoubleSide, alphaToCoverage: !globalThis.__matrixLite });
}
function meadows(root, t2, l, resources, grass, fast) {
  const plots = [
    [430, 648, -1, 36],
    [t2.L - 518, t2.L - 266, 1, 27],
    ...t2.id === "ridge" ? [[811, 1099, 1, 54], [1060, 1259, -1, 39], [1103, 1259, 1, 42], [1736, 1926, 1, 31], [2212, 2546, 1, 29]] : [[824, 1080, -1, 35], [988, 1271, 1, 39]]
  ];
  const wild = annuals(root);
  const tufts = gridGeo(fast ? 4 : 8, 1, (i, j) => {
    const u = i / (fast ? 4 : 8), phase = Math.sin(u * 10.24 + 0.63);
    return [u - 0.5, j - 0.5, 0.123 * phase + 0.078 * j * Math.sin(3.82 * u) - 0.059];
  }, true);
  for (const [lo, hi, dir3, max11] of plots) {
    const r = new Random(lo, "sunny banks");
    const focus = t2.pos((lo + hi) * 0.5 * t2.dir, dir3 * 26 * t2.dir);
    const lod = new T73.LOD();
    lod.position.set(focus.x, focus.y, focus.z);
    const plants = new T73.Group();
    plants.position.copy(lod.position).negate();
    root.add(lod);
    lod.addLevel(plants, 0);
    lod.addLevel(new T73.Group(), 0.46 * (hi - lo) + (fast ? 104 : 152), 0.104);
    const near = new Kit(plants, fast, 1490);
    const low = resources.install(new Kit(root, fast, 9103));
    near.materials.set("herb", grass);
    near.materials.set("wild", wild);
    near.shapes.set("herb", tufts);
    near.shapes.set("wild", tufts);
    const n = Math.floor((hi - lo) * (max11 - 10) * (fast ? 0.059 : 0.221));
    for (let i = 0; i < n; i++) {
      const s = r.range(lo, hi), a = t2.at(s * t2.dir), side2 = dir3 * t2.dir, edge3 = side2 < 0 ? a.left : a.right;
      const distance4 = edge3 + r.range(1.783, max11 - edge3);
      const p = t2.pos(a.s, distance4 * side2), x = p.x, z = p.z;
      const y = l.at(x, z);
      if (y < 3.266 || !l.clear(x, z, 10.724)) continue;
      if (l.spurs.some((road) => {
        const [u2, v2] = road.coordinates(x, z);
        return u2 >= -3 && u2 < 41 && Math.abs(v2) < 8;
      })) continue;
      if (t2.id === "ridge" && sq(x - 181) + sq(z + 559) < 14 ** 2) continue;
      const v = noise(x * 0.159, z * 0.159), w = noise(x * 0.059 + 9, z * 0.069);
      const brush = smooth(0.419, 0.758, v * 0.568 + w * 0.432);
      if (r.next() < brush * 0.116 && distance4 > 15.46) {
        const b = r.range(0.667, 1.568), d = r.range(1.33, 3.62);
        low.place(x, y, z, r.range(0, TAU));
        const hue = new T73.Color(r.pick([7043384, 6972466, 7504195, 5333814, 7507794]));
        low.unit("clump", hue, 0, b * 0.214, 0, d, b * 1.357, d * 0.875, "needles", void 0, false);
        low.card("leaves", 0, b * 0.517, 0, d * 1.237, b * 1.411, 0.42, -0.31, hue.clone().multiplyScalar(1.98));
        low.card("leaves", 0, b * 0.376, 0, d * 1.417, b * 1.126, 2, -0.48, hue.clone().multiplyScalar(2.32));
        l.shade(x, z, d * 0.919, 0.287);
        continue;
      }
      const theta = a.yaw + r.range(-1.42, 1.42);
      const breadth = r.range(0.799, 2.114);
      const u = Math.cos(theta) * breadth * 0.5, ds = Math.sin(theta) * breadth * 0.5;
      const start2 = l.at(x - u, z - ds), end2 = l.at(x + u, z + ds);
      const grade2 = (end2 - start2) / breadth;
      if (Math.abs(grade2) > 0.852 || Math.abs((start2 + end2) * 0.5 - y) > 0.115) continue;
      const h = r.range(0.197, 0.517) * (0.79 + 0.63 * brush);
      const herb = v > 0.551 && w > 0.47 && r.next() > 0.581;
      near.place(x, y, z, theta, Math.atan(grade2));
      const tone = new T73.Color(12034645).lerp(new T73.Color(8492097), brush).multiplyScalar(r.range(1.14, 2.09));
      near.card(herb ? "wild" : "herb", 0, h * 0.333, 0, breadth * (herb ? 0.73 : 1), h, Math.PI / 2, -0.207, herb ? 16774350 : tone);
      if (!fast && v > 0.616) {
        near.place(x, y, z, theta + 1.59);
        near.card("herb", 0, h * 0.259, 0, breadth * 0.436, h * 0.933, Math.PI / 2, 0.191, tone);
      }
    }
    near.commit();
    low.commit();
  }
}


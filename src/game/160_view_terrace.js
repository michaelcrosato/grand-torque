// src/view/terrace.ts
const T70=__webgpu;
function grade(land, x, z, yaw, w, d) {
  const step6 = land.step, co = Math.cos(yaw), si = Math.sin(yaw);
  let low = Infinity, high = -Infinity;
  const take = (x2, z2) => {
    const height3 = land.at(x2, z2);
    low = Math.min(low, height3);
    high = Math.max(high, height3);
  };
  const radius2 = Math.hypot(w, d) * 0.5;
  for (let i = Math.ceil((x - radius2 - land.x0) / step6); i <= (x + radius2 - land.x0) / step6; i++) {
    for (let j = Math.ceil((z - radius2 - land.z0) / step6); j <= (z + radius2 - land.z0) / step6; j++) {
      const px2 = i * step6 + land.x0, pz = j * step6 + land.z0;
      if (Math.abs((px2 - x) * co + (pz - z) * si) <= w / 2 && Math.abs((pz - z) * co - (px2 - x) * si) <= d / 2) take(px2, pz);
    }
  }
  const v = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [x + (co * a - si * b) * 0.5, z + (si * a + co * b) * 0.5]);
  for (let i = 0; i < v.length; i++) {
    const [a, b] = v[i], [c, e2] = v[(i + 1) % 4];
    take(a, b);
    for (const [from, to] of [[a - land.x0, c - land.x0], [b - land.z0, e2 - land.z0], [a - b - land.x0 + land.z0, c - e2 - land.x0 + land.z0]]) {
      for (let j = Math.ceil(Math.min(from, to) / step6); j <= Math.max(from, to) / step6 && Math.abs(to - from) > 1e-10; j++) {
        const t2 = (j * step6 - from) / (to - from);
        take(lerp(a, c, t2), lerp(b, e2, t2));
      }
    }
  }
  return { low, high };
}
function tileRoof(hip) {
  const p = [], uv8 = [];
  const ab = V(), ac = V();
  function tri(a, b, c) {
    ab.set(...b).sub(V(...a));
    ac.set(...c).sub(V(...a));
    ab.cross(ac);
    if (ab.dot(V(...a).sub(V(0, 0.28, 0))) < 0) [b, c] = [c, b];
    const long = Math.abs(ab.z) >= Math.abs(ab.x);
    for (const [x, y, z] of [a, b, c]) {
      p.push(x, y, z);
      uv8.push(long ? x * 7.13 : z * 5.74, y * 2.94);
    }
  }
  const peak = hip ? 0.222 : 0.5;
  for (const t2 of [-1, 1]) {
    const a = [-0.5, 0, t2 * 0.5], b = [0.5, 0, t2 * 0.5], c = [peak, 1, 0], d = [-peak, 1, 0];
    tri(a, b, c);
    tri(a, c, d);
    tri([0.5 * t2, 0, 0.5], [0.5 * t2, 0, -0.5], [peak * t2, 1, 0]);
    tri([-0.5 * t2, 0, -0.5 * t2], [0.5 * t2, 0, -0.5 * t2], [0.5 * t2, 0, 0.5 * t2]);
  }
  const g = new T70.BufferGeometry();
  g.setAttribute("position", new T70.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T70.Float32BufferAttribute(uv8, 2));
  g.computeVertexNormals();
  return g;
}
function roofColor() {
  const rng = new Random(166, "baked clay");
  const map = tile(fabric(128, 128, (g, w, h) => {
    g.fillStyle = "#6d4940";
    g.fillRect(0, 0, w, h);
    for (let row2 = 0; row2 < 4; row2++) for (let col = 0; col < 9; col++) {
      const x = col * w / 9, y = row2 * h / 4;
      const coat = g.createLinearGradient(x, y, x + w / 9, y);
      coat.addColorStop(0, "#91624a");
      coat.addColorStop(0.5, "#f8ded0");
      coat.addColorStop(1, "#ad8271");
      g.fillStyle = coat;
      g.globalAlpha = rng.range(0.84, 1);
      g.fillRect(x, y, w / 9 - 0.35, h / 4 - 1.65);
    }
  }));
  return mat(16777215, 0.96, 0, { map });
}
function leaf(color5) {
  return fabric(160, 144, (g, w, h) => {
    g.fillStyle = "#2f292973";
    g.fillRect(4, 7, 156, 137);
    g.fillStyle = "#f7dfb7";
    g.fillRect(29, 0, 102, 134);
    g.fillStyle = "#232932";
    g.fillRect(37, 7, 86, 118);
    const pane = g.createLinearGradient(0, 10, 0, 126);
    pane.addColorStop(0, "#22282c");
    pane.addColorStop(0.38, "#516372");
    pane.addColorStop(1, "#1d262d");
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = pane;
      g.fillRect(39 + i * 42, 11 + j * 57, 39, 53);
    }
    g.fillStyle = "#fff0d9";
    g.fillRect(79, 7, 2, 119);
    g.fillRect(21, 127, 118, 8);
    for (const x of [2, 127]) {
      g.fillStyle = "#312f2c";
      g.fillRect(x, 7, 31, 119);
      g.fillStyle = color5;
      g.fillRect(x + 1, 8, 29, 116);
      for (let j = 0; j < 17; j++) {
        g.fillStyle = "#f2e2c44d";
        g.fillRect(x + 3, 13 + j * 6.3, 25, 2.12);
        g.fillStyle = "#20161178";
        g.fillRect(x + 3, 15 + j * 6.3, 25, 1.74);
      }
    }
  });
}
function houseStock(k, stone, glass12) {
  k.materials.set("ashlar", stone);
  k.shapes.set("hip", tileRoof(true));
  k.shapes.set("gable", tileRoof(false));
  k.materials.set("terra", roofColor());
  const lit = fabric(160, 144, (g) => {
    g.fillStyle = "#0b0a08";
    g.fillRect(0, 0, 160, 144);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = ["#ffeec5", "#ffccae", "#f5d79f", "#fbeabf"][j * 2 + i];
      g.fillRect(39 + i * 42, 11 + j * 57, 39, 53);
    }
  });
  for (const [i, key2] of ["#244b3a", "#8a3e2b", "#3a6470"].entries()) {
    const map = leaf(key2);
    for (let j = 0; j < 2; j++) {
      const name2 = "shutters" + i + j;
      const m = mat(16777215, 0.729, 0.067, { map, alphaTest: 0.3, emissiveMap: j ? lit : null });
      if (j) {
        m.emissive = glass12.emissive;
        m.userData.live = true;
      }
      m.name = name2;
      k.materials.set(name2, m);
    }
  }
}
function dwelling(k, variant, high, width, height3, depth, tone, base2) {
  const rng = k.rng;
  const floors = Math.max(2, Math.min(4, Math.round(height3 / 3.22))), h = floors * 3.22, d = depth, w = width;
  const tileColor = rng.pick([14911585, 13922632, 16358760, 12411453, 14782036]);
  const plaster = new T70.Color(tone).lerp(new T70.Color(16774869), 0.53);
  const wood2 = rng.pick([3559490, 6570549, 4678506]);
  const style = rng.pick([0, 0, 1, 2]);
  const pw = w + 2.58, pd = d + 3.34;
  k.solid(16380127, pw, base2, pd, 0, -base2 * 0.5, 0, "ashlar", 0, 0, 0, false);
  k.solid(15259320, pw + 0.24, 0.222, pd + 0.22, 0, -0.074, 0, "land", 0, 0, 0, false);
  if (base2 > 3.42) {
    for (let y = -2.76; y > -0.92 * base2; y -= 2.85) k.solid(11904918, pw + 0.192, 0.159, pd + 0.19, 0, y, 0, "land", 0, 0, 0, false);
    for (const j of [-1, 1]) for (let l = -1; l <= 1; l++) k.solid(11904397, 0.332, base2, 0.493, l * pw * 0.476, -base2 * 0.5, j * pd * 0.5, "land", 0, 0, 0, false);
  }
  for (const sign of [-1, 1]) {
    k.solid(13481367, pw, 0.68, 0.269, 0, 0.31, sign * pd * 0.49, "land", 0, 0, 0, false);
    k.solid(13481367, 0.245, 0.68, pd, sign * pw * 0.49, 0.31, 0, "land", 0, 0, 0, false);
  }
  k.solid(tone, w, h, d, 0, h / 2, 0);
  k.solid(plaster, w + 0.157, 0.27, d + 0.149, 0, h - 0.098, 0);
  if (floors > 2 && variant === 1) k.solid(plaster, w + 0.201, 0.213, d + 0.198, 0, 3.27, 0);
  if (variant === 2) {
    for (const sign of [-1, 1]) {
      k.solid(tone, w, 0.73, 0.25, 0, h + 0.35, sign * (d * 0.5 - 0.125));
      k.solid(tone, 0.25, 0.72, d, sign * (w * 0.5 - 0.125), h + 0.35, 0);
    }
    k.solid(cream, w * 0.325, 1.86, 3.18, -w * 0.226, h + 0.92, -1.33);
    k.solid(tileColor, w * 0.347, 0.234, 3.4, -w * 0.226, h + 1.89, -1.33);
  } else {
    const hip = variant === 0, peak = hip ? 2.28 : 1.682;
    k.solid(7620661, w + 0.68, 0.222, d + 0.77, 0, h + 0.118, 0);
    k.unit(hip ? "hip" : "gable", tileColor, 0, h + 0.22, 0, w + 0.728, peak, d + 0.791, "terra", void 0, false);
    k.solid(tileColor, hip ? 0.496 * w : w + 0.869, 0.205, 0.304, 0, h + peak + 0.222, 0);
  }
  const u = rng.range(-0.261, 0.239) * w;
  k.solid(plaster, 0.78, 3.13, 0.792, u, h + 1.545, 1.3);
  k.solid(6372913, 0.978, 0.265, 0.981, u, h + 3.131, 1.3);
  const shutter2 = () => "shutters" + style + (rng.next() < 0.289 ? 1 : 0);
  const spans = Math.max(3, Math.floor(w / 2.92)), ends = d < 8.7 ? 2 : 3;
  const dx2 = w / spans;
  for (const sign of [-1, 1]) {
    for (let j = 0; j < floors; j++) {
      const y = j * 3.22 + 1.938;
      for (let i = 0; i < spans; i++) {
        const x = dx2 * (i - (spans - 1) * 0.5);
        if (!j && i === Math.floor(spans * 0.5) && sign > 0) {
          k.solid(plaster, 1.646, 2.677, 0.156, x, 1.348, d * 0.5);
          k.solid(wood2, 1.24, 2.468, 0.121, x, 1.224, d * 0.5 + 0.083);
          if (high) k.solid(tileColor, 2.24, 0.165, 1.296, x, 2.813, d * 0.5 + 0.515, "shell", 0, 0, 0.145);
        } else k.card(shutter2(), x, y, sign * (d * 0.5 + 0.049), 2.194, 2.031, Math.PI * 0.5 * sign);
      }
      for (let i = 0; i < ends; i++) k.card(shutter2(), (w * 0.5 + 0.048) * sign, y, (i - (ends - 1) * 0.5) * d / ends, 2.17, 1.994, sign > 0 ? 0 : Math.PI);
      if (j === 1 && high && variant !== 1) {
        const span5 = w * (variant === 2 ? 0.662 : 0.835);
        k.solid(cream, span5, 0.17, 1.23, 0, 3.2, sign * (d * 0.5 + 0.548));
        k.solid(slate, span5, 0.074, 0.08, 0, 4.147, sign * (d * 0.5 + 1.065), "steel");
        for (let a = -4; a <= 4; a++) k.solid(slate, 0.06, 0.95, 0.072, span5 * 0.122 * a, 3.689, sign * (d * 0.5 + 1.065), "steel");
      }
    }
  }
}


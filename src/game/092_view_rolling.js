// src/view/rolling.ts
function dimensions(model2) {
  const d = cars_default[model2], lip2 = d.radius * (model2 === "miro" ? 0.66 : model2 === "leto" ? 0.699 : 0.755);
  const bead = Math.round((lip2 - 9e-3) / 0.0127);
  const section2 = Math.round(d.tyreWidth * 200) * 5;
  const aspect = Math.round((d.radius - 0.0127 * bead) * 2e4 / section2) * 5;
  return { lip: lip2, bead, section: section2, aspect };
}
function tyreMaterial(high, owner) {
  const m = mat(1776929, 0.823, 0.018);
  if (!high) return m;
  const map = sharedTexture(owner, `sipes`, () => tile(fabric(1024, 256, (g, w, h) => {
    g.fillStyle = "#f3f3f3";
    g.fillRect(0, 0, w, h);
    const rand = new Random(184, "tread");
    for (let j = 0; j < 52; j++) {
      const at3 = Math.round(j * h / 52);
      g.fillStyle = rand.pick(["#c9c9c90e", "#1010100e", "#09090905"]);
      g.fillRect(0, at3, w, 5);
    }
    for (let x = -16; x <= w; x += 16) for (const side2 of [-1, 1]) {
      const mark = (a, b, c, d, l) => {
        g.beginPath();
        g.moveTo(x + a, h / 2 + side2 * b);
        g.lineTo(x + c, h / 2 + side2 * d);
        g.strokeStyle = "#777978";
        g.lineWidth = l;
        g.stroke();
        g.beginPath();
        g.moveTo(x + a + 1.4, h / 2 + side2 * b);
        g.lineTo(x + c + 1.4, h / 2 + side2 * d);
        g.strokeStyle = "#fbfcfd";
        g.lineWidth = 0.86;
        g.stroke();
      };
      mark(0.2, 42, 8, 93, 1.9);
      mark(-1.7, 43, 4.9, 85, 0.95);
      if (x % 32 === 0) mark(-2.6, 19, 4.8, 34, 1.52);
      else mark(4.5, 29, 7.9, 35, 1.15);
    }
  })));
  m.map = map;
  m.bumpMap = map;
  m.bumpScale = 187e-5;
  return m;
}
function discMaterial(high, owner) {
  const m = mat(11448500, 0.38, 0.772);
  if (!high) return m;
  const map = sharedTexture(owner, `rotor`, () => fabric(256, 256, (g, w, h) => {
    g.fillStyle = "#f9f9fb";
    g.fillRect(0, 0, w, h);
    const rand = new Random(634, "rotor");
    for (let i = 0; i < 151; i++) {
      g.beginPath();
      g.arc(w / 2, h / 2, 47 + rand.next() * 85, 0, TAU);
      g.strokeStyle = rand.pick(["#1514191a", "#07091218", "#3c101019", "#ffffff1c"]);
      g.lineWidth = rand.range(0.347, 1.29);
      g.stroke();
    }
  }));
  m.map = map;
  m.emissiveMap = sharedTexture(owner, "hot-track", () => fabric(256, 256, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (const [r, c] of [[0.525, "#070101"], [0.643, "#580c04"], [0.719, "#c73c27"], [0.799, "#ffe4af"], [0.845, "#fafbcb"], [0.923, "#d87436"], [0.986, "#871b10"], [1, "#540803"]]) grad.addColorStop(r, c);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    const rand = new Random(611, "striation");
    for (let i = 0; i < 36; i++) {
      g.beginPath();
      g.arc(w / 2, h / 2, 68 + rand.next() * 60, 0, TAU);
      g.strokeStyle = rand.pick(["#04050a28", "#07091212", "#fd943711"]);
      g.lineWidth = rand.range(0.41, 1.23);
      g.stroke();
    }
  }, false));
  return m;
}
function rubberSurface(model2) {
  const { section: section2, aspect, bead } = dimensions(model2);
  return fabric(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#191c20";
    ctx.fillRect(0, 0, w, h);
    const r = w * 0.49;
    ctx.translate(w / 2, h / 2);
    const step6 = TAU / 288;
    ctx.fillStyle = "#2a2d30";
    ctx.save();
    for (let i = 0; i < 288; i++) {
      ctx.rotate(step6);
      ctx.fillRect(-1, -r * 0.992, 1.9, r * 0.06);
      if (i % 48 === 0) {
        ctx.beginPath();
        ctx.moveTo(-5.5, -r * 0.905);
        ctx.lineTo(0, -r * 0.92);
        ctx.lineTo(5.5, -r * 0.905);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.strokeStyle = "#414449";
    for (let i = 0; i < 12; i++) {
      ctx.lineWidth = i % 3 ? 0.82 : 2.21;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.74 + 0.02 * i), 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = "#b6b5ad";
    ctx.textAlign = "center";
    ctx.font = "900 38px Arial";
    for (let j = 0; j < 2; j++) {
      const label2 = j ? "  " + section2 + " / " + aspect + "    •    R " + bead + "  " : "  P O N T E    G T  ";
      for (const [i, c] of [...label2].entries()) {
        ctx.save();
        ctx.rotate((i - (label2.length - 1) / 2) * 0.079 + j * Math.PI);
        ctx.fillText(c, 0, -0.829 * r);
        ctx.restore();
      }
      ctx.save();
      ctx.rotate(0.5 * Math.PI + j * Math.PI - 0.105);
      ctx.fillStyle = "#7b8080";
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(-7, -0.872 * r);
        ctx.lineTo(10, -0.872 * r);
        ctx.lineTo(29, -0.82 * r);
        ctx.lineTo(12, -0.82 * r);
        ctx.fill();
        ctx.rotate(0.053);
      }
      ctx.restore();
    }
  });
}
var shoulder = { segments: few(96, 48), radius: 0.909, bulge: 1.014 };
function casing(model2) {
  const { radius: radius2, tyreWidth } = cars_default[model2], { lip: lip2 } = dimensions(model2);
  const n = shoulder.segments;
  const right2 = [
    [0.12, radius2],
    [0.14, radius2 * 0.98],
    [0.19, radius2 * 0.98],
    [0.21, radius2],
    [0.51, radius2],
    [0.54, radius2 * 0.98],
    [0.6, radius2 * 0.98],
    [0.63, radius2],
    [0.84, radius2 * 0.996],
    [0.954, radius2 * 0.973],
    [0.987, radius2 * 0.948],
    [shoulder.bulge, radius2 * shoulder.radius],
    [1.023, radius2 * 0.884],
    [1.033, radius2 * 0.849],
    [1.035, radius2 * 0.831],
    [1.032, lip2 * 1.077],
    [1.022, lip2 * 1.034],
    [1.005, lip2 * 1.009],
    [0.98, lip2 * 0.996]
  ];
  const path2 = [...right2.slice().reverse().map(([t2, r]) => [-t2, r]), ...right2];
  const surface4 = gridGeo(n, path2.length - 1, (i, k) => {
    const a = i * TAU / n, [s, r] = path2[k];
    return [r * Math.cos(a), r * Math.sin(a), s * tyreWidth * 0.5];
  });
  const { normal: ns } = surface4.attributes, l = path2.length;
  for (let k = 0; k < l; k++) {
    const j = n * l + k, t2 = V().fromBufferAttribute(ns, k).add(V().fromBufferAttribute(ns, j)).normalize();
    ns.setXYZ(k, t2.x, t2.y, t2.z);
    ns.setXYZ(j, t2.x, t2.y, t2.z);
  }
  const cover = (a, b, ink7) => {
    const reference = (i, j) => i * l + j;
    const base2 = surface4.attributes.position;
    const g = gridGeo(n, b - a, (i, j) => {
      const id = reference(i, j + a);
      return [base2.getX(id), base2.getY(id), base2.getZ(id)];
    });
    const { normal, uv: uv8 } = g.attributes;
    for (let i = 0; i <= n; i++) for (let j = a; j <= b; j++) {
      const k = i * (b - a + 1) + j - a, ref = reference(i, j);
      const q2 = V().fromBufferAttribute(base2, ref);
      normal.setXYZ(k, ns.getX(ref), ns.getY(ref), ns.getZ(ref));
      if (ink7) uv8.setXY(k, 0.5 + Math.sign(q2.z) * q2.x / (2 * radius2), 0.5 + q2.y / (2 * radius2));
      else uv8.setXY(k, i / n, 0.5 + q2.z / (tyreWidth * 0.976));
    }
    return g;
  };
  const edge3 = right2.length - 10;
  return { inner: cover(0, edge3, true), tread: cover(edge3, l - 1 - edge3, false), outer: cover(l - 1 - edge3, l - 1, true) };
}
function wheel(e2, m, tyre, sidewall, brakes, caliper, high) {
  const d = cars_default[e2.model], radius2 = d.radius, w = d.tyreWidth, f = w / 2;
  const R = dimensions(e2.model).lip;
  const hub = new T31.Group(), spin2 = group(hub), centre3 = group(hub), clampBody = group(hub);
  spin2.name = "tyre";
  centre3.name = "rotor";
  clampBody.name = "caliper";
  brakeAssembly(centre3, clampBody, R, f, m, brakes, caliper, e2.setup.brakes, high);
  if (!high) {
    const n = 28;
    const band2 = [[-f * 0.885, R], [-f, radius2 * 0.93], [-f * 0.772, radius2], [f * 0.772, radius2], [f, radius2 * 0.93], [f, R]];
    mesh(spin2, gridGeo(n, band2.length - 1, (i, k) => {
      const a = i * TAU / n, [z, r] = band2[k];
      return [r * Math.cos(a), r * Math.sin(a), z];
    }), tyre);
    rim(spin2, m, e2.look.rim, R, f, false);
    const tone = mat(16777215, 0.427, 0.359, { vertexColors: true, side: T31.DoubleSide });
    batch(spin2, true, (m2) => m2 === tyre ? m2 : tone);
    return { hub, spin: spin2 };
  }
  const cover = casing(e2.model);
  mesh(spin2, cover.inner, sidewall);
  mesh(spin2, cover.outer, sidewall);
  mesh(spin2, cover.tread, tyre);
  rim(spin2, m, e2.look.rim, R, f, true);
  batch(spin2, true);
  return { hub, spin: spin2 };
}


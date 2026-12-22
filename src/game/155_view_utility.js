// src/view/utility.ts
const T66=__webgpu;
var glass4 = 2110533;
var black3 = 1515816;
function paintTools(k) {
  if (k.shapes.has("panel-van")) return;
  const body = new T66.Shape();
  body.moveTo(-2.644, 0.427);
  for (const x of [-1.692, 1.692]) {
    body.lineTo(x - 0.458, 0.427);
    body.absarc(x, 0.427, 0.458, Math.PI, 0, true);
  }
  body.lineTo(2.628, 0.427);
  body.quadraticCurveTo(2.681, 0.615, 2.649, 0.982);
  body.lineTo(2.526, 1.144);
  body.lineTo(2.165, 1.299);
  body.lineTo(1.535, 2.105);
  body.quadraticCurveTo(1.44, 2.203, 1.105, 2.202);
  body.lineTo(-2.431, 2.202);
  body.quadraticCurveTo(-2.638, 2.184, -2.646, 2.064);
  body.closePath();
  const panel5 = new T66.ExtrudeGeometry(body, { depth: 2.019, bevelThickness: 0.046, bevelSize: 0.05, bevelSegments: k.fast ? 1 : 3, curveSegments: k.fast ? 6 : 12 });
  k.shapes.set("panel-van", panel5.translate(0, 0, -1.0095));
  const window2 = new T66.Shape();
  window2.moveTo(0.721, 1.203);
  window2.lineTo(0.721, 2.02);
  window2.lineTo(1.403, 2.02);
  window2.quadraticCurveTo(1.459, 2.02, 1.547, 1.908);
  window2.lineTo(2.042, 1.249);
  window2.lineTo(1.993, 1.203);
  window2.closePath();
  const vent2 = new T66.ExtrudeGeometry(window2, { depth: 0.016, bevelThickness: 6e-3, bevelSize: 0.018, bevelSegments: 1, curveSegments: 4 });
  k.shapes.set("cab", vent2.translate(0, 0, -8e-3));
  const profile2 = [
    new T66.Vector2(0.176, -0.139),
    new T66.Vector2(0.348, -0.139),
    new T66.Vector2(0.395, -0.097),
    new T66.Vector2(0.395, 0.104),
    new T66.Vector2(0.357, 0.137),
    new T66.Vector2(0.175, 0.137)
  ];
  k.shapes.set("haul", new T66.LatheGeometry(profile2, k.fast ? 12 : 22).rotateX(Math.PI / 2));
  k.common("vanRoundel", 512, 146, (ctx, w, h) => {
    ctx.fillStyle = "#e9e6d9";
    ctx.fillRect(0, 0, w, h);
    clubText(ctx, w, h, "#152638", "CALA SERA");
  });
  k.common("loads", 384, 84, (ctx, w, h) => {
    ctx.fillStyle = "#d73916";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffc639";
    for (let i = 0; i < 4; i++) {
      const x = i * w / 3;
      ctx.beginPath();
      ctx.moveTo(x - 86, h);
      ctx.lineTo(x - 24, h);
      ctx.lineTo(x + 64, 0);
      ctx.lineTo(x - 2, 0);
      ctx.fill();
    }
  });
  const contact = fabric(128, 128, (g, w, h) => {
    const a = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    a.addColorStop(0, "rgba(0,0,0,.89)");
    a.addColorStop(0.541, "rgba(0,0,0,.69)");
    a.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = a;
    g.fillRect(0, 0, w, h);
  });
  k.materials.set("shade", unlit(1054752, { map: contact, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -1 }));
}
var flat2 = new T66.Quaternion().setFromAxisAngle(new T66.Vector3(1, 0, 0), -Math.PI / 2);
function shade(k, x, z, w, h, y = 0.027) {
  k.unit("panel", 16777215, x, y, z, w, h, 1, "shade", flat2, false);
}
function serviceVan(k, tint2) {
  paintTools(k);
  const marine2 = tint2 === chalk;
  k.unit("panel-van", tint2, 0, 0, 0, 1, 1, 1);
  k.solid(black3, 5.282, 0.124, 1.242, 0, 0.353, 0);
  shade(k, 0, 0, 6.498, 3.474);
  k.solid(glass4, 0.063, 0.937, 1.966, 1.891, 1.746, 0, "glass", 0, 0.662);
  k.solid(black3, 0.082, 0.052, 1.991, 2.185, 1.365, 0);
  k.solid(black3, 0.069, 0.571, 1.276, 2.708, 0.764, 0);
  k.solid(slate, 0.193, 0.277, 2.105, 2.665, 0.51, 0);
  k.solid(slate, 0.181, 0.243, 2.013, -2.673, 0.507, 0);
  k.solid(black3, 0.063, 0.057, 1.945, 1.604, 2.086, 0, "shell", 0, 0.612);
  k.solid(black3, 0.052, 1.535, 0.021, -2.695, 1.395, 0);
  for (let i = 0; i < 4; i++) k.solid(steel, 0.031, 0.038, 1.222, 2.748, 0.613 + i * 0.106, 0, "steel");
  k.solid(chalk, 0.047, 0.146, 0.456, 2.777, 0.618, 0);
  k.solid(ochre, 0.058, 0.117, 0.488, -2.709, 0.655, 0.043);
  for (const s of [-1, 1]) {
    const side2 = s * 1.064;
    k.unit("cab", glass4, 0, 0, side2, 1, 1, 1, "glass");
    k.solid(slate, 0.033, 0.993, 0.031, 1.597, 1.629, side2, "shell", 0, 0.716);
    k.solid(black3, 0.032, 0.043, 0.714, 2.128, 1.432, s * 0.478, "shell", -0.092, 0.619);
    k.solid(marine2 ? signal : blue, 4.943, 0.214, 0.027, -0.061, 1.034, side2);
    k.solid(steel, 0.027, 1.679, 0.019, 0.599, 1.335, side2);
    k.solid(black3, 0.209, 0.059, 0.043, 0.873, 1.175, 1.011 * side2);
    k.solid(steel, 2.808, 0.021, 0.027, -1.032, 1.962, side2);
    k.card("vanRoundel", -0.858, 1.586, s * 1.084, 1.922, 0.465, s * Math.PI / 2);
    k.beam(slate, [1.783, 1.213, side2], [1.922, 1.39, side2 * 1.147], 0.073);
    k.solid(slate, 0.099, 0.229, 0.168, 1.894, 1.382, side2 * 1.142);
    k.solid(black3, 0.033, 1.431, 0.028, -2.417, 1.279, side2);
    k.solid(steel, 0.056, 0.23, 0.033, -2.571, 1.706, side2);
    k.solid(black3, 0.071, 0.052, 0.222, -2.715, 1.131, 0.202 * s);
    k.solid(glass4, 0.036, 0.623, 0.854, -2.689, 1.623, 0.469 * s, "glass");
    k.solid(steel, 0.042, 0.047, 0.857, -2.701, 1.966, 0.469 * s);
    k.solid(15478806, 0.074, 0.544, 0.154, -2.692, 0.883, 0.91 * s, "light");
    k.solid(chalk, 0.075, 0.115, 0.147, -2.699, 0.904, 0.91 * s, "light");
    k.solid(cream, 0.083, 0.187, 0.394, 2.681, 0.957, s * 0.802, "light");
    k.solid(16757296, 0.074, 0.127, 0.099, 2.666, 0.915, s * 0.979, "light");
    k.card("loads", -2.716, 0.87, 0.364 * s, 0.659, 0.146, Math.PI);
    for (const f of [-1, 1]) {
      const x = f * 1.692;
      k.beam(black3, [x, 0.432, s * 0.61], [x, 0.432, s * 0.803], 0.789, 0.789, "shell", true);
      k.unit("haul", tire, x, 0.394, s * 0.931, 1, 1, 1);
      k.beam(steel, [x, 0.394, s * 0.92], [x, 0.394, s * 1.074], 0.411, 0.411, "steel", true);
      k.beam(slate, [x, 0.394, s * 1.074], [x, 0.394, s * 1.103], 0.156, 0.156, "steel", true);
      shade(k, x, s * 0.93, 1.17, 0.825, 0.043);
      if (!k.fast) for (let i = 0; i < 7; i++) {
        const a = i * TAU / 7, px2 = x + 0.143 * Math.cos(a), py = 0.394 + 0.143 * Math.sin(a);
        k.unit("stone", black3, px2, py, s * 1.077, 0.069, 0.069, 0.021, "shell", void 0, false);
      }
    }
    k.solid(slate, 3.692, 0.081, 0.068, -0.616, 2.284, side2 * 0.686, "steel");
    k.solid(ochre, 0.169, 0.132, 0.28, 1.022, 2.355, s * 0.372, "light");
  }
  for (let i = -1; i < 3; i++) k.solid(steel, 0.062, 0.043, 1.816, i * 0.982 - 1.353, 2.343, 0, "steel");
  k.solid(black3, 0.191, 0.071, 1.134, 1.022, 2.291, 0);
}
function forkTruck(k) {
  paintTools(k);
  shade(k, 0, 0, 4.367, 3.298);
  k.solid(black3, 3.281, 0.561, 1.732, 0, 0.56, 0);
  k.solid(ochre, 3.095, 0.662, 2.049, -0.111, 1.102, 0);
  k.solid(15706935, 0.491, 0.726, 2.24, -1.448, 0.92, 0);
  k.solid(black3, 2.108, 0.134, 2.041, 0.311, 1.425, 0);
  k.solid(3429986, 1.832, 1.279, 1.81, 0.312, 2.083, 0, "glass");
  k.solid(15909473, 2.128, 0.133, 2.066, 0.31, 2.736, 0);
  for (const s of [-1, 1]) {
    k.solid(slate, 0.091, 1.329, 0.096, -0.627, 2.097, 0.918 * s);
    k.solid(slate, 0.074, 1.336, 0.089, 1.245, 2.082, 0.919 * s);
    k.solid(black3, 2.062, 0.064, 0.082, 0.242, 2.038, s * 0.907);
    k.pole(slate, 0.08, 1.73, 1.145, 2.396, 0.887 * s);
    k.solid(slate, 0.299, 3.112, 0.27, 1.749, 1.838, s * 0.743);
    k.solid(steel, 0.113, 2.963, 0.176, 1.922, 1.799, s * 0.744, "steel");
    k.solid(steel, 1.845, 0.145, 0.259, 2.821, 0.204, s * 0.717, "steel", 0, 0, 0);
    k.card("loads", -1.701, 1.095, s * 0.563, 0.869, 0.286, Math.PI);
    k.solid(15612193, 0.057, 0.168, 0.206, -1.717, 0.773, s * 0.883, "light");
    for (const f of [-1, 1]) {
      const x = f * 1.087, z = s * 1.076;
      k.unit("haul", tire, x, 0.424, z, 1.071, 1.071, 1.631);
      k.beam(ochre, [x, 0.424, s * 1.219], [x, 0.424, s * 1.317], 0.496, 0.496, "shell", true);
      k.beam(steel, [x, 0.424, s * 1.31], [x, 0.424, s * 1.342], 0.23, 0.23, "steel", true);
      shade(k, x, z, 1.372, 0.969);
    }
  }
  k.solid(slate, 0.209, 0.151, 1.871, 1.743, 3.347, 0);
  k.solid(steel, 0.197, 0.447, 1.892, 1.905, 0.684, 0, "steel");
  k.solid(ochre, 0.164, 0.147, 0.804, -0.272, 2.884, 0, "light");
}


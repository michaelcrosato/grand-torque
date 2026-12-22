// src/view/parking.ts
function parking(root, interior, e2, m) {
  const [x, y] = cars_default[e2.model].cockpit, pos = brakeMount(x, y);
  const post = group(interior, pos.x, pos.y, pos.z);
  const lever = group(root, pos.x, pos.y, pos.z);
  const pin2 = group(root, pos.x, pos.y, pos.z);
  const classic = e2.model === "miro";
  const dyed = mat(classic ? 6301976 : 2170402, 0.58, 0.012);
  const accent2 = classic ? m.chrome : m.red;
  const arch = mat(4474442, 0.411, 0.372);
  const selector2 = consoleBase(x, y);
  const bezel = group(interior, selector2.x, selector2.y, selector2.z);
  box(bezel, m.trim, 0.149, 0.126, 0.124, 0, -0.061, 0, 0.013);
  box(bezel, arch, 0.153, 0.012, 0.126, 0, -0.101, 0, 6e-3);
  box(bezel, m.chrome, 0.148, 2e-3, 0.121, 0, -8e-3, 0, 1e-3);
  box(bezel, m.dark, 0.145, 0.012, 0.119, 0, -42e-4, 0, 4e-3);
  for (const side2 of [-1, 1]) {
    box(post, arch, 0.08, 0.138, 0.011, 5e-3, -0.06, side2 * 0.014, 5e-3);
    cyl(post, arch, 0.026, 0.011, 0, 0, side2 * 0.014, "z", 24);
    cyl(post, m.chrome, 0.012, 7e-3, 0, 0, side2 * 0.022, "z", 16);
    cyl(post, m.trim, 65e-4, 3e-3, 0, 0, side2 * 0.026, "z", 6);
  }
  box(post, m.trim, 0.094, 0.021, 0.04, 5e-3, -0.118, 0, 7e-3);
  cyl(lever, m.trim, 0.0237, 0.016, 0, 0, 0, "z", 28);
  cyl(lever, arch, 7e-3, 0.077, 0.046, 0, 0, "x", 20, 0.0103);
  cyl(lever, m.chrome, 8e-3, 0.055, 0.107, 0, 0, "x", 20);
  box(lever, m.trim, 0.106, 0.013, 0.014, 0.065, -6e-3, 0, 5e-3);
  const profile2 = [
    [0.11, 9e-3],
    [0.118, 0.012],
    [0.128, 0.016],
    [0.137, 0.018],
    [0.151, 0.0175],
    [brakeGrip, 0.0171],
    [0.228, 0.0169],
    [0.249, 0.0176],
    [0.256, 0.0168],
    [0.26, 0.012]
  ];
  for (let j = 1; j < profile2.length; j++) {
    const [a, r] = profile2[j - 1], [b, s] = profile2[j];
    cyl(lever, dyed, s, b - a, (a + b) * 0.5, 0, 0, "x", 28, r, true);
  }
  for (const at3 of [0.12, 0.122, 0.258]) ring(lever, m.chrome, 0.013, 13e-4, at3, 0, 0, "x", 28);
  for (const at3 of [0.136, 0.246]) ring(lever, accent2, 0.0176, 94e-5, at3, 0, 0, "x", 28);
  for (const side2 of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      const a = 0.139 + j * 747e-5;
      rod(lever, classic ? m.trim : m.red, [a, 0.0112, side2 * 0.013], [a + 5e-3, 0.0124, side2 * 0.0118], 8e-4, 8e-4, 5);
    }
  }
  cyl(lever, m.trim, 0.012, 5e-3, 0.2605, 0, 0, "x", 24);
  ring(lever, m.chrome, 94e-4, 11e-4, 0.263, 0, 0, "x", 24);
  cyl(pin2, arch, 79e-4, 0.024, 0.264, 0, 0, "x", 24);
  cyl(pin2, m.chrome, 77e-4, 3e-3, 0.276, 0, 0, "x", 25, 8e-3);
  ring(pin2, m.trim, 5e-3, 65e-5, 0.2774, 0, 0, "x", 24);
  batch(pin2);
  batch(lever);
  return { lever, pin: pin2 };
}
function brakeSymbol(g, x, y, r) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.beginPath();
  g.arc(0, 0, 1, 0, TAU);
  g.fillStyle = "#d73016";
  g.fill();
  g.strokeStyle = "#fff7e8";
  g.lineWidth = 0.18;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.stroke();
  for (const center of [0, Math.PI]) {
    g.beginPath();
    g.arc(0, 0, 1.4, center - 0.74, center + 0.74);
    g.stroke();
  }
  g.lineWidth = 0.244;
  g.beginPath();
  g.moveTo(-0.245, 0.541);
  g.lineTo(-0.245, -0.511);
  g.lineTo(0.049, -0.511);
  g.bezierCurveTo(0.45, -0.511, 0.45, 0.117, 0.049, 0.117);
  g.lineTo(-0.245, 0.117);
  g.stroke();
  g.restore();
}


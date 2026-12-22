// src/view/shifter.ts
const T40=__webgpu;
var height2 = 0.081;
var thick = 36e-4;
var rodSize = 425e-5;
var slot2 = 565e-5;
function hole(n) {
  const lanes = [-1, 1, 3, ...n > 4 ? [5] : []].map((k) => height2 * Math.tan(gearSlot(k).x));
  const half2 = (side2) => {
    const points = [];
    if (side2 > 0) points.push([slot2, lanes[0] - slot2]);
    for (const [index2, z] of lanes.entries()) {
      if (side2 > 0 && !index2) continue;
      points.push([slot2 * side2, z - slot2]);
      const end2 = index2 ? 0.0177 : 0.0175;
      for (let i = 0; i <= 16; i++) {
        const t2 = i * Math.PI / 16;
        points.push([(end2 + slot2 * Math.sin(t2)) * side2, z - slot2 * Math.cos(t2)]);
      }
      points.push([slot2 * side2, z + slot2]);
    }
    return points;
  };
  return [...half2(1), ...half2(-1).reverse()];
}
function extrude(outline2, amount) {
  const g = new T40.ExtrudeGeometry(outline2, { depth: amount, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  return g;
}
function gated(n) {
  const p = hole(n);
  const frame2 = new T40.Shape();
  frame2.moveTo(-0.041, 0.044);
  frame2.lineTo(0.041, 0.044);
  frame2.quadraticCurveTo(0.051, 0.044, 0.051, 0.034);
  frame2.lineTo(0.051, -0.034);
  frame2.quadraticCurveTo(0.051, -0.044, 0.041, -0.044);
  frame2.lineTo(-0.041, -0.044);
  frame2.quadraticCurveTo(-0.051, -0.044, -0.051, -0.034);
  frame2.lineTo(-0.051, 0.034);
  frame2.quadraticCurveTo(-0.051, 0.044, -0.041, 0.044);
  const channel2 = new T40.Path();
  for (const [i, [x, z]] of p.entries()) {
    if (i === 0) channel2.moveTo(x, -z);
    else channel2.lineTo(x, -z);
  }
  channel2.closePath();
  frame2.holes.push(channel2);
  return extrude(frame2, thick);
}
var sides = few(68, 34);
var rows = few(38, 26);
var heel2 = 67e-4;
var neck = 0.079;
var azimuth = Array.from({ length: sides + 1 }, (_, i) => [Math.cos(TAU * i / sides), Math.sin(TAU * i / sides)]);
var Bellows = class {
  geo = gridGeo(sides, rows, () => [0, 0, 0], true);
  slope = V(999);
  constructor() {
    for (const name2 of ["position", "normal"]) this.geo.attributes[name2].setUsage(T40.DynamicDrawUsage);
    this.set(new T40.Quaternion());
  }
  set(q2) {
    const dir3 = V(0, 1, 0).applyQuaternion(q2);
    if (dir3.distanceToSquared(this.slope) < 1e-16) return;
    this.slope.copy(dir3);
    const p = this.geo.attributes.position;
    for (let i = 0; i <= sides; i++) {
      const [x, z] = azimuth[i], a = i * TAU / sides;
      const slack = dir3.x * x + dir3.z * z;
      for (let j = 0; j <= rows; j++) {
        const t2 = j / rows, y = lerp(heel2, neck, t2), u = (y - heel2) / dir3.y;
        const shape = Math.sin(Math.PI * t2);
        const phase = t2 * 16.9 + 0.572 * Math.sin(4 * a + 1.3 * t2) + 0.38 * Math.sin(6 * a - t2) - 0.74 * slack;
        const fold = 52e-4 * Math.sin(phase) + 28e-4 * Math.sin(2 * phase + 0.126) + 22e-4 * Math.cos(5 * a - t2);
        const pleat = shape * (fold * (1 + 0.78 * slack) + 24e-4 * Math.sin(a * 8 + 0.324 * t2));
        const width = lerp(0.053, 0.0134, smooth(-0.09, 1.09, t2)) + 705e-6 * (1 - 2 * t2);
        const fore = width + 0.012 * sq(1 - t2);
        const centre3 = u + t2 * heel2 / dir3.y;
        p.setXYZ(i * (rows + 1) + j, x * (fore + pleat) + centre3 * dir3.x, y, z * (width + pleat) + centre3 * dir3.z);
      }
    }
    p.needsUpdate = true;
    const g = this.geo;
    g.computeVertexNormals();
    const normal = g.attributes.normal;
    for (let j = 0; j <= rows; j++) {
      const k = sides * (rows + 1) + j;
      const a = V().fromBufferAttribute(normal, j).add(V().fromBufferAttribute(normal, k)).normalize();
      normal.setXYZ(j, a.x, a.y, a.z);
      normal.setXYZ(k, a.x, a.y, a.z);
    }
    g.computeBoundingSphere();
  }
};
function chart2(n) {
  const values = [-1, ...Array.from({ length: n }, (_, i) => i + 1)];
  const low = gearSlot(-1).x, high = gearSlot(n).x;
  return values.map((gear) => {
    const { x, z } = gearSlot(gear);
    return { gear, x: 208 + (x - (low + high) * 0.5) * 506, top: z < 0 };
  });
}
function shiftMap(n, brushed) {
  return fabric(416, 416, (g, w, h) => {
    const classic = n === 4;
    const shade2 = classic && !brushed ? "#291916" : "#111820";
    const ink7 = classic ? "#fff5cf" : "#f4f6ee";
    g.fillStyle = shade2;
    g.fillRect(0, 0, w, h);
    g.lineCap = "round";
    g.lineWidth = 3;
    g.strokeStyle = classic ? "#ad8664" : "#acb8c4";
    g.beginPath();
    g.arc(208, 208, 195, 0, TAU);
    g.stroke();
    g.font = "bold 53px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const layout = chart2(n);
    g.strokeStyle = ink7;
    g.lineWidth = 11;
    g.beginPath();
    for (const { gear, x, top: top3 } of layout) {
      g.fillStyle = gear < 0 ? "#f97352" : ink7;
      g.fillText(gear < 0 ? "R" : String(gear), x, top3 ? 119 : 303);
      g.moveTo(x, 208);
      g.lineTo(x, top3 ? 159 : 262);
    }
    g.moveTo(layout[0].x, 208);
    g.lineTo(layout.at(-1).x, 208);
    g.stroke();
  });
}
function sleeve(knob, m, n, sports) {
  const polished = mat(11843767, 0.233, 0.669);
  const trim4 = mat(n === 4 ? 11168568 : 3159611, n === 4 ? 0.326 : 0.553, 0.133);
  const body = sports ? mat(11842729, 0.319, 0.548) : trim4;
  const inset = mat(1579548, 0.37, 0.05);
  const form2 = [
    [0.011, 0.11],
    [0.014, 0.112],
    [0.021, 0.116],
    [0.026, 0.12],
    [0.031, 0.125],
    [0.035, 0.134],
    [0.038, 0.146],
    [0.0382, 0.154],
    [0.0379, 0.16],
    [0.0363, 0.168],
    [0.0338, 0.175],
    [0.0309, 0.18],
    [0.028, 0.183],
    [0.027, 0.184],
    [0.013, 0.184]
  ];
  mesh(knob, new T40.LatheGeometry(form2.map(([r, y]) => new T40.Vector2(r, y)), 48), body);
  const waist = sports ? 0.0138 : 0.0147;
  cyl(knob, m.chrome, waist, 0.019, 0, 0.1105, 0, "y", 32);
  for (const y of [0.104, 0.108, 0.112]) ring(knob, inset, waist, 7e-4, 0, y, 0, "y", 32);
  ring(knob, sports ? m.trim : m.chrome, 0.0375, 11e-4, 0, 0.162, 0, "y", 40);
  ring(knob, sports ? m.red : m.trim, 0.0375, 1e-3, 0, 0.1642, 0, "y", 40);
  if (sports) {
    ring(knob, m.chrome, 0.034, 1e-3, 0, 0.131, 0, "y", 40);
    ring(knob, m.red, 0.035, 1e-3, 0, 0.133, 0, "y", 40);
  }
  cyl(knob, polished, 0.0274, 5e-3, 0, 0.184, 0, "y", 48);
  ring(knob, m.chrome, 0.0271, 14e-4, 0, 0.185, 0, "y", 48);
  const ink7 = sharedTexture(knob, "selector/" + n + "/" + Number(sports), () => shiftMap(n, sports));
  const cap = mat(16777215, 0.453, 0.113, { map: ink7, emissiveMap: ink7, emissive: 6513507 });
  const badge = mesh(knob, new T40.CircleGeometry(0.0257, 48), cap, 0, 0.18661, 0, false);
  badge.quaternion.setFromRotationMatrix(new T40.Matrix4().makeBasis(V(0, 0, 1), V(1), V(0, 1)));
  batch(knob, true);
}
function stitched() {
  return fabric(1024, 288, (g, w, h) => {
    const noise5 = new Random(721, "console");
    const rgba = g.createImageData(w, h);
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      const gap = Math.abs(i % 256 - 128);
      const light4 = 51 + 17 * (noise5.next() + noise5.next() - 1) - 25 * Math.exp(-gap * gap / 46) + 7 * Math.cos(7.21 * j / h);
      rgba.data.set([light4 - 2, light4 + 1, light4 + 8, 255], 4 * (i + w * j));
    }
    g.putImageData(rgba, 0, 0);
    g.lineCap = "round";
    for (let u = 128; u < w; u += 256) for (const side2 of [-1, 1]) for (let j = -2; j < h; j += 16) {
      const x = u + side2 * 8;
      g.strokeStyle = "#12151a";
      g.lineWidth = 4.7;
      g.beginPath();
      g.moveTo(x, j);
      g.lineTo(x + 0.8 * side2, j + 10);
      g.stroke();
      g.strokeStyle = "#b09181";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, j);
      g.lineTo(x + 0.8 * side2, j + 9);
      g.stroke();
    }
  }, true, false, few("", "gaiter"));
}
function bootCover(parent, m) {
  const boot = new Bellows();
  const grain5 = sharedTexture(parent, "gaiter", stitched);
  const leather = mat(16777215, 0.597, 0.06, { side: T40.DoubleSide, map: grain5, bumpMap: grain5, bumpScale: 36e-5 });
  const seam = mat(1382683, 0.685, 0.013);
  const skirt = mesh(parent, boot.geo, leather, 0, 0, 0, false);
  skirt.userData.live = true;
  const rim3 = (i) => [0.0668 * Math.cos(i), 0.0542 * Math.sin(i)];
  const lip2 = ring(parent, seam, 0.0544, 47e-4, 0, 68e-4, 0, "y", 60);
  lip2.scale.x = 1.226;
  const band2 = ring(parent, m.chrome, 0.0559, 23e-4, 0, 95e-4, 0, "y", 60);
  band2.scale.x = 1.226;
  for (let i = 0; i < 6; i++) {
    const t2 = i * TAU / 6;
    const [x, z] = rim3(t2);
    cyl(parent, m.trim, 25e-4, 3e-3, x * 1.036, 0.0107, z * 1.036, "y", 8);
  }
  return boot;
}
function podium(root, m, n) {
  const low = mat(2369322, 0.425, 0.131);
  const plate3 = mat(13159890, 0.382, 0.591);
  const pin2 = mat(5198680, 0.265, 0.45);
  box(root, m.trim, 0.145, 0.013, 0.119, 0, 8e-3, 0, 6e-3);
  const wall = height2 - thick * 0.5 - 0.014;
  for (const side2 of [-1, 1]) {
    box(root, low, 0.023, wall, 0.103, 0.046 * side2, 0.0137 + wall / 2, 0, 6e-3);
    box(root, low, 0.081, wall, 0.013, 0, 0.0137 + wall / 2, 0.045 * side2, 5e-3);
    box(root, m.chrome, 4e-3, 5e-3, 0.086, 0.051 * side2, height2 - 2e-3, 0, 2e-3);
    for (const sign of [-1, 1]) {
      cyl(root, pin2, 44e-4, 2e-3, 0.039 * side2, height2 + 2e-3, 0.033 * sign, "y", 16);
      box(root, m.dark, 54e-4, 8e-4, 12e-4, 0.039 * side2, height2 + 3e-3, 0.033 * sign, 2e-4).rotation.y = 0.73 * sign;
    }
  }
  mesh(root, gated(n), plate3, 0, height2 - thick * 0.5, 0, false);
}
function selector(root, interior, e2, m) {
  const d = cars_default[e2.model], n = d.ratios.length;
  const [x, y] = d.cockpit, pos = consoleBase(x, y), kit = e2.setup.gears;
  const base2 = group(interior, pos.x, pos.y, pos.z);
  const lever = group(root, pos.x, pos.y, pos.z);
  const steel6 = mat(11056060, 0.256, 0.592);
  let boot;
  if (kit) podium(base2, m, n);
  else {
    boot = bootCover(base2, m);
    cyl(lever, steel6, 0.0168, 0.021, 0, 0.083, 0, "y", 36);
    ring(lever, m.trim, 0.0169, 17e-4, 0, 0.0865, 0, "y", 32);
  }
  cyl(lever, steel6, kit ? rodSize : 96e-4, 0.126, 0, 0.063, 0, "y", 24);
  sleeve(lever, m, n, kit);
  return { lever, boot };
}


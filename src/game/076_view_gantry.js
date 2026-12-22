// src/view/gantry.ts
const T16=__webgpu;
var yellow = 15309096;
var gold = 13074204;
var pale = 16761937;
var blueEdge = 3176879;
var marine = 1460599;
var enamel = 2189466;
var ink4 = 1583410;
var metal = 5529444;
var black2 = 2107184;
var light = 15195079;
var half = 2.106;
var heel = 0.216;
var foot = half - 0.238;
var showroom = { x: 4.82, z: -0.9, parked: 9.68 };
var liftHeight = (time) => lerp(0.347, 1.055, smooth(0.12, 3.29, time));
var droop = -0.038;
function pickup(id) {
  const d = cars_default[id], mid2 = (d.axles[0] + d.axles[1]) * 0.5;
  const offset = d.base * (1 - d.front) - d.axles[0];
  const x = d.base * 0.5 - d.radius - 0.243, z = d.width * 0.455;
  const length7 = Math.hypot(x - heel, z - foot);
  return { x, z, length: length7, mid: mid2, offset, root: offset + mid2, top: 0.099 };
}
function column2(k, sign) {
  const z = sign * half;
  k.solid(metal, 1.08, 0.056, 0.788, 0, 0.028, z, "steel");
  k.solid(ink4, 0.957, 0.027, 0.682, 0, 0.068, z);
  for (const x of [-0.435, 0.435]) for (const d of [-0.265, 0.265]) {
    k.pole(metal, 0.041, 0.025, x, 0.088, z + d);
    k.pole(steel, 0.026, 0.036, x, 0.101, z + d);
  }
  k.solid(marine, 0.485, 4.091, 0.354, 0, 2.088, z, "steel");
  k.solid(blueEdge, 0.486, 4.072, 0.138, 0.014, 2.1, z - sign * 0.215, "steel");
  k.solid(ink4, 0.368, 3.719, 0.073, 0.011, 2.05, z - sign * 0.267, "steel");
  k.solid(steel, 0.052, 3.8, 0.053, 0, 2.012, z - sign * 0.292, "steel");
  for (const x of [-0.206, 0.206]) {
    k.solid(enamel, 0.084, 4.03, 0.109, x, 2.084, z - sign * 0.284, "steel");
    k.solid(blueEdge, 0.085, 3.823, 0.023, x, 2.12, z - sign * 0.341, "steel");
    k.solid(ink4, 0.032, 3.774, 0.026, x * 0.669, 2.08, z - sign * 0.309, "steel");
    k.solid(enamel, 0.038, 4.026, 0.364, x * 1.235, 2.078, z, "steel");
  }
  k.solid(enamel, 0.52, 0.086, 0.57, 0, 4.168, z - 0.08 * sign, "steel");
  k.solid(marine, 0.526, 0.337, 0.591, 0, 4.344, z - 0.067 * sign, "steel");
  k.solid(steel, 0.478, 0.021, 0.536, 0, 4.527, z - 0.067 * sign, "steel");
  for (let i = 0; i < 19; i++) {
    const y = 0.684 + 0.166 * i;
    k.solid(i % 5 ? metal : ink4, 0.018, 0.019, 0.071, -0.279, y, z + 0.051, "steel");
    k.solid(i % 5 ? steel : cream, 0.013, 8e-3, i % 5 ? 0.068 : 0.128, -0.287, y + 1e-3, z - 0.124, "light");
  }
  for (let i = 0; i < 2; i++) {
    k.pole(ink4, 0.021, 3.93, -0.144 + i * 0.086, 2.062, z + sign * 0.237);
    for (let j = 0; j < 5; j++) k.pole(steel, 0.029, 0.027, -0.144 + i * 0.086, 0.406 + 0.817 * j, z + sign * 0.237);
  }
  k.solid(ink4, 0.147, 0.741, 0.305, -0.316, 1.585, z + 0.032);
  k.solid(4285046, 0.096, 0.837, 0.327, -0.357, 1.566, z + 0.031, "steel");
  k.solid(12039848, 0.04, 0.761, 0.288, -0.401, 1.563, z + 0.031, "steel");
  k.beam(ink4, [-0.416, 1.794, z + 0.031], [-0.469, 1.794, z + 0.031], 0.178, 0.178, "steel", true);
  k.card("pressure", -0.472, 1.794, z + 0.031, 0.166, 0.166, Math.PI, 0, cream);
  for (const [i, c] of [signal, 2930312, ink4].entries()) {
    const y = 1.294 + 0.146 * i, r = i === 0 ? 0.096 : 0.061;
    k.beam(i === 0 ? yellow : ink4, [-0.421, y, z + 0.031], [-0.436, y, z + 0.031], r + 0.041, r + 0.041, "steel", true);
    k.beam(c, [-0.436, y, z + 0.031], [-0.483, y, z + 0.031], r, r, "shell", true);
  }
  for (let i = 0; i < 5; i++) k.solid(ink4, 0.126, 0.013, 0.039, -0.346, 1.38 + 0.051 * i, z - 0.138, "steel");
  k.solid(metal, 0.147, 1.075, 0.074, 0.024, 2.786, z + 0.2 * sign, "steel");
  k.solid(light, 0.095, 0.965, 0.034, 0.025, 2.792, z + 0.243 * sign, "light");
  k.card("stripe", -0.277, 3.406, z + 6e-3, 0.314, 0.349, Math.PI);
  k.card("stripe", -0.277, 0.489, z + 6e-3, 0.314, 0.344, Math.PI);
}
function decorations(k) {
  k.decal("pressure", 128, 128, (g, w, h) => {
    g.fillStyle = "#15202b";
    g.fillRect(0, 0, w, h);
    g.translate(64, 64);
    g.fillStyle = "#edebd9";
    g.beginPath();
    g.arc(0, 0, 59, 0, TAU);
    g.fill();
    for (let i = 0; i < 25; i++) {
      g.save();
      g.rotate((i - 12) * 0.196);
      g.fillStyle = i < 20 ? "#27323a" : "#be2c10";
      g.fillRect(-2, -55, 4, i % 3 ? 9 : 15);
      g.restore();
    }
    g.rotate(0.38);
    g.fillStyle = "#dd4026";
    g.fillRect(-3, -42, 6, 51);
    g.fillStyle = "#162937";
    g.beginPath();
    g.arc(0, 0, 7, 0, TAU);
    g.fill();
  });
  k.decal("rail", 872, 161, (g, w, h) => {
    g.fillStyle = "#153755";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#9eb3be";
    g.lineWidth = 2;
    g.strokeRect(5, 6, w - 10, h - 12);
    clubText(g, w, h, "#ffffea");
  });
  k.decal("stripe", 128, 152, (g, w, h) => {
    g.fillStyle = "#e8a741";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#17242a";
    for (let i = 0; i < 3; i++) {
      const y = i * 51;
      g.beginPath();
      g.moveTo(0, y + 34);
      g.lineTo(64, y);
      g.lineTo(128, y + 34);
      g.lineTo(128, y + 54);
      g.lineTo(64, y + 20);
      g.lineTo(0, y + 54);
      g.fill();
    }
  });
}
function carriage(k) {
  for (const s of [-1, 1]) {
    k.solid(ink4, 0.634, 0.49, 0.127, 0, 0.096, s * (foot - 0.113), "steel");
    k.solid(enamel, 0.671, 0.533, 0.195, 0, 0.099, s * (foot - 0.136), "steel");
    k.solid(blueEdge, 0.7, 0.038, 0.214, 0, 0.362, s * (foot - 0.141), "steel");
    for (const q2 of [-1, 1]) {
      k.solid(blueEdge, 0.093, 0.542, 0.266, q2 * 0.296, 0.104, s * (foot - 0.047), "steel");
      k.pole(steel, 0.061, 0.172, q2 * heel, -0.117, s * foot);
      k.pole(tire, 0.069, 0.021, q2 * heel, -0.074, s * foot);
      for (const y of [-0.036, 0.251]) k.beam(steel, [q2 * 0.327, y, s * (foot - 0.097)], [q2 * 0.36, y, s * (foot - 0.097)], 0.051, 0.051, "steel", true);
    }
  }
  k.commit();
}
function swivel(arm3, extension, pad) {
  const a = new Kit(arm3);
  a.solid(gold, 0.705, 0.123, 0.164, 0.32, -0.153, 0, "steel");
  a.solid(yellow, 0.635, 0.014, 0.171, 0.311, -0.085, 0);
  a.pole(gold, 0.136, 0.148, 0, -0.162, 0);
  a.pole(ink4, 0.082, 0.019, 0, -0.076, 0);
  a.pole(steel, 0.056, 0.029, 0, -0.064, 0);
  for (const s of [-1, 1]) {
    a.solid(pale, 0.604, 0.018, 0.011, 0.329, -0.115, s * 0.085);
    a.solid(ink4, 0.109, 0.042, 0.013, 0.465, -0.159, s * 0.084);
  }
  a.solid(ink4, 0.048, 0.135, 0.181, 0.659, -0.145, 0, "steel");
  a.commit();
  const b = new Kit(extension);
  b.solid(yellow, 1, 0.091, 0.123, 0.5, -0.145, 0, "steel");
  b.solid(pale, 0.994, 0.012, 0.105, 0.499, -0.094, 0, "steel");
  b.commit();
  const m = new Kit(pad);
  m.pole(yellow, 0.092, 0.097, 0, -0.142, 0);
  m.pole(metal, 0.058, 0.134, 0, -0.046, 0);
  for (let i = 0; i < 7; i++) m.pole(steel, 0.052, 8e-3, 0, -0.058 + 0.014 * i, 0);
  m.pole(black2, 0.084, 0.032, 0, 0.058, 0);
  m.pole(tire, 0.073, 0.025, 0, 0.0865, 0, "shell");
  m.pole(steel, 0.068, 0.013, 0, 0.035, 0);
  m.commit();
}
var Lift = class extends T16.Group {
  platform = group(this);
  seats = [];
  fitted;
  constructor(root) {
    super();
    root.add(this);
    this.userData.moves = this.platform.userData.moves = true;
    this.position.set(showroom.x, 0, showroom.z);
    const k = new Kit(this);
    decorations(k);
    for (const sign of [-1, 1]) column2(k, sign);
    k.solid(enamel, 0.363, 0.309, 4.25, 0, 4.329, 0, "steel");
    k.solid(blueEdge, 0.38, 0.026, 4.194, 0, 4.478, 0, "steel");
    k.solid(ink4, 0.373, 0.035, 4.22, 0, 4.163, 0, "steel");
    k.solid(light, 0.288, 0.021, 3.644, 0, 4.144, 0, "light");
    k.card("rail", -0.184, 4.334, 0, 1.372, 0.253, Math.PI);
    for (const s of [-1, 1]) {
      k.solid(marine, 0.409, 0.314, 0.277, 0, 4.323, s * 1.74, "steel");
      k.beam(blueEdge, [0, 4.19, s * 1.512], [0, 3.959, s * 1.952], 0.095, 0.154, "steel");
      for (const d of [-1, 1]) for (const y of [4.256, 4.406]) k.beam(steel, [-0.177, y, s * 1.74 + d * 0.085], [-0.219, y, s * 1.74 + d * 0.085], 0.043, 0.043, "steel", true);
    }
    k.commit();
    carriage(new Kit(this.platform));
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const pivot = group(this.platform, x * heel, 0, z * foot);
      const extension = group(pivot, 0.546), pad = group(pivot);
      for (const o of [pivot, extension, pad]) o.userData.moves = true;
      swivel(pivot, extension, pad);
      this.seats.push({ x, z, pivot, extension, pad });
    }
    this.adjust("sera", liftHeight(0));
  }
  adjust(id, rise2) {
    this.platform.position.y = rise2;
    if (this.fitted === id) return;
    this.fitted = id;
    const p = pickup(id);
    for (const { x, z, pivot, extension, pad } of this.seats) {
      pivot.rotation.y = -Math.atan2(z * (p.z - foot), x * (p.x - heel));
      extension.scale.x = p.length - extension.position.x;
      pad.position.x = p.length;
    }
  }
};


// src/view/cabin.ts
function dial(owner, max11, red, div4, legend, accent2) {
  const texture10 = sharedTexture(owner, [`dial`, max11, red, div4, legend, accent2].join("/"), () => fabric(512, 512, (g, w, h) => {
    g.translate(w / 2, h / 2);
    const bg = g.createRadialGradient(0, 0, 30, 0, 0, 250);
    bg.addColorStop(0, "#0c1014");
    bg.addColorStop(0.87, "#1c2225");
    bg.addColorStop(1, "#070707");
    g.fillStyle = bg;
    g.fillRect(-256, -256, 512, 512);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineCap = "round";
    g.strokeStyle = "#7f8787";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 237, 0, TAU);
    g.stroke();
    const arc = Math.PI * 1.47;
    const dialRed = "#ff6038";
    for (let i = 0; i <= div4 * 5; i++) {
      const k = i / (div4 * 5), a = (k - 0.5) * arc;
      const color5 = k * max11 >= red ? dialRed : "#f5f7ec";
      g.fillStyle = color5;
      g.save();
      g.rotate(a);
      const thick2 = i % 5 === 0;
      const m = thick2 ? 6 : 3;
      g.fillRect(-m * 0.5, -224, m, thick2 ? 31 : 14);
      g.restore();
      if (thick2) {
        g.font = "bold " + (div4 > 12 ? "26" : max11 > 100 ? "32" : "38") + "px Arial";
        g.fillText(String(Math.round(max11 * k)), Math.sin(a) * 161, -Math.cos(a) * 161);
      }
    }
    g.fillStyle = "#d6d6d2";
    g.font = "bold 25px Arial";
    g.fillText(legend, 0, 102);
    g.lineWidth = 4;
    g.strokeStyle = accent2;
    g.beginPath();
    g.arc(0, 0, 231, -(arc + Math.PI) / 2, arc * 0.5 - Math.PI / 2);
    g.stroke();
    if (red < max11) {
      g.strokeStyle = dialRed;
      g.lineWidth = 10;
      g.beginPath();
      g.arc(0, 0, 227, arc * (red / max11 - 0.5) - Math.PI / 2, arc * 0.5 - Math.PI / 2);
      g.stroke();
    }
  }));
  return unlit(16777215, { map: texture10, toneMapped: false });
}
var Cabin = class {
  constructor(body, e2, m, high, top3) {
    this.e = e2;
    this.m = m;
    this.high = high;
    this.top = top3;
    const d = cars_default[e2.model], root = this.root = group(body), pilot = this.pilot = group(root);
    const limbs = this.limbs = group(root);
    const [x, y, z] = d.cockpit, hw = d.width * 0.5;
    const leather = mat(e2.model === "miro" ? 6635565 : 1514529, 0.76, 0.027);
    const canvas = mat(3488830, 0.92, 0);
    const piping2 = mat(e2.model === "leto" ? 11581634 : e2.model === "miro" ? 15918030 : 10233888, 0.72);
    const metal2 = m.trim;
    const driverColor = e2.driver >= 0 ? e2.look.paint : e2.seat > 0 ? e2.color : "#eb4227";
    const suit = mat(1646633, 0.75);
    const glove = mat(14802895, 0.67);
    const decal2 = mat(driverColor, 0.34, 0.28);
    if (!high) {
      const shades = mat(16777215, 0.634, 0.066, { vertexColors: true, side: T42.DoubleSide });
      this.head = driverHelmet(pilot, e2, false, decal2, shades);
      const lower2 = group(root);
      const frame2 = group(lower2);
      for (const side2 of [-1, 1]) {
        box(frame2, leather, 0.17, 0.77, 0.464, x - 0.124, y - 0.366, side2 * Math.abs(z), 0.056).rotation.z = 0.18;
        box(frame2, canvas, 0.16, 0.26, 0.274, x - 0.183, y - 0.031, side2 * Math.abs(z), 0.05);
        rod(lower2, metal2, [x - 0.117, 0.484, side2 * hw * 0.78], [x - 0.48, y + 0.052, side2 * hw * 0.65], 0.021);
        rod(pilot, decal2, [x - 0.104, y - 0.14, z + side2 * 0.117], [x + 0.131, y - 0.42, z + side2 * 0.085], 0.021);
        rod(pilot, suit, [x - 0.051, y - 0.23, z + side2 * 0.14], [x + 0.278, y - 0.274, z + side2 * 0.142], 0.061);
        sphere(pilot, glove, 0.052, 0.05, 0.047, x + 0.292, y - 0.279, z + side2 * 0.134);
      }
      box(lower2, leather, 0.383, 0.219, d.width * 0.785, x + 0.529, y - 0.302, 0, 0.069);
      sphere(pilot, suit, 0.144, 0.244, 0.198, x - 0.025, y - 0.284, z);
      rod(lower2, metal2, [x - 0.48, y + 0.055, -hw * 0.65], [x - 0.48, y + 0.055, hw * 0.65], 0.024);
      ring(lower2, m.trim, 0.177, 0.021, x + 0.308, y - 0.337, z, "x", 15);
      batch(lower2, true, () => shades);
      batch(pilot, false, () => shades);
      return;
    }
    const interior = group(root);
    for (const side2 of [-1, 1]) {
      const seat2 = group(interior, x - 0.155, y - 0.551, Math.abs(z) * side2);
      box(seat2, leather, 0.511, 0.126, 0.463, 0.148, -0.057, 0, 0.062);
      box(seat2, leather, 0.155, 0.637, 0.461, 0, 0.147, 0, 0.07).rotation.z = 0.22;
      box(seat2, canvas, 0.1, 0.388, 0.298, 0.081, 0.19, 0, 0.042).rotation.z = 0.22;
      box(seat2, leather, 0.123, 0.213, 0.25, -0.073, 0.495, 0, 0.054).rotation.z = 0.112;
      for (const r of [-1, 1]) {
        box(seat2, leather, 0.14, 0.417, 0.079, 0.084, 0.192, r * 0.191, 0.038).rotation.z = 0.158;
        box(seat2, m.trim, 0.029, 0.11, 0.027, -0.036, 0.387, r * 0.083, 6e-3);
        if (high) {
          line(seat2, piping2, [[0.181, 0.04, r * 0.191], [0.155, 0.203, r * 0.191], [0.129, 0.366, r * 0.191], [0.112, 0.396, r * 0.191], [0.071, 0.403, r * 0.191]], 35e-4);
          for (let k = 0; k < 6; k++) box(seat2, canvas, 6e-3, 0.025, 0.111, 0.161 - k * 0.011, 0.055 + k * 0.046, r * 0.062, 2e-3);
        }
      }
      const sill = hw * (e2.model === "vela" ? 0.795 : 0.823) * side2;
      const back = Math.max(x - 0.641, d.axles[1] + d.radius + 0.084);
      const toe = Math.min(x + 1.009, d.axles[0] - d.radius - 0.084);
      box(interior, leather, toe - back, 0.337, 0.062, (toe + back) * 0.5, y - 0.39, sill, 0.027);
      box(interior, m.trim, 0.76, 0.033, 0.075, x + 0.13, y - 0.263, sill - side2 * 0.024, 0.016);
      box(interior, m.chrome, 0.164, 0.021, 0.058, x + 0.338, y - 0.262, sill - side2 * 0.065, 9e-3);
      box(interior, canvas, 0.68, 0.052, 0.096, x + 0.09, y - 0.428, sill - side2 * 0.065, 0.023);
    }
    this.panelLight = carpet(interior, e2, m, leather);
    const { lever, boot } = selector(root, interior, e2, m);
    this.knob = lever;
    this.boot = boot;
    this.brake = parking(root, interior, e2, m);
    this.pedals = controlsUnderDash(root, interior, e2, m);
    this.head = driverHelmet(pilot, e2, true, decal2);
    harness(pilot, e2, m, suit, canvas, decal2);
    this.arms = gloves(limbs, suit, glove, canvas, decal2);
    batch(interior, true);
    this.cockpit();
  }
  e;
  m;
  high;
  top;
  root;
  pilot;
  wheel;
  clocks = [];
  boost = [];
  leds = [];
  dash;
  display;
  lastText = "";
  mirror;
  rearPanel;
  mirrorMat;
  limbs;
  arms = [];
  knob;
  pedals = [];
  panelLight;
  boot;
  brake;
  brakeLamp;
  wiperAngle = 0;
  head;
  cockpit() {
    const { m, e: e2, root, high } = this, d = cars_default[e2.model], [x, y, z] = d.cockpit;
    const dash = this.dash = group(root), hw = d.width * 0.5;
    const leather = mat(e2.model === "miro" ? 6503982 : 1119256, 0.69, 3e-3);
    const alloy = mat(7829878, 0.32, 0.68), metal2 = m.trim;
    const red = mat(12661792, 0.32, 0.38);
    const dark3 = mat(526862, 0.84);
    const cx = x + 0.675, cy = y - 0.215;
    const firewall = d.axles[0] - d.radius - 0.071;
    const upper3 = Math.min(d.glass[0] - 0.095, firewall);
    const rear = cx - 0.103;
    const width = hw * (e2.model === "vela" ? 0.774 : 0.789);
    box(dash, leather, upper3 - rear, 0.235, width * 2, (upper3 + rear) * 0.5, cy - 0.131, 0, 0.064);
    const top3 = (u, v, h = 0) => {
      const z2 = (v * 2 - 1) * width;
      const x2 = lerp(rear - 5e-3, upper3, u);
      const y2 = cy + 0.017 - 0.042 * sq(v * 2 - 1) - 0.173 * sq(u);
      return [x2, y2 + h, z2 * (1 - 0.08 * u)];
    };
    grid(dash, leather, 9, 29, top3, true);
    line(dash, alloy, Array.from({ length: 24 }, (_, i) => top3(0.074, i / 23, 1e-3)), 2e-3);
    grid(dash, leather, 20, 4, (u, v) => {
      const [x2, y2, z2] = top3(0, u);
      return [x2 + 9e-3 * sq(v), y2 - v * 0.126, z2];
    }, true);
    const depth = Math.min(0.285, firewall - cx + 0.0765);
    box(dash, m.carbon, depth, 0.156, hw * 1.54, cx - 0.0765 + depth * 0.5, cy - 0.208, 0, 0.036);
    box(dash, alloy, 0.038, 0.026, hw * 1.55, cx - 0.092, cy - 0.09, 0, 8e-3);
    box(dash, dark3, 0.216, 0.146, 0.399, cx - 0.052, cy, z, 0.063);
    grid(dash, leather, 18, 1, (u, v) => {
      const q2 = (u - 0.5) * 0.49;
      return [cx - 0.173 + v * 0.233, cy + 0.058 + 0.055 * Math.cos(5.9 * q2) - sq(q2) * 1.11 - 0.04 * v, z + q2];
    });
    line(dash, leather, Array.from({ length: 19 }, (_, k) => {
      const q2 = (k / 18 - 0.5) * 0.49;
      return [cx - 0.173, cy + 0.058 + 0.055 * Math.cos(5.9 * q2) - sq(q2) * 1.11, z + q2];
    }), 0.011);
    const classic = e2.model === "miro", digital = e2.model === "vela", hatch2 = e2.model === "leto", rally = e2.model === "brina";
    bolster(dash, e2, m, cx, cy, z, hw, this.boost, root);
    for (const at3 of classic ? [-0.67] : hatch2 ? [-0.688, 0.156, 0.256, 0.677] : [-0.675, 0.147, 0.655]) {
      const zz = at3 * hw;
      const dx2 = cx - 0.121, dy2 = cy - 0.063;
      cyl(dash, m.dark, 0.042, 0.021, dx2, dy2, zz, "x", 24);
      ring(dash, alloy, 0.044, 4e-3, dx2 - 0.011, dy2, zz, "x");
      if (high) for (let j = -2; j <= 2; j++) box(dash, m.trim, 0.012, 4e-3, 0.059, dx2 - 0.013, dy2 + j * 0.01, zz);
    }
    if (!classic) {
      box(dash, alloy, 0.248, 0.196, 0.195, cx - 0.019, cy - 0.19, 0, 0.026).rotation.z = -0.32;
      box(dash, m.dark, 0.022, 0.099, 0.211, cx - 0.18, cy - 0.133, 0, 8e-3).rotation.z = -0.32;
      for (let j = -1; j <= 1; j++) {
        cyl(dash, alloy, 0.023, 0.033, cx - 0.222, cy - 0.219, j * 0.066, "x");
        cyl(dash, dark3, 0.019, 0.036, cx - 0.223, cy - 0.219, j * 0.066, "x");
        box(dash, m.white, 4e-3, 7e-3, 2e-3, cx - 0.243, cy - 0.205, j * 0.066);
      }
    }
    for (const side2 of [-1, 1]) {
      if (digital) continue;
      const clockX = cx - 0.171, clockZ = z + side2 * 0.101;
      cyl(dash, m.trim, 0.079, 0.076, clockX + 0.041, cy, clockZ, "x", 40);
      ring(dash, alloy, 0.075, 37e-4, clockX - 2e-3, cy, clockZ, "x");
      const k = group(root, clockX - 7e-3, cy, clockZ);
      this.clocks.push(k);
      if (high) {
        const rpm = Math.ceil(d.red / 1e3);
        const accent2 = hatch2 ? "#77dde3" : rally ? "#97bbf3" : classic ? "#f1c486" : "#f23d1b";
        const unit = classic ? 200 : hatch2 ? 220 : rally ? 280 : 300;
        const face4 = side2 < 0 ? dial(root, rpm, d.red / 1e3, rpm, "× 1000", accent2) : dial(root, unit, unit + 1, unit / (unit === 300 ? 30 : 20), "km/h", accent2);
        if (!classic) ring(dash, hatch2 ? metal2 : rally ? red : dark3, 0.0717, 21e-4, clockX - 2e-3, cy, clockZ, "x", 40);
        mesh(dash, new T42.CircleGeometry(0.071, 48), face4, clockX - 3e-3, cy, clockZ, false).rotation.y = -Math.PI / 2;
        box(k, glow(16725016, 2), 3e-3, 0.071, 27e-4, 0, 0.024, 0);
        cyl(k, m.trim, 77e-4, 7e-3, -3e-3, 0, 0, "x", 12);
      }
    }
    if (high) {
      if (!classic) {
        const hvac = sharedTexture(root, `specs/${e2.model}/${+e2.setup.gears}`, () => fabric(512, 224, (g, w, h) => {
          g.fillStyle = "#080f14";
          g.fillRect(0, 0, w, h);
          g.fillStyle = "#d7e0e3";
          g.font = "bold italic 45px Arial";
          g.fillText(d.name.toUpperCase(), 31, 63, 258);
          if (e2.setup.gears) {
            g.fillStyle = "#ffc545";
            g.font = "900 39px Arial";
            g.fillText("S  " + d.ratios.length, 359, 62);
          }
          g.fillStyle = "#ed4f2a";
          g.fillRect(22, 85, 440, 3);
          g.font = "bold 28px Arial";
          g.fillStyle = "#c8d5d9";
          g.fillText(d.drive + "     " + d.engine + "      " + d.power + " kW", 32, 134);
          for (let i = 0; i < 22; i++) {
            g.fillStyle = i < 14 ? "#608492" : "#af4b27";
            g.fillRect(32 + 20 * i, 161, 11, 16);
          }
        }));
        const info2 = mesh(dash, new T42.PlaneGeometry(0.196, 0.081), unlit(16777215, { map: hvac }), cx - (hatch2 ? 0.215 : 0.198), cy - 0.138, 0, false);
        info2.rotation.set(0, -Math.PI / 2, -0.32, "ZXY");
      }
      if (!digital) {
        box(dash, m.trim, 0.028, 0.027, 0.042, cx - 0.172, cy + 0.086, z, 6e-3);
        const icon3 = sharedTexture(root, "parking", () => fabric(240, 150, (g, w, h) => {
          g.fillStyle = "#0c0d10";
          g.fillRect(0, 0, w, h);
          brakeSymbol(g, 120, 75, 59);
        }));
        const lamp = unlit(16777215, { map: icon3, toneMapped: false });
        this.brakeLamp = mesh(root, new T42.PlaneGeometry(0.039, 0.0244), lamp, cx - 0.1864, cy + 0.086, z, false);
        this.brakeLamp.rotation.y = -Math.PI / 2;
      }
      this.display = fabric(digital ? 1024 : 256, 384, () => {
      }, true, true);
      const lcd = unlit(16777215, { map: this.display, toneMapped: false });
      const panel5 = mesh(dash, new T42.PlaneGeometry(digital ? 0.389 : classic ? 0.046 : 0.058, digital ? 0.115 : classic ? 0.073 : 0.081), lcd, cx - (digital ? 0.213 : 0.182), cy + (digital ? 0.053 : classic ? 0.011 : 0.0185), z, false);
      panel5.rotation.y = -Math.PI / 2;
      for (let k = 0; k < 9; k++) {
        const led = group(root, cx - (digital ? 0.213 : 0.182), cy + (digital ? 0.124 : 0.066), z + (k - 4) * 0.014);
        box(led, glow(k < 4 ? 7991193 : k < 7 ? 16755749 : 16725523), 9e-3, 6e-3, 0.01, 0, 0, 0, 1e-3);
        this.leds.push(led);
      }
      this.mirrorMat = unlit(1449507, { toneMapped: false });
      this.rearPanel = centralMirror(root, this.top, e2.model, m, this.mirrorMat);
      this.mirror = this.rearPanel.face;
    }
    const mount = group(root);
    mount.position.copy(column(x, y, z));
    mount.rotation.z = rake;
    cyl(mount, leather, 0.051, 0.198, 0.12, 0, 0, "x", 28, 0.065);
    const wheel2 = this.wheel = group(mount);
    hoop(wheel2, e2.model);
    if (digital) {
      for (const side2 of [-1, 1]) {
        box(wheel2, alloy, 0.021, 0.092, 0.064, -8e-3, 4e-3, side2 * 0.089, 0.017);
        for (let j = 0; j < 3; j++) cyl(wheel2, j === 0 ? red : alloy, 0.012, 0.023, -0.025, 0.027 * (1 - j), side2 * 0.093, "x", 18);
      }
    }
    for (let i = 0; i < 3; i++) {
      const spoke = group(wheel2);
      spoke.rotation.x = i === 0 ? Math.PI : (i === 1 ? 1 : -1) * 1.708;
      if (classic) {
        box(spoke, m.chrome, 9e-3, 0.162, 0.024, 0, 0.093, 0, 7e-3);
        for (let j = 0; j < 4; j++) cyl(spoke, dark3, 7e-3, 0.012, 0, 0.065 + 0.024 * j, 0, "x", 14);
        continue;
      }
      box(spoke, m.trim, 0.029, 0.159, 0.037, 6e-3, 0.091, 0, 0.014);
      box(spoke, alloy, 0.019, 0.145, 0.026, -2e-3, 0.097, 0, 8e-3);
      box(spoke, dark3, 0.021, 0.082, 0.02, -6e-3, 0.092, 0, 7e-3);
      if (i) for (let j = -1; j <= 1; j++) box(spoke, j === 1 ? red : metal2, 7e-3, 0.012, 0.012, -0.016, 0.087 + 0.017 * j, 0, 3e-3);
    }
    cyl(wheel2, m.dark, 0.067, 0.055, 0, 0, 0, "x", 32);
    cyl(wheel2, m.trim, 0.049, 0.068, 0, 0, 0, "x", 32);
    ring(wheel2, m.chrome, 0.034, 3e-3, -0.036, 0, 0, "x", 32);
    box(wheel2, m.chrome, 6e-3, 9e-3, 0.048, -0.037, 0, 0, 2e-3).rotation.x = -0.56;
    if (!classic) for (const side2 of [-1, 1]) box(mount, alloy, 0.012, 0.131, 0.046, 0.055, 0.017, side2 * 0.113, 5e-3);
    batch(wheel2, true);
    batch(dash, true);
  }
  /** Where the pedals' pads are: the footwell's shading reads it. */
  get places() {
    return this.pedals.map((p) => p.children[0]);
  }
  /** Everything here that moves or is shown and hidden, for the car's rig. */
  get bones() {
    const all = [this.root, this.pilot, this.limbs, this.head];
    if (this.high) all.push(
      this.wheel, this.knob, this.brake.lever, this.brake.pin, ...this.pedals, ...this.boost, ...this.clocks, ...this.leds,
      ...this.rearPanel.bones, ...this.arms.flatMap((a) => [a.arm, a.sleeve, a.palm, a.elbow, a.shoulder, a.wrist])
    );
    return all;
  }
  shownAt = -Infinity;
  /** `seat`: from a headset, how far its wearer has turned the wheel and where their hands are. */
  sync(v, t2, sweep, seat2, outside = false) {
    const { e: e2 } = this, d = cars_default[e2.model];
    this.head.rotation.y = -v.steer * 0.57;
    this.head.rotation.z = clamp(-v.brake * 0.088 + 0.014 * Math.sin(1.553 * t2), -0.1, 0.1);
    if (!this.high) return;
    const q2 = controls(e2, v);
    if (seat2) q2.turn = clamp(seat2.turn, -2.9, 2.9);
    this.wheel.rotation.x = q2.turn;
    this.knob.quaternion.copy(q2.shaft);
    this.brake.lever.rotation.z = this.brake.pin.rotation.z = q2.pull;
    const button2 = this.brake.lever.position;
    this.brake.pin.position.set(button2.x - 9e-3 * Math.cos(q2.pull) * q2.take, button2.y - 9e-3 * Math.sin(q2.pull) * q2.take, button2.z);
    // From outside nobody sees its folds move: they settle once the lever has.
    if (!outside || !(v.shift > 0)) this.boot?.set(q2.shaft);
    this.pedals[0].rotation.z = q2.clutch;
    this.pedals[1].rotation.z = v.brake * 0.23;
    this.pedals[2].rotation.z = v.gas * 0.275;
    if (this.boost.length) {
      this.boost[0].rotation.x = clamp(v.gas * (v.rpm / d.red) * 1.33) * 3.62 - 1.64;
      this.boost[1].rotation.x = clamp((v.heat - 20) / 630) * 3.81 - 1.87;
      this.boost[2].rotation.x = clamp(v.rpm / d.red) * 2.67 - 0.91;
    }
    if (this.clocks.length) {
      this.clocks[0].rotation.x = (clamp(v.rpm / (Math.ceil(d.red / 1e3) * 1e3)) - 0.5) * Math.PI * 1.47;
      const max11 = e2.model === "leto" ? 220 : e2.model === "miro" ? 200 : e2.model === "brina" ? 280 : 300;
      this.clocks[1].rotation.x = (clamp(v.speed * 3.6 / max11) - 0.5) * Math.PI * 1.47;
    }
    this.leds.forEach((led, i) => led.visible = v.rpm / d.red > 0.545 + i * 0.052);
    const value = v.gear < 0 ? "R" : String(v.gear);
    if (this.brakeLamp) this.brakeLamp.visible = !!v.hand;
    const text2 = Number(!this.brakeLamp && !!v.hand) + value + "/" + Math.round(v.speed * 3.6) + (e2.model === "vela" ? "/" + Math.round(v.rpm / 10) : "");
    // The dash draws itself twenty times a second, and once a second while the camera is outside the car.
    if (this.display && this.lastText !== text2) {
      const now = performance.now();
      if (now - this.shownAt > (outside ? 1e3 : 48)) {
        displayPanel(this.display, e2, v);
        this.lastText = text2;
        this.shownAt = now;
      }
    }
    driveArms(this.arms, e2, q2, seat2?.hands);
    this.wiperAngle = sweep.angle;
  }
  parked() {
    this.pilot.visible = this.limbs.visible = false;
  }
  interior(on, aspect) {
    this.pilot.visible = !on;
    this.limbs.visible = true;
    this.rearPanel?.fit(on ? aspect : void 0);
  }
};


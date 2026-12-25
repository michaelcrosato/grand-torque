// src/view/windscreen.ts
function wiper(t2, rate2, weather = rate2 > 0.01 ? "wet" : "clear", strength = 1) {
  let count2 = 0;
  const base2 = 0.64, slope2 = 0.79;
  if (weather === "wet") count2 = t2 * 1.28;
  else if (weather === "shower" && strength > 0) {
    const rows2 = conditions_default.forecast.shower;
    for (let j = 1; j < rows2.length; j++) {
      const [start2, r0] = rows2[j - 1], [end2, r1] = rows2[j];
      if (t2 < start2) break;
      const dt = Math.min(t2, end2) - start2;
      if (!r0 && !r1) {
        count2 = Math.min(Math.ceil(count2), count2 + dt * base2);
        continue;
      }
      const r = r0 + (r1 - r0) * dt / (end2 - start2);
      count2 += dt * (base2 + slope2 * 0.5 * (r + r0) * Math.min(strength, 1.46));
    }
  }
  const phase = mod(count2, 1);
  return { phase, angle: (1 - Math.cos(phase * TAU)) * 0.671 };
}
function beads() {
  const rng = new Random(5001, "beads");
  return tile(fabric(1024, 768, function* (g, w, h) {
    for (let i = 0; i < 4860; i++) {
      if (i % 540 === 539) yield;
      const r = 0.64 + 4.83 * rng.next() ** 4, x = rng.next() * w, y = rng.next() * h;
      g.save();
      g.translate(x, y);
      g.scale(r, r * rng.range(1.03, 1.43));
      const spot = g.createLinearGradient(0.27, -1, -0.16, 1);
      spot.addColorStop(0, "#092032e2");
      spot.addColorStop(0.25, "#0717256d");
      spot.addColorStop(0.49, "#122b4428");
      spot.addColorStop(0.85, "#c3e4f6d7");
      spot.addColorStop(1, "#355978cf");
      g.fillStyle = spot;
      g.beginPath();
      g.arc(0, 0, 1, 0, TAU);
      g.fill();
      g.fillStyle = "#f5fcff";
      g.beginPath();
      g.ellipse(-0.349, -0.51, 0.335, 0.15, -0.547, 0, TAU);
      g.fill();
      g.restore();
    }
  }, true, false, "", true));
}
var WindScreen = class {
  clock = N10.uniform(0);
  rain = N10.uniform(0);
  phase = N10.uniform(0);
  sheet;
  blades = [];
  last = -1;
  constructor(parent, finish, top3, a, cowl, hw) {
    const m = new T33.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T33.DoubleSide, alphaTest: 0.012, toneMapped: false });
    m.forceSinglePass = true;
    const g = gridGeo(screenRows, screenCols, (i, j) => top3(a + 0.032 + (cowl - a - 0.037) * i / screenRows, j * 2 / screenCols - 1, 174e-5), true);
    g.computeBoundingSphere();
    const map = m.map = sharedTexture(parent, `beads`, beads);
    const start2 = top3(cowl - 5e-3, 0), end2 = top3(a + 0.032, 0);
    const glass12 = fitGlass(hw, Math.hypot(end2[0] - start2[0], end2[1] - start2[1]));
    for (const arm3 of glass12.arms) {
      const lip2 = new Blade(parent, finish.rubber, glass12, arm3, g);
      this.blades.push(lip2, new Blade(parent, finish.trim, glass12, arm3, g, true, 10));
      const q2 = lip2.at(arm3.pin, glass12.pivot, 0.011);
      sphere(parent, finish.dark, 0.027, 0.027, 0.024, q2.x, q2.y, q2.z, 12);
    }
    const elevation = N10.oneMinus(N10.uv().x).mul(glass12.height).sub(glass12.pivot);
    const z = N10.uv().y.mul(2).sub(1).mul(glass12.span);
    const swept = ({ pin: pin2, start: start3, end: end3, scale: scale2 }) => {
      const along = z.sub(pin2);
      const radius2 = N10.sqrt(N10.max(15e-5, along.mul(along).add(elevation.mul(elevation))));
      const angle2 = N10.acos(N10.clamp(along.div(radius2), -0.9999, 0.9999)).sub(park);
      const phase = N10.acos(N10.clamp(N10.oneMinus(angle2.div(0.671 * scale2)), -1, 1)).div(TAU);
      const stop = N10.min(N10.fract(this.phase.sub(phase)), N10.fract(this.phase.add(phase)));
      const band2 = N10.smoothstep(start3 - 0.014, start3 + 0.013, radius2).mul(N10.oneMinus(N10.smoothstep(end3 - 0.018, end3 + 9e-3, radius2)));
      const arc = band2.mul(N10.oneMinus(N10.smoothstep(1.319 * scale2, 1.354 * scale2, angle2))).mul(N10.smoothstep(-9e-3, 0.012, elevation));
      return N10.mix(1, N10.smoothstep(0.054, 0.855, stop).mul(0.79).add(0.017), arc);
    };
    const cleared = N10.min(swept(glass12.arms[0]), swept(glass12.arms[1]));
    const p = N10.vec2(N10.uv().y, N10.oneMinus(N10.uv().x));
    const flecks = N10.texture(map, p);
    const drips = N10.texture(map, p.mul(N10.vec2(1.124, 0.515)).add(N10.vec2(0.58, this.clock.mul(0.025))));
    m.colorNode = N10.mix(flecks.rgb, drips.rgb, drips.a);
    m.opacityNode = cleared.mul(N10.saturate(flecks.a.mul(0.89).add(drips.a.mul(0.53)))).mul(this.rain);
    const sheet = this.sheet = mesh(parent, g, m, 0, 0, 0, false);
    sheet.visible = false;
    sheet.userData.live = true;
    sheet.renderOrder = 5;
  }
  update(t2, rain, sweep) {
    if (sweep.angle !== this.last) {
      this.last = sweep.angle;
      for (const blade2 of this.blades) blade2.sync(this.last);
    }
    this.sheet.visible = rain > 0.025;
    this.clock.value = t2;
    this.rain.value = smooth(0.02, 0.536, rain) * 0.883;
    this.phase.value = sweep.phase;
  }
};


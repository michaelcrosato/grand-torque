// src/director/stage.ts
var morning = { route: "coast", models: ["sera"], weather: "clear", light: "morning" };
var calls = {
  launch: { ...morning, models: ["sera", "miro", "vela", "brina", "leto", "brina", "sera", "leto"] },
  school: { ...morning, models: ["leto"], light: "noon" },
  ridge: { ...morning, route: "ridge", models: ["vela"], light: "sunset" },
  squall: { ...morning, weather: "wet", light: "dusk", models: ["brina", "sera", "leto", "miro"] },
  service: { ...morning, route: "ridge", weather: "damp", models: ["brina"] },
  duel: { ...morning, models: ["sera", "brina"], light: "sunset" },
  return: { ...morning, models: ["vela", "sera", "brina"], light: "dusk" }
};
var filmOrder = clips_default.map((c) => c.id);
// Stay on the opening circuit while idle. All named clips remain available
// on demand, including the second circuit and the five-car studio shot.
const idleOrder = globalThis.__matrixLite ? ["doors", "launch", "school"] : filmOrder;
function filmTime(length7, position, previous, now) {
  if (position < 0) return 0;
  const left2 = length7 - position;
  const rate2 = clamp(left2 / Math.max(1e-5, length7 - previous), 1, 1.81);
  const limit = 0.335 + 0.441 * clamp((previous - length7 + 1) / 3);
  const step6 = Math.min(Math.max(0, now - previous) * rate2, limit);
  return left2 <= step6 + 1e-7 ? length7 : position + step6;
}
function shotAt(id, t2) {
  const clip = clips_default.find((c) => c.id === id);
  const i = Math.max(0, clip.shots.findLastIndex((row2) => Number(row2[0]) <= t2));
  const a = Number(clip.shots[i][0]), b = Number(clip.shots[i + 1]?.[0] ?? clip.seconds);
  return { name: String(clip.shots[i][1]), a, b, dt: t2 - a, u: clamp((t2 - a) / (b - a)) };
}
function cast(id, reuseGrid) {
  // Keep separate simulation state but reuse the opening cars and light
  // in the tablet idle loop. Explicit clip requests keep the original cast.
  if (reuseGrid && id === "launch") return makeWorld(event({ id: "drive" }));
  if (reuseGrid && id === "school") return makeWorld(event({ id: "test", goal: "weave", model: "sera", light: "morning" }));
  const a = calls[id] || morning;
  const spec = event({
    id: id === "school" ? "test" : "custom",
    goal: id === "school" ? "weave" : "",
    seed: 84011,
    route: a.route,
    weather: a.weather,
    light: a.light,
    model: a.models[0],
    grid: a.models.length,
    humans: id === "duel" ? 2 : 1,
    laps: 2
  });
  for (const [i, m] of a.models.entries()) {
    const actor = spec.grid[i];
    actor.model = m;
    actor.look = original(m);
    actor.setup = stock(m);
    if (a.weather === "wet") actor.setup.tyre = "wet";
    if (i) {
      actor.look.number = [26, 11, 51, 73, 22, 36, 58, 19][i];
      actor.look.stripe = i % 4;
      if (id === "launch") actor.look.paint = ["", "#ecae24", "#dbe5ea", "#284a89", "#315e52", "#e2e1d1", "#3f99aa", "#df8130"][i];
      else if (id === "duel") actor.look.paint = "#3052a2";
    }
  }
  return makeWorld(spec);
}
var start = [-14.8, -8.3, -5, -18.1, -24.6, -27.9, -34.4, -37.7];
var launch2 = [6.28, 5.678, 6.615, 5.54, 5.89, 5.22, 5.29, 5.13];
function path(id, t2, i) {
  switch (id) {
    case "launch": {
      const q2 = Math.max(0, t2 - 3);
      const s = start[i] + q2 * q2 * (launch2[i] * 0.5 - 0.062 * q2);
      return { s, d: (i % 2 ? 1 : -1) * (2.15 - 0.34 * smooth(3, 6, q2)), gas: q2 ? 1 : 0.124 + 0.42 * smooth(1, 2.94, t2), brake: t2 < 3 ? 0.48 : 0 };
    }
    case "school": {
      const s = -157 + 25.65 * t2;
      return { s, d: 2.08 * Math.cos((s + 138) * Math.PI / 36), gas: 0.454 };
    }
    case "ridge": {
      const u = t2 - 5;
      return t2 < 5 ? { s: 835 + t2 * 31.7, d: -1.34 + 1.62 * Math.sin(t2 + 1.4), gas: 0.66 } : { s: 1103 + u * (22.14 - 0.054 * u), d: 2.29 - 5.09 * smooth(1.96, 4.1, u), brake: 0.22 * smooth(5.37, 5.13, t2) * smooth(4.98, 5.08, t2), gas: 0.244 + 0.537 * smooth(3, 4.8, u), serial: 2 };
    }
    case "squall": {
      const a = Math.max(0, t2 - 2.9), b = Math.max(0, t2 - 6.26);
      const s = -427 + 37.4 * t2 - 3.072 * a * a + 3.072 * b * b;
      const pit4 = 4.13 * smooth(-290, -218, s) + 9.05 * smooth(-218, -154, s);
      if (!i) return { s, d: 0.87 + pit4, gas: 0.674 * smooth(3.6, 2.116, t2), brake: 0.72 * smooth(2.26, 3.1, t2) * smooth(6.7, 5.86, t2) };
      const gap = [0, 18.3, 27.7, 43.15][i];
      return {
        s: s + gap - 3.87 * smooth(2, 4.1, t2) + 8.6 * smooth(5.7, 9, t2),
        d: i === 1 ? 1.17 : i === 2 ? -2.22 : 0.075,
        brake: 0.75 * smooth(1.86, 2.44, t2) * smooth(6.53, 5.2, t2),
        gas: 0.332
      };
    }
    case "service":
      return t2 < 5 ? { s: -60.5, d: 15.65, gas: 0.014, box: Math.max(0, t2) } : { s: 2101.5 + 29.7 * (t2 - 5), d: -0.73 + 0.35 * Math.sin(2 * t2), gas: 0.845, serial: 2 };
    case "duel": {
      const s = -315 + 36.6 * t2;
      return { s: i ? s + 16.8 - 2.27 * t2 : s, d: i ? 1.58 : -1.8 + 0.628 * smooth(8.51, 10, t2), gas: i ? 0.548 : 0.815 };
    }
    case "return":
      return { s: (t2 - 1.88) * (i ? 39.2 : 41.61) - [0, 6.52, 18.23][i], d: [-2.14, 1.53, -1.05][i], gas: 0.81 };
    default:
      return { s: 0, d: 0 };
  }
}
function model(id, w, t2, i) {
  const c = w.cars[i], d = c.data, r = w.track, f = path(id, t2, i), a = f.box ?? -1;
  const slope2 = r.at(f.s), wet = w.weather.at(f.s, f.d);
  const loc = r.pos(f.s, f.d);
  const at3 = (dt) => {
    const e2 = path(id, t2 + dt, i);
    if (e2.serial !== f.serial) return void 0;
    return r.pos(e2.s, e2.d);
  };
  const eps = 0.052, q2 = at3(-eps), b = at3(eps), moving2 = a < 0;
  const to = b ?? loc, from = q2 ?? loc, delta = q2 && b ? 2 * eps : eps;
  const vx = (to.x - from.x) / delta, vz = (to.z - from.z) / delta;
  const speed = Math.hypot(vx, vz);
  const heading = speed > 0.1 ? Math.atan2(vz, vx) : slope2.yaw;
  const bend = q2 && b && speed > 2 ? angle(Math.atan2(b.z - loc.z, b.x - loc.x) - Math.atan2(loc.z - q2.z, loc.x - q2.x)) / eps : 0;
  const steer = clamp(Math.atan(bend * d.base / Math.max(2, speed)), -0.44, 0.44);
  const force = clamp(speed * bend, -13, 13);
  const accel = clamp((f.gas ?? 0) * 5.77 - (f.brake ?? 0) * 9.06, -8, 6);
  const bodyRoll = force * 49e-4, lean = accel * 353e-5;
  const degree = id === "school" ? 3 : clamp(1 + Math.floor(Math.max(0, speed - 2) / 12), 1, d.ratios.length);
  const rpm = d.ratios[degree - 1] * c.setup.final * speed / d.radius / TAU * 60;
  const gas = f.gas ?? 0.78, brake = f.brake ?? 0;
  const slip2 = 0.025 + Math.abs(force) * 0.0123 + (id === "launch" && t2 > 3 ? 0.27 * smooth(4.666, 3, t2) : 0);
  const jack = a < 0 ? 0 : liftAt(a);
  const spring = c.wheels.map((q3) => -q3.z * bodyRoll - q3.x * lean + 21e-4 * Math.sin(t2 * 14 + q3.x) * smooth(0, 8, speed));
  const rise2 = Math.max(0, ...spring.map((v) => v - 0.038));
  loc.y += rise2;
  const spin2 = f.s / d.radius;
  const shift = id === "launch" && speed > 13 ? clamp(0.22 - (speed - (degree - 1) * 12 - 2) / 6, 0, 0.22) : 0;
  const rev = clamp(rpm, d.idle + (id === "launch" && speed < 4 ? gas * 3700 : 0), d.red - 153);
  return {
    x: loc.x,
    y: loc.y + 5e-3 * Math.sin(t2 * 12.54) * smooth(0, 12, speed),
    z: loc.z,
    s: f.s,
    d: f.d,
    serial: f.serial ?? 1,
    yaw: heading,
    pitch: Math.atan(slope2.slope) + lean,
    roll: slope2.bank + bodyRoll,
    steer,
    speed,
    rpm: rev,
    gear: degree,
    gas,
    brake,
    shift,
    boxTime: a,
    jack,
    invuln: 0,
    wet,
    heat: 211 + 273 * brake,
    slip: slip2,
    vx,
    vz,
    yawRate: bend,
    boost: gas,
    cut: 0,
    accel,
    sideForce: force,
    booking: id === "service" ? a >= 2.5 ? "sport" : "wet" : c.setup.tyre,
    pit: a >= 0 ? "box" : id === "squall" && i === 0 && f.d > 7 ? "in" : "out",
    place: i + 1,
    water: [wet, wet, wet, wet],
    rubber: [slip2, slip2, slip2, slip2],
    spin: [spin2, spin2, spin2, spin2],
    stroke: spring.map((stroke) => clamp(stroke - rise2, -0.048, 0.038))
  };
}
var Stage = class {
  constructor(id, reuseGrid = false) {
    this.id = id;
    this.w = cast(id, reuseGrid);
  }
  id;
  w;
  time = -1;
  sample(t2) {
    const w = this.w, h = tracks(w), id = this.id;
    w.time = 12 + t2;
    w.tick = Math.round(w.time * 120);
    const at3 = Math.floor(w.time * 20 + 1e-7);
    if (t2 < this.time || h.last > at3 || at3 - h.last > 160) {
      h.slots.length = 0;
      h.last = at3 - 46;
      h.impacts = [];
    }
    for (let k = h.last + 1; k <= at3; k++) h.sample(k, w.cars.map((_, i) => model(id, w, k / 20 - 12, i)));
    for (const [i, c] of w.cars.entries()) {
      if (id === "service") c.setup.tyre = t2 >= 2.5 ? "wet" : "sport";
      const p = model(id, w, t2, i);
      c.prev = c.now = p;
      Object.assign(c, {
        x: p.x,
        y: p.y,
        z: p.z,
        s: p.s,
        d: p.d,
        serial: p.serial,
        u: p.speed,
        v: 0,
        vx: p.vx,
        vz: p.vz,
        yaw: p.yaw,
        yawRate: p.yawRate,
        angle: p.steer,
        pitch: p.pitch,
        roll: p.roll,
        ax: p.accel,
        az: p.sideForce,
        speed: p.speed,
        rpm: p.rpm,
        gear: p.gear,
        gas: p.gas,
        brake: p.brake,
        boost: p.boost,
        slip: p.slip,
        heat: p.heat,
        wet: p.wet
      });
      c.p = w.track.project(c.x, c.z, c.s);
      c.service.state = p.pit ?? "out";
      c.service.tyre = p.booking ?? "sport";
      c.service.elapsed = Math.max(0, p.boxTime);
      c.service.jack = p.jack;
      c.timing.finish = id === "return" && p.s > 0 ? t2 : -1;
      if (id === "return") c.s += w.spec.laps * w.track.L;
      c.wheels.forEach((wheel2, j) => {
        wheel2.angle = p.spin[j];
        wheel2.stroke = p.stroke[j];
        wheel2.wet = p.wet;
        wheel2.slip = p.slip;
      });
    }
    if (w.goal) w.goal.index = w.goal.test.gates?.filter((g) => w.cars[0].s > g[0]).length ?? 0;
    this.time = t2;
    return w;
  }
};


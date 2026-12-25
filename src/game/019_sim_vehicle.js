// src/sim/vehicle.ts
function pose(c) {
  const { x, y, z, yaw, pitch: pitch2, roll, angle: steer, s, d, speed, rpm, gas, brake, gear, shift, shield: invuln, wet, slip: slip2, heat, serial } = c;
  return {
    x,
    y,
    z,
    yaw,
    pitch: pitch2,
    roll,
    steer,
    s,
    d,
    speed,
    rpm,
    gas,
    brake,
    gear,
    shift,
    invuln,
    wet,
    slip: slip2,
    heat,
    serial,
    handle: c.handle ?? 0,
    hand: c.raw.hand,
    fromGear: c.fromGear,
    reach: c.fromGear ? c.reach ?? 0 : void 0,
    vx: c.vx,
    vz: c.vz,
    yawRate: c.yawRate,
    boost: c.boost,
    cut: c.limiter,
    accel: c.ax,
    sideForce: c.az,
    booking: c.service.tyre,
    pit: c.service.state,
    place: c.timing.rank,
    rubber: c.wheels.map((v) => Math.hypot(v.alpha, v.slip)),
    water: c.wheels.map((v) => v.wet),
    discs: c.wheels.map((v) => v.disc),
    spin: c.wheels.map((v) => v.angle),
    stroke: c.wheels.map((v) => v.stroke),
    jack: c.service.jack,
    boxTime: c.service.state === "box" ? c.service.elapsed : -1
  };
}
function tween(a, b, f) {
  if (a.serial !== b.serial || f >= 1) return b;
  const p = { ...b };
  for (const key2 of ["x", "y", "z", "pitch", "roll", "steer", "s", "d", "speed", "rpm", "gas", "brake", "jack"]) p[key2] = lerp(a[key2], b[key2], f);
  for (const k of ["vx", "vz", "yawRate", "boost", "cut", "accel", "sideForce"]) if (a[k] !== void 0 && b[k] !== void 0) p[k] = lerp(a[k], b[k], f);
  for (const k of ["slip", "wet", "heat", "invuln"]) p[k] = lerp(a[k], b[k], f);
  if (a.handle !== void 0 || b.handle !== void 0) p.handle = lerp(a.handle ?? 0, b.handle ?? 0, f);
  if (f < 0.99999) p.hand = a.hand;
  if (a.reach !== void 0 || b.reach !== void 0) p.reach = lerp(a.reach ?? 0, b.reach ?? 0, f);
  p.shift = a.shift >= b.shift ? lerp(a.shift, b.shift, f) : a.shift;
  p.boxTime = a.boxTime >= 0 && b.boxTime >= 0 ? lerp(a.boxTime, b.boxTime, f) : a.boxTime;
  for (const k of ["water", "rubber", "discs"]) if (a[k] && b[k]) p[k] = b[k].map((v, i) => lerp(a[k][i], v, f));
  if (f < 0.99999) {
    p.gear = a.gear;
    p.fromGear = a.fromGear;
    p.pit = a.pit;
    p.place = a.place;
    const changed = a.boxTime >= 0 && a.boxTime < 2.5 && p.boxTime >= 2.5;
    p.booking = changed ? b.booking : a.booking;
    p.fitted = changed ? b.fitted : a.fitted;
  }
  p.yaw = mixAngle(a.yaw, b.yaw, f);
  p.spin = b.spin.map((v, i) => lerp(a.spin[i], v, f));
  p.stroke = b.stroke.map((v, i) => lerp(a.stroke[i], v, f));
  return p;
}
function timing(track, s) {
  const armed = s >= 0, gate = armed ? track.gates.filter((g) => g <= s).length : 0;
  return {
    armed,
    lap: 0,
    gate,
    gateS: armed ? track.gates[gate - 1] || 0 : s,
    credit: s,
    safe: s,
    best: Infinity,
    lapStart: 0,
    section: 0,
    sectionStart: 0,
    splits: [],
    laps: [],
    clean: true,
    valid: true,
    penalty: 0,
    finish: -1,
    wrong: 0,
    off: 0,
    rank: 1,
    prior: 1,
    gridTime: 0
  };
}
function spawn(track, entry4, index2 = 0) {
  const data = cars_default[entry4.model], setup2 = { ...entry4.setup };
  const wheels = Array.from({ length: 4 }, (_, i) => {
    const front = i < 2;
    return {
      front,
      x: data.base * ((front ? 1 : 0) - data.front),
      z: data.track * (i % 2 ? 1 : -1) * 0.5,
      drive: (front ? data.split : 1 - data.split) * 0.5,
      omega: 0,
      angle: 0,
      steer: 0,
      h: 0,
      stroke: 0,
      load: 0,
      temp: 53,
      wear: 0,
      disc: 35,
      u: 0,
      v: 0,
      slip: 0,
      alpha: 0,
      grip: 0,
      fx: 0,
      fz: 0,
      s: 0,
      d: 0,
      wet: 0,
      surface: "road",
      abs: 0
    };
  });
  const c = {
    entry: entry4,
    data,
    setup: setup2,
    wheels,
    ratios: ratios(entry4.model, setup2),
    timing: timing(track, entry4.station),
    dist: 0,
    service: { state: "out", tyre: setup2.tyre, elapsed: 0, jack: 0, box: pit.first + index2 * pit.spacing, done: 0 },
    active: true,
    ghost: entry4.ghost,
    serial: 0,
    shield: 0,
    brain: { side: null, until: 0, think: 0, pace: 1, ease: 0.94, gap: 0, stuck: 0, moves: null, wheel: 0, mark: -Infinity, since: 0, command: neutral() }
  };
  place(c, track, entry4.station, entry4.lateral, entry4.speed);
  return c;
}
function place(c, track, s, d = 0, speed = 0) {
  const p = track.at(s), pos = track.pos(s, d);
  c.x = pos.x;
  c.y = pos.y;
  c.z = pos.z;
  c.yaw = p.yaw;
  c.roll = p.bank;
  c.pitch = Math.atan(p.slope);
  c.p = track.project(c.x, c.z, s);
  c.s = s;
  c.d = d;
  c.pitchRate = c.rollRate = c.rise = c.heave = c.yawRate = c.steer = c.angle = c.ax = c.az = 0;
  c.vx = p.fx * speed;
  c.vz = p.fz * speed;
  c.u = speed;
  c.v = 0;
  c.speed = Math.abs(speed);
  c.raw = neutral();
  c.gas = c.brake = c.draft = c.impact = c.rail = c.wet = c.slip = c.heat = 0;
  c.fromGear = c.reach = void 0;
  c.handle = 0;
  c.gear = 1;
  c.shift = c.waiting = c.limiter = c.tc = c.abs = c.reverseHold = c.reset = 0;
  c.canReverse = false;
  c.boost = 0.12;
  c.clutch = 1;
  c.service.state = "out";
  c.service.elapsed = c.service.jack = 0;
  for (const wh of c.wheels) {
    wh.omega = speed / c.data.radius;
    wh.angle = wh.slip = wh.alpha = wh.stroke = wh.steer = wh.abs = 0;
    wh.s = s + wh.x;
    wh.d = d + wh.z;
    wh.h = height(track.at(wh.s), wh.d);
  }
  while (c.gear < c.ratios.length && gearRpm(c) > c.data.red * 0.92) c.gear++;
  c.rpm = Math.max(c.data.idle, gearRpm(c));
  c.serial++;
  c.now = pose(c);
  c.prev = c.now;
}
var gearRpm = (c) => c.speed / c.data.radius * 60 / TAU * (c.ratios[Math.abs(c.gear) - 1] || 3.1) * c.setup.final;
function friction(slip2, peak) {
  const v = slip2 / peak;
  const n = Math.abs(v);
  return n <= 1 ? v * (2 - n) : Math.sign(v) * (0.865 + 0.135 / (1 + 0.32 * sq(n - 1)));
}
function powertrain(w, c, cmd, dt) {
  const { data: m, wheels, entry: { assists }, setup: setup2 } = c;
  // After the flag nobody is there to change gear.
  const manual = !assists.auto && c.entry.seat >= 0 && !w.auto && c.timing.finish < 0;
  const backwards = c.gear < 0;
  if (!backwards) {
    if (c.speed < 1.15 && cmd.brake < 0.1) c.canReverse = true;
    if (c.speed > 2.2) c.canReverse = false;
    c.reverseHold = c.canReverse && cmd.brake > 0.6 && cmd.gas < 0.1 && c.speed < 0.9 ? c.reverseHold + dt : 0;
    if (c.reverseHold > 0.36 && c.speed < 0.15) {
      changeGear(c, -1);
      c.canReverse = false;
      c.reverseHold = 0;
    }
  } else if (cmd.gas > 0.18 && (c.speed < 0.15 || c.u > 0)) {
    changeGear(c, 1);
  }
  const dir3 = c.gear < 0 ? -1 : 1;
  const gas = dir3 > 0 ? cmd.gas : cmd.brake;
  const changing = c.shift > 0 && (c.gear === -1 || c.fromGear === -1);
  c.shift = Math.max(0, c.shift - dt);
  c.brake = changing ? Math.max(cmd.brake, cmd.gas) : dir3 > 0 ? cmd.brake : cmd.gas;
  c.gas = damp(c.gas, changing ? 0 : gas, 25, dt);
  const rearOpen = cmd.hand && m.split < 1;
  const driven = rearOpen ? m.split > 0 ? (wheels[0].omega + wheels[1].omega) * 0.5 : 0 : wheels.reduce((v, a) => v + a.drive * a.omega, 0);
  const g = c.ratios[Math.abs(c.gear) - 1] * setup2.final * w.tune.final;
  const shaft = Math.max(0, driven * dir3 * g * 60 / TAU);
  const wheelRpm = gearRpm(c) * w.tune.final;
  const launch3 = m.idle + gas * (dir3 > 0 ? 2100 : 920);
  c.clutch = rearOpen && !m.split ? 0 : clamp((shaft + 300) / (launch3 + 300), 0.73, 1);
  const target = Math.max(launch3, shaft);
  c.rpm = damp(c.rpm, clamp(target, m.idle, m.red * 1.045), c.shift > 0.05 ? 7 : 29, dt);
  if (c.shift && dir3 > 0 && manual && cmd.shift) c.waiting = cmd.shift;
  if (!c.shift && dir3 > 0) {
    let shift = manual ? Math.sign(cmd.shift || c.waiting) : 0;
    c.waiting = 0;
    const nextDown = c.gear > 1 ? wheelRpm * c.ratios[c.gear - 2] / c.ratios[c.gear - 1] : Infinity;
    if (!manual) {
      if (wheelRpm > m.red * (0.815 + 0.151 * gas)) shift = 1;
      if (nextDown < m.red * (0.66 + 0.116 * gas)) shift = -1;
    }
    if (shift > 0 && c.gear < c.ratios.length || shift < 0 && nextDown < m.red * 0.988) {
      changeGear(c, c.gear + shift);
      emit(w, "shift", c, c.gear);
    }
  }
  advanceGrip(c, dt);
  pullBrake(c, cmd.hand, dt);
  c.limiter = Math.max(0, c.limiter - dt);
  if (c.rpm > m.red || dir3 < 0 && -c.u > 12) c.limiter = 0.064;
  const tc = w.tuned.has("tc") ? w.tune.tc : assists.tc;
  let slip2 = 0;
  for (const wh of c.wheels) if (wh.drive > 0 && (wh.front || !rearOpen)) slip2 = Math.max(slip2, wh.slip * dir3);
  const cut2 = tc ? smooth(tc === 2 ? 0.067 : 0.115, tc === 2 ? 0.19 : 0.35, slip2) : 0;
  c.tc = damp(c.tc, cut2, cut2 > c.tc ? 52 : 11, dt);
  c.boost = damp(c.boost, boostTarget(c.rpm) * c.gas, gas > 0.3 ? 2.9 : 7.5, dt);
  const engine = engineOutput(m, c.rpm, c.boost) * c.gas * (1 - c.tc * 0.965) * c.clutch * w.tune.power;
  const coast = (1 - c.gas) * (9 + m.peak * 0.109 * c.rpm / m.red) * smooth(1, 5, dir3 * c.u);
  return dir3 * ((c.limiter || c.shift ? 0 : engine) - coast) * g * driveEfficiency;
}
var bumpStop = (travel2) => Math.min(0.039, travel2 * 0.452);
function suspension(c, dt) {
  const [fl, fr, rl, rr] = c.wheels;
  const front = (fl.h + fr.h) * 0.5, rear = (rl.h + rr.h) * 0.5;
  const base2 = lerp(rear, front, c.data.front);
  const roadPitch = Math.atan2(front - rear, c.data.base), roadRoll = Math.atan2((fr.h - fl.h + rr.h - rl.h) * 0.5, c.data.track);
  const travel2 = c.data.travel;
  const spring = (q2, v, h, k) => v + (k * k * (h - q2) - 1.63 * k * v) * dt;
  c.pitchRate = spring(c.pitch, c.pitchRate, roadPitch + clamp(c.ax / G, -1.6, 1.6) * travel2 * 0.245, 14);
  c.rollRate = spring(c.roll, c.rollRate, roadRoll + clamp(c.az / G, -1.6, 1.6) * travel2 * 0.47, 12);
  c.pitch += dt * c.pitchRate;
  c.roll += dt * c.rollRate;
  const movingRoad = c.u * Math.tan(roadPitch) + c.v * Math.tan(roadRoll);
  c.rise = spring(c.y, c.rise - movingRoad, base2, 22) + movingRoad;
  c.y = clamp(c.y + dt * c.rise, base2 - travel2 * 0.32, base2 + travel2 * 0.6);
  const bump = bumpStop(travel2);
  let stop = -Infinity;
  for (const wh of c.wheels) stop = Math.max(stop, wh.h - wh.x * c.pitch - wh.z * c.roll - bump);
  const lift = Math.max(0, stop - c.y);
  if (lift > 0) {
    c.y += lift;
    c.rise = Math.max(c.rise, movingRoad);
  }
  c.heave = c.y - base2;
  for (const wh of c.wheels) wh.stroke = clamp(wh.h - c.y - wh.x * c.pitch - wh.z * c.roll, bump - travel2, bump);
}
function velocity(c, co = Math.cos(c.yaw), si = Math.sin(c.yaw)) {
  c.u = c.vx * co + c.vz * si;
  c.v = c.vz * co - c.vx * si;
  c.speed = Math.hypot(c.vx, c.vz);
}
var maxYawRate = 4.8;
var yawInertia = (c) => c.data.mass * (sq(c.data.base) * 0.225 + sq(c.data.track) * 0.075);
function dynamics(w, c, cmd, dt = DT) {
  const { data: m, wheels, entry: { assists }, setup: setup2, p } = c;
  const tune = w.tune, co = Math.cos(c.yaw), si = Math.sin(c.yaw);
  velocity(c, co, si);
  const { u, v, speed } = c, mass = m.mass;
  c.raw = { ...cmd };
  c.impact = Math.max(0, c.impact - dt);
  c.rail = Math.max(0, c.rail - dt);
  protection(w, c, dt);
  const target = approach(c.steer, cmd.steer, tune.rate * dt * (Math.sign(c.steer) !== Math.sign(cmd.steer) ? 1.55 : 1));
  c.steer = approach(c.steer, damp(c.steer, cmd.steer, 1 / Math.max(2e-3, tune.smoothing), dt), Math.abs(target - c.steer));
  const max11 = tune.lock * Math.PI / 180 / (1 + 252e-5 * speed * speed);
  const beta = Math.atan2(v, Math.max(5, Math.abs(u)));
  const correct = assists.steering * clamp(beta * 0.49 - c.yawRate * 0.057, -0.145, 0.145) * smooth(4, 11, u);
  c.angle = clamp(c.steer * max11 + correct, -0.79, 0.79);
  const torque = powertrain(w, c, cmd, dt);
  const down = (m.down + (setup2.aero ? 0.06 * mass * G / 2025 : 0)) * speed * speed;
  const gravity = G / Math.sqrt(1 + p.slope * p.slope);
  const weight = mass * gravity * Math.cos(p.bank) + down;
  const frontLoad = clamp(weight * m.front - mass * c.ax * m.cg / m.base, 0.115 * weight, 0.89 * weight);
  const transfer = clamp(mass * (c.az + G * p.bank) * m.cg / m.track, -0.43 * weight, 0.43 * weight);
  let load = 0;
  for (const wh of wheels) {
    const frac = wh.front ? m.front + 0.025 : 1 - m.front - 0.025;
    wh.load = Math.max(0.024 * weight, (wh.front ? frontLoad : weight - frontLoad) * 0.5 - Math.sign(wh.z) * transfer * frac);
    load += wh.load;
  }
  const slipControl = w.tuned.has("abs") ? tune.abs : assists.abs;
  const brakeBias = w.tuned.has("bias") ? tune.bias : setup2.bias;
  const [dry2, wet] = conditions_default.grip[setup2.tyre];
  const average = [(wheels[0].omega + wheels[1].omega) * 0.5, (wheels[2].omega + wheels[3].omega) * 0.5];
  let long = 0, lat = 0, yaw = 0;
  c.abs = c.slip = c.heat = c.wet = 0;
  const r = m.radius, invI = 1 / (1.22 * m.mass / 1250 + 0.135);
  for (const wh of wheels) {
    wh.load *= weight / load;
    const wx = c.x + wh.x * co - wh.z * si, wz = c.z + wh.x * si + wh.z * co;
    const q2 = w.track.under(wx, wz, c.s + wh.x, 5, ground);
    const oldSurf = wh.surface;
    wh.s = q2.s;
    wh.d = q2.d;
    wh.surface = surface(q2, q2.d, w.track.rel(q2.s), w.track.dir);
    const kerb = wh.surface === "kerb";
    wh.h = height(q2, q2.d) + (kerb ? kerbHeight(q2.s) : 0);
    if (kerb && oldSurf !== "kerb" && speed > 3) emit(w, "kerb", c, speed);
    wh.steer = wh.front ? Math.atan2(m.base * Math.tan(c.angle), m.base - wh.z * Math.tan(c.angle)) : 0;
    const cs = Math.cos(wh.steer), sn = Math.sin(wh.steer);
    const du = u - c.yawRate * wh.z, dv = v + c.yawRate * wh.x;
    wh.u = du * cs + dv * sn;
    wh.v = dv * cs - du * sn;
    wh.alpha = Math.atan2(wh.v, Math.max(Math.abs(wh.u), 2));
    wh.wet = w.goal?.test.pools && poolAt(w.goal.test, q2.s, q2.d, m.tyreWidth * 0.5) ? 1 : w.weather.at(q2.s, q2.d);
    const material = wh.surface === "gravel" ? 0.58 : wh.surface === "grass" ? 0.485 : kerb ? 0.91 - 0.16 * wh.wet : wh.surface === "paint" ? 0.985 - 0.33 * wh.wet : wh.surface === "paved" ? 0.885 : 1;
    const water = lerp(dry2, wet * tune.wet, wh.wet) * (1 - 0.13 * smooth(28, 62, speed) * sq(wh.wet) * (setup2.tyre === "wet" ? 0.16 : 1));
    const tempFactor = 1 - clamp(sq((wh.temp - 78) / 165), 0, 0.23);
    const loadFactor = clamp(1 - 0.067 * (wh.load / (mass * G * 0.25) - 1), 0.89, 1.08);
    wh.grip = tune.grip * material * water * tempFactor * loadFactor * (1 - wh.wear * 0.27);
    const maxForce = wh.load * wh.grip;
    const lock = cmd.hand && !wh.front;
    const axleTorque = lock ? 0 : torque * wh.drive + (wh.drive > 0 ? clamp((average[wh.front ? 0 : 1] - wh.omega) * 12, -170, 170) : 0);
    const locking = -wh.slip * Math.sign(wh.u);
    const absTarget = slipControl && Math.abs(wh.u) > 2.6 && c.brake > 0.03 && !lock ? smooth(slipControl === 2 ? 0.074 : 0.115, slipControl === 2 ? 0.159 : 0.22, locking) : 0;
    wh.abs = damp(wh.abs, absTarget, absTarget > wh.abs ? 94 : 24, dt);
    c.abs = Math.max(c.abs, wh.abs);
    const brake = lock ? Math.max(3100, maxForce * r + 1820) : c.brake * mass * G * 1.58 * r * 0.5 * (wh.front ? brakeBias : 1 - brakeBias) * (1 - wh.abs * 0.89) * tune.brakes * (setup2.brakes ? 1.15 : 1);
    const lateral = -friction(wh.alpha, 0.12217) * (lock ? 0.22 : 1);
    const old = wh.omega, free = old + dt * invI * axleTorque, bound2 = dt * invI * maxForce * r;
    const least = Math.max(Math.abs(wh.u), 3), stop = brake * dt * invI, push = dt * invI, side3 = lateral * lateral;
    let lo = approach(free - bound2, 0, stop), hi = approach(free + bound2, 0, stop);
    for (let k = -1, om = 0; k < 12; k++) {
      const a = friction((r * om - wh.u) / Math.max(least, Math.abs(om * r)), 0.11);
      const over = a * a + side3 < 0.999999 ? 1 : Math.max(1, Math.hypot(a, lateral));
      const after = approach(free - push * (a * maxForce / over) * r, 0, stop);
      if (k < 0) {
        if (after === 0) {
          lo = hi = 0;
          break;
        }
      } else if (om > after) hi = om;
      else lo = om;
      om = 0.5 * (lo + hi);
    }
    wh.omega = (lo + hi) * 0.5;
    wh.angle += wh.omega * dt;
    wh.slip = (r * wh.omega - wh.u) / Math.max(least, Math.abs(wh.omega * r));
    const rolling2 = wh.surface === "gravel" ? 0.165 : wh.surface === "grass" ? 0.066 : 0.013;
    const longitudinal = friction(wh.slip, 0.11);
    const mult = maxForce / (longitudinal * longitudinal + side3 < 0.999999 ? 1 : Math.max(1, Math.hypot(longitudinal, lateral)));
    wh.fx = longitudinal * mult;
    wh.fz = lateral * mult;
    const fx2 = wh.fx - rolling2 * wh.load * clamp(wh.u, -1, 1);
    const xforce = fx2 * cs - wh.fz * sn, zforce = fx2 * sn + wh.fz * cs;
    long += xforce;
    lat += zforce;
    yaw += wh.x * zforce - wh.z * xforce;
    const work = Math.abs(wh.fx * (wh.omega * r - wh.u)) + Math.abs(wh.fz * wh.v);
    wh.temp = clamp(wh.temp + dt * (work * 32e-5 + (w.weather.air - wh.temp) * (2e-3 + 85e-6 * speed + 0.011 * wh.wet) + 7e-3 * speed), 15, 185);
    wh.disc = clamp(wh.disc + dt * (Math.min(brake, maxForce * r) * Math.abs(wh.omega) * 89e-5 - (wh.disc - w.weather.air) * (0.02 + 1e-3 * speed)), 18, 960);
    wh.wear = clamp(wh.wear + dt * tune.wear * (work * 12e-8 + speed * 5e-6) * (setup2.tyre === "wet" && wh.wet < 0.2 ? 2.4 : 1));
    c.wet += wh.wet * 0.25;
    c.slip = Math.max(c.slip, Math.hypot(wh.slip, wh.alpha));
    c.heat = Math.max(c.heat, wh.disc);
  }
  const drag = (setup2.aero ? 1.04 : 1) * m.drag * (1 - 0.24 * c.draft * tune.draft) * speed;
  long -= u * drag;
  lat -= v * drag;
  c.ax = damp(c.ax, long / mass, 10, dt);
  c.az = damp(c.az, lat / mass, 10, dt);
  c.vx += ((co * long - si * lat) / mass - G * (p.slope * p.fx - p.bank * p.fz)) * dt;
  c.vz += ((si * long + co * lat) / mass - G * (p.slope * p.fz + p.bank * p.fx)) * dt;
  c.yawRate = clamp((c.yawRate + yaw * dt / yawInertia(c)) * Math.exp(-dt * 0.27), -maxYawRate, maxYawRate);
  if (speed < 0.29 && c.gas < 0.02 && (c.brake > 0.05 || cmd.hand || speed < 8e-3 && Math.abs(p.slope) < 0.012)) {
    c.vx = c.vz = c.yawRate = 0;
    for (const wh of c.wheels) wh.omega = 0;
  }
  c.x += dt * c.vx;
  c.z += dt * c.vz;
  c.yaw = angle(c.yaw + c.yawRate * dt);
  velocity(c);
  c.dist += dt * c.speed;
  suspension(c, dt);
}


// src/director/negative.ts
function cameraPosition5(p) {
  const a = p.frame, i = p.selected, v = a.subjects[i], [x, y, z] = p.eye;
  const d = cars_default[a.spec.grid[i].model], offset = d.base * (1 - d.front) - d.axles[0];
  const dx2 = x - v.x - offset * Math.cos(v.yaw), dz = z - v.z - offset * Math.sin(v.yaw);
  let base2 = 0;
  if (!a.garage) {
    const u = course(a.spec.route, a.spec.reverse).project(x, z, v.s, 37);
    base2 = height(u, u.d);
  }
  return { range: Math.hypot(dx2, dz), height: y - base2 };
}
var vector = (p, n) => Array.isArray(p) && p.length === n && Array.from(p).every(Number.isFinite);
var kinds = ["road", "kerb", "paint", "grass", "gravel", "paved", "pit"];
function jpegSource(s) {
  const prefix = "data:image/jpeg;base64,";
  if (typeof s !== "string" || s.length < 121 || !s.startsWith(prefix + "/9j/") || (s.length - prefix.length) % 4 !== 0) return false;
  const data = s.slice(prefix.length);
  if (/[^A-Za-z0-9+/=]/.test(data) || data.slice(0, -2).includes("=")) return false;
  try {
    return atob(data.slice(-8)).endsWith("ÿÙ");
  } catch {
    return false;
  }
}
function validFrame(p) {
  if (!p || p.version !== 1 || !vector(p.eye, 3) || !vector(p.rotation, 4) || !Number.isFinite(p.stamp) || p.stamp < 0 || p.stamp > 864e13 || !validLens(p.lens) || !Number.isInteger(p.selected) || !Number.isSafeInteger(p.width) || p.width < 1 || !Number.isSafeInteger(p.height) || p.height < 1) return false;
  const a = p.frame;
  if (!a || !validSpec(a.spec) || !times.includes(a.light) || p.selected < 0 || p.selected >= a.spec.grid.length || ![a.time, a.clock, a.cloud, a.rain, a.average, a.offset ?? 0, a.strength ?? 1].every(Number.isFinite) || !(a.wet instanceof Float32Array) || a.wet.length !== Math.ceil(course(a.spec.route, a.spec.reverse).L / 4) * 7 || a.time < 0 || a.time > 1e9 || Math.abs(a.offset ?? 0) > 1e9 || (a.strength ?? 1) < 0 || (a.strength ?? 1) > 6 || [a.rain, a.cloud, a.average].some((q2) => q2 < 0 || q2 > 1.001) || !a.wet.every((v) => v >= 0 && v <= 1.001) || typeof a.spot !== "string" || typeof a.garage !== "boolean" || a.plate !== void 0 && typeof a.plate !== "boolean" || a.garage !== (a.spot === "garage") || a.spot !== "race" && a.spec.grid.length !== 1 || !["race", "garage", ...spots_default.map((s) => s.id)].includes(a.spot)) return false;
  if (a.omega !== void 0 && (!Array.isArray(a.omega) || a.omega.length !== a.spec.grid.length || !Array.from(a.omega).every((rate2) => vector(rate2, 4) && rate2.every((n) => Math.abs(n) < 5e3)))) return false;
  if (a.spot !== "race" && p.lens.shutter) return false;
  const m = a.marks;
  if (m) {
    if (!Number.isInteger(m.last) || !Array.isArray(m.slots) || m.slots.length > 160 || !Array.isArray(m.impacts) || m.impacts.length > 36) return false;
    if (!m.slots.every((s) => Array.isArray(s) && s.length <= a.spec.grid.length && s.every((t2, i) => !t2 || t2.car === i && [t2.x, t2.z, t2.vx, t2.vz, t2.time, t2.speed, t2.rubber, t2.brake, t2.serial].every(Number.isFinite) && Array.isArray(t2.patch) && t2.patch.length === 4 && Array.from(t2.patch).every((p2) => p2 && kinds.includes(p2.kind) && [p2.x, p2.y, p2.z, p2.slide, p2.wet].every(Number.isFinite))))) return false;
    if (!Array.from(m.impacts).every((t2) => t2 && [t2.x, t2.y, t2.z, t2.t, t2.nx, t2.nz, t2.vx, t2.vz, t2.power].every(Number.isFinite))) return false;
  }
  return Array.isArray(a.subjects) && a.subjects.length === a.spec.grid.length && Array.from(a.subjects).every(validPose) && Array.isArray(a.tyres) && a.tyres.length === a.subjects.length && Array.from(a.tyres).every((x) => tyreNames.includes(x));
}
function freeze(w, f, clock2 = 1) {
  const a = w.weather, film = tracks(w);
  const subjects2 = w.cars.map((c) => tween(c.prev, c.now, f));
  const tyres = w.cars.map((c) => c.setup.tyre);
  return structuredClone({
    spec: { ...w.spec, weather: a.kind },
    subjects: subjects2,
    omega: wheelRates(w),
    tyres,
    spot: "race",
    garage: false,
    light: w.spec.light,
    time: w.time,
    clock: clock2,
    cloud: a.cloud,
    rain: a.rain,
    average: a.average,
    wet: a.field,
    offset: a.offset,
    strength: w.tune.rain,
    marks: { last: film.last, slots: film.slots, impacts: film.impacts },
    goal: w.goal || void 0
  });
}
function park2(car2, spot, light4, weather = "clear") {
  const q2 = spots_default.find((x) => x.id === spot);
  const spec = event({ id: "practice", model: car2.model, route: q2?.route ?? "coast", light: light4, weather, startS: q2?.s ?? 0, startV: 0, look: car2.look, setup: car2.setup });
  const w = makeWorld(spec);
  w.time = 19.24;
  w.tick = Math.round(w.time * 120);
  const print2 = freeze(w, 1);
  print2.spot = spot;
  if (!q2) {
    print2.garage = true;
    Object.assign(print2.subjects[0], { x: 0, y: 0, z: 0, yaw: -0.854, pitch: 0, roll: 0, steer: -0.114, spin: [0.25, 0.25, 0.12, 0.12] });
  }
  return print2;
}
function revive(print2) {
  const w = makeWorld(structuredClone(print2.spec));
  w.tick = Math.round(print2.time * 120);
  w.time = print2.time;
  if (print2.goal && w.goal) Object.assign(w.goal, { ...print2.goal, test: w.goal.test });
  const a = w.weather;
  a.offset = print2.offset ?? 0;
  w.tune.rain = print2.strength ?? 1;
  a.rain = print2.rain;
  a.cloud = print2.cloud;
  a.average = print2.average;
  a.field.set(print2.wet);
  a.version++;
  for (const [i, c] of w.cars.entries()) {
    const q2 = structuredClone(print2.subjects[i]);
    const { x, y, z, s, d, yaw, pitch: pitch2, roll, speed, steer, serial, invuln } = q2;
    c.raw.hand = !!q2.hand;
    Object.assign(c, {
      x,
      y,
      z,
      s,
      d,
      yaw,
      pitch: pitch2,
      roll,
      speed,
      angle: steer,
      shield: invuln,
      serial,
      gear: q2.gear,
      shift: q2.shift,
      fromGear: q2.fromGear,
      reach: q2.reach,
      handle: q2.handle,
      rpm: q2.rpm,
      vx: q2.vx,
      vz: q2.vz,
      yawRate: q2.yawRate,
      gas: q2.gas,
      brake: q2.brake,
      slip: q2.slip,
      wet: q2.wet,
      heat: q2.heat,
      ax: q2.accel,
      az: q2.sideForce
    });
    c.p = w.track.project(x, z, s);
    c.service.tyre = q2.booking ?? print2.tyres[i];
    c.setup.tyre = print2.tyres[i];
    c.service.jack = q2.jack;
    c.service.state = q2.pit ?? "out";
    c.service.elapsed = Math.max(0, q2.boxTime);
    c.wheels.forEach((t2, j) => {
      t2.disc = q2.discs?.[j] ?? q2.heat;
      t2.angle = q2.spin[j];
      t2.omega = print2.omega?.[i]?.[j] ?? 0;
    });
    c.now = c.prev = q2;
  }
  if (print2.marks) Object.assign(tracks(w), structuredClone(print2.marks));
  return w;
}


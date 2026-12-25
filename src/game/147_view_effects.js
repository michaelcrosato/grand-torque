// src/view/effects.ts
var wind = { x: -2.13, z: 0.97 };
/** Five numbers for each raindrop: how fast and how big it is, and where it starts. They never change, so they're worked out once. */
var dropSeeds;
function raindrops() {
  if (!dropSeeds) {
    dropSeeds = new Float64Array(6750 * 5);
    for (let i = 0, k = 0; i < 6750; i++) for (const seed of [421, 661, 613, 54, 183]) dropSeeds[k++] = hash(i, seed);
  }
  return dropSeeds;
}
/** How bright the road is ahead of a car's headlights: by metres from its nose, and across from edge to edge. */
var lit = [[1, 0], [4, 0.12], [8, 0.45], [13, 0.84], [20, 1], [28, 0.78], [37, 0.34], [49, 0]];
var litAcross = [[-1, 0], [-0.72, 0.17], [-0.38, 0.72], [0, 1], [0.38, 0.72], [0.72, 0.17], [1, 0]];
var Effects = class {
  pool;
  live;
  poses = [];
  frames = [];
  tip = { rubber: 0, patch: [patch(), patch(), patch(), patch()] };
  wetness = 0;
  value = 1;
  dark = 0;
  stats = { skid: 0, spray: 0, dust: 0, smoke: 0, spark: 0, rain: 0, glow: 0, exhaust: 0 };
  constructor(parent, fast) {
    this.fast = fast;
    this.pool = new Sprites(parent, fast ? 5760 : 11776);
  }
  begin(w, poses, cars3) {
    for (let i = 0; i < cars3.length; i++) {
      const body = cars3[i].body;
      body.updateWorldMatrix(true, false);
      this.frames[i] = body.matrixWorld;
    }
    this.frames.length = cars3.length;
    this.live = tracks(w);
    this.live.update(poses);
    this.poses = poses;
    this.wetness = w.weather.average;
    this.dark = w.spec.light === "night" ? 1 : w.spec.light === "dusk" ? 0.543 : w.spec.light === "sunset" ? 0.249 : 0;
    this.value = 1 - this.dark * 0.79 - 0.12 * w.weather.cloud;
  }
  /** `still`: the camera stands beside the road, it doesn't travel with the car. */
  draw(w, cam, focus, inside = false, mirror = false, still = false) {
    const h = this.live;
    const pool = this.pool, t2 = w.time, stats = this.stats;
    stats.skid = stats.spray = stats.smoke = stats.dust = stats.spark = stats.rain = stats.glow = stats.exhaust = 0;
    pool.begin(cam);
    const own2 = this.poses[focus];
    if (this.fast && this.dark > 0.3 && !mirror && cam.isPerspectiveCamera && w.cars[focus].active && own2.boxTime < 0) this.headlit(w, own2, w.cars[focus].data, 0.6 * this.dark * lightNeed(w, own2) * (1 - 0.6 * shelter(w.track, own2.s)));
    this.lights(w, t2, focus, inside, mirror);
    h.visit((a, b, age2, seed) => {
      const dx2 = a.x - pool.camera.x, dz = a.z - pool.camera.z;
      const dist = sq(dx2) + sq(dz);
      if (dist > 145 ** 2 || dx2 * pool.view.x + dz * pool.view.z < -14 || age2 > 1.32 && !b) return;
      const own = a.car === focus;
      for (let i = 0; i < 4; i++) {
        const m = a.patch[i], gravel = m.kind === "gravel" || m.kind === "grass";
        if (b && !gravel && m.slide > 0.144 && m.wet < 0.91) this.rubber(a, b, i, age2);
        if (age2 > 1.23 || own && inside && age2 < 0.08 || !gravel && m.wet < 0.056 && m.slide < 0.271) continue;
        this.plume(m, a, age2, seed + i * 758, gravel, own, inside || mirror);
      }
    });
    this.fresh(w);
    for (const spark of h.impacts) {
      const age2 = t2 - spark.t;
      if (age2 < 0 || age2 > 0.679) continue;
      for (let i = 0; i < 27; i++) {
        const u = hash(Math.round(spark.t * 900), i), v = hash(i, 137);
        const d = smooth(0.459 + v * 0.164, 7e-3, age2);
        if (!d) continue;
        const force = clamp(spark.power, 0.2, 19);
        const x = spark.vx * (0.33 + u * 0.7) + spark.nx * (0.67 + v * force * 0.435), z = spark.vz * (0.36 + u * 0.739) + spark.nz * (0.67 + v * force * 0.429);
        const y = 0.94 + hash(i, 732) * 2.935;
        const s = 0.011 + v * 0.022;
        pool.streak(spark.x + x * age2, spark.y + y * age2 - 6.32 * age2 * age2, spark.z + z * age2, x * s, (y - 13 * age2) * s, z * s, 0.017, 6, 1.195, 0.138, d);
        this.stats.spark++;
      }
    }
    this.rain(w, focus, inside, mirror, still);
    pool.end();
  }
  /** Tyres leave a mark twenty times a second. From the last one on, it goes to where the tyre is now. */
  fresh(w) {
    const { live, poses, pool, tip } = this, marks = live.slots[mod(live.last, history)];
    if (marks) for (let i = 0; i < marks.length; i++) {
      const b = marks[i], c = w.cars[i], p = poses[i];
      if (!b || c.ghost || !c.active || b.serial !== p.serial || p.speed < 1.83 || sq(p.x - pool.camera.x) + sq(p.z - pool.camera.z) > 145 ** 2) continue;
      tip.rubber = b.rubber;
      for (let j = 0; j < 4; j++) {
        const q2 = b.patch[j], m = tip.patch[j];
        if (q2.slide < 0.144) continue;
        updatePatch(p, c, w, j, m);
        const along = (m.x - q2.x) * b.vx + (m.z - q2.z) * b.vz;
        if (m.slide > 0.144 && m.wet < 0.91 && m.kind !== "gravel" && m.kind !== "grass" && along > 0 && along < 4 * sq(b.speed) * DT * 6) this.rubber(tip, b, j, 0);
      }
    }
  }
  rubber(a, b, i, age2) {
    const p = a.patch[i], q2 = b.patch[i];
    const power = smooth(0.144, 0.42, p.slide);
    const alpha = power * (1 - p.wet) * smooth(7.91, 2, age2) * 0.735;
    if (alpha < 7e-3) return;
    const dx2 = p.x - q2.x, dz = p.z - q2.z, dy2 = p.y - q2.y;
    const ratio2 = a.rubber * 0.53 / Math.max(0.016, Math.hypot(dx2, dz));
    this.pool.quad(
      tread,
      (p.x + q2.x) * 0.5,
      (p.y + q2.y) * 0.5,
      (p.z + q2.z) * 0.5,
      -dz * ratio2,
      0,
      dx2 * ratio2,
      dx2 * 0.529,
      dy2 * 0.529,
      dz * 0.529,
      8e-3,
      7e-3,
      8e-3,
      alpha
    );
    this.stats.skid++;
  }
  plume(p, a, age2, seed, gravel, own, cabin) {
    const pool = this.pool, wet = p.wet, smoke = !gravel && wet < 0.14;
    const spray = !gravel && !smoke;
    const power = smooth(2, 21, a.speed) * (spray ? smooth(0.06, 0.872, wet) : smoke ? smooth(0.27, 0.78, p.slide) : p.kind === "grass" ? 0.42 : 1);
    if (power < 0.018) return;
    const life = (spray ? 0.918 : 1.205) * lerp(0.72, 1.1, hash(seed, 2));
    if (age2 > life) return;
    const x = hash(seed, 11) - 0.5, z = hash(seed, 23) - 0.5;
    const v = hash(seed, 37), s = age2 / life, fall = smooth(1, 0.162, s);
    const drag = (1 - Math.exp(-age2 * 4)) * (spray ? 0.039 : 0.023);
    const xx = p.x + a.vx * drag + age2 * (4.61 * x - 1.83), zz = p.z + a.vz * drag + age2 * (4.12 * z + 0.947);
    const rise2 = (0.735 + v * 0.624) * smooth(-0.21, 0.857, s);
    const h = spray ? 0.214 + clamp(a.speed * 0.023, 0.05, 1.24) : gravel ? 1.235 : 1.127;
    const size4 = (spray ? 0.284 + 1.894 * s : 0.348 + 2.13 * s) * (0.968 + v * 0.407);
    const y = p.y + 0.069 + rise2 * h + size4 * 0.226;
    const dist = Math.sqrt(sq(pool.camera.x - xx) + sq(pool.camera.z - zz) + sq(pool.camera.y - y));
    const near = spray ? smooth(cabin ? 1.8 : 0.91, own ? 5.27 : 3.6, dist) : smooth(own ? cabin ? 2.45 : 1.286 : 0.526, own ? 5.1 : 2.538, dist);
    const thin = spray ? lerp(1, 0.5, smooth(0.092, 0.857, s)) : 1;
    let opacity = near * thin * fall * power * (gravel ? 0.242 : smoke ? 0.184 : own ? 0.081 : 0.077);
    if (opacity < 4e-3) return;
    const day = this.value;
    const light4 = day * (0.71 + v * 0.368);
    const red = gravel ? 0.674 : spray ? 0.607 : 1, green2 = gravel ? 0.41 : spray ? 0.723 : 1, blue10 = gravel ? 0.214 : spray ? 0.84 : 0.985;
    const braking = spray ? a.brake * smooth(0.47, 0.024, age2) : 0;
    if (spray) opacity *= 0.985 + this.dark * 0.038;
    const dr = light4 * red + braking * 0.337, dg = light4 * green2, db = light4 * blue10;
    pool.face(puff, xx, y, zz, size4, size4 * (spray ? 0.674 : 0.784), dr, dg, db, opacity);
    if (age2 < 0.577) {
      const dy2 = 0.23 + 0.31 * age2;
      const along = 0.0435 * (1 + 0.6 * age2), spread = size4 * (0.57 + 0.288 * hash(seed, 54));
      const ax = a.vx * along, az = a.vz * along;
      pool.quad(
        puff,
        xx - ax * 0.496,
        y - 0.073,
        zz - az * 0.496,
        ax,
        -dy2,
        az,
        pool.up.x * spread,
        pool.up.y * spread * 0.83,
        pool.up.z * spread,
        dr,
        dg,
        db,
        opacity * 1.073
      );
    }
    this.stats[gravel ? "dust" : smoke ? "smoke" : "spray"]++;
    if (age2 < 0.415 && (!smoke || gravel)) {
      const vx = a.vx * 0.139 + 6 * x, vz = a.vz * 0.139 + 6 * z;
      for (let j = 0; j < (spray ? 4 : 2); j++) {
        const u = hash(seed, j + 78), e2 = hash(seed, j + 415);
        const vy = 1.126 + e2 * 3.15;
        const dY = age2 * (vy - age2 * 4.613);
        const delta = age2 * (0.436 + u * 0.778);
        const val = gravel ? 0.261 + e2 * 0.136 : 1.14;
        const span5 = gravel ? 6e-3 : 0.014;
        pool.streak(
          p.x + vx * delta,
          p.y + 0.049 + dY,
          p.z + vz * delta,
          (vx - a.vx * 0.366) * span5,
          (vy - 9.31 * age2) * span5,
          (vz - a.vz * 0.366) * span5,
          9e-3 + e2 * 0.011,
          val * red,
          val * green2,
          val * blue10,
          opacity * (spray ? 3.682 : 1.89)
        );
      }
    }
  }
  /** What the headlights show of the road, for light graphics, where no lamp really shines (Beams): a carpet that lies on it. */
  headlit(w, p, d, power) {
    const { pool } = this, r = w.track, co = Math.cos(p.yaw), si = Math.sin(p.yaw), nose = envelope(d).front;
    // Seen from ahead, a lit road throws little of it back.
    power *= lerp(0.3, 1, smooth(-0.2, 0.7, pool.view.x * co + pool.view.z * si));
    let before;
    for (const [ahead, k] of lit) {
      const x = p.x + co * (nose + ahead), z = p.z + si * (nose + ahead), width = 2.6 + 0.27 * ahead;
      const q2 = r.project(x, z, p.s + ahead), along = co * q2.fx + si * q2.fz, across = co * q2.fz - si * q2.fx;
      const row2 = litAcross.map(([u, k2]) => {
        const v = u * width, d2 = q2.d + v * along;
        return [x - si * v, r.pos(q2.s + v * across, d2).y + 0.07, z + co * v, power * k * k2 * smooth(-0.5, 2, Math.min(q2.left + d2, q2.right - d2))];
      });
      if (before) for (let i = 1; i < row2.length; i++) pool.patch([before[i - 1], before[i], row2[i], row2[i - 1]], 0.3, 0.32, 0.35);
      before = row2;
    }
  }
  lights(w, t2, focus, inside, mirror) {
    const pool = this.pool, eye = pool.camera;
    if (this.dark > 0.3) for (const { bulb } of lamps(w.track)) {
      const { x, y, z } = bulb;
      const range = eye.distanceTo(bulb);
      if (range > 228 || eye.y > y + 0.56) continue;
      const power = this.dark * smooth(228, 74, range) * (0.54 + 0.46 * w.weather.cloud);
      const size4 = 1.75 + range * 0.012;
      pool.face(shine2, x, y - 0.147, z, size4, size4 * 0.88, 2.22, 1.62, 0.946, power * 0.285);
      pool.face(shine2, x, y - 0.102, z, size4 * 1.68, 0.089 + range * 2e-3, 2.97, 2.33, 1.52, power * 0.314);
    }
    for (let i = 0; i < this.poses.length; i++) {
      const c = w.cars[i], p = this.poses[i];
      if (!c.active || c.ghost || i === focus && (inside || mirror)) continue;
      const dx2 = eye.x - p.x, dz = eye.z - p.z;
      const distance4 = Math.hypot(dx2, dz);
      if (distance4 > 161 || pool.view.x * dx2 + pool.view.z * dz > 7) continue;
      const d = c.data, co = Math.cos(p.yaw), si = Math.sin(p.yaw);
      const facing = (co * dx2 + si * dz) / Math.max(0.4, distance4);
      const fade = smooth(161, 82, distance4);
      const frame2 = this.frames[i];
      const { front, rear } = lights[c.entry.model];
      const tail2 = d.body[0][0] - rear[3], nose = d.body.at(-1)[0] + 0.083;
      const beam2 = lightNeed(w, p);
      const stop = smooth(0.031, 0.13, p.brake);
      const reflection = clamp(p.wet + 0.32 * w.weather.rain);
      for (const sign of [-1, 1]) {
        if (facing < -0.052) {
          const z = rear[0] * sign;
          const { x, y, z: Z3 } = V(tail2, rear[1], z).applyMatrix4(frame2);
          const power = (0.128 + stop * 0.622 + beam2 * 0.243) * smooth(0.052, 0.713, -facing) * fade;
          const width = rear[2] * 0.9 + 0.136 + 0.268 * power + 33e-4 * distance4;
          const height3 = (c.entry.model === "leto" ? 0.27 : 0.156) + 0.245 * power + 21e-4 * distance4;
          pool.face(shine2, x, y, Z3, width, height3, 3.67, 0.022, 9e-3, power * 0.329);
          this.stats.glow++;
          const intensity = reflection * power * (0.47 + 0.45 * beam2);
          if (intensity > 0.035) {
            const len = (0.47 + 1.97 * power) * (0.87 + 0.19 * hash(i, sign));
            const cx = x - co * len * 0.86, cz = Z3 - si * len * 0.86;
            const q2 = w.track.project(cx, cz, p.s);
            const floor3 = w.track.pos(q2.s, q2.d).y + 0.026;
            const slope2 = co * q2.fx + si * q2.fz, yaw = co * q2.fz - si * q2.fx;
            const gradient = q2.slope * slope2 - yaw * Math.tan(q2.bank), cross2 = q2.slope * yaw + slope2 * Math.tan(q2.bank);
            pool.quad(
              shine2,
              cx,
              floor3,
              cz,
              -si * 0.53,
              0.53 * cross2,
              co * 0.53,
              co * len,
              len * gradient,
              si * len,
              3.96,
              0.024,
              4e-3,
              intensity * 0.461
            );
          }
        }
        if (facing > 0.052 && beam2 > 0.044) {
          const z = front[0] * sign;
          const { x, y, z: Z3 } = V(nose, front[1], z).applyMatrix4(frame2);
          const intensity = smooth(0.052, 0.86, facing) * fade * beam2 * smooth(0, 0.6, co * (eye.x - x) + si * (eye.z - Z3));
          if (!intensity) continue;
          const height3 = 0.276 + 0.572 * intensity + 64e-4 * distance4;
          pool.face(shine2, x, y, Z3, height3 * 1.42, height3, 2.29, 2.99, 3.74, intensity * 0.289);
          if (intensity > 0.49) pool.face(shine2, x, y, Z3, height3 * 2.18, 0.031 + height3 * 0.049, 2.91, 3.58, 4.64, intensity * 0.367);
          this.stats.glow++;
        }
      }
      if (distance4 < 59 && facing < 0.184 && p.boxTime < 0) {
        const pressure = clamp(0.19 + 0.36 * p.gas + 0.45 * p.rpm / d.red);
        const flash = p.gear > 1 ? smooth(0.031, 0.079, p.shift) * smooth(0.56, 0.689, p.rpm / d.red) : 0;
        const axis = V(-1, 0, 0).transformDirection(frame2);
        const windage = 1 - 0.93 * shelter(w.track, p.s);
        const vx = (p.vx ?? p.speed * co) - windage * wind.x, vz = (p.vz ?? p.speed * si) - windage * wind.z;
        const vy = p.speed * Math.sin(p.pitch);
        const strength = smooth(59, 35, distance4) * smooth(0.184, -0.276, facing);
        for (const [k, nozzle] of outlets[c.entry.model].entries()) {
          const { x, y, z } = V(nozzle.x - 2e-3, nozzle.y, nozzle.z).applyMatrix4(frame2);
          const start2 = t2 + 0.072 * i + 0.0239 * k;
          const pulse = 0.5 + 0.5 * Math.sin(41.29 * start2 + 0.38 * Math.sin(26 * start2));
          const r = nozzle.r - nozzle.wall;
          if (flash > 0.01) {
            const heat = flash * (0.712 + 0.288 * pulse);
            const lit = heat * strength, e2 = frame2.elements;
            const h = r * 1.294;
            pool.quad(shine2, x, y, z, e2[4] * h, e2[5] * h, e2[6] * h, e2[8] * h, e2[9] * h, e2[10] * h, 6.78, 1.12, 0.095, 0.734 * lit);
            pool.quad(puff, x, y, z, e2[4] * r, e2[5] * r, e2[6] * r, e2[8] * r, e2[9] * r, e2[10] * r, 7.42, 2.18, 0.582, 0.852 * lit);
            const len = heat * (0.061 + 2.59 * r);
            const n = distance4 < 8 ? 14 : 7;
            for (let j = 1; j <= n; j++) {
              const f = j / n, a = f * len;
              const swirl = 94.8 * start2 - 12.17 * f;
              const side2 = r * f * (0.231 * Math.sin(swirl) + 0.123 * Math.sin(swirl * 1.71 + 2));
              const lift = r * f * (0.135 * Math.cos(swirl) + f * 0.52 + 0.163 * Math.cos(1.84 * swirl));
              const X3 = x + a * axis.x + side2 * e2[8], Y3 = y + a * axis.y + lift, Z3 = z + a * axis.z + side2 * e2[10];
              const body = 1.034 + 0.138 * Math.sin(34 * f - 112 * start2) - 0.879 * smooth(0.242, 1, f);
              const size4 = Math.min(0.86 * a, r * body), outer = smooth(0.119, 0.686, f);
              const alpha = lit * (0.521 - 0.288 * f) * smooth(1.1, 0.694, f) * 14 / n;
              pool.face(puff, X3, Y3, Z3, size4, size4 * (1 + 0.29 * f), 5.97 - 2.74 * f, 1.6 - 1.371 * outer, 0.794 - 0.765 * outer, alpha);
            }
            pool.face(shine2, x + 0.38 * len * axis.x, y + 0.38 * len * axis.y, z + 0.38 * len * axis.z, 3.74 * r, 3.74 * r, 5.32, 0.66, 0.037, 0.297 * lit);
          }
          const span5 = 0.0647;
          for (let j = 0; j < 5; j++) {
            const age2 = mod(start2, span5) + j * span5, life = age2 / (span5 * 5);
            const loss = age2 - (1 - Math.exp(-age2 * 14)) / 14;
            const lag = 0.431 * loss;
            const aft = (1.89 + 2.673 * pressure) * (age2 - loss);
            const size4 = (r * 0.819 + 0.078 * pressure + 0.067) * (0.32 + 1.98 * life);
            const tone = this.value * 0.645;
            const opacity = (0.038 + 0.024 * pulse + flash * 0.18 + 0.027 * p.wet) * sq(1 - life);
            pool.face(
              puff,
              x + axis.x * aft - vx * lag,
              y + axis.y * aft - vy * lag + 0.178 * sq(life),
              z + axis.z * aft - vz * lag,
              size4,
              size4 * 0.92,
              tone + flash * 0.206,
              tone,
              tone * 0.97,
              opacity * strength
            );
          }
          this.stats.exhaust++;
        }
      }
    }
  }
  rain(w, focus, inside, mirror, still) {
    const p = this.poses[focus], amount = w.weather.rain;
    if (!p || amount < 4e-3) return;
    const pool = this.pool, q2 = pool.camera, v = pool.view, t2 = w.time, r = w.track;
    // Near a tunnel each drop has to know for itself whether it falls inside: from the one one sees the other.
    const here = r.project(q2.x, q2.z, p.s, 9 + Math.ceil(Math.hypot(q2.x - p.x, q2.z - p.z) / r.ds));
    const roofs = [-20, 0, 20].map((ds) => shelter(r, here.s + ds));
    if (Math.min(...roofs) === 1) return;
    const roof = Math.max(...roofs) > 0, d = w.cars[focus].data, ahead = d.base * (1 - d.front) - d.axles[0];
    const n = Math.round(amount * (mirror ? 1937 : pool.n < 7500 ? 4150 : 6750));
    const length7 = mirror ? 20 : 29, height3 = 16;
    const rainX = wind.x, rainZ = wind.z;
    const vx = rainX - (still ? 0 : p.vx ?? 0), vz = rainZ - (still ? 0 : p.vz ?? 0);
    const head = lightNeed(w, p);
    const co = Math.cos(p.yaw), si = Math.sin(p.yaw);
    const own = raindrops();
    // How far the wind and the car have moved the whole cloud: the same for every drop.
    const ox = mod(rainX * t2 - q2.x, length7), oz = mod(rainZ * t2 - q2.z, length7);
    for (let i = 0, k = 0; i < n; i++, k += 5) {
      const a = own[k], b = own[k + 1];
      const vy = -10.01 - 4.97 * a;
      let x = length7 * own[k + 2] + ox, z = length7 * own[k + 3] + oz, y = own[k + 4] + (vy * t2 - q2.y) / height3;
      x = (x < length7 ? x : x - length7) - 0.5 * length7;
      z = (z < length7 ? z : z - length7) - 0.5 * length7;
      y = (y - Math.floor(y) - 0.5) * height3;
      const depth = x * v.x + y * v.y + z * v.z;
      if (depth < (inside || mirror ? 1.766 : 0.639) || depth > length7 * 0.53 || y < -q2.y + p.y - 3 || Math.abs(x * pool.right.x + z * pool.right.z) > depth * 2.47 + 0.24) continue;
      if (roof && Math.abs(here.d + z * here.fx - x * here.fz) < 14 && shelter(r, here.s + x * here.fx + z * here.fz) > a) continue;
      const size4 = 339e-5 + 67e-4 * b;
      const mask = smooth(length7 * 0.49, 6, Math.sqrt(x * x + z * z)) * smooth(inside ? 1.67 : 0.573, 3.9, depth);
      if (mask < 8e-3) continue;
      const px2 = x + q2.x - p.x, pz = z + q2.z - p.z;
      const forward = co * px2 + si * pz, side2 = co * pz - si * px2;
      const high = y + q2.y - p.y - forward * p.pitch;
      // Not in the car.
      if (high < d.glass[4] && Math.abs(side2) < d.width * 0.43 && forward > d.glass[3] + ahead && forward < d.glass[0] + ahead) continue;
      const lit = head * smooth(1.99, 5, forward) * smooth(3.4, 1.33, high) * smooth(4.3, 2, Math.abs(side2));
      const light4 = this.value * (1.095 + 0.98 * a) + lit * 2.63;
      const opacity = mask * (0.133 + 0.299 * b + lit * 0.296);
      pool.streak(q2.x + x, q2.y + y, q2.z + z, vx * size4, vy * size4, vz * size4, 9e-3 + 0.01 * b, light4 * 0.88, light4 * 0.923, light4, opacity);
      this.stats.rain++;
    }
  }
};


// src/sim/ai.ts
// How rivals drive. Thirty times a second each looks at who is near, picks the part of the road that gets it furthest, and
// steers and brakes for what its tyres can really do. Whoever ends up facing a wall or a standing car backs out of it.
function steeringRange(w, speed) {
  return w.tune.lock * Math.PI / 180 / (1 + 252e-5 * speed * speed);
}
/** What the road's grip allows this car, as a share of the speed one G allows. */
var gripNow = (w, c) => gripScale(w, c, w.weather.at(c.s, c.d)) * w.tune.pace;
/**
 * Rivals race whoever is playing: never faster than they can, and near the player's own pace when that's slower. Each has a
 * place it wants, some seconds ahead or behind, the quickest car and driver in front. A steady player ends among the first
 * three, and has the last lap to win.
 */
function easeOff(w, c) {
  const b = c.brain;
  if (w.auto || w.goal || c.entry.seat >= 0 || c.timing.finish >= 0) return 1;
  // In a team race each has one of the players to race against, the quick and the slow.
  const human = w.order.find((o) => o.entry.seat >= 0 && (c.entry.pair < 0 || o.entry.id === c.entry.pair));
  if (!human) return b.ease;
  // Once every player is home, the rest drives home as quick as it can.
  if (human.timing.finish >= 0) return b.ease = w.cars.some((o) => o.entry.seat >= 0 && o.active && o.timing.finish < 0) ? b.ease : approach(b.ease, 1, 4 * DT * 0.06);
  if (b.want === void 0) {
    const quick = (o) => o.brain.pace * Math.pow(o.data.power / o.data.mass, 0.15);
    b.want = 2 - 1.1 * w.cars.filter((o) => o.entry.seat < 0 && quick(o) > quick(c)).length;
  }
  const gap = interval(w, c, human);
  if (!Number.isFinite(gap)) return b.ease;
  b.gap += (gap - b.gap) * 2 * DT;
  // Near the player the difference in speed stays small: nobody should run into a rival that's letting them come closer.
  const goal = b.want - 2.6 * smooth(0.45, 0.95, human.s / (w.spec.laps * w.track.L)), parting = (gap - b.gap) / 2, most = 1.2 + 0.6 * Math.max(0, Math.abs(gap) - 3);
  b.ease = clamp(b.ease - 4 * DT * clamp(85e-4 * clamp(gap - goal, -most, most) + 0.14 * parting, -0.03, 0.03), 0.56, 1);
  return b.ease;
}
/** How fast each metre of the line can be driven at one G. A tyre that's cornering has that much less left to brake with. */
var plans = /* @__PURE__ */ new WeakMap();
function speedPlan(r) {
  let v = plans.get(r);
  if (v) return v;
  const n = r.n;
  plans.set(r, v = new Float32Array(n));
  for (let i = 0; i < n; i++) v[i] = Math.min(82, Math.sqrt(G / Math.max(1e-4, Math.abs(r.sample(i).lineK))));
  for (let i = 2 * n - 1; i >= 0; i--) {
    const p = r.sample(i), next = v[(i + 1) % n];
    const spare = Math.sqrt(Math.max(0, 1 - sq(next * next * p.lineK / G)));
    v[i % n] = Math.min(v[i % n], Math.sqrt(next * next + 2 * Math.max(0.8, 7 * spare + p.slope * G) * r.ds));
  }
  return v;
}
/** The slip at which a tyre holds best, in radians. More only slides. */
var bestSlip = 0.115;
var slipFor = (share) => Math.sign(share) * bestSlip * (1 - Math.sqrt(1 - Math.min(1, Math.abs(share))));
/** Everyone near enough to matter. A car that stands across the road is as wide as it is long. */
function company(w, c) {
  const r = w.track, me = envelope(c.data), u = Math.max(0, c.u), far = Math.max(46, u * 3.4 + 14), list = [];
  for (const o of w.cars) {
    if (o === c || !o.active || o.ghost || guided(o) && Math.abs(o.d) > o.p.half + 1.3) continue;
    const s = wrap(o.s - c.s, r.L);
    if (s < -30 || s > far) continue;
    const body = envelope(o.data), a = angle(o.yaw - o.p.yaw), co = Math.cos(a), si = Math.sin(a);
    const long = Math.abs(co) * body.half + Math.abs(si) * body.width, wide = Math.abs(si) * body.half + Math.abs(co) * body.width;
    const mid2 = s + body.center * co - me.center, along = o.vx * o.p.fx + o.vz * o.p.fz;
    const ahead = mid2 - long - me.half, behind = -mid2 - long - me.half;
    // Nobody can touch a car that has just been put back on the road; later they can.
    if (Math.max(o.shield, c.shield) > (ahead > 0 ? ahead / Math.max(1, u - along) : 0)) continue;
    list.push({ d: o.d + body.center * si, wide: wide + me.width + 0.32, ahead, behind, along, across: o.vz * o.p.fx - o.vx * o.p.fz, spun: co < 0.8, late: w.time < 10 && along < 1 });
  }
  return list;
}
/** Where that car is across the road `soon` seconds from now. One that has spun and drives back can be anywhere on the way there: what's nearest to `d`. */
function whereabouts(n, d, soon, most) {
  const goes = n.across * soon;
  return n.spun && Math.abs(n.across) > 1 ? clamp(d, n.d + Math.min(0, goes), n.d + Math.max(0, goes)) : n.d + clamp(goes, -most, most);
}
/** The bend a car sees that keeps `d` metres from the middle of the road. */
var bendAt = (p, d) => p.k / (1 - clamp(d * p.k, -0.7, 0.7));
/** Which part of the road to take. `hold` is a distance from its middle, or null for the line. */
function chooseLane(w, c, list, factor, top) {
  const r = w.track, brain = c.brain, p = c.p, me = envelope(c.data), u = Math.max(0, c.u), trait = rivals_default[c.entry.driver]?.trait;
  const edge3 = p.half - me.width - 0.4, walls = r.bounds(p), line5 = r.nearest(c.s + 8 + u * 0.5).line, bold = Math.max(0.3, w.tune.aggression);
  // Between whoever is beside it, or the walls.
  let lo = me.width + 0.45 - walls.left, hi = walls.right - me.width - 0.45;
  for (const n of list) if (n.ahead < 0.7 && n.behind < 0.7) {
    const at3 = n.d + clamp(n.across * 0.4, -1, 1);
    if (n.d > c.d) hi = Math.min(hi, Math.min(n.d, at3) - n.wide);
    else lo = Math.max(lo, Math.max(n.d, at3) + n.wide);
  }
  if (lo > hi) return { hold: clamp((lo + hi) / 2, -edge3, edge3), squeezed: true };
  const time = 3.2, bends = [6, 16, 28, 42].map((at3) => r.nearest(c.s + at3 * (0.5 + u / 40)));
  const inside = Math.sign(r.nearest(c.s + 30).k), bendy = Math.abs(r.nearest(c.s + 20).k) > 7e-3;
  let best = -Infinity, pick = null;
  // How far each lane gets it in the next three seconds, less what moving there costs.
  const weigh = (d, hold = d) => {
    if (d < lo - 0.01 || d > hi + 0.01) return;
    let speed = top, cost = 0.45 * Math.abs(d - line5);
    if (hold !== null) {
      for (const q2 of bends) speed = Math.min(speed, Math.sqrt(G / Math.max(1e-4, Math.abs(bendAt(q2, d)))) * factor + 2.5);
      if (trait === "inside" && bendy && d * inside > 0) cost -= 1.2;
      if (trait === "straight" && bendy) cost += 2.4;
      if (w.tune.aggression <= 0.09) cost += 30;
      cost /= bold;
    }
    const over = Math.abs(d) - edge3;
    if (over > 0.01) cost += 4 + (p.yard ? 5 : 8) * over;
    let room = Math.max(u, speed, 6) * time;
    for (const n of list) {
      if (n.ahead > -0.6) {
        const soon = clamp(Math.max(0, n.ahead) / Math.max(1, u - n.along), 0.4, 1.1);
        const there = whereabouts(n, d, soon, 1.8), off = c.d - there;
        if (Math.abs(d - there) < n.wide) room = Math.min(room, Math.max(0, n.ahead) + n.along * time);
        else if (Math.abs(off) < n.wide || off * (d - there) < 0) {
          // It has to get clear of this one first, and there may not be the time.
          const late = (n.wide - off * Math.sign(d - there)) / Math.max(0.6, crossing(u)) + 0.35 - Math.max(0, n.ahead) / Math.max(1, u - n.along);
          if (late > 0) {
            cost += Math.min(14, late * 5);
            // Its tail has to go by first. Round a car that stands or comes towards it there's time.
            if (Math.abs(off) >= n.wide && (n.along > 1 || n.late)) room = Math.min(room, Math.max(0, n.ahead) + n.along * time);
          }
        }
      } else if (n.behind > 0 && Math.abs(d - n.d) < n.wide && Math.abs(c.d - n.d) > n.wide - 0.35 && n.behind < 1 + (n.along - u) * 1.4) cost += 16;
    }
    const kept = hold === null ? brain.side === null : brain.side !== null && Math.abs(hold - brain.side) < 0.7;
    const value = room - cost - (kept ? 0 : 1.6 + (w.time < brain.until ? 5 : 0)) - 0.4 * Math.abs(d - c.d) * (u < 3 ? 0.4 : 1);
    if (value > best) {
      best = value;
      pick = hold;
    }
  };
  const held = clamp(line5, Math.max(lo, Math.min(-edge3, hi)), Math.min(hi, Math.max(edge3, lo)));
  weigh(held, Math.abs(held - line5) < 0.25 ? null : held);
  for (let k = -4; k <= 4; k++) weigh(edge3 * k / 4);
  // Just past whoever is in the way, over the verge if there's no other room.
  for (const n of list) if (n.ahead > -0.6 && n.ahead < 60 && u - n.along > (u < 3 ? 0.4 : 1.5) || n.ahead > -0.6 && n.ahead < 7 && n.along < 1.5) {
    weigh(n.d - n.wide - 0.12);
    weigh(n.d + n.wide + 0.12);
  }
  if (pick !== brain.side && (pick === null || brain.side === null || Math.abs(pick - brain.side) > 0.7)) brain.until = w.time + 0.9;
  return { hold: pick, squeezed: false };
}
/** How fast a car moves across the road, at most: gently at speed, at an angle at a crawl. */
var crossing = (speed) => Math.min(3.4, speed * lerp(0.6, 0.24, smooth(4, 12, speed)));
/** No faster than stops this car in time behind whoever is in its way. */
function mind(c, list, d, most, mu, standing) {
  const u = Math.max(0, c.u), sideways = Math.max(0.5, crossing(u) * 0.9), lean = Math.sin(angle(c.yaw - c.p.yaw)), nose = 2.1 * (lean - clamp(lean, -0.1, 0.1));
  for (const n of list) {
    if (n.ahead < -0.6) continue;
    const reach2 = Math.max(0, n.ahead) / Math.max(0.1, u - n.along), spun = n.spun && n.ahead > 0 && n.along < u, at3 = whereabouts(n, d, clamp(reach2, 0.4, spun ? 1.8 : 0.8), 1.5);
    // Whoever is spinning soon stands, wherever on the road that is.
    if (spun && sq(n.along) + sq(n.across) > 4) most = Math.min(most, Math.sqrt(121 + 0.4 * sq(Math.max(0, n.along)) + mu * G * n.ahead));
    // On its way round somebody who's late off the grid, a car stands at an angle: its nose needs the room.
    const now = n.wide - 0.12 - (n.late ? Math.min(Math.abs(c.d - at3), Math.abs(c.d + nose - at3), Math.abs(d + nose - at3)) : Math.abs(c.d - at3));
    // Past somebody in trouble it goes carefully: they may be about to move.
    if (n.ahead > 0 && n.along < 8 && n.along < 0.4 * u && Math.min(Math.abs(c.d - at3), Math.abs(d - at3)) < n.wide + 2.4) most = Math.min(most, Math.sqrt(sq(Math.max(0, n.along) + 13) + mu * G * n.ahead));
    if (now <= 0 && (c.d - at3) * (d - at3) < 0) {
      // Over to its other side, behind it.
      if (n.ahead < 0.7 || reach2 > (2 * n.wide - 0.24 - now) / sideways + 0.4) continue;
    } else {
      if (Math.abs(d - at3) > n.wide - 0.12 && (now <= 0 || reach2 > now / sideways + 0.4)) continue;
      if (now <= 0 && Math.abs(d - at3) > n.wide - 0.5) continue;
    }
    const pacing = Math.max(0, n.along), keep = lerp(standing, 1.1, clamp(pacing / 2.5)) + 0.15 * pacing;
    most = Math.min(most, n.ahead > keep ? Math.sqrt(pacing * pacing + 2 * 0.5 * mu * G * (n.ahead - keep)) : Math.max(0, pacing - 1.2 * (keep - n.ahead)));
  }
  return most;
}
/** How far this car, at x and z and facing `yaw`, is into a wall or somebody else. 0: it stands free. */
function pressed(w, c, others, x, z, yaw, walls) {
  const me = envelope(c.data), p = c.p, co = Math.cos(yaw), si = Math.sin(yaw), middle = (z - p.z) * p.fx - (x - p.x) * p.fz;
  const along = si * p.fx - co * p.fz, wide = Math.abs(co * p.fx + si * p.fz) * (me.width + 0.18), nose = along * (me.front + 0.13), tail2 = along * (me.rear - 0.13);
  let deep = Math.max(0, middle + Math.max(nose, tail2) + wide - walls.right, wide - middle - Math.min(nose, tail2) - walls.left);
  for (const o of others) deep = Math.max(deep, 0.1 - separation(me, envelope(o.data), o.x - x, o.z - z, yaw, o.yaw, 0).distance);
  return deep;
}
/** Where the car is after `length` metres on full lock (`turn` -1 or 1) or straight on, forwards or back. It turns about its rear axle. */
function arcTo(w, c, from, way, turn, length7) {
  const axle = c.data.base * c.data.front, yaw = from.yaw + way * turn * length7 * Math.tan(w.tune.lock * Math.PI / 180) / c.data.base * 0.92, mid2 = (from.yaw + yaw) / 2;
  return {
    x: from.x + axle * (Math.cos(yaw) - Math.cos(from.yaw)) + way * length7 * Math.cos(mid2),
    z: from.z + axle * (Math.sin(yaw) - Math.sin(from.yaw)) + way * length7 * Math.sin(mid2),
    yaw
  };
}
var inTheWay = (w, c, reach2) => c.shield > 0 ? [] : w.cars.filter((o) => o !== c && o.active && !o.ghost && !o.shield && !guided(o) && sq(o.x - c.x) + sq(o.z - c.z) < sq(reach2));
/** Free metres straight ahead, up to `most`. */
function clearAhead(w, c, others, from, most) {
  const walls = w.track.bounds(c.p);
  let deep = pressed(w, c, others, from.x, from.z, from.yaw, walls);
  for (let gone = 0.7; gone <= most; gone += 0.7) {
    const at3 = arcTo(w, c, from, 1, 0, gone), next = pressed(w, c, others, at3.x, at3.z, at3.yaw, walls);
    if (next > deep + 5e-3) return gone - 0.7;
    deep = Math.min(deep, next);
  }
  return most;
}
/** The quickest way out of a tight spot, as a parking assistant finds it: arcs forwards and back, until the road ahead is free. */
function wayOut(w, c) {
  const others = inTheWay(w, c, 20), walls = w.track.bounds(c.p), stride = 1.4, lie = (yaw) => Math.abs(angle(yaw - c.p.yaw)), been = /* @__PURE__ */ new Set();
  const start2 = { x: c.x, z: c.z, yaw: c.yaw, way: Math.abs(c.u) > 0.5 ? Math.sign(c.u) : Math.sign(c.gear), turn: 0, cost: 0, before: null, deep: pressed(w, c, others, c.x, c.z, c.yaw, walls) };
  start2.left = lie(c.yaw) * 1.3;
  const open = [start2];
  let nearest = start2, goal = null;
  for (let n = 0; n < 240 && open.length && !goal; n++) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i].cost + open[i].left < open[k].cost + open[k].left) k = i;
    const a = open[k];
    open[k] = open[open.length - 1];
    open.pop();
    const key2 = Math.round(a.x) + 4096 * Math.round(a.z) + 16777216 * (Math.round(angle(a.yaw) / 0.36) + 16) * a.way;
    if (been.has(key2)) continue;
    been.add(key2);
    if (a.before && a.way > 0 && a.left < 0.5 && clearAhead(w, c, others, a, 5.6) > 5) {
      goal = a;
      break;
    }
    if (a.left < nearest.left - 0.2) nearest = a;
    for (const way of [1, -1]) for (const turn of [-1, 0, 1]) {
      const half2 = arcTo(w, c, a, way, turn, stride / 2), first = pressed(w, c, others, half2.x, half2.z, half2.yaw, walls);
      if (first > a.deep + 5e-3) continue;
      const end2 = arcTo(w, c, a, way, turn, stride), deep = pressed(w, c, others, end2.x, end2.z, end2.yaw, walls);
      if (deep > Math.min(first, a.deep) + 5e-3) continue;
      // About three metres a second, and a second and a half to stop and set off the other way.
      open.push({ ...end2, way, turn, before: a, deep, left: lie(end2.yaw) * 1.3, cost: a.cost + stride / 3 + (way === a.way ? 0 : 1.5) + (turn === a.turn ? 0 : 0.15) });
    }
  }
  const moves = [];
  for (let a = goal || nearest; a.before; a = a.before) {
    if (moves[0]?.way === a.way && moves[0].turn === a.turn) moves[0].length += stride;
    else moves.unshift({ way: a.way, turn: a.turn, length: stride });
  }
  return moves.length ? moves : null;
}
/** In reverse the pedals change places, while the car goes backwards. And reverse goes in only when the brake has been let go for a moment. */
function halt(c, cmd) {
  cmd[c.gear < 0 && c.u <= 0 ? "gas" : "brake"] = c.speed > 0.3 ? 0.9 : 0;
}
function crawl(c, cmd, way, push) {
  if (c.u * way < -0.3) halt(c, cmd);
  else if (way > 0) cmd.gas = push;
  else if (c.gear > 0 && !c.canReverse) cmd.brake = c.speed > 1 ? 1 : 0;
  else cmd.brake = push;
}
/** Carries a way out through, move by move, and says when it's done or no longer possible. */
function backOut(w, c, cmd) {
  const brain = c.brain, m = brain.moves[0], fresh = m.until === void 0;
  if (fresh) {
    m.from = c.dist;
    m.until = w.time + 1.8 + m.length / 1.6;
    m.idle = 0;
  }
  const left2 = m.length - (c.dist - m.from), rolling3 = c.u * m.way;
  m.idle = c.speed < 0.2 ? m.idle + 4 * DT : 0;
  if (left2 < 0.2) {
    brain.moves.shift();
    if (!brain.moves.length) return true;
    return backOut(w, c, cmd);
  }
  if (m.idle > 1.5 || w.time > m.until) return true;
  if (rolling3 > -0.3) {
    const others = inTheWay(w, c, 9), walls = w.track.bounds(c.p), next = arcTo(w, c, c, m.way, m.turn, Math.min(0.6, left2));
    if (pressed(w, c, others, next.x, next.z, next.yaw, walls) > pressed(w, c, others, c.x, c.z, c.yaw, walls) + 0.02) return true;
  }
  cmd.steer = rolling3 < -0.3 ? 0 : m.turn;
  // First the wheel, then the pedal.
  crawl(c, cmd, m.way, rolling3 < (Math.abs(c.steer - m.turn) > 0.5 ? 0.9 : Math.min(4.2, 1.6 + left2)) ? 1 : 0);
  return false;
}
function ai(w, c) {
  const track = w.track, brain = c.brain, testing = w.goal && c.entry.seat === -1;
  if (guided(c)) return brain.command = neutral();
  if ((w.tick + c.entry.id) % 4 !== 0 && w.tick !== 1) {
    brain.command.pit = 0;
    return brain.command;
  }
  const cmd = neutral(), u = c.u, rel = track.rel(c.s), plan = speedPlan(track), grip4 = gripNow(w, c), mu = grip4 * grip4;
  // They keep something in hand: what's left at 0.888 of the speed the tyres would allow is for the unexpected.
  const ease = easeOff(w, c), factor = grip4 * c.brain.pace * 0.888 * ease, trait = rivals_default[c.entry.driver]?.trait;
  const planned = testing ? () => w.goal.test.leader[1] / 3.6 : (s) => plan[mod(Math.round(s / track.ds), track.n)] * factor;
  let top = planned(c.s + u * 0.12), hold = null, squeezed = false, list = [];
  // After the flag it slows down gently: whoever crosses the line right behind it is still at full speed.
  if (c.timing.finish >= 0) top = Math.min(top, Math.max(21, u - 1.5));
  const wet = suggest(w, c);
  const needService = wet === "wet" && c.setup.tyre !== "wet" || wet === "sport" && c.setup.tyre === "wet" && c.wet < 0.25;
  if (!testing && w.spec.service && c.service.state === "out" && needService && rel > -366 && rel < -256 && (c.service.done === 0 && c.timing.lap < w.spec.laps - 1 || c.service.done === 1 && wet === "sport" && c.timing.lap < w.spec.laps - 3) && (c.entry.driver % 4 !== 2 || c.wet > 0.75)) cmd.pit = 1;
  const entering = c.service.state === "request" && rel < enterUntil && rel > pit.entry - 130;
  if (testing) {
    hold = w.goal.test.id === "pass" ? 1.65 : 0;
  } else {
    list = company(w, c);
    if (entering) {
      hold = lerp(c.p.line, track.dir * (c.p.half + 1.12), smooth(pit.entry - 106, pit.entry + 12, rel + u * 0.5));
      top = Math.min(top, 29);
      for (const n of list) if (n.ahead < 0.7 && n.behind < 0.7 && (n.d - c.d) * track.dir > 0 && (hold - n.d) * track.dir > -n.wide) {
        hold = n.d - track.dir * n.wide;
        top = Math.min(top, Math.max(9, n.along - 1.5));
      }
    } else ({ hold, squeezed } = chooseLane(w, c, list, factor, Math.max(top, 4)));
    if (hold !== null) for (const at3 of [0, 5, 11, 18, 27, 38, 52]) {
      const q2 = track.nearest(c.s + u * 0.12 + at3);
      top = Math.min(top, Math.sqrt(G / Math.max(1e-4, Math.abs(bendAt(q2, hold))) * factor * factor + 2 * 4.6 * factor * factor * at3));
    }
    // On the grass there's half the grip.
    const out = Math.abs(c.d) + 0.9 - c.p.half;
    if (out > 0) top = Math.min(top, lerp(top, 15, clamp(out / 1.8)));
    top = mind(c, list, hold ?? track.nearest(c.s + 8 + u * 0.5).line, top, mu, w.time < 2 ? 1.1 : 4.4);
    if (squeezed) top = Math.min(top, Math.max(4, u - 1.5));
  }
  brain.side = hold;
  const facing = angle(c.yaw - c.p.yaw), slow = c.speed < 1.2, lost = Math.abs(facing) > 0.9;
  // Out of trouble by hand. Otherwise: standing though there's somewhere to go, right behind a car that stands there, or pointing the wrong way.
  if (brain.moves && backOut(w, c, cmd)) {
    brain.moves = null;
    Object.assign(cmd, { gas: 0, brake: 0, steer: 0 });
  }
  if (!brain.moves) {
    brain.stuck = slow && w.time > 1.8 && !testing ? brain.stuck + 4 * DT : 0;
    const blocked = !testing && c.speed < 3.5 && w.time > 2.4 && list.some((n) => n.ahead > -0.3 && n.ahead < 4.6 && n.along < 1 && Math.abs(c.d - n.d) < n.wide - 0.15);
    if (w.time > brain.think && (lost && c.speed < 4.5 && Math.abs(c.v) < 1.5 || blocked || brain.stuck > 0.55 && clearAhead(w, c, inTheWay(w, c, 9), c, 3.5) < 3 || brain.stuck > 1.4)) {
      brain.stuck = 0;
      brain.think = w.time + 0.5;
      brain.moves = wayOut(w, c);
    }
    if (brain.moves) backOut(w, c, cmd);
    else if (lost && c.speed < 8) halt(c, cmd);
    else if (c.gear < 0 || u < -0.5) crawl(c, cmd, 1, 0.8);
    else follow(w, c, cmd, hold, planned, top, mu, trait);
  }
  cmd.gas = Math.min(cmd.gas, brain.moves ? 1 : Math.max(0.35, 1 - 2.2 * (1 - ease)));
  brain.command = cmd;
  return cmd;
}
/** Hands and feet: keeps the car on its lane, or on the line, no faster than `top`. */
function follow(w, c, cmd, hold, planned, top, mu, trait) {
  const track = w.track, data = c.data, u = c.u, speed = Math.max(3, c.speed), early = c.s + u * 0.16 + 1, p = track.nearest(early), most = mu * G;
  const lane = (s) => hold ?? track.nearest(s).line, slant = (lane(early + 6) - lane(early - 6)) / 12;
  const heading = c.speed > 2.5 ? angle(Math.atan2(c.vz, c.vx) - c.p.yaw) : angle(c.yaw - c.p.yaw);
  const now = Math.min(top, planned(c.s + u * 0.12)), then = Math.min(top, planned(c.s + u * 0.12 + 5));
  const wish = (then * then - now * now) / 10 + 1.7 * (now - u);
  // The bend itself comes first. What it leaves of the grip goes to moving across the road, and less of it while braking.
  const bend = speed * speed * (hold === null ? p.lineK : bendAt(p, hold)), braking = clamp(-wish / most);
  const drift = speed * (Math.sin(clamp(heading, -1.5, 1.5)) - slant), quickest = crossing(speed), left2 = 0.5 * (1 - 0.6 * braking) * most;
  const limit = most * 0.93 * Math.sqrt(1 - sq(0.6 * braking));
  const side2 = clamp(bend + clamp(3.4 * (clamp(lerp(speed / 2.2, 0.95, smooth(3, 10, speed)) * (lane(c.s) - c.d), -quickest, quickest) - drift), -left2, left2), -limit, limit);
  // The wheel: at speed by what the front tyres can hold, which steers into a slide by itself; at a crawl by geometry.
  const front = data.base * (1 - data.front), along = Math.max(3, Math.abs(u));
  const nose = Math.atan2(c.v + c.yawRate * front, along), slide = Math.atan2(c.v - c.yawRate * data.base * data.front, along);
  const extra = side2 / speed - c.yawRate, over = Math.abs(c.yawRate) > Math.abs(side2 / speed) + 0.1 ? 2 : 1.25;
  const quick = nose + slipFor(clamp(side2 / most + over * extra, -0.985, 0.985));
  const slow = Math.atan(data.base * clamp(side2 / (speed * speed), -0.24, 0.24));
  const assist = c.entry.assists.steering * clamp(Math.atan2(c.v, Math.max(5, Math.abs(u))) * 0.49 - c.yawRate * 0.057, -0.145, 0.145) * smooth(4, 11, u);
  const wheel = clamp((lerp(slow, quick, smooth(4, 9, u)) - assist) / steeringRange(w, c.speed), -1, 1);
  // The wheel comes round a little late, so it's turned a little further than it has to be.
  cmd.steer = clamp(wheel + 2 * (wheel - c.brain.wheel), -1, 1);
  c.brain.wheel = wheel;
  // The pedals. What a tyre spends on cornering it can't spend on pulling or braking.
  const force = wish + data.drag * u * u / data.mass + 0.131 + c.p.slope * G;
  const busy = clamp(Math.max(Math.abs(c.az), Math.abs(side2)) / most), spare = Math.sqrt(1 - busy * busy), sliding = smooth(0.075, 0.15, Math.abs(slide)) * smooth(3, 8, u);
  if (now < 0.5 && c.speed < 0.6) cmd.brake = 0.5;
  else if (Math.abs(Math.atan2(c.v, u)) > 0.9 && c.speed > 3) halt(c, cmd);
  else if (force >= 0) {
    const pull = engineOutput(data, c.rpm, 1) * c.ratios[Math.abs(c.gear) - 1] * c.setup.final * driveEfficiency * w.tune.power / data.radius / data.mass;
    const driven = data.split === 1 ? data.front - 0.04 : data.split === 0 ? 1 - data.front + 0.05 : 1;
    cmd.gas = clamp(Math.min(force * (trait === "exit" ? 1.12 : 1), most * driven * Math.max(0.2, spare)) / Math.max(1, pull)) * (1 - sliding);
  } else cmd.brake = clamp(Math.min(-force * 1.2, most * Math.max(0.3, spare) * 1.1) / 15.5) * (1 - 0.85 * sliding);
}

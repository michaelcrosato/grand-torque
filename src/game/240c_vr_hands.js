// src/vr/hands.ts
// The player's hands: what their controllers say, where they are, the wheel they hold and what they feel.
//
// Places are measured from the driver's eyes the way a car is: x ahead, y up, z to the right.

/** The buttons of one hand, as bits. */
const handBit = { low: 1, high: 2, stick: 4, trigger: 8, grip: 16, menu: 32 };
const seatToCar = /* @__PURE__ */ new T91.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2);
/** From how a controller is held to how the driver's glove is built: its fingers ahead, its thumb up. */
const gloveTurn = /* @__PURE__ */ new T91.Quaternion().setFromRotationMatrix(new T91.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, -1), V(1, 0, 0)));

class VRHand {
  constructor(side) {
    this.side = side;
  }
  source = null;
  trigger = 0;
  squeeze = 0;
  x = 0;
  y = 0;
  bits = 0;
  /** What was pressed, and let go of, since the last picture. */
  edge = 0;
  up = 0;
  /** Since when each button is down. */
  since = {};
  /** Where the hand is and how it's turned, and the line it points along. */
  place = V();
  turn = new T91.Quaternion();
  from = V();
  along = V(1);
  /** Seconds since the headset knew where it is at all, and since it knew rather than guessed. */
  lost = Infinity;
  guess = 0;
  points = false;
  /** A bare hand, or anything else without a grip to squeeze: it can point and choose, not drive. */
  bare = false;
  get here() { return !!this.source; }
  get seen() { return this.here && this.lost < 0.6; }
  get sure() { return this.seen && this.guess < 0.5; }
  down(bit) { return !!(this.bits & bit); }
  hit(bit) { return !!(this.edge & bit); }
  /** How long a button has been held, in seconds. */
  held(bit, now) { return this.down(bit) ? (now - this.since[bit]) / 1000 : 0; }
  read(source, other, now) {
    if (source !== this.source) {
      this.source = source;
      // What's already pressed as a controller wakes up is not an answer to anything.
      this.bits = source ? -1 : 0;
      this.lost = Infinity;
    }
    const pad = source?.gamepad, b = pad?.buttons ?? [], a = pad?.axes ?? [];
    this.bare = !!source && (!!source.hand || b.length < 2 || !!source.profiles?.some((p) => p.includes("hand")));
    const number2 = (v) => (Number.isFinite(v) ? v : 0), pressed = (i) => !!b[i]?.pressed || number2(b[i]?.value) > 0.6;
    this.trigger = clamp(number2(b[0]?.value) || +!!b[0]?.pressed);
    this.squeeze = clamp(number2(b[1]?.value) || +!!b[1]?.pressed);
    // A stick is axes 2 and 3. Some controllers have a touchpad in its place, on 0 and 1.
    const at3 = a.length > 2 ? 2 : 0;
    this.x = clamp(number2(a[at3]), -1, 1);
    this.y = clamp(number2(a[at3 + 1]), -1, 1);
    const grips = (v, bit) => v > (this.bits & bit ? 0.35 : 0.6) ? bit : 0;
    // Only the left one has a menu button to give, where the browser gives it at all.
    const extra = this.side < 0 && b.length > 6 && b.length === (other?.gamepad?.buttons.length ?? 0) + 1 ? b.length - 1 : -1;
    const next = grips(this.trigger, handBit.trigger) | grips(this.squeeze, handBit.grip) | (pressed(3) || a.length < 3 && pressed(2) ? handBit.stick : 0) |
      (pressed(4) ? handBit.low : 0) | (pressed(5) ? handBit.high : 0) | (extra > 0 && pressed(extra) ? handBit.menu : 0);
    this.edge = next & ~this.bits;
    this.up = this.bits & ~next;
    for (const bit of Object.values(handBit)) if (this.edge & bit || this.since[bit] === void 0) this.since[bit] = now;
    this.bits = next;
  }
  /** `origin`: the headset's space, moved and turned to the seat. */
  locate(frame2, space, origin, dt) {
    const s = this.source;
    this.points = false;
    if (!s) return;
    const place3 = (from, to) => to.set(from.x, from.y, from.z).applyQuaternion(origin.quaternion).add(origin.position);
    const carwise = (v) => v.set(-v.z, v.y, v.x);
    const grip = s.gripSpace && frame2.getPose(s.gripSpace, space), ray = s.targetRaySpace && frame2.getPose(s.targetRaySpace, space);
    if (grip) {
      const q2 = grip.transform.orientation;
      carwise(place3(grip.transform.position, this.place));
      this.turn.set(q2.x, q2.y, q2.z, q2.w).premultiply(origin.quaternion).premultiply(seatToCar).multiply(gloveTurn);
      // Out of the cameras' sight a controller is guessed at: good enough to point with, and to steer with for a moment.
      this.guess = grip.emulatedPosition ? this.guess + dt : 0;
      this.lost = 0;
    } else this.lost += dt;
    if (ray) {
      const q2 = ray.transform.orientation;
      place3(ray.transform.position, this.from);
      this.along.set(0, 0, -1).applyQuaternion(vrTurn.set(q2.x, q2.y, q2.z, q2.w)).applyQuaternion(origin.quaternion);
      this.points = true;
    }
  }
  /** A tap or a buzz, `strength` 0 to 1. */
  feel(strength, ms) {
    if (!this.vibrates || !this.source) return;
    try {
      const pad = this.source.gamepad, motor = pad?.hapticActuators?.[0];
      if (motor?.pulse) motor.pulse(clamp(strength), ms)?.catch?.(() => {});
      else pad?.vibrationActuator?.playEffect?.("dual-rumble", { duration: ms, strongMagnitude: clamp(strength), weakMagnitude: clamp(strength) })?.catch?.(() => {});
    } catch {}
  }
  vibrates = true;
}
const vrTurn = /* @__PURE__ */ new T91.Quaternion();
const vrSpot = /* @__PURE__ */ V();

/**
 * The steering wheel. Squeeze to take hold of it, with one hand or both, near the rim or not: the hand is on it from
 * there on. Letting go is letting go, as in any car: it straightens itself, and the car drives on.
 */
class VRWheel {
  /** How far it's turned, in radians, clockwise; and how far it goes. */
  turn = 0;
  lock = Math.PI / 2;
  /** How far the hands on it have turned. They may go past the wheel's end: level hands stay straight ahead all the same. */
  reach = 0;
  /** For each hand that has hold of it: where on the rim, counted from the wheel's own top. */
  holds = [null, null];
  hub = V();
  get held() { return !!(this.holds[0] || this.holds[1]); }
  seat(model2) {
    this.hub.set(0.397, -0.406 - eyeRise(model2), 0);
  }
  /** Where around the hub a point is, seen along the steering column, and how far out. */
  around(p) {
    const v = vrSpot.copy(p).sub(this.hub).applyAxisAngle(Z, -rake);
    return { angle: Math.atan2(v.z, v.y), far: Math.hypot(v.y, v.z), ahead: v.x, y: v.y, z: v.z };
  }
  take(i, hand2) {
    const at3 = this.around(hand2.place);
    // Near the wheel a hand turns it around its hub. Out of reach it's taken where the driver would hold it, and turns
    // it from there: hands can rest in the lap for a whole race.
    const near = at3.far > 0.05 && at3.far < 0.34 && Math.abs(at3.ahead) < 0.26;
    const angle2 = near ? at3.angle : hand2.side * gripAngle, off = V();
    if (!near) off.copy(hand2.place).sub(V(0, 0.172 * Math.cos(angle2), 0.172 * Math.sin(angle2)).applyAxisAngle(Z, rake).add(this.hub));
    this.holds[i] = { angle: angle(angle2 - this.turn), last: angle2, near, off, on: 0 };
    this.line = null;
    this.reach = this.turn;
    hand2.feel(0.45, 26);
  }
  drop(i, hand2) {
    if (!this.holds[i]) return;
    this.holds[i] = null;
    hand2.feel(0.16, 14);
  }
  let() {
    this.holds = [null, null];
  }
  /** Follows the hands that hold it: two by the line between them, wherever they are, and one by its way around the hub. */
  follow(hands, dt) {
    let sum = 0, count2 = 0;
    const both = [];
    for (const [i, hold] of this.holds.entries()) {
      if (!hold || !hands[i].sure) continue;
      both.push(this.around(hands[i].place));
      const at3 = this.around(vrSpot.copy(hands[i].place).sub(hold.off));
      // Near the hub a hand's angle says nothing.
      const sure = smooth(0.03, 0.09, at3.far);
      sum += clamp(angle(at3.angle - hold.last), -0.7, 0.7) * sure;
      count2++;
      hold.last = at3.angle;
      hold.on = Math.min(1, hold.on + dt * 9);
      // Past the end of the wheel, or where the hands disagree, the glove slides along the rim to where the hand is.
      if (hold.near) hold.angle = angle(hold.angle + angle(at3.angle - this.turn - hold.angle) * (1 - Math.exp(-dt * 4)) * sure);
    }
    if (count2 === 2) {
      const [l, r] = both, y = r.y - l.y, z = r.z - l.z, line5 = Math.hypot(y, z) > 0.1 ? Math.atan2(-y, z) : null;
      if (line5 !== null && this.line !== null) {
        sum = clamp(angle(line5 - this.line), -0.7, 0.7);
        count2 = 1;
      }
      this.line = line5;
    } else this.line = null;
    if (!count2) return;
    const { lock } = this, was = this.turn;
    this.reach = clamp(this.reach + sum / count2, -lock - 1.1, lock + 1.1);
    this.turn = clamp(this.reach, -lock, lock);
    // The end of the wheel, as felt.
    if (Math.abs(this.turn) === lock && Math.abs(was) < lock) for (const [i, h] of hands.entries()) if (this.holds[i]) h.feel(0.4, 24);
  }
  line = null;
  /** Something else turns it: the stick, or the game's own driver. */
  steer(to, rate, dt) {
    this.reach = this.turn = damp(this.turn, to * this.lock, rate, dt);
  }
  /** Nobody holds it: it comes back to straight, faster the faster the car goes. */
  settle(speed, dt) {
    this.turn *= Math.exp(-dt * lerp(1.6, 7, smooth(1, 16, speed)));
    if (Math.abs(this.turn) < 1e-3) this.turn = 0;
    this.reach = this.turn;
  }
  get value() {
    const v = Math.max(0, Math.abs(this.turn) - 0.012) / (this.lock - 0.012);
    return Math.sign(this.turn) * Math.pow(clamp(v), 1.12);
  }
}

class VRHands {
  constructor(vr) {
    this.vr = vr;
  }
  left = new VRHand(-1);
  right = new VRHand(1);
  wheel = new VRWheel();
  command = neutral();
  shifts = [];
  pits = [];
  /** The hands drive until somebody takes up a keyboard, a gamepad or a real wheel, and again from the next time they're used. */
  driving = true;
  /** Whether this visit has seen controllers at all. */
  met = false;
  /** Until when a trigger that was already pulled as the race went on is still that pull, and not the gas or the brake. */
  gasHeld = 0;
  brakeHeld = 0;
  /** The buttons of the handbrake and the reset were down as the race went on: they were meant for the menu. */
  handHeld = false;
  resetHeld = false;
  /** When both controllers were last awake. */
  paired = -Infinity;
  /** Whether the player has found out how to steer. */
  steered = false;
  pair = [this.left, this.right];
  others = [];
  get here() { return this.left.here || this.right.here; }
  get live() { return this.driving && this.here && this.vr.g.input.drive; }
  /** Somebody has put the controllers down for something else. */
  rest() {
    this.driving = false;
    this.wheel.let();
  }
  // Called by the input whenever a menu opens or the race goes on.
  boundary() {
    this.shifts.length = this.pits.length = 0;
    Object.assign(this.command, neutral());
    const until = performance.now() + 350;
    this.gasHeld = this.right.trigger > 0.1 ? until : 0;
    this.brakeHeld = this.left.trigger > 0.1 ? until : 0;
    this.handHeld = this.right.down(handBit.low);
    this.resetHeld = this.left.down(handBit.high);
    // Hands go elsewhere while a menu is up. Whoever still squeezes takes the wheel anew, as it stands, from where they are then.
    this.wheel.let();
  }
  read(out, consume) {
    Object.assign(out, this.command);
    out.shift = this.shifts.length ? consume ? this.shifts.shift() : this.shifts[0] : 0;
    out.pit = this.pits.length ? consume ? this.pits.shift() : this.pits[0] : 0;
    return out;
  }
  sample(now, dt, frame2, space, origin) {
    const found = { left: null, right: null }, others = this.others = [];
    for (const s of frame2.session.inputSources) {
      // Bare hands, a gaze or a tap can point and choose. Driving takes a controller.
      if (s.targetRayMode === "tracked-pointer" && s.handedness !== "none" && !found[s.handedness]) found[s.handedness] = s;
      else others.push(s);
    }
    this.left.read(found.left, found.right, now);
    this.right.read(found.right, found.left, now);
    for (const h of this.pair) {
      h.vibrates = this.vr.g.settings.vibration;
      h.locate(frame2, space, origin, dt);
    }
    if (this.here) this.met = true;
    if (this.pair.every((h) => h.here && !h.bare)) this.paired = now;
    // The menu's foot says what the buttons do, if there are any.
    if (this.here !== this.shown) {
      this.shown = this.here;
      this.vr.menu.stale = true;
    }
    if (this.pair.some((h) => h.edge || h.trigger > 0.15 || Math.hypot(h.x, h.y) > 0.35)) this.driving = true;
    if (this.right.trigger < 0.06 || now > this.gasHeld) this.gasHeld = 0;
    if (this.left.trigger < 0.06 || now > this.brakeHeld) this.brakeHeld = 0;
    this.handHeld &&= this.right.down(handBit.low);
    this.resetHeld &&= this.left.down(handBit.high);
  }
  /** Turns what the hands do into driving. `still`: on the grid, before anything moves. */
  drive(now, dt, still) {
    const g = this.vr.g, c = g.player, { left: l, right: r, wheel: w, command: o } = this;
    const busy = c.timing.finish >= 0 || guided(c), grab = this.vr.wheels;
    this.pair.forEach((h, i) => {
      if (busy || !grab || !h.down(handBit.grip)) w.drop(i, h);
      else if (!w.holds[i] && h.seen) w.take(i, h);
    });
    const push = Math.abs(l.x), stick = push > (w.held ? 0.35 : 0.12);
    if (stick || w.held) this.steered = true;
    // A stick springs back at once, and the wheel with it. A wheel that's let go of comes back with the road.
    this.sprung = stick || this.sprung && !w.held && Math.abs(w.turn) > 0.01;
    if (stick) {
      // Whoever pushes the stick means it, wheel in hand or not.
      o.steer = Math.sign(l.x) * Math.pow(clamp((push - 0.12) / 0.88), 1.4);
      w.follow(this.pair, dt);
      w.steer(still ? o.steer : c.steer, 16, dt);
    } else if (w.held && this.pair.some((h, i) => w.holds[i] && h.sure)) {
      w.follow(this.pair, dt);
      o.steer = w.value;
    } else {
      if (busy) w.steer(c.steer, 9, dt);
      else if (this.sprung) w.steer(0, 13, dt);
      else w.settle(c.speed, dt);
      o.steer = w.value;
    }
    o.gas = this.gasHeld ? 0 : clamp((r.trigger - 0.06) / 0.9);
    o.brake = this.brakeHeld ? 0 : clamp((l.trigger - 0.06) / 0.9);
    o.hand = r.down(handBit.low) && !this.handHeld;
    o.reset = !still && l.down(handBit.high) && !this.resetHeld;
    if (still || busy) {
      o.hand = false;
      return;
    }
    const flick = this.flick(r, now);
    if (!c.entry.assists.auto && Math.abs(flick) === 1 && this.shifts.length < 4) this.shifts.push(-flick);
    if (g.world.spec.service && this.pits.length < 4) {
      if (l.hit(handBit.low)) this.pits.push(1);
      else if (c.service.state === "request" && Math.abs(flick) === 2) this.pits.push(flick < 0 ? -1 : 5);
    }
  }
  /** One push of a stick: up -1, down 1, left -2, right 2. Held, it repeats when `again`. */
  flick(h, now, again = false) {
    const x = Math.abs(h.x), y = Math.abs(h.y), way = Math.max(x, y) < 0.55 ? 0 : x > y ? Math.sign(h.x) * 2 : Math.sign(h.y);
    if (!way) {
      if (Math.max(x, y) < 0.4) h.way = 0;
      return 0;
    }
    if (h.way === way && !(again && now > h.next)) return 0;
    h.next = now + (h.way === way ? 110 : 420);
    h.way = way;
    return way;
  }
  /** What the driver would feel of the road and of what they hit. */
  rumble(c, now) {
    if (now < (this.felt ?? 0) || !this.live) return;
    this.felt = now + 60;
    const under = (kind) => c.wheels.filter((wh) => wh.surface === kind).length / 4;
    const road = c.speed < 1 ? 0 : 0.5 * under("kerb") + 0.34 * under("gravel") + 0.2 * under("grass");
    const slide = 0.22 * smooth(0.14, 0.42, c.slip) * smooth(4, 12, c.speed) + 0.16 * c.abs;
    const strength = Math.min(0.75, road * smooth(0, 14, c.speed) + slide);
    if (strength > 0.03) for (const [i, h] of this.pair.entries()) h.feel(strength * (this.wheel.holds[i] || !this.wheel.held ? 1 : 0.4), 60);
  }
  jolt(strength, ms) {
    for (const h of this.pair) h.feel(strength, ms);
  }
  /** Where the driver's gloves are, for the car to draw. Null: nobody's hands are seen, and the driver holds the wheel. */
  pose() {
    if (!this.pair.some((h) => h.seen) || !this.driving) return null;
    return {
      turn: this.wheel.turn,
      hands: this.pair.map((h, i) => {
        const hold = this.wheel.holds[i];
        if (!h.seen && !hold) return null;
        return { point: h.place, palm: h.turn, rim: hold?.angle, on: hold ? smooth(0, 1, hold.on) : 0 };
      })
    };
  }
}


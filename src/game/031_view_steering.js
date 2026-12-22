// src/view/steering.ts
const T4=__webgpu;
var X = V(1);
var Y = V(0, 1);
var Z = V(0, 0, 1);
var rake = -0.207;
var tilt = new T4.Quaternion().setFromAxisAngle(Z, rake);
var around = (x) => new T4.Quaternion().setFromAxisAngle(X, x);
var column = (x, y, z) => V(x + 0.397, y - 0.406, z);
var brakeMount = (x, y) => V(x - 0.041, y - 0.446, 0.061);
var brakeGrip = 0.204;
var consoleBase = (x, y) => V(x + 0.342, y - 0.452, 8e-3);
function rimPoint(digital, a) {
  if (!digital) return V(0, 0.172 * Math.cos(a), 0.172 * Math.sin(a));
  const y = 0.176 * Math.cos(a), max11 = y < 0 ? 0.144 : 0.147;
  const d = max11 - Math.abs(y), blend = 0.012;
  const depth = d < -blend ? max11 : d > blend ? Math.abs(y) : max11 - sq(d + blend) / (4 * blend);
  return V(0, Math.sign(y) * depth, 0.179 * Math.sin(a));
}
var gearSlot = (n) => ({ x: n < 0 ? -0.326 : (Math.floor((n - 1) * 0.5) - 1) * 0.184, z: n < 0 ? 0.189 : n & 1 ? -0.195 : 0.195 });
function controls(e2, v) {
  const [x, y, z] = cars_default[e2.model].cockpit;
  const hub = column(x, y, z), turn = clamp(v.steer * 8.6, -2.15, 2.15);
  const time = shiftTime(e2.model, e2.setup.gears, v.gear, v.fromGear);
  const t2 = clamp(1 - v.shift / time);
  const from = gearSlot(v.fromGear ?? (v.gear >= 2 ? v.gear - 1 : 2)), to = gearSlot(v.gear);
  const lateral = lerp(from.x, to.x, smooth(0.706, 0.851, t2));
  const axial2 = from.z * smooth(0.717, 0.56, t2) + to.z * smooth(0.838, 0.994, t2);
  const shaft = new T4.Quaternion().setFromEuler(new T4.Euler(lateral, 0, axial2));
  const knob = V(0, 0.151, 0).applyQuaternion(shaft).add(consoleBase(x, y));
  const reach2 = smooth(0, 1, v.reach ?? smooth(0, 0.55, t2) * smooth(1, 0.82, t2));
  const clutch = 0.27 * smooth(0, 0.21, t2) * smooth(1, 0.858, t2);
  const take = smooth(0, 0.575, v.handle ?? 0);
  const lift = smooth(0.575, 1, v.handle ?? 0);
  const pull = 0.384 + 0.475 * lift;
  const handle = brakeMount(x, y).add(V(Math.cos(pull), Math.sin(pull)).multiplyScalar(brakeGrip));
  return { hub, turn, shaft, knob, reach: reach2, clutch, handle, take, pull, lift };
}
var upper = 0.293;
var lower = 0.264;
var gripAngle = 1.021;
/** Where an arm is. `own`: a player's own hand in a headset, held out where it really is or, once it has hold of it, on the rim. */
function grasp(e2, q2, side2, own) {
  const [x, y, z] = cars_default[e2.model].cockpit;
  const digital = e2.model === "vela", a = own?.rim ?? side2 * gripAngle;
  const rotation2 = tilt.clone().multiply(around(q2.turn));
  const rim3 = rimPoint(digital, a).applyQuaternion(rotation2).add(q2.hub);
  const palm = rotation2.multiply(around(a - side2 * Math.PI * 0.5));
  const h = side2 > 0 && !own ? q2.reach : 0, j = side2 > 0 && !own ? q2.take : 0;
  const point = rim3.clone();
  if (own && own.on < 1) {
    point.lerp(V(x, y + eyeRise(e2.model), z).add(own.point), 1 - own.on);
    palm.slerp(own.palm, 1 - own.on);
  }
  if (j > 0) {
    const hold = new T4.Quaternion().setFromAxisAngle(Z, q2.pull - Math.PI * 0.5);
    hold.multiply(new T4.Quaternion().setFromAxisAngle(Y, 0.278));
    palm.slerp(hold, j);
    const free = 4 * j * (1 - j), under = smooth(0.47, 1.96, q2.turn);
    point.lerp(q2.handle, j);
    point.x -= 0.079 * free;
    point.y += (0.078 - 0.063 * under) * free;
    point.z -= (0.027 - 0.04 * under) * free;
  }
  point.lerp(q2.knob, h);
  if (h > 0) {
    palm.slerp(around(-1.04).multiply(new T4.Quaternion().setFromAxisAngle(Z, 0.296)), h);
    const free = 4 * h * (1 - h);
    const under = smooth(0.47, 1.96, q2.turn) * (1 - j);
    point.x -= (0.087 + 0.036 * smooth(0, -1.18, q2.turn) + 0.013 * under) * free * (1 - j);
    point.y += (0.057 + 0.019 * j - 0.079 * under) * free;
    point.z += (-5e-3 * under - 0.03 * j) * free;
  }
  const unhook = side2 > 0 ? h + j * (1 - h) : 0;
  const origin = V(x - 0.021 + 0.032 * unhook, y - 0.195 + 0.02 * unhook, z + side2 * 0.168 + 0.014 * unhook);
  const near = j * (1 - h), off = near + h;
  const relaxed = origin.clone().add(V(0.068 - 0.064 * near, -0.179 - 0.059 * near, side2 * 0.084 - 0.187 * off)).sub(point).normalize();
  const grip = V(-0.079, -0.021, 0.019 * side2).applyQuaternion(palm).normalize();
  if (near > 0) relaxed.lerp(V(-0.498, -0.382, -0.837), near * 0.65);
  if (h > 0) relaxed.lerp(V(-0.734, 0.215, -0.642), smooth(0.74, 1, h) * 0.937);
  const wrist = grip.clone().lerp(relaxed, 0.614 + 0.23 * near).normalize().multiplyScalar(0.084).add(point);
  const delta = wrist.clone().sub(origin), span5 = Math.max(0.012, delta.length());
  const axis = delta.normalize();
  const stretch = span5 - (upper + lower - 0.014);
  const move = 0.5 * (stretch + Math.sqrt(sq(stretch) + 165e-5));
  const shoulder2 = origin.clone().addScaledVector(axis, move), length7 = span5 - move;
  const pole2 = V(-0.26, -1, 0.348 * side2 - 0.54 * off - 0.147 * h * h);
  pole2.addScaledVector(axis, -pole2.dot(axis)).normalize();
  const along = (sq(upper) - sq(lower) + sq(length7)) / (2 * length7);
  const elbow = shoulder2.clone().addScaledVector(axis, along).addScaledVector(pole2, Math.sqrt(Math.max(0, sq(upper) - sq(along))));
  return { h, rim: rim3, point, palm, wrist, origin, shoulder: shoulder2, elbow };
}
function between(o, a, b) {
  const v = b.clone().sub(a);
  o.position.copy(a).lerp(b, 0.5);
  o.scale.y = v.length();
  o.quaternion.setFromUnitVectors(Y, v.normalize());
}


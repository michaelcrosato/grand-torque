// src/view/mechanic.ts
var up2 = V(0, 1, 0);
function poseSegment(o, a, b) {
  const d = b.clone().sub(a);
  o.scale.y = d.length();
  o.position.copy(a).lerp(b, 0.5);
  o.quaternion.setFromUnitVectors(up2, d.normalize());
}
var footSlide = (t2) => 0.341 * (smooth(0.494, 0.031, t2) + smooth(4.507, 4.971, t2));
function exchange(t2, jack, base2, out) {
  const roll = depart(t2), arrive2 = arrive(t2);
  const settle3 = settle(t2), rise2 = rise(t2);
  const home = feed(t2, false), rack3 = feed(t2, true);
  const old = V(out * base2 * 0.353 * roll, -settle3 * jack * 0.145 + 0.03 * smooth(0, 0.372, home), 0.483 * withdraw(t2) + home);
  const fresh = V(-out * base2 * 0.353 * arrive2, (rise2 - 1) * jack * 0.145 + 0.03 * smooth(0, 0.372, rack3), 0.483 * install(t2) + rack3);
  return { old, fresh, roll, arrive: arrive2 };
}
var Mechanic = class {
  root;
  torso;
  head;
  arms = [];
  driver;
  socket;
  constructor(parent, m, parts3) {
    const root = this.root = group(parent);
    root.add(parts3.lower.clone());
    const jacket2 = this.torso = parts3.jacket.clone();
    root.add(jacket2);
    this.head = parts3.helmet.clone();
    jacket2.add(this.head);
    this.head.position.set(0, 0.66, -0.032);
    for (const d of [-1, 1]) {
      const upper3 = parts3.sleeve.clone(), lower2 = parts3.cuff.clone(), glove = (d < 0 ? parts3.left : parts3.right).clone();
      const elbow = group(root);
      sphere(elbow, m.leather, 0.071, 0.074, 0.069);
      root.add(upper3, lower2, glove);
      this.arms.push({ elbow, upper: upper3, lower: lower2, glove });
    }
    const power = this.driver = parts3.driver.clone();
    root.add(power);
    this.socket = group(power, 0, 0, -0.152);
    ring(this.socket, m.blue, 0.034, 4e-3, 0, 0, 0, "z", 10);
  }
  /** What moves by itself, each after what it hangs from. */
  get bones() {
    return [this.root, this.torso, this.head, this.driver, this.socket, ...this.arms.flatMap((a) => [a.elbow, a.upper, a.lower, a.glove])];
  }
  set(t2, jack, x, z, side2, radius2, width, out, pair) {
    const k = smooth(0, 0.585, t2) * smooth(5, 4.442, t2);
    const dock = smooth(1.014, 1.644, t2) * smooth(3.958, 3.302, t2);
    const push = pushing(t2);
    const transfer = smooth(1.68, 2.28, t2) * smooth(3.363, 2.702, t2);
    const lift = 0.145 * jack + radius2;
    const distance4 = 1.073;
    this.root.position.set(x, 0.014, side2 * (z + distance4 + footSlide(t2)));
    this.root.rotation.y = side2 > 0 ? 0 : Math.PI;
    const turn = out * (0.147 * Math.sin((t2 - 2.436) * 3.234) * dock + 0.019 * Math.sin(2 * t2 + out));
    const lean = 0.271 + 0.567 * k - 0.216 * transfer - 0.118 * dock;
    const jacket2 = this.torso;
    jacket2.position.set(-turn * 0.256, 0.461 + transfer * 0.025, 0.013 - 0.047 * k);
    jacket2.rotation.set(-lean, turn, -0.123 * turn, "YXZ");
    this.head.rotation.set(lean - 0.503 - 0.108 * k + 0.066 * Math.cos(6 * t2 + side2), turn * 1.64 + side2 * 0.022, -turn * 0.21, "YXZ");
    const tool = this.driver;
    const standby = 1 - k;
    tool.position.set(
      -out * (dock * 0.318 + 0.144 * standby),
      lerp(lift + 34e-4 * push * Math.cos(146 * t2), 0.545, dock) + standby * 0.234 - 0.014,
      lerp(0.205 + width * 0.496, 0.989, dock) + 0.461 * standby - distance4
    );
    tool.rotation.set(0.327 * standby - 0.278 * dock, dock * out * 0.374, 0.062 * push * Math.cos(t2 * 189) - 0.32 * dock * out);
    this.socket.rotation.z = t2 * 347;
    const share = smooth(2.427, 3.044, t2);
    const near = smooth(1.025, 1.322, t2) * smooth(4.003, 3.649, t2);
    const hold = smooth(1.61, 2.179, t2) * smooth(3.523, 2.954, t2);
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1, a = this.arms[i], outer = d === out;
      const s = V(0.196 * d, 0.435, -3e-3).applyQuaternion(jacket2.quaternion).add(jacket2.position);
      const hand2 = V(0.047 * d, outer ? 0.024 : -0.076, outer ? -0.064 : 0.036).applyQuaternion(tool.quaternion).add(tool.position);
      const wheel2 = outer ? pair.old.clone().lerp(pair.fresh, share) : pair.fresh;
      const progress = outer ? pair.roll * (1 - share) : pair.arrive;
      const grip = outer ? near : hold;
      const angle2 = 0.614 - 1.566 * progress;
      const toward = V(
        wheel2.x + d * (radius2 + 0.042) * Math.sin(angle2),
        lift - 0.014 + wheel2.y + (radius2 + 0.042) * Math.cos(angle2),
        wheel2.z + width * 0.5 + 0.025 - distance4
      );
      hand2.lerp(toward, grip);
      const arc = Math.sin(grip * Math.PI);
      hand2.x += arc * d * (outer ? 0.122 : 0.092);
      hand2.y += arc * (outer ? 0.032 : -0.046);
      hand2.z += arc * (outer ? 0.041 : 8e-3);
      const axis = hand2.clone().sub(s);
      const ext = axis.length();
      axis.normalize();
      const sweep = dock * grip * smooth(1.951, 2.337, t2) * smooth(3.278, 2.684, t2);
      const bent = V(d * (1 - 0.513 * sweep), -0.032 - 0.647 * sweep, 0.667 + 0.954 * sweep);
      bent.addScaledVector(axis, -axis.dot(bent)).normalize();
      const elbow = s.clone().lerp(hand2, 0.505).addScaledVector(bent, Math.sqrt(Math.max(1e-3, 0.34 ** 2 - (ext * 0.5) ** 2)));
      a.elbow.position.copy(elbow);
      a.glove.position.copy(hand2);
      a.glove.rotation.set(lerp(0.139, -0.017, grip), d * (0.356 - 0.356 * grip), -d * lerp(outer ? 0.871 : 1.267, angle2, grip), "ZXY");
      poseSegment(a.upper, s, elbow);
      poseSegment(a.lower, elbow, hand2);
    }
  }
};


// src/view/beams.ts
function dipped() {
  return fabric(256, 256, (g, w, h) => {
    const image = g.createImageData(w, h);
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      const x = (i - w * 0.5) / (w * 0.5), y = (j - h * 0.5) / (h * 0.5);
      const edge3 = -0.053 - 0.047 * smooth(0.02, 0.28, x);
      const high = smooth(edge3 - 0.027, edge3 + 6e-3, y);
      const far = (0.124 + 0.896 * Math.exp(-3.3 * sq(x) - 61 * sq(y - 0.056))) * smooth(0.406, -0.017, y);
      const fade = smooth(1, 0.73, Math.abs(x)) * smooth(0.87, 0.08, y);
      const value = Math.round(254 * clamp(far * fade * high + 9e-3));
      image.data.set([value, value, value, 255], (j * w + i) * 4);
    }
    g.putImageData(image, 0, 0);
  }, false);
}
var warm = new T59.Color(16755814);
function lightNeed(w, p) {
  const l = w.spec.light;
  return Math.max(
    l === "night" ? 1 : l === "dusk" ? 0.684 : l === "sunset" ? 0.113 : 0,
    w.weather.rain * 0.85,
    w.weather.cloud * 0.41,
    shelter(w.track, p.s) * (w.track.id === "ridge" ? 0.67 : 0.31)
  );
}
var lights = {
  leto: { front: [0.676, 0.663], rear: [0.631, 1.041, 0.111, 0.102] },
  sera: { front: [0.612, 0.593], rear: [0.562, 0.673, 0.193, 0.125] },
  miro: { front: [0.526, 0.715], rear: [0.534, 0.613, 0.085, 0.124] },
  brina: { front: [0.657, 0.688], rear: [0.568, 0.737, 0.213, 0.112] },
  vela: { front: [0.686, 0.674], rear: [0.601, 0.636, 0.252, 0.143] }
};
var Beams = class {
  constructor(lighting, fast) {
    this.lighting = lighting;
    this.fast = fast;
    if (fast) return;
    const profile2 = dipped();
    for (const j of [-1, 1]) {
      const light4 = new Headlight(15070207, 0, 96, 0.537, 0.36, 1.485);
      light4.map = profile2;
      light4.shadow.camera.near = 0.08;
      const origin = N12.lightPosition(light4);
      const project = N12.Fn(([uv8]) => {
        const peak = N12.pow(N12.distance(N12.positionWorld, origin), 1.485);
        const grazing = N12.smoothstep(0.58, 0.989, N12.abs(N12.normalWorldGeometry.y));
        const rolloff = N12.mix(N12.float(645), N12.float(11), grazing);
        return N12.texture(profile2, uv8.xy).rgb.mul(peak.div(peak.add(rolloff)));
      });
      Object.assign(light4, { colorNode: project });
      this.front.push(light4);
      lighting.scene.add(light4, light4.target);
    }
    for (let i = 0; i < 4; i++) {
      const glow12 = new Fixture(16761721, 0, 35, 1.72);
      this.spill.push(glow12);
      lighting.scene.add(glow12);
    }
  }
  lighting;
  fast;
  front = [];
  spill = [];
  clear() {
    this.front.forEach((l) => l.intensity = 0);
    this.spill.forEach((l) => l.intensity = 0);
  }
  at(w, p, camera, index2 = 0) {
    const r = w.track, s = r.world(p.s);
    const under = shelter(r, p.s), ridge = r.id === "ridge";
    const l = this.lighting;
    if (under > 0) {
      // The whole view shares this light: near the mouth, most of what one sees is out in the day.
      const t2 = under * (ridge ? smooth(0, 38, Math.min(s - tunnel.a, tunnel.b - s)) : 0.425 * smooth(-2, 20, Math.min(s - arcade.a, arcade.b - s)));
      l.hemi.color.lerp(warm, 0.884 * t2);
      l.hemi.groundColor.lerp(warm, 0.487 * t2);
      l.hemi.intensity = lerp(l.hemi.intensity, 1.238, t2);
      l.scene.environmentIntensity = lerp(l.scene.environmentIntensity, 0.163, t2);
      l.fog.color.lerp(warm, t2 * 0.236);
      l.light.intensity *= 1 - 0.732 * t2;
    }
    const need = lightNeed(w, p);
    const co = Math.cos(p.yaw), si = Math.sin(p.yaw);
    const dark3 = w.spec.light === "night" ? 1 : w.spec.light === "dusk" ? 0.669 : 0;
    const pos = (x, y, z = 0) => V(p.x + co * x - si * z, p.y + y + x * p.pitch + z * p.roll, p.z + si * x + co * z);
    const driver = w.cars[index2], d = driver.data;
    const nose = d.body.at(-1)[0] + d.base * (1 - d.front) - d.axles[0] + 0.093;
    const [width, height3] = lights[driver.entry.model].front;
    this.front.forEach((lamp, i) => {
      const side2 = i === 0 ? -1 : 1;
      lamp.position.copy(pos(nose, height3 + p.jack * 0.145, width * side2));
      lamp.target.position.copy(pos(35, -0.212, side2 * 2.31));
      lamp.intensity = need * (1044 + 438 * dark3);
    });
    if (!this.spill.length) return;
    let j = 0;
    if (ridge && under > 0) {
      const u = s / 12;
      for (let i = 0; i < 2; i++) {
        const light4 = this.spill[j++], centre3 = (Math.floor(u) + i) * 12;
        const target = r.pos(centre3 * r.dir, (centre3 % 24 === 0 ? 2.55 : -2.55) * r.dir, 6.44);
        light4.position.copy(target);
        const fade = smooth(1, 0.17, Math.abs(u - Math.floor(u) - i));
        light4.color.set(16751669);
        light4.distance = 24;
        light4.intensity = fade * 165 * under;
      }
    }
    if (dark3 && under < 1) for (const { lamp, strength } of lampField(r, p.s)) {
      if (j === this.spill.length) break;
      const light4 = this.spill[j++];
      light4.position.copy(lamp.bulb);
      light4.position.y -= 0.33;
      light4.color.set(lamp.quay ? 16771014 : 16768944);
      light4.distance = lamp.quay ? 42 : 38;
      light4.intensity = dark3 * strength * (1 - under) * (lamp.quay ? 194 : 177);
    }
    while (j < this.spill.length) this.spill[j++].intensity = 0;
  }
};


// src/view/studioLight.ts
const T18=__webgpu;
const N4=__tsl;
var probeY = 1.025;
var StudioLight = class {
  pieces = [];
  opening = N4.uniform(1);
  interior;
  // A catalogue photograph can put the camera inches from a door.
  // Intersect each reflected ray with the studio before sampling the
  // probe, otherwise every panel would get the highlight at its centre.
  finish(car2, env) {
    const inside = this.interior ??= N4.Fn((builder) => {
      const context = builder.getContext();
      const ray = N4.vec3(context.getUV()), l = N4.float(context.getTextureLevel());
      const lo = N4.vec3(-10.61, -0.12, -9.374), hi = N4.vec3(10.61, 5.15, 4.611);
      const at3 = N4.clamp(N4.positionWorld, lo.add(0.01), hi.sub(0.01));
      const sense = N4.step(N4.vec3(0), ray);
      const exit = N4.mix(at3.sub(lo), hi.sub(at3), sense).div(N4.max(N4.abs(ray), N4.vec3(1e-5)));
      const t2 = N4.min(exit.x, N4.min(exit.y, exit.z));
      const local2 = N4.normalize(at3.add(ray.mul(t2)).sub(N4.vec3(0, probeY, 0)));
      const axis = N4.mix(local2, ray, N4.smoothstep(0.13, 0.894, l));
      const sample = N4.pmremTexture(env, axis, l);
      const line5 = at3.add(ray.mul(t2));
      const x = N4.abs(line5.x.sub(1)), y = line5.y;
      const width = l.mul(l).mul(3.4).add(0.045);
      const edge3 = (a) => N4.smoothstep(width.negate(), width, a);
      const seam = x.sub(this.opening.mul(4.53).add(0.082));
      const hit2 = edge3(seam).mul(edge3(N4.float(4.54).sub(x))).mul(edge3(N4.float(4.81).sub(y))).mul(N4.smoothstep(4.54, 4.608, line5.z)).mul(N4.oneMinus(N4.smoothstep(0.39, 0.803, l)));
      const lites = edge3(y.sub(3.32)).mul(edge3(N4.float(4.178).sub(y))).mul(edge3(seam.sub(0.107)));
      const m = N4.abs(N4.fract(seam.mul(1.302)).sub(0.5));
      const glow12 = lites.mul(edge3(N4.float(0.433).sub(m)));
      const steel6 = N4.vec3(0.073, 0.107, 0.127).mul(edge3(seam.sub(0.135)).mul(0.617).add(0.38));
      const shade2 = N4.mix(steel6, N4.vec3(0.42, 0.59, 0.75), glow12);
      return N4.mix(sample, shade2, hit2);
    })();
    const glass12 = car2.m.glass;
    const paint2 = car2.m.paint;
    if (!glass12.opacityNode) {
      const angle2 = N4.abs(N4.normalViewGeometry.dot(N4.positionViewDirection));
      const profile2 = N4.abs(N4.normalLocal.z);
      const side2 = N4.smoothstep(0.36, 0.86, profile2);
      const glancing = N4.oneMinus(N4.smoothstep(0.21, 0.91, angle2));
      const outer = N4.smoothstep(0.15, 0.5, N4.materialOpacity);
      glass12.opacityNode = this.tint ??= N4.materialOpacity.add(side2.mul(0.097).add(glancing.mul(0.101)).mul(outer));
      glass12.colorNode = this.glassColor ??= N4.materialColor.rgb.mul(N4.mix(N4.vec3(1), N4.vec3(0.67, 1.04, 1.14), side2));
      glass12.roughness = 0.107;
      glass12.clearcoatRoughness = 0.087;
      paint2.aoNode = this.ao ??= N4.smoothstep(0.113, 0.781, N4.positionWorld.y).mul(0.326).add(0.674);
    }
    for (const material of [paint2, glass12]) {
      const m = material;
      if (m.envNode !== inside) {
        m.envNode = inside;
        m.needsUpdate = true;
      }
    }
  }
  constructor(s) {
    s.root.updateWorldMatrix(true, true);
    const cast2 = (o) => {
      if (!o.visible || o === s.routes || o === s.table.pivot || o === s.lift.platform || s.gates.includes(o)) return;
      if (o instanceof T18.InstancedMesh && o.geometry.type === "BoxGeometry" && o.instanceColor && !o.material.map) {
        const shade2 = o.material;
        const glass12 = shade2.name === "glass";
        for (let i = 0; i < o.count; i++) {
          const transform = new T18.Matrix4(), tint2 = new T18.Color();
          o.getMatrixAt(i, transform);
          transform.premultiply(o.matrixWorld);
          o.getColorAt(i, tint2);
          const e2 = transform.elements, y = e2[13], z = e2[14];
          e2[13] -= probeY;
          if (shade2.isMeshBasicMaterial) {
            const rig = y > 4.85;
            if (rig) {
              tint2.set(Math.abs(z + 0.91) > 3.1 ? 16773596 : 15070719);
              transform.scale(V(1, 2.67, 1.48));
            }
            tint2.multiplyScalar(rig ? 6.4 : 1.23);
          } else if (glass12 && y > 4.8) {
            tint2.lerp(new T18.Color(12900854), 0.64).multiplyScalar(1.73);
          } else {
            const steel6 = shade2.name === "steel";
            const light4 = 0.154 + 0.128 * smooth(0.06, 4.41, y) + 0.117 * smooth(-3, 4.37, z);
            tint2.multiplyScalar(light4 * (steel6 ? 0.843 : 1));
            tint2.add(new T18.Color(725273));
          }
          this.pieces.push({ transform, tint: tint2 });
        }
      }
      for (const c of o.children) cast2(c);
    };
    cast2(s.root);
  }
  build(scene, key2) {
    const parts3 = this.pieces.slice();
    const panel5 = (x, y, z, w, h, d, color5, value) => {
      const transform = new T18.Matrix4().makeScale(w, h, d).setPosition(x, y - probeY, z);
      const tint2 = new T18.Color(color5).multiplyScalar(value);
      parts3.push({ transform, tint: tint2 });
    };
    const night = key2 === "night", late = key2 === "dusk", sunset = key2 === "sunset";
    const sky = night ? 3625605 : late ? 14976872 : sunset ? 16432012 : 15202047;
    const back = night ? 0.243 : late ? 0.72 : sunset ? 1.04 : 1.173;
    panel5(0, -0.05, 0, 31, 0.09, 29, 6317425, 0.68);
    panel5(0, 8, 18, 58, 29, 0.14, sky, back);
    panel5(0, 7.6, 17.842, 47, 6.61, 0.063, night ? 1122363 : late ? 7300224 : sunset ? 9862792 : 10854038, back * 0.655);
    panel5(0, 0.53, 17.25, 48, 2.2, 0.12, 7968430, back * 0.464);
    for (let i = 0; i < 14; i++) {
      const h = 1.67 + Math.sin(i * 2.11) * 0.845;
      panel5(-19 + i * 2.84, 1.41 + h / 2, 17.72, 2.898, h, 0.27, i % 3 ? 7705253 : 11643287, back * 0.526);
    }
    for (const s of [-1, 1]) {
      panel5(s * 8.83, 3.823, -3.25, 0.09, 0.314, 13.58, 15660799, 3.883);
      panel5(s * 9.13, 2.513, -1.47, 0.11, 0.128, 10.13, 16774374, 2.72);
      panel5(s * 8.467, 0.914, -3.725, 0.08, 1.43, 6.967, 11913697, 0.251);
      panel5(s * 9.15, 1.648, -4.9, 0.084, 0.193, 9.12, 16772824, 2.21);
    }
    panel5(0, 1.72, -8.516, 20.51, 0.203, 0.133, 16577775, 4.45);
    panel5(0, 3.89, -8.19, 17.61, 0.396, 0.112, 14675199, 3.19);
    panel5(7.93, 2.452, 1.3, 1.722, 4.615, 0.111, 16770250, 2.98);
    panel5(-5.52, 2.806, 3.965, 0.682, 4.05, 0.128, 16120831, 1.865);
    const m = new Crowd(new T18.BoxGeometry(), unlit(16777215), parts3.length);
    parts3.forEach((u, i) => {
      m.setMatrixAt(i, u.transform);
      m.setColorAt(i, u.tint);
    });
    m.computeBoundingSphere();
    scene.add(m);
  }
};


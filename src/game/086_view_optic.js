// src/view/optic.ts
const T26=__webgpu;
const N8=__tsl;
function opticShape(radius2, depth, n = 32, steps2 = 7) {
  const g = new T26.BufferGeometry(), vertices = [depth, 0, 0], normals2 = [1, 0, 0], uv8 = [0.5, 0.5], index2 = [];
  for (let j = 1; j <= steps2; j++) {
    const t2 = j / steps2, r = t2 * radius2;
    const sag2 = depth * (1 - 0.859 * t2 * t2 - 0.141 * t2 ** 4);
    const k = depth / radius2 * (1.718 * t2 + 0.564 * t2 ** 3), f = 1 / Math.hypot(1, k);
    for (let i = 0; i < n; i++) {
      const a = TAU * i / n, y = Math.cos(a), z = Math.sin(a);
      vertices.push(sag2, y * r, z * r);
      normals2.push(f, k * y * f, k * z * f);
      uv8.push(0.5 + z * t2 * 0.5, 0.5 + y * t2 * 0.5);
      const u = 1 + (j - 1) * n + i, v = 1 + (j - 1) * n + (i + 1) % n;
      if (j === 1) index2.push(0, u, v);
      else index2.push(u - n, u, v, v, v - n, u - n);
    }
  }
  for (const [name2, a, n2] of [["position", vertices, 3], ["normal", normals2, 3], ["uv", uv8, 2]]) g.setAttribute(name2, new T26.Float32BufferAttribute(a, n2));
  g.setIndex(index2);
  g.name = "Objective";
  return g;
}
function objective(p, m, x, y, z, r, depth, segments = 32) {
  return mesh(p, opticShape(r, depth, segments), m, x, y, z);
}
function matrixBeam(blade2) {
  const lens = new T26.MeshPhysicalNodeMaterial({ metalness: 0.36, roughness: 0.162, clearcoat: 1, clearcoatRoughness: 0.047, side: blade2 ? T26.DoubleSide : T26.FrontSide });
  lens.name = blade2 ? "Swept optic" : "Matrix element";
  const p = N8.uv().mul(2).sub(1), abs13 = N8.abs(p), extent = N8.max(abs13.x, abs13.y);
  const n = blade2 ? 6 : 4;
  const grid7 = N8.fract(N8.uv().mul(N8.vec2(n, blade2 ? 1 : 2))).mul(2).sub(1);
  const face4 = N8.abs(N8.normalViewGeometry.dot(N8.positionViewDirection));
  const width = N8.length(N8.fwidth(p));
  const far = N8.smoothstep(0.09, 0.61, width);
  const slope2 = N8.smoothstep(0.02, 0.59, face4).mul(0.6).add(0.444);
  const cone = N8.exp(N8.dot(p, p).mul(-1.86));
  const led = N8.oneMinus(N8.smoothstep(0.26, 0.82, N8.length(grid7)));
  const group7 = N8.oneMinus(N8.smoothstep(0.39, 0.953, N8.max(N8.abs(grid7.x), N8.abs(grid7.y))));
  const edge3 = N8.exp(N8.abs(extent.sub(0.872)).mul(-21.6));
  const peak = N8.vec3(0.895, 0.958, 1.02).mul(led.mul(1.64).add(group7.mul(0.334))).mul(cone.mul(0.672).add(0.674));
  const grade2 = N8.vec3(0.332, 0.629, 1).mul(edge3.mul(0.77).add(cone.mul(0.26)));
  const hot3 = N8.vec3(0.967, 0.992, 1).mul(blade2 ? 1.71 : 1.36);
  const flare = N8.mix(peak.add(grade2), hot3, far);
  const gain = N8.materialReference("lampPower", "color").b.mul(0.17).add(0.671);
  lens.colorNode = N8.vec3(0.046, 0.083, 0.133).mul(group7.add(0.51));
  lens.emissiveNode = flare.mul(slope2).mul(gain);
  return lens;
}
const opticGraphs = new Map();
function projector(white2, model2) {
  const key = model2 === "leto" ? "sera" : model2;
  if (!opticGraphs.has(key)) opticGraphs.set(key, lampGraph(model2));
  const lamp = opticGraphs.get(key).clone();
  lamp.lampPower = white2.color;
  return lamp;
}
function lampGraph(model2) {
  if (model2 === "brina" || model2 === "vela") return matrixBeam(model2 === "vela");
  const lamp = new T26.MeshPhysicalNodeMaterial({ metalness: 0.446, roughness: 0.162, clearcoat: 1, clearcoatRoughness: 0.064 });
  lamp.name = "Projection glass";
  const p = N8.uv().mul(2).sub(1);
  const r = N8.length(p);
  const pitch2 = N8.atan(p.y, p.x.add(1e-5));
  const width = N8.length(N8.fwidth(p));
  const facing = N8.abs(N8.normalViewGeometry.dot(N8.positionViewDirection));
  const power = N8.materialReference("lampPower", "color").b;
  const gain = power.mul(0.123).add(0.798);
  const soft = N8.smoothstep(0.087, 0.52, width);
  const ellipse = (x, y, u, v) => N8.length(p.sub(N8.vec2(x, y)).div(N8.vec2(u, v)));
  const ring6 = (at3, span5, blur) => N8.oneMinus(N8.smoothstep(span5, span5 + blur, N8.abs(r.sub(at3))));
  const radial = N8.sin(pitch2.mul(model2 === "miro" ? 28 : 38)).mul(0.5).add(0.5);
  const edge3 = N8.smoothstep(0.65, 0.99, r);
  const cutoff = N8.smoothstep(-0.285, -0.247, p.y);
  const angle2 = N8.smoothstep(0.22, 0.991, facing);
  const glint = N8.pow(N8.saturate(N8.oneMinus(ellipse(-0.318, 0.49, 0.313, 0.147))), 1.42);
  const spill = N8.pow(N8.saturate(N8.oneMinus(ellipse(0.148, -0.44, 0.721, 0.55))), 1.571);
  if (model2 === "miro") {
    const flute = N8.cos(p.x.mul(38.2)).mul(0.5).add(0.5);
    const prism2 = N8.sin(p.y.mul(21.8).add(flute)).mul(0.5).add(0.5);
    const bowl = N8.smoothstep(0.12, 0.53, r).mul(N8.oneMinus(N8.smoothstep(0.926, 1, r)));
    const facet = flute.mul(0.237).add(prism2.mul(0.269)).add(radial.mul(0.104)).add(0.228);
    const hot3 = N8.exp(ellipse(0, 0.064, 0.322, 0.225).mul(-1.2));
    const beam2 = hot3.mul(4.7).add(spill.mul(1.27)).add(bowl.mul(facet).mul(N8.oneMinus(cutoff).mul(0.52).add(0.469)));
    const glare = beam2.add(ring6(0.816, 0.014, 0.063).mul(0.437)).add(glint.mul(0.727));
    lamp.colorNode = N8.vec3(0.368, 0.319, 0.231).mul(facet.add(0.22));
    lamp.emissiveNode = N8.vec3(1, 0.731, 0.441).mul(N8.mix(glare, 0.953, soft)).mul(gain).mul(angle2.mul(0.79).add(0.49));
  } else {
    const cyan = N8.vec3(0.221, 0.591, 1);
    const corona = N8.exp(ellipse(0, -0.123, 0.53, 0.426).mul(-1.04));
    const source2 = N8.oneMinus(N8.smoothstep(0.548, 1.12, ellipse(0, -0.084, 0.472, 0.328)));
    const flux = N8.vec3(0.867, 0.942, 1).mul(source2.mul(2.34).add(corona.mul(0.946)).add(spill.mul(0.46)));
    const cup = ring6(0.713, 0.038, 0.167).mul(0.144).add(ring6(0.943, 0.023, 0.042).mul(0.517));
    const ribbon3 = ring6(0.564, 0.018, 0.051).mul(N8.oneMinus(cutoff)).mul(0.772);
    const oil = N8.vec3(0.173, 0.107, 0.378).mul(ring6(0.611, 0.037, 0.049));
    const pin2 = N8.vec3(1, 0.998, 0.949).mul(glint.mul(1.283));
    const flare = flux.add(cyan.mul(cup.add(ribbon3))).add(oil).add(pin2);
    const shade2 = N8.vec3(0.026, 0.067, 0.109).add(edge3.mul(N8.vec3(0.065, 0.107, 0.168)).mul(radial));
    lamp.colorNode = shade2;
    lamp.emissiveNode = N8.mix(flare, N8.vec3(0.795, 0.882, 0.94), soft).mul(gain).mul(angle2.mul(0.772).add(0.297));
  }
  return lamp;
}
function rimPoint2(a, w, h, pu, pv) {
  const round2 = (x, p) => Math.sign(x) * Math.abs(x) ** p;
  const y = Math.cos(a), z = Math.sin(a);
  return [Math.abs(y) < 1e-12 ? 0 : round2(y, pv) * h, Math.abs(z) < 1e-12 ? 0 : round2(z, pu) * w];
}
function bowedLens(depth, w, h, pu, pv, n, steps2) {
  const g = opticShape(1, depth, n, steps2);
  const p = g.attributes.position, uv8 = g.attributes.uv;
  for (let i = 1; i < p.count; i++) {
    const r = Math.ceil(i / n) / steps2, a = TAU * ((i - 1) % n) / n;
    const x = depth * (1 - 0.421 * r * r - 0.579 * r ** 6);
    const [ry, rz] = rimPoint2(a, 1, 1, pu, pv), y = ry * r, z = rz * r;
    p.setXYZ(i, x, y * h, z * w);
    uv8.setXY(i, 0.5 + z * 0.5, 0.5 + y * 0.5);
  }
  g.computeVertexNormals();
  g.name = "Shield";
  return g;
}
function pressedLens(high) {
  const r = 0.104;
  const g = opticShape(r, 0.034, high ? few(112, 56) : 50, high ? few(31, 16) : 15);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    const strength = Math.min(1, Math.max(0, (1 - Math.hypot(y, z) / r) * 6));
    const saw = Math.cos(TAU * z / 0.017);
    const second = Math.cos(TAU * y / 0.022) * Math.min(1, Math.max(0, -y * 26));
    const delta = (68e-5 * (saw - 0.31 * Math.cos(2 * TAU * z / 0.017)) + 23e-5 * second) * strength;
    p.setX(i, p.getX(i) + delta - 38e-5);
  }
  g.computeVertexNormals();
  return g;
}


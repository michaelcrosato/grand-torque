// src/view/rotor.ts
const T30=__webgpu;
var pitch = TAU / 42;
var sectors = 42;
var axial = 0.011;
var vent = 395e-5;
function bore(disc, i) {
  const a = (i + 0.5) * pitch + (i % 3 - 1) * 0.013, r = disc * (0.909 - 0.077 * (i % 3));
  return { x: r * Math.cos(a), y: r * Math.sin(a), radius: 368e-5 };
}
function plateGeometry(disc) {
  const data = [], norm = [], uv8 = [], indices = [];
  const chamfer = 73e-5, inner = disc * 0.518, outer = disc - chamfer;
  const facet = few(4, 2), hole2 = few(20, 8);
  for (const side2 of [-1, 1]) {
    const tri = (a, b, c) => {
      if (side2 < 0) indices.push(a, c, b);
      else indices.push(a, b, c);
    };
    const vertex = (x, y, z, nx, ny, nz) => {
      const id = data.length / 3;
      data.push(x, y, z * side2);
      norm.push(nx, ny, nz * side2);
      uv8.push(0.5 + x / (2 * disc), 0.5 + y / (2 * disc));
      return id;
    };
    const surface4 = (x, y, r0, z0, r1, z1, count2) => {
      const axis = Math.hypot(r1 - r0, z1 - z0);
      const radial = (z0 - z1) / axis, nz = (r1 - r0) / axis;
      for (let j = 0; j <= count2; j++) {
        const a = TAU * j / count2, c = Math.cos(a), s = Math.sin(a);
        const i = vertex(x + c * r0, y + s * r0, z0, c * radial, s * radial, nz);
        vertex(x + c * r1, y + s * r1, z1, c * radial, s * radial, nz);
        if (j) {
          tri(i - 2, i - 1, i);
          tri(i, i - 1, i + 1);
        }
      }
    };
    const n = sectors * facet;
    surface4(0, 0, outer, axial, disc, axial - chamfer, n);
    surface4(0, 0, disc, axial - chamfer, disc, vent, n);
    surface4(0, 0, inner, vent, inner, axial, n);
    for (let i = 0; i < sectors; i++) {
      const { x, y, radius: radius2 } = bore(disc, i);
      const rim3 = radius2 + chamfer;
      surface4(x, y, radius2, vent, radius2, axial - chamfer, hole2);
      surface4(x, y, radius2, axial - chamfer, rim3, axial, hole2);
      const cell = [];
      const corner = (theta, r) => cell.push([Math.cos(theta) * r, Math.sin(theta) * r]);
      const radii = [outer, disc * 0.909, disc * 0.832, disc * 0.755, disc * 0.659, inner];
      for (let j = 0; j < facet; j++) corner(pitch * (i + j / facet), outer);
      for (let j = 0; j < radii.length - 1; j++) corner(pitch * (i + 1), radii[j]);
      for (let j = facet; j > 0; j--) corner(pitch * (i + j / facet), inner);
      for (let j = radii.length - 1; j > 0; j--) corner(pitch * i, radii[j]);
      for (const face4 of [1, -1]) {
        const edge3 = cell.map(([u, v], k) => {
          const [a, b] = cell[(k + cell.length - 1) % cell.length];
          const z = face4 > 0 ? axial : vent, ratio2 = face4 < 0 && Math.hypot(u, v) > outer - 1e-6 ? disc / outer : 1;
          const px2 = u * ratio2, py = v * ratio2;
          return { id: vertex(px2, py, z, 0, 0, face4), j: Math.round(Math.atan2((v + b) / 2 - y, (u + a) / 2 - x) * hole2 / TAU) };
        });
        const start2 = data.length / 3;
        for (let j = 0; j < hole2; j++) {
          const a = TAU * j / hole2, r = face4 > 0 ? rim3 : radius2;
          vertex(x + Math.cos(a) * r, y + Math.sin(a) * r, face4 > 0 ? axial : vent, 0, 0, face4);
        }
        const at3 = (j) => start2 + (j + hole2) % hole2;
        for (let k = 0; k < edge3.length; k++) {
          const a = edge3[k], b = edge3[(k + 1) % edge3.length];
          let j = b.j;
          if (j < a.j) j += hole2;
          if (face4 > 0) tri(a.id, b.id, at3(j));
          else tri(a.id, at3(j), b.id);
          for (; j > a.j; j--) {
            if (face4 > 0) tri(a.id, at3(j), at3(j - 1));
            else tri(a.id, at3(j - 1), at3(j));
          }
        }
      }
    }
  }
  const g = new T30.BufferGeometry();
  g.setAttribute("position", new T30.Float32BufferAttribute(data, 3));
  g.setAttribute("normal", new T30.Float32BufferAttribute(norm, 3));
  g.setAttribute("uv", new T30.Float32BufferAttribute(uv8, 2));
  g.setIndex(indices);
  return g;
}
function saddle(p, m, r0, r1, a, arc, z, depth, bevel2) {
  const radius2 = (r1 + r0) / 2;
  const k = bevel2 > 0 ? 5 : 1, n = bevel2 > 0 ? 4 + Math.max(2, Math.ceil(arc * 22)) : 6;
  const g = new T30.BoxGeometry(1, 1, 1, k, n, k);
  const { position: pos, normal: nor } = g.attributes;
  const v = V(), f = V(), centre3 = V(), counts = V(k, n, k), dim = V((r1 - r0) * 0.5, radius2 * arc, depth * 0.5);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).multiplyScalar(2);
    if (bevel2 > 0) {
      for (const c2 of ["x", "y", "z"]) {
        centre3[c2] = clamp(v[c2] * counts[c2] / (counts[c2] - 4), -1, 1) * (dim[c2] - bevel2);
        f[c2] = Math.sign(v[c2]) * Math.max(0, 1 + counts[c2] * (Math.abs(v[c2]) - 1) / 4);
      }
      f.normalize();
      v.copy(centre3).addScaledVector(f, bevel2);
    } else {
      f.fromBufferAttribute(nor, i);
      v.multiply(dim);
    }
    const angle2 = a + v.y / radius2, r = radius2 + v.x, c = Math.cos(angle2), s = Math.sin(angle2);
    pos.setXYZ(i, r * c, r * s, z + v.z);
    f.y *= radius2 / r;
    f.normalize();
    nor.setXYZ(i, f.x * c - f.y * s, f.y * c + f.x * s, f.z);
  }
  mesh(p, g, m);
}
function brakeAssembly(centre3, holder, R, f, m, brakes, enamel2, kit, high) {
  const disc = R * (kit ? 0.81 : 0.744), origin = f * 0.054;
  const axis = Math.PI - 0.146, steel6 = m.trim;
  if (!high) cyl(centre3, brakes, disc, 0.022, 0, 0, origin, "z", 24);
  else {
    mesh(centre3, plateGeometry(disc), brakes, 0, 0, origin);
    // Behind the rims, and a pixel or less on a phone: the vents, bolts and engraving.
    if (!globalThis.__matrixLite) for (let i = 0; i < sectors; i++) {
      const a = pitch * i, r = disc * 0.754;
      box(centre3, steel6, disc * 0.472, 23e-4, vent * 2, Math.cos(a) * r, Math.sin(a) * r, origin).rotation.z = a;
    }
    cyl(centre3, steel6, disc * 0.519, 0.0219, 0, 0, origin, "z", 84);
    const face4 = f * 0.58;
    const size4 = face4 - 5e-3 - origin;
    cyl(centre3, steel6, R * 0.301, size4, 0, 0, origin + size4 * 0.5, "z", 60, disc * 0.514);
    ring(centre3, m.dark, disc * 0.539, 14e-4, 0, 0, origin + 0.0105, "z", 64);
    cyl(centre3, m.chrome, R * 0.309, 0.011, 0, 0, face4, "z", 60);
    ring(centre3, m.dark, R * 0.265, 2e-3, 0, 0, face4 + 5e-3, "z", 48);
    cyl(centre3, steel6, R * 0.131, 0.031, 0, 0, face4 + 0.017, "z", 32);
    cyl(centre3, m.dark, R * 0.089, 3e-3, 0, 0, face4 + 0.033, "z", 18);
    for (let i = 0; i < 5; i++) {
      const a = TAU * i / 5, x = Math.cos(a) * R * 0.214, y = Math.sin(a) * R * 0.214;
      cyl(centre3, steel6, 69e-4, 0.029, x, y, face4 + 0.02, "z", 14);
      cyl(centre3, m.dark, 53e-4, 1e-3, x, y, face4 + 0.0345, "z", 14);
    }
    if (!globalThis.__matrixLite) for (let i = 0; i < 12; i++) {
      const a = TAU * i / 12, r = disc * 0.585;
      cyl(centre3, m.dark, 57e-4, 5e-3, Math.cos(a) * r, Math.sin(a) * r, origin + 0.01188, "z", 12);
      cyl(centre3, m.chrome, 47e-4, 4e-3, Math.cos(a) * r, Math.sin(a) * r, origin + 0.013, "z", 6);
    }
    batch(centre3, true);
  }
  for (const sign of [-1, 1]) {
    if (high) {
      saddle(holder, m.dark, disc * 0.636, disc - 22e-4, axis, 0.371, origin + 0.01392 * sign, 48e-4, 133e-5);
      saddle(holder, steel6, disc * 0.646, disc + 5e-4, axis, 0.405, origin + 0.0165 * sign, 24e-4, 87e-5);
    }
    saddle(holder, enamel2, disc * 0.673, disc + 74e-4, axis, 0.456, origin + sign * 0.02366, 0.015, high ? 51e-4 : 0);
  }
  for (const i of high ? [-1, 0, 1] : [0]) {
    saddle(holder, enamel2, disc + 34e-4, disc + 0.0126, axis + i * 0.312, high ? i ? 0.082 : 0.094 : 0.39, origin, 0.051, high ? 36e-4 : 0);
  }
  if (high) {
    saddle(holder, enamel2, disc * 0.68, disc + 1e-3, axis, 0.308, origin + 0.0308, 6e-3, 26e-4);
    for (const side2 of globalThis.__matrixLite ? [] : [-1, 1]) {
      const a = axis + 0.367 * side2, r = disc * 0.831, x = r * Math.cos(a), y = r * Math.sin(a);
      cyl(holder, steel6, 78e-4, 3e-3, x, y, origin + 0.0312, "z", 20);
      cyl(holder, m.chrome, 53e-4, 38e-4, x, y, origin + 0.0318, "z", 6);
      cyl(holder, m.dark, 275e-5, 24e-4, x, y, origin + 0.0328, "z", 6);
      saddle(holder, m.dark, disc * 0.724, disc * 0.968, axis + 0.214 * side2, 0.031, origin + 0.03338, 2e-3, 91e-5);
      saddle(holder, enamel2, disc * 0.741, disc * 0.976, axis + 0.224 * side2, 0.014, origin + 0.03407, 24e-4, 11e-4);
    }
    for (const stripe2 of [-1, 0, 1]) {
      const a = axis + 0.041 * stripe2, r = disc * 0.847;
      const badge = box(holder, m.white, 0.031, 37e-4, 125e-5, Math.cos(a) * r, Math.sin(a) * r, origin + 0.03407, 5e-4);
      badge.rotation.z = a - 0.45;
    }
  }
  batch(holder, true);
}


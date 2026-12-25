// src/view/massif.ts
function highlands(level, fast) {
  const steps2 = fast ? [704, 576, 512][level] : [2192, 1808, 1648][level];
  const layers = fast ? [14, 12, 10][level] : [28, 23, 19][level];
  const stride = layers + 1, n = (steps2 + 1) * stride;
  const repeat = 20 + level * 7;
  const cols = new Float32Array(n * 3), cover = new Float32Array(n), strata = new Float32Array(n), soil = new Float32Array(n);
  const near = 1 - level * 0.5;
  let u = 0, v = 0, dx2, dz, a, b;
  const geo = gridGeo(steps2, layers, (i, j) => {
    const q2 = j / layers;
    if (!j) {
      const angle2 = TAU * (i % steps2) / steps2;
      dx2 = Math.cos(angle2);
      dz = Math.sin(angle2);
      a = fbm(dx2 * 4 + level * 17, dz * 4, 6);
      b = fbm(dx2 * 12, dz * 12 + level * 3, 5);
    }
    const open = smooth(0.969, 0.32, dz), channel2 = smooth(0.115, 0.608, Math.abs(dx2 - 0.235));
    const weight = (0.13 + open * 0.87) * lerp(1, channel2, smooth(0.74, 0.9, dz));
    const massif = smooth(0.15, 0.82, a) * 0.71 + 0.26 * b + 0.126;
    const X3 = dx2 * 26 + 36 * level, Z3 = dz * 26 + 64 * level;
    const fold = fbm(X3 + q2 * 1.31, Z3 - q2 * 1.28, 5);
    const curve = fold * 0.73 + b * 0.28;
    const ravine = 1 - Math.abs(fbm(X3 * 1.71 + curve + q2 * 1.4, Z3 * 1.71 + q2 * 0.91, 4) - 0.46) * 2;
    const cliff = fbm(X3 * 2.15 + fold + q2 * 2.24, Z3 * 2.15 + q2 * 0.83 - level * 41, 4);
    const gully = 1 - Math.abs(noise(X3 * 4.87 + q2 * 4 + cliff, Z3 * 4.87 - q2 * 2.2 + curve) - 0.52) * 2;
    const grit = fbm(X3 * 7.36 + q2 * 9.7, Z3 * 7.36 - q2 * 5.66, 3);
    const h = (71 + level * 65) * massif + 32 * b + 15 * (fold - 0.43) + 8 * cliff;
    const shelf = smooth(0.04, 0.24, q2) * smooth(0.63, 0.23, q2);
    const rise2 = q2 * (0.775 + 0.225 * smooth(0.25, 0.89, q2));
    const cut2 = 37 * (fold - 0.49) + 22 * (cliff - 0.47) + 8.4 * (gully - 0.5) + 18 * (ravine - 0.61) + 13 * (grit - 0.41);
    const ledge = noise(X3 * 16.42 + q2 * 8.022 + cliff, Z3 * 16.42 + q2 * 12 + fold);
    const y = -17 + weight * (rise2 * h + cut2 * (0.25 + q2 * 0.9) - shelf * near * 5.84 + 5.47 * q2 * (ledge - 0.52));
    const r = 680 + level * 242 + 178 * q2 + 64 * (b - 0.44) + 14 * fold;
    const index2 = i * stride + j;
    cover[index2] = fold * 0.44 + cliff * 0.27 + grit * 0.33 + 0.42 * noise(48 * dx2 + q2 * 15, 48 * dz + q2 * 6);
    strata[index2] = ravine * 0.42 + gully * 0.29 + grit * 0.46;
    u = i / steps2 * repeat + level * 0.3142 + 0.053 * (b - 0.5);
    v = q2 * 0.374 + y / 259 + level * 0.226 + fold * 0.064;
    return [dx2 * r, y, dz * r - 234];
  }, false, () => [u, v]);
  const normals2 = geo.attributes.normal, pos = geo.attributes.position;
  for (let j = 0, k = steps2 * stride; j <= layers; j++, k++) {
    const v2 = V().fromBufferAttribute(normals2, j).add(V().fromBufferAttribute(normals2, k)).normalize();
    normals2.setXYZ(j, v2.x, v2.y, v2.z);
    normals2.setXYZ(k, v2.x, v2.y, v2.z);
  }
  const pine = new T9.Color(1388075), grove = new T9.Color(4413751), salt = new T9.Color(11770726);
  const ore = new T9.Color(3491403), stone = new T9.Color(10849907), limestone2 = new T9.Color(14401692);
  const color5 = new T9.Color(), grass = new T9.Color();
  const ring6 = (i) => (i + steps2) % steps2 * stride;
  for (let i = 0; i <= steps2; i++) for (let j = 0; j <= layers; j++) {
    const k = i * stride + j, q2 = j / layers, y = pos.getY(k);
    const grade2 = normals2.getY(k), green2 = cover[k], vein = strata[k];
    const shoulders = (pos.getY(ring6(i - 4) + j) + pos.getY(ring6(i + 4) + j)) * 0.5;
    const relief = clamp((y - shoulders) * 0.066, -0.58, 0.36);
    const steep = smooth(0.811, 0.318, grade2 - 0.11 * (vein - 0.61));
    const bare = clamp(0.624 * steep + 0.168 * level + 0.08 * q2 + 0.782 * (green2 - 0.482) + 0.19 * smooth(68, 184, y));
    const rock = clamp(smooth(0.356, 0.704, bare) + 0.67 * smooth(9, 1.4, y));
    soil[k] = clamp(1.14 - rock) * smooth(0.331, 0.598, grade2);
    const dry2 = smooth(0.645, 0.939, green2);
    grass.copy(pine).lerp(grove, smooth(0.432, 0.91, green2)).lerp(salt, dry2 * 0.4);
    color5.copy(ore).lerp(stone, smooth(0.31, 0.93, vein) * (0.38 + 0.62 * steep));
    color5.lerp(limestone2, 0.44 * smooth(0.625, 0.937, vein) * steep);
    color5.lerp(grass, 1 - rock);
    const shade2 = clamp(0.706 + relief + (0.746 * vein - 0.43) + 0.127 * green2, 0.21, 1.43);
    color5.multiplyScalar((fast ? 0.963 : 1.991) * shade2).toArray(cols, k * 3);
  }
  geo.setAttribute("color", new T9.BufferAttribute(cols, 3));
  return { geo, steps: steps2, layers, soil };
}
function spire() {
  const rng = new Random(248, "joint");
  const count2 = 7;
  const pos = [], cols = [], tex = [], index2 = [];
  const point = (x, y, z, l, u, v) => {
    pos.push(x, y, z);
    cols.push(l * 0.991, l, l * 0.948);
    tex.push(u, v);
  };
  point(0, -0.51, 0, 0.23, 0, 0.15);
  const rows2 = [[0.676, -0.189], [0.456, 0.34], [0.318, 0.776], [0.173, 0.94]];
  for (let j = 0; j < rows2.length; j++) {
    const [r, y] = rows2[j];
    for (let k = 0; k < count2; k++) {
      const a = TAU * k / count2 + 0.108 * j;
      const width = r * rng.range(0.772, 1.16);
      const h = y + rng.range(-0.12, 0.081);
      const x = Math.cos(a) * width + 0.145 * h;
      point(x, h, Math.sin(a) * width, rng.range(0.833, 1.273) * (0.32 + 0.88 * y), x * 0.083, h * 0.109);
      const i = j * count2 + 1 + k, t2 = j * count2 + 1 + (k + 1) % count2;
      if (j) index2.push(i - count2, i, t2, t2, t2 - count2, i - count2);
      else index2.push(0, i, t2);
      if (j === rows2.length - 1) index2.push(i, rows2.length * count2 + 1, t2);
    }
  }
  point(0.142, 1.062, 0.024, 1.21, 0.026, 0.11);
  const g = new T9.BufferGeometry();
  g.setIndex(index2);
  for (const [name2, array] of Object.entries({ position: pos, color: cols, uv: tex })) {
    g.setAttribute(name2, new T9.Float32BufferAttribute(array, name2 === "uv" ? 2 : 3));
  }
  g.computeVertexNormals();
  return g;
}
function foothills({ geo, layers, soil }, fast) {
  const forest = [], crags = [];
  const idx = geo.index, p = geo.attributes.position, n = geo.attributes.normal;
  const a = V(), b = V(), c = V(), hit2 = V();
  const rng = new Random(417, "coast pines");
  const uv8 = geo.attributes.color;
  for (let i = 0; i < idx.count; i += 3) {
    const ia = idx.getX(i), ib = idx.getX(i + 1), ic = idx.getX(i + 2);
    if (Math.max(p.getY(ia), p.getY(ib), p.getY(ic)) < -0.17) continue;
    a.fromBufferAttribute(p, ia);
    b.fromBufferAttribute(p, ib).sub(a);
    c.fromBufferAttribute(p, ic).sub(a);
    const area = Math.abs(b.x * c.z - b.z * c.x) * 0.5;
    const tries = Math.floor(rng.next() + area / (fast ? 55 : 18));
    for (let k = 0; k < tries; k++) {
      const u = Math.sqrt(rng.next()), v = rng.next();
      hit2.copy(a).addScaledVector(b, u * v).addScaledVector(c, u * (1 - v));
      const { x, y, z } = hit2;
      if (y < -0.161) continue;
      const band2 = ia % (layers + 1) / layers;
      const grade2 = (n.getY(ia) + n.getY(ib) + n.getY(ic)) / 3;
      const suitable = (soil[ia] + soil[ib] + soil[ic]) / 3;
      const cover = noise(x * 0.029, 23 + z * 0.029);
      const grow = smooth(0.291, 0.67, cover) * suitable;
      if (y > 4 && rng.next() < grow * (0.726 + 0.212 * band2)) {
        const h = rng.range(3.2, 6.7) * (0.738 + grow * 0.52);
        const w = h * rng.range(0.93, 1.846);
        const col = new T9.Color(rng.pick([4678713, 2837048, 1652526, 5070392, 3492152])).multiplyScalar(rng.range(0.756, 1.57));
        forest.push({ x, y, z, h, w, depth: w * rng.range(0.76, 1.132), yaw: rng.next() * TAU, color: col });
        for (const id of [ia, ib, ic]) {
          const shade2 = 1 - 0.076 * grow;
          uv8.setXYZ(id, uv8.getX(id) * shade2, uv8.getY(id) * shade2, uv8.getZ(id) * shade2);
        }
      } else if (y < 4.7 && rng.next() < 0.447 || grade2 < 0.564 && rng.next() < 0.118) {
        const h = rng.range(1.13, 6.02) * lerp(0.571, 1.027, smooth(1, 26, y));
        const w = h * rng.range(1.35, 2.136);
        crags.push({
          x,
          y,
          z,
          h,
          w,
          depth: w * rng.range(0.67, 1.218),
          yaw: 0.84 + noise(x * 0.018, z * 0.018) * 1.761,
          color: new T9.Color(rng.pick([12758418, 11180673, 9538425, 7827297])).multiplyScalar(rng.range(0.73, 1.26))
        });
      }
    }
  }
  for (let j = 0, last = p.count - layers - 1; j <= layers; j++) {
    const k = last + j;
    const v = V().fromBufferAttribute(uv8, j).lerp(V().fromBufferAttribute(uv8, k), 0.5);
    uv8.setXYZ(j, v.x, v.y, v.z);
    uv8.setXYZ(k, v.x, v.y, v.z);
  }
  return { forest, crags };
}
function plant(root, ridge, fast, m, pine) {
  const { forest, crags } = foothills(ridge, fast);
  const populate = (sites, shape, material) => {
    const group7 = new Crowd(shape, material, sites.length);
    const node = new T9.Object3D();
    for (const [i, site] of sites.entries()) {
      const { x, y, z, h, w, depth, yaw, color: color5 } = site;
      node.position.set(x, y, z);
      node.scale.set(w, h, depth);
      node.rotation.y = yaw;
      node.updateMatrix();
      group7.setMatrixAt(i, node.matrix);
      group7.setColorAt(i, color5);
    }
    group7.computeBoundingSphere();
    root.add(group7);
  };
  populate(forest, pine.g, pine.material);
  populate(crags, spire(), m);
}


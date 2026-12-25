// src/view/runoff.ts
const T80=__webgpu;
const N16=__tsl;
function chips(fast) {
  const size4 = fast ? 256 : 512;
  return tile(fabric(size4, size4, (g, w, h) => {
    const f = g.createImageData(w, h), rgba = f.data;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
      const signal5 = Math.sin(j * TAU * 13 / h);
      const s = hash(i + 61, j), n = hash(i + 300, j + 328);
      const c = 139 + 59 * s + 41 * n + 7 * signal5;
      rgba[k] = c + 11 * s;
      rgba[k + 1] = c + 3;
      rgba[k + 2] = c - 6 * s;
      rgba[k + 3] = 255;
    }
    g.putImageData(f, 0, 0);
    const rng = new Random(487, "chips");
    const N19 = fast ? 4466 : 10371;
    for (let i = 0; i < N19; i++) {
      const x = w * rng.next(), y = h * rng.next(), r = rng.range(9e-4, 58e-4) * w;
      const a = rng.next() * TAU, b = r * rng.range(0.38, 0.86);
      g.beginPath();
      g.ellipse(x, y + r * 0.41, r, b, a, 0, TAU);
      g.fillStyle = "#160f124d";
      g.fill();
      g.beginPath();
      g.ellipse(x, y, r, b, a, 0, TAU);
      g.fillStyle = rng.pick(["#b6866844", "#fff0ec94", "#837d7388", "#e3cfc744", "#eefcff69"]);
      g.fill();
    }
  }, true, false, few("", "chips")));
}
function wear(fast) {
  const n = fast ? 256 : 512;
  return tile(fabric(n, n / 2, (g, w, h) => {
    const f = g.createImageData(w, h), pixels2 = f.data;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
      const s = hash(i + 221, j + 722), n2 = hash(i + 462, j + 38);
      const mark = hash(189, j);
      const c = 177 + 54 * s + 33 * n2 + 11 * mark - (s < 0.048 ? 46 : 0);
      pixels2[k] = c;
      pixels2[k + 1] = c;
      pixels2[k + 2] = c - 2;
      pixels2[k + 3] = 255;
    }
    g.putImageData(f, 0, 0);
    const rng = new Random(913, "beam");
    for (let i = 0; i < 643; i++) {
      const x = rng.next() * w, y = rng.next() * h;
      g.fillStyle = i % 3 ? "#fff6de34" : "#4b495420";
      g.fillRect(x, y, rng.range(1, 87), rng.range(0.45, 1.74));
    }
    g.fillStyle = "#080b163f";
    g.fillRect(0, 0, 1.48, h);
    g.fillStyle = "#fff9eb64";
    g.fillRect(1.6, 0, 1, h);
  }));
}
function stripe(root, r, side2, m, columns, get, omit, step = 1) {
  const n = Math.ceil(r.n / step), k = columns - 1, sample = (i) => r.sample(Math.min(i * step, r.n));
  const uv8 = new Float32Array((n + 1) * columns * 2), color5 = new Float32Array((n + 1) * columns * 3);
  const water = new Float32Array(uv8.length), tint2 = new T80.Color();
  let dye;
  const v0 = 0.5 / Math.ceil(r.L / 4);
  const geo = gridGeo(n, k, (i, j) => {
    const p = sample(i), [d, h, u, v, t3, f] = get(p, Math.min(i * step, r.n), j), index2 = i * columns + j, x = side2 * d;
    if (dye !== t3) tint2.setHex(dye = t3);
    color5[index2 * 3] = tint2.r * f;
    color5[index2 * 3 + 1] = tint2.g * f;
    color5[index2 * 3 + 2] = tint2.b * f;
    uv8[index2 * 2] = u;
    uv8[index2 * 2 + 1] = v;
    water[index2 * 2] = 0.5 + side2 * 0.42857;
    water[index2 * 2 + 1] = i / n + v0;
    return [p.x - p.fz * x, height(p, x) + h, p.z + p.fx * x];
  }, side2 > 0);
  geo.setAttribute("uv", new T80.BufferAttribute(uv8, 2));
  geo.setAttribute("color", new T80.BufferAttribute(color5, 3));
  geo.setAttribute("uv1", new T80.BufferAttribute(water, 2));
  if (k <= 3 || n < 800) {
    mesh(root, geo, m, 0, 0, 0, false);
    return;
  }
  const a = geo.attributes.position, t2 = new T80.Vector3();
  for (let i = 0; i < n; i += 506) {
    const end2 = Math.min(n, i + 506), s = new T80.BufferGeometry(), box12 = new T80.Box3();
    for (const key2 of Object.keys(geo.attributes)) s.setAttribute(key2, geo.attributes[key2]);
    if (omit) {
      const indices = [], data = geo.index.array;
      for (let j = i; j < end2; j++) {
        if (omit(sample(j))) continue;
        for (let v = j * 6 * k; v < (j + 1) * 6 * k; v++) indices.push(data[v]);
      }
      if (!indices.length) continue;
      s.setIndex(indices);
    } else s.setIndex(new T80.BufferAttribute(geo.index.array.slice(i * 6 * k, end2 * 6 * k), 1));
    for (let j = i * columns; j < (end2 + 1) * columns; j++) box12.expandByPoint(t2.fromBufferAttribute(a, j));
    s.boundingBox = box12;
    s.boundingSphere = box12.getBoundingSphere(new T80.Sphere());
    mesh(root, s, m, 0, 0, 0, false);
  }
}
function rumble(root, r, side2, paint2, fast) {
  const x = [], uv8 = [], uv1 = [], rgb = [], triangles = [];
  const cuts = steps(fast), tone = new T80.Color(), base2 = new T80.Color();
  const fade = [0.65, 0.937, 1, 0.89, 0.462];
  const v0 = 0.5 / Math.ceil(r.L / 4);
  for (let i = 0; i < r.n; i++) {
    const a = r.sample(i), b = r.sample(i + 1);
    if (a.kerb !== side2) continue;
    base2.setHex(i % 8 < 4 ? 14999502 : 13384751);
    const patina = 0.822 + hash(i, side2 * 31) * 0.247;
    for (let k = 0; k <= cuts; k++) {
      const f = k / cuts, s = (i + f) * r.ds;
      const crest = kerbHeight(s);
      for (let j = 0; j < 5; j++) {
        const v = x.length / 3, d = section[j];
        const d1 = (a.half + d) * side2, d2 = (b.half + d) * side2;
        x.push(
          lerp(a.x - a.fz * d1, b.x - b.fz * d2, f),
          lerp(height(a, d1), height(b, d2), f) + crest * rib[j] + 4e-3,
          lerp(a.z + a.fx * d1, b.z + b.fx * d2, f)
        );
        uv8.push(s * 0.25, d * 0.5);
        uv1.push(0.5 + side2 * 0.42857, s / r.L + v0);
        tone.copy(base2).multiplyScalar(fade[j] * patina * (0.762 + crest * 8.1));
        rgb.push(tone.r, tone.g, tone.b);
        if (k === cuts || j === 4) continue;
        if (side2 > 0) triangles.push(v, v + 6, v + 5, v, v + 1, v + 6);
        else triangles.push(v, v + 5, v + 6, v, v + 6, v + 1);
      }
    }
  }
  if (!triangles.length) return;
  const geo = new T80.BufferGeometry();
  geo.setAttribute("position", new T80.Float32BufferAttribute(x, 3));
  geo.setAttribute("uv", new T80.Float32BufferAttribute(uv8, 2));
  geo.setAttribute("uv1", new T80.Float32BufferAttribute(uv1, 2));
  geo.setAttribute("color", new T80.Float32BufferAttribute(rgb, 3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  mesh(root, geo, paint2, 0, 0, 0, false);
}
var ribbing = [
  [0.04, 0.188, 0.531],
  [-0.012, 0.193, 0.741],
  [-0.096, 0.258, 0.87],
  [-0.096, 0.341, 1.097],
  [-0.014, 0.417, 0.72],
  [-0.014, 0.492, 0.582],
  [-0.096, 0.558, 0.869],
  [-0.096, 0.656, 1.069],
  [-0.011, 0.744, 0.949],
  [0.055, 0.748, 1.13]
];
function* runoff(root, r, field2, fast) {
  const detail = sharedTexture(root, "wear/" + fast, () => wear(fast));
  const polished = (metalness, dry2, damp8) => {
    const m = new T80.MeshStandardNodeMaterial({ map: detail, vertexColors: true, metalness });
    m.roughnessNode = N16.mix(dry2, damp8, N16.texture(field2, N16.uv(1)).r);
    return m;
  };
  const cement = polished(0.011, 0.818, 0.312);
  const paint2 = polished(0.027, 0.634, 0.207);
  const galvanized = mat(16777215, 0.427, 0.516, { map: detail, vertexColors: true, side: T80.DoubleSide });
  const posts = mat(8883854, 0.505, 0.377);
  const loose = mat(16777215, 0.94, 0, { map: sharedTexture(root, "chips/" + fast, () => chips(fast)), vertexColors: true });
  const bank = mat(16777215, 0.956, 0, { map: sharedTexture(root, "bank/" + fast, () => groundCover(fast)), vertexColors: true, side: T80.DoubleSide });
  const yard = r.id === "yard";
  const roll = Math.round(r.L / 4), repeat = Math.round(r.L / 6.2);
  for (const side2 of [-1, 1]) {
    const edge3 = (p) => side2 > 0 ? p.right : p.left;
    const paving = (p) => {
      if (yard) return edge3(p) + 0.087;
      const gap = p.gravel === side2 ? 1.052 : 1.396;
      const patch3 = noise(p.x * 0.856, p.z * 0.856) * 0.086 - 0.043;
      return lerp(p.half + gap + patch3, edge3(p) + 0.044, smooth(232, 221, Math.abs(r.rel(p.s))));
    };
    stripe(root, r, side2, paint2, 2, (p, i, j) => {
      const wear2 = 0.865 + hash(i % r.n, side2 * 24) * 0.143;
      return [p.half - 0.248 + j * 0.186, paintLift, i / r.n * roll, j * 0.093, 15131864, wear2];
    });
    stripe(root, r, side2, cement, 4, (p, i, j) => {
      const outer = paving(p), shade2 = 0.83 + noise(p.x * 0.073, p.z * 0.073) * 0.26;
      const d = [p.half - 0.067, p.half + 0.113, outer - 0.166, outer][j];
      return [d, -4e-3, i / r.n * roll, (d - p.half) * 0.5, yard ? 10331545 : 10066057, shade2 * [0.428, 0.866, 0.89, 0.556][j]];
    });
    yield;
    if (!yard) {
      stripe(root, r, side2, loose, 5, (p, i, j) => {
        const inner = paving(p) - 0.039, end2 = edge3(p) + 0.27;
        const f = [0, 0.087, 0.35, 0.74, 1][j], d = lerp(inner, end2, f);
        const amount = 0.727 + 0.276 * noise(p.x * 0.364, p.z * 0.364) + 0.18 * hash(i % r.n, j);
        const face4 = p.gravel === side2 ? 14859674 : noise(p.x * 0.18, p.z * 0.18) > 0.46 ? 10002517 : 8489800;
        const falloff = [0.651, 1.063, 1, 0.888, 0.569][j];
        return [d, -8e-3, i / r.n * repeat, (d - p.half) * 0.237, face4, falloff * amount];
      });
      yield;
      rumble(root, r, side2, paint2, fast);
      yield;
    }
    // Behind a sea wall there is no bank: what's left of it stays inside the wall.
    const walled = (p) => !yard && side2 === r.dir && seaWalls(r).some(([a, b]) => r.world(p.s) >= a && r.world(p.s) <= b);
    stripe(root, r, side2, bank, 4, (p, i, j) => {
      const distance4 = [0.016, 0.69, 2.58, 6.11][j];
      const grid7 = smooth(247, 199, Math.abs(r.rel(p.s)));
      const offset = walled(p) ? j * 0.2 : distance4 * (1 + noise(i * 0.19, j) * 0.19);
      const y = [-0.039, -0.243, -0.84, -1.862][j];
      const tint2 = yard ? 8885651 : grid7 > 0.57 ? 8418920 : 7566400;
      return [edge3(p) + offset, y, i / r.n * repeat, offset / 6, tint2, 0.6 + 0.624 * noise(p.x * 0.167, p.z * 0.114 + j)];
    });
    yield;
    const paddock = (p) => !yard && side2 === r.dir && Math.abs(r.rel(p.s)) < 78.426;
    stripe(root, r, side2, galvanized, ribbing.length, (p, i, j) => {
      const [d, y, f] = ribbing[j];
      return [edge3(p) + d, y, i / r.n * roll, y, 14079955, f * (0.886 + hash(i % r.n, 20) * 0.157)];
    }, paddock, few(1, 2));
    yield;
    const chunks = group(root);
    for (let i = 0; i < r.n; i += 4) {
      const p = r.sample(i), d = side2 * (edge3(p) + 0.12);
      if (paddock(p)) continue;
      box(chunks, posts, 0.145, 0.93, 0.13, p.x - p.fz * d, height(p, d) + 0.465, p.z + p.fx * d).rotation.y = -p.yaw;
    }
    batch(chunks);
  }
}


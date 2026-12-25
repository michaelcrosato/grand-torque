// src/view/geo.ts
const T3=__webgpu;
var V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z);
var mat = (color5, roughness = 0.6, metalness = 0, props = {}) => new T3.MeshStandardMaterial({ color: color5, roughness, metalness, ...props });
var unlit = (color5, props = {}) => new T3.MeshBasicMaterial({ color: color5, ...props });
var glow = (color5, amount = 1) => unlit(new T3.Color(color5).multiplyScalar(amount));
var at = (o, parent, x = 0, y = 0, z = 0) => {
  o.position.set(x, y, z);
  parent.add(o);
  return o;
};
function group(p, x = 0, y = 0, z = 0) {
  return at(new T3.Group(), p, x, y, z);
}
// Materials used to carry their map's id in their shader's key. sharing.ts now compares what the code reads.
function keyedMap(m) {
  return m;
}
function mesh(parent, g, m, x = 0, y = 0, z = 0, shadow = true) {
  const v = at(new T3.Mesh(g, keyedMap(m)), parent, x, y, z);
  v.castShadow = shadow && !m.transparent;
  v.receiveShadow = true;
  return v;
}
function roundGeo(w, h, d, r, n = 2) {
  r = Math.min(r, 0.5 * Math.min(w, h, d));
  const seg = n * 2 + 1;
  const geo = new T3.BoxGeometry(w, h, d, seg, seg, seg);
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const p = V(), ctr = V(), radii = V(w * 0.5 - r, h * 0.5 - r, d * 0.5 - r);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    for (const k of ["x", "y", "z"]) {
      const s = Math.sign(p[k]), a = Math.abs(p[k]) / (radii[k] + r);
      ctr[k] = s * radii[k];
      p[k] = s * clamp((a * seg - 1) / (seg - 1));
    }
    p.normalize();
    nor.setXYZ(i, p.x, p.y, p.z);
    p.multiplyScalar(r).add(ctr);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  return geo;
}
/** A phone's picture has a quarter of a desktop's pixels or less: `lean` pieces there for what a desktop draws with `many`. */
var few = (many, lean) => globalThis.__matrixLite ? lean : many;
var budget = false;
function buildCompact(enabled, fn) {
  const old = budget;
  budget = enabled || globalThis.__matrixLite;
  try {
    fn();
  } finally {
    budget = old;
  }
}
function box(p, m, w, h, d, x = 0, y = 0, z = 0, r = 0) {
  return mesh(p, r && (!budget || r > 0.016) ? roundGeo(w, h, d, r, budget ? 1 : 2) : new T3.BoxGeometry(w, h, d), m, x, y, z);
}
function sphere(p, m, rx, ry, rz, x = 0, y = 0, z = 0, n = 16) {
  const ob = mesh(p, new T3.SphereGeometry(1, budget ? Math.min(9, n) : n, budget ? 5 : Math.max(5, n / 2)), m, x, y, z);
  ob.scale.set(rx, ry, rz);
  return ob;
}
function cyl(p, m, r, h, x = 0, y = 0, z = 0, side2 = "y", n = 24, r2 = r, open = false) {
  const obj = mesh(p, new T3.CylinderGeometry(r, r2, h, budget ? Math.min(14, n) : few(n, Math.min(20, n)), 1, open), m, x, y, z);
  if (side2 === "x") obj.rotation.z = -Math.PI / 2;
  if (side2 === "z") obj.rotation.x = Math.PI / 2;
  return obj;
}
function ring(p, m, rad, tube, x = 0, y = 0, z = 0, side2 = "z", n = 40) {
  const ob = mesh(p, new T3.TorusGeometry(rad, tube, budget ? 4 : few(8, 4), budget ? Math.min(17, n) : few(n, n > 48 ? n >> 1 : n)), m, x, y, z);
  if (side2 === "x") ob.rotation.y = Math.PI * 0.5;
  if (side2 === "y") ob.rotation.x = Math.PI * 0.5;
  return ob;
}
function rod(p, m, a, b, r, r2 = r, n = 10) {
  const start2 = V(...a), end2 = V(...b), v = end2.clone().sub(start2), mid2 = start2.lerp(end2, 0.5);
  const ob = cyl(p, m, r2, v.length(), mid2.x, mid2.y, mid2.z, "y", n, r);
  ob.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return ob;
}
function line(p, m, points, r, n = 5, samples = points.length, loop = false) {
  const curve = new T3.CatmullRomCurve3(points.map((a) => V(...a)), loop);
  return mesh(p, new T3.TubeGeometry(curve, budget ? Math.ceil(samples * 0.63) : samples, r, budget ? 4 : n, loop), m);
}
function gridGeo(n, k, point, reverse = false, uv8) {
  const g = new T3.BufferGeometry(), count2 = (n + 1) * (k + 1), verts = new Float32Array(count2 * 3), tex = new Float32Array(count2 * 2);
  const indices = count2 > 65535 ? new Uint32Array(n * k * 6) : new Uint16Array(n * k * 6);
  let o = 0;
  for (let i = 0, a = 0; i <= n; i++) for (let j = 0; j <= k; j++, a++) {
    const p = point(i, j);
    verts[a * 3] = p[0];
    verts[a * 3 + 1] = p[1];
    verts[a * 3 + 2] = p[2];
    if (uv8) {
      const q2 = uv8(i, j);
      tex[a * 2] = q2[0];
      tex[a * 2 + 1] = q2[1];
    } else {
      tex[a * 2] = i / n;
      tex[a * 2 + 1] = j / k;
    }
    if (i === n || j === k) continue;
    const b = a + k + 1, c = b + 1, d = a + 1;
    indices[o] = indices[o + 3] = a;
    indices[o + 1] = reverse ? c : b;
    indices[o + 2] = reverse ? b : c;
    indices[o + 4] = reverse ? d : c;
    indices[o + 5] = reverse ? c : d;
    o += 6;
  }
  g.setAttribute("position", new T3.BufferAttribute(verts, 3));
  g.setAttribute("uv", new T3.BufferAttribute(tex, 2));
  g.setIndex(new T3.BufferAttribute(indices, 1));
  g.setAttribute("normal", new T3.BufferAttribute(facings(verts, indices), 3));
  return g;
}
/** What computeVertexNormals() makes of these triangles, to the last bit, in a fraction of the time. */
function facings(p, triangles) {
  const out2 = new Float32Array(p.length);
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i] * 3, b = triangles[i + 1] * 3, c = triangles[i + 2] * 3;
    const cx = p[c] - p[b], cy = p[c + 1] - p[b + 1], cz = p[c + 2] - p[b + 2], ax = p[a] - p[b], ay = p[a + 1] - p[b + 1], az = p[a + 2] - p[b + 2];
    const x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax;
    out2[a] += x;
    out2[a + 1] += y;
    out2[a + 2] += z;
    out2[b] += x;
    out2[b + 1] += y;
    out2[b + 2] += z;
    out2[c] += x;
    out2[c + 1] += y;
    out2[c + 2] += z;
  }
  for (let i = 0; i < out2.length; i += 3) {
    const x = out2[i], y = out2[i + 1], z = out2[i + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    out2[i] = x * l;
    out2[i + 1] = y * l;
    out2[i + 2] = z * l;
  }
  return out2;
}
/** An attribute's numbers, `size4` to a vertex: its own array where they lie like that already. */
function sideBySide(a, size4) {
  if (!a) return null;
  if (a.isBufferAttribute && !a.normalized && a.itemSize === size4) return a.array;
  const out2 = new Float64Array(a.count * size4);
  for (let i = 0; i < a.count; i++) for (let c = 0; c < size4; c++) out2[i * size4 + c] = a.getComponent(i, c);
  return out2;
}
/** The same shape with each corner kept once: Three's round ones repeat theirs for every face that meets there. */
function weld(g) {
  if (g.index) return g;
  const keys = Object.keys(g.attributes), n = g.attributes.position.count, at = /* @__PURE__ */ new Map(), kept = [], indices = [];
  for (let i = 0; i < n; i++) {
    let key2 = "";
    for (const k of keys) {
      const { array, itemSize } = g.attributes[k];
      for (let c = i * itemSize; c < (i + 1) * itemSize; c++) key2 += Math.round(array[c] * 8192) + " ";
    }
    if (!at.has(key2)) at.set(key2, kept.push(i) - 1);
    indices.push(at.get(key2));
  }
  for (const k of keys) {
    const { array, itemSize } = g.attributes[k], out2 = new Float32Array(kept.length * itemSize);
    kept.forEach((i, j) => out2.set(array.subarray(i * itemSize, (i + 1) * itemSize), j * itemSize));
    g.setAttribute(k, new T3.BufferAttribute(out2, itemSize));
  }
  g.setIndex(indices);
  return g;
}
function grid(p, m, n, k, point, flip = false) {
  return mesh(p, gridGeo(n, k, (i, j) => point(i / n, j / k), flip), m);
}
function flipped(ctx, dst) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  const a = ctx.getImageData(0, 0, w, h).data;
  dst ??= new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) dst.set(a.subarray(j * w * 4, (j + 1) * w * 4), (h - j - 1) * w * 4);
  return dst;
}
function pixels(ctx, tex) {
  flipped(ctx, tex.image.data);
  tex.needsUpdate = true;
}
/** Geometry only the graphics chip reads: once it has its copy, the arrays here go (see shareBuilds). */
var chipOnly = /* @__PURE__ */ new WeakSet();
function handOver(g) {
  for (const a of [g.index, ...Object.values(g.attributes)]) if (a) chipOnly.add(a);
  return g;
}
/**
 * Pictures that no opening view shows: drawn once the menu is there (see buildRace), or when they're first looked at. In
 * the order they were asked for, as if there had been no waiting: some draw their dice from the same cup.
 */
var postponed = [];
function catchUp() {
  return paintNext(postponed);
}
/**
 * Puts something together without its pictures, which are left in `queue`: painting each can be a step of its own then,
 * and nothing stands still for all of them. In the order they were asked for, too, and at the latest when they're first
 * looked at.
 */
var unpainted = null;
function patiently(build, queue) {
  const before = unpainted;
  unpainted = queue;
  try {
    return build();
  } finally {
    unpainted = before;
  }
}
function paintNext(queue) {
  const next = queue[0];
  if (next?.(true)) queue.shift();
  return next;
}
/** What `steps2` comes to, without a pause. */
function atOnce(steps2) {
  for (; ; ) {
    const { done, value } = steps2.next();
    if (done) return value;
  }
}
/**
 * A texture drawn here, or on a phone the same drawing ready made: the few that take a phone long to draw come as
 * pictures in one small file (see tools/ready.mjs). `made` is its name there. If it hasn't come, it's drawn. `draw` may be
 * a generator: it's drawn in as many steps then, where there's time for that.
 */
function fabric(w, h, draw, srgb = true, live = false, made = "", later = false) {
  const picture = made && globalThis.__torqueReady?.take(made);
  if (picture) {
    const tex = new T3.Texture(picture);
    tex.flipY = false;
    if (srgb) tex.colorSpace = T3.SRGBColorSpace;
    tex.minFilter = T3.LinearMipmapLinearFilter;
    tex.magFilter = T3.LinearFilter;
    tex.anisotropy = globalThis.__matrixLite ? 2 : 8;
    tex.needsUpdate = true;
    return tex;
  }
  // Keep the dashboard's live canvas at its authored size. Downsample
  // static artwork before the CPU readback and the upload to the device.
  const scale = globalThis.__matrixLite && !live && Math.max(w, h) > 512 ? 512 / Math.max(w, h) : 1;
  const width = Math.max(1, Math.round(w * scale)), height3 = Math.max(1, Math.round(h * scale));
  const begin = () => {
    const el5 = document.createElement("canvas");
    el5.width = w;
    el5.height = h;
    const ctx = el5.getContext("2d", { willReadFrequently: true });
    const steps2 = draw(ctx, w, h);
    return { ctx, steps: steps2?.next ? steps2 : null };
  };
  const finish = (ctx) => {
    if (scale === 1) return ctx;
    const smaller = document.createElement("canvas");
    smaller.width = width;
    smaller.height = height3;
    const surface2 = smaller.getContext("2d", {willReadFrequently: true});
    surface2.drawImage(ctx.canvas, 0, 0, width, height3);
    ctx.canvas.width = ctx.canvas.height = 1;
    return surface2;
  };
  const paint = () => {
    const { ctx, steps: steps2 } = begin();
    if (steps2) atOnce(steps2);
    return finish(ctx);
  };
  const queue = later ? postponed : live ? null : unpainted;
  const surface = queue ? null : paint(), tex = new T3.DataTexture(queue ? null : new Uint8Array(width * height3 * 4), width, height3);
  if (srgb) tex.colorSpace = T3.SRGBColorSpace;
  tex.minFilter = T3.LinearMipmapLinearFilter;
  tex.magFilter = T3.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = globalThis.__matrixLite ? 2 : 8;
  if (surface) {
    pixels(surface, tex);
  } else tex.needsUpdate = true;
  if (live) {
    tex.userData.surface = surface;
    return tex;
  }
  if (surface) surface.canvas.width = surface.canvas.height = 1;
  // The graphics chip has its own copy, so this one goes. Should it ever be asked for again, it's drawn again.
  let { data } = tex.image, painted = !queue;
  let drawing = null;
  /** Draws it, or only a `bit` more of it: true once it's there. */
  const again = (bit) => {
    if (data) return true;
    if (!draw) return data = new Uint8Array(width * height3 * 4);
    drawing ??= begin();
    if (drawing.steps) {
      if (!bit) atOnce(drawing.steps);
      else if (!drawing.steps.next().done) return false;
    }
    const surface2 = finish(drawing.ctx);
    drawing = null;
    painted = true;
    data = flipped(surface2);
    surface2.canvas.width = surface2.canvas.height = 1;
    return true;
  };
  queue?.push(again);
  tex.image = { width, height: height3, get data() {
    if (queue?.includes(again)) for (let next; next !== again; next()) next = queue.shift();
    again();
    return data;
  } };
  tex.onUpdate = () => {
    data = null;
  };
  // The drawing knows the course or the car it was for. Once that's gone, a picture that's kept mustn't keep it.
  tex.userData.forget = () => {
    if (painted) draw = null;
  };
  tex.addEventListener("dispose", tex.userData.forget);
  return tex;
}
function tile(tex, x = 1, y = 1) {
  tex.wrapS = tex.wrapT = T3.RepeatWrapping;
  tex.repeat.set(x, y);
  return tex;
}
function smoothLookup(curve, x, j) {
  const last = curve.length - 1;
  if (x <= curve[0][0]) return curve[0][j];
  if (x >= curve[last][0]) return curve[last][j];
  let i = 0;
  while (i + 1 < last && x > curve[i + 1][0]) i++;
  const a = curve[i], b = curve[i + 1], d = b[0] - a[0], t2 = (x - a[0]) / d;
  const slope2 = (k) => (curve[k + 1][j] - curve[k][j]) / (curve[k + 1][0] - curve[k][0]);
  const mean = (u, v) => u * v <= 0 ? 0 : 2 * u * v / (u + v);
  const m = slope2(i), ma = i === 0 ? m : mean(slope2(i - 1), m), mb = i + 1 === last ? m : mean(m, slope2(i + 1));
  return a[j] + d * t2 * (ma + t2 * (3 * m - 2 * ma - mb + t2 * (ma + mb - 2 * m)));
}
function batch(parent, descend = false, combine3) {
  const groups2 = /* @__PURE__ */ new Map();
  parent.updateWorldMatrix(true, true);
  const parentInv = parent.matrixWorld.clone().invert();
  const gather = (v) => {
    if (!(v instanceof T3.Mesh) || v instanceof T3.InstancedMesh || Array.isArray(v.material) || v.userData.live) return;
    const key2 = combine3?.(v.material) ?? v.material, list = groups2.get(key2) || [];
    list.push(v);
    groups2.set(key2, list);
  };
  if (descend) parent.traverse(gather);
  else parent.children.forEach(gather);
  for (const [m, objects] of groups2) {
    if (objects.length < 2 && !m.vertexColors) continue;
    let count2 = 0, ic = 0;
    for (const ob of objects) {
      count2 += ob.geometry.attributes.position.count;
      ic += ob.geometry.index?.count || ob.geometry.attributes.position.count;
    }
    const pos = new Float32Array(count2 * 3), nor = new Float32Array(count2 * 3), uv8 = new Float32Array(count2 * 2), idx = count2 > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
    const colors2 = m.vertexColors ? new Float32Array(count2 * 3) : null;
    let offset = 0, first = 0, casts = false, receives = false;
    const matrix = new T3.Matrix4(), normal = new T3.Matrix3(), e2 = matrix.elements, q2 = normal.elements;
    for (const v of objects) {
      matrix.multiplyMatrices(parentInv, v.matrixWorld);
      normal.getNormalMatrix(matrix);
      const g2 = v.geometry, p = g2.attributes.position, P = sideBySide(p, 3), N = sideBySide(g2.attributes.normal, 3), tex = sideBySide(g2.attributes.uv, 2);
      const { r, g: gr, b } = v.material.color;
      for (let i = 0; i < p.count; i++) {
        const addr = (offset + i) * 3, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], w = 1 / (e2[3] * x + e2[7] * y + e2[11] * z + e2[15]);
        pos[addr] = (e2[0] * x + e2[4] * y + e2[8] * z + e2[12]) * w;
        pos[addr + 1] = (e2[1] * x + e2[5] * y + e2[9] * z + e2[13]) * w;
        pos[addr + 2] = (e2[2] * x + e2[6] * y + e2[10] * z + e2[14]) * w;
        if (colors2) {
          colors2[addr] = r;
          colors2[addr + 1] = gr;
          colors2[addr + 2] = b;
        }
        if (N) {
          const u = N[i * 3], s = N[i * 3 + 1], t2 = N[i * 3 + 2];
          const nx = q2[0] * u + q2[3] * s + q2[6] * t2, ny = q2[1] * u + q2[4] * s + q2[7] * t2, nz = q2[2] * u + q2[5] * s + q2[8] * t2;
          const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          nor[addr] = nx * l;
          nor[addr + 1] = ny * l;
          nor[addr + 2] = nz * l;
        }
        if (tex) {
          uv8[(offset + i) * 2] = tex[i * 2];
          uv8[(offset + i) * 2 + 1] = tex[i * 2 + 1];
        }
      }
      if (g2.index) for (let j = 0, id = g2.index.array; j < id.length; j++) idx[first++] = offset + id[j];
      else for (let j = 0; j < p.count; j++) idx[first++] = offset + j;
      offset += p.count;
      casts ||= v.castShadow;
      receives ||= v.receiveShadow;
      v.removeFromParent();
    }
    const g = new T3.BufferGeometry();
    for (const [key2, arr, size4] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv8, 2]]) g.setAttribute(key2, new T3.BufferAttribute(arr, size4));
    if (colors2) g.setAttribute("color", new T3.BufferAttribute(colors2, 3));
    g.setIndex(new T3.BufferAttribute(idx, 1));
    const merged = mesh(parent, g, m, 0, 0, 0, casts);
    merged.receiveShadow = receives;
  }
}
/**
 * What nothing uses any more, for whoever needs the same again. When there's more than `most` of it, what has been there
 * the longest goes. `size4`: how much of that one takes.
 */
var Shelf = class {
  kept = /* @__PURE__ */ new Map();
  constructor(most, free, size4 = () => 1) {
    Object.assign(this, { most, free, size: size4 });
  }
  keep(key2, item) {
    const { kept } = this;
    kept.delete(key2);
    kept.set(key2, item);
    let all = 0;
    for (const o of kept.values()) all += this.size(o);
    for (const [k, o] of kept) {
      if (all <= this.most) return;
      kept.delete(k);
      all -= this.size(o);
      this.free(o, k);
    }
  }
  clear() {
    for (const [k, o] of this.kept) this.free(o, k);
    this.kept.clear();
  }
};
var prints = /* @__PURE__ */ new Map();
/** Pictures that the last course or car was painted with, a few million pixels of them: the next one wants many again. */
var idlePrints = new Shelf(few(8e6, 1.5e6), (sheet) => {
  if (sheet.users) return;
  prints.delete(sheet.id);
  sheet.texture.dispose();
}, ({ users, texture: { image } }) => users ? 0 : image.width * image.height);
var images = /* @__PURE__ */ new WeakSet();
var holdings = /* @__PURE__ */ new WeakMap();
function sharedTexture(owner, id, draw) {
  let sheet = prints.get(id);
  if (!sheet) {
    const texture10 = draw();
    images.add(texture10);
    sheet = { id, texture: texture10, users: 0 };
    prints.set(id, sheet);
  }
  let set2 = holdings.get(owner);
  if (!set2) {
    set2 = /* @__PURE__ */ new Set();
    holdings.set(owner, set2);
  }
  if (!set2.has(sheet)) {
    sheet.users++;
    set2.add(sheet);
  }
  return sheet.texture;
}
function destroy(root, materials = true) {
  const mats = /* @__PURE__ */ new Set(), geos = /* @__PURE__ */ new Set(), maps = /* @__PURE__ */ new Set();
  root.traverse((obj) => {
    const set2 = holdings.get(obj);
    if (set2 && materials) {
      for (const sheet of set2) if (--sheet.users === 0) {
        sheet.texture.userData.forget?.();
        idlePrints.keep(sheet.id, sheet);
      }
      holdings.delete(obj);
    }
    if (obj instanceof T3.Mesh || obj instanceof T3.Line || obj instanceof T3.Points) {
      geos.add(obj.geometry);
      if (obj instanceof T3.InstancedMesh) obj.dispose();
      if (materials) for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) if (!m.userData.shared) mats.add(m);
    }
  });
  for (const g of geos) g.dispose();
  for (const m of mats) {
    for (const value of Object.values(m)) if (value instanceof T3.Texture && !value.isRenderTargetTexture && !images.has(value)) maps.add(value);
    m.dispose();
  }
  for (const t2 of maps) t2.dispose();
  root.removeFromParent();
}


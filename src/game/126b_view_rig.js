// src/view/rig.ts
// A car drawn as a handful of meshes instead of its few hundred parts.
//
// Every part that moves (a wheel, a wishbone, the gear lever, a glove) keeps its own group in the scene and is moved
// exactly as before; those groups are the rig's bones. The parts' meshes are baked together. Each vertex names its bone
// and its material, and one table per car holds the bones' matrices and the materials' colours for the graphics card.
const T53R = __webgpu;
const N11R = __tsl;
const rigCode = /* @__PURE__ */ new Map();
/** The shader pieces that read a table of `size` vectors: bones from its start, materials from its end. */
function rigNodes(size4) {
  let code2 = rigCode.get(size4);
  if (code2) return code2;
  const { attribute, referenceBuffer, instanceIndex, int, varying } = N11R;
  const table = referenceBuffer("table", "vec4", size4);
  const part = attribute("part", "vec4").mul(255).add(0.5), nth = int(instanceIndex);
  const bone = int(part.x).add(nth.mul(int(part.z))).mul(3);
  const own2 = int(size4 - 2).sub(int(part.y).add(nth.mul(int(part.w))).mul(2));
  const tone = varying(table.element(own2)), shine2 = varying(table.element(own2.add(1)));
  rigCode.set(size4, code2 = {
    axes: [0, 1, 2].map((i) => table.element(bone.add(i))),
    color: tone.xyz,
    roughness: tone.w,
    light: shine2.xyz,
    metalness: shine2.w,
    materials: /* @__PURE__ */ new Map()
  });
  return code2;
}
(() => {
  const material = T53R.NodeMaterial.prototype, setup = material.setupPosition;
  material.setupPosition = function(builder) {
    const result = setup.call(this, builder);
    if (!(builder.object instanceof Rig)) return result;
    const { positionLocal, normalLocal, vec3, dot } = N11R;
    const [x, y, z] = rigNodes(builder.object.table.length / 4).axes.map((v) => v.toVar());
    if (builder.hasGeometryAttribute("normal")) {
      const n = normalLocal, along = (axis, k) => axis.xyz.mul(k.div(dot(axis.xyz, axis.xyz).max(1e-12)));
      normalLocal.assign(along(x, n.x).add(along(y, n.y)).add(along(z, n.z)));
    }
    const p = positionLocal;
    positionLocal.assign(x.xyz.mul(p.x).add(y.xyz.mul(p.y)).add(z.xyz.mul(p.z)).add(vec3(x.w, y.w, z.w)));
    return positionLocal;
  };
})();
/** One mesh of a car. It stands at the world's origin: its table's matrices are already the world's. */
var Rig = class extends T53R.Mesh {
  constructor(geometry, material, frame2) {
    super(geometry, material);
    this.frame = frame2;
    this.table = frame2.table;
    this.matrixAutoUpdate = false;
    this.receiveShadow = true;
    this.castShadow = geometry.userData.casts > 0;
  }
  /** The first mesh of each car sees to what all of them show. Their table can wait until one of them is drawn. */
  updateMatrixWorld() {
    if (this.frame.rigs[0] === this) this.frame.look();
  }
  /** Whoever has something to do before it's drawn gets the finished table. */
  before = () => this.frame.gather();
  get onBeforeRender() {
    return this.before;
  }
  set onBeforeRender(then) {
    this.before = (...args) => {
      this.frame.gather();
      then.apply(this, args);
    };
  }
  updateWorldMatrix() {
  }
  // The parts that cast a shadow come first in the index.
  onBeforeShadow() {
    this.geometry.drawRange.count = this.geometry.userData.casts;
  }
  onAfterShadow() {
    this.geometry.drawRange.count = Infinity;
  }
  raycast() {
  }
};
const rigSizes = [320, 448, 576, 704, 1e3];
/** Whose table it is. On WebGPU a car's meshes read one copy of it, sent once per picture. See shareBuilds. */
const carTables = /* @__PURE__ */ new WeakMap();
var CarFrame = class {
  bones;
  above = [];
  shown = [];
  /** Groups with nothing to draw in them, which three.js doesn't walk: where they are is worked out here. */
  bare = [];
  due = true;
  /** What still has to be put in its place, if this car is drawn. */
  before = null;
  materials = [];
  rigs = [];
  table;
  version = 0;
  ball;
  constructor(bones) {
    this.bones = bones;
    const index2 = new Map(bones.map((b, i) => [b, i]));
    for (const b of bones) {
      let up2 = b.parent;
      while (up2 && !index2.has(up2)) up2 = up2.parent;
      this.above.push(index2.get(up2) ?? -1);
    }
  }
  /** Places in the table for `list`, side by side: one per repeat of a part. */
  own(list, tint2) {
    const alike = (a, b) => a === b || a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
    const at3 = this.materials.findIndex((o, i) => list.every((m, j) => this.materials[i + j]?.m === m && alike(this.materials[i + j].tint, tint2)));
    if (at3 >= 0) return at3;
    for (const m of list) this.materials.push({ m, tint: tint2 });
    return this.materials.length - list.length;
  }
  seal() {
    const need = this.bones.length * 3 + this.materials.length * 2;
    // One size on a phone: each is a shader of its own.
    this.table = new Float32Array((rigSizes.find((n) => n >= Math.max(need, few(0, 576))) ?? need) * 4);
    carTables.set(this.table, this);
  }
  look() {
    const { bones, above: above2, shown } = this;
    for (let i = 0; i < bones.length; i++) shown[i] = i === 0 || bones[i].visible && shown[above2[i]];
    for (const rig of this.rigs) {
      rig.geometry.boundingSphere.center.copy(this.ball.center).applyMatrix4(bones[0].matrixWorld);
      rig.visible = rig.uses.some((i) => shown[i]);
    }
    this.due = true;
  }
  gather() {
    if (!this.due) return;
    this.due = false;
    this.before?.();
    const { table: t2, bones, shown } = this;
    for (const o of this.bare) placeBare(o, o.parent.matrixWorld);
    for (let i = 0, k = 0; i < bones.length; i++, k += 12) {
      const b = bones[i];
      if (!shown[i]) {
        t2.fill(0, k, k + 12);
        continue;
      }
      const e2 = b.matrixWorld.elements;
      t2[k] = e2[0];
      t2[k + 1] = e2[1];
      t2[k + 2] = e2[2];
      t2[k + 3] = e2[12];
      t2[k + 4] = e2[4];
      t2[k + 5] = e2[5];
      t2[k + 6] = e2[6];
      t2[k + 7] = e2[13];
      t2[k + 8] = e2[8];
      t2[k + 9] = e2[9];
      t2[k + 10] = e2[10];
      t2[k + 11] = e2[14];
    }
    let k = t2.length - 8;
    for (const { m, tint: tint2 } of this.materials) {
      const c = m.color, glow12 = m.emissive;
      t2[k] = tint2 ? tint2[0] * c.r : c.r;
      t2[k + 1] = tint2 ? tint2[1] * c.g : c.g;
      t2[k + 2] = tint2 ? tint2[2] * c.b : c.b;
      t2[k + 3] = m.roughness ?? 1;
      const f = glow12 ? m.emissiveIntensity : 0;
      t2[k + 4] = f && glow12.r * f;
      t2[k + 5] = f && glow12.g * f;
      t2[k + 6] = f && glow12.b * f;
      t2[k + 7] = m.metalness ?? 0;
      k -= 8;
    }
    this.version++;
  }
  /** Takes the groups under `root` that hold nothing off three.js's hands. Whatever is hung in one later gives it back. */
  clear(root) {
    const empty3 = (o) => o.type === "Group" && !Object.hasOwn(o, "updateMatrixWorld") && o.children.every(empty3);
    for (const o of root.children) {
      if (!empty3(o)) {
        this.clear(o);
        continue;
      }
      const wake = () => {
        if (!o.bare) return;
        o.bare = false;
        delete o.updateMatrixWorld;
        this.bare.splice(this.bare.indexOf(o), 1);
      };
      o.bare = true;
      o.updateMatrixWorld = () => {};
      o.traverse((kid) => kid.addEventListener("childadded", wake));
      this.bare.push(o);
    }
  }
};
function placeBare(o, above2) {
  if (!o.visible) return;
  if (o.matrixAutoUpdate) o.matrix.compose(o.position, o.quaternion, o.scale);
  o.matrixWorld.multiplyMatrices(above2, o.matrix);
  const { children } = o;
  for (let i = 0; i < children.length; i++) placeBare(children[i], o.matrixWorld);
}
const mapSlots = ["map", "bumpMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "lightMap", "emissiveMap", "alphaMap", "displacementMap", "envMap"];
/** What a material can share a draw with: every plain one of its kind, or only itself. */
function rigKind(m, double, dyed) {
  const standard = m.type === "MeshStandardMaterial";
  if (!standard && m.type !== "MeshBasicMaterial") return m;
  if (m.transparent || m.opacity !== 1 || m.alphaTest || m.polygonOffset || !m.depthWrite || !m.depthTest || !m.colorWrite || m.wireframe || !m.fog || m.blending !== T53R.NormalBlending) return m;
  for (const k of mapSlots) if (m[k]) return m;
  if (standard && (m.flatShading || !m.toneMapped)) return m;
  const side2 = double && standard ? T53R.DoubleSide : m.side;
  return `${standard ? dyed ? "dyed" : "plain" : m.toneMapped ? "glow" : "raw"}${side2}`;
}
function rigMaterial(kind, size4) {
  const code2 = rigNodes(size4);
  let m = code2.materials.get(kind);
  if (!m) {
    const side2 = Number(kind.at(-1));
    if (/^(plain|dyed)/.test(kind)) {
      m = new T53R.MeshStandardNodeMaterial({ side: side2, vertexColors: kind.startsWith("dyed") });
      m.colorNode = code2.color;
      m.roughnessNode = code2.roughness;
      m.metalnessNode = code2.metalness;
      m.emissiveNode = code2.light;
    } else {
      m = new T53R.MeshBasicNodeMaterial({ side: side2, toneMapped: kind.startsWith("glow") });
      m.colorNode = code2.color;
    }
    m.name = "Rig " + kind;
    m.userData.shared = true;
    code2.materials.set(kind, m);
  }
  return m;
}
/**
 * Bakes the parts under `root` into as few meshes as their materials allow.
 *   bones    the groups that move, or that are shown and hidden, parents before children and `root` first
 *   repeats  lists of bones that carry the same parts: only the first list entry's are baked, and drawn once per entry
 *   split    lists of bones: the parts of each list are drawn on their own, because they are hidden together
 *   double   one draw for plain parts whether or not their back faces show
 *   keep     groups that stay though nothing is left in them, because something is hung there later
 *   ball     a sphere around everything, in `root`'s own space
 *   eye      where it's looked at from the most: the parts nearest to it are drawn first, and hide the others
 */
function fuse(root, bones, ball, { repeats = [], split = [], keep = [], double = false, eye } = {}) {
  const frame2 = new CarFrame(bones);
  const place = new Map(bones.map((b, i) => [b, i]));
  const twins = /* @__PURE__ */ new Map(), extra = /* @__PURE__ */ new Set(), apart = new Map(split.flatMap((list, i) => list.map((b) => [b, i + 1])));
  for (const list of repeats) {
    const others = list.slice(1).map((b) => {
      extra.add(b);
      const all = [];
      b.traverse((o) => o instanceof T53R.Mesh && all.push(o));
      return all;
    });
    let i = 0;
    list[0].traverse((o) => {
      if (o instanceof T53R.Mesh) twins.set(o, [o, ...others.map((all) => all[i])]), i++;
    });
  }
  const groups2 = /* @__PURE__ */ new Map();
  const visit = (o, bone, rel, section2) => {
    if (extra.has(o)) return;
    if (place.has(o)) {
      bone = place.get(o);
      rel = new T53R.Matrix4();
      section2 = apart.get(o) ?? section2;
    } else {
      if (!o.visible) return;
      o.updateMatrix();
      rel = rel.clone().multiply(o.matrix);
    }
    for (const kid of o.children) visit(kid, bone, rel, section2);
    if (!(o instanceof T53R.Mesh) || o instanceof T53R.InstancedMesh || o.userData.live && !o.userData.still || Array.isArray(o.material) || o.renderOrder) return;
    const dyes = o.material.vertexColors ? tintsOf(o.geometry.attributes.color) : null;
    const kind = rigKind(o.material, double, o.material.vertexColors && !dyes), same = twins.get(o);
    const key2 = same ? "x" : section2;
    let shelf = groups2.get(kind);
    if (!shelf) groups2.set(kind, shelf = /* @__PURE__ */ new Map());
    const list = shelf.get(key2) || [];
    shelf.set(key2, list);
    list.push({ o, bone, rel, same, dyes });
  };
  visit(root, 0, null, 0);
  if (eye) root.updateWorldMatrix(true, true);
  const off = (o) => {
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const { center, radius: radius2 } = o.geometry.boundingSphere;
    return V().copy(center).applyMatrix4(o.matrixWorld).distanceTo(eye) - radius2 * o.matrixWorld.getMaxScaleOnAxis() * 0.5;
  };
  const jobs = [];
  for (const [kind, shelf] of groups2) for (const [key2, list] of shelf) {
    const plain = typeof kind === "string", bone = list[0].bone;
    if (!plain && key2 !== "x" && list.every((p) => p.bone === bone)) {
      if (list.length > 1) {
        const node = mesh(bones[bone], bakeParts(list, kind), kind);
        node.castShadow = list.some((p) => p.o.castShadow);
        for (const p of list) p.o.removeFromParent();
      }
      continue;
    }
    let varied = false;
    for (const p of list) {
      const own2 = p.same ? p.same.map((v) => v.material) : [p.o.material];
      const differ = new Set(own2).size > 1;
      p.stride = differ ? 1 : 0;
      varied ||= differ;
      if (p.dyes) p.dyes.places = p.dyes.colours.map((rgb) => frame2.own([p.o.material], rgb));
      else if (plain || differ) p.own = frame2.own(differ ? own2 : own2.slice(0, 1));
    }
    jobs.push({ kind, list, varied, repeat: key2 === "x" ? repeats[0].length : 0 });
  }
  frame2.seal();
  const size4 = frame2.table.length / 4;
  for (const { kind, list, varied, repeat: repeat2 } of jobs) {
    if (eye) for (const p of list) p.off = off(p.o);
    list.sort((a, b) => b.o.castShadow - a.o.castShadow || (eye ? a.off - b.off : 0));
    const plain = typeof kind === "string", g = bakeParts(list, plain ? null : kind, true);
    if (repeat2) {
      g.isInstancedBufferGeometry = true;
      g.instanceCount = repeat2;
    }
    g.boundingSphere = ball.clone();
    const rig = new Rig(g, plain ? rigMaterial(kind, size4) : varied ? glowing(kind, size4) : kind, frame2);
    rig.name = "rig";
    rig.uses = [...new Set(list.flatMap((p) => p.same ? p.same.map((_, i) => p.bone + i) : p.bone))];
    frame2.rigs.push(rig);
    for (const p of list) p.o.removeFromParent();
  }
  // The other copies of a repeated part go. What moves among them stays, to be moved.
  for (const list of repeats) for (const b of list.slice(1)) {
    const parts3 = [];
    b.traverse((o) => o instanceof T53R.Mesh && parts3.push(o));
    for (const o of parts3) o.removeFromParent();
  }
  prune(root, new Set([...bones, ...keep]));
  frame2.ball = ball;
  for (const rig of frame2.rigs) root.add(rig);
  frame2.clear(root);
  return frame2;
}
/** How big a cube of space, in metres, is one corner of a car from further and further away. */
const grains = [0.03, 0.06, 0.12];
/**
 * Triangles between fewer corners: of `spots` that lie in one cube, face one way and belong to one part, one is kept.
 * `slim`: with what's long but thin left as it is, like the third brake light of some cars.
 */
function thinned(P, { array: N, itemSize }, part, id, spots, grain, bin, slim) {
  const size4 = 2 ** Math.ceil(Math.log2(spots.length * 1.6)), mask = size4 - 1, key2 = new Float64Array(size4), best = new Int32Array(size4), near = new Float32Array(size4), kept = [];
  for (let j = 0; j < spots.length; j++) {
    const v = spots[j], k = v * 3, x = P[k] / grain + 512, y = P[k + 1] / grain + 512, z = P[k + 2] / grain + 512, a = N[v * itemSize], b = N[v * itemSize + 1], c = N[v * itemSize + 2];
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = Math.abs(a), w = Math.abs(b), t2 = Math.abs(c);
    const way = u > w && u > t2 ? a > 0 ? 1 : 2 : w > t2 ? b > 0 ? 3 : 4 : c > 0 ? 5 : 6;
    const name2 = ((part ? part[v * 4] * 256 + part[v * 4 + 1] : 0) * 8 + way) * 1073741824 + X * 1048576 + Y * 1024 + Z;
    let i = Math.imul(X * 5923 + Y * 77617 + Z * 1299709 + way, 0x9e3779b1) >>> 7 & mask;
    while (key2[i] && key2[i] !== name2) i = i + 1 & mask;
    const off = sq(x - X - 0.5) + sq(y - Y - 0.5) + sq(z - Z - 0.5);
    if (!key2[i]) kept.push(i);
    if (!key2[i] || off < near[i]) {
      key2[i] = name2;
      best[i] = v;
      near[i] = off;
    }
    bin[v] = i;
  }
  const out = new id.constructor(id.length), left2 = /* @__PURE__ */ new Set(), apart = (u, v) => sq(P[u * 3] - P[v * 3]) + sq(P[u * 3 + 1] - P[v * 3 + 1]) + sq(P[u * 3 + 2] - P[v * 3 + 2]);
  let n = 0;
  for (let i = 0; i < id.length; i += 3) {
    const u = id[i], v = id[i + 1], w = id[i + 2], a = best[bin[u]], b = best[bin[v]], c = best[bin[w]];
    if (a === b || b === c || a === c) {
      if (slim && Math.max(apart(u, v), apart(v, w), apart(w, u)) > sq(2 * grain)) for (const k of [u, v, w]) {
        out[n++] = k;
        left2.add(k);
      }
      continue;
    }
    // One that was turned over on the way is turned back.
    let same = 0;
    for (let k = 0; k < 3; k++) {
      const p = (k + 1) % 3, q2 = (k + 2) % 3;
      same += ((P[v * 3 + p] - P[u * 3 + p]) * (P[w * 3 + q2] - P[u * 3 + q2]) - (P[v * 3 + q2] - P[u * 3 + q2]) * (P[w * 3 + p] - P[u * 3 + p])) * ((P[b * 3 + p] - P[a * 3 + p]) * (P[c * 3 + q2] - P[a * 3 + q2]) - (P[b * 3 + q2] - P[a * 3 + q2]) * (P[c * 3 + p] - P[a * 3 + p]));
    }
    out[n++] = a;
    out[n++] = same < 0 ? c : b;
    out[n++] = same < 0 ? b : c;
  }
  for (const i of kept) left2.add(best[i]);
  return { id: out.subarray(0, n), spots: [...left2] };
}
/** Adds shapes with fewer and fewer triangles to this one's index: where each begins, and where the last ends. */
function thinShapes(g, all, slim) {
  const { position, normal, part } = g.attributes, bin = new Int32Array(position.count), steps = [all];
  let spots = Int32Array.from({ length: position.count }, (_, i) => i);
  for (const grain of grains) {
    const step6 = thinned(position.array, normal, part?.array, steps.at(-1), spots, grain, bin, slim);
    steps.push(step6.id);
    spots = step6.spots;
  }
  const from = [0];
  for (const s of steps) from.push(from.at(-1) + s.length);
  const index2 = new all.constructor(from.at(-1));
  steps.forEach((s, i) => index2.set(s, from[i]));
  const given = chipOnly.has(g.index);
  g.setIndex(new T53R.BufferAttribute(index2, 1));
  if (given) chipOnly.add(g.index);
  g.setDrawRange(0, all.length);
  return from;
}
/** From afar this part of `car2` is drawn with fewer triangles, never so few that it's a pixel out. */
function thinOut(o, car2) {
  const g = o.geometry, all = g.index?.array;
  if (!all || all.length < 6e3 || Object.hasOwn(o, "onBeforeRender")) return;
  const from = thinShapes(g, all, o.material.isMeshBasicNodeMaterial);
  // Each view (the picture, the mirrors) remembers its choice, so that a car at the limit doesn't flicker between two.
  const last = /* @__PURE__ */ new Map();
  o.onBeforeRender = (renderer, scene, camera) => {
    const height3 = renderer.getRenderTarget()?.height ?? renderer.domElement.height, a = car2.matrixWorld.elements, b = camera.matrixWorld.elements;
    const far = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) - 2.5, pixel = 2 * far / (camera.projectionMatrix.elements[5] * height3);
    const old = last.get(height3) ?? 0, i = grains.filter((grain, k) => grain < (k < old ? 0.95 : 0.88) * pixel).length;
    last.set(height3, i);
    g.setDrawRange(from[i], from[i + 1] - from[i]);
  };
}
/** Leaves out the groups that no longer hold anything, so that nothing walks them every frame. */
function prune(o, keep) {
  for (const kid of [...o.children]) prune(kid, keep);
  if (!o.children.length && o.type === "Group" && !keep.has(o) && !holdings.has(o)) o.removeFromParent();
}
/** A part painted by vertex: its few colours and which of them each vertex has. Nothing if it has a great many. */
function tintsOf(c) {
  // On a phone near enough is one colour.
  const shade = few((v) => v, (v) => (Math.round(Math.sqrt(v) * 30) / 30) ** 2);
  const colours = [], of = new Uint8Array(c.count);
  let r, g, b, at3 = 0;
  for (let i = 0; i < c.count; i++) {
    const x = shade(c.getX(i)), y = shade(c.getY(i)), z = shade(c.getZ(i));
    if (x !== r || y !== g || z !== b) {
      r = x;
      g = y;
      b = z;
      at3 = colours.findIndex((o) => o[0] === x && o[1] === y && o[2] === z);
      if (at3 < 0) at3 = colours.push([x, y, z]) - 1;
      if (at3 > few(23, 47)) return null;
    }
    of[i] = at3;
  }
  return { colours, of, places: null };
}
/** Brake discs: one draw for all four, and each its own heat, from the table. */
function glowing(source2, size4) {
  const code2 = rigNodes(size4), m = new T53R.MeshStandardNodeMaterial();
  for (const k of ["map", "emissiveMap", "roughness", "metalness", "side"]) m[k] = source2[k];
  m.color.copy(source2.color);
  m.emissiveNode = code2.heat ??= N11R.materialReference("emissiveMap", "texture").rgb.mul(code2.light);
  return m;
}
/** `list`'s parts as one geometry. For a rig, with a normal in 16 bits and the vertex's bone and material in 8. */
function bakeParts(list, material, rigged = false) {
  let count2 = 0, corners = 0, casts = 0;
  const sampled = material && (mapSlots.some((k) => material[k]) || material.isNodeMaterial);
  for (const { o } of list) {
    const g2 = o.geometry, n = g2.index?.count ?? g2.attributes.position.count;
    count2 += g2.attributes.position.count;
    corners += n;
    if (o.castShadow) casts += n;
  }
  const pos = new Float32Array(count2 * 3), nor = rigged ? new Int16Array(count2 * 4) : new Float32Array(count2 * 3);
  const uv8 = sampled ? new Float32Array(count2 * 2) : null, part = rigged ? new Uint8Array(count2 * 4) : null;
  const colors2 = material?.vertexColors || list.some((p) => p.o.material.vertexColors && !p.dyes) ? new Float32Array(count2 * 3) : null;
  const index2 = count2 > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  const nm = new T53R.Matrix3(), at3 = rigged ? 4 : 3;
  let v = 0, c = 0;
  for (const p of list) {
    const { o, rel, bone } = p, g2 = o.geometry, { position: a, normal: n, uv: tex, color: dye } = g2.attributes;
    const e2 = rel.elements, q2 = nm.getNormalMatrix(rel).elements, flip = rel.determinant() < 0;
    const A = sideBySide(a, 3), N = sideBySide(n, 3), T = uv8 && sideBySide(tex, 2), D = colors2 && sideBySide(dye, 3);
    for (let i = 0; i < a.count; i++) {
      const k = v + i, x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2];
      pos[k * 3] = e2[0] * x + e2[4] * y + e2[8] * z + e2[12];
      pos[k * 3 + 1] = e2[1] * x + e2[5] * y + e2[9] * z + e2[13];
      pos[k * 3 + 2] = e2[2] * x + e2[6] * y + e2[10] * z + e2[14];
      if (N) {
        const u = N[i * 3], w = N[i * 3 + 1], t2 = N[i * 3 + 2];
        const nx = q2[0] * u + q2[3] * w + q2[6] * t2, ny = q2[1] * u + q2[4] * w + q2[7] * t2, nz = q2[2] * u + q2[5] * w + q2[8] * t2;
        const l = (rigged ? 32767 : 1) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), j = k * at3;
        nor[j] = rigged ? Math.round(nx * l) : nx * l;
        nor[j + 1] = rigged ? Math.round(ny * l) : ny * l;
        nor[j + 2] = rigged ? Math.round(nz * l) : nz * l;
      }
      if (T) {
        uv8[k * 2] = T[i * 2];
        uv8[k * 2 + 1] = T[i * 2 + 1];
      }
      if (colors2) {
        colors2[k * 3] = D ? D[i * 3] : 1;
        colors2[k * 3 + 1] = D ? D[i * 3 + 1] : 1;
        colors2[k * 3 + 2] = D ? D[i * 3 + 2] : 1;
      }
      if (part) {
        part[k * 4] = bone;
        part[k * 4 + 1] = p.dyes ? p.dyes.places[p.dyes.of[i]] : p.own ?? 0;
        part[k * 4 + 2] = p.same ? 1 : 0;
        part[k * 4 + 3] = p.stride ?? 0;
      }
    }
    const id = g2.index?.array, m = id?.length ?? a.count;
    for (let i = 0; i < m; i += 3) {
      const u = v + (id ? id[i] : i), w = v + (id ? id[i + 1] : i + 1), t2 = v + (id ? id[i + 2] : i + 2);
      index2[c] = u;
      index2[c + 1] = flip ? t2 : w;
      index2[c + 2] = flip ? w : t2;
      c += 3;
    }
    v += a.count;
  }
  const g = new T53R.BufferGeometry();
  g.setAttribute("position", new T53R.BufferAttribute(pos, 3));
  g.setAttribute("normal", new T53R.BufferAttribute(nor, at3, rigged));
  if (uv8) g.setAttribute("uv", new T53R.BufferAttribute(uv8, 2));
  if (colors2) g.setAttribute("color", new T53R.BufferAttribute(colors2, 3));
  if (part) g.setAttribute("part", new T53R.BufferAttribute(part, 4, true));
  g.setIndex(new T53R.BufferAttribute(index2, 1));
  g.userData.casts = casts;
  return rigged ? handOver(g) : g;
}

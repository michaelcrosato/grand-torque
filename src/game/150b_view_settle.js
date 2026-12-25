// src/view/settle.ts
// Scenery that never moves, drawn a neighbourhood at a time.
//
// A course is put together from a few hundred meshes of walls, posts, rails and signs. Here their triangles are sorted
// by what they're made of, and what's alike is cut into neighbourhoods of a few thousand triangles each. Plain surfaces
// carry their colour, roughness and metalness on their vertices, so all of them in a neighbourhood are one draw. Within
// a draw the biggest pieces come first: what would be smaller than a pixel or so from where the camera stands is left
// off the end.
const T64S = __webgpu;
const N64S = __tsl;
/** Corners (three to a triangle) in one draw, before it's worth another to leave out what's behind the camera. */
const tileLoad = () => globalThis.__matrixLite ? 54e3 : 42e3;
var Neighbourhood = class extends T64S.Mesh {
  sizes = null;
  ends = null;
  /** Whether nothing will ever change its material or its corners: so it is on a course, not in the garage. */
  fixed = false;
  /** Leaves out the pieces too small to see from here. */
  onBeforeRender(renderer, scene, camera) {
    const { sizes: sizes2, ends, geometry: { drawRange, boundingSphere: ball } } = this;
    if (!sizes2) return;
    const height3 = renderer.getRenderTarget()?.height ?? renderer.domElement.height, lens = camera.projectionMatrix.elements[5];
    let far = 1;
    if (camera.isPerspectiveCamera) {
      const e2 = camera.matrixWorld.elements, m = this.matrixWorld.elements, c = ball.center;
      const x = m[0] * c.x + m[4] * c.y + m[8] * c.z + m[12] - e2[12], y = m[1] * c.x + m[5] * c.y + m[9] * c.z + m[13] - e2[13], z = m[2] * c.x + m[6] * c.y + m[10] * c.z + m[14] - e2[14];
      far = Math.max(1, Math.sqrt(x * x + y * y + z * z) - ball.radius);
    }
    // How big a piece has to be, in metres across, to cover this many pixels.
    const least = (globalThis.__matrixLite ? 1.3 : 0.7) * 2 * far / (lens * height3);
    let lo = 0, hi = sizes2.length;
    while (lo < hi) {
      const mid2 = lo + hi >> 1;
      if (sizes2[mid2] >= least) lo = mid2 + 1;
      else hi = mid2;
    }
    drawRange.count = lo ? ends[lo - 1] : 0;
  }
};
const sameLook = ["map", "bumpMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "lightMap", "emissiveMap", "alphaMap", "displacementMap", "envMap"];
/** What a material can be baked together with, or nothing if it has to stay as it is. */
function settledKind(m) {
  const standard = m.type === "MeshStandardMaterial";
  if (!standard && m.type !== "MeshBasicMaterial" || m.transparent || m.opacity !== 1 || m.userData.live || !m.depthWrite || !m.depthTest || !m.colorWrite || m.wireframe || m.flatShading || m.blending !== T64S.NormalBlending || m.map?.isRenderTargetTexture) return;
  const maps = sameLook.map((k) => m[k]?.uuid ?? "").join(), second = sameLook.some((k) => m[k]?.channel === 1);
  if (sameLook.some((k) => m[k]?.channel > 1)) return;
  const glow12 = standard && m.emissiveIntensity && m.emissive.getHex() ? m.emissive.getHexString() + m.emissiveIntensity : "";
  const plain = standard && !m.polygonOffset && !/[^,]/.test(maps) && !glow12 && !m.alphaTest && m.fog && m.toneMapped;
  return { plain, second, key: plain ? "plain" + m.side : [m.type, maps, glow12, m.roughness, m.metalness, m.bumpScale, m.side, m.alphaTest, m.alphaToCoverage, m.fog, m.toneMapped, m.polygonOffset && [m.polygonOffsetFactor, m.polygonOffsetUnits]].join() };
}
let plainNodes;
function plainScenery(side2) {
  const m = new T64S.MeshStandardNodeMaterial({ side: side2 });
  if (!plainNodes) {
    const tone = N64S.attribute("tone", "vec4"), packed = tone.w.mul(65535).add(0.5).floor();
    const look = N64S.varying(N64S.vec2(packed.div(256).floor(), packed.mod(256)).div(255));
    plainNodes = { colorNode: N64S.varying(tone.xyz.mul(4)).mul(N64S.materialColor), roughnessNode: look.x, metalnessNode: look.y };
  }
  Object.assign(m, plainNodes);
  m.name = "Settled";
  m.userData.steady = true;
  return m;
}
function* settleScenery(root, shadows, done = (g) => g) {
  const load = tileLoad(), kinds = /* @__PURE__ */ new Map(), gone = [];
  let work = 0;
  const point = V(), matrix = new T64S.Matrix4(), tint2 = new T64S.Color();
  root.updateWorldMatrix(true, true);
  const visit = (o, island) => {
    if (!o.visible || o instanceof T64S.LOD) return;
    if (o !== island.root && o.userData.moves) island = { root: o, inverse: o.matrixWorld.clone().invert(), alone: true };
    for (const kid of o.children) visit(kid, island);
    if (!(o instanceof T64S.Mesh) || o.userData.live || Array.isArray(o.material) || o.renderOrder || !o.frustumCulled) return;
    const g = o.geometry, n = g.attributes.position.count, crowd = o.isInstancedMesh;
    if (Number.isFinite(g.drawRange.count) || Object.keys(g.morphAttributes).length) return;
    if (crowd && (!o.instanceColor || o.instanceMatrix.usage !== T64S.StaticDrawUsage || n * o.count > (n > 100 ? 6e4 : few(22200, 6e4)))) return;
    const kind = settledKind(o.material);
    if (!kind) return;
    const key2 = kind.key + (o.receiveShadow || !shadows ? "" : "-") + (shadows && o.castShadow ? "+" : "") + (island.alone ? island.root.id : "");
    let bin = kinds.get(key2);
    if (!bin) kinds.set(key2, bin = { ...kind, island, material: o.material, cast: shadows && o.castShadow, receive: o.receiveShadow, sources: [], corners: 0 });
    const source2 = { o, g, n, crowd, base: island.inverse.clone().multiply(o.matrixWorld), corners: g.index?.count ?? n };
    bin.sources.push(source2);
    bin.corners += source2.corners * (crowd ? o.count : 1);
  };
  visit(root, { root, inverse: root.matrixWorld.clone().invert() });
  for (const bin of kinds.values()) {
    const { sources: sources2, plain, island } = bin, one = island.alone || bin.corners < load * 1.4;
    const all = [];
    for (const s of sources2) {
      const { o, g, n } = s;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const ball = g.boundingSphere;
      if (s.crowd) {
        for (let j = 0; j < o.count; j++) {
          o.getMatrixAt(j, matrix);
          matrix.premultiply(s.base);
          point.copy(ball.center).applyMatrix4(matrix);
          all.push({ s, matrix: matrix.clone(), j, first: 0, corners: s.corners, verts: n, size: 2 * ball.radius * matrix.getMaxScaleOnAxis(), x: point.x, z: point.z });
        }
        continue;
      }
      point.copy(ball.center).applyMatrix4(s.base);
      const size4 = 2 * ball.radius * s.base.getMaxScaleOnAxis();
      if (one || size4 < 120) {
        // The land's sections share one set of vertices: only a section's own are taken along.
        all.push({ s, matrix: s.base, first: 0, corners: s.corners, verts: n, size: size4, x: point.x, z: point.z, part: !!g.index && n > 400 });
        continue;
      }
      // Something that runs along the course: a stretch of it at a time.
      const p = g.attributes.position, id = g.index, run = 384;
      for (let c = 0; c < s.corners; c += run) {
        const take = Math.min(run, s.corners - c), mid2 = c + (take >> 1);
        point.fromBufferAttribute(p, id ? id.getX(mid2) : mid2).applyMatrix4(s.base);
        all.push({ s, matrix: s.base, first: c, corners: take, verts: 0, size: size4, x: point.x, z: point.z, part: true });
      }
    }
    const tiles = [];
    const split = (pieces) => {
      let corners = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const p of pieces) {
        corners += p.corners;
        x0 = Math.min(x0, p.x);
        x1 = Math.max(x1, p.x);
        z0 = Math.min(z0, p.z);
        z1 = Math.max(z1, p.z);
      }
      if (one || corners < load || pieces.length < 2 || Math.max(x1 - x0, z1 - z0) < 45) return tiles.push({ pieces, corners, verts: 0 });
      const axis = x1 - x0 > z1 - z0 ? "x" : "z";
      pieces.sort((a, b) => a[axis] - b[axis]);
      let half2 = 0, k = 0;
      while (half2 < corners / 2) half2 += pieces[k++].corners;
      k = Math.min(k, pieces.length - 1);
      split(pieces.slice(0, k));
      split(pieces.slice(k));
    };
    split(all);
    const material = plain ? plainScenery(bin.material.side) : bin.material.clone();
    if (!plain) {
      material.vertexColors = true;
      material.color.setRGB(1, 1, 1);
    }
    for (const t2 of tiles) {
      t2.pieces.sort((a, b) => b.size - a.size || a.s.o.id - b.s.o.id || a.first - b.first);
      // Stretches that follow on from one another are one again.
      t2.pieces = t2.pieces.filter((p, i, list) => {
        let q2 = i - 1;
        while (q2 >= 0 && !list[q2]) q2--;
        const last = p.part && q2 >= 0 && list[q2];
        if (!last || last.s !== p.s || last.first + last.corners !== p.first) return true;
        last.corners += p.corners;
        list[i] = null;
        return false;
      });
      for (const p of t2.pieces) t2.verts += p.part ? p.verts = countVerts(p) : p.verts;
      const m = new Neighbourhood(done(bakeTile(t2, plain, bin.second)), material);
      m.castShadow = bin.cast;
      m.receiveShadow = bin.receive;
      const sizes2 = [], ends = [];
      let end2 = 0;
      for (const p of t2.pieces) {
        end2 += p.corners;
        if (sizes2.length && p.size > sizes2.at(-1) * 0.93) {
          ends[ends.length - 1] = end2;
          continue;
        }
        sizes2.push(p.size);
        ends.push(end2);
      }
      // One size for all: nothing to leave out until the whole of it is too small.
      if (!island.alone) {
        m.sizes = sizes2;
        m.ends = ends;
      }
      island.root.add(m);
      work += t2.verts;
      if (work > 24e3) {
        work = 0;
        yield;
      }
    }
    for (const { o } of sources2) gone.push(o);
  }
  for (const o of gone) {
    o.removeFromParent();
    if (o.isInstancedMesh) o.dispose();
  }
  prune(root, new Set([root]));
}
/** Where something that stands still is, for good: closer than the ball around it, which three looks at. */
(() => {
  const { prototype } = T64S.Frustum, { intersectsObject } = prototype;
  prototype.intersectsObject = function(o) {
    return intersectsObject.call(this, o) && (!o.room || this.intersectsBox(o.room));
  };
})();
/** Shapes that a wood far away can do with, by the corners of the ones they stand for. */
const farShapes = /* @__PURE__ */ new WeakMap(), pairs = /* @__PURE__ */ new WeakMap();
/** This part of a wood is drawn with the simpler shape once half a metre is less than a pixel or so. */
function thinWood(o) {
  const g = o.geometry, near = g.attributes.position, lean = farShapes.get(near);
  if (!lean) return;
  let both = pairs.get(near);
  if (!both) {
    pairs.set(near, both = { attributes: {} });
    for (const k in lean.attributes) {
      const a = g.attributes[k], b = lean.attributes[k], array = new Float32Array(a.array.length + b.array.length);
      array.set(a.array);
      array.set(b.array, a.array.length);
      both.attributes[k] = new T64S.BufferAttribute(array, a.itemSize);
    }
    both.near = g.index.count;
    both.index = new T64S.BufferAttribute(Uint16Array.from([...g.index.array, ...Array.from(lean.index.array, (i) => i + near.count)]), 1);
  }
  for (const k in both.attributes) g.setAttribute(k, both.attributes[k]);
  g.setIndex(both.index);
  if (!o.boundingSphere) o.computeBoundingSphere();
  const middle = o.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), { radius: radius2 } = o.boundingSphere, eye = V();
  o.onBeforeRender = (renderer, scene, camera) => {
    const height3 = renderer.getRenderTarget()?.height ?? renderer.domElement.height;
    const far = eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(middle) - radius2;
    if (2 * far > 0.7 * camera.projectionMatrix.elements[5] * height3) g.setDrawRange(both.near, both.index.count - both.near);
    else g.setDrawRange(0, both.near);
  };
}
const stretches = 24, sight = /* @__PURE__ */ new T64S.Frustum(), lookout = /* @__PURE__ */ new T64S.Matrix4();
function settleIn(o, known) {
  const g = o.geometry, id = g?.index, at3 = g?.attributes.position;
  if (o instanceof Crowd) thinWood(o);
  if (!(o instanceof T64S.Mesh) || o.isInstancedMesh || o.room || !o.frustumCulled || o.userData.live || !id || id.usage !== T64S.StaticDrawUsage || at3.usage !== T64S.StaticDrawUsage || at3.isInterleavedBufferAttribute) return;
  if (o instanceof Neighbourhood) {
    o.room = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    return;
  }
  const n = id.count, point = V();
  if (n < 900 || !id.array.length || !at3.array.length || Number.isFinite(g.drawRange.count) || known.has(g)) return;
  known.add(g);
  const roomOf = (from, to) => {
    const room = new T64S.Box3();
    for (let i = from; i < to; i++) room.expandByPoint(point.fromBufferAttribute(at3, id.getX(i)));
    return room.applyMatrix4(o.matrixWorld);
  };
  if (n < 24e3 || o.castShadow || Array.isArray(o.material)) {
    o.room = roomOf(0, n);
    return;
  }
  // The road is one draw, all the way round. Of that only what's in the picture is asked for: from the first of these
  // stretches that shows to the last, across the finish line if need be, which is why the list is there twice.
  const run = Math.ceil(n / 3 / stretches) * 3, rooms = [];
  for (let from = 0; from < n; from += run) rooms.push(roomOf(from, Math.min(n, from + run)));
  o.room = rooms.reduce((all, room) => all.union(room), new T64S.Box3());
  const count2 = rooms.length, round2 = rooms[0].clone().expandByScalar(1).intersectsBox(rooms[count2 - 1]);
  if (round2) {
    const twice = new id.array.constructor(n * 2);
    twice.set(id.array);
    twice.set(id.array, n);
    g.setIndex(new T64S.BufferAttribute(twice, 1));
  }
  g.setDrawRange(0, n);
  o.onBeforeRender = (renderer, scene, camera) => {
    let gap = 0, end2 = 0, dark3 = 0;
    if (!camera.isArrayCamera) {
      sight.setFromProjectionMatrix(lookout.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
      const shows = rooms.map((room) => sight.intersectsBox(room));
      if (!round2) {
        const first = Math.max(0, shows.indexOf(true)), last = shows.lastIndexOf(true) + 1;
        g.setDrawRange(first * run, Math.min(n, last * run) - first * run);
        return;
      }
      // What's left out is the longest stretch without any of it in sight.
      for (let i = 0; i < count2 * 2; i++) {
        dark3 = shows[i % count2] ? 0 : Math.min(count2, dark3 + 1);
        if (dark3 > gap) {
          gap = dark3;
          end2 = i + 1;
        }
      }
    }
    const from = end2 % count2 * run, to = (end2 - gap + count2) % count2 * run;
    g.setDrawRange(from, gap === count2 ? 0 : to > from ? to - from : to + n - from);
  };
}
var stamps = new Uint32Array(0);
var stampNow = 0;
function countVerts({ s, first, corners }) {
  if (stamps.length < s.n) {
    stamps = new Uint32Array(s.n);
    stampNow = 0;
  }
  const mark = ++stampNow, id = s.g.index?.array;
  let n = 0;
  for (let c = first; c < first + corners; c++) {
    const v = id ? id[c] : c;
    if (stamps[v] !== mark) {
      stamps[v] = mark;
      n++;
    }
  }
  return n;
}
function bakeTile({ pieces, verts, corners }, plain, second) {
  const pos = new Float32Array(verts * 3), nor = new Int16Array(verts * 4), tex = plain ? null : new Float32Array(verts * 2);
  const tex2 = second ? new Float32Array(verts * 2) : null;
  const tone = plain ? new Uint16Array(verts * 4) : new Float32Array(verts * 3);
  const index2 = verts > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  const nm = new T64S.Matrix3(), tint2 = new T64S.Color();
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  let map = null, v = 0, c = 0;
  for (const { s, matrix, j, first, corners: count2, part } of pieces) {
    const { o, g, n } = s, { position: a, normal: b, uv: uv8, uv1: uv9, color: dye } = g.attributes, m = o.material, id = g.index?.array;
    const A = sideBySide(a, 3), N = sideBySide(b, 3), T = tex && sideBySide(uv8, 2), T2 = tex2 && sideBySide(uv9, 2);
    tint2.copy(m.color);
    if (s.crowd) {
      const c2 = o.instanceColor.array;
      tint2.r *= c2[j * 3];
      tint2.g *= c2[j * 3 + 1];
      tint2.b *= c2[j * 3 + 2];
    }
    // An instance is tinted by its geometry's own colours too, as the game baked it.
    const dyed = dye && (s.crowd || m.vertexColors), look = plain ? Math.round(m.roughness * 255) * 256 + Math.round(m.metalness * 255) : 0, D = dyed ? sideBySide(dye, 3) : null, { r: r0, g: g0, b: b0 } = tint2;
    const e2 = matrix.elements, q2 = nm.getNormalMatrix(matrix).elements, flip = matrix.determinant() < 0;
    const write = (i) => {
      const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2], k = v * 3;
      const X = pos[k] = e2[0] * x + e2[4] * y + e2[8] * z + e2[12];
      const Y = pos[k + 1] = e2[1] * x + e2[5] * y + e2[9] * z + e2[13];
      const Z = pos[k + 2] = e2[2] * x + e2[6] * y + e2[10] * z + e2[14];
      if (X < lo[0]) lo[0] = X;
      if (Y < lo[1]) lo[1] = Y;
      if (Z < lo[2]) lo[2] = Z;
      if (X > hi[0]) hi[0] = X;
      if (Y > hi[1]) hi[1] = Y;
      if (Z > hi[2]) hi[2] = Z;
      const u = N[i * 3], w = N[i * 3 + 1], t2 = N[i * 3 + 2];
      const nx = q2[0] * u + q2[3] * w + q2[6] * t2, ny = q2[1] * u + q2[4] * w + q2[7] * t2, nz = q2[2] * u + q2[5] * w + q2[8] * t2;
      const l = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      nor[v * 4] = Math.round(nx * l);
      nor[v * 4 + 1] = Math.round(ny * l);
      nor[v * 4 + 2] = Math.round(nz * l);
      const r = D ? r0 * D[i * 3] : r0, gr = D ? g0 * D[i * 3 + 1] : g0, bl = D ? b0 * D[i * 3 + 2] : b0;
      if (plain) {
        tone[v * 4] = Math.min(65535, Math.round(r * 16383.75));
        tone[v * 4 + 1] = Math.min(65535, Math.round(gr * 16383.75));
        tone[v * 4 + 2] = Math.min(65535, Math.round(bl * 16383.75));
        tone[v * 4 + 3] = look;
      } else {
        tone[k] = r;
        tone[k + 1] = gr;
        tone[k + 2] = bl;
        if (T) {
          tex[v * 2] = T[i * 2];
          tex[v * 2 + 1] = T[i * 2 + 1];
        }
        if (T2) {
          tex2[v * 2] = T2[i * 2];
          tex2[v * 2 + 1] = T2[i * 2 + 1];
        }
      }
      return v++;
    };
    const base2 = v, from = c;
    if (part) {
      if (!map || map.length < n) map = new Int32Array(n);
      map.fill(-1, 0, n);
      for (let i = first; i < first + count2; i++) {
        const w = id ? id[i] : i;
        if (map[w] < 0) map[w] = write(w);
        index2[c++] = map[w];
      }
    } else {
      for (let i = 0; i < n; i++) write(i);
      if (id) for (let i = 0; i < count2; i++) index2[c++] = base2 + id[i];
      else for (let i = 0; i < count2; i++) index2[c++] = base2 + i;
    }
    if (flip) for (let i = from; i < c; i += 3) {
      const w = index2[i + 1];
      index2[i + 1] = index2[i + 2];
      index2[i + 2] = w;
    }
  }
  const out2 = new T64S.BufferGeometry();
  out2.setAttribute("position", new T64S.BufferAttribute(pos, 3));
  out2.setAttribute("normal", new T64S.BufferAttribute(nor, 4, true));
  if (tex) out2.setAttribute("uv", new T64S.BufferAttribute(tex, 2));
  if (tex2) out2.setAttribute("uv1", new T64S.BufferAttribute(tex2, 2));
  out2.setAttribute(plain ? "tone" : "color", plain ? new T64S.BufferAttribute(tone, 4, true) : new T64S.BufferAttribute(tone, 3));
  out2.setIndex(new T64S.BufferAttribute(index2, 1));
  out2.boundingBox = new T64S.Box3(V(...lo), V(...hi));
  out2.boundingSphere = out2.boundingBox.getBoundingSphere(new T64S.Sphere());
  return out2;
}

// src/view/sections.ts
const T10=__webgpu;
function terrainPatches(root, geo, m, n, stride, size4) {
  const index2 = geo.index, p = geo.attributes.position;
  const point = V();
  for (let x = 0; x < n; x += size4) for (let z = 0; z < stride; z += size4) {
    const w = Math.min(size4, n - x), d = Math.min(size4, stride - z);
    const section2 = new T10.BufferGeometry();
    for (const [name2, attribute3] of Object.entries(geo.attributes)) section2.setAttribute(name2, attribute3);
    const box12 = new T10.Box3(), ix = new Uint32Array(w * d * 6);
    for (let j = 0; j <= w; j++) {
      if (j < w) {
        const first = ((x + j) * stride + z) * 6;
        ix.set(index2.array.subarray(first, first + 6 * d), j * d * 6);
      }
      const origin = (x + j) * (stride + 1) + z;
      for (let k = 0; k <= d; k++) box12.expandByPoint(point.fromBufferAttribute(p, origin + k));
    }
    section2.setIndex(new T10.BufferAttribute(ix, 1));
    section2.boundingBox = box12;
    section2.boundingSphere = box12.getBoundingSphere(new T10.Sphere());
    mesh(root, section2, m, 0, 0, 0, false);
  }
}
function groupByLocation(root, fast = false) {
  const pending = [];
  const max11 = globalThis.__torqueVR ? 7200 : few(2e4, 9e3), least = globalThis.__torqueVR ? 24 : few(820, 60);
  root.traverse((o) => {
    if (!(o instanceof T10.InstancedMesh) || !o.instanceColor || o.instanceMatrix.usage !== T10.StaticDrawUsage || o.count < least || !o.boundingSphere || o.boundingSphere.radius < (globalThis.__torqueVR ? 95 : 181) || o.children.length) return;
    if (o.material.userData.live || o.material.transparent) return;
    const g = o.geometry;
    if (o.count * (g.index?.count || g.attributes.position.count) > max11 * 3) pending.push(o);
  });
  for (const o of pending) {
    const m = o.instanceMatrix.array, c = o.instanceColor.array, g = o.geometry;
    const size4 = Math.floor(max11 * 3 / (g.index?.count || g.attributes.position.count));
    const part = (ids) => {
      let x = -Infinity, z = -Infinity, u = Infinity, v = Infinity;
      for (const i of ids) {
        const a = m[i * 16 + 12], b = m[i * 16 + 14];
        x = Math.max(a, x);
        z = Math.max(b, z);
        u = Math.min(a, u);
        v = Math.min(b, v);
      }
      if (ids.length > size4 && Math.max(x - u, z - v) > 117) {
        const axis = x - u >= z - v ? 12 : 14;
        ids.sort((i, j) => m[i * 16 + axis] - m[j * 16 + axis]);
        const split = ids.length >>> 1;
        part(ids.slice(0, split));
        part(ids.slice(split));
        return;
      }
      const cap = 64 * Math.ceil(ids.length / 64);
      const tile5 = new Crowd(g, o.material, cap);
      tile5.count = ids.length;
      tile5.instanceColor = new T10.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      const matrices = tile5.instanceMatrix.array, colors2 = tile5.instanceColor.array;
      for (let j = 0; j < ids.length; j++) {
        const i = ids[j];
        matrices.set(m.subarray(i * 16, i * 16 + 16), j * 16);
        colors2.set(c.subarray(i * 3, i * 3 + 3), j * 3);
      }
      tile5.position.copy(o.position);
      tile5.quaternion.copy(o.quaternion);
      tile5.scale.copy(o.scale);
      tile5.castShadow = o.castShadow;
      tile5.receiveShadow = o.receiveShadow;
      tile5.computeBoundingSphere();
      o.parent.add(tile5);
    };
    part(Array.from({ length: o.count }, (_, i) => i));
    o.removeFromParent();
    o.dispose();
  }
}


// src/view/combine.ts
const T64=__webgpu;
function* combine2(root, lightweight = false) {
  const assemblies = [];
  const materials = /* @__PURE__ */ new Map();
  root.traverse((o) => {
    if (!(o instanceof T64.InstancedMesh) || !o.instanceColor || o.instanceMatrix.usage !== T64.StaticDrawUsage) return;
    const m = o.material;
    if (m.isNodeMaterial || m.userData.live || m.map?.isRenderTargetTexture || o.geometry.attributes.position.count * o.count > (22200)) return;
    assemblies.push(o);
  });
  const tr = new T64.Matrix4(), rotation2 = new T64.Matrix3(), p = V(), col = new T64.Color();
  let vertices = 0, done = 0;
  for (const o of assemblies) {
    const g = o.geometry, a = g.attributes, source2 = o.material;
    let m = materials.get(source2);
    if (!m) {
      m = source2.clone();
      m.userData.mapped = false;
      m.vertexColors = true;
      keyedMap(m);
      materials.set(source2, m);
    }
    const count2 = a.position.count, n = count2 * o.count;
    const f = g.index?.count || count2;
    const pos = new Float32Array(n * 3), normal = new Float32Array(n * 3), t2 = new Float32Array(n * 2), rgb = new Float32Array(n * 3), ix = new Uint16Array(f * o.count);
    for (let j = 0; j < o.count; j++) {
      o.getMatrixAt(j, tr);
      o.getColorAt(j, col);
      rotation2.getNormalMatrix(tr);
      const first = j * count2;
      for (let i = 0; i < count2; i++) {
        const addr = (first + i) * 3;
        p.fromBufferAttribute(a.position, i).applyMatrix4(tr);
        pos[addr] = p.x;
        pos[addr + 1] = p.y;
        pos[addr + 2] = p.z;
        p.fromBufferAttribute(a.normal, i).applyNormalMatrix(rotation2);
        normal[addr] = p.x;
        normal[addr + 1] = p.y;
        normal[addr + 2] = p.z;
        if (a.uv) {
          t2[(first + i) * 2] = a.uv.getX(i);
          t2[(first + i) * 2 + 1] = a.uv.getY(i);
        }
        rgb[addr] = col.r * (a.color?.getX(i) ?? 1);
        rgb[addr + 1] = col.g * (a.color?.getY(i) ?? 1);
        rgb[addr + 2] = col.b * (a.color?.getZ(i) ?? 1);
      }
      for (let i = 0; i < f; i++) ix[j * f + i] = first + (g.index ? g.index.getX(i) : i);
    }
    const v = new T64.BufferGeometry();
    v.setAttribute("position", new T64.BufferAttribute(pos, 3));
    v.setAttribute("normal", new T64.BufferAttribute(normal, 3));
    v.setAttribute("uv", new T64.BufferAttribute(t2, 2));
    v.setAttribute("color", new T64.BufferAttribute(rgb, 3));
    v.setIndex(new T64.BufferAttribute(ix, 1));
    const mesh10 = new T64.Mesh(v, m);
    mesh10.castShadow = o.castShadow;
    mesh10.receiveShadow = o.receiveShadow;
    mesh10.position.copy(o.position);
    mesh10.quaternion.copy(o.quaternion);
    mesh10.scale.copy(o.scale);
    o.parent.add(mesh10);
    o.removeFromParent();
    o.dispose();
    vertices += n;
    if (vertices - done >= 96e3) {
      done = vertices;
      yield;
    }
  }
  return { vertices, objects: assemblies.length };
}


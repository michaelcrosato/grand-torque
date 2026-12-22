// src/view/spur.ts
function junction(r, out) {
  const high = r.id === "ridge", sgn = high ? -1 : 1;
  const anchor = out ? 780 : r.L - 835, way = out ? 1 : -1;
  const start2 = r.at(anchor * r.dir), yaw = start2.yaw + (r.dir < 0 ? Math.PI : 0);
  const side2 = r.dir * sgn;
  const width = side2 > 0 ? start2.right : start2.left;
  const axis = yaw + (way === 1 ? 0 : Math.PI) + way * sgn * (out ? 0.797 : 1.025);
  const join = xyz(start2, side2 * (width + 4.896), -0.28);
  const ca = Math.cos(axis), sa = Math.sin(axis);
  const grade2 = sgn * 0.074;
  const pitch2 = (x) => grade2 * (x < 4 ? 0 : x >= 12 ? x - 8 : (x - 4) ** 2 / 16);
  const ground = (x, z) => ({ x: join.x + ca * x - sa * z, y: join.y + pitch2(x), z: join.z + sa * x + ca * z });
  const coordinates = (x, z) => [(x - join.x) * ca + (z - join.z) * sa, (z - join.z) * ca - (x - join.x) * sa];
  return { anchor, way, side: side2, axis, join, grade: grade2, sgn, high, pitch: pitch2, ground, coordinates };
}
function clearBranch(h, n, m, x0, z0, step6, road) {
  const width = step6 * Math.SQRT2 + 1.2;
  const { join, coordinates, pitch: pitch2 } = road;
  const q2 = Math.ceil((81 + width) / step6);
  const sx = Math.round((join.x - x0) / step6), sz = Math.round((join.z - z0) / step6);
  for (let i = Math.max(0, sx - q2); i <= Math.min(n, sx + q2); i++) for (let j = Math.max(0, sz - q2); j <= Math.min(m, sz + q2); j++) {
    const [u, v] = coordinates(x0 + i * step6, z0 + j * step6);
    const a = i * (m + 1) + j;
    const miss = Math.max(-u, u - 37.56, Math.abs(v) - 5.5);
    if (miss > width + 19) continue;
    const floor3 = join.y + pitch2(u) - 0.29;
    h[a] = Math.min(h[a], lerp(floor3, h[a], smooth(width, width + 19, miss)));
  }
}


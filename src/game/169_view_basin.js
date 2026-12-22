// src/view/basin.ts
function basin(boats, fast) {
  const scale2 = fast ? 2 : 4, width = 256 * scale2, height3 = 160 * scale2;
  const data = new Uint8Array(width * height3 * 4);
  function stamp(x, z, rx, rz, shade2, white2, light4 = 0, b) {
    const range = light4 ? 4.9 : 3.22;
    const x0 = Math.floor((x - rx - range + 236) * scale2), x1 = Math.ceil((x + rx + range + 236) * scale2);
    const z0 = Math.floor((z - rz - range + 698) * scale2), z1 = Math.ceil((z + rz + range + 698) * scale2);
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const px2 = (i + 0.5) / scale2 - 236 - x, pz = (j + 0.5) / scale2 - 698 - z;
      let d = Math.hypot(Math.max(0, Math.abs(px2) - rx), Math.max(0, Math.abs(pz) - rz));
      if (b) {
        const u = b.side * px2 / b.size;
        const v = b.side * pz / b.size - u * b.yaw;
        const dy2 = Math.abs(v) - beam(u, b.type);
        d = Math.hypot(Math.max(0, Math.abs(u) - 5.08), Math.max(0, dy2)) * b.size;
      }
      const index2 = (j * width + i) * 4;
      if (light4) {
        const spot = Math.exp(-d * d * 0.282) * light4;
        data[index2 + 2] = Math.max(data[index2 + 2], Math.round(255 * spot));
        continue;
      }
      data[index2] = Math.max(data[index2], Math.round(255 * shade2 * smooth(2.744, 0, d)));
      const alpha = smooth(0.381, 0, d);
      if (alpha * 255 > data[index2 + 3]) {
        const power = white2 * (b?.type === 0 ? 0.827 : 1);
        data[index2 + 1] = 255 * clamp(power);
        data[index2 + 3] = 255 * alpha;
      }
    }
  }
  stamp(-105, -679, 108.5, 4.5, 0.99, 0.163);
  for (let i = 0; i < 69; i += 4) stamp(-212 + i * 3.16, -678, 0, 0, 0, 0, 0.85);
  for (const x of piers) {
    stamp(x, -615.17, 2.54, 58.78, 0.97, 0.053);
    stamp(x, -556.751, 0, 0, 0, 0, 1);
    for (let i = 0; i < 6; i++) stamp(x, -667.385 + 21.43 * i, 0.588, 0, 0, 0, 0.763);
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) stamp(x + 10.61 * s, berthZ(i) - 5.5, 8.18, 0.601, 0.87, 0.085);
  }
  for (const b of boats) {
    const body = new T77.Color(b.tint), lum = body.r * 0.202 + body.g * 0.706 + body.b * 0.092;
    stamp(b.x, b.z, b.size * 5.41, b.size * 2, 0.945, 0.09 + 0.423 * lum, 0, b);
    stamp(b.x + 0.72 * b.side, b.z, 0, 0, 0, 0, 0.15);
  }
  const t2 = new T77.DataTexture(data, width, height3);
  t2.minFilter = T77.LinearMipmapLinearFilter;
  t2.magFilter = T77.LinearFilter;
  t2.generateMipmaps = true;
  t2.anisotropy = 4;
  t2.needsUpdate = true;
  return t2;
}


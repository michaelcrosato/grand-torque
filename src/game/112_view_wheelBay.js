// src/view/wheelBay.ts
function wheelBay(s, skin2, x) {
  const { sign } = skin2, inner = sign * liner2(s.d, x === s.front);
  const width = s.e.model === "vela" ? s.high ? 11 : 7 : 1;
  const rows2 = [];
  const pos = skin2.g.attributes.position;
  for (let i = skin2.rings.length - 1; i >= 0; i--) {
    const k = (i + 1) * skin2.span - 1, px2 = pos.getX(k);
    if (Math.abs(px2 - x) > s.arch * 1.05 + 1e-5) continue;
    const a = skin2.rings[i];
    rows2.push(Array.from({ length: width + 1 }, (_, j) => {
      const u = j / width, z = lerp(pos.getZ(k), inner, u);
      const top3 = !j || Math.abs(z) > 0.923 * a.width ? a.arch : panelHeight(skin2, px2, Math.abs(z)) - 0.014;
      return [px2, Math.min(pos.getY(k) + u * 3e-3, top3), z];
    }));
  }
  const well = gridGeo(rows2.length - 1, width, (i, j) => rows2[i][j], sign < 0);
  const back = gridGeo(rows2.length - 1, 2, (i, j) => {
    const [px2, h] = rows2[i][width];
    return [px2, lerp(0.101, h, j * 0.5), inner];
  }, sign > 0);
  return { well, back };
}


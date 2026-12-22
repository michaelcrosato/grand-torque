// src/view/nametags.ts
function ghostSight(eye, subject, other) {
  const x = eye.x - subject.x, z = eye.z - subject.z, r = Math.hypot(x, z);
  if (r < 1e-3) return 1;
  const a = other.x - subject.x, b = other.z - subject.z;
  const along = (x * a + z * b) / r, offset = Math.abs(x * b - z * a) / r;
  const cover = smooth(-0.1, 1.62, along) * smooth(r + 2.9, r + 0.68, along) * smooth(2.85, 0.94, offset);
  return 1 - cover;
}
function placeTag(x, ceiling, width, font, w, h, reserved) {
  const gap = font * 0.17, height3 = font * 1.62;
  const left2 = clamp(x - width * 0.5, gap, w - width - gap);
  let y = ceiling - height3;
  for (let j = 0; j <= reserved.length; j++) {
    if (y < gap || ceiling - y > font * 7 || y + height3 + gap > h) return;
    const conflict = reserved.find((r) => left2 + width + gap > r.x && left2 < r.x + r.w + gap && y + height3 + gap > r.y && y < r.y + r.h + gap);
    if (!conflict) {
      const result = { x: left2, y, w: width, h: height3 };
      reserved.push(result);
      return result;
    }
    y = conflict.y - height3 - gap - 1e-3;
  }
}
function drawTags(g, tags, font, reserved) {
  const { width: w, height: h } = g.canvas;
  for (const t2 of tags.sort((a, b) => a.distance - b.distance)) {
    const r = placeTag(t2.x, t2.y, t2.width, font, w, h, reserved);
    if (!r) continue;
    const centre3 = r.x + r.w / 2;
    g.fillStyle = "#081421dd";
    g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = t2.color;
    g.fillRect(r.x, r.y, r.w, font * 0.15);
    g.fillStyle = "#fff";
    g.fillText(t2.name, centre3, r.y + r.h * 0.558, r.w - font * 0.64);
  }
}


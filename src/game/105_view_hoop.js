// src/view/hoop.ts
const T39=__webgpu;
var accent = { sera: "#ed3e22", brina: "#4778f8", leto: "#dcddcf", vela: "#ffce40", miro: "#ae5a32" };
function grain3(id) {
  const wood2 = id === "miro", rng = new Random(7201, id);
  return fabric(1536, 160, (g, w, h) => {
    const a = g.createImageData(w, h), c = a.data;
    for (let i = 0; i < w; i++) {
      const u = i * TAU / w;
      const pad = Math.abs(i / w - 0.5);
      const grip = smooth(0.11, 0.119, pad) * smooth(0.393, 0.384, pad);
      const warm2 = 11 + 4 * Math.cos(9 * u) + 2 * Math.cos(u * 25);
      const wiggle = 4.73 * Math.sin(4 * u + 0.035) + 3.71 * Math.cos(3 * u) + 1.12 * Math.sin(10 * u);
      for (let j = 0; j < h; j++) {
        const n = 4 * (rng.next() + rng.next() - 1);
        const k = (i + j * w) * 4;
        if (wood2) {
          const r = TAU * (j + wiggle) / h;
          const fine = n + 9 * Math.cos(4 * r) + 6 * Math.sin(17 * r + 1.4 * Math.cos(3 * r - 3 * u)) + 6 * Math.cos(29 * r + 0.57 * Math.cos(2 * u));
          c[k] = 132 + fine;
          c[k + 1] = 69 + 0.74 * fine;
          c[k + 2] = 38 + 0.535 * fine;
        } else {
          const v = 13 + n + warm2 * (0.65 + 0.66 * grip);
          c[k] = v;
          c[k + 1] = v + 3;
          c[k + 2] = v + 10;
        }
        c[k + 3] = 255;
      }
    }
    g.putImageData(a, 0, 0);
    if (wood2) {
      for (const j of [53, 104]) {
        g.fillStyle = "#472416";
        g.fillRect(0, j, w, 5);
        g.fillStyle = "#e6bc82";
        g.fillRect(0, j + 1, w, 1.66);
      }
      return;
    }
    for (let j = 0; j < h; j += 8) for (let x = 2 + (j % 16 ? 4 : 0); x < w; x += 9) {
      if (Math.abs(x / w - 0.5) < 0.12 || Math.abs(x / w - 0.5) > 0.383) continue;
      g.fillStyle = "#ffffff20";
      g.beginPath();
      g.arc(x, j + 0.65, 2, 0, TAU);
      g.fill();
      g.fillStyle = "#020408";
      g.beginPath();
      g.arc(x, j, 1.77, 0, TAU);
      g.fill();
    }
    for (const seam of [0.116, 0.386]) for (const side2 of [-1, 1]) {
      const x = w * (0.5 + side2 * seam);
      g.fillStyle = "#070708";
      g.fillRect(x - 2, 0, 4, h);
      g.fillStyle = "#748497";
      g.fillRect(x + 2, 0, 0.79, h);
    }
    g.fillStyle = "#030607";
    g.fillRect(0, 55, w, 3);
    g.strokeStyle = accent[id];
    g.lineWidth = 1.53;
    g.lineCap = "round";
    g.beginPath();
    for (let i = -3; i < w; i += 9) {
      g.moveTo(i, 52);
      g.lineTo(i + 5, 60);
      g.moveTo(i + 5, 60);
      g.lineTo(i + 8, 52);
    }
    g.stroke();
    g.fillStyle = "#080b11";
    g.fillRect(w / 2 - 20, 0, 40, h);
    g.fillStyle = accent[id];
    g.fillRect(w / 2 - 13, 0, 26, h);
    g.fillRect(w / 2 - 20, 0, 3, h);
    g.fillRect(w / 2 + 17, 0, 3, h);
  }, true, false, few("", "hoop-" + id));
}
function hoop(wheel2, id) {
  const wood2 = id === "miro", flat3 = id === "vela";
  const map = sharedTexture(wheel2, "hoop/" + id, () => grain3(id));
  map.wrapT = map.wrapS = T39.RepeatWrapping;
  const leather = mat(16777215, wood2 ? 0.285 : 0.596, wood2 ? 0.193 : 0.077, { map });
  const around = few(144, 76), across = few(18, 10);
  const shape = gridGeo(around, across, (i, j) => {
    const a = (i / around - 0.5) * TAU, b = TAU * j / across;
    const r = rimPoint(flat3, a), tangent = rimPoint(flat3, a + 2e-4).sub(rimPoint(flat3, a - 2e-4));
    const outward = V(0, tangent.z, -tangent.y).normalize();
    const thumb = wood2 ? 0 : Math.exp(-sq((Math.abs(a) - 0.835) / 0.096));
    const thickness = wood2 ? 0.0145 : id === "leto" || flat3 ? 0.021 : 0.0187;
    r.addScaledVector(outward, thickness * Math.sin(b) - 37e-4 * thumb * (1 - Math.sin(b)));
    r.x = (thickness + 19e-4 * thumb) * Math.cos(b);
    return [r.x, r.y, r.z];
  }, true);
  const nor = shape.attributes.normal;
  const join = (a, b) => {
    const n = V().fromBufferAttribute(nor, a).add(V().fromBufferAttribute(nor, b)).normalize();
    for (const k of [a, b]) nor.setXYZ(k, n.x, n.y, n.z);
  };
  for (let j = 0; j <= across; j++) join(j, around * (across + 1) + j);
  for (let i = 0; i <= around; i++) join(i * (across + 1), i * (across + 1) + across);
  return mesh(wheel2, shape, leather);
}


// src/view/scrub.ts
const T8=__webgpu;
function scrub() {
  const rng = new Random(191, "dry scrub");
  const map = fabric(256, 256, (g2, w, h) => {
    const grey2 = (x) => "rgb(" + x + " " + x + " " + x + ")";
    const spot = (x, y, r, col, scale2) => {
      g2.beginPath();
      g2.ellipse(x, y, r, r * scale2, rng.range(-0.286, 0.286), 0, TAU);
      g2.fillStyle = grey2(Math.round(col));
      g2.fill();
    };
    const sprig = (x, y, s, lean) => {
      g2.lineWidth = s * 0.098;
      g2.lineCap = "round";
      g2.strokeStyle = grey2(69);
      g2.beginPath();
      g2.moveTo(x, h);
      g2.lineTo(x + lean, y);
      g2.stroke();
      const bush = [];
      for (let j = 0; j < 30; j++) {
        const a = rng.next() * TAU, dist = Math.sqrt(rng.next());
        const b = dist * Math.cos(a), t2 = dist * Math.sin(a);
        const stemX = x + s * 0.773 * b + lean, stemY = y + t2 * s * 0.72;
        const size4 = s * rng.range(0.188, 0.434);
        const value = 183 + (0.785 - b - t2) * 32 + rng.range(-60, 31);
        bush.push({ stemX, stemY, size: size4, value });
        g2.lineWidth = s * 0.028;
        g2.beginPath();
        g2.moveTo(x, h * 0.742 + y * 0.258);
        g2.lineTo(stemX, stemY);
        g2.stroke();
      }
      bush.sort((a, b) => b.stemY - a.stemY);
      for (const a of bush) {
        const { stemX, stemY, size: size4, value } = a;
        spot(stemX, stemY, size4 * 0.824, value * 0.63, 0.724);
        for (let k = 0; k < 41; k++) {
          const t2 = rng.next() * TAU, d = Math.sqrt(rng.next()), b = Math.cos(t2) * d, c = Math.sin(t2) * d;
          const lit = (1.03 - 0.216 * c - 0.107 * b) * value + rng.range(-57, 29);
          spot(stemX + b * size4, stemY + c * size4 * 0.68, rng.range(0.081, 0.342) * size4, lit, 0.71);
        }
      }
    };
    sprig(0.528 * w, 0.357 * h, 0.321 * w, -0.028 * w);
    sprig(0.23 * w, 0.579 * h, 0.194 * w, -0.012 * w);
    sprig(0.731 * w, 0.498 * h, 0.214 * w, 0.011 * w);
    sprig(0.462 * w, 0.656 * h, 0.247 * w, -0.02 * w);
    sprig(0.323 * w, 0.816 * h, 0.174 * w, 0.017 * w);
    sprig(0.748 * w, 0.77 * h, 0.166 * w, -0.038 * w);
  }, true, false, "scrub");
  map.anisotropy = 2;
  const p = [], n = [], u = [], index2 = [];
  for (let k = 0; k < 4; k++) {
    const angle2 = k * Math.PI * 0.5, co = Math.cos(angle2), si = Math.sin(angle2), offset = k * 6;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
      const x = i - 0.5, r = j === 1 ? 0.055 : 25e-4;
      p.push(co * x + si * r, -0.26 + j * (0.579 - 0.023 * (k % 2)), -si * x + co * r);
      const lift = lerp(0.264, 0.922, j * 0.5), reach2 = Math.sqrt(1 - lift * lift);
      n.push(reach2 * si, lift, reach2 * co);
      u.push(k === 1 || k === 2 ? 1 - i : i, j / 2);
      if (i === 0 && j < 2) {
        const a = offset + j * 2;
        index2.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
  }
  const g = new T8.BufferGeometry();
  g.setIndex(index2);
  for (const [name2, arr] of Object.entries({ position: p, normal: n, uv: u })) {
    g.setAttribute(name2, new T8.Float32BufferAttribute(arr, name2 === "uv" ? 2 : 3));
  }
  return { g, material: mat(16777215, 1, 0, { map, alphaTest: 0.336, alphaToCoverage: !globalThis.__matrixLite }) };
}


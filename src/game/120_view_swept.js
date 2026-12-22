// src/view/swept.ts
function sweepPoint(s, sign, u, v, h = 0) {
  const t2 = 2 * v - 1;
  const x = 2.146 - 0.57 * u - 0.017 * (1 - 2 * u) * t2 * t2;
  const sec = s.section(x);
  const wave = Math.sin(u * Math.PI);
  const q2 = 0.802 + 0.098 * u + 8e-3 * wave + t2 * (0.035 + 0.065 * wave);
  const f = q2 - 0.868;
  const y = sec.shoulder + 0.011 - (f < 0 ? 6.5 : 2.65) * sq(f) - 0.026 * smooth(0.05, 0.683, u) * smooth(0.859, 0.791, q2);
  return [x, y + h, sign * sec.width * q2];
}
function shieldRise(u, v) {
  return 0.0134 + 0.014 * Math.sin(v * Math.PI) * (0.48 + 0.52 * Math.sin(u * Math.PI));
}
function sweptLamp(p, s, sign, floor3, silver3, cover) {
  const { m, high } = s, reverse = sign < 0;
  const place3 = (u, v, h = 0) => sweepPoint(s, sign, u, v, h);
  const surface4 = (u, v) => place3(u, v, shieldRise(u, v));
  const n = high ? few(37, 24) : 24, k = high ? few(18, 12) : 12;
  grid(p, floor3, n, k, place3, reverse);
  grid(p, cover, n, k, surface4, reverse);
  const edges = [];
  for (let i = 0; i < n; i++) edges.push([i / n, 0]);
  for (let j = 0; j < k; j++) edges.push([1, j / k]);
  for (let i = n; i > 0; i--) edges.push([i / n, 1]);
  for (let j = k; j > 0; j--) edges.push([0, j / k]);
  const lip2 = edges.map(([u, v]) => surface4(u, v));
  const base2 = edges.map(([u, v]) => place3(u, v, -0.041));
  mesh(p, gridGeo(edges.length, 1, (i, j) => (j ? lip2 : base2)[i % edges.length], reverse), floor3);
  mould(p, m.trim, lip2, 385e-5);
  const guide = (u) => place3(0.062 + 0.881 * u, 0.104 + 0.185 * sq(2 * u - 1) ** 3, 73e-4);
  const band2 = Array.from({ length: 41 }, (_, i) => guide(i / 40));
  line(p, m.white, band2, 465e-5, 8, 49);
  for (const a of [band2[0], band2[band2.length - 1]]) sphere(p, m.white, 465e-5, 465e-5, 465e-5, ...a, 10);
  for (let i = 0; i < 5; i++) {
    const start2 = 0.246 + 0.15 * i;
    const blade2 = (a, b, width, pad, h) => {
      const t2 = b * 2 - 1;
      const v = lerp(0.263 - pad + 0.029 * sq(t2), 0.841 + pad - 0.029 * sq(t2), a);
      const u = start2 - 0.093 * a - 0.017 * Math.sin(Math.PI * a) - width * t2;
      return place3(u, v, h);
    };
    grid(p, silver3, 16, 5, (a, b) => blade2(a, b, 0.037, 0.025, 32e-4), reverse);
    grid(p, m.dark, 18, 6, (a, b) => blade2(a, b, 0.034, 0.018, 56e-4), reverse);
    grid(p, i === 4 ? m.amber : m.optic, 23, 8, (a, b) => blade2(a, b, 0.029, 0, 94e-4 + 27e-4 * Math.sin(Math.PI * b)), reverse);
  }
}


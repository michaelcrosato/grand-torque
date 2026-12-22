// src/sim/layout.ts
function tiles(n, w, h) {
  const x = Math.floor(w / 2), y = Math.floor(h / 2), third = Math.round(h / 3), aspect = w / h;
  if (n === 1) return [{ x: 0, y: 0, w, h }];
  if (n === 2) return aspect >= 1.68 ? [{ x: 0, y: 0, w: x, h }, { x, y: 0, w: w - x, h }] : [{ x: 0, y: 0, w, h: y }, { x: 0, y, w, h: h - y }];
  if (n === 3 && aspect < 0.89) return [
    { x: 0, y: 0, w, h: third },
    { x: 0, y: third, w, h: h - 2 * third },
    { x: 0, y: h - third, w, h: third }
  ];
  const row2 = (y2, height3) => [{ x: 0, y: y2, w: x, h: height3 }, { x, y: y2, w: w - x, h: height3 }];
  if (n === 3) return [{ x: 0, y: 0, w, h: y }, ...row2(y, h - y)];
  return [...row2(0, y), ...row2(y, h - y)];
}
function scaleRect(b, f) {
  return { x: b.x * f, y: b.y * f, w: b.w * f, h: b.h * f };
}


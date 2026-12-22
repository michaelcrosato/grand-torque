// src/sim/shape.ts
var shapes = /* @__PURE__ */ new WeakMap();
function envelope(d) {
  let bounds = shapes.get(d);
  if (!bounds) {
    const [tail2, nose, width, mirror] = d.contact;
    const shift = d.base * (1 - d.front) - d.axles[0];
    const length7 = nose - tail2;
    bounds = { rear: tail2 + shift, front: nose + shift, center: shift + (tail2 + nose) / 2, half: length7 * 0.5, length: length7, width, mirror, radius: Math.hypot(Math.max(nose + shift, -tail2 - shift), width) };
    shapes.set(d, bounds);
  }
  return bounds;
}


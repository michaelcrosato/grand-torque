// src/view/livery.ts
function livery(p, s, skins2, roof, scoop) {
  const { e: e2 } = s, { number: number2, paint: paint2 } = e2.look;
  const color5 = new T46.Color(paint2);
  const dark3 = color5.r * 0.3 + color5.g * 0.62 + color5.b * 0.08 > 0.38;
  const tone = dark3 ? 1319987 : 16773845;
  const ink7 = { side: T46.DoubleSide, polygonOffset: true, polygonOffsetUnits: -1, polygonOffsetFactor: -0.027 };
  const light4 = mat(tone, 0.32, 0.235, ink7);
  const flash = mat(dark3 ? 14960679 : 12900574, 0.344, 0.33, ink7);
  let disc = light4;
  if (number2 > 0 && !e2.ghost) {
    const map = fabric(256, 256, (g, w, h) => {
      g.translate(128, 128);
      g.fillStyle = "#101b23";
      g.beginPath();
      g.arc(0, 0, 126, 0, TAU);
      g.fill();
      g.fillStyle = "#ecebe2";
      g.beginPath();
      g.arc(0, 0, 119, 0, TAU);
      g.fill();
      g.font = "italic 900 140px Arial";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#171e24";
      g.fillText(String(number2), -4, 9, 182);
      g.fillStyle = e2.color;
      g.fillRect(-39, 79, 78, 12);
    });
    disc = mat(16777215, 0.367, 0.092, { ...ink7, map, alphaTest: 0.25, polygonOffsetUnits: -2, polygonOffsetFactor: -0.04 });
  }
  for (const patch3 of transfers(s, skins2, roof, scoop)) {
    mesh(p, patch3.geo, patch3.ink === "line" ? light4 : patch3.ink === "flash" ? flash : disc, 0, 0, 0, false);
  }
}


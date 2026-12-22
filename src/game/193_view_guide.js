// src/view/guide.ts
const T92=__webgpu;
function pattern() {
  const atlas = tile(fabric(384, 768, (g, w, h) => {
    for (let i = 0; i < 3; i++) {
      const c = ["#60fae1", "#ffcf42", "#ff4129"][i];
      g.save();
      g.translate(128 * i, 0);
      g.fillStyle = c;
      g.globalAlpha = 0.26;
      g.fillRect(28, 0, 72, h);
      g.globalAlpha = 0.79;
      for (const x of [22, 98]) g.fillRect(x, 0, 8, h);
      g.globalAlpha = 0.86;
      if (i < 2) for (let j = 0; j <= i; j++) {
        const y = h * 0.51 + (j - i * 0.5) * 150;
        g.beginPath();
        g.moveTo(64, y - 89);
        g.lineTo(114, y + 8);
        g.lineTo(114, y + 64);
        g.lineTo(64, y - 23);
        g.lineTo(14, y + 64);
        g.lineTo(14, y + 8);
        g.fill();
      }
      else for (let j = 0; j < 4; j++) {
        const y = h * (j + 0.5) / 4;
        g.fillRect(11, y - 26, 106, 52);
        g.fillStyle = "#fff6de";
        g.fillRect(11, y - 26, 106, 9);
        g.fillStyle = c;
      }
      g.restore();
    }
  }));
  atlas.anisotropy = 8;
  return atlas;
}
function drivingLine(root, track) {
  const n = track.n, positions = new Float32Array(12 * n), uv8 = new Float32Array(8 * n), idx = new Uint16Array(6 * n);
  const repeat = Math.round(track.L / (track.id === "yard" ? 4.25 : 6.5));
  for (let i = 0; i < n; i++) {
    const brush = lineZone(track, i);
    for (let j = 0; j < 4; j++) {
      const edge3 = j % 2, k = i + (j >> 1), p = track.sample(k);
      const a = xyz(p, p.line + (edge3 ? 1 : -1) * 0.391, 0.038);
      const id = i * 4 + j;
      positions.set([a.x, a.y, a.z], id * 3);
      uv8.set([(brush + 0.018 + 0.964 * edge3) / 3, k / n * repeat], id * 2);
    }
    const v = 4 * i;
    idx.set([v, v + 3, v + 2, v, v + 1, v + 3], 6 * i);
  }
  const g = new T92.BufferGeometry();
  g.setAttribute("position", new T92.BufferAttribute(positions, 3));
  g.setAttribute("uv", new T92.BufferAttribute(uv8, 2));
  g.setIndex(new T92.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const paint2 = unlit(16777215, { map: pattern(), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  return mesh(root, g, paint2, 0, 0, 0, false);
}


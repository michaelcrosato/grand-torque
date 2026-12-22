// src/view/outlet.ts
function ports(id, aft, y, z, r, depth) {
  const x = cars_default[id].body[0][0] - aft;
  return z.map((z2) => ({ x, y, z: z2, r, depth, wall: Math.min(9e-3, r * 0.146) }));
}
var outlets = {
  leto: ports("leto", 0.098, 0.217, [-0.534, -0.422], 0.049, 0.027),
  miro: ports("miro", 0.098, 0.186, [-0.466, -0.376], 0.038, 0.035),
  sera: ports("sera", 0.1635, 0.266, [-0.607, 0.607], 0.069, 0.026),
  brina: ports("brina", 0.106, 0.22, [-0.685, -0.568, 0.568, 0.685], 0.057, 0.022),
  vela: ports("vela", 0.098, 0.306, [-0.088, 0.088], 0.081, 0.022)
};
function barrel(curve, n) {
  const g = gridGeo(n, curve.length - 1, (i, j) => {
    const [x, r] = curve[j], a = i * TAU / n;
    return [x, r * Math.cos(a), r * Math.sin(a)];
  });
  const normal = g.attributes.normal;
  for (let j = 0; j < curve.length; j++) {
    const a = curve[Math.max(0, j - 1)], b = curve[Math.min(j + 1, curve.length - 1)];
    const along = b[0] - a[0], face4 = a[1] - b[1];
    const s = 1 / Math.hypot(along, face4);
    for (let i = 0; i <= n; i++) {
      const t2 = i * TAU / n;
      normal.setXYZ(i * curve.length + j, s * face4, s * along * Math.cos(t2), s * along * Math.sin(t2));
    }
  }
  return g;
}
function form(tip, high) {
  const { depth: d, r, wall: w } = tip, u = w * 0.5, m = r - u;
  const inner = [[d, r - w * 1.52], [d * 0.817, r - w * 1.31], [u + 4e-3, r - w * 1.046], [u, r - w]];
  const turn = high ? 10 : 4;
  const rim3 = Array.from({ length: turn + 1 }, (_, i) => {
    const phi = i * Math.PI / turn;
    return [u * (1 - Math.sin(phi)), m - u * Math.cos(phi)];
  });
  rim3.push([u + 5e-3, r], [u + 6e-3, r - 91e-5], [u + 8e-3, r - 91e-5], [u + 9e-3, r], [0.026, r]);
  const tube = [[0.026, r], [0.049, r * 0.986], [0.058, r * 0.934], [0.07, r * 0.876], [0.171, r * 0.81]];
  const n = high ? few(52, 28) : 18;
  return { inner: barrel(inner, n), rim: barrel(rim3, n), tube: barrel(tube, n), n };
}
function tailpipes(parent, s) {
  const { e: e2, m, high } = s;
  const inner = high ? mat(6707276, 0.425, 0.613) : m.trim;
  const socket = high ? mat(263175, 0.908, 0.08) : m.dark;
  const finish = high && (e2.model === "brina" || e2.model === "vela") ? mat(e2.model === "brina" ? 9147034 : 7438235, 0.231, 0.813) : m.chrome;
  for (const t2 of outlets[e2.model]) {
    const { x, y, z, depth, r, wall } = t2;
    const g = form(t2, high);
    mesh(parent, g.inner, inner, x, y, z);
    mesh(parent, g.rim, finish, x, y, z);
    mesh(parent, g.tube, m.trim, x, y, z);
    cyl(parent, socket, r - wall, 3e-3, x + depth + 15e-4, y, z, "x", g.n);
    if (e2.model === "sera") cyl(parent, m.dark, r + 0.013, 0.132, x + 0.1005, y, z, "x", g.n);
  }
}


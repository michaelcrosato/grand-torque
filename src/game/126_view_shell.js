// src/view/shell.ts
const T52=__webgpu;
var Shell = class {
  constructor(e2, m, high) {
    this.e = e2;
    this.m = m;
    this.high = high;
    const d = this.d = cars_default[e2.model];
    this.hw = d.width * 0.5;
    [this.front, this.rear] = d.axles;
    this.wheels = d.axles;
    this.arch = d.radius + 0.055;
    this.nose = d.body[d.body.length - 1][0];
    this.tail = d.body[0][0];
  }
  e;
  m;
  high;
  pods = [];
  wetScreen;
  d;
  hw;
  front;
  rear;
  wheels;
  arch;
  nose;
  tail;
  /** The cross-sections worked out so far, while the body is built: most are asked for several times. */
  cuts = /* @__PURE__ */ new Map();
  section(x) {
    let cut2 = this.cuts?.get(x);
    if (!cut2) {
      cut2 = this.slice(x);
      this.cuts?.set(x, cut2);
    }
    return cut2;
  }
  slice(x) {
    const m = this.d, miro = this.e.model === "miro", brina2 = this.e.model === "brina";
    const width = this.hw * smoothLookup(m.body, x, 1), top3 = smoothLookup(m.body, x, 2), shoulder2 = smoothLookup(m.body, x, 3);
    const wheelDist = Math.min(...m.axles.map((v) => Math.abs(x - v)));
    const rel = wheelDist / this.arch;
    const bottom2 = 0.116 + (miro ? 0.032 : 0) + 0.062 * smooth(this.nose - 0.45, this.nose, x) + 0.071 * smooth(this.tail + 0.43, this.tail, x);
    const arch = rel >= 1.05 ? bottom2 : rel >= 1 ? lerp(m.radius, bottom2, (rel - 1) / 0.05) : m.radius + this.arch * Math.pow(1 - Math.pow(rel, brina2 ? 3.7 : 2), brina2 ? 0.32 : 0.5);
    const flared = 1 - smooth(0.83, 1.3, rel);
    const hip = smooth(this.front - 0.81, this.front - 0.31, x) * smooth(this.nose, this.nose - 0.27, x);
    const tail2 = smooth(this.rear + 0.83, this.rear + 0.26, x) * smooth(this.tail, this.tail + 0.22, x);
    const broad = hip + tail2;
    const flare = 8e-3 + flared * 0.019;
    const deck2 = shoulder2 - 0.066, mid2 = lerp(deck2, arch, 0.34);
    const ring6 = [
      [top3, 0],
      [top3 - 1e-3, 0.16],
      [top3 - 7e-3, 0.34],
      [top3 - 0.019, 0.54],
      [top3 - 0.025 + 8e-3 * broad, 0.625],
      [lerp(top3 - 0.031, shoulder2, 0.28), 0.707],
      [lerp(top3 - 0.032, shoulder2, 0.67), 0.79],
      [shoulder2 + 4e-3, 0.862],
      [shoulder2 - 2e-3, 0.91],
      [shoulder2 - 0.019, 0.955],
      [deck2 + 0.019, 0.979],
      [deck2, 0.988],
      [lerp(deck2, mid2, 0.23), 0.993],
      [mid2, 0.996],
      [lerp(mid2, arch, 0.3), 0.994 - (1 - flared) * 0.019],
      [lerp(mid2, arch, 0.68), 0.989 - (1 - flared) * 0.043],
      [lerp(mid2, arch, 0.88), 0.989 + flare * 0.41 - (1 - flared) * 0.041],
      [arch + 6e-3, 0.989 + flare - (1 - flared) * 0.036],
      [arch, 0.985 + flare - (1 - flared) * 0.036],
      [arch - 3e-3, 0.98 + flare - (1 - flared) * 0.036],
      [arch - 3e-3, 0.944 - (1 - flared) * 0.04]
    ];
    if (miro && x > 0.602 && x < 1.969) {
      const arch2 = 0.034 * Math.sin(Math.PI * (x - 0.602) / 1.367) ** 1.16;
      ring6[0][0] += arch2;
      ring6[1][0] += 0.81 * arch2;
      ring6[2][0] += 0.159 * arch2;
    }
    if (rel < 1.2) {
      const foot2 = Math.max(0, wheelDist - m.tyreWidth * 0.38);
      const limit = m.radius + 0.057 + Math.sqrt(Math.max(0, m.radius * m.radius - foot2 * foot2));
      for (let i = 3; i < 13; i++) {
        const y = ring6[i][0], floor3 = limit - 0.033 * sq(Math.max(0, 5 - i));
        const soft = (floor3 + y + Math.hypot(floor3 - y, 0.014)) * 0.5;
        ring6[i][0] = lerp(y, soft, smooth(1.2, 0.945, rel));
      }
    }
    pressing(this.e.model, ring6, x, this.rear, this.front, rel);
    return { width, top: top3, shoulder: shoulder2, arch, flare, rel, ring: ring6 };
  }
  surface(x, z, offset = 0) {
    const a = this.section(x), t2 = Math.abs(z) / a.width;
    let y = a.shoulder;
    for (let i = 1; i < 13; i++) if (a.ring[i][1] >= t2) {
      const b = a.ring[i - 1], c = a.ring[i];
      y = lerp(b[0], c[0], clamp((t2 - b[1]) / (c[1] - b[1])));
      break;
    }
    return [x, y + offset, z];
  }
  side(x, y, sign, offset = 0) {
    const a = this.section(x);
    let z = 0.975;
    for (let i = 8; i < a.ring.length - 2; i++) {
      const b = a.ring[i - 1], c = a.ring[i];
      if (b[0] >= y && c[0] <= y) {
        z = lerp(b[1], c[1], clamp((y - b[0]) / (c[0] - b[0])));
        break;
      }
    }
    return [x, y, (z * a.width + offset) * sign];
  }
  skins() {
    const d = this.d;
    const l = this.nose - this.tail, xs = [];
    const lowWing = this.e.model === "sera" || this.e.model === "vela";
    const steps2 = this.high ? few(132, 76) : 42, arcs = this.high || lowWing ? few(32, 18) : 14;
    for (let i = 0; i <= steps2; i++) xs.push(this.tail + i / steps2 * l);
    for (const x of d.axles) for (let j = 0; j <= arcs; j++) xs.push(x + Math.cos(j / arcs * Math.PI) * this.arch);
    for (const a of d.body) xs.push(a[0]);
    for (const v of d.axles) for (const sign of [1, -1]) for (const f of [1.015, 1.03, 1.05]) xs.push(v + sign * this.arch * f);
    const ends = this.high ? few(15, 8) : 8;
    for (let i = 1; i < ends; i++) {
      const r = this.arch * lerp(1.05, 1.7, i / ends);
      xs.push(this.rear + r, this.front - r);
    }
    const abscissa = xs.sort((a, b) => a - b).filter((x, i) => i === 0 || x - xs[i - 1] > 5e-5);
    const rings = abscissa.map((x) => this.section(x));
    const span5 = rings[0].ring.length;
    return [-1, 1].map((sign) => {
      const g = gridGeo(abscissa.length - 1, span5 - 1, (i, j) => {
        const a = rings[i], v2 = a.ring[j];
        return [abscissa[i], v2[0], v2[1] * a.width * sign];
      }, sign > 0);
      const pos = g.getAttribute("position"), n = g.getAttribute("normal");
      const v = (i, j) => V().fromBufferAttribute(pos, i * span5 + j);
      const [cowl, , , glassEnd] = d.glass;
      const face4 = g.index, remain = [];
      for (let k = 0; k < face4.count; k += 3) {
        const vi = Math.min(face4.getX(k), face4.getX(k + 1), face4.getX(k + 2));
        const col = vi % span5, x = abscissa[Math.floor(vi / span5)];
        const socket = Math.min(Math.abs(x - this.front), Math.abs(x - this.rear));
        if (col < (socket < this.arch + 0.13 ? 3 : 6) && x > glassEnd + 0.139 && x < cowl - 0.121) continue;
        remain.push(face4.getX(k), face4.getX(k + 1), face4.getX(k + 2));
      }
      g.setIndex(remain);
      for (let i = 0; i < rings.length; i++) for (let j = 0; j < span5; j++) {
        const k = i * span5 + j, a = v(i, j);
        const tangent = v(Math.min(i + 1, rings.length - 1), j).sub(v(Math.max(0, i - 1), j)).normalize();
        const across = j ? v(i, Math.min(j + 1, span5 - 1)).sub(a).normalize().add(a.clone().sub(v(i, j - 1)).normalize()) : V(0, 0, sign);
        const norm = tangent.cross(across).multiplyScalar(-sign).normalize();
        n.setXYZ(k, norm.x, norm.y, norm.z);
      }
      return { g, sign, span: span5, rings };
    });
  }
  body(root) {
    const d = this.d, { paint: paint2, dark: dark3, trim: trim4, rubber: rubber2 } = this.m;
    const skins2 = this.skins();
    for (const skin2 of skins2) {
      const { g, sign } = skin2;
      mesh(root, g, paint2);
      for (const x of d.axles) {
        const { well, back } = wheelBay(this, skin2, x);
        mesh(root, well, rubber2);
        mesh(root, back, rubber2);
      }
      const mid2 = (this.front + this.rear) * 0.5, sill = d.base - this.arch * 2 - 0.045;
      box(root, trim4, sill, 0.038, d.width * 0.094, mid2, 0.118, sign * this.hw * 0.91, 0.015);
      box(root, paint2, sill - 0.055, 0.074, d.width * 0.07, mid2, 0.173, sign * this.hw * 0.923, 0.021);
    }
    for (const end2 of [-1, 1]) {
      const x = end2 === 1 ? this.nose : this.tail, sec = this.section(x);
      const cap = [];
      for (const [y, z] of sec.ring.slice(0, -2).reverse()) cap.push([x, y, -sec.width * z]);
      for (const [y, z] of sec.ring.slice(1, -2)) cap.push([x, y, sec.width * z]);
      cap.push(cap[0]);
      mesh(root, gridGeo(cap.length - 1, 3, (i, j) => [x + end2 * 0.015 * (1 - j / 3), lerp(0.42, cap[i][1], j / 3), cap[i][2] * j / 3], end2 > 0), paint2);
    }
    recess(root, d, dark3, this.tail + 0.295, this.nose - 0.295, 0.153, 0.075, d.width * 0.685);
    const [cowl, , , rearGlass] = d.glass;
    recess(root, d, dark3, rearGlass + 0.05, cowl - 0.05, floorHeight(d) - 0.03, 0.043, d.width * 0.843);
    const spine = (this.rear + rearGlass) * 0.5 + 0.19, backLen = Math.max(0.05, this.rear - rearGlass + 0.47) * 0.5;
    // Under the lowest of the decks, the Vela's, or its corners come through.
    const lid = this.e.model === "vela" ? 0.215 : 0.28;
    recess(root, d, rubber2, spine - backLen, spine + backLen, 0.485 + lid * 0.5, lid, d.width * 0.746);
    grid(root, rubber2, 10, 18, (u, v) => {
      const x = lerp(cowl - 0.276, cowl + 0.015, u), z = (v * 2 - 1) * this.hw * 0.858;
      const y = this.surface(x, z)[1];
      return [x, y - 0.029 - 0.142 * (1 - u) ** 2, z];
    }, true);
    grid(root, dark3, 10, 18, (u, v) => {
      const x = lerp(rearGlass - 0.04, rearGlass + 0.569, u), z = (v * 2 - 1) * this.hw * 0.775;
      const crest = this.surface(x, z)[1];
      const shelf = Math.min(crest - 0.016, Math.max(crest - 0.096, this.section(x).arch + 0.018));
      return [x, shelf, z];
    }, true);
    const roof = this.canopy(root);
    const scoop = this.e.model === "brina" ? scoopTop(this) : void 0;
    if (scoop) mesh(root, scoop, paint2);
    this.bare = { skins: skins2, roof, scoop };
  }
  /** What's on the body: its lettering, lamps and trim. */
  dress(root) {
    const { skins: skins2, roof, scoop } = this.bare, { rubber: rubber2 } = this.m;
    this.bare = null;
    livery(root, this, skins2, roof, scoop);
    mesh(root, bonnet(this, skins2), rubber2);
    this.features(root);
    tailpipes(root, this);
    if (this.e.setup.aero) bodyKit(root, this);
    this.cuts = null;
    if (this.high) batch(root);
    else {
      const trim5 = mat(16777215, 0.37, 0.31, { side: T52.DoubleSide, vertexColors: true });
      const keep = /* @__PURE__ */ new Set([this.m.paint, this.m.brake, this.m.stop, this.m.reverse, this.m.amber, this.m.white, this.m.optic]);
      batch(root, true, (m) => keep.has(m) || m.name === "Diode" || m.transparent || m.map ? m : trim5);
    }
  }
  roofProfile() {
    const [cowl, a, b, deck2, h] = this.d.glass, hw = this.hw;
    const sections = [];
    const y0 = this.section(cowl).top - 8e-3, back = this.section(deck2).top - 0.014;
    const hTop = h - 0.043;
    for (const [x, y, w] of [
      [deck2 - 0.05, back - 0.018, 0.812],
      [deck2, back, 0.818],
      [lerp(deck2, b, 0.44), lerp(back, hTop, 0.51), 0.783],
      [lerp(deck2, b, 0.84), lerp(back, hTop, 0.954), 0.745],
      [b, hTop, 0.73],
      [lerp(b, a, 0.42), h, 0.727],
      [a, h - 0.045, 0.723],
      [lerp(a, cowl, 0.18), lerp(h - 0.045, y0, 0.12), 0.744],
      [lerp(a, cowl, 0.73), lerp(h - 0.045, y0, 0.72), 0.82],
      [cowl, y0, 0.86],
      [cowl + 0.05, y0 - 0.044, 0.867]
    ]) sections.push([x, y, w]);
    const edge3 = (x, u, offset = 0) => {
      const y = smoothLookup(sections, x, 1), w = smoothLookup(sections, x, 2);
      const trim4 = smooth(cowl, cowl - 0.45, x) * smooth(deck2, deck2 + 0.4, x);
      return [x + sq(u) * (-0.101 * smooth(a, cowl, x) + 0.092 * smooth(b, deck2, x)), y - 0.042 * u * u - 0.017 * sq(u * u) * trim4 + offset, w * hw * u];
    };
    return (x, u, offset = 0) => {
      const front = x >= a + 0.03;
      if (!front && x > b - 0.05) return edge3(x, u, offset);
      const l = front ? a + 0.03 : deck2 - 0.04, r = front ? cowl + 0.04 : b - 0.05;
      const [X3, Y3, Z3] = edge3(l, u), [px2, py, pz] = edge3(r, u);
      const t2 = (x - l) / (r - l), bend = 4 * t2 * (1 - t2) * (front ? 0.026 : 0.03);
      return [lerp(X3, px2, t2) - (py - Y3) * bend, lerp(Y3, py, t2) + (px2 - X3) * bend + offset, lerp(Z3, pz, t2)];
    };
  }
  panel(x0, x1, top3 = this.roofProfile()) {
    const n = this.high ? few(27, 16) : 11, k = this.high ? few(32, 20) : 16;
    return gridGeo(n, k, (i, j) => top3(lerp(x0, x1, i / n), j * 2 / k - 1), true);
  }
  canopy(p) {
    const [cowl, a, b, deck2, h] = this.d.glass, hw = this.hw, high = this.high, m = this.m;
    const top3 = this.roofProfile();
    if (this.high && !this.e.ghost) this.wetScreen = new WindScreen(p, m, top3, a, cowl, hw);
    const driver = this.e.model === "miro";
    const roof = this.panel(b - 0.05, a + 0.03, top3);
    mesh(p, this.panel(deck2 - 0.04, b - 0.05, top3), m.glass);
    mesh(p, roof, m.paint);
    // Its lining: the back of the paint isn't drawn.
    if (!this.e.ghost) grid(p, mat(5987420, 0.93), 8, 14, (u, v) => top3(lerp(b - 0.05, a + 0.03, u), v * 2 - 1, -0.014));
    mesh(p, this.panel(a + 0.03, cowl + 0.04, top3), m.glass);
    for (const x of [a + 0.03, b - 0.05]) line(p, m.rubber, Array.from({ length: 21 }, (_, i) => top3(x, i * 0.1 - 1, 2e-3)), 0.012);
    for (const sign of [-1, 1]) {
      const point = (x, q2, offset = 0) => {
        const [X3, Y3, Z3] = top3(x, sign);
        const s = this.section(X3);
        const bottom2 = Math.min(s.top - 0.045, s.shoulder - 0.046);
        const z = sign * s.width * (driver ? 0.875 : 0.887);
        return [X3, lerp(bottom2, Y3, q2), lerp(z, Z3, q2) + sign * (0.019 * Math.sin(q2 * Math.PI) + offset)];
      };
      const side2 = (x0, x1, m2, margin = 0) => grid(p, m2, high ? few(28, 18) : 14, 6, (u, v) => point(lerp(x0, x1, u), v, margin), sign < 0);
      side2(deck2, cowl, m.glass);
      side2(lerp(b, deck2, 0.82), b - 0.064, driver ? m.chrome : m.paint, 9e-3);
      const edgeMat = driver ? m.chrome : this.e.model === "leto" ? m.dark : m.paint;
      const rail = (from, to, q2, m2, r, z = 4e-3) => {
        const pts = Array.from({ length: 35 }, (_, j) => point(lerp(from, to, j / 34), q2, z));
        line(p, m2, pts, r, 7, 34);
      };
      rail(deck2 - 0.05, cowl - 0.01, 1, m.dark, 0.037);
      rail(deck2 - 0.05, cowl - 0.01, 1, edgeMat, driver ? 0.026 : 0.03, 0.019);
      rail(deck2 + 0.07, cowl - 0.05, 0.095, m.dark, 0.025);
      rail(deck2 + 0.03, cowl - 0.055, 0.135, driver ? m.chrome : m.trim, 8e-3, 7e-3);
      const pillar = this.e.model === "leto" ? -0.323 : this.e.model === "brina" ? -0.292 : lerp(a, b, 0.74);
      side2(pillar - 0.049, pillar + 0.049, m.dark, 7e-3);
      if (this.e.model === "brina" || this.e.model === "leto") side2(b - 0.02, b + 0.055, m.dark, 6e-3);
      for (const x of [pillar + 0.05, cowl - 0.11, lerp(b, deck2, 0.5)]) {
        line(p, driver ? m.chrome : m.dark, Array.from({ length: 8 }, (_, i) => point(x, i / 7, 0.01)), driver ? 0.015 : 9e-3);
      }
    }
    return roof;
  }
  features(p) {
    const { d, m, hw, nose, tail: tail2 } = this, [cowl, a, b, deck2, h] = d.glass;
    for (const sign of [-1, 1]) {
      const low = this.e.model === "sera" || this.e.model === "vela";
      const shift = sign > 0 ? low ? 0.166 : 0.083 : low ? 0.069 : 8e-3;
      const mirror = group(p, cowl - 0.185 - shift, this.section(cowl).top + (low ? 0.019 : 0.028), sign * hw * 0.84);
      this.pods.push(housing(mirror, m, sign, this.high));
      closures(p, this, sign);
    }
    if (this.e.model === "leto") {
      hatch(p, this);
      return;
    }
    if (this.e.model === "miro") {
      vintage(p, this);
      return;
    }
    if (this.e.model === "brina") {
      brina(p, this);
      return;
    }
    if (this.e.model === "vela") {
      berlinetta(p, this);
      return;
    }
    fascia(p, this);
    fastback(p, this);
    const xp = nose + 0.017, yp = this.section(nose).top - 0.039;
    cyl(p, m.chrome, 0.046, 0.02, xp, yp, 0, "x", 32);
    cyl(p, m.dark, 0.037, 0.023, xp, yp, 0, "x", 32);
    box(p, m.white, 0.026, 8e-3, 0.06, xp, yp, 0).rotation.x = -0.54;
  }
};


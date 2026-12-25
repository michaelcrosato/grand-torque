// src/view/sprites.ts
const T62=__webgpu;
var puff = 0;
var shine2 = 1;
var line3 = 2;
var tread = 3;
function make() {
  return fabric(512, 512, (ctx, w, h) => {
    const rgba = ctx.createImageData(w, h), seed = new Random(542, "sparkle");
    const data = rgba.data;
    for (let i = 0; i < 256; i++) for (let j = 0; j < 256; j++) {
      const x = (i - 127.5) / 125, y = (j - 127.5) / 125;
      const r = Math.hypot(x, y);
      const th = fbm(7 * x + 13, 7 * y + 19, 4);
      const a = clamp(0.67 + th * 0.749) * smooth(1, 0.069, r + th * 0.25 - 0.141);
      const b = smooth(1, -0.18, r) ** 3.51 + 0.36 * smooth(0.31, 0.026, r);
      const c = smooth(1, 0.154, Math.abs(x)) ** 2.16 * smooth(1, 0.36, Math.abs(y));
      let d = smooth(1, 0.87, Math.abs(x)) * (0.646 + 0.46 * seed.next());
      if (Math.abs(x) > 0.181 && Math.abs(x) < 0.27 || Math.abs(x) > 0.54 && Math.abs(x) < 0.649) d *= 0.214;
      const values = [a, b, c, d];
      for (let n = 0; n < 4; n++) {
        const q2 = ((511 - (n >> 1) * 256 - j) * 512 + n % 2 * 256 + i) * 4;
        data[q2] = data[q2 + 1] = data[q2 + 2] = 255;
        data[q2 + 3] = clamp(values[n]) * 255;
      }
    }
    ctx.putImageData(rgba, 0, 0);
  }, false, false, "", true);
}
var Sprites = class {
  constructor(root, n = 8192) {
    this.n = n;
    this.positions = new T62.BufferAttribute(new Float32Array(n * 12), 3).setUsage(T62.DynamicDrawUsage);
    this.colours = new T62.BufferAttribute(new Float32Array(n * 16), 4).setUsage(T62.DynamicDrawUsage);
    this.uv = new T62.BufferAttribute(new Float32Array(n * 8), 2).setUsage(T62.DynamicDrawUsage);
    const ix = new Uint16Array(n * 6);
    for (let j = 0; j < n; j++) {
      const p = j * 4;
      ix.set([p, p + 1, p + 2, p, p + 2, p + 3], j * 6);
    }
    this.g.setAttribute("position", this.positions);
    const normals2 = new Float32Array(n * 12);
    for (let i = 2; i < normals2.length; i += 3) normals2[i] = 1;
    this.g.setAttribute("normal", new T62.BufferAttribute(normals2, 3));
    this.g.setAttribute("color", this.colours);
    this.g.setAttribute("uv", this.uv);
    this.g.setIndex(new T62.BufferAttribute(ix, 1));
    const m = unlit(16777215, { vertexColors: true, transparent: true, depthWrite: false, map: make(), side: T62.DoubleSide });
    m.forceSinglePass = true;
    const o = this.object = mesh(root, this.g, m, 0, 0, 0, false);
    o.renderOrder = 3;
    o.receiveShadow = false;
    o.frustumCulled = false;
    o.visible = false;
  }
  n;
  object;
  g = new T62.BufferGeometry();
  positions;
  colours;
  uv;
  count = 0;
  right = V();
  up = V();
  view = V();
  camera = V();
  begin(cam) {
    this.count = 0;
    this.right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    this.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    this.view.set(0, 0, -1).applyQuaternion(cam.quaternion);
    this.camera.copy(cam.position);
  }
  quad(type, x, y, z, ax, ay, az, bx, by, bz, r, g, b, a) {
    if (this.count >= this.n || a < 3e-3) return;
    // The corners of a puff are empty. A large one goes without them: in the rain that's a lot of nothing.
    if (type === puff && this.count + 3 <= this.n) {
      const near = sq(x - this.camera.x) + sq(y - this.camera.y) + sq(z - this.camera.z);
      if (Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz) > 144e-4 * near) {
        this.slice(type, x, y, z, ax, ay, az, bx, by, bz, r, g, b, a, -1, 0.273, -0.273, 1);
        this.slice(type, x, y, z, ax, ay, az, bx, by, bz, r, g, b, a, -0.273, 1, 0.273, 1);
        this.slice(type, x, y, z, ax, ay, az, bx, by, bz, r, g, b, a, 0.273, 1, 1, 0.273);
        return;
      }
    }
    // Thousands of these a frame: straight into the arrays.
    const n = this.count++, k = this.positions.array, c = this.colours.array, uv8 = this.uv.array;
    let i = n * 12;
    k[i] = x - ax - bx;
    k[i + 1] = y - ay - by;
    k[i + 2] = z - az - bz;
    k[i + 3] = x + ax - bx;
    k[i + 4] = y + ay - by;
    k[i + 5] = z + az - bz;
    k[i + 6] = x + ax + bx;
    k[i + 7] = y + ay + by;
    k[i + 8] = z + az + bz;
    k[i + 9] = x - ax + bx;
    k[i + 10] = y - ay + by;
    k[i + 11] = z - az + bz;
    i = n * 16;
    for (const end2 = i + 16; i < end2; i += 4) {
      c[i] = r;
      c[i + 1] = g;
      c[i + 2] = b;
      c[i + 3] = a;
    }
    const u = type % 2 * 0.5, v = (type >> 1) * 0.5;
    i = n * 8;
    uv8[i] = uv8[i + 6] = u + 2e-3;
    uv8[i + 1] = uv8[i + 3] = v + 2e-3;
    uv8[i + 2] = uv8[i + 4] = u + 0.498;
    uv8[i + 5] = uv8[i + 7] = v + 0.498;
  }
  /** The part of a quad from height v0, where it's w0 wide, to v1, where it's w1. */
  slice(type, x, y, z, ax, ay, az, bx, by, bz, r, g, b, a, v0, w0, v1, w1) {
    const n = this.count++, k = this.positions.array, c = this.colours.array, uv8 = this.uv.array;
    const u0 = type % 2 * 0.5 + 0.25, t0 = (type >> 1) * 0.5 + 0.25;
    for (let i = 0; i < 4; i++) {
      const v = i < 2 ? v0 : v1, u = (i < 2 ? w0 : w1) * (i % 3 ? 1 : -1), p = n * 12 + i * 3, q2 = n * 16 + i * 4, t2 = n * 8 + i * 2;
      k[p] = x + ax * u + bx * v;
      k[p + 1] = y + ay * u + by * v;
      k[p + 2] = z + az * u + bz * v;
      c[q2] = r;
      c[q2 + 1] = g;
      c[q2 + 2] = b;
      c[q2 + 3] = a;
      uv8[t2] = u0 + 0.248 * u;
      uv8[t2 + 1] = t0 + 0.248 * v;
    }
  }
  /** One colour between four corners of their own, each with an opacity: [x, y, z, a]. */
  patch(corners, r, g, b) {
    const n = this.count;
    this.quad(line3, 0, 0, 0, 0, 0, 0, 0, 0, 0, r, g, b, 1);
    if (this.count === n) return;
    for (let i = 0; i < 4; i++) {
      const v = n * 4 + i, [x, y, z, a] = corners[i];
      this.positions.setXYZ(v, x, y, z);
      this.colours.setW(v, a);
      this.uv.setXY(v, 0.25, 0.75);
    }
  }
  face(type, x, y, z, w, h, r, g, b, a) {
    const rt = this.right, up4 = this.up;
    this.quad(type, x, y, z, rt.x * w, rt.y * w, rt.z * w, up4.x * h, up4.y * h, up4.z * h, r, g, b, a);
  }
  streak(x, y, z, vx, vy, vz, w, r, g, b, a) {
    const q2 = this.view;
    const X3 = q2.y * vz - q2.z * vy, Y3 = q2.z * vx - q2.x * vz, Z3 = q2.x * vy - q2.y * vx;
    const scale2 = w / Math.max(1e-4, Math.sqrt(X3 * X3 + Y3 * Y3 + Z3 * Z3));
    this.quad(line3, x, y, z, X3 * scale2, Y3 * scale2, Z3 * scale2, vx, vy, vz, r, g, b, a);
  }
  end() {
    const n = this.count;
    this.object.visible = n > 0;
    if (!n) return;
    this.g.setDrawRange(0, n * 6);
    for (const a of [this.positions, this.colours, this.uv]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4 * a.itemSize);
      a.needsUpdate = true;
    }
  }
};


// src/view/marina.ts
const T78=__webgpu;
var decks = [11572084, 9992284, 12034433, 11704435];
var north = V(0, 1, 0);
var fair = V();
var tail = V();
var mid = V();
var span2 = V();
var pin = V();
var end = V();
var rotation = new T78.Quaternion();
var q = new T78.Matrix4();
var Marina = class {
  constructor(parent, fast) {
    this.fast = fast;
    const zone = this.root = group(parent);
    this.quay();
    const afloat2 = group(zone);
    afloat2.userData.mobile = true;
    const steps2 = this.subdivisions = fast ? 3 : 7;
    const cord = new T78.CylinderGeometry(0.021, 0.021, 1, fast ? 3 : 5, 1, true);
    const ropes = this.tackle = new Crowd(cord, mat(12235158, 0.781), steps2 * this.lines.length);
    ropes.instanceMatrix.setUsage(T78.DynamicDrawUsage);
    ropes.name = "warps";
    afloat2.add(ropes);
    const layers = {
      coat: mat(16777215, 0.31, 0.24, { vertexColors: true }),
      parts: mat(16777215, 0.662, 0.174, { vertexColors: true }),
      glass: mat(16777215, 0.178, 0.515, { vertexColors: true }),
      light: this.lamps
    };
    for (const id of [0, 1, 2]) {
      const models3 = this.boats.filter((b) => b.type === id);
      const g = launch(id, fast);
      const sets = ["coat", "parts", "glass", "light"].map((name2) => {
        const set2 = new Crowd(g[name2], layers[name2], models3.length);
        set2.name = "berth." + id + "." + name2;
        set2.instanceMatrix.setUsage(T78.DynamicDrawUsage);
        for (let i = 0; i < models3.length; i++) {
          const b = models3[i];
          if (name2 === "coat") set2.setColorAt(i, new T78.Color(b.tint));
          else if (name2 === "parts") set2.setColorAt(i, new T78.Color([16775150, 16775665, 16774897, 16777215, 15988732][i % 5]));
        }
        set2.receiveShadow = true;
        afloat2.add(set2);
        return set2;
      });
      this.boatsByType.push({ models: models3, sets });
    }
    this.update(0, "morning", 0);
    for (const child of afloat2.children) if (child instanceof T78.InstancedMesh) {
      child.computeBoundingSphere();
      child.boundingSphere.radius += 2.36;
      child.onBeforeRender = () => this.shown = true;
    }
  }
  fast;
  root;
  boats = berths();
  lines = this.boats.flatMap(ties);
  boatsByType = [];
  tackle;
  lamps = unlit(8423568);
  marked = unlit(9863025);
  subdivisions;
  last = NaN;
  wave = NaN;
  shown = false;
  rope(r, i) {
    const n = this.subdivisions;
    fair.copy(r.lug).applyMatrix4(r.b.matrix);
    tail.copy(fair);
    const bend = sag(r, r.post.distanceTo(fair));
    for (let j = 0; j < n; j++) {
      const s = (j + 1) / n;
      end.copy(fair).lerp(r.post, s);
      end.y -= 4 * s * (1 - s) * bend;
      mid.copy(end).lerp(tail, 0.5);
      span2.copy(end).sub(tail);
      pin.set(1, span2.length() + 3e-3, 1);
      rotation.setFromUnitVectors(north, span2.normalize());
      this.tackle.setMatrixAt(n * i + j, q.compose(mid, rotation, pin));
      tail.copy(end);
    }
  }
  update(t2, key2, cloud) {
    const power = portLight(key2, cloud);
    this.lamps.color.setHex(11715534).lerp(new T78.Color(16773066), power).multiplyScalar(0.697 + 2.56 * power);
    this.marked.color.setHex(13156271).lerp(new T78.Color(16760690), power).multiplyScalar(0.71 + 2.973 * power);
    // Every boat and rope placed again is a lot for a harbour behind the hill: only while it's on screen.
    if (!this.shown && this.last === this.last || t2 === this.last && cloud === this.wave) return;
    this.shown = false;
    this.last = t2;
    this.wave = cloud;
    for (const { models: models3, sets } of this.boatsByType) {
      for (let i = 0; i < models3.length; i++) {
        const m = afloat(models3[i], t2, cloud);
        for (const set2 of sets) set2.setMatrixAt(i, m);
      }
      for (const set2 of sets) set2.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < this.lines.length; i++) this.rope(this.lines[i], i);
    this.tackle.instanceMatrix.needsUpdate = true;
  }
  quay() {
    const k = new Kit(this.root, this.fast, 223);
    k.materials.set("lantern", this.marked);
    this.marked.name = "lantern";
    this.marked.userData.live = true;
    k.solid(sandstone, 217, 5.3, 9, -105, 0.22, -679);
    for (const s of [-1, 1]) {
      k.solid(12037010, 217, 0.246, 2.4, -105, 2.961, -679 + s * 3.4);
      k.solid(slate, 217, 0.551, 0.32, -105, 3.251, -679 + s * 4.288);
    }
    for (let i = 0; i < 69; i++) {
      const x = -212 + i * 3.16;
      if (!this.fast) {
        k.solid(7827041, 0.035, 2.802, 0.31, x, 1.368, -674.56);
        const a = k.rng.range(2.95, 4.44);
        for (let j = 0; j < 2; j++) k.unit("stone", k.rng.pick([7369332, 6707281, 7827563, 6904917]), x, k.rng.range(0.26, 1.26), -684 - j * 1.86, a * 1.45, a, a * 1.11);
      }
      if (i % 4 === 0) {
        k.pole(steel, 0.113, 3.41, x, 4.75, -678);
        k.pole(slate, 0.341, 0.117, x, 6.497, -678);
        k.pole(chalk, 0.245, 0.478, x, 6.193, -678, "lantern");
      }
    }
    for (const [j, x] of piers.entries()) {
      const deck2 = decks[j];
      k.solid(slate, 5, 1.173, 117.5, x, 0.405, -615.17);
      k.solid(deck2, 4.937, 0.224, 117.618, x, 1.102, -615.17);
      k.solid(steel, 4.234, 0.225, 5.417, x, 2.099, -673.213, "steel", 0, 0, -0.344);
      for (const s of [-1, 1]) {
        k.solid(3950151, 0.345, 0.281, 117.76, x + s * 2.457, 1.091, -615.17);
        k.solid(steel, 0.118, 0.127, 116.496, x + s * 2.293, 1.247, -615.17);
        k.beam(steel, [x + 2 * s, 3.998, -675.53], [x + 2 * s, 2.21, -670.621], 0.079);
        for (let i = 0; i < 4; i++) {
          k.pole(steel, 0.04, 1.021, x + 2 * s, 3.47 - 0.59 * i, -675.5 + i * 1.64);
        }
        for (let i = 0; i < 10; i++) {
          const z = berthZ(i) - 5.5, u = x + s * 10.614;
          k.pole(4478052, 0.241, 3.817, x + s * 2.437, 0.638, z);
          k.pole(j % 2 ? chalk : signal, 0.264, 0.471, x + s * 2.437, 2.405, z);
          k.solid(slate, 16.292, 0.764, 1.174, u, 0.38, z);
          k.solid(deck2, 16.32, 0.261, 1.222, u, 0.886, z);
          for (const dir3 of [-1, 1]) k.solid(slate, 16.352, 0.15, 0.113, u, 0.888, z + dir3 * 0.589);
          k.pole(slate, 0.161, 1.829, x + s * 18.217, 0.413, z);
          if (!this.fast) {
            for (let d = 0; d < 8; d++) {
              const X3 = x + s * (3.23 + d * 2.101);
              k.solid(7690297, 0.043, 0.01, 1.06, X3, 1.019, z);
              k.pole(5132881, 0.179, 0.551, X3, 0.6, z + (d % 2 === 0 ? -0.717 : 0.717));
            }
          }
        }
      }
      if (!this.fast) for (let i = 0; i < 156; i++) k.solid(7887943, 4.378, 0.013, 0.042, x, 1.216, -673.62 + i * 0.75);
      for (let i = 0; i < 6; i++) {
        const z = -667.385 + i * 21.43;
        k.pole(3691107, 0.119, 3.623, x, 3.024, z);
        k.solid(steel, 2.034, 0.139, 0.413, x, 4.895, z);
        for (const s of [-1, 1]) {
          k.solid(chalk, 0.812, 0.139, 0.349, x + s * 0.594, 4.783, z, "lantern");
          k.solid(s === 1 ? 14800579 : blue, 0.527, 0.965, 0.774, x + 1.75 * s, 1.717, z - 0.632);
          k.solid(steel, 0.565, 0.088, 0.819, x + 1.75 * s, 2.24, z - 0.632);
        }
      }
      const end2 = -556.751;
      k.pole(slate, 0.228, 3.285, x, 2.819, end2);
      for (let i = 0; i < 4; i++) k.pole(i % 2 ? chalk : signal, 0.241, 0.522, x, 2.32 + i * 0.522, end2);
      k.pole(chalk, 0.317, 0.67, x, 4.517, end2, "lantern");
      k.pole(slate, 0.392, 0.122, x, 4.892, end2);
    }
    for (const { post } of this.lines) {
      const { x, y, z } = post;
      k.pole(steel, 0.071, 0.25, x, y - 0.113, z);
      k.solid(chalk, 0.119, 0.081, 0.353, x, y, z);
    }
    k.commit();
  }
};


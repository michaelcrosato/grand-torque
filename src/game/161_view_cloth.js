// src/view/cloth.ts
const T71=__webgpu;
const N14=__tsl;
var Cloth = class {
  t = N14.uniform(0);
  k;
  constructor(parent, fast) {
    const k = this.k = new Kit(parent, fast, 7281);
    k.shapes.set("sheet", new T71.PlaneGeometry(1, 1, 13, 7));
    for (const sign of [false, true]) {
      const geo = new T71.MeshStandardNodeMaterial({ side: T71.DoubleSide, roughness: 0.87 });
      const p = N14.positionLocal;
      const pinned = sign ? N14.uv().x : N14.oneMinus(N14.uv().y);
      const seed = N14.instanceIndex.toFloat().mul(7.137);
      const time = this.t.mul(sign ? 5.94 : 3.17).add(seed);
      const phase = time.sub(pinned.mul(sign ? 7.17 : 3.14));
      const bend = N14.sin(phase).mul(0.185).add(N14.sin(time.mul(1.541).add(p.x.mul(17))).mul(0.053));
      const sag2 = sign ? pinned.mul(-0.131).add(N14.cos(phase.mul(0.79)).mul(0.051)) : N14.abs(bend).mul(0.32);
      const wind2 = N14.vec3(N14.sin(phase).mul(0.036), sag2, bend);
      geo.positionNode = p.add(wind2.mul(pinned));
      if (sign) geo.map = fabric(256, 128, (g, w, h) => {
        g.fillStyle = "#fff";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#b4b6bc";
        g.fillRect(w * 0.72, 0, w * 0.09, h);
        g.fillRect(w * 0.88, 0, w * 0.042, h);
        g.translate(26, 56);
        g.transform(1, 0, -0.33, 1, 0, 0);
        g.fillStyle = "#787c87";
        for (let i = 0; i < 2; i++) g.fillRect(42 + i * 31, -21, i ? 11 : 24, 59);
      });
      k.materials.set(sign ? "flag" : "cloth", geo);
    }
  }
  flag(x, y, z, color5, w = 1.66, h = 0.945, yaw = 0.22) {
    const k = this.k;
    k.place(x, y, z, yaw);
    k.unit("sheet", color5, w * 0.501, 0, 0, w, h, w * 0.71, "flag");
  }
  laundry(matrix) {
    const k = this.k, r = k.rng;
    k.frame.copy(matrix);
    for (let j = 0; j < 8; j++) {
      const x = -3.82 + j * 1.06, h = r.range(0.61, 1.28);
      const tint2 = r.pick([16314340, 16044870, 9089208, 12311992, signal, chalk, blue]);
      k.unit("sheet", tint2, x, 5.684 - h * 0.48, 5.72, r.range(0.65, 0.96), h, h, "cloth");
    }
  }
  commit() {
    this.k.commit();
  }
  update(t2) {
    this.t.value = t2;
  }
};


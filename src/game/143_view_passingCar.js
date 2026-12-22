// src/view/passingCar.ts
var PassingCar = class {
  shell;
  channels = [];
  constructor(car2, shader, traffic = false) {
    const v = new Patch(), d = cars_default[car2.e.model], paint2 = new T60.Color(car2.e.look.paint);
    const pane = new T60.Color(2311002), dark3 = new T60.Color(1381915), rim3 = new T60.Color(6842988);
    const [cowl, a, b, deck2] = d.glass, hw = d.width / 2, body = d.body;
    const tail2 = body[0][0], nose = body.at(-1)[0];
    const span5 = (u, w, col, k = -1) => {
      for (let j = 1; j < u.length; j++) v.plane([u[j - 1], u[j], w[j], w[j - 1]], col, k);
    };
    const ring6 = ([x, width, h, hip]) => {
      const w = hw * width;
      return [
        [x, 0.153, -0.937 * w],
        [x, hip - 0.057, -w],
        [x, hip, -w * 0.86],
        [x, h, -w * 0.61],
        [x, h, w * 0.61],
        [x, hip, 0.86 * w],
        [x, hip - 0.057, w],
        [x, 0.153, 0.937 * w],
        [x, 0.153, -0.937 * w]
      ];
    };
    for (let i = 1; i < body.length; i++) span5(ring6(body[i - 1]), ring6(body[i]), paint2);
    for (const row2 of [body[0], body.at(-1)]) {
      const [x, q2, y] = row2;
      v.plane([[x, 0.15, -q2 * hw], [x, 0.15, q2 * hw], [x, y, q2 * hw], [x, y, -q2 * hw]], paint2, -1);
    }
    const slides = [deck2, lerp(deck2, b, 0.65), b, lerp(b, a, 0.48), a, lerp(a, cowl, 0.57), cowl];
    const edge3 = (x, t2) => [x, smoothLookup(body, x, 3) - 0.065, t2 * hw * smoothLookup(body, x, 1) * 0.946];
    for (let j = 1; j < slides.length; j++) {
      const x = slides[j - 1], y = slides[j];
      const cap = (z) => [-1, 0, 1].map((k) => car2.roof(z, k));
      const window2 = x >= a || y <= b;
      span5(cap(x), cap(y), window2 ? pane : paint2, window2 ? -1.4 : -1);
      for (const s of [-1, 1]) {
        const solid = y <= b && x === deck2;
        v.plane([edge3(x, s), car2.roof(x, s), car2.roof(y, s), edge3(y, s)], solid ? paint2 : pane, solid ? -1 : -1.4);
      }
    }
    for (const side2 of [-1, 1]) {
      for (const x of d.axles) {
        const z = (d.track + d.tyreWidth) * 0.5 * side2, r = d.radius;
        const at3 = (i, width, k = 1) => [x + Math.cos(i * TAU / 12) * r * k, r * (1 + k * Math.sin(i * TAU / 12)), width];
        for (let i = 0; i < 12; i++) {
          const lo = at3(i, z), hi = at3(i + 1, z), u = at3(i, z, 0.65), w = at3(i + 1, z, 0.65);
          v.plane([lo, hi, at3(i + 1, z - side2 * d.tyreWidth), at3(i, z - side2 * d.tyreWidth)], dark3, -1);
          v.plane([lo, hi, w, u], dark3, -1);
          v.indices([0, 1, 2]);
          for (const q2 of [u, w, at3(0, z, 0)]) v.point(...q2, rim3, -1);
        }
      }
      const model2 = lights[car2.e.model];
      for (const front of [true, false]) {
        const [z, y] = front ? model2.front : model2.rear;
        const x = front ? nose + 0.018 : tail2 - 0.018, w = front ? 0.167 : model2.rear[2], h = front ? 0.064 : 0.072;
        const lamp = front ? car2.m.white : car2.m.brake;
        this.channels.push({ first: v.ink.length / 4, colour: lamp.color });
        v.plane([[x, y - h, z * side2 - w], [x, y + h, z * side2 - w], [x, y + h, z * side2 + w], [x, y - h, z * side2 + w]], lamp.color, -2);
      }
    }
    if (traffic) {
      // A plate, grille and diffuser keep traffic readable in the low-cost
      // rear view. They share the silhouette's single geometry and material.
      const fascia = (x, bottom, top, half, colour) => v.plane([
        [x, bottom, -half], [x, bottom, half], [x, top, half], [x, top, -half]
      ], colour, -1);
      const tw = hw * body[0][1], fw = hw * body.at(-1)[1];
      fascia(tail2 - .008, .151, .278, tw * .96, dark3);
      fascia(tail2 - .011, .327, .539, .284, pane);
      fascia(tail2 - .015, .361, .49, .224, new T60.Color(0xb3bdba));
      fascia(tail2 - .016, .409, .448, .157, dark3);
      fascia(nose + .013, .182, .441, fw * .82, dark3);
      fascia(nose + .015, .25, .363, .194, rim3);
      for (const sign of [-1,1]) {
        const z = sign * hw * .989;
        v.plane([[a, body[1][2] * .68, z], [b, body[1][2] * .68, z],
          [b, body[1][2] * .48, z], [a, body[1][2] * .48, z]], rim3, -1);
      }
    }
    const geo = v.geometry();
    geo.translate(car2.offset, 0, 0);
    this.shell = new T60.Mesh(geo, shader.clone());
  }
  pose(car2) {
    this.shell.position.copy(car2.root.position);
    this.shell.quaternion.copy(car2.root.quaternion);
    const a = this.shell.geometry.attributes.dye;
    for (const { first, colour } of this.channels) {
      for (let k = first; k < first + 4; k++) a.setXYZ(k, colour.r, colour.g, colour.b);
    }
    a.needsUpdate = true;
  }
  dispose() {
    this.shell.removeFromParent();
    this.shell.geometry.dispose();
    this.shell.material.dispose();
  }
};


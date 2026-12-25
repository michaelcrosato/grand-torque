// src/view/broadcast.ts
const T95=__webgpu;
var seatMark = ["●", "◆", "▲", "■"];
var label = (n) => seatMark[n] + "  P" + (n + 1);
var centre2 = V(-3, 6, 3);
var Broadcast = class {
  constructor(v) {
    this.v = v;
    const cam = this.cam;
    cam.position.copy(centre2).add(V(0, 156, 0));
    v.cars.forEach((car2, i) => {
      const e2 = car2.e, n = e2.seat;
      const g = group(car2.body);
      this.portraits.push(g);
      const m = unlit(16777215, { map: fabric(176, 176, (ctx, x, y) => {
        ctx.fillStyle = n < 0 ? "#1e2932" : e2.color;
        ctx.fillRect(0, 0, x, y);
        ctx.fillStyle = n < 0 ? "#b9c2c7" : "white";
        ctx.beginPath();
        ctx.roundRect(5, 5, x - 10, y - 10, 28);
        ctx.fill();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = n < 0 ? "900 111px Arial" : "900 157px Arial";
        ctx.fillStyle = "#12171a";
        ctx.fillText(String(e2.look.number), x / 2, y * 0.56, x * 0.904);
      }) });
      const h = car2.e.model === "leto" ? 1.49 : 1.53;
      const plate3 = mesh(g, new T95.PlaneGeometry(1.235, 1.21), m, -0.261, h + 9e-3, 0, false);
      plate3.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    });
    const shadow = v.light.light.shadow.camera;
    Object.assign(shadow, { left: -97, right: 97, top: 97, bottom: -97 });
    shadow.updateProjectionMatrix();
  }
  v;
  get cam() {
    return this.v.overhead;
  }
  north = false;
  portraits = [];
  draw(w, f, t2, pads) {
    const { cam, v } = this;
    const poses = v.sync(w, f, t2);
    const a = v.aspect, portrait2 = this.north = a < 1;
    const occupiedW = portrait2 ? 83 : 155, occupiedH = portrait2 ? 155 : 82;
    const spaceW = pads ? 0.919 : 0.954;
    const spaceH = pads ? portrait2 ? 0.612 : 0.648 : portrait2 ? 0.792 : 0.805;
    const width = Math.max(occupiedW / spaceW, occupiedH / spaceH * a), height3 = width / a;
    cam.left = -width * 0.5;
    cam.right = -cam.left;
    cam.top = height3 * 0.5;
    cam.bottom = -cam.top;
    cam.up.set(portrait2 ? 1 : 0, 0, portrait2 ? 0 : -1);
    cam.lookAt(centre2);
    cam.updateProjectionMatrix();
    v.light.update(w.weather.cloud, w.weather.rain, centre2, false, w.time);
    v.beams.clear();
    v.fx.draw(w, cam, 0);
    v.light.fog.density = 244e-6;
    v.r.render(v.scene, cam);
    return poses;
  }
  hud(w, hud, poses, count2, pads) {
    const q2 = hud.draw, g = q2.g, width = innerWidth, height3 = innerHeight;
    const dpr = devicePixelRatio, portrait2 = this.north;
    const scale2 = Math.min(width / (portrait2 ? 624 : 1152), height3 / (portrait2 ? 1002 : 691));
    const W = width / scale2, H = height3 / scale2, mid2 = W / 2;
    g.save();
    g.scale(dpr * scale2, dpr * scale2);
    const lower2 = pads ? (clamp(height3 * 0.095, 48, 104) + 4 + hud.deckEdge) / scale2 : Math.max(16, hud.room.y / scale2 + 4);
    q2.least = 9.8 * dpr;
    const y = Math.max(lower2, (hud.stripBottom + 2) / scale2);
    const humans = w.cars.slice(0, 2);
    for (let i = 0; i < 2; i++) {
      const c = humans[i], a = c.timing;
      const ci = c.entry.color;
      const rw = portrait2 ? W * 0.455 : Math.min(407, W * 0.326), rh = portrait2 ? 73 : pads ? 52 : 62;
      const x = i ? W - 17 - rw : 17;
      q2.block(x, y, rw, rh, "#091118e5", 5);
      q2.block(x, y, 7, rh, ci, 1);
      q2.text(label(i), x + 18, y + rh * 0.475, 26, ci, "left", 850);
      q2.text(a.rank + " / " + w.order.length, x + 104, y + rh * 0.49, 31, paper, "left", 800, true, 86, true);
      q2.text(t("hud.lapcount", { now: Math.min(w.spec.laps, a.lap + 1), max: w.spec.laps }), x + rw - 13, y + rh * 0.5, 24, paper, "right", 700, false, rw - 209);
      const yy = H - lower2 - (portrait2 ? 57 : 50);
      q2.block(x, yy, rw, 51, "#071520e6", 4);
      q2.block(x, yy, 6, 51, ci, 1);
      const speed = count2 < 0 ? localName(hud.input.owner(i)) : a.finish >= 0 ? t("hud.over") : t("hud.speedguide", { speed: Math.round(c.speed * 3.6) });
      const hold = c.reset > 0;
      const labelRight = hold ? t("hud.resetting") : a.wrong > 0.8 ? t("hud.wrong") : c.shield > 0 ? protectedLabel(c, true) : t("hud.gear") + " " + (c.gear < 0 ? "R" : c.gear);
      // Before the start there's only who drives with what.
      const beside2 = count2 < 0 ? 0 : Math.min(rw * 0.42, q2.across(labelRight, 22));
      q2.text(speed, x + 21, yy + 26, 26, paper, "left", 750, false, rw - 37 - (beside2 && beside2 + 10));
      if (beside2) q2.text(labelRight, x + rw - 16, yy + 26, 22, c.shield > 0 ? green : muted, "right", 600, false, beside2);
      if (hold) q2.block(x, yy + 48, rw * clamp(c.reset / holdReset), 4, amber2, 1);
    }
    const edge3 = y;
    const marks2 = poses.map((p, i) => {
      const clip = V(p.x, p.y + 1.52, p.z).project(this.cam);
      return { x: (clip.x * 0.5 + 0.5) * W, y: (0.5 - 0.5 * clip.y) * H, theta: p.yaw - (portrait2 ? Math.PI / 2 : 0), i };
    });
    const radius2 = clamp(W / (this.cam.right - this.cam.left) * 1.56, 8.5, 18);
    const plates = [];
    for (let i = marks2.length - 1; i >= 0; i--) {
      const c = w.cars[i];
      if (!c.active) continue;
      const { x, y: y2, theta } = marks2[i], ai2 = i > 1, r = ai2 ? radius2 * 0.78 : radius2;
      g.save();
      g.translate(x, y2);
      g.rotate(theta);
      g.strokeStyle = "#09151b";
      g.fillStyle = ai2 ? "#fff4c9" : c.entry.color;
      g.lineWidth = 2.53;
      g.beginPath();
      g.moveTo(r + 14, 0);
      g.lineTo(r + 2, -7);
      g.lineTo(r + 4, 0);
      g.lineTo(r + 2, 7);
      g.closePath();
      g.stroke();
      g.fill();
      g.restore();
      if (ai2) continue;
      q2.arc(x, y2, r, 0, TAU, "#06111ce6", 5.1);
      q2.arc(x, y2, r, 0, TAU, c.entry.color, 3.05);
      let bx = x, by = y2, cost = Infinity;
      for (let k = 0; k < 12; k++) {
        const a = k * TAU / 12;
        const px2 = x + Math.cos(a) * (r + 51), py = y2 + Math.sin(a) * (r + 28);
        let score = Math.abs(px2 - W / 2) * 3e-3 + Math.abs(py - H / 2) * 2e-3;
        if (px2 < 42 || px2 > W - 42 || py < edge3 + 92 || py > H - lower2 - 72) score += 300;
        for (const m of marks2) {
          if (m.i === i) continue;
          const dx2 = Math.max(0, Math.abs(px2 - m.x) - 34), dy2 = Math.max(0, Math.abs(py - m.y) - 15);
          score += Math.max(0, 24 - Math.hypot(dx2, dy2)) * 8;
        }
        for (const m of plates) if (Math.abs(m.x - px2) < 75 && Math.abs(m.y - py) < 33) score += 230;
        score += Math.abs(Math.cos(a)) * 0.6 + Math.max(0, Math.cos(a - theta)) * 0.9;
        if (score < cost) {
          cost = score;
          bx = px2;
          by = py;
        }
      }
      plates.push({ x: bx, y: by });
      const len = Math.hypot(bx - x, by - y2);
      g.beginPath();
      g.moveTo(x + (bx - x) * r / len, y2 + (by - y2) * r / len);
      g.lineTo(bx, by);
      g.strokeStyle = "#081525";
      g.lineWidth = 4.3;
      g.stroke();
      g.strokeStyle = c.entry.color;
      g.lineWidth = 2;
      g.stroke();
      q2.block(bx - 34, by - 14, 68, 28, "#071523ee", 4);
      q2.text(label(i), bx, by + 1, 20, paper, "center", 800);
    }
    if (w.spec.rule === "team") {
      const s = teamScore(w);
      const bg = portrait2 ? y + 99 : y + (pads ? 26 : 31);
      q2.block(mid2 - 127, bg - 20, 254, 39, "#0b1422e4");
      q2.text(t("hud.team", { human: s.humans, ai: s.rivals }), mid2, bg, 23, "#e7f1ed", "center", 700, false, 231);
    }
    if (w.grace >= 0) {
      const ry = portrait2 ? H - lower2 - 93 : H - lower2 - 42;
      q2.block(mid2 - 126, ry - 19, 252, 37, "#122531dc");
      q2.text(t("hud.grace", { seconds: Math.ceil(w.grace - w.time) }), mid2, ry, 21, amber2, "center", 700, false, 235);
    }
    const orX = mid2, orY = portrait2 ? H - lower2 - 91 : H - lower2 - 29;
    if (w.grace < 0) {
      const rot2 = portrait2 ? -Math.PI / 2 : 0;
      g.save();
      g.translate(orX, orY);
      g.rotate(rot2);
      q2.arc(0, 0, 21, 0, TAU, "#0c1c25e9", 12);
      for (let i = 0; i < 4; i++) {
        q2.block(-1.5, -26, 3, 8, "#f0e4c9", 0);
        g.rotate(Math.PI / 2);
      }
      g.fillStyle = "#101c24";
      g.beginPath();
      g.arc(0, 0, 16, 0, TAU);
      g.fill();
      g.fillStyle = "#ff5328";
      g.beginPath();
      g.moveTo(0, -23);
      g.lineTo(7, -1);
      g.lineTo(-7, -1);
      g.closePath();
      g.fill();
      g.fillStyle = paper;
      g.beginPath();
      g.moveTo(0, 12);
      g.lineTo(7, -1);
      g.lineTo(-7, -1);
      g.closePath();
      g.fill();
      g.restore();
    }
    if (count2 < 0 && count2 >= -3) {
      q2.block(mid2 - 83, H * 0.46 - 27, 166, 54, "#0a1422db", 12);
      for (let i = 0; i < 3; i++) {
        const x = mid2 + (i - 1) * 51;
        g.fillStyle = count2 >= i - 3 ? "#ff3e14" : "#542329";
        g.beginPath();
        g.arc(x, H * 0.46, 17, 0, TAU);
        g.fill();
        q2.arc(x, H * 0.46, 17, 0, TAU, "#fca085", 2);
      }
    } else if (count2 >= 0 && count2 < 0.63) {
      const go = t("hud.go"), wide = q2.across(go, 41, 800) + 36;
      q2.block(mid2 - wide / 2, H * 0.46 - 27, wide, 54, "#0a1422db", 12);
      q2.text(go, mid2, H * 0.461, 41, green, "center", 800);
    }
    g.restore();
  }
  dispose() {
    for (const g of this.portraits) destroy(g);
    const shadow = this.v.light.light.shadow.camera;
    Object.assign(shadow, { left: -45, right: 45, top: 45, bottom: -45 });
    shadow.updateProjectionMatrix();
  }
};


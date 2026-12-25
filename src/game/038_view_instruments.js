// src/view/instruments.ts
var paper = "#fffef6";
var muted = "#d4dfe5";
var dark = "#071016c7";
var hot = "#ff5033";
var green = "#71eacf";
var amber2 = "#ffd579";
var typeface = 'Arial, "Noto Sans", sans-serif';
var numbers = '"Liberation Sans Narrow","Arial Narrow",Arial,sans-serif';
function driverName(c) {
  return (c.entry.driver >= 0 ? window.L.proper(c.entry.name) : c.entry.name) || (c.entry.seat > 0 ? t("hud.p1", { seat: c.entry.seat + 1 }) : t("hud.you"));
}
function protectedLabel(c, brief = false) {
  const penalty = c.timing.penalty;
  if (!penalty) return t("hud.protected");
  return brief ? t("race.penalty", { n: penalty }) : t("hud.protected") + "   ·   " + t("race.penalty", { n: penalty });
}
/** A line of words as it was last drawn, and a picture of it once it has stayed the same for a moment. */
var Caption = class {
  same = 0;
  told = [];
  /** The size these words are written at. */
  size = 0;
  canvas = null;
  left = 0;
  top = 0;
  /** Whether these are the words, and the place and the look, of the last time. */
  is(...now) {
    const { told } = this;
    let same = true;
    for (let i = 0; i < now.length; i++) if (told[i] !== now[i]) same = false;
    this.told = now;
    this.same = same ? this.same + 1 : 0;
    return same;
  }
};
var Dial = class {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext("2d");
  }
  canvas;
  g;
  reserved;
  W = 1440;
  H = 810;
  tall = false;
  wide = false;
  color = hot;
  compact = false;
  /** High contrast: plates that don't fade out, and one under what has none. */
  solid = false;
  /** The smallest words, in the measure of the instruments: about ten pixels of the page. */
  least = 0;
  /** How wide words are at a size of 100, and where a line of them is broken in two. */
  widths = /* @__PURE__ */ new Map();
  breaks = /* @__PURE__ */ new Map();
  across(label2, size4, weight = 600, numeric2 = false, italic = false) {
    const key2 = weight + (numeric2 ? "n" : "t") + (italic ? "i" : "") + label2;
    let v = this.widths.get(key2);
    if (v === void 0) {
      if (this.widths.size > 400) this.widths.clear();
      const { g } = this;
      g.save();
      this.face(g, 100, "left", weight, numeric2, italic);
      this.widths.set(key2, v = g.measureText(String(label2)).width / 100);
      g.restore();
    }
    return v * size4;
  }
  /** The words as one line, or as two where one would have to be squeezed. `like` decides: the same words with their longest number. */
  fold(label2, size4, weight, max11, like = label2) {
    if (!(this.across(like, size4, weight) > max11 * 1.14)) return [label2];
    let two = this.breaks.get(label2);
    if (!two) {
      const parts = VRPen.pieces(label2, () => false);
      let least = Infinity;
      two = [label2];
      for (let i = 1; i < parts.length; i++) {
        const a = parts.slice(0, i).join("").trim(), b = parts.slice(i).join("").trim();
        // Not before the kana that end a Japanese word, if it can be helped.
        const most = Math.max(this.across(a, 1, weight), this.across(b, 1, weight)) * (/^[ぁ-ゟ]/.test(b) ? 1.4 : 1);
        // A number stays with what it counts.
        if (!a || !b || /^\s+$/.test(parts[i]) || /\d$/.test(a) || most >= least) continue;
        least = most;
        two = [a, b];
      }
      if (this.breaks.size > 60) this.breaks.clear();
      this.breaks.set(label2, two);
    }
    return two;
  }
  /** What fold() made of them, around the height of one line. */
  lines(lines2, x, y, size4, color5, align, weight, max11) {
    if (lines2.length === 1) return this.text(lines2[0], x, y, size4, color5, align, weight, false, max11);
    const small = size4 * 0.9;
    lines2.forEach((s, i) => this.text(s, x, y + (i - 0.5) * small * 1.1, small, color5, align, weight, false, max11));
  }
  words(label2, x, y, size4, color5, align, weight, max11) {
    this.lines(this.fold(label2, size4, weight, max11), x, y, size4, color5, align, weight, max11);
  }
  begin(r, compact = false, large = false, strip2 = 0) {
    const g = this.g;
    if (this.reserved) this.reserved.length = 0;
    g.save();
    g.translate(r.x, r.y);
    g.beginPath();
    g.rect(0, 0, r.w, r.h);
    g.clip();
    const aspect = r.w / r.h;
    this.tall = compact ? aspect < 0.93 : aspect <= 1;
    this.wide = aspect > 2.25;
    this.compact = compact;
    const zoom = large ? 1.112 : 1, height3 = (this.tall ? 920 : compact ? 461 : 810) / zoom;
    const free = compact ? 12 : 23;
    const scale2 = Math.min(zoom * r.w / (this.tall ? 640 : compact ? 770 : 1120), r.h / height3, (r.h - strip2) / (height3 - free));
    const inset = Math.max(0, strip2 - free * scale2);
    if (strip2) this.reserve(0, 0, r.w, strip2);
    g.translate(0, inset);
    g.scale(scale2, scale2);
    this.W = r.w / scale2;
    this.H = (r.h - inset) / scale2;
    this.least = 9.8 * devicePixelRatio;
    g.direction = dir;
  }
  end() {
    this.g.restore();
  }
  /** Most words stay the same for seconds, and their soft shadows take long to draw: a picture of them does it. */
  captions = [];
  nth = 0;
  text(label2, x, y, size4, color5 = paper, align = "left", weight = 600, numeric2 = false, max11 = 1e3, italic = false) {
    const { g } = this, { a, b, c, d, e: e2, f } = g.getTransform();
    // On a phone the smallest words grow as far as their place allows, by a third at most.
    if (size4 * a < this.least) size4 = Math.max(size4, Math.min(this.least / a, size4 * 1.34, size4 * max11 / this.across(label2, size4, weight, numeric2, italic)));
    if (this.nth >= 90 || b || c || g.globalAlpha !== 1) return this.write(g, label2, x, y, size4, color5, align, weight, numeric2, max11, italic);
    const one = this.captions[this.nth++] ??= new Caption();
    if (!one.is(label2, x, y, size4, color5, align, weight, numeric2, max11, italic, dir, a, d, e2, f) || one.same < 3) return this.write(g, label2, x, y, size4, color5, align, weight, numeric2, max11, italic);
    if (one.same === 3) {
      const canvas = one.canvas ??= document.createElement("canvas"), g2 = canvas.getContext("2d");
      this.face(g2, size4, align, weight, numeric2, italic);
      const box12 = g2.measureText(String(label2)), room = 12;
      const across = (v) => e2 + a * (x + v), down = (v) => f + d * (y + v);
      one.left = Math.floor(across(-box12.actualBoundingBoxLeft)) - room;
      one.top = Math.floor(down(-box12.actualBoundingBoxAscent)) - room;
      const wide = Math.ceil(across(box12.actualBoundingBoxRight)) + room - one.left, high = Math.ceil(down(box12.actualBoundingBoxDescent)) + room - one.top;
      if (!(wide > 0 && high > 0 && wide * high < 6e5)) {
        one.same = 0;
        return this.write(g, label2, x, y, size4, color5, align, weight, numeric2, max11, italic);
      }
      canvas.width = wide;
      canvas.height = high;
      g2.setTransform(1, 0, 0, 1, 0, 0);
      g2.clearRect(0, 0, wide, high);
      g2.setTransform(a, 0, 0, d, e2 - one.left, f - one.top);
      this.write(g2, label2, x, y, size4, color5, align, weight, numeric2, max11, italic);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(one.canvas, one.left, one.top);
    g.setTransform(a, 0, 0, d, e2, f);
  }
  face(g, size4, align, weight, numeric2, italic) {
    g.direction = numeric2 ? "ltr" : dir;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.font = (italic && !window.L.joined ? "italic " : "") + weight + " " + size4 + "px " + (numeric2 ? numbers : typeface);
  }
  write(g, label2, x, y, size4, color5, align, weight, numeric2, max11, italic) {
    g.save();
    g.fillStyle = color5;
    this.face(g, size4, align, weight, numeric2, italic);
    g.shadowBlur = 3.5;
    g.shadowOffsetY = 1.3;
    g.shadowColor = "#0009";
    g.fillText(String(label2), x, y, max11);
    g.restore();
  }
  // Name tags and the HUD share one surface. Use each panel's actual
  // canvas transform to reserve its extent across aspect ratios and DPR.
  reserve(x, y, w, h) {
    if (!this.reserved || w <= 0 || h <= 0) return;
    const m = this.g.getTransform();
    this.reserved.push({ x: m.a * x + m.e, y: m.d * y + m.f, w: w * m.a, h: h * m.d });
  }
  block(x, y, w, h, bg = dark, r = 4) {
    this.reserve(x, y, w, h);
    const g = this.g;
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(x, y, w, h, Math.min(r, Math.abs(h / 2), Math.abs(w / 2)));
    g.fill();
  }
  band(x, y, w, h, right2 = false) {
    if (this.solid) return this.block(x, y, w, h, "#071117eb", 0);
    this.reserve(x, y, w, h);
    const g = this.g, grad = g.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(right2 ? 1 : 0, "#071117df");
    grad.addColorStop(right2 ? 0.175 : 0.825, "#071117a8");
    grad.addColorStop(right2 ? 0 : 1, "#07111700");
    g.fillStyle = grad;
    g.fillRect(x, y, w, h);
  }
  arc(x, y, r, start2, end2, color5, width) {
    const g = this.g;
    g.strokeStyle = color5;
    g.lineWidth = width;
    g.beginPath();
    g.arc(x, y, r, start2, end2);
    g.stroke();
  }
  /** The course on the map: the same all race, so it's a picture. */
  maps = [];
  course(track, width, h) {
    const { a, d, e: e2, f: f2 } = this.g.getTransform();
    let map = this.maps.find((m) => m.track === track && m.width === width && m.h === h && m.a === a && m.d === d && m.e2 === e2 && m.f2 === f2);
    if (map) return map;
    const { points } = track, indices = [];
    let xmin = Infinity, xmax = -Infinity, zmin = Infinity, zmax = -Infinity;
    for (let i = 0; i < points.length; i += 7) {
      const p = points[i];
      xmin = Math.min(xmin, p.x);
      xmax = Math.max(xmax, p.x);
      zmin = Math.min(zmin, p.z);
      zmax = Math.max(zmax, p.z);
      indices.push(i);
    }
    const ux = (xmin + xmax) / 2, uz = (zmin + zmax) / 2, f = Math.min(width / (xmax - xmin), h / (zmax - zmin));
    const X3 = (x2) => (x2 - ux) * f, Z3 = (z) => (z - uz) * f;
    // As large as the course, its line and its start, on whole pixels of the instruments.
    const wide = (xmax - xmin) * f / 2 + 14, high = (zmax - zmin) * f / 2 + 14;
    const left2 = Math.floor(e2 - wide * a), top3 = Math.floor(f2 - high * d), canvas = document.createElement("canvas"), g = canvas.getContext("2d");
    canvas.width = Math.max(1, Math.ceil(e2 + wide * a) - left2);
    canvas.height = Math.max(1, Math.ceil(f2 + high * d) - top3);
    g.setTransform(a, 0, 0, d, e2 - left2, f2 - top3);
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    for (const i of indices) g.lineTo(X3(points[i].x), Z3(points[i].z));
    g.closePath();
    g.strokeStyle = "#091017d8";
    g.lineWidth = 10;
    g.stroke();
    g.strokeStyle = "#fafaf4df";
    g.lineWidth = 4.7;
    g.stroke();
    if (track.id !== "yard") {
      g.strokeStyle = "#b2c4c6";
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(X3(-160), Z3(0));
      g.lineTo(X3(-98), Z3(25));
      g.lineTo(X3(88), Z3(25));
      g.lineTo(X3(155), Z3(0));
      g.stroke();
    }
    g.fillStyle = "#111826";
    g.fillRect(X3(0) - 4, Z3(points[0].z) - 8, 8, 16);
    for (let i = 0; i < 8; i++) if (i % 2 === Math.floor(i / 2) % 2) {
      g.fillStyle = "#ffffff";
      g.fillRect(X3(0) - 4 + i % 2 * 4, Z3(points[0].z) - 8 + Math.floor(i / 2) * 4, 4, 4);
    }
    map = { track, width, h, a, d, e2, f2, canvas, left: left2, top: top3, X: X3, Z: Z3 };
    // One for each player who shares the screen.
    if (this.maps.push(map) > 4) this.maps.shift();
    return map;
  }
  minimap(track, c, cars3, x, y, width, h) {
    const g = this.g;
    g.save();
    g.translate(x, y);
    const { canvas, left: left2, top: top3, a, d, e2, f2, X: X3, Z: Z3 } = this.course(track, width, h);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(canvas, left2, top3);
    g.setTransform(a, 0, 0, d, e2, f2);
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const v of cars3) if (v !== c && v.active) {
      g.beginPath();
      g.arc(X3(v.x), Z3(v.z), 5.2, 0, TAU);
      g.fillStyle = v.timing.rank === 1 ? amber2 : v.ghost ? v.entry.color : muted;
      g.fill();
      g.strokeStyle = "#101820";
      g.lineWidth = 1.7;
      g.stroke();
    }
    g.translate(X3(c.x), Z3(c.z));
    g.rotate(c.yaw);
    g.beginPath();
    g.moveTo(13, 0);
    g.lineTo(-9, 8);
    g.lineTo(-6, 0);
    g.lineTo(-9, -8);
    g.closePath();
    g.fillStyle = this.color;
    g.fill();
    g.strokeStyle = paper;
    g.lineWidth = 2.2;
    g.stroke();
    g.restore();
  }
  distance(w, c, x, y, peers, minimal) {
    const credit = Math.max(0, c.timing.credit);
    const value = (distance4) => t("hud.progress", { distance: distance4 });
    const color5 = c.entry.color;
    this.block(x, y, 192, 64);
    this.block(x, y, 5, 64, color5, 0);
    this.text(value(Math.floor(credit)), x + 17, y + 29, 40, paper, "left", 800, true, 160, true);
    this.block(x + 16, y + 53, 160, 4, "#7f929a99", 0);
    this.block(x + 16, y + 53, 160 * clamp(credit / w.track.L), 4, color5, 0);
    if (minimal) return;
    peers.forEach((v, i) => {
      const yy = y + 69 + i * 35;
      this.band(x, yy, 252, 33);
      this.block(x, yy, 5, 33, v.color, 0);
      this.text(v.name, x + 15, yy + 17, 19, paper, "left", 600, false, 112);
      const readout = v.finished ? t("hud.over") : v.distance < 0 ? "—" : value(v.distance);
      this.text(readout, x + 210, yy + 17, 21, v.finished ? green : muted, "right", 700, !v.finished, 76);
    });
  }
  position(w, c, x, y, full, touch = false) {
    const a = c.timing, rank3 = a.rank, field2 = w.order;
    this.block(x, y, 139, 60);
    this.block(x, y, 5, 60, this.color, 0);
    this.text(rank3, x + 47, y + 32, 53, paper, "center", 800, true, 54, true);
    this.text("/ " + field2.length, x + 83, y + 33, 30, muted, "left", 600, true, 54);
    if (w.spec.online && w.spec.rule === "team") return this.contributions(w, c, x, y, full, touch);
    if (!full) return;
    const start2 = clamp(rank3 - 2, 0, Math.max(0, field2.length - 3));
    field2.slice(start2, start2 + 3).forEach((v, i) => {
      const yy = y + 67 + i * 35;
      this.band(x, yy, 272, 33);
      if (v === c) this.block(x, yy, 4, 33, this.color, 0);
      this.text(start2 + i + 1, x + 21, yy + 17, 23, v === c ? this.color : paper, "center", 700, true);
      this.text(driverName(v), x + 44, yy + 17, 20, v === c ? paper : muted, "left", v === c ? 700 : 500, false, 115);
      if (v !== c) {
        this.text(this.gap(w, c, v), x + 235, yy + 18, 22, muted, "right", 600, true, 71);
      } else this.text(window.L.proper(v.data.name), x + 232, yy + 17, 16, muted, "right", 600, false, 78);
    });
  }
  gap(w, c, v) {
    const seconds = interval(w, c, v);
    const delta = Number.isFinite(seconds) ? seconds : c.timing.credit - v.timing.credit;
    const sign = delta > 0 ? "+" : delta < 0 ? "−" : "";
    const amount = Math.abs(delta);
    return sign + (Number.isFinite(seconds) ? amount.toFixed(amount >= 1e3 ? 0 : 2) : t("race.distance", { metres: Math.round(amount) }));
  }
  // Co-op ends on the hub's card. Keep the contributions on the live
  // standings, including zero for every car that has yet to finish.
  contributions(w, c, x, y, full, touch) {
    const team = teamScore(w), entries = w.order;
    const score = t("hud.team", { human: team.humans, ai: team.rivals }), title2 = t("local.points");
    if (this.tall) {
      const width2 = Math.min(294, this.W - 2 * x - 299), col = width2 / 2;
      this.block(x + 141, y, width2 - 141, 60, dark, 3);
      this.text(title2, x + (width2 + 141) / 2, y + 32, 19, paper, "center", 600, false, width2 - 153);
      this.block(x, y + 63, width2, 26, dark, 2);
      this.text(score, x + width2 / 2, y + 77, 18, paper, "center", 700, false, width2 - 14);
      const rows2 = [0, 0];
      entries.forEach((v, i) => {
        const ai2 = Number(v.entry.seat < 0), tx = x + ai2 * col, yy = y + 91 + 24 * rows2[ai2]++;
        this.block(tx, yy, col - 1, 23, v === c ? "#11605cec" : "#06111fcd", 1);
        this.block(tx, yy, 3, 23, ai2 ? amber2 : v.entry.color, 0);
        this.text(driverName(v), tx + 8, yy + 12, 17, v === c ? paper : muted, "left", v === c ? 700 : 500, false, col - 39);
        this.text("+" + team.points[i], tx + col - 5, yy + 12, 19, ai2 ? amber2 : green, "right", 700, true, 24);
      });
      return;
    }
    const width = Math.min(full ? 304 : 243, this.W * 0.296 - x);
    const pitch2 = touch && innerHeight <= 410 ? innerHeight < 349 ? 21 : 24 : 29;
    this.block(x, y + 65, width, 30, "#07141fea", 2);
    this.text(score, x + 10, y + 81, 19, paper, "left", 650, false, width - 88);
    this.text(title2, x + width - 9, y + 81, 17, muted, "right", 600, false, 67);
    entries.forEach((v, i) => {
      const yy = y + 97 + i * pitch2, center = yy + Math.ceil(pitch2 * 0.5), ai2 = v.entry.seat < 0, tone = ai2 ? amber2 : green;
      this.block(x, yy, width, pitch2 - 1, v === c ? "#11605cef" : "#07111dca", 1);
      if (ai2) {
        this.block(x, yy, 4, pitch2 * 0.4, amber2, 0);
        this.block(x, yy + pitch2 * 0.6, 4, pitch2 * 0.4 - 1, amber2, 0);
      } else this.block(x, yy, 4, pitch2 - 1, v.entry.color, 0);
      this.text(i + 1, x + 22, center, 21, tone, "center", 700, true, 27);
      this.text(driverName(v), x + 42, center, 19, v === c ? paper : muted, "left", v === c ? 700 : 500, false, width - (full ? 167 : 97));
      if (full && v !== c) this.text(this.gap(w, c, v), x + width - 51, center, 19, muted, "right", 600, true, 65);
      this.text("+" + team.points[i], x + width - 10, center, 22, tone, "right", 700, true, 33);
    });
  }
  time(w, c, x, y, small = false, split) {
    const a = c.timing, race2 = w.spec.laps > 0 && w.spec.rule !== "practice";
    const clock2 = a.finish >= 0 ? a.finish : w.time - a.lapStart;
    const lap = race2 ? Math.min(w.spec.laps, a.lap + 1) + " / " + w.spec.laps : String(a.lap + 1);
    this.band(x - (small ? 200 : 297), y, small ? 200 : 297, small ? 51 : 85, true);
    this.text(t("hud.lap").toLocaleUpperCase(window.L.lang), x - 87, y + 20, 19, muted, "right", 600, false, 97);
    this.text(lap, x - 10, y + 21, 30, paper, "right", 700, true, 72, true);
    if (small) return;
    this.text(formatTime(Math.max(0, clock2)), x - 10, y + 61, 41, paper, "right", 700, true, 237, true);
    if (this.tall && c.service.state !== "out") return;
    if (split) {
      const { n, time, delta } = split, prior = Number.isFinite(delta), row2 = y + 108, g = this.g;
      g.save();
      g.globalAlpha = clamp((3.4 - (w.time - split.at)) / 0.536);
      this.block(x - 284, row2 - 19, 284, 38, "#0a2434de");
      this.block(x - 284, row2 - 19, 4, 38, prior && delta <= 0 ? green : amber2, 0);
      this.text(t("hud.sector", { n }), x - 270, row2 + 1, 20, muted, "left", 600, false, prior ? 71 : 146);
      this.text(formatTime(time), x - (prior ? 94 : 11), row2 + 1, 24, paper, "right", 700, true, 107);
      if (prior) this.text((delta < 0 ? "−" : "+") + Math.abs(delta).toFixed(3), x - 10, row2 + 1, 21, delta <= 0 ? green : amber2, "right", 700, true, 75);
      g.restore();
    } else if (Number.isFinite(a.best)) {
      const delta = w.spec.rule === "trial" ? NaN : lapDelta(w, c), show = Number.isFinite(delta);
      this.band(x - 287, y + 89, 287, 31, true);
      this.text(t("hud.best"), x - (show ? 205 : 131), y + 104, 19, green, "right", 600, false, show ? 68 : 143);
      this.text(formatTime(a.best), x - (show ? 94 : 11), y + 105, 24, paper, "right", 600, true, show ? 103 : 113);
      if (show) {
        const sign = delta > 5e-4 ? "+" : delta < -5e-4 ? "−" : "±";
        this.text(sign + Math.abs(delta).toFixed(3), x - 10, y + 105, 22, delta > 5e-4 ? "#ff8c77" : green, "right", 700, true, 75);
      }
    }
    if (!a.valid) {
      const under = split ? 131 : Number.isFinite(a.best) ? 124 : 89;
      this.block(x - 218, y + under, 218, 32, "#992b20da");
      this.text(t("hud.invalid"), x - 109, y + under + 17, 20, paper, "center", 600, false, 203);
    }
  }
  gauge(c, x, y, scale2 = 1) {
    const g = this.g, v = c.now, d = c.data;
    g.save();
    g.translate(x, y);
    g.scale(scale2, scale2);
    const shade2 = g.createLinearGradient(0, -100, 0, 23);
    shade2.addColorStop(0, this.solid ? "#030b10d8" : "#030b1000");
    shade2.addColorStop(1, this.solid ? "#030b10eb" : "#030b10c8");
    g.fillStyle = shade2;
    g.fillRect(-182, -100, 364, 127);
    const ratio2 = clamp(v.rpm / d.red);
    for (let i = 0; i < 32; i++) {
      const u = i / 32;
      const color5 = i < 24 ? paper : i < 28 ? amber2 : hot;
      this.block(-140 + i * 8.8, -80 + sq(u - 0.5) * 42, 7, 6, u < ratio2 ? color5 : "#f3f8fe49", 0.9);
    }
    this.text(Math.round(Math.abs(v.speed) * 3.6), -47, -27, 75, paper, "center", 800, true, 109, true);
    this.text(t("hud.speed"), 37, -17, 17, muted, "center", 700, false, 53);
    this.block(66, -62, 47, 58, v.gear < 0 ? "#df4621" : ratio2 > 0.94 ? hot : "#0c131ceb", 5);
    g.strokeStyle = ratio2 > 0.93 ? hot : "#f5f5f1bc";
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(66, -62, 47, 58, 5);
    g.stroke();
    this.text(v.gear < 0 ? "R" : v.gear, 88, -31, 48, paper, "center", 800, true, 43, true);
    for (const [x2, amount, color5] of [[-134, v.brake, hot], [127, v.gas, green]]) {
      this.block(x2, -58, 9, 53, "#ecf2fc49", 1);
      if (amount > 6e-3) this.block(x2, -5 - 53 * amount, 9, 53 * amount, color5, 1);
    }
    if (v.hand) brakeSymbol(g, 37, -47, 11.75);
    if (c.abs > 0.18) this.text("ABS", -157, -19, 15, amber2, "center", 700, true);
    if (c.tc > 0.18) this.text("TC", 157, -19, 15, amber2, "center", 700, true);
    g.restore();
  }
  stop(w, c, ui, top3) {
    const j = c.service, rel = w.track.rel(c.s), mid2 = this.W * 0.5;
    const team = this.tall && w.spec.online && w.spec.rule === "team";
    const entry4 = rel <= enterUntil ? pit.entry - rel : w.track.L + pit.entry - rel;
    const soon = entry4 >= 0 && entry4 < 290, near = rel > pit.entry - 60 && rel < enterUntil;
    const wet = w.spec.weather === "shower" && w.time + w.weather.offset > 45 && w.time + w.weather.offset < 85;
    const small = this.tall || ui.touch;
    if (j.state === "out") {
      if (ui.minimal || !soon && !wet || ui.count < 0) return;
      const x2 = team ? this.W - 163 : small ? mid2 : this.W - 158;
      const y2 = team ? 208 : this.tall ? Math.max(209, this.H * 0.189) : ui.touch ? top3 + 20 : this.H - (w.spec.weather === "clear" ? 145 : 215);
      const wrong = c.setup.tyre !== suggest(w, c) && w.spec.weather !== "clear";
      const text2 = wet ? t("pit.forecast", { n: Math.ceil(85 - w.time - w.weather.offset) }) : ui.touch ? t("pit.side", { n: Math.ceil(entry4) }) : t("pit.call");
      // Between the buttons of a phone held upright there's no more room. In the corner it grows to the left.
      const size4 = small ? 24 : 19, longest = !wet && ui.touch ? t("pit.side", { n: 288 }) : text2, most = team || this.tall ? 300 : ui.touch ? Math.min(560, this.W - 690) : 420;
      const width = Math.max(270, Math.min(most, this.across(longest, size4, 700) + 22)), x3 = team || small ? x2 : x2 + 135 - width / 2;
      const lines2 = this.fold(text2, size4, 700, width - 21, longest), high = lines2.length > 1 ? 50 : 36;
      this.block(x3 - width / 2, y2 - high / 2, width, high, "#051522dd");
      this.lines(lines2, x3, y2, size4, wrong ? amber2 : paper, "center", 700, width - 21);
      return;
    }
    const request = j.state === "request", box12 = j.state === "box", join = j.state === "leave";
    const width = team ? 297 : this.tall ? this.W * 0.78 : Math.min(this.W * 0.4, 517);
    const x = team ? this.W - 26 - width : mid2 - width / 2, highest = w.modified ? 130 : 121, top4 = team ? 121 : this.tall ? Math.max(highest, this.H * 0.115) : top3 + (w.modified ? 41 : 0);
    const front = team ? 20 : this.tall ? 27 : 23, minor = team ? 17 : this.tall ? 21 : 19;
    const mounted = join || box12 && j.elapsed >= pit.stop * 0.5 ? c.setup.tyre : j.tyre;
    const type = t("tyre." + mounted), slot3 = t("hud.assigned", { number: boxNumber(w, c) });
    let heading = "", label2 = "", amount = 0;
    if (request) {
      const side2 = w.track.dir === 1;
      heading = near ? t(side2 ? "pit.right" : "pit.left") : t("pit.side", { n: Math.ceil(entry4) });
      // The arrow is on the side it points to, whichever way the words run.
      if (near) heading = side2 === (dir === "ltr") ? heading + (side2 ? "  →" : "  ←") : (side2 ? "→  " : "←  ") + heading;
      label2 = ui.touch ? t("hud.tyre", { type }) : t("pit.pick", { tyre: type });
      amount = 1 - clamp(entry4 / 300);
    } else if (box12) {
      heading = t(j.elapsed < 0.81 ? "pit.lift" : j.elapsed > 4.19 ? "pit.lower" : "pit.swap");
      label2 = t("hud.leave", { seconds: Math.max(0, pit.stop - j.elapsed).toFixed(1) });
      amount = j.elapsed / pit.stop;
    } else {
      heading = join ? inTraffic(w, c, rel) ? t("pit.wait") : t("pit.return") : t("hud.limiter");
      label2 = join ? t("pit.exit") : Math.max(0, Math.ceil(j.box - rel)) + " m";
      amount = join ? clamp((rel - j.box) / (pit.exit - j.box)) : clamp((rel - pit.entry) / (j.box - pit.entry));
    }
    // Each side gets what the other leaves.
    const detail = request ? t(ui.touch ? "hud.pitrequest" : "pit.cancel") : type, usable = width - 46;
    const share = (left2, right2, size4) => {
      const a = this.across(left2, size4, 700), b = this.across(right2, size4, 700);
      return Math.min(b, Math.max(usable - a, usable * (a > usable * 0.6 ? 0.4 : 0.5)));
    };
    const longest = request && !near ? t("pit.side", { n: 888 }) : heading;
    const slotWide = share(longest, slot3, front), detailWide = share(label2, detail, minor);
    const above = this.fold(heading, front, 700, usable - slotWide, longest), below = this.fold(label2, minor, 600, usable - detailWide);
    const first = above.length > 1 ? 22 : 0, taller = first + (below.length > 1 ? 14 : 0);
    // Clear of the buttons under it on a phone held upright.
    const y = this.tall && !team ? Math.max(highest, top4 - taller) : top4;
    this.block(x, y, width, 75 + taller, "#071722eb", 8);
    this.block(x + 5, y + 70 + taller, width - 10, 4, "#72879b", 2);
    this.block(x + 5, y + 70 + taller, (width - 10) * amount, 4, box12 ? amber2 : green, 2);
    this.lines(above, x + 17, y + 21 + first * 0.55, front, request && near ? amber2 : paper, "left", 700, usable - slotWide);
    this.text(slot3, x + width - 17, y + 21 + first * 0.55, front, green, "right", 700, false, slotWide);
    const line5 = y + 51 + first + (taller - first) / 2;
    this.lines(below, x + 17, line5, minor, muted, "left", 600, usable - detailWide);
    this.text(detail, x + width - 17, line5, minor, box12 ? amber2 : paper, "right", 600, false, detailWide);
  }
  tyres(w, c, x, y) {
    const heat = c.wheels.reduce((a, b) => a + b.temp * 0.25, 0);
    this.band(x - 227, y - 70, 227, 83, true);
    this.text(t("tyre." + c.setup.tyre), x - 75, y - 46, 22, paper, "right", 600, false, 124);
    this.text(Math.round(heat) + " °C", x - 75, y - 15, 25, muted, "right", 600, true);
    for (let i = 0; i < 4; i++) {
      const q2 = c.wheels[i], xx = x - 56 + i % 2 * 28, yy = y - 61 + (i >> 1) * 33;
      this.block(xx, yy, 17, 28, "#778184", 3);
      this.block(xx, yy + q2.wear * 28, 17, 28 * (1 - q2.wear), q2.temp > 120 ? hot : q2.temp > 65 ? green : "#a7cfda", 3);
      this.block(xx + 8, yy, 1, 28, "#01233774", 0);
    }
    if (w.spec.weather !== "clear") {
      const water = w.weather.at(c.s, c.d);
      this.band(x - 264, y - 135, 264, 59, true);
      this.text(t("hud.wet"), x - 136, y - 94, 16, muted, "right", 600, false, 95);
      this.block(x - 122, y - 98, 109, 8, "#75848c", 3);
      this.block(x - 122, y - 98, 109 * water, 8, "#6ac9f9", 3);
      for (let j = 0; j < 3; j++) {
        const q2 = weatherAt(w.spec.weather, w.time + w.weather.offset + 30 * j);
        const xx = x - 224 + j * 83;
        this.text(j ? "+" + 30 * j + "s" : t("hud.now"), xx, y - 118, 16, muted, "left", 600, false, 48);
        const g = this.g;
        g.beginPath();
        g.arc(xx + 51, y - 121, 7, 0, TAU);
        g.fillStyle = q2.rain > 0.1 ? "#9fd4f5" : q2.cloud > 0.5 ? muted : amber2;
        g.fill();
        if (q2.rain > 0.1) for (let i = -1; i <= 1; i++) this.block(xx + 50 + i * 5, y - 113, 2, 4, "#9fd4f5");
      }
    }
  }
};
var HUD = class {
  constructor(input) {
    this.input = input;
  }
  input;
  panel = el("diag");
  get stripBottom() {
    if (this.panel.hidden) return 0;
    const site = this.panel.dataset.site;
    return site === "live" || site === "local" ? this.panel.getBoundingClientRect().bottom : 0;
  }
  attempt;
  timing;
  root = el("hud");
  canvas = dom("canvas", "instruments", this.root);
  draw = new Dial(this.canvas);
  minimal = false;
  split = { n: 0, at: -20, time: 0, delta: NaN };
  message = { text: "", speaker: "", time: 0, began: 0 };
  /** For a screen reader: the last warning, but not the speeds that change all the time. */
  told = "";
  tell = () => {
  };
  radioLine = "";
  clear() {
    this.message.time = 0;
    this.split.at = -20;
    this.root.hidden = true;
  }
  radio(text2, speaker = "Iva", seconds = 3.7, began = NaN, line5 = "") {
    this.radioLine = line5;
    this.message = { text: text2, speaker, time: seconds, began };
  }
  prompts() {
    if (this.radioLine && this.message.time > 0) this.message.text = t(this.radioLine);
  }
  event(e2, c) {
    if (e2.kind !== "split") return;
    const n = e2.value, a = c.timing, ended = n === 3;
    const time = (ended ? a.laps.at(-1)?.sectors[2] : a.splits[n - 1]) ?? 0;
    let best;
    for (let i = 0; i < a.laps.length - Number(ended); i++) {
      const lap = a.laps[i];
      if (lap.legal && lap.sectors.length === 3 && (!best || lap.time < best.time)) best = lap;
    }
    this.split = { n, at: e2.t, time, delta: best ? time - best.sectors[n - 1] : NaN };
  }
  shown = { at: -Infinity, count: NaN, w: 0, h: 0 };
  /** The instruments are drawn about thirty times a second; the race, as often as it can be. */
  due(count2) {
    const now = performance.now(), was = this.shown, step6 = Math.floor(Math.min(1, count2));
    if (!this.root.hidden && now - was.at < 27 && step6 === was.count && innerWidth === was.w && innerHeight === was.h) return false;
    this.shown = { at: now, count: step6, w: innerWidth, h: innerHeight };
    return true;
  }
  /** The page without a phone's notch and rounded corners. */
  room = { x: 0, y: 0, w: innerWidth, h: innerHeight };
  /** How far the buttons of two players stay from the edge: style.css, --edgeY. */
  deckEdge = 4;
  start() {
    this.root.hidden = false;
    const canvas = this.canvas, px2 = Math.round(innerWidth * devicePixelRatio), py = Math.round(innerHeight * devicePixelRatio);
    if (canvas.width !== px2 || canvas.height !== py) {
      canvas.width = px2;
      canvas.height = py;
      const css = getComputedStyle(this.root), [top3, left2, right2] = ["Top", "Left", "Right"].map((side2) => parseFloat(css["padding" + side2]) || 0);
      this.room = { x: left2, y: top3, w: innerWidth - left2 - right2, h: innerHeight - top3 };
      this.deckEdge = Math.max(4, top3, parseFloat(css.getPropertyValue("--low")) || 0);
    }
    this.draw.g.clearRect(0, 0, px2, py);
    this.draw.nth = 0;
  }
  show(w, c, ui, settings, rect = this.room) {
    const q2 = this.draw, scale2 = devicePixelRatio;
    const strip2 = clamp(this.stripBottom - rect.y, 0, rect.h * 0.4);
    q2.begin({ x: rect.x * scale2, y: rect.y * scale2, w: rect.w * scale2, h: rect.h * scale2 }, ui.tile, settings.large, strip2 * scale2);
    const { W, H, tall } = q2, mid2 = W * 0.5, small = ui.tile || ui.minimal, a = c.timing;
    const pad = ui.tile ? 14 : tall ? 26 : 36, top3 = ui.tile ? 16 : 31;
    const full = !small && !tall;
    const coOp = w.spec.online && w.spec.rule === "team", stacked = coOp && tall;
    const middleSpace = coOp && !tall ? W - 2 * (pad + Math.min(304, W * 0.296 - pad) + 9) : W;
    const color5 = q2.color = settings.contrast ? "#ffd555" : ui.local ? c.entry.color : hot;
    q2.solid = !!settings.contrast;
    const touch = ui.touch, trial = w.spec.rule === "trial" || w.spec.rule === "practice";
    if (ui.count < -3 && !w.spec.online && !ui.local && !w.goal) {
      const width = tall ? 331 : 416;
      const bar = top3 + (touch ? 15 : 7);
      q2.block(pad, bar, 125, 80, "#0d1a23ec", 0);
      q2.block(pad, bar, 6, 80, color5, 0);
      q2.block(pad + 125, bar, width - 163, 80, "#071117e4", 0);
      q2.band(pad + width - 38, bar, 73, 80);
      q2.text(a.rank, pad + 52, bar + 42, 57, paper, "center", 800, true, 62, true);
      q2.text("/ " + w.order.length, pad + 85, bar + 46, 26, muted, "left", 600, true, 38);
      q2.text(window.L.proper(c.data.name), pad + 143, bar + 25, 32, paper, "left", 700, false, width - 146, true);
      q2.text(t("course." + w.track.id), pad + 143, bar + 58, 22, muted, "left", 600, false, width - 146);
      if (!touch) {
        const wide = Math.min(tall ? W - width - 2 * pad - 12 : 231, Math.max(113, q2.across(t("hud.skip"), 22) + 30));
        q2.block(W - pad - wide, bar, wide, 45, dark, 2);
        q2.text(t("hud.skip"), W - pad - wide * 0.5, bar + 24, 22, paper, "center", 600, false, wide - 22);
      }
      q2.end();
      return;
    }
    if (w.modified && !ui.tile && !(tall && trial) && (!w.goal || ui.count >= 0)) {
      const width = w.goal && !tall ? Math.min(266, W - Math.min(W * 0.537, 691) - 281) : 251;
      const cx = tall ? pad + width / 2 : w.goal ? W - pad - 204 - width / 2 : mid2;
      const by = tall ? w.goal ? 146 : top3 + 65 : top3;
      q2.block(cx - width / 2, by, width, 32, "#771f18e6");
      q2.text(t("tools.practice"), cx, by + 17, 18, paper, "center", 700, false, width - 12);
    }
    if (w.goal) testHUD(q2, w, c, ui);
    else {
      if (ui.progress) q2.distance(w, c, pad, top3, ui.progress, small || tall && ui.count < 0.65);
      else if (!trial) q2.position(w, c, pad, top3, full, touch);
      else {
        q2.band(pad, top3, 293, 64);
        q2.block(pad, top3, 5, 64, color5, 0);
        const practice = w.modified && tall;
        if (practice) q2.block(pad + 6, top3, 264, 32, "#771f18e6", 0);
        q2.text(t(practice ? "tools.practice" : "event." + w.spec.id), pad + 17, top3 + (practice ? 17 : 20), practice ? 19 : 23, paper, "left", 700, false, 248);
        q2.text(t("course." + w.track.id), pad + 17, top3 + 46, 19, muted, "left", 600, false, 256);
      }
      const split = !small && !trial && c.service.state === "out" && w.time - this.split.at < 3.4 && this.split.n > 0 ? this.split : void 0;
      q2.time(w, c, W - pad, top3, ui.tile, split);
      const clock2 = this.timing;
      const test = w.spec.id === "practice" ? this.attempt : void 0;
      if (test && !small && !w.modified) {
        const s = test.test.section + 1, done = test.result, prev = test.prior;
        const y = top3 + 84;
        const delta = done && prev && test.valid ? done.time - prev.time : NaN;
        const hue = delta > 5e-4 ? "#ff957f" : green;
        q2.band(pad, y - 16, 282, 33);
        q2.text(t("hud.sector", { n: s }), pad + 11, y, 20, muted, "left", 600, false, 95);
        const result = done ? formatTime(done.time) : t("sector.remain", { n: Math.max(0, Math.ceil(test.end - a.credit)) });
        q2.text(test.valid ? result : t("sector.invalidshort"), pad + 247, y, 23, test.valid ? done ? paper : amber2 : "#ffa18e", "right", 700, !!done && test.valid, 132);
        if (prev && test.valid) {
          q2.band(pad, y + 19, 282, 33);
          q2.text(t(done ? "hud.delta" : "sector.prior"), pad + 11, y + 36, 18, muted, "left", 600, false, 113);
          const sign = delta > 5e-4 ? "+" : delta < -5e-4 ? "−" : "±";
          q2.text(done ? sign + Math.abs(delta).toFixed(3) : formatTime(prev.time), pad + 247, y + 36, 23, done ? hue : paper, "right", 700, true, 112);
        }
        if (!touch && settings.hints && ui.count > 0.75 && w.time < 4.1 && !tall) {
          q2.block(mid2 - 151, H * 0.172 - 20, 302, 37, dark);
          q2.text(t("sector.again"), mid2, H * 0.172, 20, muted, "center", 600, false, 282);
        }
      }
      if (w.spec.rule === "trial" && clock2 && !ui.tile) {
        if (Number.isFinite(clock2.delta)) {
          const d = clock2.delta, l = clamp(Math.abs(d) * 67, 1, 125), positive = d > 5e-4;
          const tone = positive ? "#ff876d" : green;
          q2.block(W - pad - 211, top3 + 124, 211, 38, "#0b1622ca");
          q2.text(positive ? "▲" : "▼", W - pad - 190, top3 + 144, 17, tone);
          q2.text((positive ? "+" : d < -5e-4 ? "−" : "±") + Math.abs(d).toFixed(3), W - pad - 12, top3 + 145, 29, tone, "right", 700, true, 147);
          q2.block(W - pad - 106 + (positive ? 0 : -l * 0.807), top3 + 159, l * 0.807, 3, tone, 0);
        }
        const xs = pad + 11;
        if (!ui.minimal && (!ui.touch || !tall)) {
          const count2 = clock2.sectors.length;
          if (clock2.last > 0) {
            q2.band(pad, top3 + 69, 262, 33);
            q2.text(t(clock2.record ? "hud.record" : clock2.valid ? "lap.total" : "hud.invalid"), xs, top3 + 86, 18, clock2.record ? amber2 : clock2.valid ? muted : "#ff8a6e", "left", 700, false, 113);
            q2.text(formatTime(clock2.last), xs + 216, top3 + 86, 25, paper, "right", 700, true, 116);
          }
          clock2.sectors.forEach((s, i) => {
            const dy2 = top3 + (clock2.last ? 121 : 86) + i * 32, d = clock2.gaps[i];
            q2.band(pad, dy2 - 16, 298, 32);
            q2.text("S" + (i + 1), xs, dy2, 20, paper, "left", 700, true, 31);
            q2.text(formatTime(s), xs + 137, dy2, 24, paper, "right", 600, true, 103);
            if (Number.isFinite(d)) q2.text((d >= 0 ? "+" : "−") + Math.abs(d).toFixed(3), xs + 231, dy2, 23, d <= 0 ? green : amber2, "right", 600, true, 82);
          });
        }
        if (ui.count > 0.75 && w.time < 4.1 && !ui.touch && !ui.minimal && settings.hints) {
          q2.block(mid2 - 151, H * (tall ? 0.215 : 0.173) - 20, 302, 37, dark);
          q2.text(t("lap.quick"), mid2, H * (tall ? 0.215 : 0.173), 20, muted, "center", 600, false, 282);
        }
      }
    }
    if (!small) {
      if (!touch) q2.minimap(w.track, c, w.cars, pad + (tall ? 89 : 118), H - (tall ? 137 : 114), tall ? 148 : 205, 126);
      if (!tall && !touch) q2.tyres(w, c, W - pad, H - 43);
      if (ui.count >= 0) for (const other of w.cars) {
        if (other === c || other.ghost || !other.active) continue;
        const dx2 = other.x - c.x, dz = other.z - c.z;
        const behind = dx2 * Math.cos(c.yaw) + dz * Math.sin(c.yaw);
        const right2 = -dx2 * Math.sin(c.yaw) + dz * Math.cos(c.yaw);
        if (behind > 1.8 || behind < -5.8 || Math.abs(right2) > 5.2 || Math.abs(right2) < 1.05) continue;
        const side2 = right2 > 0;
        const sideClearance = innerHeight <= 360 ? Math.max(0.145, 0.03 + 130 / innerWidth) : 0.145;
        const margin = coOp && !side2 && !tall && touch ? pad + Math.min(304, W * 0.296 - pad) + 25 : touch && !tall ? W * sideClearance : pad;
        if (q2.solid) q2.block((side2 ? W - margin : margin) - 21, H * (touch && !tall ? 0.427 : 0.548) - 27, 42, 62, "#071016eb");
        q2.text(side2 ? "›" : "‹", side2 ? W - margin : margin, H * (touch && !tall ? 0.427 : 0.548), touch ? 56 : 74, Math.abs(right2) < 2.7 ? hot : amber2, "center", 800);
      }
    }
    const gaugeY = touch ? H - (tall ? H * 0.29 : 27) : H - (ui.tile ? 9 : 23);
    if (ui.tile || !ui.inside || !ui.minimal) q2.gauge(c, mid2, gaugeY, ui.tile ? 0.75 : ui.inside ? 0.815 : tall ? 0.89 : 1);
    if (w.spec.rule === "team" && !coOp) {
      const team = teamScore(w);
      const y = top3 + (ui.tile ? 72 : full ? 193 : 92);
      q2.band(pad, y - 15, 255, 34);
      q2.text(t("hud.team", { human: team.humans, ai: team.rivals }), pad + 11, y + 3, 20, paper, "left", 600, false, 228);
    }
    if (ui.local) {
      q2.block(0, 0, W, 4, color5, 0);
      q2.block(pad + 143, top3, 88, 60);
      q2.text(["●", "◆", "▲", "■"][ui.seat] + " P" + (ui.seat + 1), pad + 155, top3 + 32, 25, color5, "left", 800);
      if (ui.count < 0) {
        const text2 = localName(this.input.owner(ui.seat)), y = H * (tall ? 0.266 : 0.176) + 64;
        const width = Math.min(W * 0.74, q2.across(text2, 26, 800) + 44);
        q2.block(mid2 - width / 2, y - 22, width, 43);
        q2.text(text2, mid2, y + 1, 26, color5, "center", 800, false, width - 23);
      }
    }
    if (w.spec.service && a.finish < 0 && ui.count >= 0 && !ui.tile) this.draw.stop(w, c, ui, top3);
    let warning = "", bg = "#a8281ce5", protectedCar = false, news = true;
    // Running wide is part of racing. Help is for whoever is stuck out there.
    const stuck = a.off > 2 && c.speed < 4;
    if (a.finish >= 0) {
      warning = t("hud.over");
      bg = dark;
    } else if (c.reset > 0) {
      warning = t("hud.resetting");
      bg = "#132631f0";
    } else if (a.wrong > 0.8) warning = t("hud.wrong");
    else if (stuck && c.service.state === "out") warning = ui.local ? this.input.sayTo(this.input.owner(ui.seat), "hud.recover") : t("hud.recover");
    else if (c.shield > 0) {
      warning = protectedLabel(c);
      bg = "#063b40ef";
      protectedCar = true;
    } else {
      const speed = brakeTo(w, c);
      news = false;
      if (speed) warning = t("hud.approach", { speed });
    }
    if (!ui.local && this.told !== (news ? warning : "")) this.tell(this.told = news ? warning : "");
    if (warning) {
      const slim = touch && tall;
      const hold = a.finish < 0 && c.reset > 0;
      const width = Math.min(middleSpace, W * (slim ? 0.482 : 0.74), Math.max(hold ? 244 : 165, q2.across(warning, 24, 700) + 48));
      const lines2 = q2.fold(warning, 24, 700, width - 23), high = lines2.length > 1 ? 57 : 43;
      const two = slim && protectedCar && a.penalty > 0, y = stacked ? Math.max(w.grace > 0 ? 298 : 268, H * 0.286) : H * 0.286;
      q2.block(mid2 - width / 2, y, width, two ? 65 : high, bg, 4);
      if (two) {
        q2.text(t("hud.protected"), mid2, y + 18, 22, paper, "center", 700, false, width - 22);
        q2.text(protectedLabel(c, true), mid2, y + 47, 21, paper, "center", 700, false, width - 23);
      } else q2.lines(lines2, mid2, y + high / 2 + 1.5, 24, paper, "center", 700, width - 23);
      if (hold) {
        q2.block(mid2 - width / 2, y + high - 2, width, 5, "#1e313c", 1);
        q2.block(mid2 - width / 2, y + high - 2, clamp(c.reset / holdReset) * width, 5, amber2, 1);
      } else if (protectedCar) q2.block(mid2 - width / 2, y + (two ? 63 : high - 2), width, 3, green, 1);
    }
    if (w.grace > 0 && !ui.progress) {
      const text2 = t("hud.grace", { seconds: Math.max(0, Math.ceil(w.grace - w.time)) });
      const x = stacked ? W - 174 : mid2, y = stacked ? Math.max(246, H * 0.215) : H * 0.215;
      const width = Math.min(stacked ? 296 : Math.min(middleSpace, W * 0.54), q2.across(text2, 24, 700) + 32);
      q2.block(x - width * 0.5, y - 17, width, 34, dark);
      q2.text(text2, x, y + 1, 24, paper, "center", 700, false, width - 16);
    }
    if (ui.count < 0) {
      if (ui.count >= -3) {
        const y = stacked ? Math.max(251, H * 0.266) : H * (w.goal ? 0.226 : tall ? 0.266 : 0.176);
        q2.block(mid2 - 101, y - 31, 202, 65, "#071015e8", 13);
        for (let i = 0; i < 3; i++) {
          const on = ui.count >= -3 + i, x = mid2 - 61 + i * 61;
          q2.g.beginPath();
          q2.g.arc(x, y + 1, 21, 0, TAU);
          q2.g.shadowColor = "#ff270b";
          q2.g.shadowBlur = on ? 14 : 0;
          q2.g.fillStyle = on ? "#ff3522" : "#462324";
          q2.g.fill();
          q2.g.shadowBlur = 0;
          q2.arc(x, y + 1, 21, 0, TAU, on ? "#ffa08e" : "#9c645550", 2);
        }
      }
      if (!w.spec.online && !touch && !ui.local) {
        q2.text(t("hud.skip"), W - pad, H - (tall ? 207 : 187), 21, paper, "right", 600, false, W * 0.32);
      }
    } else if (ui.count < 0.65 && !w.goal) {
      const y = stacked ? Math.max(255, H * 0.222) : H * 0.222;
      q2.block(mid2 - 93, y - 36, 186, 70, "#061821bd", 11);
      q2.text(t("hud.go").toLocaleUpperCase(window.L.lang), mid2, y, 60, green, "center", 900, false, 161, true);
    }
    if (!small && !w.goal && !ui.local && settings.hints && c.service.state === "out" && ui.count >= (touch ? 0 : -3) && w.time < 4.6 && c.speed < 0.6 && c.gas < 0.15 && !warning) {
      const u = this.input.read(0, false);
      const started = touch && settings.throttle && this.input.touch[0].engaged;
      if (!started && u.gas < 0.04 && u.brake < 0.04 && !u.hand) {
        const text2 = touch ? t(settings.throttle ? "hud.starttouch" : "hud.startmanual") : t("hud.startpad");
        const width = Math.min(middleSpace, tall ? W * 0.88 : W * 0.614, q2.across(text2, 20) + 46);
        const lines2 = q2.fold(text2, 20, 600, width - 33), extra = lines2.length > 1 ? 12 : 0;
        const y = stacked ? Math.max(319, H * 0.346) : tall ? H * 0.346 : H * 0.306;
        q2.block(mid2 - width * 0.5, y - 19, width, 42 + extra);
        q2.lines(lines2, mid2, y + 3 + extra / 2, 20, paper, "center", 600, width - 33);
      }
    }
    if (!Number.isFinite(this.message.began)) this.message.began = w.time;
    if (!ui.local && this.message.time > 0 && w.time - this.message.began < this.message.time && !warning && ui.count >= 0) {
      const busy = w.spec.service && c.service.state !== "out";
      const offset = tall && touch && busy;
      const { text: text2, speaker } = this.message, name2 = Math.max(48, q2.across(speaker, 22)) + 12;
      const most = (tall ? W * (offset ? 0.689 : 0.89) : Math.min(W * 0.534, W - 659)) - name2 - 38;
      const lines2 = q2.fold(text2, 21, 500, most), two = lines2.length > 1, high = two ? 57 : 47;
      const width = Math.min(most, Math.max(...lines2.map((s) => q2.across(s, two ? 18.9 : 21, 500))) + 2) + name2 + 38;
      const x = (offset ? W * 0.619 : mid2) - width * 0.5;
      const y = tall ? w.spec.service ? touch ? H * (busy ? 0.35 : 0.364) : Math.max(236, H * 0.249) : Math.max(171, H * 0.172) : H * (busy ? w.grace > 0 ? 0.25 : 0.178 : 0.121);
      // Who speaks comes first, on the side where reading starts.
      const rtl = dir === "rtl", from = rtl ? x + width : x, way = rtl ? -1 : 1, side2 = rtl ? "right" : "left";
      q2.block(x, y, width, high);
      q2.block(rtl ? from - 6 : x, y, 6, high, amber2, 0);
      q2.text(speaker, from + 20 * way, y + high / 2, 22, amber2, side2);
      q2.lines(lines2, from + (20 + name2) * way, y + high / 2 + 0.5, 21, paper, side2, 500, width - name2 - 38);
    }
    q2.end();
  }
};


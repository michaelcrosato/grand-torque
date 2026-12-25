// src/vr/boards.ts
// The game's menus as boards in the room. What's on them is read from the page's own elements, which are there all the
// same behind a headset: so every screen of the game works in VR, in every language, without being made twice.

/** Pixels of a board's picture to a degree of the player's sight. */
const perDegree = 19;
const boardFont = 'Arial, "Helvetica Neue", "Noto Sans", sans-serif';
const boardHot = "#ff5030", boardPaper = "#f7f6ed", boardSoft = "#c6d1d6", boardBack = "#08131cf4";

/** A flat picture that stands in the room, facing the player. Sizes are in degrees, as seen from the seat. */
class VRBoard {
  constructor(wide, tall) {
    const canvas = document.createElement("canvas"), across = (deg) => 2 * Math.tan(deg * Math.PI / 360);
    canvas.width = Math.round(wide * perDegree);
    canvas.height = Math.round(tall * perDegree);
    const map = this.map = new T91.CanvasTexture(canvas);
    map.colorSpace = T91.SRGBColorSpace;
    map.anisotropy = 4;
    this.wide = across(wide);
    this.tall = across(tall);
    this.mesh = new T91.Mesh(new T91.PlaneGeometry(this.wide, this.tall), new T91.MeshBasicMaterial({
      map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false
    }));
    this.mesh.renderOrder = 1000;
    this.mesh.visible = false;
    this.pen = new VRPen(canvas);
  }
  zones = [];
  /** How much of the picture is in use, from its top. */
  used = 0;
  /** How tall it was when what it's about came up: its lines don't move under a pointer as their notes come and go. */
  height = 0;
  /** Stands it `yaw` degrees to the right and `pitch` up, `far` metres away: the middle of what's on it, that is. */
  stand(yaw, pitch, far) {
    const m = this.mesh, h = this.pen.h, a = yaw * Math.PI / 180, b = pitch * Math.PI / 180;
    m.rotation.set(b, -a, 0, "YXZ");
    m.scale.setScalar(far);
    m.position.set(0, -(0.5 - (this.height || this.used) / h / 2) * this.tall, -1).applyEuler(m.rotation).multiplyScalar(far);
  }
  /** Draws anew. `draw` gives back how far down it got. */
  paint(draw) {
    const { pen } = this;
    this.zones = [];
    pen.c.clearRect(0, 0, pen.w, pen.h);
    this.used = Math.min(pen.h, draw(pen));
    this.map.needsUpdate = true;
    this.mesh.visible = true;
  }
  /** Where a line from `from` along `along` (in the seat's space) meets the board, in its picture's pixels. */
  meet(from, along) {
    const m = this.mesh;
    if (!m.visible) return null;
    const back = m.quaternion.clone().invert(), p = from.clone().sub(m.position).applyQuaternion(back), d = along.clone().applyQuaternion(back);
    const far = -p.z / d.z;
    if (!(far > 0)) return null;
    const x = ((p.x + d.x * far) / (this.wide * m.scale.x) + 0.5) * this.pen.w, y = (0.5 - (p.y + d.y * far) / (this.tall * m.scale.y)) * this.pen.h;
    return x < 0 || y < 0 || x > this.pen.w || y > this.used ? null : { board: this, x, y, far };
  }
  zone(x, y) {
    return this.zones.findLast((z) => x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h);
  }
}

/** Writes and draws on a board. `x` counts from where a line of the player's language begins. */
class VRPen {
  constructor(canvas) {
    this.c = canvas.getContext("2d");
    this.w = canvas.width;
    this.h = canvas.height;
  }
  /** Set while only measuring. */
  dry = false;
  face(size4, weight, italic) {
    this.c.font = `${italic ? "italic " : ""}${weight} ${size4}px ${boardFont}`;
  }
  write(text2, x, y, { size: size4 = 28, weight = 700, color: color5 = boardPaper, align = "start", most = Infinity, italic = false, spaced = 0, upper: upper3 = false } = {}) {
    if (this.dry || !text2) return;
    const c = this.c, rtl = dir === "rtl", s = upper3 ? text2.toLocaleUpperCase(lang) : text2;
    // Letters that join would come apart.
    c.letterSpacing = (window.L.joined ? 0 : spaced) + "px";
    this.face(size4, weight, italic);
    // Too long for its place: smaller first, then narrower.
    const wide = c.measureText(s).width;
    if (wide > most) this.face(Math.max(size4 * 0.74, size4 * most / wide), weight, italic);
    // A time or a gap keeps its sign in front.
    c.direction = rtl && !/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(s) ? "ltr" : dir;
    c.textBaseline = "middle";
    c.textAlign = align === "center" ? "center" : align === "end" !== rtl ? "right" : "left";
    c.fillStyle = color5;
    c.fillText(s, rtl ? this.w - x : x, y, most === Infinity ? void 0 : most);
    c.letterSpacing = "0px";
  }
  /** What a text may be broken between. Thai, Lao, Khmer and Burmese have words without spaces; no sign loses its marks. */
  static pieces(text2, long) {
    const cut = (s, granularity) => typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter(lang, { granularity }).segment(s)].map((a) => a.segment) : Array.from(s);
    return text2.split(/(\s+)/).flatMap((w) => {
      if (/[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff]/.test(w)) return cut(w, "word").flatMap((s) => long(s) ? cut(s, "grapheme") : [s]);
      if (long(w) || /[\u3040-\u30ff\u3400-\u9fff]/.test(w)) return cut(w, "grapheme");
      return [w];
    }).reduce((out, s) => {
      // A line doesn't begin with a full stop or a sign that belongs to the one before.
      if (out.length && /^[\p{Pe}\p{Pf}\p{Po}ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/u.test(s) && !/\s$/.test(out.at(-1)) && !long(out.at(-1) + s)) out[out.length - 1] += s;
      else out.push(s);
      return out;
    }, []);
  }
  /** Breaks a text into lines. */
  lines(text2, width, size4, weight = 500, most = 9) {
    const c = this.c, out = [];
    this.face(size4, weight);
    let line5 = "";
    const words = VRPen.pieces(text2, (w) => c.measureText(w).width > width * 0.9);
    for (const w of words) {
      if (line5 && c.measureText(line5 + w).width > width) {
        out.push(line5.trim());
        line5 = w.trimStart();
      } else line5 += w;
    }
    if (line5.trim()) out.push(line5.trim());
    if (out.length > most) out.splice(most, Infinity, out[most - 1].replace(/.{0,2}$/, "…")), out.splice(most - 1, 1);
    return out;
  }
  paragraph(text2, x, y, width, { size: size4 = 26, weight = 500, color: color5 = "#e4e9e7", most, gap = 1.3 } = {}) {
    for (const s of this.lines(text2, width, size4, weight, most)) {
      this.write(s, x, y + size4 * 0.62, { size: size4, weight, color: color5, most: width });
      y += size4 * gap;
    }
    return y;
  }
  block(x, y, w, h, fill, round2 = 0) {
    if (this.dry) return;
    const c = this.c;
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(dir === "rtl" ? this.w - x - w : x, y, w, h, round2);
    c.fill();
  }
  /** Behind all that's drawn already. */
  back(h, line5 = boardHot) {
    if (this.dry) return;
    const c = this.c;
    c.save();
    c.globalCompositeOperation = "destination-over";
    for (const [fill, tall] of [[line5, 7], [boardBack, h]]) {
      c.fillStyle = fill;
      c.beginPath();
      c.rect(0, 0, this.w, tall);
      c.clip();
      c.beginPath();
      c.roundRect(0, 0, this.w, h, 14);
      c.fill();
      c.restore();
      c.save();
      c.globalCompositeOperation = "destination-over";
    }
    c.restore();
  }
  arrow(x, y, way, size4, color5 = boardPaper) {
    if (this.dry) return;
    const c = this.c, s = dir === "rtl" ? -way : way;
    c.strokeStyle = color5;
    c.lineWidth = size4 * 0.24;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    const at3 = dir === "rtl" ? this.w - x : x;
    c.moveTo(at3 - s * size4 * 0.32, y - size4 * 0.62);
    c.lineTo(at3 + s * size4 * 0.32, y);
    c.lineTo(at3 - s * size4 * 0.32, y + size4 * 0.62);
    c.stroke();
  }
  medal(x, y, size4, node) {
    if (this.dry) return;
    const n = Number(/medal(\d)/.exec(node.className)?.[1] ?? 0), c = this.c, at3 = dir === "rtl" ? this.w - x : x;
    c.fillStyle = ["#33424c", "#c9784a", "#c3d4e2", "#ffcf55"][n];
    c.beginPath();
    c.arc(at3, y, size4, 0, TAU);
    c.fill();
    c.strokeStyle = n ? "#ffffff90" : "#71828d";
    c.lineWidth = size4 * 0.2;
    c.beginPath();
    c.arc(at3, y, size4 * 0.7, 0, TAU);
    c.stroke();
  }
  /** One of the small line drawings the menus use: `node` holds its svg. */
  icon(node, x, y, size4, color5) {
    const svg = node.querySelector("svg");
    if (this.dry || !svg) return;
    const [, , w = 40] = (svg.getAttribute("viewBox") ?? "0 0 40 40").split(" ").map(Number), c = this.c, k = size4 / w;
    c.save();
    c.translate(dir === "rtl" ? this.w - x - size4 : x, y);
    c.scale(k, k);
    c.lineCap = c.lineJoin = "round";
    for (const p of svg.querySelectorAll("path,circle")) {
      const path2 = new Path2D(p.getAttribute("d") ?? "");
      if (p.tagName === "circle") path2.arc(...["cx", "cy", "r"].map((k2) => Number(p.getAttribute(k2))), 0, TAU);
      c.lineWidth = Number(p.getAttribute("stroke-width") ?? svg.getAttribute("stroke-width") ?? 3);
      const fill = p.getAttribute("fill") ?? svg.getAttribute("fill");
      if (fill && fill !== "none") {
        c.fillStyle = color5;
        c.fill(path2);
      } else {
        c.strokeStyle = color5;
        c.stroke(path2);
      }
    }
    c.restore();
  }
}

/** Draws a part of the page beside a menu's list: cards, tables, plots, medals. Gives back how far down it got. */
function drawSheet(pen, node, x, y, w) {
  const is = (...names2) => names2.some((n) => node.classList.contains(n)), all = [...node.children], say = (s) => s?.textContent.trim() ?? "";
  if (node.hidden || node.tagName === "BUTTON") return y;
  if (node.tagName === "CANVAS") {
    const h = Math.min(w * node.height / node.width, 260);
    if (!pen.dry) pen.c.drawImage(node, dir === "rtl" ? pen.w - x - w : x, y + 4, w, h);
    return y + h + 16;
  }
  if (is("eyebrow", "caption")) {
    for (const s of pen.lines(say(node), w * 0.86, 21, 700, 2)) pen.write(s, x, (y += 28) - 12, { size: 21, spaced: 1.6, color: boardSoft, upper: true, most: w });
    return y + 4;
  }
  if (is("paintHead")) {
    pen.write(say(all[0]), x, y + 26, { size: 32, weight: 800, most: w * 0.6 });
    pen.write(say(all[1]), x + w, y + 27, { size: 26, align: "end", color: boardSoft, most: w * 0.38 });
    return y + 58;
  }
  if (is("cardTitle", "engraving")) return pen.paragraph(say(node), x, y + 2, w, { size: 40, weight: 800, color: boardPaper, most: 2, gap: 1.12 }) + 12;
  if (is("dataRow", "plateValue", "trialRow", "speedRow", "finisher")) {
    const medal = node.querySelector(".ribbon"), values = all.filter((o) => !o.classList.contains("ribbon")), top3 = y + 25;
    let from = x;
    if (medal) {
      pen.medal(x + 14, top3, 14, medal);
      from += 42;
    }
    if (is("speedRow")) {
      const fill = parseFloat(node.querySelector(".gearFill")?.style.width) || 0;
      pen.write(say(values[0]), x, top3, { size: 25 });
      pen.block(x + 46, top3 - 7, w - 230, 14, "#22323d", 7);
      pen.block(x + 46, top3 - 7, (w - 230) * fill / 100, 14, boardHot, 7);
      pen.write(say(values.at(-1)), x + w, top3, { size: 24, align: "end", most: 165 });
      return y + 42;
    }
    if (is("finisher")) {
      const [place3, id, who, time] = values, own2 = is("local");
      if (own2) pen.block(x - 12, y, w + 24, 48, "#ff503038", 6);
      pen.write(say(place3), x + 20, top3, { size: 27, align: "center" });
      pen.block(x + 54, top3 - 15, 6, 30, id?.style.borderColor || boardSoft);
      pen.write(say(id), x + 70, top3, { size: 24, color: boardSoft });
      pen.write(say(who), x + 118, top3, { size: 26, most: w - 290 });
      pen.write(say(time), x + w, top3, { size: 25, align: "end", most: 160 });
      return y + 50;
    }
    const [name2, ...rest] = values, share = rest.length > 1 ? 0.36 : 0.52;
    pen.write(say(name2), from, top3, { size: 25, weight: 500, color: "#d6dede", most: w * (rest.length ? share : 1) - (from - x) });
    const step6 = w * (1 - share) / Math.max(1, rest.length);
    rest.forEach((o, i) => pen.write(say(o), x + w - step6 * (rest.length - 1 - i), top3, { size: 26, align: "end", color: o.style.color || boardPaper, most: step6 - 12 }));
    pen.block(x, y + 49, w, 1.5, "#ffffff26");
    return y + 51;
  }
  if (is("plateGrid")) {
    all.forEach((o, i) => {
      const left2 = x + (i % 2) * (w / 2 + 12), top3 = y + Math.floor(i / 2) * 74;
      pen.write(say(o.children[0]), left2, top3 + 18, { size: 21, weight: 500, color: boardSoft, most: w / 2 - 20 });
      pen.write(say(o.children[1]), left2, top3 + 48, { size: 31, most: w / 2 - 20 });
    });
    return y + Math.ceil(all.length / 2) * 74 + 8;
  }
  if (is("ribbonRack")) {
    const step6 = w / Math.max(1, all.length);
    all.forEach((o, i) => {
      const medal = o.querySelector(".ribbon");
      if (medal) pen.medal(x + step6 * (i + 0.5), y + 30, Math.min(27, step6 * 0.4), medal);
      pen.write(say(o.querySelector(".ordinal")), x + step6 * (i + 0.5), y + 76, { size: 20, align: "center", color: boardSoft });
    });
    return y + 98;
  }
  if (is("paintBand")) {
    const each = Math.min(58, w / Math.ceil(all.length / 2)), row2 = Math.floor(w / each);
    all.forEach((o, i) => {
      const left2 = x + (i % row2) * each, top3 = y + Math.floor(i / row2) * each;
      if (o.classList.contains("selected")) pen.block(left2, top3, each - 6, each - 6, "#ffffff", 10);
      pen.block(left2 + 4, top3 + 4, each - 14, each - 14, o.style.getPropertyValue("--tone"), 7);
    });
    return y + Math.ceil(all.length / row2) * each + 8;
  }
  if (is("cardCopy", "touchShiftInfo") || !all.length || [...node.childNodes].some((o) => o.nodeType === 3 && o.data.trim())) {
    const s = say(node);
    return s ? pen.paragraph(s, x, y + 6, w, { most: 7 }) + 12 : y;
  }
  for (const o of all) y = drawSheet(pen, o, x, y, w);
  return y;
}

/** The menu in front of the player: its list, what goes with the chosen line, a word now and then, and the hands' pointers. */
class VRMenu {
  constructor(vr) {
    this.vr = vr;
    this.menu = vr.g.menu;
    this.root.name = "boards";
    this.root.add(this.list.mesh, this.sheet.mesh, this.note.mesh, this.beam, this.dot);
    this.beam.renderOrder = 1002;
    this.dot.renderOrder = 1003;
    // Whatever changes on the page's menu changes here.
    new MutationObserver(() => this.stale = true).observe(this.menu.root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "style", "aria-disabled"] });
  }
  root = new T91.Group();
  list = new VRBoard(38.5, 50);
  sheet = new VRBoard(36.5, 46);
  note = new VRBoard(42, 11);
  beam = new T91.Mesh(new T91.BoxGeometry(0.0026, 0.0026, 1).translate(0, 0, -0.5), new T91.MeshBasicMaterial({ color: 16777215, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  dot = new T91.Mesh(new T91.CircleGeometry(0.0062, 20), new T91.MeshBasicMaterial({ color: 16777215, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  stale = true;
  painted = -Infinity;
  /** The first line of a long list that shows. */
  top = 0;
  shown = 0;
  /** A board the game itself has up in place of a menu: loading, or the grid. */
  plate = null;
  hovered = null;
  hand = null;
  drag = null;
  /** Where the pointer was as the stick moved through the lines. Until it's pointed elsewhere, the stick has the say. */
  resting = null;
  spot = null;
  said = { text: "", until: 0 };
  get open() { return !!(this.plate || this.menu.panel); }
  /** `stays`: whether it's still true. */
  tell(text2, seconds = 3, stays = null) {
    this.said = { text: text2, until: performance.now() + seconds * 1000, stays };
    this.note.paint((pen) => {
      const some = pen.lines(text2, pen.w - 70, 28, 700, 3), h = some.length * 38 + 34;
      some.forEach((s, i) => pen.write(s, pen.w / 2, 36 + i * 38, { size: 28, align: "center" }));
      pen.back(h, "#ffb33e");
      return h;
    });
  }
  show(plate) {
    this.plate = plate;
    this.stale = true;
  }
  rest(now) {
    this.hovered = null;
    this.resting = { spot: this.spot, until: now + 900 };
  }
  close() {
    this.hovered = this.drag = this.resting = this.spot = null;
    this.list.mesh.visible = this.sheet.mesh.visible = false;
  }
  /** `far`: how far off the boards stand. `aside`: to the left and right of what there is to see, or in the middle of it. */
  update(now, far, aside) {
    const { list, sheet, note } = this;
    if (!this.open) this.close();
    else if (this.stale && now - this.painted > 45) {
      this.stale = false;
      this.painted = now;
      // Another menu, or the same one opened again.
      const about2 = this.plate ?? this.menu.panel, fresh = this.about !== about2;
      this.about = about2;
      if (this.plate) {
        list.paint((pen) => this.plate.draw(pen, list));
        sheet.mesh.visible = false;
      } else {
        if (fresh) this.hovered = null;
        list.paint((pen) => this.drawList(pen));
        this.drawSide();
      }
      if (fresh) {
        list.height = list.used;
        sheet.height = sheet.used;
      }
    }
    if (list.mesh.visible) {
      const both = sheet.mesh.visible, split2 = this.plate ? 0 : aside || both ? 19.8 : 0, side2 = dir === "rtl" ? -1 : 1;
      list.stand(-split2 * side2, this.plate?.pitch ?? -1, far);
      if (both) {
        sheet.height ||= sheet.used;
        sheet.stand(split2 * side2, -1, far);
      }
    }
    note.mesh.visible = now < this.said.until && this.said.stays?.() !== false;
    if (note.mesh.visible) note.stand(0, list.mesh.visible ? 23 : 12, far * 0.97);
  }
  drawSide() {
    const { body } = this.menu, { sheet } = this;
    if (!body?.textContent.trim() && !body?.querySelector("canvas")) {
      sheet.mesh.visible = false;
      sheet.height = 0;
      return;
    }
    sheet.paint((pen) => {
      let y = 34;
      for (const o of body.children) y = drawSheet(pen, o, 34, y, pen.w - 68);
      pen.back(y + 20);
      return y + 20;
    });
  }
  drawList(pen) {
    const m = this.menu, p = m.panel, { list } = this, w = pen.w, all = m.items, say = (o) => o?.textContent.trim() ?? "";
    const zone = (x, y, w2, h, more) => list.zones.push({ x: dir === "rtl" ? w - x - w2 : x, y, w: w2, h, ...more });
    let y = 30;
    if (m.name === "title") {
      pen.write("GRAND", 34, 78, { size: 88, weight: 900, italic: true, color: boardHot, spaced: -4 });
      pen.write("TORQUE", 34, 158, { size: 88, weight: 900, italic: true, spaced: -4 });
      pen.write("by GPT-6.3 Astra persistent", 38, 220, { size: 23, weight: 600, color: boardSoft });
      y = 252;
    } else {
      const over = say(m.root.querySelector(".head .eyebrow")), head = say(m.root.querySelector(".head .heading")), room2 = p.back ? w - 210 : w - 68;
      if (over) pen.write(over, 34, y + 12, { size: 22, spaced: 2, color: boardSoft, upper: true, most: room2 });
      y += over ? 36 : 4;
      y = pen.paragraph(head, 34, y, room2, { size: 43, weight: 800, color: boardPaper, most: 2, gap: 1.12 }) + 14;
      if (p.back) {
        pen.block(w - 158, 32, 126, 50, "#1d3341", 9);
        pen.arrow(w - 136, 57, -1, 13);
        pen.write(t("menu.back"), w - 82, 57, { size: 24, align: "center", most: 84 });
        zone(w - 170, 16, 170, 82, { press: () => m.action("back") });
      }
    }
    const foot = this.vr.hands.here ? 58 : 26, detail = m.detail?.textContent.trim() ?? "", tall = (s) => s ? Math.min(4, pen.lines(s, w - 92, 25, 500).length) * 33 + 22 : 0, about2 = tall(detail);
    // Room for the longest of the notes, so that the list is as long whichever line is chosen.
    if (this.notes?.panel !== p) this.notes = { panel: p, tall: Math.max(0, ...p.choices.map(({ detail: s = p.info }) => tall(typeof s === "function" ? s() : s))) };
    const rowH = 63, step6 = rowH + 5, room = Math.max(3, Math.floor((pen.h - y - Math.max(about2, this.notes.tall) - foot - 30) / step6)), count2 = this.shown = Math.min(all.length, room);
    // The list goes along with the stick, a line ahead of it. It never moves away under a pointer.
    if (this.hovered !== m.index || m.index < this.top || m.index >= this.top + count2) {
      if (m.index < this.top + 1) this.top = m.index - 1;
      if (m.index > this.top + count2 - 2) this.top = m.index - count2 + 2;
    }
    this.top = clamp(this.top, 0, all.length - count2);
    for (let i = this.top; i < this.top + count2; i++) {
      const item = all[i], on = i === m.index, muted = item.classList.contains("muted"), mid2 = y + rowH / 2, x = 22, wide = w - 44;
      pen.c.globalAlpha = muted ? 0.45 : 1;
      if (on) {
        const paint2 = pen.c.createLinearGradient(0, 0, w, 0);
        paint2.addColorStop(0, "#fb4426");
        paint2.addColorStop(1, "#d02f14");
        pen.block(x, y, wide, rowH, paint2, 5);
      } else pen.block(x, y, wide, rowH, "#122431", 5);
      let from = x + 20;
      const dial2 = item.querySelector(".dial"), ink8 = item.querySelector(".swatch"), ordinal = item.querySelector(".ordinal"), medal = item.querySelector(".ribbon");
      if (dial2) {
        pen.icon(dial2, from, mid2 - 16, 32, on ? "#ffffff" : "#9fd4d8");
        from += 48;
      }
      if (ink8) {
        pen.c.fillStyle = item.style.getPropertyValue("--inkmark");
        pen.c.beginPath();
        pen.c.arc(dir === "rtl" ? w - from - 14 : from + 14, mid2, 14, 0, TAU);
        pen.c.fill();
        pen.c.strokeStyle = "#ffffff99";
        pen.c.lineWidth = 2;
        pen.c.stroke();
        from += 44;
      }
      if (ordinal) {
        pen.write(say(ordinal), from, mid2, { size: 23, color: on ? "#ffe1da" : boardSoft });
        from += 42;
      }
      const value = item.querySelector(".readout"), prev = item.querySelector(".prev"), tag = say(item.querySelector(".tag")), end2 = x + wide;
      const right2 = value ? prev ? 300 : 220 : tag ? 190 : medal ? 60 : 46;
      pen.write(say(item.querySelector(".label")), from, mid2 + 1, { size: 31, most: end2 - right2 - from - 8 });
      zone(x, y - 2, wide, step6, { row: i, press: () => { m.focus(i, false, false); m.action("ok"); } });
      if (value) {
        const portion = item.querySelector(".portion"), left2 = end2 - right2;
        if (prev) {
          pen.arrow(left2 + 26, mid2, -1, 14);
          pen.arrow(end2 - 26, mid2, 1, 14);
          pen.write(say(value), left2 + right2 / 2, mid2 - (portion ? 6 : 0), { size: 28, align: "center", most: right2 - 104 });
          const turn2 = (n) => () => { m.focus(i, false, false); m.adjust(n); };
          if (portion) {
            const bar = { x: left2 + 58, w: right2 - 116 }, set2 = (px2) => {
              m.focus(i, false, false);
              const at3 = dir === "rtl" ? w - px2 : px2;
              p.choices[i].set?.(clamp((at3 - bar.x) / bar.w));
              m.refresh();
            };
            pen.block(bar.x, mid2 + 17, bar.w, 7, "#ffffff40", 4);
            pen.block(bar.x, mid2 + 17, bar.w * (parseFloat(portion.style.width) || 0) / 100, 7, on ? "#ffffff" : boardHot, 4);
            zone(bar.x - 6, y - 2, bar.w + 12, step6, { row: i, press: set2, drag: set2 });
          }
          zone(left2, y - 2, 58, step6, { row: i, press: turn2(-1) });
          zone(end2 - 58, y - 2, 58, step6, { row: i, press: turn2(1) });
        } else pen.write(say(value), end2 - 20, mid2, { size: 27, align: "end", most: right2 - 24 });
      } else if (tag) pen.write(tag, end2 - 20, mid2, { size: 24, align: "end", color: on ? "#fff1dd" : "#ffd39a", most: right2 - 24 });
      else if (medal) pen.medal(end2 - 34, mid2, 17, medal);
      else if (!muted) pen.arrow(end2 - 26, mid2, 1, 11, on ? "#ffffff" : "#7f97a4");
      pen.c.globalAlpha = 1;
      y += step6;
    }
    // More above or below: point there, or go there with the stick.
    const more = (up2) => {
      const at3 = up2 ? y - count2 * step6 - 7 : y + 7, c = pen.c;
      c.fillStyle = "#9fd4d8";
      c.beginPath();
      c.moveTo(w / 2 - 15, at3 + (up2 ? 5 : -5));
      c.lineTo(w / 2 + 15, at3 + (up2 ? 5 : -5));
      c.lineTo(w / 2, at3 + (up2 ? -5 : 5));
      c.fill();
      zone(0, at3 - 16, w, 32, { press: () => m.focus(clamp(m.index + (up2 ? -count2 : count2), 0, all.length - 1), true) });
    };
    if (this.top > 0) more(true);
    if (this.top + count2 < all.length) more(false);
    y += this.top + count2 < all.length ? 18 : 6;
    if (detail) {
      pen.block(30, y + 6, 4, about2 - 18, "#5d7583", 2);
      pen.paragraph(detail, 48, y + 4, w - 92, { size: 25, most: 4, gap: 1.32 });
      y += about2;
    }
    if (this.vr.hands.here) {
      let x = 32;
      const hint = (key2, text2) => {
        pen.face(22, 700);
        const k = pen.c.measureText(key2).width + 18;
        pen.block(x, y + 9, k, 34, "#e9eee9", 6);
        pen.write(key2, x + k / 2, y + 27, { size: 22, align: "center", color: "#13202b" });
        pen.write(text2, x + k + 10, y + 27, { size: 22, weight: 500, color: boardSoft });
        pen.face(22, 500);
        x += k + 34 + pen.c.measureText(text2).width;
      };
      hint(t("vr.trigger"), t("menu.choose"));
      if (p.back) hint("B", t("menu.back"));
      y += 46;
    } else y += 8;
    pen.back(y + 12);
    return y + 12;
  }
  /** What the hands point at. Gives back whether anything has been chosen. */
  point(now, hands) {
    const pointing = hands.pair.filter((h) => h.points && h.seen);
    this.hand = pointing.find((h) => h.edge) ?? (pointing.includes(this.hand) ? this.hand : pointing.at(-1)) ?? null;
    const h = this.hand, on = !!h && this.open && !this.plate?.quiet;
    this.beam.visible = on;
    this.dot.visible = false;
    if (!on) return;
    const hit2 = this.spot = this.touch(h.from, h.along), far = hit2 ? hit2.far : this.list.mesh.scale.x * 1.1;
    this.beam.position.copy(h.from);
    this.beam.quaternion.setFromUnitVectors(vrSpot.set(0, 0, -1), h.along);
    this.beam.scale.z = far;
    this.beam.material.opacity = hit2 ? 0.62 : 0.26;
    if (hit2) {
      this.dot.visible = true;
      this.dot.position.copy(h.from).addScaledVector(h.along, far * 0.995);
      this.dot.quaternion.copy(hit2.board.mesh.quaternion);
      this.dot.scale.setScalar(hit2.board.mesh.scale.x * (h.down(handBit.trigger) ? 0.75 : 1));
    }
    if (this.drag) {
      if (!h.down(handBit.trigger)) this.drag = null;
      else {
        // Only its own board moves a slider, not the one beside it.
        const at3 = this.drag.board.meet(h.from, h.along);
        if (at3) this.drag.set(at3.x);
      }
      return;
    }
    if (this.resting) {
      const o = this.resting, pull = h.hit(handBit.trigger);
      // A hand shakes as its thumb pushes the stick.
      if (o.until && now > o.until) Object.assign(o, { spot: hit2, until: 0 });
      if (!hit2 || hit2.board === o.spot?.board && Math.hypot(hit2.x - o.spot.x, hit2.y - o.spot.y) < (o.until && !pull ? 70 : 28)) {
        if (pull) this.vr.g.action("ok", -1, "xr");
        return;
      }
      this.resting = null;
    }
    const zone = hit2?.board.zone(hit2.x, hit2.y), row2 = zone?.row ?? null;
    if (row2 !== this.hovered) {
      this.hovered = row2;
      this.since = now;
      if (zone) h.feel(0.12, 9);
    } else if (row2 !== null && this.since && now - this.since > 60) {
      // Settled on a line, not passing over it: a car to look at may have to be put together.
      this.since = 0;
      if (row2 !== this.menu.index) this.menu.focus(row2, true, false);
    }
    if (h.hit(handBit.trigger) && zone) {
      h.feel(0.4, 18);
      this.since = 0;
      this.drag = zone.drag ? { board: hit2.board, set: zone.drag } : null;
      zone.press(hit2.x);
    }
  }
  touch(from, along) {
    return [this.list, this.sheet].map((b) => b.meet(from, along)).filter(Boolean).sort((a, b) => a.far - b.far)[0] ?? null;
  }
}

/** What's on the dash while racing: place, lap, time, speed and what matters just now. */
class VRDash {
  constructor(seat2) {
    this.seat = seat2;
    this.card = this.screen(512, 384, 0.27, 0.2, 0, 0.13, -0.86);
    this.strip = this.screen(640, 236, 0.352, 0.13, 0.44, -0.292, -0.78);
    this.strip.rotation.set(0.31, -0.5, 0, "YXZ");
  }
  last = -Infinity;
  screen(w, h, width, height3, x, y, z) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const map = new T91.CanvasTexture(canvas);
    map.colorSpace = T91.SRGBColorSpace;
    map.anisotropy = 4;
    const screen = new T91.Mesh(new T91.PlaneGeometry(width, height3), new T91.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    screen.renderOrder = 990;
    screen.position.set(x, y, z);
    screen.visible = false;
    screen.pen = new VRPen(canvas);
    this.seat.add(screen);
    return screen;
  }
  hide() {
    this.card.visible = this.strip.visible = false;
  }
  update(vr, now) {
    const g = vr.g, w = g.world, c = g.player, a = c.timing, sea = "#79f4da";
    this.strip.position.x = c.entry.model === "vela" ? 0.53 : 0.44;
    // Three, two, one: where the driver looks anyway.
    const count2 = vr.waiting ? "" : g.count < 0 ? String(Math.ceil(-g.count)) : w.time < 0.9 ? t("hud.go") : "";
    this.card.visible = !!count2;
    if (this.counted !== count2) {
      this.counted = count2;
      if (count2) {
        const { pen } = this.card, go = g.count >= 0;
        pen.c.clearRect(0, 0, pen.w, pen.h);
        pen.block(0, 0, pen.w, pen.h, "#071521d8", 40);
        pen.write(count2, pen.w / 2, pen.h / 2 + 8, { size: go ? 190 : 300, weight: 900, italic: true, align: "center", color: go ? sea : boardPaper, most: pen.w - 40 });
        this.card.material.map.needsUpdate = true;
      }
    }
    if (now >= this.last && now - this.last < 90) return;
    this.last = now;
    const warning = this.word(vr, w, c);
    this.strip.visible = !!warning || !vr.minimal;
    if (!this.strip.visible) return;
    const { pen } = this.strip, line5 = warning ? "#ffb33e" : sea;
    const lap = a.lap + 1, best = Number.isFinite(a.best) && t("lap.best", { time: formatTime(a.best, 2) });
    const delta = g.hud.timing?.delta, sector = g.hud.attempt;
    const live = w.spec.rule === "trial" && Number.isFinite(delta) ? (delta > 0 ? "+" : "") + delta.toFixed(3) + " s" :
      w.spec.id === "practice" && sector ? sector.result ? formatTime(sector.result.time) : t("sector.remain", { n: Math.max(0, Math.ceil(sector.end - a.credit)) }) : "";
    const hz = vr.session?.frameRate, rate = (vr.showRate ?? g.settings.fps) && vr.measured ? vr.measured + " FPS" + (hz ? " / " + Math.round(hz) + " Hz" : "") : "";
    const place3 = w.order.length > 1 ? "P" + a.rank + " / " + w.order.length : t("hud.best") + " " + formatTime(a.best, 1);
    const laps = t("lap.now", { n: w.spec.laps ? Math.min(w.spec.laps, lap) + "/" + w.spec.laps : lap });
    const clock2 = formatTime(w.goal ? Math.max(0, duration(w) - w.time) : w.time - a.lapStart, 1);
    const foot = warning || rate || live || best || "B  " + t("menu.pause");
    const key2 = [place3, laps, clock2, Math.round(c.speed * 3.6), foot].join("|");
    if (key2 === this.key) return;
    this.key = key2;
    pen.c.clearRect(0, 0, pen.w, pen.h);
    pen.write(place3, 34, 52, { size: 50, weight: 800, color: sea, most: 270 });
    pen.write(laps, pen.w - 34, 52, { size: 38, align: "end", color: boardSoft, most: 270 });
    pen.write(clock2, 34, 122, { size: 54, weight: 800, most: 270 });
    pen.write(Math.round(c.speed * 3.6) + " " + t("hud.speed"), pen.w - 34, 122, { size: 48, align: "end", most: 290 });
    pen.write(foot, pen.w / 2, 194, { size: 36, align: "center", color: warning ? "#ffd27d" : boardSoft, most: pen.w - 50 });
    pen.back(pen.h, line5);
    this.strip.material.map.needsUpdate = true;
  }
  /** What the driver should know now, if anything. */
  word(vr, w, c) {
    const a = c.timing, j = c.service, track = w.track, now = performance.now();
    // Asleep, put down, or bare hands in their place: none of those can drive. With one of two gone, so is a pedal.
    const awake = vr.hands.pair.filter((h) => h.here && !h.bare).length;
    if (vr.hands.driving && (!awake || awake < 2 && now - vr.hands.paired < 8000)) return t("vr.wake");
    if (a.finish >= 0) return t("hud.over");
    if (c.reset > 0) return t("hud.resetting");
    if (a.wrong > 0.8) return t("hud.wrong");
    if (a.off > 2 && c.speed < 4) return t("hud.recover");
    if (vr.radio && now < vr.radio.until) return vr.radio.text;
    if (c.shield > 0) return protectedLabel(c);
    if (w.spec.service) {
      const rel = track.rel(c.s), distance4 = (rel <= enterUntil ? 0 : track.L) + pit.entry - rel;
      if (j.state === "request") {
        const target = rel > pit.entry - 60 && rel < enterUntil ? t(track.dir === 1 ? "pit.right" : "pit.left") : Math.ceil(distance4) + " m";
        return t("hud.pit") + " · " + target + " · " + t("tyre." + j.tyre);
      }
      if (j.state === "box") return t("hud.leave", { seconds: Math.max(0, pit.stop - j.elapsed).toFixed(1) });
      if (j.state === "in") return t("hud.limiter") + " · " + t("hud.assigned", { number: boxNumber(w, c) });
      if (j.state === "leave") return t(inTraffic(w, c, rel) ? "pit.wait" : "pit.exit");
      if (distance4 > 0 && distance4 < 290) return t("pit.call");
    }
    // Nobody has taken the wheel or touched the stick yet.
    if (!vr.hands.steered && vr.hands.live && w.time > 2.5 && c.speed > 3) return t("control.steer") + ":  " + t("vr.grips") + " / " + t("key.left");
    const speed = brakeTo(w, c);
    if (speed) return t("hud.approach", { speed });
    if (w.goal) return this.lesson(w, c);
    const last = a.laps.at(-1);
    return last && w.time - last.end < 5 ? formatTime(last.time) : "";
  }
  /** How a lesson is going, in the words the screen has for it. */
  lesson(w, c) {
    const said = [], quiet = new Proxy({ W: 1280, H: 720, tall: false, text: (s) => said.push(String(s)) }, { get: (o, k) => k in o ? o[k] : k === "g" ? new Proxy({}, { get: () => () => {}, set: () => true }) : () => {} });
    try {
      testHUD(quiet, w, c, { count: 1 });
    } catch {}
    return said.slice(0, 2).filter(Boolean).map((s) => dir === "rtl" ? "\u2068" + s + "\u2069" : s).join("   ·   ") || t("goal." + w.goal.test.id);
  }
}


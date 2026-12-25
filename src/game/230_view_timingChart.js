// src/view/timingChart.ts
var vermilion = "#ff7959";
var aqua2 = "#61e7d8";
var light3 = "#f9f8ef";
var quiet = "#a7b5bc";
var TimingChart = class {
  constructor(parent, course2, seek) {
    this.course = course2;
    const p = this.root = div(parent, "telemetry");
    const head = div(p, "timeStamps");
    for (let i = 0; i < 2; i++) {
      const row2 = div(head, "timedRun");
      row2.style.setProperty("--run", i ? aqua2 : vermilion);
      this.heads.push(div(row2, "runTitle"));
      this.values.push(span(row2, "runValue"));
    }
    const strip2 = div(p, "timedSectors");
    for (let i = 0; i < 3; i++) this.split.push(div(strip2, "timedSector"));
    this.canvas = dom("canvas", "timedPlot", p);
    this.canvas.setAttribute("role", "img");
    this.canvas.setAttribute("aria-label", t("menu.compare"));
    const foot2 = div(p, "finding");
    this.statement = div(foot2, "observation");
    this.measure = div(foot2, "timeReadout");
    const move = (e2) => {
      const r = this.canvas.getBoundingClientRect();
      const { lo, hi } = this.drag ?? this.range;
      seek(lo + clamp(((e2.clientX - r.x) / r.width - 0.113) / 0.865) * (hi - lo));
    };
    this.canvas.onpointerdown = (e2) => {
      if (e2.button || !e2.isPrimary) return;
      e2.stopPropagation();
      e2.preventDefault();
      this.drag = this.range;
      this.canvas.setPointerCapture(e2.pointerId);
      move(e2);
    };
    this.canvas.onlostpointercapture = () => this.drag = void 0;
    this.canvas.onpointermove = (e2) => {
      if (this.canvas.hasPointerCapture(e2.pointerId)) move(e2);
    };
  }
  course;
  root;
  heads = [];
  values = [];
  statement;
  split = [];
  canvas;
  range = { lo: 0, hi: 0 };
  drag;
  measure;
  draw(s, left2, right2, names2, focus = "lap") {
    const { course: course2 } = this;
    const { lo, hi } = this.range = this.drag ?? plotWindow(course2.L, course2.sections, s, focus);
    const fact = compareFact(left2, right2, s, this.range);
    const runs = [left2, right2], now = runs.map((a2) => a2.read(s)), segment = +(s >= course2.sections[0]) + +(s >= course2.sections[1]);
    for (const i of [0, 1]) {
      const sample = now[i];
      this.heads[i].replaceChildren();
      const code2 = span(this.heads[i], "runID", i ? "B" : "A");
      code2.dir = "ltr";
      span(this.heads[i], "", names2[i]);
      this.values[i].textContent = formatTime(runs[i].trace.time);
      this.values[i].dir = "ltr";
    }
    this.split.forEach((a2, i) => {
      a2.classList.toggle("here", i === segment);
      const delta = left2.trace.sectors[i] - right2.trace.sectors[i];
      a2.replaceChildren();
      span(a2, "", t("hud.sector", { n: i + 1 }));
      const v = span(a2, "lapGap", Number.isFinite(delta) ? signed2(delta) : "—");
      v.dir = "ltr";
      v.style.color = delta > 0 ? vermilion : aqua2;
    });
    this.statement.replaceChildren();
    const factMeter = span(this.statement, "factMeter");
    if (fact.ref !== void 0) {
      for (const [i, station] of [fact.s, fact.ref].entries()) {
        const pair = span(factMeter, "brakePoint", (i ? "B  " : "A  ") + t("lap.distance", { n: station }));
        pair.dir = "ltr";
        pair.style.color = i ? aqua2 : vermilion;
      }
    } else factMeter.textContent = t("lap.location", { n: fact.s });
    span(this.statement, "factText", t("lap." + fact.kind, { n: fact.n }));
    this.measure.textContent = signed2(now[0].elapsed - now[1].elapsed) + " s";
    this.measure.dir = "ltr";
    const a = this.canvas;
    if (!a.clientWidth || !a.clientHeight) return;
    a.width = Math.round(a.clientWidth * devicePixelRatio);
    a.height = Math.round(a.clientHeight * devicePixelRatio);
    const c = a.getContext("2d"), W = 1030, H = 512;
    c.setTransform(a.width / W, 0, 0, a.height / H, 0, 0);
    const x0 = 0.113 * W, x1 = 0.978 * W, x = (s2) => x0 + (x1 - x0) * (s2 - lo) / (hi - lo);
    const size4 = clamp(Math.min(a.clientWidth * 0.027, a.clientHeight * 0.079), 12, 30);
    const sparse = a.clientWidth < 392, shallow = a.clientHeight < 155;
    const title2 = (label2, xx, yy, color5 = light3, align = "left", max11 = 190, px2 = size4) => {
      c.save();
      c.setTransform(a.width / a.clientWidth, 0, 0, a.height / a.clientHeight, 0, 0);
      c.textAlign = align;
      c.font = "bold " + px2 + 'px "Liberation Sans Narrow","Arial Narrow",Arial,sans-serif';
      c.textBaseline = "middle";
      const glyph6 = c.measureText(label2);
      const baseline = clamp(yy * a.clientHeight / H, glyph6.actualBoundingBoxAscent + 0.5, a.clientHeight - glyph6.actualBoundingBoxDescent - 0.5);
      c.fillStyle = color5;
      c.fillText(label2, xx * a.clientWidth / W, baseline, max11 * a.clientWidth / W);
      c.restore();
    };
    const top3 = shallow ? 80 : 68, base2 = 243, series2 = runs.map((run) => focus === "lap" ? run.points : run.between(lo, hi));
    let localMax = 0, localMin = Infinity;
    for (const points of series2) for (const p of points) {
      localMin = Math.min(localMin, p.kmh);
      localMax = Math.max(localMax, p.kmh);
    }
    const min5 = focus === "detail" ? Math.max(0, 10 * Math.floor(localMin / 10) - 10) : 0;
    const step6 = focus === "detail" ? Math.max(10, 5 * Math.ceil((localMax + 5 - min5) / 20)) : Math.max(20, 10 * Math.ceil(localMax / 40));
    const speed = (kmh) => base2 - clamp((kmh - min5) / (step6 * 4)) * (base2 - top3);
    c.fillStyle = "#07131bc9";
    c.fillRect(x0, top3, x1 - x0, base2 - top3);
    for (const yy of [307, 419]) {
      c.fillRect(x0, yy - 39, x1 - x0, 78);
    }
    for (let i = 0; i <= 4; i++) {
      const mark = lo + (hi - lo) * i / 4, pos = x(mark);
      c.fillStyle = "#e7f8ff25";
      c.fillRect(pos, top3, 1.2, 458 - top3);
      if (i < 4 && i > 0 && (!sparse || i === 2)) title2(Math.round(mark) + " m", pos, H - 25, quiet, "center", 170, size4 * 0.85);
      const h = speed(min5 + step6 * i);
      c.fillRect(x0, h, x1 - x0, 1.25);
      if (!shallow || i % 2 === 0) title2(String(min5 + step6 * i), x0 - 16, h, quiet, "right", 92, size4 * 0.86);
    }
    title2(Math.round(lo) + " m", x0, H - 25, quiet, "left", sparse ? 216 : 128, size4 * 0.85);
    title2(Math.round(hi) + " m", x1, H - 25, quiet, "right", sparse ? 216 : 128, size4 * 0.85);
    for (const s0 of course2.sections) if (s0 > lo && s0 < hi) {
      c.fillStyle = "#ffde804d";
      c.fillRect(x(s0) - 1, top3, 2, 458 - top3);
    }
    for (let i = 0; i < 2; i++) {
      const ink7 = i ? aqua2 : vermilion, p = series2[i];
      title2((i ? "B  " : "A  ") + Math.round(now[i].kmh) + " km/h", x0 + i * 271, 34, ink7, "left", 258, size4 * 1.04);
      c.strokeStyle = c.fillStyle = ink7;
      c.lineWidth = i ? 4.6 : 5.4;
      c.lineJoin = "round";
      c.setLineDash(i ? [15, 10] : []);
      c.beginPath();
      for (const n of p) c.lineTo(x(n.s), speed(n.kmh));
      c.stroke();
      c.setLineDash([]);
      for (const [key2, centre3] of [["gas", 307], ["brake", 419]]) {
        if (!i) title2(t(key2 === "gas" ? "lap.throttle" : "lap.brake"), x0 - 10, centre3, light3, "right", 99, size4 * 0.92);
        const y = centre3 + (i ? 37 : -2);
        c.beginPath();
        c.moveTo(x0, y);
        for (const n of p) c.lineTo(x(n.s), y - clamp(n[key2]) * 35);
        c.lineTo(x1, y);
        c.closePath();
        c.fillStyle = ink7;
        c.globalAlpha = 0.749;
        c.fill();
        c.globalAlpha = 1;
        c.fillStyle = ink7;
        c.fillRect(x0, y - 1, x1 - x0, 1);
      }
    }
    if (fact.ref !== void 0) {
      for (const [i, m] of [fact.s, fact.ref].entries()) {
        const sign = i ? -1 : 1, u = x(m), v = i ? 458 : 380;
        c.fillStyle = light3;
        c.strokeStyle = "#09131c";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(u, v + sign * 7);
        c.lineTo(u - 9, v - sign * 7);
        c.lineTo(u + 9, v - sign * 7);
        c.closePath();
        c.fill();
        c.stroke();
      }
    }
    title2(t("lap.distance", { n: Math.round(s) }), x1, 34, light3, "right", 298, size4 * 1.04);
    const cursor2 = x(s);
    c.fillStyle = light3;
    c.fillRect(cursor2 - 1.68, top3 - 6, 3.36, 467 - top3);
    for (const [i, v] of now.entries()) {
      c.fillStyle = i ? aqua2 : vermilion;
      c.strokeStyle = "#030b12";
      c.lineWidth = 3;
      const y = speed(v.kmh);
      c.beginPath();
      if (i) c.rect(cursor2 - 6, y - 6, 12, 12);
      else c.arc(cursor2, y, 9, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      for (const [u, m] of [[v.gas, 307], [v.brake, 419]]) {
        const sign = fact.ref === void 0 ? 0 : x(i ? fact.ref : fact.s) - cursor2;
        const width = sparse ? 115 : 94;
        const side2 = cursor2 > x1 - width - 12 ? -1 : cursor2 < x0 + width + 12 ? 1 : sign > 0 ? -1 : 1;
        const dx2 = cursor2 + side2 * 16;
        c.fillStyle = "#09141ce6";
        c.fillRect(dx2 + (side2 > 0 ? -6 : 6 - width), m + (i ? 1 : -38), width, 37);
        title2(Math.round(100 * u) + "%", dx2, m + (i ? 20 : -20), i ? aqua2 : vermilion, side2 > 0 ? "left" : "right", width - 12, size4 * 0.827);
      }
    }
  }
};


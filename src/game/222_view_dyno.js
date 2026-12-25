// src/view/dyno.ts
var orange2 = "#ff7756";
var aqua = "#7fecd6";
function powerChart(menu, m, setup2, back) {
  const d = cars_default[m], peak = maxima(m, setup2);
  const min5 = Math.ceil(d.idle / 100) * 100, max11 = d.red;
  let rpm = peak.peak, gear = 3;
  const gauge = slider("rpm", t("club.rpm"), min5, max11, 100, () => rpm, (x2) => rpm = x2, t("hud.rev"), peak.peak);
  gauge.detail = t("club.facts");
  const ratio2 = cycle("gear", t("hud.gear"), d.ratios.map((_, i) => i + 1), () => gear, (x2) => gear = x2);
  ratio2.detail = t("club.factsgear");
  const at3 = (n) => {
    rpm = n;
  };
  const choices = [
    gauge,
    ratio2,
    { ...button("rated", () => at3(peak.peak), t("club.kwp")), tag: peak.peak + " " + t("hud.rev") },
    { ...button("pull", () => at3(peak.pull), t("club.peak")), tag: peak.pull + " " + t("hud.rev") },
    button("back", back)
  ];
  const w = 1168, h = 514, l = 104, r = w - 112, y = 42, end2 = h - 76;
  let power, torque, wheel2, velocity2, chart3;
  const fmt = (n) => n.toLocaleString(lang, { maximumFractionDigits: 0 });
  const x = (n) => lerp(l, r, (n - min5) / (max11 - min5));
  const ps = 20 * Math.ceil(d.power / 20), ts = 20 * Math.ceil(d.peak / 20);
  const samples = Array.from({ length: 241 }, (_, i) => curvePoint(m, setup2, 1, lerp(min5, max11, i / 240)));
  const bp = (v) => lerp(end2, y, v / ps), bt = (v) => lerp(end2, y, v / ts);
  const paint2 = () => {
    const point = curvePoint(m, setup2, gear, rpm);
    power.textContent = fmt(point.power) + " kW";
    torque.textContent = fmt(point.torque) + " N·m";
    wheel2.textContent = fmt(point.wheel) + " N·m";
    velocity2.textContent = t("hud.speedguide", { speed: Math.round(point.speed) });
    const g = chart3.getContext("2d");
    const line5 = (a, b, c, d2) => {
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(c, d2);
      g.stroke();
    };
    g.clearRect(0, 0, w, h);
    g.lineWidth = 2;
    g.strokeStyle = "#94bdcc4d";
    g.font = "600 36px " + typeface;
    g.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const yy = lerp(end2, y, i / 4);
      line5(l, yy, r, yy);
      g.fillStyle = orange2;
      g.textAlign = "right";
      g.fillText(fmt(ps * i / 4), l - 17, yy, 81);
      g.fillStyle = aqua;
      g.textAlign = "left";
      g.fillText(fmt(ts * i / 4), r + 17, yy, 83);
    }
    const n = 4;
    g.textAlign = "center";
    g.fillStyle = "#c9d4db";
    for (let j = 0; j <= n; j++) {
      const tick = 100 * Math.round(lerp(min5, max11, j / n) / 100);
      const xx2 = x(tick);
      line5(xx2, y, xx2, end2 + 10);
      g.fillText(fmt(tick), xx2, end2 + 43, 146);
    }
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const series2 of [0, 1]) {
      const tone = series2 ? aqua : orange2;
      g.lineWidth = 8;
      g.strokeStyle = tone;
      g.beginPath();
      for (const v of samples) g.lineTo(x(v.rpm), series2 ? bt(v.torque) : bp(v.power));
      if (series2) g.setLineDash([20, 13]);
      g.stroke();
      g.setLineDash([]);
      if (!series2) {
        g.lineTo(r, end2);
        g.lineTo(l, end2);
        const fade = g.createLinearGradient(0, y, 0, end2);
        fade.addColorStop(0, "#ff714540");
        fade.addColorStop(1, "#ff754701");
        g.fillStyle = fade;
        g.fill();
      }
    }
    const xx = x(rpm);
    g.strokeStyle = "#e9eff3";
    g.lineWidth = 4;
    line5(xx, y - 17, xx, end2 + 14);
    for (const i of [0, 1]) {
      const yy = i ? bt(point.torque) : bp(point.power);
      g.strokeStyle = "#0c161c";
      g.lineWidth = 6;
      g.fillStyle = i ? aqua : orange2;
      g.beginPath();
      if (i) g.rect(xx - 14, yy - 14, 28, 28);
      else g.arc(xx, yy, 17, 0, TAU);
      g.fill();
      g.stroke();
    }
  };
  menu.open({
    name: "dyno",
    title: t("club.graph"),
    sub: window.L.proper(d.name),
    choices,
    info: t("club.gearcalc"),
    back,
    focus: paint2,
    custom: (body) => {
      const c = div(body, "slate");
      div(c, "caption", t("club.full"));
      const series2 = div(c, "series");
      const metric = (key2, kind) => {
        const item = div(series2, "powerCell " + kind);
        span(item, "keyName", key2);
        return span(item, "torqueMetric", "");
      };
      power = metric(t("club.bhp"), "rated");
      torque = metric(t("club.crank"), "pull");
      chart3 = dom("canvas", "torqueCurve", c);
      chart3.width = w;
      chart3.height = h;
      chart3.dataset.native = "true";
      chart3.setAttribute("role", "img");
      chart3.setAttribute("aria-label", t("club.graph"));
      const update = (e2) => {
        const b = chart3.getBoundingClientRect();
        const u = clamp(((e2.clientX - b.left) / b.width * w - l) / (r - l));
        gauge.set(u);
        menu.refresh();
      };
      chart3.onpointerdown = (e2) => {
        if (!e2.isPrimary || e2.button !== 0) return;
        chart3.setPointerCapture(e2.pointerId);
        menu.focus(0, false, false);
        update(e2);
      };
      chart3.onpointermove = (e2) => {
        if (chart3.hasPointerCapture(e2.pointerId)) update(e2);
      };
      wheel2 = labelled(c, t("club.pull"), "").lastElementChild;
      velocity2 = labelled(c, t("club.road"), "").lastElementChild;
    }
  });
}


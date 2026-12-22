// src/view/frameMeter.ts
var ms = (n, d = 1) => Number.isFinite(n) && n >= 0 ? n.toFixed(d) + " ms" : "—";
var pct = (x) => Math.round(x * 100) + "%";
var signed = (x, suffix) => (x < -0.5 ? "−" : x > 0.5 ? "+" : "") + Math.round(Math.abs(x)) + suffix;
var FrameMeter = class {
  constructor(root) {
    this.root = root;
  }
  root;
  nodes = {};
  group = "";
  graph;
  cell(p, key2, label2) {
    const a = div(p, "meterCell");
    if (label2) span(a, "meterKey", label2);
    const v = this.nodes[key2] = span(a, "meterValue");
    v.dataset.metric = key2;
    v.dir = "ltr";
    return v;
  }
  set(k, value) {
    const a = this.nodes[k];
    if (a && a.textContent !== value) a.textContent = value;
  }
  build(key2, site, network, input) {
    const box12 = this.root;
    this.group = key2;
    this.nodes = {};
    box12.dataset.site = site;
    box12.replaceChildren();
    const stats = div(box12, "meterStats");
    this.cell(stats, "fps", document.body.dataset.renderer);
    this.cell(stats, "frame", t("tools.frames"));
    this.cell(stats, "p95", "p95");
    this.cell(stats, "physics", t("tools.stepcost"));
    const sample = this.cell(stats, "latency", t("tools.latency"));
    sample.parentElement.classList.add("meterDelay");
    this.cell(stats, "tick", t("tools.tick"));
    if (network) {
      const connection = div(box12, "meterStats meterLink");
      this.cell(connection, "source", t(input ? "tools.inputage" : "tools.age"));
      this.cell(connection, "arrival", t("tools.arrival"));
    }
    this.graph = dom("canvas", "meterHistory", box12);
    this.graph.width = 450;
    this.graph.height = 36;
    this.graph.setAttribute("aria-hidden", "true");
    if (site === "tools" || site === "free") {
      const controls2 = div(box12, "meterControls");
      div(controls2, "");
      for (const name2 of ["tools.steering", "lap.throttle", "lap.brake"]) div(controls2, "meterKey", t(name2));
      for (const stage of ["raw", "applied"]) {
        div(controls2, "meterKey", t("tools." + stage));
        for (const part of ["Steer", "Gas", "Brake"]) this.cell(controls2, stage + part);
      }
      const more = div(box12, "meterStats meterRoad");
      this.cell(more, "metres", t("lap.here"));
      this.cell(more, "offset", t("tools.offset"));
      this.cell(more, "gate", t("tools.gate"));
      this.cell(more, "slip", t("tools.slip"));
      this.cell(more, "abs", "ABS");
      this.cell(more, "tc", "TC");
    }
  }
  histogram(d) {
    const canvas = this.graph, ctx = canvas.getContext("2d");
    const scale2 = 31 / Math.max(1, d.p95 * 1.18);
    ctx.clearRect(0, 0, 450, 36);
    const start2 = 150 - d.times.length;
    for (let i = 0; i < d.times.length; i++) {
      const ms2 = d.times[i], h = clamp(ms2 * scale2, 1, 36);
      ctx.fillStyle = ms2 > d.p95 ? "#ffce87" : "#84ded0";
      ctx.fillRect((i + start2) * 3, 36 - h, 2, h);
    }
    ctx.fillStyle = "#ffffff9c";
    ctx.fillRect(0, 36 - scale2 * d.p95, 450, 1);
  }
  draw(d, w, c, site) {
    const online = d.age >= 0;
    const key2 = site + Number(online) + Number(d.inputAge);
    if (this.group !== key2) this.build(key2, site, online, d.inputAge);
    this.set("fps", Math.round(d.fps) + " FPS");
    this.set("frame", ms(d.times.at(-1) ?? -1));
    this.set("p95", ms(d.p95));
    this.set("physics", ms(d.physics, 2));
    this.set("latency", "≈ " + ms(d.latency));
    this.set("tick", String(w.tick));
    this.set("source", ms(d.age, 0));
    this.set("arrival", ms(d.since, 0));
    this.histogram(d);
    if (!this.nodes.rawSteer) return;
    this.set("rawSteer", signed(c.raw.steer * 100, "%"));
    this.set("appliedSteer", signed(c.angle * 180 / Math.PI, "°"));
    this.set("rawGas", pct(c.raw.gas));
    this.set("appliedGas", pct(c.gas));
    this.set("rawBrake", pct(c.raw.brake));
    this.set("appliedBrake", pct(c.brake));
    this.set("metres", c.s.toFixed(1) + " m");
    this.set("offset", c.d.toFixed(1) + " m");
    this.set("gate", String(c.timing.gate));
    this.set("abs", pct(c.abs));
    this.set("tc", pct(c.tc));
    this.set("slip", c.slip.toFixed(2));
  }
};


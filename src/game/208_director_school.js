// src/director/school.ts
var name = (n) => t("school.medal" + n);
var car = (a) => a.car || "sera";
function ribbon2(p, n) {
  const e2 = span(p, "ribbon medal" + n, "");
  for (const c of ["band1", "band2", "disc", "centre"]) span(e2, c, "");
  e2.setAttribute("role", "img");
  e2.setAttribute("aria-label", name(n));
  return e2;
}
function sketch(parent, a) {
  const canvas = dom("canvas", "sketch", parent);
  canvas.setAttribute("aria-hidden", "true");
  const g = canvas.getContext("2d"), w = canvas.width = 958, h = canvas.height = 214;
  g.fillStyle = "#101b22";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 22) {
    g.fillStyle = "#ffffff0b";
    g.fillRect(i, 0, 1, h);
    g.fillRect(0, i, w, 1);
  }
  const curve = (n) => a.id === "apex" ? -Math.sin(n * Math.PI) * 72 : a.id === "summit" ? Math.cos(n * TAU) * 51 : 0;
  const y = (x) => h * 0.5 + curve(x / w) + (a.id === "apex" ? 42 : 0);
  g.lineCap = "round";
  g.lineJoin = "round";
  const line5 = (width, color5, f) => {
    g.beginPath();
    for (let i = 0; i <= w; i += 2) g.lineTo(i, f(i));
    g.strokeStyle = color5;
    g.lineWidth = width;
    g.stroke();
  };
  line5(132, "#57636c", y);
  line5(124, "#23343e", y);
  g.setLineDash([15, 19]);
  line5(3.3, "#799099", y);
  g.setLineDash([]);
  const dot6 = (x, y2, rad = 9, col = "#ff713d") => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y2, rad, 0, TAU);
    g.fill();
    g.strokeStyle = "#fff8e9";
    g.lineWidth = 2.51;
    g.stroke();
  };
  const draw = (x, y2, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x - 38, y2 - 16.7, 76, 33.4, 7);
    g.fill();
    g.fillStyle = "#102031";
    g.fillRect(x - 19, y2 - 13, 6, 26);
    g.fillRect(x + 9, y2 - 13, 10, 26);
    g.fillStyle = "#f4eee2";
    g.fillRect(x + 31, y2 - 12, 7, 7);
    g.fillRect(x + 31, y2 + 5, 7, 7);
  };
  let path2 = (x) => y(x);
  if (a.id === "weave") path2 = (x) => y(x) + 28 * Math.cos((x - 192) * Math.PI / 130);
  if (a.id === "rain") path2 = (x) => y(x) - 32 * Math.cos((x - 235) * Math.PI / 258);
  if (a.id === "pass") path2 = (x) => y(x) - 39 * Math.sin(clamp((x - 110) / 646) * Math.PI);
  if (a.id === "apex") path2 = (x) => y(x) + 26 * Math.sin((x - 124) / 231 * Math.PI);
  if (a.id === "summit") path2 = (x) => y(x) + 16 * Math.sin(x / 350 * Math.PI);
  if (a.id === "box") {
    g.fillStyle = "#267d6e";
    g.fillRect(585, h * 0.5 - 48, 232, 96);
    g.fillStyle = "#ff6949";
    g.fillRect(808, h * 0.5 - 53, 11, 106);
    g.strokeStyle = "#ecf9f2";
    g.lineWidth = 4;
    g.strokeRect(585, h * 0.5 - 48, 232, 96);
  }
  if (a.id === "draft") {
    g.fillStyle = "#227b68";
    g.fillRect(139, h * 0.5 - 27, 456, 54);
  }
  if (a.id === "launch") for (const sign of [-1, 1]) for (let x = 140; x < 872; x += 92) dot6(x, y(x) + sign * 52, 7);
  if (a.pools) for (const [i, [s, sign]] of a.pools.entries()) {
    const x = 235 + i * 258;
    g.fillStyle = "#215b7c";
    g.fillRect(x - 47, h * 0.5, 94, 54 * sign);
    g.setLineDash([9, 6]);
    g.lineWidth = 5;
    g.strokeStyle = "#ffd573";
    g.strokeRect(x - 47, h * 0.5, 94, 54 * sign);
    g.setLineDash([]);
  }
  if (a.beats) for (const [i, [station, sec]] of a.beats.entries()) {
    const x = 278 + i * 256;
    g.fillStyle = "#7beee8";
    g.fillRect(x - 8, y(x) - 64, 16, 128);
    g.font = "bold 31px Arial";
    g.textAlign = "center";
    g.fillText(String(sec), x, 35);
  }
  if (a.gates) for (const [i, v] of a.gates.entries()) {
    const x = a.id === "weave" ? 192 + i * 130 : 470 + i * 242;
    for (const d of [-1, 1]) dot6(x, path2(x) + d * 30, 11);
  }
  if (["apex", "launch", "summit", "rain"].includes(a.id)) for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 ? "#142530" : "#fff";
    g.fillRect(863, y(863) - 63 + 9 * i, 9, 9);
    g.fillRect(872, y(863) - 54 + 9 * i, 9, 9);
  }
  g.setLineDash([11, 12]);
  line5(5.2, "#77f8de", path2);
  g.setLineDash([]);
  if (a.id === "pass") draw(466, y(466) + 6, "#328fff");
  if (a.id === "draft") draw(718, y(718), "#e6e2d4");
  draw(a.id === "box" ? 703 : a.id === "draft" ? 280 : 73, path2(a.id === "box" ? 703 : a.id === "draft" ? 280 : 73), cars_default[car(a)].paint);
}
var School = class {
  constructor(g) {
    this.g = g;
  }
  g;
  index = 0;
  get p() {
    return this.g.profile;
  }
  get n() {
    return tests_default.filter((a) => this.p.medals[a.id] > 0).length;
  }
  get count() {
    return t("school.count", { n: this.n, count: tests_default.length });
  }
  label(i) {
    return t("school.test", { n: i + 1, count: tests_default.length });
  }
  hint(a) {
    return t(a.id === "launch" && this.g.input.device === "touch" && this.g.settings.throttle ? "school.launchtouch" : "brief." + a.id);
  }
  range(a, m) {
    if (m === 1) return t("school.clearall");
    const n = m === 2 ? a.silver : a.gold;
    return t(a.accuracy ? a.id === "pulse" ? "school.within" : "school.metres" : "school.limittime", { n });
  }
  preview(body, i, full) {
    const a = tests_default[i];
    const box12 = card(body, t("goal." + a.id), window.L.proper(cars_default[car(a)].name) + "  /  " + t("course." + (a.course || "coast")));
    sketch(box12, a);
    div(box12, "cardCopy", this.hint(a));
    const record2 = this.p.medals[a.id] || 0;
    labelled(box12, t("school.limit"), t("school.seconds", { n: a.seconds }));
    if (full) {
      if (a.accuracy) div(box12, "caption schoolAim", t("school." + (a.id === "box" ? "distance" : a.id === "draft" ? "average" : "maxerror")));
      for (const level of [3, 2, 1]) {
        const row2 = labelled(box12, name(level), this.range(a, level));
        row2.classList.add("medalLine");
        row2.classList.toggle("earned", level <= record2);
        ribbon2(row2, level);
      }
    } else labelled(box12, t("school.best"), name(record2));
  }
  open = () => {
    const g = this.g;
    g.resetUI();
    g.phase = "club";
    g.view.garage.focus("routes");
    const choices = tests_default.map((a, i) => ({
      ...button(a.id, () => this.brief(i), t("school." + a.id), this.label(i)),
      tag: String(a.seconds) + " s"
    }));
    g.menu.open({
      name: "tests",
      className: "academy",
      title: t("menu.test"),
      sub: this.count,
      back: g.clubRoutes,
      focus: (i) => {
        if (i < tests_default.length) {
          this.index = i;
          this.preview(g.menu.body, i, false);
        } else this.plaque(g.menu.body);
      },
      choices: [...choices, button("medals", this.medals, t("school.medals"))]
    });
    tests_default.forEach((a, i) => {
      const row2 = g.menu.items[i], n = this.p.medals[a.id] || 0;
      row2.prepend(span(row2, "ordinal", String(i + 1).padStart(2, "0")));
      if (n) ribbon2(row2, n);
    });
  };
  brief = (i) => {
    const g = this.g;
    g.resetUI();
    this.index = mod(i, tests_default.length);
    g.menu.memory.tests = this.index;
    const a = tests_default[this.index];
    const spec = event({ id: "test", goal: a.id, stock: true, assists: g.settings.assists });
    const shed = g.view.garage;
    g.phase = "options";
    g.likely = { race: () => event({ id: "test", goal: a.id, stock: true, assists: g.settings.assists }) };
    shed.mount(spec.grid[0]);
    shed.focus("car");
    const again = () => this.brief(this.index);
    g.menu.open({ name: "testbrief", className: "academy", back: this.open, sub: this.label(this.index), title: t("school." + a.id), choices: [
      button("play", () => this.start(this.index), void 0, a.speed ? t("school.speed") + "   " + a.speed + " km/h" : t("school.zero")),
      button("assists", () => g.prefs.assists(again)),
      button("medals", () => this.medals(again), t("school.medals")),
      button("test", this.open)
    ], custom: (p) => this.preview(p, this.index, true), defaultIndex: 0, tab: (d) => this.brief(this.index + d) });
  };
  start(i) {
    const g = this.g, a = tests_default[i];
    this.index = i;
    g.enter(event({ id: "test", goal: a.id, stock: true, assists: g.settings.assists }), () => this.brief(i));
  }
  plaque(p) {
    const done = this.n === tests_default.length;
    const box12 = card(p, t("school.award"), this.count);
    box12.classList.toggle("engraved", done);
    const row2 = div(box12, "ribbonRack");
    tests_default.forEach((a, i) => {
      const cell = div(row2, "pin");
      ribbon2(cell, this.p.medals[a.id] || 0);
      span(cell, "ordinal", String(i + 1).padStart(2, "0"));
    });
    div(box12, "cardCopy", t(done ? "school.earned" : "school.require"));
    return box12;
  }
  medals = (back = this.open) => {
    const g = this.g;
    g.resetUI();
    g.phase = "club";
    g.view.garage.focus("lift");
    g.menu.open({ name: "medals", className: "academy", title: t("school.medals"), sub: this.count, back, choices: tests_default.map((a, i) => ({
      ...button(a.id, () => this.brief(i), t("school." + a.id), t("goal." + a.id)),
      tag: name(this.p.medals[a.id] || 0)
    })), custom: (p) => this.plaque(p) });
  };
  finish() {
    const g = this.g, w = g.world, j = w.goal, a = j.test;
    this.index = tests_default.findIndex((d) => d.id === a.id);
    const i = this.index, practice = w.modified || !!g.store.sandbox;
    const old = this.p.medals[a.id] || 0, previous = this.n;
    if (!practice && j.won && j.medal > old) {
      this.p.medals[a.id] = j.medal;
      g.store.save();
    }
    const earned = previous < tests_default.length && this.n === tests_default.length;
    g.resetUI();
    g.phase = "assessment";
    g.sound.effect(j.won ? "ui_success" : "ui_error", 0.53);
    const again = () => this.start(i), next = () => this.brief(i + 1);
    const retry = button("retry", again, t("school.retry"));
    const forward = button("next", next, t("school.next"), t("school." + tests_default[mod(i + 1, tests_default.length)].id));
    const body = (p) => {
      const heading = practice ? t("tools.practice") : j.won ? name(j.medal) : t("fail." + j.reason);
      const top3 = earned ? t("school.award") : j.medal > old && !practice ? t("school.new") : t("school." + a.id);
      const box12 = card(p, heading, top3);
      if (j.won) {
        box12.classList.add("certified");
        ribbon2(box12, j.medal);
      }
      if (earned) div(box12, "cardCopy", t("school.earned"));
      if (practice) div(box12, "cardCopy", t("school.practice"));
      labelled(box12, t("school.time"), formatTime(j.time));
      if (a.id === "box") {
        labelled(box12, t("school.stop"), t("school.meters", { n: (footprint(g.player).s - a.start).toFixed(2) }));
        labelled(box12, t("school.distance"), t("school.meters", { n: j.metric.toFixed(2) }));
      }
      if (a.id === "draft") labelled(box12, t("school.average"), t("school.meters", { n: j.metric.toFixed(2) }));
      if (a.id === "pulse") labelled(box12, t("school.maxerror"), t("school.seconds", { n: j.metric.toFixed(3) }));
      if (!practice) labelled(box12, t("school.best"), name(this.p.medals[a.id] || 0));
      if (!j.won) div(box12, "cardCopy tip", this.hint(a));
    };
    g.menu.open({
      name: "assessment",
      className: "academy",
      title: t(j.won ? "school.clear" : "school.fail"),
      sub: this.label(i),
      back: this.open,
      choices: [...j.won ? [forward, retry] : [retry, forward], button("test", this.open), button("medals", () => this.medals(), t("school.medals")), button("club", g.club)],
      custom: body,
      defaultIndex: 0
    });
  }
};


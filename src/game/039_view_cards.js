// src/view/cards.ts
var credits = (n) => t("club.wallet", { count: n });
var specLine = (m) => t("club.spec", { ...cars_default[m] });
function labelled(p, label2, value, hue = "") {
  const row2 = div(p, "dataRow");
  span(row2, "topic", label2);
  const v = span(row2, "measure", value);
  if (hue) v.style.color = hue;
  return row2;
}
function card(p, title2, top3) {
  p.replaceChildren();
  const c = div(p, "table slate");
  if (top3) div(c, "caption", top3);
  div(c, "cardTitle", title2);
  return c;
}
function caption(p, title2, copy, head) {
  p.replaceChildren();
  const c = div(p, "credit");
  if (head) div(c, "eyebrow", head);
  div(c, "cardTitle", title2);
  div(c, "cardCopy", copy);
  return c;
}
function plot(parent, track, sector = -1) {
  const canvas = dom("canvas", "routePlot", parent);
  const w = canvas.width = 764, h = canvas.height = 287;
  const g = canvas.getContext("2d");
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of track.points) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  const k = Math.min((w - 65) / (x1 - x0), (h - 41) / (z1 - z0));
  const xy = (s) => {
    const p = track.at(s);
    return [w / 2 + (p.x - (x0 + x1) / 2) * k, h / 2 + (p.z - (z0 + z1) / 2) * k];
  };
  g.lineCap = "round";
  g.lineJoin = "round";
  const line5 = (a, b, color5, width) => {
    g.beginPath();
    for (let i = a; i <= b; i += 3) g.lineTo(...xy(i));
    g.lineTo(...xy(b));
    g.strokeStyle = color5;
    g.lineWidth = width;
    g.stroke();
  };
  line5(0, track.L, "#06101d", 16);
  const starts = [0, ...track.sections, track.L];
  for (let i = 0; i < 3; i++) {
    const pigment = sector < 0 ? ["#ff5033", "#f3f4ee", "#9dc3d2"][i] : i === sector ? "#ff4b2c" : "#819298";
    line5(starts[i], starts[i + 1], pigment, 8.4);
  }
  const [cx, cz] = xy(0);
  g.translate(cx, cz);
  g.rotate(track.at(0).yaw);
  g.beginPath();
  g.moveTo(22, 0);
  g.lineTo(-14, -12);
  g.lineTo(-7, 0);
  g.lineTo(-14, 12);
  g.closePath();
  g.fillStyle = "#ffffff";
  g.lineWidth = 6;
  g.strokeStyle = "#12242e";
  g.stroke();
  g.fill();
  return canvas;
}
var recommendation = (weather) => t("hud.recommend", { tyre: t("tyre." + (weather === "wet" ? "wet" : weather === "clear" ? "sport" : "road")) });
function gearing(parent, m, setup2, weather) {
  const c = card(parent, t("setup.speed"), window.L.proper(cars_default[m].name));
  const values = gearSpeed(m, setup2);
  const series2 = div(c, "ratios");
  values.forEach((v, i) => {
    const row2 = div(series2, "speedRow");
    span(row2, "gearNo", String(i + 1));
    const track = div(row2, "gearTrack");
    div(track, "gearFill").style.width = 100 * v / values.at(-1) + "%";
    span(row2, "gearSpeed", t("hud.speedguide", { speed: v }));
  });
  const bias = Math.round(100 * setup2.bias);
  labelled(c, t("setup.share"), t("setup.split", { front: bias, rear: 100 - bias }));
  labelled(c, t("weather." + weather), recommendation(weather), "#f4d291");
}
function leaderboard(p, w, totals) {
  const c = div(p, "slate board");
  const order = totals?.length ? w.order.slice().sort((a, b) => totals[b.entry.id] - totals[a.entry.id]) : w.order;
  const first = order[0].timing.finish;
  div(c, "caption", t(totals ? "tour.podium" : "result.timeleft"));
  for (let j = 0; j < order.length; j++) {
    const car2 = order[j], f = car2.timing.finish;
    const row2 = div(c, "finisher" + (car2.entry.seat >= 0 ? " local" : ""));
    const number2 = span(row2, "rank", String(j + 1));
    const id = span(row2, "carID", String(car2.entry.look.number || cars_default[car2.entry.model].number).padStart(2, "0"));
    id.style.borderColor = car2.entry.look.paint;
    span(row2, "byline", driverName(car2));
    span(row2, "positionTime", totals ? String(totals[car2.entry.id]) : f < 0 ? t("race.distance", { metres: Math.floor(Math.max(0, car2.timing.credit)) }) : j && first >= 0 ? "+" + (f - first).toFixed(3) : formatTime(f));
  }
}
var badges = Object.fromEntries(Object.entries({
  club: "M3 34V13L20 4l17 9v21H3Zm6-1V17h22v16M10 22h20M10 27h20",
  routes: "M4 8l10-4 12 4 10-4v28l-10 4-12-4-10 4V8Zm10-4v28M26 8v28M7 23l7-6 12 4 7-7",
  lift: "M8 34V5m24 0v29M5 18h30M10 27h7m6 0h7M16 26l-4-5m12 5 4-5M13 5h14",
  table: "M4 12h8l3-5h10l3 5h8v20H4V12Zm23 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0Z",
  multi: "M4 33v-4c0-6 4-9 10-9s10 3 10 9v4M20 11a6 6 0 1 0-12 0 6 6 0 1 0 12 0Zm6-4a5 5 0 0 1 0 10m0 4q10 0 10 10",
  settings: "M4 9h8m8 0h16M4 20h17m8 0h7M4 31h4m8 0h20M12 5v8m8-8v8m1 3v8m8-8v8M8 27v8m8-8v8",
  about: "M20 18v11m0-18v1m16 8a16 16 0 1 1-32 0 16 16 0 1 1 32 0Z",
  language: "M36 20a16 16 0 1 1-32 0 16 16 0 1 1 32 0ZM5 16h30M5 24h30M20 4c-9 8-9 24 0 32 9-8 9-24 0-32Z",
  continue: "M8 36V5m0 1c9-6 15 5 26-1v19c-11 6-17-5-26 1m0-10c9-6 15 5 26-1M17 5v18m8-15v17"
}).map(([k, d]) => [k, '<svg viewBox="0 0 40 40" stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="' + d + '"/></svg>']));


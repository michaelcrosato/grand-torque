// src/view/testHUD.ts
var teal = "#80ffe0";
var amber = "#ffe09a";
var white = "#fffdf3";
var grey = "#c3d3db";
function testHUD(q2, w, c, ui) {
  const g = w.goal, a = g.test, v = w.time, body = footprint(c);
  const { W, H, tall } = q2, wide = !tall, mid2 = W * 0.5;
  const pad = wide ? 36 : 22, y = wide ? 27 : 29;
  const remaining = (n) => t("school.remaining", { n: Math.ceil(Math.max(0, n - c.s)) });
  let text2 = remaining(a.end ?? 0), fraction = 0, secondary = "", ring6 = false, ink7 = teal;
  if (a.gates || a.pools) {
    const list = a.gates || a.pools;
    text2 = t(a.gates ? "school.gate" : "school.pools", { n: g.index, count: list.length });
    fraction = g.index / list.length;
    secondary = remaining(list[g.index]?.[0] ?? a.end ?? c.s);
  }
  if (a.id === "launch") {
    const speed = Math.max(0, courseSpeed(c) * 3.6);
    fraction = clamp(speed / a.target);
    secondary = Math.round(speed) + " / " + a.target + " km/h";
  } else if (a.id === "draft") {
    const l = w.cars[1], gap = (l.x - c.x) * Math.cos(c.yaw) + (l.z - c.z) * Math.sin(c.yaw);
    text2 = t("school.gap", { n: gap.toFixed(1) });
    secondary = t("school.seconds", { n: g.hold.toFixed(1) }) + " / " + t("school.seconds", { n: a.hold });
    fraction = clamp(g.hold / a.hold);
    ring6 = true;
    ink7 = g.hold > 0 ? teal : amber;
  } else if (a.id === "box") {
    const pos = (a.box[0] + a.box[1]) * 0.5, inside = body.rear >= a.box[0] && body.front <= a.box[1] && Math.abs(body.d) + body.width <= a.width * 0.5;
    text2 = inside ? t("school.hold", { s: 0.5 }) : body.s > pos - 10 ? t("school.off", { n: Math.abs(body.s - pos).toFixed(1) }) : remaining(pos);
    secondary = t("school.meters", { n: (body.s - a.start).toFixed(1) }) + " / " + t("school.meters", { n: pos });
    fraction = clamp(g.hold / 0.5);
    ring6 = inside;
    ink7 = inside ? teal : amber;
  } else if (a.id === "pass") {
    const rival = w.cars[1];
    text2 = t("school.plus", { n: Math.max(0, Math.ceil(footprint(rival).front + c.data.length - body.rear)) });
    secondary = remaining(a.end);
    fraction = clamp(1 - (footprint(rival).front + c.data.length - body.rear) / (a.leader[0] + 2 * c.data.length));
  } else if (a.id === "pulse") {
    const i = Math.min(g.index, a.beats.length - 1), [s, timing3] = a.beats[i];
    const err = (c.s - lightStation(a, v)) / Math.max(1, (s - (a.beats[i - 1]?.[0] ?? a.start)) / (timing3 - (a.beats[i - 1]?.[1] ?? 0)));
    const actual = g.index > 0 && Math.abs(a.beats[g.index - 1][1] - v) < 1.44;
    const e2 = actual ? g.error : -err;
    text2 = t("school.timing", { n: i + 1, s: timing3 });
    secondary = Math.abs(e2) < 0.015 ? t("school.prompt") : t(e2 < 0 ? "school.early" : "school.slow", { n: Math.abs(e2).toFixed(2) });
    fraction = g.index / a.beats.length;
    ink7 = Math.abs(e2) <= a.tolerance ? teal : amber;
  } else if (a.id === "summit") {
    fraction = clamp((c.s - a.start) / (a.end - a.start));
    secondary = t("school.summit");
  }
  const gw = wide ? Math.min(W * 0.537, 691) : W - pad * 2, gh = wide ? 97 : 112;
  const tw = wide ? 186 : 146;
  const dx2 = pad + 17, ty = y + gh * 0.305, by = y + gh * 0.699;
  q2.band(pad, y, gw, gh);
  q2.block(pad, y, 5, gh, ink7, 0);
  const message = g.done ? t(g.won ? "school.clear" : "fail." + g.reason) : t("goal." + a.id);
  q2.words(message, dx2, ty, wide ? 26 : 23, g.done && !g.won ? amber : white, "left", 700, gw - (wide ? 39 : tw + 47));
  // Side by side. The second moves over only for a first one that's too long.
  const room = wide ? gw * 0.915 : (gw - tw) * 0.928;
  const from = Math.max(wide ? gw * 0.485 : (gw - tw) * 0.498, Math.min(q2.across(text2, wide ? 24 : 21, 700) + 14, room - q2.across(secondary, wide ? 23 : 21)));
  q2.text(text2, dx2, by, wide ? 24 : 21, ink7, "left", 700, false, from - 11);
  q2.text(secondary, dx2 + from, by, wide ? 23 : 21, white, "left", 600, false, room - from);
  q2.block(pad, y + gh - 5, gw * 0.831, 5, "#c5eff047", 0);
  if (fraction > 0) q2.block(pad, y + gh - 5, gw * 0.831 * fraction, 5, ink7, 0);
  const left2 = Math.max(0, duration(w) - g.time);
  const x = W - pad - tw;
  q2.band(x - 10, y, tw + 10, gh, true);
  q2.text(t("school.limit"), W - pad - 13, ty, 19, grey, "right", 600, false, tw - 24);
  q2.text(t("school.seconds", { n: left2.toFixed(2) }), W - pad - 12, by, 34, left2 <= 3 ? amber : white, "right", 750, true, tw - 17);
  if (ring6) {
    const rr = wide ? 43 : 38, ry = H * (wide ? 0.291 : 0.286);
    q2.block(mid2 - rr - 10, ry - rr - 10, (rr + 10) * 2, (rr + 10) * 2, "#062026b3", rr + 10);
    q2.arc(mid2, ry, rr, -TAU * 0.25, TAU * 0.75, "#b7ccd466", 7);
    if (fraction > 0) q2.arc(mid2, ry, rr, -TAU * 0.25, TAU * (fraction - 0.25), ink7, 7);
    q2.text(g.hold.toFixed(1), mid2, ry, 30, white, "center", 700, true);
  }
  if (a.beats && ui.count >= 0) {
    const x2 = mid2 - 121, by2 = H * (wide ? 0.216 : 0.231);
    q2.block(x2 - 16, by2 - 21, 274, 42, "#071823ce");
    for (let j = 0; j < 3; j++) {
      const [, sec] = a.beats[j];
      const light4 = Math.abs(sec - v) < 0.22, active = Math.abs(sec - v) <= 1;
      q2.block(x2 + 83 * j, by2 - 15, 75, 30, light4 ? white : active ? teal : j < g.index ? "#1c6f63" : "#614e27", 4);
      q2.text(sec + " s", x2 + 37.5 + 83 * j, by2 + 1, 21, active ? "#08211d" : white, "center", 800, true);
    }
  }
}


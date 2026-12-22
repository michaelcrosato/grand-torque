// src/view/sectorCard.ts
function routeName(test) {
  return t("club.route", { route: t("course." + test.course), direction: t(test.reverse ? "course.reverse" : "course.forward") });
}
function conditions(p, test, record2) {
  const c = card(p, routeName(test), t("setup.test", { n: test.section + 1 }));
  const track = course(test.course, test.reverse), i = test.section;
  plot(c, track, i);
  const a = i === 0 ? 0 : track.sections[i - 1], b = track.sections[i] ?? track.L;
  labelled(c, window.L.proper(cars_default[test.model].name), t("race.distance", { metres: Math.round(b - a) }));
  labelled(c, t("light." + test.light), t("weather." + test.weather));
  if (record2?.result) labelled(c, t("sector.run"), record2.valid ? formatTime(record2.result.time) : t("sector.invalid"));
}
function parts2(s) {
  const names2 = ["gears", "brakes", "aero"].filter((key2) => s[key2]).map((key2) => t("setup." + key2));
  return names2.length ? new Intl.ListFormat(lang, { type: "unit" }).format(names2) : t("club.noparts");
}
function sectorCard(p, a) {
  const { test, result, prior, valid } = a;
  if (!result) return conditions(p, test);
  const both = !!prior && valid, diff = both ? result.time - prior.time : 0;
  const title2 = valid ? both ? t("sector.times") : formatTime(result.time) : t("sector.invalid");
  const c = card(p, title2, routeName(test));
  if (both) labelled(c, t("lap.difference"), signed2(diff) + " s", diff <= 0 ? "#7cedcf" : "#ff957e");
  labelled(c, t("light." + test.light), t("weather." + test.weather));
  if (!valid && !prior) return;
  const samples = [];
  if (valid) samples.push(result);
  if (prior) samples.push(prior);
  const grid7 = div(c, "sectorGrid");
  grid7.classList.toggle("twoRuns", both);
  const row2 = (label2, read2) => {
    const data = div(grid7, "trialRow");
    span(data, "topic", label2);
    samples.forEach((v, i) => span(data, "sampleValue", read2(v, i)));
  };
  row2("", (_, i) => t(i === 0 && valid ? "sector.run" : "sector.reference"));
  row2(t("sector.elapsed"), (s) => formatTime(s.time));
  row2(t("sector.exit"), (s) => t("hud.speedguide", { speed: Math.round(s.speed) }));
  row2(t("setup.final"), (s) => s.setup.final.toFixed(2));
  row2(t("setup.bias"), (s) => Math.round(s.setup.bias * 100) + "%");
  row2(t("setup.tyre"), (s) => t("tyre." + s.setup.tyre));
  row2(t("club.fitted"), (s) => parts2(s.setup));
}


// src/director/career.ts
var stages = ["quay", "ridge", "final1", "final2"];
var stageCar = (p, id) => id === "quay" ? "leto" : id === "ridge" ? "sera" : id === "final2" && p.points.length ? p.activeModel : p.selected;
var isTour = (id) => stages.includes(id);
function enroll(store, id) {
  const p = store.profile;
  if (stages.indexOf(id) > p.tour || id === "final2" && !p.points.length) throw new Error("stage");
  if (p.active?.id === id) return structuredClone(p.active);
  const m = stageCar(p, id), car2 = p.cars[m];
  if (!car2.owned) throw new Error("car");
  const token = crypto.randomUUID();
  const spec = event({ id, model: m, assists: p.settings.assists, look: car2.look, setup: car2.setup, token });
  p.active = structuredClone(spec);
  if (id === "final1" || !p.points.length) p.activeModel = m;
  store.save();
  return spec;
}
function seriesTable(prior, order) {
  const totals = order.map((_, id) => (prior[id] || 0) + (conditions_default.points[order.indexOf(id)] || 0));
  const placing = order.slice().sort((a, b) => totals[b] - totals[a] || order.indexOf(a) - order.indexOf(b));
  return { totals, placing };
}
function grant(p, m) {
  if (p.cars[m].owned) return false;
  p.cars[m].owned = true;
  p.portrait = models.every((id) => p.cars[id].owned);
  if (p.portrait && !p.collection.length) p.collection = models.map((model2) => ({ model: model2, look: { ...p.cars[model2].look }, setup: { ...p.cars[model2].setup } }));
  return true;
}
function buy(p, m, item) {
  const price = item === "car" ? cars_default[m].price : conditions_default.prizes[item];
  if (!price || price > p.credits) return false;
  const car2 = p.cars[m];
  if (item === "car") {
    if (!grant(p, m)) return false;
  } else {
    if (!car2.owned || car2.parts[item]) return false;
    car2.parts[item] = true;
    car2.setup[item] = true;
  }
  p.credits -= price;
  return true;
}
function settle2(store, w) {
  const { token, id, online } = w.spec;
  if (!token || !isTour(id) || online || store.online || w.modified && !store.sandbox || !w.over || w.cars[0].timing.finish < 0) return null;
  const original2 = store.profile;
  if (original2.results[token]) return original2.results[token];
  if (original2.active?.token !== token || original2.active.id !== id) return null;
  const p = structuredClone(original2);
  rank(w);
  const player = w.cars[0], rankNo = w.order.indexOf(player) + 1, info2 = p.cars[player.entry.model], price = conditions_default.prizes;
  const a = { id: token, amount: price.base + price.place * (w.order.length - rankNo) + (player.timing.clean ? price.clean : 0), rank: rankNo, overall: 0, totals: [], plate: false, portrait: false };
  const flag = player.timing.atFlag;
  p.credits += a.amount;
  info2.mileage += (flag?.distance ?? player.dist) / 1e3;
  info2.starts++;
  info2.lastPlace = rankNo;
  if (rankNo === 1) info2.wins++;
  info2.last = {
    id,
    time: player.timing.finish,
    best: Number.isFinite(player.timing.best) ? player.timing.best : 0,
    starting: { ...w.spec.grid[0].setup },
    finish: flag?.tyre ?? player.setup.tyre,
    clean: player.timing.clean,
    earned: a.amount
  };
  const num2 = stages.indexOf(id);
  p.tour = Math.max(p.tour, num2 + 1);
  const outcome = events_default[id];
  if ("prize" in outcome && grant(p, outcome.prize)) {
    a.car = outcome.prize;
    p.selected = a.car;
  }
  if (id === "final1" || id === "final2") {
    const { totals, placing } = seriesTable(id === "final1" ? [] : p.points, w.order.map((c) => c.entry.id));
    a.totals = totals;
    a.overall = placing.indexOf(player.entry.id) + 1;
    if (id === "final1") p.points = totals;
    else {
      if (a.overall === 1) p.plate = a.plate = true;
      p.points = [];
      p.complete = true;
    }
  }
  if (!original2.portrait && p.portrait) a.portrait = true;
  p.season.push({ id, place: rankNo, time: player.timing.finish, model: player.entry.model });
  p.season = p.season.slice(-16);
  p.active = null;
  p.runs++;
  p.results[token] = a;
  for (const k of Object.keys(p.results).slice(0, -24)) delete p.results[k];
  if (store.sandbox) store.sandbox = p;
  else store.real = p;
  store.save();
  return a;
}
function trialKey(spec, practice = false) {
  const { model: model2, setup: setup2, assists } = spec.grid[0];
  const tune = [setup2.tyre, setup2.final.toFixed(2), setup2.bias.toFixed(2), +setup2.gears, +setup2.brakes, +setup2.aero].join(".");
  const assist = [+assists.auto, assists.abs, assists.tc, assists.steering, +assists.cues, +assists.line].join("");
  return [practice ? "practice" : "best", spec.route, +spec.reverse, model2, tune, assist, spec.light, spec.weather].join("-");
}


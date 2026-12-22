// src/sim/events.ts
var seatColors = ["#ff533e", "#4da9ff", "#3ad7a3", "#ffce4a"];
function entry(model2, id, seat2, driver = -1) {
  return {
    id,
    model: model2,
    seat: seat2,
    driver,
    setup: stock(model2),
    look: original(model2),
    assists: { ...standard },
    station: 0,
    lateral: 0,
    speed: 0,
    pair: -1,
    ghost: false,
    name: driver >= 0 ? rivals_default[driver].name : "",
    color: seat2 >= 0 ? seatColors[seat2] : rivals_default[driver]?.paint || cars_default[model2].paint
  };
}
function event(o = {}) {
  const id = o.id ?? "drive", goal = o.goal || "", online = !!o.online;
  const e2 = Object.hasOwn(events_default, id) ? events_default[id] : void 0;
  const test = tests_default.find((t2) => t2.id === goal);
  const rule = test ? "test" : o.rule ?? (id === "trial" ? "trial" : id === "loan" || id === "practice" ? "practice" : "race");
  const solo = ["trial", "practice", "parallel", "ghost"].includes(rule);
  const humans = o.humans ?? 1;
  const size4 = test ? test.leader ? 2 : 1 : solo ? 1 : rule === "team" ? 2 * humans : rule === "versus" ? humans : o.grid ?? e2?.grid ?? 8;
  const route = o.route ?? test?.course ?? e2?.route ?? "coast";
  const reverse = o.reverse ?? e2?.reverse ?? false;
  const laps = o.laps ?? e2?.laps ?? (solo ? 0 : 2);
  const seed = o.seed ?? 788127, dice = new Random(seed, "grid");
  const start2 = o.start ?? e2?.start ?? (solo || test ? "flying" : "standing");
  const light4 = o.light ?? e2?.time ?? "morning";
  const weather = o.weather ?? test?.weather ?? e2?.weather ?? "clear";
  const model2 = o.model ?? test?.car ?? (e2 && e2.car !== "owned" ? e2.car : "sera");
  const grid7 = [];
  for (let i = 0; i < size4; i++) {
    const human = i < humans, driver = human ? -1 : i - humans;
    let type = model2;
    if (!human) {
      type = rivals_default[driver].car;
      if (id === "quay" || route === "yard" || test?.id === "pass") type = "leto";
      if (id === "ridge") type = "sera";
      if (test?.id === "draft") type = "sera";
      if (online && !test) type = model2;
    }
    const seat2 = o.roster?.[i], a = entry(type, seat2?.id ?? i, human ? i : -1, driver);
    if (human) {
      if (!test && !o.stock) {
        if (o.setup) a.setup = { ...o.setup };
        if (o.look) a.look = { ...o.look };
      }
      if (o.assists && !online) a.assists = { ...o.assists };
      if (seat2) {
        a.name = seat2.name;
        a.color = seat2.color;
      }
      if (humans > 1 || rule === "ghost" || rule === "team" || rule === "versus") {
        a.look.paint = a.color;
        a.look.number = a.id + 1;
        a.look.stripe = 1;
      }
    } else {
      a.look.paint = rivals_default[driver].paint;
      a.look.number = rivals_default[driver].number;
      a.look.stripe = 1 + Math.floor(dice.next() * 3);
      if (rule === "team") a.pair = grid7[driver].id;
      if (weather === "wet") a.setup.tyre = "wet";
    }
    if (test) {
      if (test.tyre === "wet") a.setup.tyre = "wet";
      if (!human && test.id === "pass") {
        a.look.paint = "#225fe3";
        a.look.stripe = 0;
      }
      a.station = test.start + (human ? 0 : test.leader[0]);
      a.speed = (human ? test.speed : test.leader[1]) / 3.6;
    } else if (start2 === "flying") {
      a.station = o.startS ?? 0;
      a.speed = o.startV ?? 100 / 3.6;
    } else {
      const slot3 = humans === 1 && !online ? Math.max(0, Math.floor(size4 * 0.66) - 1) : 0;
      const pos = i === 0 ? slot3 : i <= slot3 ? i - 1 : i;
      const yard = route === "yard";
      a.station = -(yard ? 3 : 5) - Math.floor(pos / 2) * (yard ? 7 : 9.8) - pos % 2 * (yard ? 1.7 : 3.3);
      a.lateral = size4 === 1 ? 0 : (pos % 2 ? 1 : -1) * (yard ? 1.65 : 2.15);
      a.speed = start2 === "rolling" ? 19.444 : 0;
    }
    grid7.push(a);
  }
  return {
    version: 1,
    id,
    rule,
    route,
    reverse,
    laps,
    grid: grid7,
    seed,
    start: start2,
    light: light4,
    weather,
    goal,
    service: (id === "custom" && laps > 1 || id === "final1" || id === "final2" || online && rule === "team" || online && rule === "versus") && route !== "yard",
    online,
    stock: !!o.stock,
    token: o.token ?? ""
  };
}
function makeWorld(spec) {
  const track = course(spec.route, spec.reverse), cars3 = spec.grid.map((a, i) => spawn(track, a, i));
  const weather = new Water(track, spec.weather, spec.online);
  const rand = { grid: new Random(spec.seed, "grid"), ai: new Random(spec.seed, "ai"), weather: new Random(spec.seed, "weather") };
  for (const c of cars3) if (c.entry.driver >= 0) c.brain.pace = rivals_default[c.entry.driver].pace * rand.ai.range(0.985, 1.015);
  const test = tests_default.find((t2) => t2.id === spec.goal);
  const order = cars3.slice().sort((a, b) => b.s - a.s);
  order.forEach((c, i) => {
    c.now.place = c.timing.prior = c.timing.rank = i + 1;
  });
  return {
    spec,
    track,
    cars: cars3,
    weather,
    rand,
    tick: 0,
    time: 0,
    events: [],
    order,
    grace: -1,
    over: false,
    tune: { ...defaults },
    tuned: /* @__PURE__ */ new Set(),
    modified: false,
    auto: false,
    stamps: /* @__PURE__ */ new Map(),
    goal: test ? { test, time: 0, done: false, won: false, medal: 0, reason: "", index: 0, metric: 0, hold: 0, error: 0, pulse: 0 } : null
  };
}


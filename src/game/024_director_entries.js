// src/director/entries.ts
function initial(id, model2) {
  const grid7 = id === "custom";
  return {
    id,
    model: model2,
    route: "coast",
    weather: "clear",
    light: "morning",
    reverse: false,
    stock: false,
    grid: grid7 ? 8 : 1,
    laps: grid7 ? 2 : 0,
    start: grid7 ? "standing" : "flying"
  };
}
var Entries = class _Entries {
  constructor(selected) {
    this.selected = selected;
    this.active = initial("trial", selected);
  }
  selected;
  active;
  section = 0;
  target = "setup";
  tunes = /* @__PURE__ */ new Map();
  saved = {};
  open(id, next) {
    const prev = this.active;
    if (prev.id === id && !next) return prev;
    if (prev.id === "trial" || prev.id === "custom" || prev.id === "practice") this.saved[prev.id] = prev;
    return this.active = next ?? this.saved[id] ?? initial(id, this.selected);
  }
  tuneKey(form2) {
    return form2.id + "-" + form2.model;
  }
  fit(setup2) {
    this.active.stock = false;
    this.tunes.set(this.tuneKey(this.active), { ...setup2 });
  }
  gridSetup(base2, form2 = this.active) {
    if (form2.stock) return stock(form2.model);
    return this.tunes.get(this.tuneKey(form2)) ?? base2;
  }
  useCar(model2) {
    for (const id of ["custom", "trial", "practice"]) this.tunes.delete(id + "-" + model2);
    this.selected = model2;
    for (const o of [...Object.values(this.saved), this.active]) {
      o.model = model2;
      o.stock = false;
    }
  }
  copy() {
    return Object.assign(new _Entries(this.selected), structuredClone(this));
  }
};


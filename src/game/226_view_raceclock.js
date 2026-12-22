// src/view/raceclock.ts
function set(e2, s) {
  if (e2.textContent !== s) e2.textContent = s;
}
var RaceClock = class {
  place;
  grid;
  name;
  car;
  lap;
  gear;
  speed;
  gas;
  brake;
  note;
  bar;
  target = -1;
  last = "";
  constructor(menu) {
    const rail = menu.list.closest(".rail"), wrapper = div(rail, "filmHeader");
    const head = rail.querySelector(".head");
    wrapper.append(head);
    const panel5 = div(wrapper, "tvBand"), bar = this.bar = div(panel5, "tvSlab");
    wrapper.append(menu.root.querySelector(".back"));
    const place3 = div(bar, "tvRank");
    place3.setAttribute("aria-label", t("hud.position"));
    this.place = span(place3, "tvPlace");
    this.grid = span(place3, "tvGrid");
    const driver = div(bar, "tvDriver"), line5 = div(driver, "tvLivery");
    this.car = span(line5, "tvNumber");
    this.name = span(line5, "tvName", "");
    this.lap = div(driver, "tvLap", "");
    const drive = div(bar, "tvDrive");
    const speed = div(drive, "tvSpeed");
    this.speed = span(speed, "tvKm");
    span(speed, "tvUnit", t("hud.speed"));
    this.gear = div(drive, "tvGear");
    this.gear.setAttribute("aria-label", t("hud.gear"));
    const pedals = div(drive, "tvFoot");
    const gauge = (key2) => {
      const row2 = div(pedals, "tvMeter " + key2);
      row2.setAttribute("role", "meter");
      row2.setAttribute("aria-label", t("hud." + key2));
      row2.setAttribute("aria-valuemin", "0");
      row2.setAttribute("aria-valuemax", "100");
      const ink7 = div(row2, "tvInk");
      return ink7;
    };
    this.brake = gauge("brake");
    this.gas = gauge("throttle");
    this.note = div(panel5, "tvNote", "");
  }
  update(w, focus) {
    const c = w.cars[focus], v = c.now, a = c.timing, n = w.spec.laps;
    if (this.target !== focus) {
      this.target = focus;
      this.last = "";
      this.car.style.setProperty("--livery", c.entry.look.paint);
      set(this.name, driverName(c));
      set(this.car, String(c.entry.look.number || c.data.number).padStart(2, "0"));
      set(this.grid, "/ " + w.order.length);
    }
    const finished = a.finish >= 0, bay2 = c.service.state !== "out" && c.service.state !== "request";
    const id = [a.rank, a.lap, finished, a.finish, a.valid, a.penalty, bay2, c.setup.tyre, c.shield > 0].join("|");
    if (id !== this.last) {
      this.last = id;
      set(this.place, String(a.rank));
      const timed = n > 0 && w.spec.rule !== "practice";
      set(this.lap, finished ? formatTime(a.finish) : timed ? t("hud.lapcount", { now: Math.min(n, a.lap + 1), max: n }) : t("hud.lap") + " " + (a.lap + 1));
      this.bar.classList.toggle("flagged", finished);
      const labels = [];
      if (!finished) {
        if (bay2) labels.push(t("hud.pit") + " · " + t("tyre." + c.setup.tyre));
        else if (c.shield > 0) labels.push(t("hud.protected"));
        else if (!a.valid) labels.push(t("hud.invalid"));
      }
      if (a.penalty > 0) labels.push(t("race.penalty", { n: +a.penalty.toFixed(2) }));
      this.note.classList.toggle("caution", !a.valid || a.penalty > 0);
      set(this.note, labels.join("   ·   "));
    }
    set(this.gear, v.gear < 0 ? "R" : String(v.gear));
    this.gear.classList.toggle("limit", v.rpm > c.data.red * 0.944);
    set(this.speed, String(Math.round(Math.abs(v.speed) * 3.6)));
    this.pedal(this.gas, v.gas);
    this.pedal(this.brake, v.brake);
  }
  pedal(e2, v) {
    const level = String(Math.round(100 * clamp(v)));
    if (e2.parentElement.getAttribute("aria-valuenow") !== level) {
      e2.parentElement.setAttribute("aria-valuenow", level);
      e2.style.height = level + "%";
    }
  }
};


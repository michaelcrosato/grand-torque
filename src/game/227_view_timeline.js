// src/view/timeline.ts
var art = {
  run: "M7 5v14M17 5v14",
  start: "M6 4l13 8-13 8z",
  rate: "M3 18a10 10 0 1 1 18 0M12 14l4-6M10 19h4",
  driver: "M6 20v-1a6 4 0 0 1 12 0v1M7 11V8a5 5 0 0 1 10 0v3zM9 7h7",
  mode: "M3 6h12v12H3zM15 10l6-3v10l-6-3",
  previous: "M4 5v14m15-14L7 12l12 7z",
  compare: "M3 3v18h18M6 10l4-4 6 8 5-4M6 16l4-3 3 4",
  photo: "M2 8h5l1-3h8l1 3h5v12H2zM16 13.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  hide: "M8 9H3v5m18 0V9h-5M3 5l18 14",
  leave: "M10 4H3v16h7m-2-8h13m-5-5 5 5-5 5"
};
var transportIcon = (key2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${art[key2]}"/></svg>`;
var marks = /* @__PURE__ */ new Set(["finish", "pass", "reset", "lap", "jack", "split"]);
var Timeline = class {
  constructor(menu, f, seek) {
    this.menu = menu;
    this.f = f;
    this.timing = new RaceClock(menu);
    const p = menu.body;
    const header = div(p, "filmTime");
    this.clock = div(header, "readDigits");
    this.rail = div(p, "timeline");
    this.rail.setAttribute("role", "slider");
    this.rail.setAttribute("aria-label", t("replay.seek"));
    this.rail.tabIndex = 0;
    this.rail.setAttribute("aria-valuemin", "0");
    this.rail.setAttribute("aria-valuemax", String(duration2(f.tape)));
    const line5 = div(this.rail, "filmLine");
    this.bar = div(line5, "exposed");
    this.ticks = div(line5, "ticks");
    this.pointer = div(line5, "timeDot");
    const tail2 = div(p, "reelTotal", formatTime(duration2(f.tape), 1));
    const set2 = (e2) => {
      const b = this.rail.getBoundingClientRect();
      seek(duration2(f.tape) * clamp((e2.clientX - b.left) / b.width));
    };
    this.rail.onpointerdown = (e2) => {
      e2.stopPropagation();
      this.rail.setPointerCapture(e2.pointerId);
      set2(e2);
    };
    this.rail.onpointermove = (e2) => {
      if (this.rail.hasPointerCapture(e2.pointerId)) set2(e2);
    };
    this.update(true);
  }
  menu;
  f;
  rail;
  bar;
  pointer;
  clock;
  ticks;
  device = "";
  status = false;
  active = -1;
  timing;
  update(force = false) {
    const { menu, f } = this, d = duration2(f.tape), i = f.focus;
    this.timing.update(f.world, i);
    if (i !== this.active) {
      this.active = i;
      this.ticks.replaceChildren();
      const id = f.world.cars[i].entry.id;
      for (const e2 of f.tape.events) if (e2.actor === id && marks.has(e2.kind)) {
        const marker = span(this.ticks, "keyframe " + e2.kind);
        marker.style.left = clamp((e2.t - f.tape.offset) / d) * 100 + "%";
      }
    }
    const position = clamp(f.time / Math.max(1e-4, d)) * 100 + "%";
    this.bar.style.width = this.pointer.style.left = position;
    const n = formatTime(f.time, 1);
    if (n !== this.clock.textContent) {
      this.clock.textContent = n;
      this.rail.setAttribute("aria-valuenow", String(+f.time.toFixed(2)));
      this.rail.setAttribute("aria-valuetext", n);
    }
    const device = menu.input.device;
    if (force || this.status !== f.playing || this.device !== device) {
      this.device = device;
      this.status = f.playing;
      const wrap3 = menu.items[0].querySelector(".dial");
      wrap3.innerHTML = transportIcon(this.status ? "run" : "start");
      menu.refresh();
    }
  }
};


// src/director/settings.ts
function applyPreferences(s, input, hud, diag) {
  input.auto = s.throttle;
  input.xbox = s.xbox;
  input.extras.set(s);
  document.documentElement.classList.toggle("large", s.large);
  document.documentElement.classList.toggle("contrast", s.contrast);
  hud.minimal = !!s.hud;
  diag.visible = s.fps;
  hud.prompts();
}
var Preferences = class {
  constructor(menu, input, store, onApply, view) {
    this.view = view;
    this.menu = menu;
    addEventListener("resize", () => {
      if (menu.name === "display") requestAnimationFrame(() => {
        if (menu.name === "display") menu.refresh();
      });
    });
    this.input = input;
    this.store = store;
    this.onApply = onApply;
    input.extras.onChange = () => {
      if (this.menu.name === "extras") this.extras(this.menu.panel.back);
    };
  }
  menu;
  input;
  store;
  onApply;
  rebuild = () => {
  };
  get settings() {
    return this.store.settings;
  }
  apply = () => {
    this.store.save();
    this.onApply();
  };
  open = (back, restart, paused = false) => {
    const again = () => this.open(back, restart, paused), menu = this.menu;
    menu.open({ name: "settings", back, choices: [
      button("display", () => this.display(again, paused)),
      button("assists", () => this.assists(again, restart)),
      button("controls", () => this.controls(again)),
      button("controller", () => this.controller(again)),
      button("sound", () => this.audio(again))
    ] });
  };
  set(id, v) {
    this.settings[id] = v;
    this.apply();
  }
  assists(back, restart) {
    const a = this.settings.assists, save = this.apply;
    const choices = ["steering", "abs", "tc"].map((key2) => cycle(
      key2,
      t("setting." + key2),
      [0, 1, 2],
      () => a[key2],
      (v) => {
        a[key2] = v;
        save();
      },
      (n) => t("option." + ["off", "low", "high"][n])
    ));
    choices.unshift(cycle("auto", t("setting.auto"), [true, false], () => a.auto, (v) => {
      a.auto = v;
      save();
    }, (q2) => t(q2 ? "option.auto" : "option.manual"), t("control.gears")));
    for (const key2 of ["line", "cues"]) choices.push(toggle(key2, t("setting." + key2), () => a[key2], (v) => {
      a[key2] = v;
      save();
    }, key2 === "line" ? t("setting.linehelp") : t("setting.brakehelp")));
    if (restart) choices.push(button("restart", () => this.menu.confirm(t("menu.again"), t("menu.lost"), restart, () => this.assists(back, restart)), t("menu.restartlap")));
    this.menu.open({ name: "assists", choices, back, sub: restart ? t("setting.assisttrial") : void 0, info: t("setting.assisthelp") });
  }
  flag(key2, detail) {
    return toggle(key2, t("setting." + key2), () => !!this.settings[key2], (v) => this.set(key2, v), detail);
  }
  graphics(back, paused) {
    const g = globalThis.__torqueGraphics, en = lang === "en";
    const label = en ? "Graphics" : t("setting.effects");
    const names = { full: t("option.full"), lite: t("option.low"), auto: t("option.auto"), safe: "WebGL2" };
    const description = {
      full: "Native resolution, detailed scenery, reflections and shadows.",
      lite: "Simpler scenery and lower resolution for smoother racing.",
      auto: "Chosen for this device by a quick test while the game loads.",
      safe: "Use the lightest settings if WebGPU stops working."
    };
    const choices = Object.keys(names).map(mode => {
      const change = () => {
        if (mode === g.mode) return back();
        const heading = en ? "Reload game?" : t("menu.restart");
        const action = paused ? t("menu.lost") : en ? "Return to the title screen." : t("menu.title");
        const detail = names[mode] + " · " + action;
        this.menu.confirm(heading, detail, () => g.reload(mode), () => this.graphics(back, paused));
      };
      return { ...button(mode, change, names[mode], en ? description[mode] : t("menu.restart")),
        tag: mode === g.mode ? "✓" : "" };
    });
    this.menu.open({ name: "graphics", title: label, sub: t("menu.display"), choices, back });
  }
  display(back, paused) {
    const s = this.settings, g = globalThis.__torqueGraphics, en = lang === "en";
    const sizeName = size => en && size === "full" ? "Native" : t("option." + size);
    const preset = g.mode === "safe" ? "WebGL2" : t(globalThis.__matrixFast ? "option.low" : "option.full");
    const status = g.mode === "auto" && en ? "Auto · " + preset : preset;
    const resolution = cycle("resolution", en ? "Resolution" : t("photo.size"), g.sizes, () => g.size, size => {
      g.size = size;
      this.view.resize();
      if (g.save() === false) this.store.warn();
    }, sizeName, () => {
      const canvas = this.view.r.domElement;
      const pixels = canvas.width + " × " + canvas.height + " · " + document.body.dataset.renderer;
      return en ? pixels + " · Changes immediately." : pixels;
    });
    const graphics = globalThis.__torqueVR ? {
      ...button("graphics", () => {}, en ? "Graphics" : t("setting.effects"), en ? "Return to the title and choose Standard graphics to restore your settings." : t("menu.title")),
      disabled:true
    } : button("graphics", () => this.graphics(() => this.display(back, paused), paused),
      en ? "Graphics" : t("setting.effects"), en ? "Changes scenery, shadows and reflections. Requires a reload." : t("menu.restart"));
    this.menu.open({ name: "display", back, choices: [
      resolution,
      { ...graphics, tag: globalThis.__torqueVR ? "VR · WebGL2" : status },
      cycle("hud", t("setting.hud"), [0, 1], () => s.hud, (v) => this.set("hud", v), (v) => t(v ? "option.minimal" : "option.full")),
      this.flag("large"),
      this.flag("contrast"),
      this.flag("shake"),
      this.flag("hints"),
      this.flag("fps")
    ] });
  }
  audio(back) {
    this.menu.open({ name: "sound", back, choices: ["music", "effects", "voice"].map((k) => slider(k, t("setting." + k), 0, 1, 0.05, () => this.settings[k], (v) => this.set(k, v), "%", k === "music" ? 0.1 : k === "effects" ? 0.86 : 0.88)) });
  }
  controller(back) {
    const s = this.settings;
    this.menu.open({ name: "controller", back, choices: [
      cycle("xbox", t("setting.xbox"), [false, true], () => s.xbox, (v) => this.set("xbox", v), (v) => t(v ? "option.xbox" : "option.ps")),
      this.flag("vibration"),
      button("extras", () => this.extras(() => this.controller(back)), t("setting.extras")),
      cycle(
        "throttle",
        t("setting.throttle"),
        [true, false],
        () => s.throttle,
        (v) => this.set("throttle", v),
        (v) => t(v ? "option.auto" : "option.manual"),
        () => t(s.throttle ? "setting.throttlehelp" : "control.manual")
      )
    ] });
  }
  extras(back) {
    const d = this.input.extras;
    const again = () => {
      this.menu.memory.extras = this.menu.index;
      this.extras(back);
    };
    const p = d.permission;
    const control = (key2) => {
      const off = key2 === "speaker" && window.AIHubSettings?.micLater ? "setting.reopen" : "setting.unavailable";
      const info2 = t(p[key2] ? "extras." + key2 : off);
      return { ...toggle(key2, t("setting." + key2), () => p[key2] && (key2 === "gyro" ? d.motion : this.settings[key2]), (v) => {
        if (key2 === "gyro") this.settings.gyroManual = true;
        this.set(key2, v);
        if (key2 === "gyro") again();
      }, info2), disabled: !p[key2] };
    };
    const locked = !d.motion;
    this.menu.open({
      name: "extras",
      title: t("setting.extras"),
      sub: t("menu.controller"),
      back,
      choices: [
        control("lightbar"),
        control("trigger"),
        control("touchpad"),
        control("gyro"),
        { ...slider("sensitivity", t("setting.sensitivity"), 0.4, 2, 0.05, () => this.settings.sensitivity, (v) => this.set("sensitivity", v), "×", 1), disabled: locked },
        { ...button("recenter", () => {
          d.recenter();
          this.menu.play("ui_success", 0.4);
        }, t("setting.recenter"), t("extras.centre")), disabled: locked },
        control("speaker")
      ],
      info: t("extras.gyro")
    });
  }
  controls(back, index2 = 0) {
    this.rebuild = () => this.controls(back, index2);
    const touch = this.input.device === "touch", coast = touch && this.settings.throttle;
    const sections = [["steer", "gas", ...coast ? ["coast"] : [], "brake", "hand", "up", "down"], ["camera", "rear", "look", "hud", "pit", "reset", "pause", "diagnostics"]];
    const value = (a) => {
      if (!touch) return glyph(a);
      if (a === "gas" && coast) return t("control.touchauto");
      if (["coast", "camera", "hud", "rear", "reset", "look", "diagnostics"].includes(a)) return t("control.touch" + a);
      return glyph(a);
    };
    const draw = () => {
      const label2 = index2 === 0 ? "driving" : "actions";
      this.menu.open({
        name: "controls",
        title: t("control." + label2),
        sub: t("menu.page", { now: index2 + 1, all: 2 }),
        choices: [
          ...this.input.wheels && !this.input.seats.length && navigator.getGamepads ? [
            button("wheel", () => this.input.wheels.open(this.menu, this.rebuild), this.input.wheels.label)
          ] : [],
          button("next", () => this.controls(back, 1 - index2)),
          button("back", back)
        ],
        info: touch ? t(index2 ? "control.reverse" : this.settings.throttle ? "control.touch" : "control.manual") : t(index2 === 0 ? "control.reverse" : "control.hold"),
        tab: () => this.controls(back, 1 - index2),
        custom: (p) => {
          const content = div(p, "table");
          sections[index2].forEach((a) => {
            const row2 = div(content, "dataRow");
            span(row2, "topic", t("control." + a));
            span(row2, "key", value(a));
          });
          if (index2 === 1) div(content, "touchShiftInfo", t("control.protection"));
          if (touch && index2 === 0) div(content, "touchShiftInfo", t("control.touchshift"));
        },
        back
      });
    };
    draw();
  }
};


// src/director/observer.ts
var Observer = class {
  constructor(dev) {
    this.dev = dev;
  }
  dev;
  yaw = 0;
  pitch = 0;
  fov = 53;
  at = V();
  target = 0;
  down = /* @__PURE__ */ new Map();
  get game() {
    return this.dev.game;
  }
  reset() {
    const w = this.game.world, c = w.cars[this.target];
    this.yaw = c.yaw + 0.19;
    this.pitch = -0.176;
    this.at.set(c.x - 7.35 * Math.cos(c.yaw) + 1.46 * Math.sin(c.yaw), c.y + 2.37, c.z - 7.35 * Math.sin(c.yaw) - 1.46 * Math.cos(c.yaw));
    this.fov = 53;
  }
  open = () => {
    const g = this.game, d = this.dev;
    this.target = 0;
    this.down.clear();
    this.reset();
    d.debug.free = true;
    const close = () => {
      this.down.clear();
      g.gestures.reset();
      g.input.clear();
      d.debug.free = false;
      g.view.rig.reset();
      d.open();
    };
    const follow = () => {
      this.target = (this.target + 1) % g.world.cars.length;
      this.reset();
    };
    g.menu.open({
      name: "observer",
      heading: false,
      choices: [button("close", close, t("menu.back"))],
      back: close,
      info: t("tools.flight"),
      className: "observeView",
      action: (a) => {
        if (a === "back" || a === "pause" || a === "ok") return false;
        if (a === "hud" || a === "camera") d.run(!d.live);
        if (a === "menu") follow();
        return true;
      },
      custom: (p) => {
        div(p, "flyNote", t("tools.flight"));
        const controls2 = div(p, "fly");
        const arm3 = (label2, key2) => {
          const b = dom("button", "flyAxis", controls2);
          b.textContent = label2;
          b.onpointerdown = (e2) => {
            b.setPointerCapture(e2.pointerId);
            this.down.set(e2.pointerId, key2);
          };
          b.onpointerup = b.onpointercancel = b.onlostpointercapture = (e2) => this.down.delete(e2.pointerId);
        };
        for (const [label2, key2] of [["⇧", "up"], ["⇩", "down"], ["＋", "in"], ["−", "out"]]) arm3(label2, key2);
        for (const [label2, act] of [[t("tools.actor"), follow], [t("tools.preview"), () => d.run(!d.live)]]) {
          const b = dom("button", "flyTool", controls2);
          b.textContent = label2;
          b.onclick = act;
        }
      }
    });
  };
  move(forward, side2, lift) {
    const x = Math.cos(this.yaw), z = Math.sin(this.yaw), h = forward * Math.cos(this.pitch);
    this.at.x = clamp(this.at.x + x * h - z * side2, -928, 928);
    this.at.z = clamp(this.at.z + z * h + x * side2, -1050, 556);
    this.at.y = clamp(this.at.y + forward * Math.sin(this.pitch) + lift, 0.12, 349);
  }
  turn(x, y) {
    this.yaw += x;
    this.pitch = clamp(this.pitch - y, -1.564, 1.564);
  }
  gesture() {
    return { drag: (x, y, f, button2) => {
      if (f > 1 || button2) this.move(0, x * 8e-3, -y * 9e-3);
      else this.turn(x * 4e-3, y * 4e-3);
    }, zoom: (v) => this.move(v * 7.4, 0, 0) };
  }
  update(dt) {
    const c = this.game.input, pad = c.availablePad();
    const key2 = (k) => +c.keys.has(k), p = (i) => pad?.buttons[i]?.value || 0;
    const [lx, ly] = pad ? c.axis(pad) : [0, 0], [rx, ry] = pad ? c.axis(pad, 2) : [0, 0];
    const down = Array.from(this.down.values());
    const yaw = rx + key2("ArrowRight") - key2("ArrowLeft"), pitch2 = ry + key2("ArrowDown") - key2("ArrowUp");
    this.turn(yaw * dt * 1.73, pitch2 * dt * 1.39);
    const speed = dt * (key2("Space") ? 33 : 9);
    const move = -ly + key2("KeyW") - key2("KeyS") + p(7) - p(6);
    const side2 = key2("KeyD") - key2("KeyA") + lx;
    const lift = key2("KeyE") - key2("KeyQ") + p(5) - p(4) + p(12) - p(13) + Number(down.includes("up")) - Number(down.includes("down"));
    this.move(move * speed, side2 * speed, lift * speed);
    const zoom = key2("KeyZ") - key2("KeyX") + p(15) - p(14) + Number(down.includes("in")) - Number(down.includes("out"));
    this.fov = clamp(this.fov - zoom * dt * 43, 9, 112);
  }
  pose = (cam) => {
    cam.position.copy(this.at);
    cam.fov = this.fov;
    cam.lookAt(this.at.x + Math.cos(this.yaw) * Math.cos(this.pitch), this.at.y + Math.sin(this.pitch), this.at.z + Math.sin(this.yaw) * Math.cos(this.pitch));
  };
};


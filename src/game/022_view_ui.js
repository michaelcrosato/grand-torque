// src/view/ui.ts
function dom(tag, cls, parent, text2) {
  const v = document.createElement(tag);
  v.className = cls;
  if (text2 !== void 0) {
    v.textContent = text2;
    v.dir = dir === "rtl" && /^[+−–-]?[\d,.:% °×/]+(?:s|m|km|kg|kW|EV|km\/h|N·m)?$/.test(text2) ? "ltr" : dir;
  }
  if (parent) parent.append(v);
  return v;
}
var div = (p, cls, text2) => dom("div", cls, p, text2);
var span = (p, cls, text2) => dom("span", cls, p, text2);
var icon = (p, cls, svg) => {
  const n = div(p, cls);
  n.innerHTML = svg;
  return n;
};
function titleMark(p) {
  const wrap3 = div(p, "titleMark");
  const title2 = dom("h1", "wordmark", wrap3);
  const name2 = t("identity.name");
  title2.id = "menuTitle";
  title2.setAttribute("aria-label", name2);
  if (name2 === "Grand Torque by GPT-6.3 Astra persistent") {
    span(title2, "grand", "Grand ");
    span(title2, "torque", "Torque ");
    span(title2, "maker", "by GPT-6.3 Astra persistent");
    title2.lang = "en";
    title2.dir = "ltr";
    for (const part of title2.children) part.setAttribute("dir", "ltr");
  } else span(title2, "translated", name2);
  return wrap3;
}
/** Writes a button's label and tells the stylesheet how wide it has to be, in ems: its longest word, and three lines at most. */
function writeLabel(node, text2) {
  const g = writeLabel.g ??= document.createElement("canvas").getContext("2d");
  g.font = '700 100px Arial, "Helvetica Neue", "Noto Sans", sans-serif';
  const words = VRPen.pieces(text2, () => false).flatMap((s) => s.split(/(?<=-)/)).map((s) => g.measureText(s).width / 100 * (s.trim() ? 1 : -1));
  let width = Math.max(1, ...words);
  for (let tries = 0; tries < 20; tries++) {
    let rows = 1, x = 0;
    for (const w of words) {
      // A space, marked by its sign, never starts a row.
      if (w > 0 && x && x + w > width * 1.001) rows++, x = 0;
      x += Math.abs(w);
    }
    if (rows <= 3) break;
    width *= 1.06;
  }
  node.style.setProperty("--word", width.toFixed(2));
  node.textContent = text2;
}
var Touch = class {
  constructor(input, online = false) {
    this.input = input;
    this.online = online;
    addEventListener("blur", () => this.release());
  }
  input;
  online;
  root = el("touch");
  context;
  skip;
  call;
  choose;
  asked = false;
  countdown(time) {
    if (!this.skip) return;
    this.skip.hidden = time >= 0;
    this.root.classList.toggle("startView", time < -3);
  }
  service(c) {
    if (!this.choose || !this.call) return;
    const requested = c.service.state === "request";
    if (requested === this.asked) return;
    this.asked = requested;
    this.choose.hidden = !requested;
    const label2 = t(requested ? "hud.pitcancel" : "hud.pit");
    writeLabel(this.call.firstElementChild, label2);
    this.call.setAttribute("aria-label", label2);
    this.call.classList.toggle("called", requested);
  }
  active = /* @__PURE__ */ new Map();
  release() {
    for (const id of this.active.keys()) this.cancel(id, true);
  }
  cancel(pointer, aborted = false, e2) {
    const a = this.active.get(pointer);
    if (!a) return;
    this.active.delete(pointer);
    const { b, end: end2, seat: seat2 } = a;
    if (b.hasPointerCapture(pointer)) b.releasePointerCapture(pointer);
    b.classList.remove("pressed");
    b.style.removeProperty("--fill");
    end2(aborted, e2);
    // A palm the phone takes back doesn't lift the thumb that steers.
    if (aborted && seat2 >= 0 && ![...this.active.values()].some((o) => o.seat === seat2)) {
      const s = this.input.touch[seat2];
      s.engaged = false;
    }
  }
  layout = "";
  clear() {
    this.layout = "";
    this.release();
    this.skip = this.choose = this.call = void 0;
    this.asked = false;
    this.root.replaceChildren();
    this.root.className = "";
  }
  control(parent, seat2, cls, label2, down, up4 = () => {
  }, move) {
    const b = dom("button", "control " + cls, parent);
    const text2 = span(b, "controlLabel", t(label2));
    writeLabel(text2, t(label2));
    b.setAttribute("aria-label", text2.textContent);
    const take = (e2) => {
      if (this.input.disabled || !b.isConnected || this.active.has(e2.pointerId)) return;
      if ([...this.active.values()].some((a) => a.b === b)) return;
      e2.preventDefault();
      b.setPointerCapture(e2.pointerId);
      this.active.set(e2.pointerId, { b, end: up4, seat: seat2 });
      b.classList.add("pressed");
      down(e2);
      if (b.isConnected) move?.(e2);
    };
    b.onpointerdown = (e2) => {
      if (e2.button === 0) take(e2);
    };
    // The steering reaches the edge of a phone held upright. Safari takes a thumb there for a swipe back to the last page.
    b.addEventListener("touchstart", (e2) => e2.preventDefault(), { passive: false });
    b.onpointermove = (e2) => {
      if (this.active.get(e2.pointerId)?.b === b) move?.(e2);
      // A thumb that never left takes hold again once the page has its focus back, or the finger that was first is gone.
      else if (/^(steer|brake|gas)$/.test(cls) && e2.buttons & 1) take(e2);
    };
    b.onpointerup = (e2) => this.cancel(e2.pointerId, false, e2);
    b.onpointercancel = b.onlostpointercapture = (e2) => this.cancel(e2.pointerId, true);
    // Pressed by a screen reader, a switch or a voice: no finger comes down, there's only the click.
    b.onclick = (e2) => {
      if (e2.detail || this.input.disabled) return;
      down(e2);
      up4(false, e2);
    };
    return b;
  }
  // Keep the view control in one thumb target. Tapping changes the lens.
  // A hold looks back. A short upward swipe changes the solo display.
  camera(parent, seat2, id) {
    const owner = this.input.touch[seat2];
    let start2 = 0, x = 0, y = 0, timer = 0, swipe, down = false;
    const show = () => {
      if (!swipe && btn.isConnected) {
        owner.rear = true;
        btn.classList.add("looking");
      }
    };
    const btn = this.control(parent, seat2, "camera", "hud.camera", (e2) => {
      start2 = e2.timeStamp;
      x = e2.clientX;
      y = e2.clientY;
      swipe = void 0;
      down = false;
      timer = window.setTimeout(show, 249);
    }, (abort, e2) => {
      clearTimeout(timer);
      owner.rear = false;
      btn.classList.remove("looking", "screen");
      if (abort || !e2) return;
      if (swipe) this.input.act(swipe);
      else if (!down && e2.timeStamp - start2 < 249) this.input.act("camera", -1, id);
    }, (e2) => {
      if (down || swipe || owner.rear) return;
      const dx2 = e2.clientX - x, dy2 = e2.clientY - y;
      if (Math.abs(dx2) > Math.abs(dy2)) {
        if (dx2 > 38) swipe = "diagnostics";
      } else if (dy2 > 26) {
        down = true;
        show();
      } else if (!id && dy2 < -26) swipe = "hud";
      if (swipe) btn.classList.add("screen");
    });
  }
  pedals(parent, i, local2 = false) {
    const s = this.input.touch[i];
    let origin = 0, travel2 = 0;
    const steer = this.control(parent, i, "steer", "hud.steer", (e2) => {
      s.engaged = true;
      const r = steer.getBoundingClientRect();
      origin = clamp(e2.clientX, r.left + r.width * 0.397, r.left + r.width * 0.603);
      travel2 = Math.max(32, r.width * 0.36);
      steer.style.setProperty("--origin", (origin - r.left) / r.width * 100 + "%");
    }, () => {
      s.input.steer = 0;
      steer.style.setProperty("--origin", "50%");
      steer.style.setProperty("--turn", "0px");
    }, (e2) => {
      const u = clamp((e2.clientX - origin) / travel2, -1, 1);
      s.input.steer = Math.sign(u) * Math.pow(Math.abs(u), 1.29);
      steer.style.setProperty("--turn", u * travel2 * 0.83 + "px");
    });
    for (const a of ["guide", "thumb"]) span(steer, a, "");
    const pedal = (id) => {
      const btn = this.control(parent, i, id, id === "brake" ? "hud.brake" : "hud.throttle", () => s.engaged = true, () => s.input[id] = 0, (e2) => {
        const box12 = btn.getBoundingClientRect();
        const level = clamp((box12.bottom - e2.clientY) / box12.height * 1.57 + 0.123, 0.131, 1);
        s.input[id] = level;
        btn.style.setProperty("--fill", 100 * level + "%");
      });
      return btn;
    };
    pedal("brake");
    if (!this.input.auto) {
      pedal("gas");
      parent.classList.add("manualGas");
    } else this.control(parent, i, "lift", "hud.lift", () => s.lift = true, () => s.lift = false);
    this.control(parent, i, "hand", "hud.hand", () => s.input.hand = true, () => s.input.hand = false);
  }
  local(ids, yard) {
    const key2 = ids.join("|") + (yard ? "Y" : "S") + this.input.auto;
    if (key2 === this.layout) return;
    this.clear();
    this.layout = key2;
    if (!ids.some((id) => id === "touch1" || id === "touch2")) return;
    const controls2 = div(this.root, "padZone localDeck" + (yard ? "" : " splitDeck"));
    const icons = {
      camera: "M3 7h4l2-3h6l2 3h4v13H3z M8 13a4 4 0 1 1 8 0a4 4 0 1 1-8 0",
      reset: "M5 10a8 8 0 1 1 1 8 M4 4v7h7",
      hand: "M6 3C0 8 0 16 6 21 M18 3C24 8 24 16 18 21 M12 5a7 7 0 1 1-.001 0 M12 9v4 M12 15v.4",
      lift: "M6 17l6-6 6 6 M6 11l6-6 6 6",
      pause: "M8 5v14 M16 5v14"
    };
    for (const [ix, id] of ids.entries()) {
      if (id !== "touch1" && id !== "touch2") continue;
      const p = id === "touch1" ? 0 : 1, s = this.input.touch[p], zone = div(controls2, "localZone " + (p ? "below" : "above") + (yard ? " terminal" : ""));
      zone.style.setProperty("--accent", seatColors[ix]);
      zone.dataset.device = id;
      this.pedals(zone, p, true);
      this.control(zone, p, "reset", "hud.reset", () => s.input.reset = true, () => s.input.reset = false);
      if (!yard) this.camera(zone, p, id);
      const steer = zone.querySelector(".steer .controlLabel");
      steer.textContent = ["●", "◆", "▲", "■"][ix] + " P" + (ix + 1) + "  ↔";
    }
    this.control(controls2, -1, "pause", "menu.pause", () => this.input.act("pause"));
    for (const [cls, d] of Object.entries(icons)) for (const btn of controls2.querySelectorAll("." + cls)) {
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${cls === "pause" ? 4 : 1.9}"><path d="${d}"/></svg>`;
    }
  }
  set(on, w) {
    this.clear();
    if (w) this.context = w;
    if (!on || this.input.device !== "touch") return;
    const a = this.context, s = this.input.touch[0];
    const controls2 = div(this.root, "padZone");
    if (a?.spec.online && a.spec.rule === "team") controls2.classList.add("teamDeck");
    this.pedals(controls2, 0);
    if (a?.goal && !this.online) this.control(controls2, 0, "reset", "school.retry", () => this.input.act("menu"));
    else this.control(controls2, 0, "reset", "hud.reset", () => s.input.reset = true, () => s.input.reset = false);
    if (!this.online) {
      this.control(controls2, -1, "pause", "menu.pause", () => this.input.act("pause"));
      this.skip = this.control(controls2, -1, "skip", "menu.skip", () => this.input.act("ok"));
      this.skip.hidden = true;
    }
    this.camera(controls2, 0);
    if (a?.cars[0] && !a.cars[0].entry.assists.auto) {
      const up4 = this.control(controls2, 0, "shiftup", "control.up", () => this.input.shifts.set("touch1", 1));
      const down = this.control(controls2, 0, "shiftdown", "control.down", () => this.input.shifts.set("touch1", -1));
      up4.textContent = "＋";
      down.textContent = "−";
    }
    if (a?.spec.id === "practice" && !this.online) this.control(controls2, -1, "pit", "hud.restart", () => this.input.act("again"));
    else if (a?.spec.rule === "trial" && !this.online) this.control(controls2, -1, "pit", "menu.restartlap", () => this.input.act("again"));
    if (a?.spec.service) {
      this.call = this.control(controls2, 0, "pit", "hud.pit", () => this.input.pitPress.set("touch1", 1));
      this.choose = this.control(controls2, 0, "nextTyre", "hud.choosepit", () => this.input.pitPress.set("touch1", 5));
      this.choose.hidden = true;
    }
  }
};


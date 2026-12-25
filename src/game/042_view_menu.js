// src/view/menu.ts
var button = (key2, run, label2, detail) => ({ key: key2, run, label: label2, detail });
function cycle(key2, label2, values, current, set2, caption4 = (v) => String(v), detail) {
  const adjust = (q2) => set2(values[mod(values.indexOf(current()) + q2, values.length)]);
  return { key: key2, label: label2, value: () => caption4(current()), run: () => adjust(1), adjust, detail };
}
var toggle = (key2, label2, get, set2, detail) => cycle(key2, label2, [false, true], get, set2, (v) => t(v ? "menu.on" : "menu.off"), detail);
function arrow(p, cls) {
  const i = span(p, cls, "");
  i.innerHTML = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 4 8 8-8 8"/></svg>';
  return i;
}
// Their sheet changes by itself, or lists what the choices say anyway.
var sheetsUnread = /* @__PURE__ */ new Set(["wheel", "exposing", "portraitExposure", "finishshop"]);
var Menu = class {
  constructor(input) {
    this.input = input;
    this.paging = new Paging(input, () => this.prompts());
    this.voice.setAttribute("role", "status");
    let atDown;
    addEventListener("pointerdown", () => {
      atDown = this.panel;
      this.suppress = false;
    }, true);
    this.root.addEventListener("click", (e2) => {
      // Behind the loading screen a key still presses what has the focus.
      if (this.input.disabled || e2.detail && (this.panel !== atDown || this.suppress)) {
        e2.stopImmediatePropagation();
        e2.preventDefault();
      }
    }, true);
    this.root.addEventListener("wheel", (e2) => {
      if (this.hide || !this.panel || [this.body, this.detail].some((n) => n.contains(e2.target) && n.scrollHeight > n.clientHeight + 4)) return;
      e2.preventDefault();
      if (this.panel.tab) this.panel.tab(Math.sign(e2.deltaY));
      else if (this.items.length) this.focus(this.index + Math.sign(e2.deltaY), true);
    }, { passive: false });
    let tap;
    this.root.addEventListener("pointerdown", (e2) => {
      tap = void 0;
      if (e2.pointerType !== "touch" || !e2.isPrimary || !(e2.target instanceof Element) || e2.target.closest(".track,[data-native]")) return;
      const target = e2.target.closest(".choice .next,.choice .prev,button");
      if (target) tap = { x: e2.clientX, y: e2.clientY, id: e2.pointerId, target };
    }, true);
    this.root.addEventListener("pointercancel", () => {
      tap = void 0;
    }, true);
    this.root.addEventListener("pointerup", (e2) => {
      if (!tap || tap.id !== e2.pointerId) return;
      const { x, y, target } = tap;
      tap = void 0;
      if (atDown !== this.panel || Math.hypot(x - e2.clientX, y - e2.clientY) > 13 || !target.isConnected) return;
      if (!target.contains(document.elementFromPoint(e2.clientX, e2.clientY))) return;
      target.click();
      this.suppress = true;
    }, true);
    let swipe = null;
    this.root.addEventListener("pointerdown", (e2) => {
      swipe = null;
      if (e2.pointerType !== "touch" || e2.target.closest(".track,.timeline,.filmStrip,[data-native]") || this.list?.classList.contains("wide") && this.list.contains(e2.target)) return;
      swipe = { x: e2.clientX, y: e2.clientY, id: e2.pointerId };
    });
    this.root.addEventListener("pointerup", (e2) => {
      if (!swipe || swipe.id !== e2.pointerId) return;
      const x = e2.clientX - swipe.x, y = e2.clientY - swipe.y;
      swipe = null;
      if (y > 86 && Math.abs(x) < y * 0.6 && this.list?.scrollTop < 3 && this.body.scrollTop < 3 || x > 102 && Math.abs(y) < 45) {
        this.suppress = true;
        if (this.panel?.tab && x > 102) this.panel.tab(-1);
        else this.action("back");
      } else if (x < -102 && Math.abs(y) < 45 && this.panel?.tab) {
        this.suppress = true;
        this.panel.tab(1);
      }
    });
  }
  input;
  root = el("menu");
  voice = dom("div", "spoken", this.root.parentElement);
  index = 0;
  items = [];
  memory = {};
  name = "";
  panel;
  list;
  detail;
  body;
  paging;
  strip;
  start = 0;
  suppress = false;
  remembered = {};
  play = () => {
  };
  wake = () => {
  };
  hide = false;
  get choices() {
    return this.panel?.choices || [];
  }
  get current() {
    return this.choices[this.index];
  }
  /** Lines that have no place where the menu shows now: see vr/session.ts. */
  barred = null;
  /** For a screen reader: the focus alone doesn't say it. */
  say(text2 = "") {
    if (this.voice.textContent !== text2) this.voice.textContent = text2;
  }
  /** So that a screen reader says what's chosen. Never out of another page's hands. */
  hold() {
    const target = this.items[this.index];
    if (this.input.device !== "touch" && !this.root.hidden && target?.isConnected && document.hasFocus()) target.focus({ preventScroll: true });
  }
  open(panel5) {
    if (this.barred) panel5 = { ...panel5, choices: panel5.choices.filter((c) => !this.barred.has(c.key)) };
    this.wake();
    this.strip?.close();
    this.strip = void 0;
    this.paging.close();
    this.panel = panel5;
    const { name: name2, choices } = panel5;
    this.root.onpointerdown = null;
    this.root.replaceChildren();
    this.name = name2;
    this.items = [];
    this.hide = false;
    this.root.hidden = false;
    this.root.className = "menu " + name2 + " " + (panel5.className || "");
    this.start = performance.now();
    const main = div(this.root, "rail");
    if (name2 === "title") titleMark(main);
    else if (panel5.heading !== false) {
      const h = div(main, "head");
      if (panel5.sub) div(h, "eyebrow", panel5.sub);
      const title2 = div(h, "heading", panel5.title ?? t("menu." + name2));
      title2.id = "menuTitle";
      title2.setAttribute("role", "heading");
      title2.setAttribute("aria-level", "1");
    }
    this.list = div(main, "list");
    // In a menu, screen readers leave the arrow keys to the game, and say which line of how many it is.
    this.list.setAttribute("role", "menu");
    this.list.setAttribute("aria-labelledby", "menuTitle");
    const saved = this.remembered[name2];
    const found = saved && saved.index === this.memory[name2] ? choices.findIndex((c) => c.key === saved.key) : -1;
    this.index = clamp(panel5.defaultIndex ?? (found >= 0 ? found : this.memory[name2] ?? 0), 0, Math.max(0, choices.length - 1));
    this.detail = div(main, "detail");
    this.detail.id = "menuHelp";
    this.body = div(this.root, "content");
    this.body.id = "menuSheet";
    if (panel5.custom) panel5.custom(this.body);
    choices.forEach((o, i) => {
      const btn = dom("button", "choice", this.list);
      if (o.native) btn.dataset.native = "";
      btn.dataset.key = o.key;
      btn.setAttribute("role", "menuitem");
      btn.classList.toggle("muted", !!o.disabled);
      btn.setAttribute("aria-disabled", String(!!o.disabled));
      if (o.ink) btn.style.setProperty("--inkmark", o.ink);
      if (o.icon || name2 === "title") icon(btn, "dial", o.icon || badges[o.key] || emblem_default);
      else if (o.ink) span(btn, "swatch");
      const label2 = span(btn, "label", o.label ?? t("menu." + o.key));
      if (o.lang) label2.lang = o.lang;
      if (o.tag) span(btn, "tag", o.tag);
      if (o.value) {
        const value = div(btn, "value");
        if (o.adjust) {
          const prev = arrow(value, "prev");
          prev.onclick = (e2) => {
            e2.stopPropagation();
            this.focus(i);
            this.adjust(-1);
          };
        }
        span(value, "readout", o.value());
        if (o.adjust) {
          const next = arrow(value, "next");
          next.onclick = (e2) => {
            e2.stopPropagation();
            this.focus(i);
            this.adjust(1);
          };
        }
      } else if (!o.disabled) arrow(btn, "chev");
      if (o.fill && o.set) {
        btn.classList.add("slider");
        const track = div(btn, "track");
        div(track, "portion").style.width = o.fill() * 100 + "%";
        const set2 = (e2) => {
          if (o.disabled || this.suppress) return;
          const b = track.getBoundingClientRect();
          this.focus(i);
          o.set?.((e2.clientX - b.left) / b.width);
          this.refresh();
        };
        track.onpointerdown = (e2) => {
          e2.stopPropagation();
          track.setPointerCapture(e2.pointerId);
          set2(e2);
        };
        track.onpointermove = (e2) => {
          if (track.hasPointerCapture(e2.pointerId)) set2(e2);
        };
        track.onclick = (e2) => e2.stopPropagation();
      }
      btn.onpointerenter = (e2) => {
        if (e2.pointerType === "mouse" && performance.now() - this.start > 55 && (e2.movementX || e2.movementY)) this.focus(i, true, false);
      };
      btn.onpointermove = (e2) => {
        if (e2.pointerType === "mouse" && (e2.movementX || e2.movementY)) this.focus(i, true, false);
      };
      btn.onclick = (e2) => {
        // A finger's click was looked at on its way here. One without a finger always counts.
        if (e2.button === 2 || this.panel !== panel5) return;
        this.focus(i, false, false);
        this.action("ok", e2.isTrusted);
      };
      this.items.push(btn);
    });
    if (panel5.back) {
      const back = dom("button", "back", this.root);
      arrow(back, "prev");
      span(back, "backLabel", t("menu.back"));
      back.onclick = () => this.action("back");
    }
    if (name2 === "playback" || name2 === "shutter") this.strip = new FilmStrip(this);
    this.paging.open(this.root, this.list, this.body, this.detail, name2, () => this.items[this.index]);
    this.say(this.root.querySelector(".heading")?.textContent);
    this.focus(this.index, false, true, true);
    this.prompts();
  }
  prompts() {
    this.help();
    this.root.querySelector(".hints")?.remove();
    if (!this.panel || this.input.device === "touch") return;
    const hints = div(this.root, "hints");
    const hint = (key2, label2) => {
      const wrap3 = div(hints, "hint");
      wrap3.dataset.action = key2;
      span(wrap3, "key", glyph(key2));
      span(wrap3, "", t("menu." + label2));
    };
    if (this.name === "about") {
      hint("topic", "topics");
      hint("scroll", "scroll");
      hint("ok", "turnpage");
    } else if (this.name === "playback") {
      const mark = (key2, label2) => {
        const w = div(hints, "hint");
        span(w, "key", key2);
        span(w, "", t(label2));
      };
      mark("↔", "replay.seek");
      mark(glyph("prev") + " / " + glyph("next"), "menu.choose");
      mark(glyph(this.input.device === "pad" ? "camera" : "hud"), "replay.hide");
    } else if (this.items.length) hint("ok", "choose");
    if (this.panel.back) hint("back", "back");
    if (this.panel.tab && this.name !== "about") {
      hint("prev", "back");
      hint("next", "next");
    }
    if (this.current?.reset && !this.current.disabled) hint("restore", "reset");
    if (this.paging.prompt) hint("read", "scroll");
    const ix = div(hints, "page");
    if (this.items.length > 6) ix.textContent = this.index + 1 + " / " + this.items.length;
  }
  focus(i, beep = false, scroll = true, force = false) {
    if (!this.panel || !this.items.length) return;
    const n = mod(i, this.items.length);
    if (n === this.index && !force) return;
    this.index = n;
    this.body.scrollTop = 0;
    this.detail.scrollTop = 0;
    this.paging.schedule();
    if (beep) this.play("ui_move", 0.18);
    this.memory[this.name] = this.index;
    this.remembered[this.name] = { index: n, key: this.current.key };
    this.items.forEach((b, j) => {
      b.classList.toggle("chosen", j === n);
      b.tabIndex = j === n ? 0 : -1;
      b.setAttribute("aria-current", String(j === n));
      b.removeAttribute("aria-describedby");
    });
    const target = this.items[n];
    this.refresh();
    this.prompts();
    // What's said for the whole menu is said once, and what stands beside it whenever it's something new.
    const sheet = this.paging.active && !sheetsUnread.has(this.name) ? this.body.textContent : "";
    const read = [...force || this.current.detail ? ["menuHelp"] : [], ...sheet && (force || sheet !== this.told) ? ["menuSheet"] : []];
    if (read.length) target.setAttribute("aria-describedby", read.join(" "));
    this.told = sheet;
    if (scroll && target?.isConnected) this.reveal();
    this.hold();
  }
  reveal() {
    this.items[this.index]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  // Labels that contain an action depend on the last device, even when
  // no selection changed. Refresh them alongside the footer without
  // firing focus handlers, rebuilding the panel or moving the slider.
  help(force = false) {
    const choice = this.current;
    if (!choice || !this.panel) return;
    const desc = choice.detail ?? this.panel.info;
    const button2 = this.detail.querySelector(".restoreValue");
    if (this.input.device === "touch" && choice.reset && !choice.disabled && !choice.detail) {
      if (button2) return;
      this.detail.replaceChildren();
      const reset2 = dom("button", "restoreValue", this.detail, t("tools.reset"));
      reset2.onclick = () => this.action("menu");
    } else if (force || button2 || typeof desc === "function") {
      const value = typeof desc === "function" ? desc() : desc || "";
      if (force || button2 || this.detail.textContent !== value) this.detail.textContent = value;
    }
    this.detail.dir = dir;
  }
  refresh() {
    const p = this.panel;
    if (!p || !this.current) return;
    this.items.forEach((item, i) => {
      const o = p.choices[i];
      const value = item.querySelector(".readout");
      if (o?.value && value) value.textContent = o.value();
      const portion = item.querySelector(".portion");
      if (o?.fill && portion) portion.style.width = o.fill() * 100 + "%";
    });
    this.help(true);
    p.focus?.(this.index, this.current);
  }
  adjust(n) {
    if (!this.current?.adjust || this.current.disabled) return;
    this.play("ui_move", 0.2);
    this.current.adjust(n);
    this.refresh();
    this.say(this.current?.value?.());
    this.reveal();
    this.paging.schedule();
  }
  action(a, trusted = false) {
    const p = this.panel;
    if (!p || p.action?.(a)) return;
    if (a === "joinkey") {
      // The space bar, as on any page. Not the handbrake somebody was still working when the menu came.
      if (performance.now() - this.start > 700) this.action("ok", trusted);
      return;
    }
    if (a === "up" || a === "down") this.focus(this.index + (a === "up" ? -1 : 1), true);
    if (a === "ok" && this.current) {
      if (this.current.disabled) {
        this.play("ui_error");
        return;
      }
      if (this.current.native && !trusted) return this.current.native();
      this.play(this.current.adjust ? "ui_move" : "ui_confirm", 0.33);
      this.current.run();
      if (this.panel === p) {
        this.refresh();
        if (this.current?.adjust) {
          this.say(this.current.value?.());
          this.reveal();
        }
      }
    }
    if (a === "back" || a === "pause") {
      this.play("ui_back", 0.295);
      p.back?.();
    }
    if (a === "right" || a === "left") this.adjust(a === "right" ? 1 : -1);
    if (a === "prev" || a === "next") {
      const sign = a === "next" ? 1 : -1;
      if (p.tab) p.tab(sign);
      else this.focus(clamp(this.index + sign * 5, 0, this.items.length - 1), true);
    }
    if (a === "menu" && this.current?.reset && !this.current.disabled) {
      this.current.reset();
      this.refresh();
    }
  }
  close() {
    this.strip?.close();
    this.strip = void 0;
    this.paging.close();
    this.panel = void 0;
    this.root.onpointerdown = null;
    this.root.replaceChildren();
    this.name = "";
    this.root.className = "";
    this.items = [];
    this.root.hidden = true;
  }
  confirm(message, info2, onOk, back) {
    this.open({ name: "confirm", title: message, info: info2, className: "dialog", back, defaultIndex: 0, choices: [button("cancel", back), button("confirm", onOk)] });
  }
};


// src/view/paging.ts
var Paging = class {
  constructor(input, redraw) {
    this.input = input;
    this.redraw = redraw;
  }
  input;
  redraw;
  tracks = [];
  root;
  watcher = new ResizeObserver(() => this.layout());
  pending = 0;
  selection;
  book = false;
  hasMore = false;
  active = false;
  close() {
    this.watcher.disconnect();
    for (const v of this.tracks) v.area.removeEventListener("scroll", this.motion);
    this.tracks = [];
    this.root = void 0;
    this.selection = void 0;
    this.active = false;
    this.hasMore = false;
    cancelAnimationFrame(this.pending);
    this.pending = 0;
  }
  open(root, list, body, detail, name2, current) {
    this.root = root;
    this.book = name2 === "about";
    this.active = !["inspect", "closeups", "shutter", "album", "playback", "observe", "parade", "expose"].includes(name2);
    this.selection = current;
    for (const [index2, area] of [list, body, detail].entries()) {
      const label2 = ["options", "sheet", "hint"][index2];
      const rail = document.createElement("div"), thumb = document.createElement("div");
      rail.className = "readTrack " + label2 + "Track";
      rail.hidden = true;
      rail.setAttribute("aria-hidden", "true");
      rail.append(thumb);
      root.append(rail);
      this.tracks.push({ area, rail, thumb, label: label2 });
      area.addEventListener("scroll", this.motion, { passive: true });
      this.watcher.observe(area);
    }
    this.watcher.observe(root);
    this.schedule();
  }
  get prompt() {
    return this.hasMore && this.active && !this.book;
  }
  get movable() {
    return this.tracks.slice(1).filter((v) => !v.rail.hidden);
  }
  page(scroll) {
    if (!this.active) return false;
    const next = this.movable.find(({ area: a }) => scroll < 0 ? a.scrollTop > 0 : a.scrollTop < a.scrollHeight - a.clientHeight - 1);
    if (next) next.area.scrollTop += Math.sign(scroll) * next.area.clientHeight * 0.77;
    return this.movable.length !== 0;
  }
  stick(dt) {
    if (!this.active || !this.hasMore || this.input.device !== "pad" || this.input.drive) return;
    const pad = this.input.availablePad();
    if (!pad?.connected) return;
    const n = this.input.axis(pad, 2)[1];
    if (Math.abs(n) > 0.05) {
      const next = this.movable.find(({ area: a }) => n < 0 ? a.scrollTop > 0 : a.scrollTop < a.scrollHeight - a.clientHeight - 1);
      if (next) next.area.scrollTop += n * dt * Math.max(276, next.area.clientHeight * 1.3);
    }
  }
  motion = () => this.schedule();
  schedule() {
    if (!this.pending && this.root) this.pending = requestAnimationFrame(() => {
      this.pending = 0;
      this.layout(false);
    });
  }
  layout(resized = true) {
    if (!this.root || this.root.hidden) return;
    const anchor = this.root.getBoundingClientRect();
    const chosen = this.selection?.();
    for (const { area, rail, thumb, label: label2 } of this.tracks) {
      const box12 = area.getBoundingClientRect(), range = area.scrollHeight - area.clientHeight;
      const list = label2 === "options";
      const hide = !this.active && label2 !== "sheet" || range <= 3 || box12.height < 20 || !area.clientWidth || !["auto", "scroll"].includes(getComputedStyle(area).overflowY);
      rail.hidden = hide;
      if (hide) {
        if (list) area.style.maskImage = "";
        continue;
      }
      const h = area.clientHeight, span5 = clamp(h * h / area.scrollHeight, 16, h);
      if (resized && chosen && list) {
        const rect = chosen.getBoundingClientRect();
        if (rect.top < box12.top) area.scrollTop += rect.top - box12.top;
        else if (rect.bottom > box12.bottom) area.scrollTop += rect.bottom - box12.bottom;
      }
      const t2 = clamp(area.scrollTop / range);
      rail.style.cssText = "height:" + h + "px;left:" + Math.min(innerWidth - 7, box12.right - anchor.left + 4) + "px;top:" + (box12.top - anchor.top) + "px";
      thumb.style.cssText = "height:" + span5 + "px;transform:translateY(" + t2 * (h - span5) + "px)";
      if (list && chosen) {
        const c = chosen.getBoundingClientRect();
        const a = area.scrollTop > 2 ? Math.min(24, h * 0.14, Math.max(c.top - box12.top - 1, 0)) : 0;
        const b = area.scrollTop < range - 2 ? Math.min(24, h * 0.14, Math.max(box12.bottom - c.bottom - 1, 0)) : 0;
        area.style.maskImage = "linear-gradient(transparent 0,#000 " + a + "px,#000 " + (h - b) + "px,transparent 100%)";
      }
    }
    const more = this.movable.length !== 0;
    if (more !== this.hasMore) {
      this.hasMore = more;
      this.redraw();
    }
  }
};


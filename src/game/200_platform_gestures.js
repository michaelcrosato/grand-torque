// src/platform/gestures.ts
var Gestures = class {
  constructor(input) {
    this.input = input;
    input.cancelGesture = () => this.reset();
    const use = (ev, held) => {
      if (this.input.disabled || !(ev.target instanceof HTMLElement)) return;
      if (ev.target.closest("button,.track,.list,.note,.content,.back,.rail,.timeline,[data-native]")) return;
      return held ?? this.start(ev);
    };
    addEventListener("pointerdown", (e2) => {
      if (e2.button !== 0 && e2.button !== 1) return;
      const lens = use(e2, this.lens);
      if (!lens) return;
      this.lens = lens;
      const node = e2.target;
      node.setPointerCapture(e2.pointerId);
      this.members.set(e2.pointerId, { id: e2.pointerId, x: e2.clientX, y: e2.clientY, node, button: e2.button });
      if (this.members.size > 1) this.moved = 100;
      e2.stopImmediatePropagation();
      if (e2.pointerType !== "mouse" || e2.button !== 0) e2.preventDefault();
    }, true);
    addEventListener("pointermove", (e2) => {
      const p = this.members.get(e2.pointerId), l = this.lens;
      if (!p || !l) return;
      const q2 = [...this.members.values()].find((x) => x !== p), len = q2 && Math.hypot(p.x - q2.x, p.y - q2.y);
      const dx2 = e2.clientX - p.x, dy2 = e2.clientY - p.y;
      p.x = e2.clientX;
      p.y = e2.clientY;
      this.moved += Math.abs(dx2) + Math.abs(dy2);
      if (q2 && len && l.zoom) {
        const d = Math.hypot(p.x - q2.x, p.y - q2.y);
        if (d > 6 && len > 6) l.zoom(Math.log(d / len));
      }
      if (this.moved > 3) l.drag(dx2, dy2, this.members.size, p.button);
      e2.stopImmediatePropagation();
      e2.preventDefault();
    }, true);
    const release = (e2) => {
      const p = this.members.get(e2.pointerId);
      if (!p) return;
      this.members.delete(p.id);
      if (e2.type !== "pointerup" && this.input.drive && !this.input.seats.length && this.input.device === "touch" && !el("touch").querySelector(".pressed")) this.input.touch[0].engaged = false;
      if (p.node.hasPointerCapture(p.id)) p.node.releasePointerCapture(p.id);
      if (!this.members.size) {
        const lens = this.lens, tap = this.moved < 7 && e2.type === "pointerup";
        this.lens = void 0;
        this.moved = 0;
        lens?.end?.();
        if (tap) lens?.tap?.(p.x, p.y);
      }
      e2.stopImmediatePropagation();
    };
    for (const event2 of ["pointerup", "pointercancel", "lostpointercapture"]) addEventListener(event2, release, true);
    addEventListener("wheel", (e2) => {
      const l = use(e2);
      if (!l?.zoom) return;
      const d = e2.deltaMode === 1 ? 18 : e2.deltaMode === 2 ? innerHeight : 1;
      l.zoom(-Math.sign(e2.deltaY) * Math.min(0.52, Math.abs(e2.deltaY * d) * 177e-5));
      e2.preventDefault();
      e2.stopImmediatePropagation();
    }, { capture: true, passive: false });
    addEventListener("blur", () => this.reset());
  }
  input;
  members = /* @__PURE__ */ new Map();
  lens;
  moved = 0;
  start = () => void 0;
  reset() {
    for (const p of this.members.values()) if (p.node.hasPointerCapture(p.id)) p.node.releasePointerCapture(p.id);
    this.members.clear();
    this.moved = 0;
    const l = this.lens;
    this.lens = void 0;
    l?.end?.();
  }
};


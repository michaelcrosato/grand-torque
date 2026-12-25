// src/view/notices.ts
var dismiss;
function notice(text2, seconds, warning = false) {
  const host = el("notices");
  if (!warning && host.querySelector("[data-warning]")) return;
  dismiss?.();
  host.replaceChildren();
  const note = div(host, "note", text2);
  if (warning) note.dataset.warning = "";
  let held = [];
  const clear = () => {
    for (const { node } of held) {
      node.classList.remove("allowNotice");
      for (const key2 of ["--note-height", "--note-top", "--note-bottom"]) node.style.removeProperty(key2);
    }
    held = [];
  };
  const close = () => {
    if (dismiss !== close) return;
    clear();
    note.remove();
    dismiss = void 0;
  };
  dismiss = note.onpointerdown = close;
  let stamp = "", looked = 0;
  const areas = () => {
    const objects = [];
    const key2 = [innerWidth, innerHeight, parseFloat(getComputedStyle(note).fontSize)];
    const selectors = "#menu :is(.head,.titleMark,.list,.back,.content,.detail,.hints),#practice,#touch .control";
    for (const node of document.querySelectorAll(selectors)) {
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const weight = node.matches(".detail,.hints") ? 2 : node.matches(".content") ? 1 : 100;
      let available = 0;
      if (node.matches(".content,.detail") && !node.querySelector("button")) {
        const st = getComputedStyle(node);
        if (st.transform === "none" && st.overflowY === "auto") {
          const keep = Math.max(parseFloat(st.minHeight) || 0, node.matches(".content") ? 72 : 42);
          available = rect.height - keep;
        }
      }
      objects.push({ node, rect, weight, available });
      key2.push(rect.x, rect.y, rect.width, rect.height, weight);
    }
    return { objects, layout: key2.join("/") };
  };
  const place3 = () => {
    if (!note.isConnected) {
      close();
      return;
    }
    requestAnimationFrame(place3);
    // Looking for what it might cover takes a while. Menus move slowly.
    if (looked++ % 6) return;
    if (!note.clientWidth) return;
    const w = innerWidth, h = innerHeight, mx = Math.max(w * 0.023, 7), my = Math.max(h * 0.022, 6), gap = 7;
    const y0 = h * 0.07, a = areas();
    if (a.layout === stamp && held.every((v) => v.node.isConnected)) return;
    let { objects } = a;
    if (held.length) {
      clear();
      objects = areas().objects;
    }
    host.style.maxWidth = "";
    const widest = host.offsetWidth, widths = /* @__PURE__ */ new Set([0]);
    for (const { rect: r } of objects) for (const space of [r.left - mx - gap, w - r.right - mx - gap]) {
      if (space >= 154 && space < widest) widths.add(Math.floor(space));
    }
    let best = Infinity, bx = 0, by = y0, cap = "";
    for (const limit of widths) {
      host.style.maxWidth = limit ? limit + "px" : "";
      const nw = host.offsetWidth, nh = host.offsetHeight;
      if (nh > h - 2 * my) continue;
      const xc = (w - nw) * 0.5, xs = [xc, mx, w - mx - nw], ys = [y0, my, h - my - nh];
      for (const { rect: r } of objects) {
        xs.push(r.left - gap - nw, r.right + gap);
        ys.push(r.top - gap - nh, r.bottom + gap, r.top, r.bottom - nh, r.top - 4 - nh, r.bottom + 4);
      }
      for (const a2 of xs) for (const b of ys) {
        const x = clamp(a2, mx, w - mx - nw), y = clamp(b, my, h - my - nh);
        let penalty = 0.62 * Math.abs(x - xc) / w + 1.3 * Math.abs(y - y0) / h + (widest - nw) / w * 0.36;
        const take = [];
        for (const { rect: r, weight, available, node } of objects) {
          const dx2 = Math.min(r.right + 3, x + nw) - Math.max(r.left - 3, x);
          const dy2 = Math.min(r.bottom + 3, y + nh) - Math.max(r.top - 3, y);
          if (dx2 <= 0 || dy2 <= 0) continue;
          const above = y + nh + gap - r.top, below = r.bottom - y + gap, cut2 = Math.ceil(Math.min(above, below));
          if (cut2 <= available) {
            take.push({ node, top: above < below, cut: cut2, height: r.height - cut2 });
            penalty += 1.75 + cut2 / r.height;
          } else penalty += weight * (4 + dx2 * dy2 / (nw * nh));
        }
        if (penalty < best) {
          best = penalty;
          bx = x;
          by = y;
          cap = host.style.maxWidth;
          held = take;
        }
      }
      if (best === 0) break;
    }
    for (const { node, top: top3, cut: cut2, height: height3 } of held) {
      const css = getComputedStyle(node), t2 = parseFloat(css.marginTop) || 0, b = parseFloat(css.marginBottom) || 0;
      node.style.setProperty("--note-height", height3 + "px");
      node.style.setProperty("--note-top", t2 + (top3 ? cut2 : 0) + "px");
      node.style.setProperty("--note-bottom", b + (top3 ? 0 : cut2) + "px");
      node.classList.add("allowNotice");
    }
    host.style.maxWidth = cap;
    host.style.left = Math.round(bx) + "px";
    host.style.top = Math.round(by) + "px";
    stamp = held.length ? areas().layout : a.layout;
  };
  queueMicrotask(place3);
  setTimeout(close, seconds * 1e3);
}


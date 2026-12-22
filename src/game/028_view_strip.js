// src/view/strip.ts
var FilmStrip = class {
  constructor(menu) {
    this.menu = menu;
    const list = menu.list, strip2 = dom("div", "filmStrip");
    list.before(strip2);
    list.classList.add("wide");
    const turn = (key2, step6) => {
      const b = dom("button", "filmPage " + key2, strip2);
      b.setAttribute("aria-label", t("replay." + key2));
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 5 7 7-7 7m7-14 7 7-7 7"/></svg>';
      b.onclick = () => this.page(step6);
      return b;
    };
    this.earlier = turn("before", -1);
    strip2.append(list);
    this.more = turn("after", 1);
    list.onpointerdown = (e2) => {
      this.swiping = e2.pointerType === "touch";
    };
    list.onpointerup = () => {
      this.swiping = false;
    };
    const snapped = () => {
      clearTimeout(this.pending);
      if (!list.isConnected || !list.clientWidth) return;
      this.layout();
      const { first, last } = this.limits();
      if (this.swiping && last >= first) menu.focus(clamp(menu.index, first, last), false, false);
      this.swiping = false;
    };
    list.onscroll = () => {
      if (!list.isConnected) return;
      this.limits();
      clearTimeout(this.pending);
      this.pending = window.setTimeout(snapped, 147);
    };
    list.addEventListener("scrollend", snapped);
    this.observer = new ResizeObserver(() => this.layout());
    this.observer.observe(list);
    this.observer.observe(menu.items[0]);
    this.layout();
  }
  menu;
  observer;
  pending = 0;
  listWidth = 0;
  cellWidth = 0;
  swiping = false;
  earlier;
  more;
  // Mouse and touch can turn pages. Pad, keyboard and wheel move one item at a time.
  limits() {
    const { items: items2, list } = this.menu, box12 = list.getBoundingClientRect();
    let first = items2.length, last = -1;
    for (const [i, item] of items2.entries()) {
      const r = item.getBoundingClientRect(), mid2 = (r.left + r.right) / 2;
      if (mid2 > box12.left && mid2 < box12.right) {
        first = Math.min(i, first);
        last = i;
      }
    }
    this.earlier.disabled = first <= 0;
    this.more.disabled = last === items2.length - 1;
    return { first, last };
  }
  page(step6) {
    const { first, last } = this.limits(), menu = this.menu;
    const next = step6 > 0 ? last + 1 : first - 1;
    if (!menu.items[next]) return;
    menu.focus(next, true, false, true);
    menu.items[next].scrollIntoView({ block: "nearest", inline: step6 > 0 ? "start" : "end" });
    this.limits();
  }
  layout() {
    const { items: items2, list, index: index2 } = this.menu, w = list.clientWidth, c = items2[0]?.clientWidth;
    if (!w || !c || this.listWidth === w && this.cellWidth === c) return;
    this.swiping = false;
    this.listWidth = w;
    this.cellWidth = c;
    items2[index2]?.scrollIntoView({ block: "nearest", inline: "nearest" });
    this.limits();
  }
  close() {
    this.observer.disconnect();
    clearTimeout(this.pending);
  }
};


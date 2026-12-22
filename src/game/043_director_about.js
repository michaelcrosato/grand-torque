// src/director/about.ts
var source = ["source", "model", "usage", "date", "plan", "genre", "perspective", "tech", "artdirection", "animation", "audio", "online", "testing", "research", "environment"];
function text(p, cls, key2) {
  const line5 = div(p, cls, t(key2));
  line5.dir = "ltr";
  line5.lang = "en";
  line5.dataset.line = key2;
  return line5;
}
function about(m, back) {
  let section2 = -1;
  const top3 = [0, 1, 2, 3].map((i) => t("dev.book." + i + ".title"));
  const select = (direction) => {
    m.focus(m.index + direction, true);
  };
  const scroll = (d, page = false) => {
    const el5 = m.body, max11 = el5.scrollHeight - el5.clientHeight, n = el5.scrollTop;
    if (page && d > 0 && n >= max11 - 3) {
      select(1);
      return;
    }
    el5.scrollTop += d * (page ? Math.max(42, el5.clientHeight * 0.819) : Math.max(44, el5.clientHeight * 0.214));
  };
  const jump = (i) => () => {
    if (i === section2) m.body.scrollTop = 0;
  };
  m.open({
    name: "about",
    back,
    sub: t("identity.name"),
    defaultIndex: 0,
    choices: top3.map((title2, i) => button("section" + i, jump(i), title2)),
    action: (a) => {
      if (a === "up" || a === "down") {
        scroll(a === "up" ? -1 : 1);
        return true;
      }
      if (a === "ok") {
        scroll(1, true);
        return true;
      }
      if (a === "left" || a === "right") {
        select(a === "left" ? -1 : 1);
        return true;
      }
      return false;
    },
    tab: select,
    focus: (i) => {
      if (i === section2) return;
      section2 = i;
      const holder = m.body;
      holder.replaceChildren();
      holder.dataset.native = "true";
      holder.dir = "ltr";
      holder.lang = "en";
      holder.setAttribute("aria-label", top3[i]);
      const prefix = "dev.book." + i + ".";
      const chapter = div(holder, "chapter");
      const head = div(chapter, "sectionTitle");
      const n = span(head, "chapNumber", "0" + (i + 1));
      n.dir = "ltr";
      text(head, "chapterName", prefix + "title");
      const fields = i === 0 ? source : [0, 1];
      for (const key2 of fields) {
        const row2 = div(chapter, "entry" + (i ? " answer" : ""));
        text(row2, "lineName", prefix + key2 + ".label");
        text(row2, "lineText", prefix + key2 + ".text");
      }
      holder.scrollTop = 0;
    }
  });
  for (const [i, item] of m.items.entries()) {
    const label2 = item.querySelector(".label");
    label2.dir = "ltr";
    label2.lang = "en";
    const n = span(item, "sectionNumber", "0" + (i + 1));
    n.dir = "ltr";
    item.prepend(n);
    item.onclick = () => {
      m.focus(i, true);
      m.body.scrollTop = 0;
    };
  }
  for (const d of [-1, 1]) {
    const b = dom("button", d === -1 ? "turnpage first" : "turnpage last", m.list, d < 0 ? "‹" : "›");
    b.dir = "ltr";
    b.setAttribute("aria-label", t(d < 0 ? "book.previous" : "book.more"));
    b.onclick = () => select(d);
  }
}


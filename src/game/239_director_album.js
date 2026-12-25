// src/director/album.ts
var locationOf = (a) => t(a.spot === "race" ? "course." + a.spec.route : "spot." + a.spot);
var key = (slot3) => "album-" + slot3;
var photoName = (p) => window.L.proper(cars_default[p.frame.spec.grid[p.selected].model].name);
var title = (p) => t("photo.name", { car: photoName(p), spot: locationOf(p.frame) });
var optics2 = (p) => t("photo.eyes", { length: Math.round(p.lens.focal), stop: p.lens.aperture, value: p.lens.ev.toFixed(1) });
/** A copy outside the game: a phone's own share sheet where there is one, a file in the downloads elsewhere. */
async function takeOut(p) {
  const taken = new Date(p.stamp || Date.now());
  const name2 = photoName(p).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-") + "-" + new Date(+taken - taken.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) + ".jpg";
  const blob = await (await fetch(p.jpeg)).blob(), file = new File([blob], name2, { type: "image/jpeg" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) try {
    return await navigator.share({ files: [file] });
  } catch (e2) {
    // Closed again by the player, or not allowed from here: only then is the file still wanted.
    if (e2?.name === "AbortError") return;
  }
  const url = URL.createObjectURL(blob), link2 = document.createElement("a");
  link2.href = url;
  link2.download = name2;
  link2.click();
  setTimeout(() => URL.revokeObjectURL(url), 6e4);
}
var empty = () => Array.from({ length: 6 }, () => null);
async function decoded(src) {
  if (!src) return null;
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
    return img.naturalWidth && img.naturalHeight ? img : null;
  } catch {
    return null;
  }
}
var Album = class {
  constructor(photo) {
    this.photo = photo;
  }
  photo;
  real = empty();
  practice;
  camera = new PortraitCamera(this);
  printOrder = 0;
  pictured;
  verified = /* @__PURE__ */ new WeakSet();
  index = 0;
  ready = Promise.resolve();
  current;
  get g() {
    return this.photo.g;
  }
  get menu() {
    return this.g.menu;
  }
  get portrait() {
    return this.camera.current;
  }
  get entries() {
    if (!this.g.store.sandbox) return this.real;
    return this.practice ??= this.real.slice();
  }
  leave() {
    this.practice = void 0;
    this.current = void 0;
    this.camera.leave();
    this.refresh();
  }
  load() {
    this.ready = Promise.all([this.camera.load(), ...this.real.map(async (a, i) => {
      const raw = await this.g.store.read(key(i));
      if (!validFrame(raw)) return;
      const p = { ...raw, jpeg: jpegSource(raw.jpeg) ? raw.jpeg : "", thumb: jpegSource(raw.thumb) ? raw.thumb : "" };
      if (!await decoded(p.thumb)) {
        p.thumb = "";
        const image = await decoded(p.jpeg);
        if (image) {
          try {
            p.thumb = thumbnail(image, image.naturalWidth, image.naturalHeight);
          } catch {
            p.thumb = p.jpeg;
          }
          this.verified.add(p);
        } else p.jpeg = "";
      }
      this.real[i] = p;
    })]).then(() => this.refresh());
  }
  refresh() {
    const next = [...this.entries, this.portrait].filter((p) => !!p && !!p.thumb).sort((a, b) => b.stamp - a.stamp)[0] ?? null;
    // Straight into the rainy first race there's no garage yet to hang it in: Game.title asks again.
    if (next === this.pictured || !this.photo.g.view.furnished) return;
    const s = this.photo.garage;
    this.pictured = next;
    const call2 = ++this.printOrder;
    if (!next) {
      if (s?.photo) s.printImage();
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (call2 === this.printOrder) {
        this.verified.add(next);
        s.printImage(img);
      }
    };
    img.onerror = () => {
      if (call2 === this.printOrder && next.jpeg) {
        if (!("kind" in next)) next.jpeg = "";
        img.onerror = null;
        img.src = next.thumb;
      }
    };
    img.src = next.jpeg || next.thumb;
  }
  // Decode the large file only when it is needed. Other selections
  // made during the read take precedence over its eventual completion.
  async inspect(old, i) {
    if (old.jpeg && !this.verified.has(old)) {
      const result = await openMedia(this.g, decoded(old.jpeg), "photo.frame", this.browse);
      if (!result || this.entries[i] !== old) return;
      if (!result.data) old.jpeg = "";
      this.verified.add(old);
    }
    this.view(old, i);
  }
  browse = () => {
    void this.select();
  };
  async select(still, focus, checked = false) {
    const g = this.g, menu = this.menu;
    const back = () => {
      if (still) this.result(still);
      else g.clubTable();
    };
    if (!await openMedia(g, this.ready, "menu.album", back)) return;
    if (!still && !checked && g.profile.portrait && !this.portrait) {
      this.camera.prepare(() => {
        void this.select(void 0, focus, true);
      });
      return;
    }
    this.current = still;
    const put = !!still, items2 = this.entries;
    const open = (i) => {
      const old = items2[i];
      this.index = i;
      if (!still) {
        if (old) void this.inspect(old, i);
        else this.photo.new();
        return;
      }
      const apply2 = () => {
        void this.write(i, { ...still, stamp: Date.now() }, () => {
          g.notify(t("photo.stored", { n: i + 1 }), 2.3);
          this.view(items2[i], i, true);
        });
      };
      if (old) this.menu.confirm(t("photo.replace", { n: i + 1 }), t("photo.replaceinfo"), apply2, () => this.select(still, i));
      else apply2();
    };
    const choices = items2.map((p, i) => button("slot" + i, () => open(i), p ? photoName(p) : t("photo.empty"), p ? !p.thumb ? t("photo.missing") : !p.jpeg ? t("photo.small") : title(p) + "   ·   " + optics2(p) : t(put ? "photo.store" : "photo.new")));
    if (!put) {
      choices.push(button("newphoto", this.photo.new, t("photo.new")));
      if (g.profile.portrait) {
        const slot3 = choices.length;
        choices.push(button(
          "portrait",
          () => {
            this.index = slot3;
            this.showPortrait(this.browse);
          },
          void 0,
          this.portrait ? t("season.frozen") : t("photo.missing")
        ));
      }
    }
    const idx = focus ?? (put ? Math.max(0, items2.findIndex((p) => !p)) : this.index);
    const move = (n) => {
      menu.focus(n, true);
      return true;
    };
    g.resetUI();
    g.phase = "club";
    g.view.garage.focus("table");
    const caption4 = g.store.sandbox ? "photo.practice" : !put && this.portrait ? "photo.collection" : "photo.saved";
    menu.open({
      name: "album",
      title: t(put ? "photo.store" : "menu.album"),
      sub: t(caption4),
      choices,
      back,
      defaultIndex: idx,
      action: (q2) => {
        const i = menu.index, cols = innerWidth / innerHeight < 0.83 ? 2 : 3;
        if (q2 === "left" || q2 === "right" || q2 === "prev" || q2 === "next") return move(i + (q2 === "left" || q2 === "prev" ? -1 : 1));
        if (q2 === "up" || q2 === "down") {
          const col = i % cols, last = choices.length - 1;
          const bottom2 = put ? 6 - cols + col : Math.min(last, 6 + col);
          if (q2 === "up") return move(i < cols ? bottom2 : i - cols);
          return move(i >= 6 || put && i + cols >= 6 ? col : Math.min(last, i + cols));
        }
        return false;
      }
    });
    for (const [i, p] of items2.entries()) {
      const b = menu.items[i];
      const mark = div(b, "stamp");
      if (p) {
        if (p.thumb) {
          const image = dom("img", "filmImage", mark);
          image.alt = title(p);
          image.src = p.thumb;
        } else icon(mark, "savedLens", badges.table);
        const label2 = b.querySelector(".label");
        label2.textContent = p.thumb ? title(p) : t("photo.retake");
      } else div(mark, "gapMark", "+");
      span(mark, "serial", String(i + 1).padStart(2, "0"));
      b.prepend(mark);
      b.classList.add("slot");
    }
    const portrait2 = this.portrait;
    if (!put && portrait2) {
      const choice = menu.items.at(-1);
      choice.classList.add("prize");
      const preview = dom("img", "prizeImage");
      preview.alt = t("menu.portrait");
      preview.src = portrait2.thumb;
      choice.prepend(preview);
    }
  }
  async write(i, item, done) {
    const items2 = this.entries, token = ++this.g.token;
    this.menu.open({ name: "archiving", className: "dialog", title: t(item ? "photo.saving" : "photo.deleting"), choices: [], action: () => true });
    // The warning comes first: "Saved" doesn't take its place.
    if (!this.g.store.sandbox && await this.g.store.put(key(i), item) === false && item) notice(t("setting.storage"), 6, true);
    items2[i] = item;
    this.refresh();
    if (this.g.token === token && this.menu.name === "archiving") done();
  }
  preview(p, choices, back, i = -1, details = false, defaultIndex = 0) {
    const g = this.g, menu = this.menu;
    this.current = p;
    g.phase = "media";
    g.input.clear();
    g.gestures.reset();
    const bare = (on) => {
      menu.root.classList.toggle("bare", on);
    };
    const click = () => bare(!menu.root.classList.contains("bare"));
    const award = "kind" in p;
    menu.open({
      name: "lightbox",
      title: award ? t("menu.portrait") : photoName(p),
      sub: award ? t("season.stamp") : i < 0 ? locationOf(p.frame) : !p.jpeg ? t("photo.small") : t("photo.slot", { n: i + 1 }),
      back,
      choices,
      defaultIndex,
      className: details ? "metadata" : "proof",
      action: (q2) => {
        if (q2 === "hud" || q2 === "camera") {
          click();
          return true;
        }
        if (menu.root.classList.contains("bare")) {
          if (q2 === "ok" || q2 === "back" || q2 === "pause") bare(false);
          return true;
        }
        if (details && (q2 === "up" || q2 === "down" || q2 === "next" || q2 === "prev")) {
          const delta = q2 === "up" || q2 === "prev" ? -1 : 1;
          menu.body.scrollBy({ top: delta * menu.body.clientHeight * 0.36 });
          return true;
        }
        if (q2 === "left" || q2 === "right") {
          menu.focus(menu.index + (q2 === "left" ? -1 : 1), true);
          return true;
        }
        return false;
      },
      custom: (root) => {
        if (!details) return;
        const data = card(root, award ? t("tour.collection") : locationOf(p.frame), t("photo.info"));
        labelled(data, t("photo.date"), new Intl.DateTimeFormat(window.L.lang, { dateStyle: "medium" }).format(p.stamp));
        labelled(data, t("menu.time"), t("light." + (award ? p.light : p.frame.light)));
        if (!award && !p.frame.garage) labelled(data, t("menu.weather"), t("weather." + p.frame.spec.weather));
        labelled(data, t("photo.lens"), p.lens.focal.toFixed(1) + " mm");
        labelled(data, t("photo.stop"), "f/" + p.lens.aperture);
        if (!award && p.frame.spot === "race") labelled(data, t("photo.shutter"), p.lens.shutter ? t("photo.seconds", { n: p.lens.shutter }) : t("photo.still"));
        labelled(data, t("photo.ev"), p.lens.ev.toFixed(1) + " EV");
        labelled(data, t("photo.focus"), p.lens.focus.toFixed(2) + " m");
        const camera = award ? p.lens : cameraPosition5(p);
        labelled(data, t("photo.range"), camera.range.toFixed(2) + " m");
        labelled(data, t("photo.height"), camera.height.toFixed(2) + " m");
        labelled(data, t("photo.centre"), p.lens.offset.toFixed(2) + " m");
        labelled(data, t("photo.pan"), (p.lens.pan ?? 0).toFixed(2) + " m");
        labelled(data, t("photo.angle"), p.lens.azimuth.toFixed(1) + "°");
        labelled(data, t("photo.roll"), p.lens.roll.toFixed(1) + "°");
        const scale2 = p.jpeg ? 1 : Math.min(1, 592 / Math.max(p.width, p.height));
        labelled(data, t("photo.size"), Math.round(p.width * scale2) + " × " + Math.round(p.height * scale2));
        if (award) {
          div(data, "cardCopy", t("season.frozen"));
          for (const v of dir === "rtl" ? p.cars : p.cars.slice().reverse()) {
            const row2 = labelled(data, window.L.proper(cars_default[v.model].name), t("studio.gloss" + v.look.finish));
            const chip = span(row2.querySelector(".measure"), "swatch");
            chip.style.setProperty("--inkmark", v.look.paint);
            chip.setAttribute("role", "img");
            chip.setAttribute("aria-label", paintName(v.look.paint));
          }
        }
      }
    });
    const paper2 = div(menu.root, "contactProof");
    const bg = dom("img", "photoBack", paper2);
    const img = dom("img", "photoFront", paper2);
    img.alt = award ? t("menu.portrait") : title(p);
    bg.alt = "";
    img.src = bg.src = p.jpeg || p.thumb;
    img.draggable = bg.draggable = false;
    paper2.onclick = click;
    menu.root.prepend(paper2);
  }
  takeOut(p) {
    void takeOut(p).catch(() => this.g.notify(t("photo.unavailable"), 3));
  }
  async showPortrait(back) {
    if (this.g.vr.active) return back();
    if (!this.portrait && !await openMedia(this.g, this.ready, "menu.portrait", back)) return;
    this.camera.prepare(() => {
      const p = this.portrait;
      if (!p) {
        back();
        return;
      }
      const leave = () => {
        this.current = void 0;
        back();
      };
      const hide = () => this.menu.root.classList.toggle("bare");
      const resume = () => show(1);
      const info2 = () => this.preview(p, [button("return", resume), button("hide", hide, t("photo.clean"))], resume, -1, true);
      const show = (at3) => this.preview(p, [
        button("next", leave, t("menu.done")),
        button("info", info2, t("photo.info")),
        button("hide", hide, t("photo.clean"))
      ], leave, -1, false, at3);
      show(0);
    });
  }
  result = (p) => {
    const resume = () => this.result(p);
    const discard = (go) => this.menu.confirm(t("photo.discard"), t("photo.discardinfo"), go, resume);
    const back = () => discard(() => this.photo.edit());
    this.preview(p, [
      button("save", () => this.select(p), t("photo.save")),
      button("edit", back, t("photo.again")),
      button("device", () => this.takeOut(p), t("photo.device")),
      button("hide", () => this.menu.root.classList.toggle("bare"), t("photo.clean")),
      button("done", () => discard(this.photo.finish))
    ], back);
  };
  view = (p, i, after = false, at3 = 0) => {
    const resume = () => {
      const q2 = this.entries[i];
      if (q2) this.view(q2, i, after, at3);
      else this.browse();
    };
    const back = () => {
      this.current = void 0;
      if (after) this.photo.finish();
      else this.browse();
    };
    const infoReturn = () => this.view(p, i, after, 1);
    const data = () => this.preview(p, [button("return", infoReturn), button("hide", () => this.menu.root.classList.toggle("bare"), t("photo.clean"))], infoReturn, i, true);
    const remove = () => this.menu.confirm(t("photo.remove", { n: i + 1 }), title(p), () => {
      void this.write(i, null, () => {
        this.g.notify(t("photo.cleared", { n: i + 1 }), 2.3);
        back();
      });
    }, resume);
    if (!p.thumb) {
      this.current = p;
      this.menu.open({ name: "recover", title: photoName(p), sub: t("photo.slot", { n: i + 1 }), back, info: t("photo.missing"), choices: [
        button("edit", () => this.photo.develop(p, resume), t("photo.retake")),
        button("delete", remove, t("photo.delete")),
        button("done", back)
      ] });
      return;
    }
    this.preview(p, [
      button("done", back),
      button("info", data, t("photo.info")),
      button("edit", () => {
        if (after) this.photo.edit();
        else this.photo.develop(p, resume);
      }, t(after ? "photo.take" : p.jpeg ? "photo.again" : "photo.retake")),
      ...p.jpeg && !this.g.vr.active ? [button("device", () => this.takeOut(p), t("photo.device"))] : [],
      button("hide", () => this.menu.root.classList.toggle("bare"), t("photo.clean")),
      button("delete", remove, t("photo.delete"))
    ], back, i, false, at3);
  };
};


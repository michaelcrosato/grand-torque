// src/director/archive.ts
async function openMedia(g, action, title2, back) {
  const menu = g.menu, token = ++g.token;
  let panel5 = menu.panel;
  const current = () => g.token === token && menu.panel === panel5;
  const cancel = () => {
    if (current()) {
      g.token++;
      back();
    }
  };
  const timer = setTimeout(() => {
    if (!current()) return;
    panel5 = {
      name: "mediaRead",
      className: "dialog",
      title: t(title2),
      sub: t("menu.reading"),
      choices: [button("cancel", cancel)],
      back: cancel
    };
    menu.open(panel5);
  }, 235);
  try {
    const data = await action;
    while (current() && g.films.run) await new Promise(requestAnimationFrame);
    return current() ? { data } : null;
  } finally {
    clearTimeout(timer);
  }
}



// Which of the page's languages this visitor gets. English comes with the page. The others are either all in
// #game-translations, or each in a file of its own (data-files says where, data-have which): then only this
// visitor's is fetched, and asked for here so that it is on its way before the loading screen needs its words.
window.__torqueText = (() => {
  const own = (bag, id) => bag && typeof bag === "object" && Object.hasOwn(bag, id) ? bag[id] : void 0;
  const read = (id) => {
    try {
      const obj = JSON.parse(document.getElementById(id).textContent);
      return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : {};
    } catch {
      return {};
    }
  };
  const locale = (id) => {
    try {
      return new Intl.Locale(id).maximize();
    } catch {
      return null;
    }
  };
  const source = read("game-lines"), { files, have: listed, stamp } = document.getElementById("game-translations").dataset;
  let add = files ? {} : read("game-translations");
  const base = typeof source.language === "string" && locale(source.language) ? source.language : "en";
  const requested = new URLSearchParams(location.search).get("lang");
  const pseudo = ["en-XA", "zh-XC", "ar-XB"];
  const key = "lang:" + location.pathname;
  const offered = files ? listed.split(" ") : Object.keys(add).filter((id) => locale(id) && own(add, id)?.lines && typeof add[id].lines === "object" && !Array.isArray(add[id].lines));
  const languages = [base, ...offered.filter((id) => id !== base && !pseudo.includes(id))];
  const pick = () => {
    if (requested && pseudo.includes(requested)) return requested;
    let saved = null;
    try {
      saved = localStorage.getItem(key);
    } catch {
    }
    for (const code of [requested, saved, ...navigator.languages || [navigator.language]]) {
      if (!code || pseudo.includes(code)) continue;
      // Norwegian: browsers say "no" or "nn", the lines are in Bokmål.
      const q = locale(code.replace(/^(no|nn)\b/i, "nb"));
      if (!q) continue;
      const match = languages.find((s) => s.toLowerCase() === code.toLowerCase()) || languages.find((s) => locale(s)?.language === q.language && locale(s)?.script === q.script) || languages.find((s) => locale(s)?.language === q.language);
      if (match) return match;
    }
    return base;
  };
  const lang = pick(), file = files && lang !== base && !pseudo.includes(lang) ? files + lang + ".js?v=" + stamp : "";
  if (file) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "script";
    link.href = file;
    document.head.append(link);
  }
  return {
    source, base, requested, pseudo, key, languages, lang,
    /** The other languages' lines, or this visitor's only. */
    get add() {
      return files ? window.__torqueLines || {} : add;
    },
    /** Just before the words are first needed: the page waits here for the file, and stays in English without it. */
    write() {
      if (file) document.write('<script src="' + file + '"><\/script>');
    }
  };
})();

// src/platform/cadence.ts
var complete2 = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\u0900-\u0dff\u0f00-\u109f]/u;
var joined = /\p{Script=Arabic}/u;
var terminal = /\p{Sentence_Terminal}/u;
var letters = /[\p{L}\p{N}]/u;
function encode(value, lib) {
  const onset = "fkrtgmvnbhslzpd", vowels = "uaio";
  let word = "", coded = "", count2 = 0;
  const sing = (s) => {
    const n = lib.hash(s);
    if (count2++ < 192) coded += onset[n % onset.length] + vowels[(n >>> 6) % vowels.length];
  };
  const close = () => {
    if (!word) return;
    const chars = Array.from(word), len = chars.length, n = Math.max(1, Math.round(len / 2.5));
    for (let i = 0; i < n; i++) sing(chars.slice(Math.round(i * len / n), Math.round((i + 1) * len / n)).join(""));
    word = "";
  };
  for (const p of window.L.pieces(value.slice(0, 2048))) {
    if (p[0] === "{" || count2 >= 192) continue;
    if (letters.test(p)) {
      if (joined.test(p)) {
        close();
        const chars = Array.from(p).filter((s) => letters.test(s));
        sing(p);
        if (chars.length >= 4) sing(chars.slice(-2).join(""));
      } else if (complete2.test(p) || p.length > 2 && /\p{Mark}/u.test(p)) {
        close();
        sing(p);
      } else word += p;
    } else {
      close();
      if (terminal.test(p)) coded += /[?؟？]/.test(p) ? "?" : /[!！]/.test(p) ? "!" : ".";
      else if (/[,，、،;؛]/.test(p)) coded += ",";
      if (!coded.endsWith(" ")) coded += " ";
    }
  }
  close();
  return coded.trim();
}
function duration3(text2, lib, seed) {
  const random = lib.rng(seed), units = lib.syllables(text2);
  let weight = 0, pause = 0;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    weight += (0.8 + 0.12 * Math.min(4, u.onset.length + u.coda.length)) * (0.9 + 0.2 * random());
    pause += u.end ? u.end === "," ? 0.16 : 0.32 : i + 1 < units.length && units[i + 1].word !== u.word ? 0.045 : 0;
  }
  return { weight, pause };
}
function phrase(input, source2, teo) {
  const lib = window.MyGameAudio, character = teo ? "elder" : "heroine";
  const text2 = input.replace(/[\u2068\u2069]/g, "");
  const seed = lib.hash((source2 || text2) + character);
  const profile2 = lib.VOICES[character];
  if ((!source2 || source2 === text2) && !/[^A-Za-zÀ-ÿ0-9 ,.'’?!:;-]/.test(text2)) return { text: text2, character, seed };
  const ref = duration3(source2 || text2, lib, seed);
  let token = encode(text2, lib);
  let d = duration3(token, lib, seed);
  if (!d.weight) return null;
  const target = ref.weight ? ref.weight / profile2.speed + ref.pause : d.weight / profile2.speed + d.pause;
  if (d.pause > target * 0.53) {
    token = token.replace(/[ ,]/g, "");
    d = duration3(token, lib, seed);
  }
  if (d.pause > target * 0.53) {
    let remaining = Math.floor(target * 0.53 / 0.32);
    token = token.replace(/[.?!]/g, (p) => remaining-- > 0 ? p : "");
    d = duration3(token, lib, seed);
  }
  return { text: token, character: { ...profile2, speed: d.weight / (target - d.pause) }, seed };
}


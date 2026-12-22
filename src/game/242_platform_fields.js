// src/platform/fields.ts
var alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
var Fields = class {
  constructor(bounds) {
    this.bounds = bounds;
    this.widths = bounds.map(([min5, max11]) => Math.ceil(Math.log2(max11 - min5 + 1)));
    this.length = Math.ceil(this.widths.reduce((n, bits2) => n + bits2, 0) / 6);
  }
  bounds;
  widths;
  length;
  encode(values) {
    let bits2 = 0, word = 0, out = "";
    if (values.length !== this.widths.length) throw new Error("Incomplete record");
    for (let i = 0; i < this.widths.length; i++) {
      const v = values[i], lo = this.bounds[i][0];
      if (!Number.isSafeInteger(v) || v < lo || v > this.bounds[i][1]) throw new RangeError("Out of range field " + i);
      word |= v - lo << bits2;
      bits2 += this.widths[i];
      while (bits2 >= 6) {
        out += alphabet[word & 63];
        word >>>= 6;
        bits2 -= 6;
      }
    }
    if (bits2) out += alphabet[word];
    return out;
  }
  decode(text2) {
    if (typeof text2 !== "string" || text2.length !== this.length) return;
    const row2 = [];
    let offset = 0, word = 0, bits2 = 0;
    for (let i = 0; i < this.widths.length; i++) {
      const n = this.widths[i];
      while (bits2 < n) {
        const digit = alphabet.indexOf(text2[offset++]);
        if (digit < 0) return;
        word |= digit << bits2;
        bits2 += 6;
      }
      const value = (word & (1 << n) - 1) + this.bounds[i][0];
      if (value > this.bounds[i][1]) return;
      row2.push(value);
      word >>>= n;
      bits2 -= n;
    }
    return word ? void 0 : row2;
  }
};


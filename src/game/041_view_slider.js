// src/view/slider.ts
function slider(key2, label2, min5, max11, step6, current, set2, unit = "", defaultValue) {
  const digits = (x) => String(x).split(".")[1]?.length ?? 0;
  const decimals = Math.max(digits(step6), digits(min5));
  const fix = (x) => {
    if (x <= min5) return min5;
    if (x >= max11) return max11;
    const tick = +(Math.round((x - min5) / step6) * step6 + min5).toFixed(5);
    return max11 - x < Math.abs(tick - x) ? max11 : tick;
  };
  const adjust = (q2) => {
    const v = current();
    const at3 = v === max11 && q2 < 0 ? min5 + step6 * Math.ceil((max11 - min5) / step6 - 1e-8) : v;
    set2(fix(at3 + step6 * q2));
  };
  return {
    key: key2,
    label: label2,
    adjust,
    run: () => adjust(current() >= max11 ? -1 : 1),
    value: () => {
      return unit === "%" ? Math.round(current() * 100) + " %" : current().toFixed(decimals) + (unit ? " " + unit : "");
    },
    fill: () => (current() - min5) / (max11 - min5),
    set: (f) => set2(fix(min5 + clamp(f) * (max11 - min5))),
    reset: defaultValue === void 0 ? void 0 : () => set2(defaultValue)
  };
}


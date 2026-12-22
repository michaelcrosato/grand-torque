// src/view/baycycle.ts
var pushing = (t2) => smooth(0.52, 0.641, t2) * smooth(1.095, 1.036, t2) + smooth(3.909, 4.005, t2) * smooth(4.454, 4.384, t2);
var feed = (t2, fresh) => fresh ? 0.604 * smooth(1.434, 0.199, t2) : 0.891 * smooth(2.992, 4.461, t2);
var reach = (t2) => smooth(0, 0.184, t2) * smooth(5, 4.844, t2);
var depart = (t2) => smooth(1.829, 2.844, t2);
var arrive = (t2) => smooth(3.158, 2.123, t2);
var withdraw = (t2) => smooth(1.266, 1.946, t2);
var install = (t2) => smooth(3.807, 3.079, t2);
var rise = (t2) => smooth(2.975, 3.341, t2);
var settle = (t2) => smooth(1.58, 1.969, t2);
var slope = (t2, f) => (f(t2 + 4e-3) - f(t2 - 4e-3)) * 125;
var rack2 = (t2) => feed(t2, true) + feed(t2, false);
function workshop(t2) {
  const lift = slope(t2, liftAt);
  const spin2 = pushing(t2);
  const release = t2 < 2.5;
  const throttle = release ? smooth(0.639, 1.065, t2) : smooth(4.323, 4, t2);
  const wheels = Math.abs(slope(t2, depart)) + Math.abs(slope(t2, arrive));
  const cart = Math.abs(slope(t2, rack2)) + Math.abs(slope(t2, reach)) * 0.114;
  const roll = clamp((wheels * 0.411 + cart) * 0.839);
  const fit = 0.569 * (Math.abs(slope(t2, withdraw)) + Math.abs(slope(t2, install)));
  const valve2 = clamp(-lift * 0.431);
  const pump = clamp(lift * 0.447);
  const clunk = (time) => smooth(time - 0.027, time, t2) * smooth(time + 0.118, time, t2);
  const seat2 = clunk(0.184) * 0.84 + clunk(1.961) + clunk(3.81) + clunk(4.841) * 0.79;
  return { pump, valve: valve2, roll, fit, spin: spin2, throttle, seat: seat2 };
}


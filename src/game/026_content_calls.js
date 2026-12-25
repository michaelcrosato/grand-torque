// src/content/calls.json
var calls_default = {
  crossings: [
    { at: 223, reverse: false, route: "coast", line: "radio.left" },
    { at: 223, reverse: false, route: "ridge", line: "radio.left" },
    { at: 1084, reverse: false, route: "ridge", line: "radio.ridge" }
  ],
  timed: [
    { tick: 100, event: "quay", line: "radio.start" },
    { tick: 160, event: "ridge", line: "radio.draft" },
    { tick: 8160, weather: "shower", service: true, line: "pit.expect" },
    { tick: 27600, weather: "shower", line: "radio.grip" }
  ],
  pits: { near: -355, earliest: -407, latest: -145, normal: "radio.rightpit", reversed: "radio.leftpit" },
  actions: { rain: "radio.fall", merge: "pit.merge", record: "radio.best" }
};


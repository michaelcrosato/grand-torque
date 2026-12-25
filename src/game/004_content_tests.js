// src/content/tests.json
var tests_default = [
  {
    id: "launch",
    verb: "reach",
    seconds: 16,
    goal: "Reach 110 km/h before the 220 m line.",
    start: -140,
    speed: 0,
    end: 80,
    target: 110,
    accuracy: false,
    silver: 13.6,
    gold: 11.2,
    width: 6.5
  },
  {
    id: "box",
    verb: "stop",
    seconds: 18,
    goal: "Stop inside the marked box.",
    start: 0,
    speed: 100,
    box: [
      86,
      104
    ],
    target: 0.5,
    hold: 0.5,
    silver: 4,
    gold: 1.5,
    accuracy: true,
    width: 6.5
  },
  {
    id: "weave",
    verb: "steer",
    seconds: 24,
    goal: "Drive through all six gates.",
    start: -180,
    speed: 45,
    gates: [
      [
        -138,
        2.4,
        5
      ],
      [
        -102,
        -2.4,
        5
      ],
      [
        -66,
        2.4,
        5
      ],
      [
        -30,
        -2.4,
        5
      ],
      [
        6,
        2.4,
        5
      ],
      [
        42,
        -2.4,
        5
      ]
    ],
    accuracy: false,
    silver: 20.4,
    gold: 16.8,
    radius: 0.187
  },
  {
    id: "apex",
    verb: "steer",
    seconds: 26,
    goal: "Pass both gates and stay on the road.",
    start: 250,
    speed: 90,
    gates: [
      [
        404,
        -2.7,
        6
      ],
      [
        508,
        2.5,
        6
      ]
    ],
    end: 540,
    accuracy: false,
    silver: 22.1,
    gold: 18.2
  },
  {
    id: "draft",
    verb: "reach",
    seconds: 24,
    goal: "Stay in the slipstream for two seconds.",
    start: -200,
    speed: 75,
    leader: [
      14,
      92
    ],
    gap: [
      8,
      22,
      1.4
    ],
    hold: 2,
    silver: 5,
    gold: 2,
    accuracy: true
  },
  {
    id: "pass",
    verb: "race",
    seconds: 26,
    goal: "Pass the blue car without contact.",
    start: 20,
    speed: 85,
    leader: [
      18,
      75
    ],
    end: 470,
    accuracy: false,
    silver: 22.1,
    gold: 18.2
  },
  {
    id: "rain",
    verb: "dodge",
    seconds: 26,
    goal: "Avoid the three pools. Stay on the road.",
    start: 795,
    speed: 75,
    pools: [
      [
        848,
        1
      ],
      [
        933,
        -1
      ],
      [
        1025,
        1
      ]
    ],
    end: 1115,
    weather: "wet",
    tyre: "wet",
    accuracy: false,
    silver: 22.1,
    gold: 18.2,
    poolWidth: 6,
    poolLength: 9
  },
  {
    id: "summit",
    verb: "race",
    seconds: 32,
    goal: "Cross the hill sector without hitting the barriers.",
    start: 897,
    speed: 80,
    end: 1290,
    course: "ridge",
    car: "brina",
    accuracy: false,
    silver: 27.2,
    gold: 22.4
  },
  {
    id: "pulse",
    verb: "race",
    seconds: 16,
    goal: "Cross three gates when the lights flash.",
    start: -160,
    speed: 90,
    beats: [
      [
        -60,
        4
      ],
      [
        60,
        8
      ],
      [
        200,
        12
      ]
    ],
    tolerance: 1,
    silver: 0.55,
    gold: 0.25,
    accuracy: true
  }
];


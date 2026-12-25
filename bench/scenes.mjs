/** The moments of the game that its pictures are compared at, and how to get to each. For looks.mjs and bare-looks.mjs. */
// [what to race, seconds in, camera, look behind]
export const SCENES = {
  title: { menu: 'title' },
  club: { menu: 'club' },
  lift: { menu: 'clubLift' },
  table: { menu: 'clubTable' },
  sweep: { event: { id: 'drive' }, count: -4, seconds: 0, camera: 'chase' },
  grid: { event: { id: 'drive' }, count: -1, seconds: 0, camera: 'chase' },
  chase: { event: { id: 'drive' }, seconds: 6, camera: 'chase' },
  chase2: { event: { id: 'drive' }, seconds: 24, camera: 'chase' },
  chase3: { event: { id: 'drive' }, seconds: 55, camera: 'chase' },
  cockpit: { event: { id: 'drive' }, seconds: 9, camera: 'cockpit' },
  cockpit2: { event: { id: 'drive' }, seconds: 40, camera: 'cockpit' },
  bonnet: { event: { id: 'drive' }, seconds: 12, camera: 'bonnet' },
  bumper: { event: { id: 'drive' }, seconds: 14, camera: 'bumper' },
  rear: { event: { id: 'drive' }, seconds: 10, camera: 'chase', rear: true },
  wet: { event: { id: 'drive', model: 'brina', weather: 'wet', light: 'dusk' }, seconds: 15, camera: 'chase' },
  wetcockpit: { event: { id: 'drive', model: 'vela', weather: 'wet', light: 'night' }, seconds: 12, camera: 'cockpit' },
  ridge: { event: { id: 'custom', route: 'ridge', grid: 12, laps: 2, model: 'miro', light: 'sunset', weather: 'clear' }, seconds: 12, camera: 'chase' },
  ridgecockpit: { event: { id: 'custom', route: 'ridge', grid: 6, laps: 2, model: 'leto', light: 'noon', weather: 'damp' }, seconds: 20, camera: 'cockpit' },
  pits: { event: { id: 'drive', service: true }, seconds: 3, camera: 'chase', box: true },
  boxstop: { event: { id: 'drive', service: true }, seconds: 7.5, camera: 'chase', box: true },
  stand: { event: { id: 'drive' }, seconds: 2, camera: 'chase', from: [-9, 7.6, -2, -14, 7.8, -20] },
  people: { event: { id: 'drive' }, seconds: 2, camera: 'chase', from: [150, 7.4, 6, 170, 6.8, 16] },
  ...Object.fromEntries(['pedals', 'lever', 'gauges', 'blades', 'steering', 'signals'].map((id) => ['near' + id, { menu: 'club', part: id }])),
  inside: { menu: 'club', bay: 'inside' },
  // The films, a moment of each shot.
  ...Object.fromEntries([['doors', 1.2], ['doors', 6.5], ['launch', 2.2], ['launch', 6.5], ['school', 2], ['school', 6], ['ridge', 4], ['squall', 3], ['squall', 6.5], ['service', 3.2], ['service', 6.5], ['duel', 2], ['duel', 5.5], ['return', 2], ['return', 5.2]].map(([id, at]) => [`film-${id}-${at}`, { film: id, at }])),
  // Every car, from behind and from its seat.
  ...Object.fromEntries(['leto', 'miro', 'vela', 'brina', 'sera'].flatMap((model) => ['chase', 'cockpit'].map((camera) => [`${model}-${camera}`, { event: { id: 'custom', route: 'coast', grid: 4, laps: 2, model, light: 'noon', weather: 'clear' }, seconds: 7, camera }]))),
  inbox: { event: { id: 'drive', service: true }, camera: 'chase', box: true, until: 2.2 },
  inboxcockpit: { event: { id: 'drive', service: true }, camera: 'cockpit', box: true, until: 4 },
  yard: { event: { id: 'custom', route: 'yard', grid: 4, laps: 3, model: 'leto', light: 'noon', weather: 'clear' }, seconds: 6, camera: 'chase' },
  reverse: { event: { id: 'custom', route: 'coast', reverse: true, grid: 6, laps: 2, model: 'vela', light: 'dusk', weather: 'clear' }, seconds: 9, camera: 'chase' },
  night: { event: { id: 'custom', route: 'ridge', grid: 6, laps: 2, model: 'brina', light: 'night', weather: 'wet' }, seconds: 10, camera: 'chase' },
  lesson: { call: 'school', seconds: 4 },
  split2: { call: 'split', seats: 2, seconds: 6 },
  split4: { call: 'split', seats: 4, seconds: 6 },
  splitrain: { call: 'split', seats: 2, seconds: 12, local: { weather: 'wet', light: 'night' } },
  photogarage: { call: 'photogarage' },
  photorace: { event: { id: 'drive' }, seconds: 8, camera: 'chase', then: 'photo' },
};

/** Stops the game's own loop. From here on the clock is ours. Both functions run in the page. */
export const hush = async () => {
  await new Promise((r) => setTimeout(r, 1200));
  await pitwall.view.r.setAnimationLoop(null);
  window.__clock = 1e6;
  pitwall.last = window.__clock;
};
/**
 * Puts the game in one of the scenes and draws it once. Where drawing takes long (bare-looks.mjs), window.__quiet is set:
 * then nothing is drawn on the way there, and the last three frames are.
 */
export const stage = async (s) => {
  const g = pitwall, clock = (n) => { for (let i = 0; i < n; i++) { g.last = window.__clock; window.__clock += 1000 / 60; g.idle = window.__clock; g.tick(window.__clock); } };
  const settle = () => new Promise((r) => setTimeout(r, 60));
  window.__reseed();
  g.time = 100;
  if (g.view.furnished) Object.assign(g.view.garage, { tick: 10, lens: 0, photoTime: -1 });
  const real = (ms) => new Promise((r) => setTimeout(r, ms));
  // Another course, or another car, takes a moment to put together.
  const there = async () => { while (!window.boot.failed && (g.rest || g.input.disabled)) await real(20); };
  if (g.films.run) g.films.stop();
  if (g.photo.frame && g.phase === 'photo') g.photo.close?.();
  if (s.film) {
    g.title(); clock(20); await settle();
    g.films.start(s.film, false);
    for (let i = 0; i < 1500 && g.films.run && g.films.run.last < s.at; i++) { clock(1); if (i % 12 === 11) await real(4); }
    await real(150);
  } else if (s.call) {
    if (s.call === 'school') g.school.start(0);
    if (s.call === 'photogarage') { g.club(); clock(30); g.photo.new(); }
    if (s.call === 'split') { g.local.open(); g.local.yard = false; Object.assign(g.local, { weather: 'clear', light: 'noon' }, s.local); g.local.seats = ['keys1', 'keys2', 'touch1', 'touch2'].slice(0, s.seats).map((id) => ({ id, team: 0, ready: true })); g.local.start(); }
    await there();
    if (g.world && s.call !== 'photogarage') g.world.auto = true;
    for (let i = 0; i < (s.seconds ?? 1.5) * 60; i++) { if (g.count < 0) g.count = 0; clock(1); if (i % 30 === 29) await settle(); }
  } else if (s.menu) {
    g.store.leave?.();
    g[s.menu]();
    if (s.part) { g.view.garage.focus('closeup', true); g.view.garage.inspection = { id: s.part, zoom: 1, seconds: 1.2 }; }
    if (s.bay) g.view.garage.focus(s.bay, true);
    for (let i = 0; i < 4; i++) { clock(40); if (s.part) g.view.garage.inspection = { id: s.part, zoom: 1, seconds: 1.2 }; await settle(); }
  } else {
    const event = (g.makeEvent ?? g.event)(s.event);
    g.enter(event, g.title);
    await there();
    g.world.auto = true;
    g.count = s.count ?? 0;
    // Move the race on without drawing it, then draw the last second so the camera settles as it does in play.
    g.view.cameraMode = s.camera;
    if (s.seconds > 1) { const n = Math.round((s.seconds - 1) * 60); for (let i = 0; i < n; i++) g.advance(1 / 60); }
    if (s.box) g.dev.service?.();
    if (s.until) for (let i = 0; i < 9000 && !(g.world.cars[0].service.state === 'box' && g.world.cars[0].service.elapsed >= s.until - 1); i++) g.advance(1 / 60);
    g.view.cameraMode = s.camera;
    g.view.rig.reset();
    if (s.rear) g.input.keys.add('KeyB'); else g.input.keys.delete('KeyB');
    for (let i = 0; i < 4; i++) { if (s.count !== undefined) { g.count = s.count; g.acc = 0; } clock(15); await settle(); }
  }
  const drawn = window.__quiet ? 3 : 1; window.__quiet = false;
  if (s.then === 'photo') { g.pause(); clock(4); g.photo.atPause(); for (let i = 0; i < 6; i++) { clock(20); await settle(); } }
  if (s.count !== undefined) g.count = s.count;
  clock(drawn);
  if (s.from) { const [x, y, z, tx, ty, tz] = s.from; g.view.frame(g.world, 0, g.timeline, 0, { direct: (cam) => { cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.fov = 52; } }); }
};

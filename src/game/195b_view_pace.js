// src/view/pace.ts
// Automatic graphics start from a short test made before the game loads. This is the second opinion, from the race
// itself: when frames keep coming late although the page's own thread has time to spare, it's the graphics chip that
// can't keep up, and the 3D picture gets a little smaller. If that didn't help, it goes back to what it was. What did
// help is remembered for the next visit.
var Pace = class {
  constructor(game2) {
    this.game = game2;
  }
  game;
  gaps = 0;
  work = 0;
  frames = 0;
  driven = 0;
  before;
  given = false;
  told = false;
  /** One frame of a race: how long after the last one it came, in seconds, and what the page did for it, in ms. */
  see(gap, work) {
    const g = globalThis.__torqueGraphics;
    if (this.given || !g.steers) return;
    // A tab left and come back to, or a scene being got ready.
    if (!(gap < 0.2)) {
      this.gaps = this.work = this.frames = 0;
      return;
    }
    this.gaps += gap * 1e3;
    this.work += work;
    if (++this.frames < 150) return;
    const each = this.gaps / this.frames, busy = this.work / this.frames;
    this.driven += this.gaps / 1e3;
    this.gaps = this.work = this.frames = 0;
    if (this.before) {
      const { each: was, pixels } = this.before;
      this.before = void 0;
      if (each > was * 0.95) {
        // The size of the picture wasn't what held it up.
        g.pixels = pixels;
        this.game.view.resize();
        this.given = true;
        return;
      }
      if (this.driven < 150) g.steer({ pixels: g.pixels });
    }
    if (each < 19.5) return;
    const canvas = this.game.view.r.domElement, now2 = canvas.width * canvas.height, least = globalThis.__matrixFast ? 230400 : 480000;
    if (busy > each * 0.7 || now2 <= least * 1.05) {
      if (!globalThis.__matrixFast && !this.told && each > 24) g.steer({ slow: 1 });
      this.told = true;
      return;
    }
    this.before = { each, pixels: now2 };
    g.pixels = Math.round(Math.max(least, now2 * clamp(15 / each, 0.62, 0.88)));
    this.game.view.resize();
  }
};


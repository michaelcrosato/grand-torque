# Grand Torque

A racing game for the browser: phone, desktop and VR headset, in 80 languages. It's live on 52in1. `README.md` says how it
works, what was measured and why things are as they are: read the section you're about to change.

## Rules

- **Change `src/`, never what the build writes** (`out/`), and never 52in1's copy: the next build would undo it.
- **All of `src/game/` shares one scope,** joined in file-name order. Every top-level name must be new, so search for it
  first: `build.mjs` refuses a second one.
- **A casual player shouldn't notice an optimization:** not in how the game looks, feels or plays.
- **VR is one visit.** Menus, loading, races, results and quitting a race all happen in the headset. Only Leave VR or the
  headset itself ends it. Letting go of the wheel never pauses.
- **No gates and no penalties for leaving the track,** in any mode. Grass and barriers are the cost.
- **Rivals never stop for good.** They ease off to stay near the player's pace, and never go faster than they can.
- **Keep every language working:** what a player reads is a line in `src/data/lines.json`, with its translations in
  `src/data/translations.json`. All 80 have every line and are proofread, so a new or changed line needs all of them.
- **This repository is public.** No private paths, accounts, addresses or keys.
- **Ask the owner first** before publishing to 52in1 or adding a licence.

## Build

`node build.mjs` (needs `terser` and `esbuild` on the path) also says how big everything has become. `--quick` needs neither
and leaves the code readable: for trying things, not for players. `out/source.html` is the whole game in one page.

## Checks

Run what your change can break. `rivals.mjs`, `flows.mjs`, `profiles.mjs` and the `bare-` ones need no browser.

| Changed | Run |
|---|---|
| Rivals, physics, courses | `node bench/rivals.mjs`: no pile-ups, every rival finishes |
| Rules, laps, driving tests | `node bench/rules.mjs`. Without a browser, the `race` part of `flows.mjs` at least drives them |
| VR | `node bench/vr.mjs --part hands`, then `visit`, `menus` and `events`; they can run at the same time. Without a browser: `node bench/bare-vr.mjs` |
| Materials, lights, meshes | `node bench/shaders.mjs out/source.html desktop --audit --race`: 0 may differ |
| Menus, texts, anything a screen shows | `node bench/flows.mjs out/source.html`: opens every menu, races, a rainy first race, split screen. `--lang de` for another language, `--part race` for a part |
| Looks | `node bench/looks.mjs --page before=old.html --page after=out/source.html`, or `bare-looks.mjs` with the same two pages. `old.html` is a build of the commit before |
| How things are drawn (145 to 150b), above all 145c | `node bench/bare-draws.mjs`: nothing may be left to send. Whatever a draw depends on, 145c has to know |
| Speed | `node bench/without.mjs --versus --against old.html --only "as it is"`: two builds taking turns, right on a busy computer too |
| Races with others (243 to 247) | `node bench/online.mjs`: every copy ends the same |
| Anything larger, last | `node bench/monkey.mjs` and `node bench/wearer.mjs`: random players, a minute each |
| What is kept between visits | `node bench/profiles.mjs`: damaged careers. `--count 400 --walks 4` for a quick look |
| Loading, start-up | `flows.mjs`, `node bench/load.mjs` and `node bench/engines.mjs` (Safari's and Firefox's engines) |

- All but `rivals.mjs` of those without a browser run the whole game in Node, on Linux with `mesa-vulkan-drivers` (or a real
  driver) and `BARE=` a folder with npm's `webgpu`, `jsdom` and `@napi-rs/canvas`. They can't show CSS, sound, WebGL or
  what a headset shows, and say nothing of speed on a real device.
- Every check needs 52in1 beside this folder, for three.js. The browser ones need my-game-audio too (README, Measuring).
- `vr.mjs` needs `iwer.js` in this folder, which isn't in git: Meta's emulator (npm `iwer`) bundled as one script, followed
  by `review-layer.js` from game-performance-log.
- On a busy computer the device test before loading can pick light graphics on a strong machine. Try again before calling
  it a bug.

## Publish to 52in1

With the owner's yes. 52in1's own `CLAUDE.md` has the rules there.

1. `node build.mjs`, then the checks on that build.
2. In a new worktree of 52in1, on its newest main: `tools/to-hub.sh <that worktree>`. It refuses a `--quick` build.
3. Add a line for players to its `PATCH-NOTES.md`, under today's date.
4. Run its tests, then its check of shared races. That one needs a computer that isn't busy: under a heavy load it fails on
   timing alone.

   ```sh
   NODE_PATH=<my-game-audio>/node_modules node scripts/hub-check.mjs games/<name>.html \
     --browser-args "--enable-unsafe-webgpu --ignore-gpu-blocklist --enable-features=Vulkan --use-angle=vulkan"
   ```

5. Push to its main. The deploy takes about ten minutes: wait for `Workers Builds` on the newest commit.
6. Compare the live files with `out/`, using the `?v=` stamps in the page. The first answer can still be the old copy from the
   cache, and 52in1 adds one script tag of its own to the page.

my-game-matrix keeps a copy of `original.html` on purpose: without it, its nightly would put the old game back.

## Open

- **Not tried yet:** a real phone, Safari on a real iPhone or Mac, a real headset. The frame rates come from stand-ins that
  use a desktop's graphics card, and are older than the last work on speed and loading.
- **Waiting for the owner's picks:** what weak phones could do without (README has the list). Switch nothing off before that.
  Then only where the device test finds a weak chip.
- **Also the owner's to decide** (measured, not changed): medals are easy (standing start 7 s, gold asks 11); the brake kit
  does nothing at full pedal and parts hardly change a lap; road tyres are never the quickest and a stop in a shower never
  pays; the Tour takes about 20 minutes and pays for everything there is; the rain lesson fails on touching the barrier.

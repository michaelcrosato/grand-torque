# Grand Torque, tuned

Grand Torque by GPT-6.3 Astra persistent (`GrandTourDeTorque-GranTurismo7-gpt-6.3-astra-persistent-20261212-062233`, on
52in1 as Grand Torque) as it stood there on 20 December 2026, with its touch and VR controls and its rainy first race.
Same game, same cars, courses, rules, sound and 80 languages. What changed is how fast it opens, how much it downloads
and how smoothly it runs, on phones first.

Nothing here is recorded as a run: the folder is outside `runs/`. 52in1 serves what `build.mjs` makes, so the game is
changed here and built again, never in 52in1's copy.

## Results

Measured on 21 December 2026 on a quiet computer, three runs each, the original and this one in turn (`results/`).
The devices are stand-ins: see Measuring.

| First visit, to the menu | Original | Now | The race is ready behind it |
|---|---|---|---|
| Cheap phone, 4G | 20.1 s | 5.9 s | 9.5 s |
| Phone, 4G | 16.3 s | 4.4 s | 7.0 s |
| iPad (2020), 4G | 14.9 s | 4.0 s | 6.6 s |
| Laptop (an eighth-generation Core i5's speed), home connection | 38.6 s | 5.2 s | 12.4 s |
| Desktop, home connection | 19.7 s | 2.6 s | 5.2 s |
| Cheap phone, 4 Mbps | 22.7 s | 7.2 s | 10.6 s |
| Phone, 4 Mbps | 18.5 s | 5.7 s | 8.4 s |
| Phone, again (all of it cached) | 14.9 s | 3.1 s | 5.6 s |
| Landing page's Play to the rainy first race, desktop | 20.6 s | 4.1 s | |
| The same, phone at this computer's full speed | 7.9 s | 2.5 s | |

| While racing: frames a second, and the page's work for each | Original | Now |
|---|---|---|
| Cheap phone, from behind | 21, 46 ms | 60, 9 ms |
| Cheap phone, from the seat | 16, 59 ms | 60, 12 ms |
| Phone, from behind | 37, 26 ms | 60, 6 ms |
| Phone, from the seat | 28, 34 ms | 60, 7 ms |
| iPad (2020), from behind | 44, 22 ms | 60, 7 ms |
| iPad (2020), from the seat | 37, 26 ms | 60, 7 ms |
| Laptop, from behind | 27, 36 ms | 60, 9 ms |
| Laptop, from the seat | 24, 41 ms | 60, 10 ms |
| Desktop, from behind | 60, 13 ms | 60, 8 ms |
| Desktop, from the seat | 60, 16 ms | 60, 7 ms |

| What a frame of a race asks for | Original | Now |
|---|---|---|
| Download | 1,514 KB | 983 KB on a phone, 926 KB on a desktop |
| Shader programs on a first visit, desktop | 829 | 203 |
| Graphics chip, light graphics, cockpit | 1.00 ms | 0.55 ms |
| Graphics chip, full graphics at 1080p, cockpit | 4.8 ms | 3.9 ms |
| Memory (JavaScript), desktop | about 900 MB | about 400 MB |

## Build it

```sh
node build.mjs                              # out/<name>.html and out/<name>/, minified (needs terser and esbuild)
tools/to-hub.sh ~/dev/52in1-worktree        # into a checkout of 52in1, whose CLAUDE.md says how it goes live
```

| Made | What it is |
|---|---|
| `out/<name>.html` | The page: its head, markup and loading screen, and the run's record at its end |
| `out/<name>/game.js` | The game, minified |
| `out/<name>/sound.js` | The music engine, which plays without being waited for |
| `out/<name>/phone.bin`, `desk.bin` | Textures that take a phone longest to draw, ready made (`tools/ready.mjs`) |
| `out/<name>/lang/*.js` | One language each: a visitor downloads English and theirs |
| `out/<name>/source.txt`, `out/source.html` | The whole game as one readable page. 52in1 shows it to whoever asks for the source |

`src/game/` holds the game, one file per source file of the original, in the order they're joined; all of them share one
scope. `src/page.html` is the page with a `{{file}}` where each part goes. `node build.mjs --quick` leaves the served
code readable.

## What was slow, and what was done

**Too many draws.** Cars and scenery were thousands of small meshes, and three.js spends the page's own thread on each
of them, every frame. Now a car is a few meshes whose parts move by a table of numbers (`126b_view_rig.js`), and scenery
that stands still is joined by neighbourhood, largest pieces first, so that what would be smaller than a pixel is left
off the end (`150b_view_settle.js`).

**Too many shaders.** The same shader was written again for every mesh. `145b_view_sharing.js` lets everything that
would come out the same use one, and `bench/shaders.mjs --audit --race` checks that by writing each again and
comparing, through three races from every view.

**Everything before the menu.** The menu now opens as soon as the garage and its car are there. The race is put together
behind it, and then the second course (`buildTitle`, `buildRace`, `Game.begin`, `Game.behind`). Whoever picks Drive
before that's done sees the loading screen again, from where it had got to. With full graphics the demo films are
rehearsed out of sight when they fall due, so that they still run without a hitch (`Game.rehearse`).

**More detail than a phone can show.** On phones, parts smaller than a pixel or two are left out, and round shapes have
fewer sides. The mirrors, and the reflections in the paint, are drawn every second frame on every device.

## The shakedown run

`src/page/shakedown.js` runs before anything of the game is loaded or built, while it downloads. For a few hundredths of
a second it has the graphics chip place triangles and colour pixels the way the game does, and times the page's own
thread. `src/page/graphics.js` goes by that, not by the browser's name and core count alone:

| It finds | It picks |
|---|---|
| A chip and a processor that keep up | Full graphics |
| A chip that nearly does | Full graphics in a slightly smaller picture |
| A weaker one, or a slow processor | Light graphics, as sharp as the chip can manage |
| A phone or tablet | Light graphics: sharper than before on a strong chip, a little softer on a weak one |
| No graphics chip at all | The lightest set (WebGL 2) |

The result is kept for 45 days for that screen. A player's own choice in Settings always wins; choosing Automatic there
tests again. The WebGPU device it opens is the one the game then uses. It never holds loading up for more than 0.9 s,
not at all on phones, and a device it once crashed on is left alone. Hub sessions keep the old rule, so that everyone in
a race starts alike. While racing, `195b_view_pace.js` is the second opinion: if frames still come late because of the
graphics chip, the 3D picture shrinks a little, and the game remembers it.

How long the game takes on a chip is worked out from two readings, relative to an RTX 3060 Ti, on which the game itself
was timed (`bench/gputime.mjs`): full graphics need 1.63 ms × triangles + 1.1 ms × pixels × megapixels, light ones 0.38
and 0.29. The page's own thread needs 3.4 ms a frame for full graphics where the shakedown's sums take 1, in Chrome's,
Safari's and Firefox's engines alike. Safari's and Firefox's clocks go by whole milliseconds, so every reading there has
to run for longer.

## What was worth cooking beforehand

Measured on the phone stand-in (`bench/textures.mjs`), against what each would add to the download. At 12 Mbps, a slow
4G connection, 1 KB takes 0.7 ms.

| Ready made | Saves on a phone | Adds | Verdict |
|---|---|---|---|
| 8 textures: needles, slate, asphalt, scrub, seat cloth, gravel, tyre print, surf | about 690 ms | 87 KB | In: 8 ms saved for each KB |
| Raindrops, pine needles, small signs, the course map's print | 235 ms | 334 KB | Out: 0.7 ms a KB. They're drawn when needed |
| The cars as files | about 2,000 ms | 1,750 to 2,470 KB | Out: 1 ms a KB at best, more than the whole game's download, and slower than building them on a weak connection. Building them was made faster instead |

## Measuring

The tools in `bench/` open any two pages the same way (`--page before=original.html --page after=out/source.html`).
They use Playwright from my-game-audio and 52in1's library shelf, checked out beside this repository (`PLAYWRIGHT` and
`HUB` name other places):

| | |
|---|---|
| `load.mjs` | Loading, by device and connection |
| `drive.mjs`, `lap.mjs` | Frames while racing, and the first lap of a visit |
| `gputime.mjs` | What a frame costs the graphics chip itself |
| `looks.mjs` | The same moments in both, compared pixel by pixel |
| `vr.mjs` | The headset version, with Meta's emulator |
| `engines.mjs` | Safari's and Firefox's engines: menu, race, and what the shakedown makes of them |
| `shaders.mjs`, `draws.mjs`, `textures.mjs`, `profile.mjs`, `tree.mjs`, `timeline.mjs` | Where the time goes |

`original.html` is the page as it was on 52in1 before this (its commit `a01ed451`). Its record names the run it came
from, which is how `hub-ready.mjs` knows not to offer that run's game to 52in1 again.

The phones are this i9-13900K's slow cores, slowed further to a Galaxy A54's (phone) and a Galaxy A15's (cheap phone)
speed on Geekbench 6, with their screens and touch. They draw on this computer's RTX 3060 Ti, so a real phone's own
graphics limits don't show in the frame rates. For those there's `gputime.mjs`, and the numbers of triangles.

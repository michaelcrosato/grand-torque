# Grand Torque

A racing game for the browser: phone, desktop or headset. Play it on [52in1](https://52in1.com/games/GrandTourDeTorque-GranTurismo7-gpt-6.3-astra-persistent-20261212-062233.html).

This is Grand Torque by GPT-6.3 Astra persistent (`GrandTourDeTorque-GranTurismo7-gpt-6.3-astra-persistent-20261212-062233`, on
52in1 as Grand Torque) as it stood there on 20 December 2026, with its touch and VR controls and its rainy first race.
Same game, same cars, courses, sound and 80 languages. First changed was how fast it opens, how much it downloads and
how smoothly it runs, on phones first. Then, on 22 December, everything about playing it in a headset, and the track
rules, both of which the owner found frustrating. On 24 and 25 December, what was broken in the game itself, what it says
in every language, and once more what a race costs.

52in1 serves what `build.mjs` makes, so the game is changed here and built again, never in 52in1's copy. Until 23 December
2026 the source was in my-game-matrix, which made the original.

## Results

Measured on 21 December 2026 on a quiet computer, three runs each, the original and this one in turn (`results/`).
The devices are stand-ins: see Measuring. Since then cars, road and scenery got cheaper and loading was cut into smaller
steps, and that hasn't been timed on that computer yet: only the download is this build's.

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
| Download, in English | 1,514 KB | 1,015 KB on a phone, 958 KB on a desktop. Another language adds 13 to 18 KB |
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
| `out/<name>/lang/*.js` | One language each, all 80 complete and proofread. English comes with the page: a visitor downloads theirs beside it |
| `out/<name>/source.txt`, `out/source.html` | The whole game as one readable page. 52in1 shows it to whoever asks for the source |

`src/game/` holds the game, one file per source file of the original, in the order they're joined; all of them share one
scope. `src/page.html` is the page with a `{{file}}` where each part goes. `node build.mjs --quick` leaves the served
code readable.

## With a headset on

VR is a whole visit, not one race. A headset's own browser gets the VR page by itself (`?vr=0` is the flat one): one
button that's there after a second or two, and everything after it happens in the headset, loading included. The player
arrives in the club's garage with the game's own menu, races from the driver's seat, and is back in the garage after
that. Only "Leave VR" ends it, or the headset itself, and a race it interrupts waits for them.

| | |
|---|---|
| Wheel | Squeeze one grip or both to take hold of it, near the rim or with the hands in the lap. Let go whenever: it straightens itself, as in any car, and nothing pauses |
| Stick | The left one steers at any time, for whoever doesn't want the wheel |
| Pedals | Right trigger gas, left trigger brake and reverse |
| Buttons | A handbrake, B pause and back, X tyres in races with a pit stop, Y held puts the car back on the road, a stick held down looks straight ahead anew |
| Menus | Point and pull the trigger, or use the sticks and A and B. All of the game's are there, in every language, but for replays, comparing laps, photos, the album and playing with others |
| Something else | A keyboard or a gamepad takes over from its first press, and the controllers from theirs |

`240b` to `240f` in `src/game/`: the scenery a headset draws, the hands and the wheel, the boards the menus are drawn on
(they read the page's own menu, so there's only one of each), the places, and the session. Settings, VR has the rest:
how far the wheel turns, seat height, a comfort view, sharpness.

**As sharp as it stays smooth.** The garage and the road each find their own picture size from how many pictures come
late, and remember it. If a smaller picture doesn't help, there's simpler scenery instead (`measure` in `240f`).

**What a headset does that an emulator doesn't.** Its browser may stop the page's own clock (`requestAnimationFrame`)
while somebody is in VR, as Quest's has been reported to, and three.js r180 waits for that one to learn that its shaders
are ready: without `PageClock` (`240e`) loading in the headset would then never end. `bench/headset.mjs` stops the clock
as well, so every check runs that way.
Under WebGL three.js also forgets a picture's depth buffer each time its size changes and never frees vertex arrays
(`clearUp`), and it numbers buffers so that no two shaders are ever alike (`keepShaders`).

## The rules

Nothing is held against a driver any more: no gates to hit, no invalid laps, no time added for leaving the road or being
put back on it, in any kind of race. The course has barriers all the way round, so there's no short cut to guard
against, and grass is slow enough by itself. Laps count from line to line however they were driven. The bonus for a clean
race depends on contact with other cars alone. Driving tests keep what they are about: cones to drive between, a box to
stop in, pools to avoid.

## The rivals

Rivals used to crash by themselves: a car alone on the course with the game's own driver hit the walls 38 times in three
laps. It braked and swerved whenever it came within a metre of the road's edge, and kept its foot down in a slide. Eight
of them together were stuck in the first bends for good. Now they drive (`048_sim_ai.js`), thirty times a second each:

| | |
|---|---|
| Speed | Planned for every metre of the course, knowing that a tyre can't brake and corner fully at once |
| Steering | By what the front tyres can hold, so it steers into a slide by itself. In a slide the power goes until the car is straight |
| Traffic | Of a dozen lanes, the one that gets the car furthest in three seconds. It brakes in time for whoever is in the way, leaves room for whoever is beside it, and goes carefully past a car in trouble |
| Stuck, spun, or behind a parked car | Finds the arcs forwards and back that get it out, as a parking assistant would (`wayOut`) |
| Nothing helps for eight seconds | Put back on the road, like a player who holds the reset key (`051_sim_step.js`) |

**They race the player.** Cars that no longer crash are quick: somebody who won every race against wrecks would now come
last. So each rival wants to be a few seconds ahead of the player or behind, the quickest in front, and eases off when it
is further ahead than that. It never goes faster than it can (`easeOff`). A steady player comes in among the first three,
within a second of the winner.

`node bench/rivals.mjs` runs 117 races with players of nine kinds, from careful to driving the wrong way:

| | As it was on 52in1 | Now |
|---|---|---|
| Pile-ups (three or more standing together for over 4 s) | 182 | 0 |
| Rivals that reached the flag | 160 of 1,012 | 1,012 of 1,012 |
| Times a rival was held up for over 3 s, per 100 km | 388 | 1.9 |
| The same with a player who looks where they're going | 463 | 1.0 |
| A car left standing anywhere, at any angle, is under way | never, for half of them | after 2.4 s for half, 7.7 s at most |

## What was slow, and what was done

**Too many draws.** Cars and scenery were thousands of small meshes, and three.js spends the page's own thread on each
of them, every frame. Now a car is a few meshes whose parts move by a table of numbers (`126b_view_rig.js`), and scenery
that stands still is joined by neighbourhood, largest pieces first, so that what would be smaller than a pixel is left
off the end (`150b_view_settle.js`).

**The same questions for every draw.** For each object in each picture three.js r180 looks up what it's made of, compares
some hundred values of its material and sends each shader its own copy of the camera and the lights. Now a draw remembers
what it was last made from, and only what differs is sent; the camera and the lights go once for all shaders
(`145c_view_drawing.js`). It steps aside for anything unusual, for WebGL and for another version of three.js. A rival's
wheels and springs are worked out when the rival is drawn, and words on the instruments that stay the same are stamped
from a picture of them. The picture stays the same: `bench/bare-draws.mjs` runs three's own whole refresh after every
draw, and nothing may be left to send. With this and what's below, a frame of a race is about a third less work for the
page than on 23 December, in Node with a software graphics driver and light graphics.

**Paint over paint.** What hides the most is drawn first: cars, then the road, then the rest by how near it is, the sky
last (`145_view_lifetime.js`). Of the road only what's in the picture is asked for (`150b_view_settle.js`), and the chip
no longer stores depths nobody looks at again, which on a phone cost it memory traffic.

**Too many shaders.** The same shader was written again for every mesh. `145b_view_sharing.js` lets everything that
would come out the same use one, and `bench/shaders.mjs --audit --race` checks that by writing each again and
comparing, through three races from every view. What a car or a course leaves behind, shaders and pictures,
stays on a shelf for the next one (`Shelf`, `030_view_geo.js`).

**Everything before the menu.** The menu now opens as soon as the garage and its car are there. The race is put together
behind it, and with full graphics the second course after that (`buildTitle`, `buildRace`, `Game.begin`, `Game.behind`).
Whoever picks Drive before that's done sees the loading screen again, from where it had got to. With full graphics the
demo films are rehearsed out of sight when they fall due, so that they still run without a hitch (`Game.rehearse`).

**Everything at once.** Another course or another car used to stop the game while it was built. Now both are built in
small steps, their pictures painted one by one (`inSteps`, `thenPaint`), and the loading screen keeps moving. While a
menu is left alone, the race or the car it leads to is got ready behind it, and is given up at once if the player chooses
something else (`Game.foresee`). On phones that goes for cars, and for races on the course that's there. Another course
waits for the loading screen, since its steps would hold up the menu.

**More detail than a phone can show.** On phones, parts smaller than a pixel or two are left out, and round shapes have
fewer sides. Rivals and woods get simpler with distance, never by more than a pixel or so (`thinOut`), and the player's
own wheels are left out where the body hides them. With light graphics a frame has 35 to 45% fewer triangles than on 23
December (as `bare-looks.mjs` counts them). The mirrors, and the reflections in the paint, are drawn every second frame
on every device.

**Kept twice.** The page kept its own copy of shapes and textures that the graphics chip already had. Now that goes as
soon as the chip has them (`chipOnly`, `fabric`). In Node a race with light graphics keeps some 90 MB less. On a phone
the last course goes before another is built.

**Pit stops.** Each crew was about 120 meshes, and in a wet race five crews work at once: 811 draws a frame, and twice the
page's usual time. A crew, with its jacks, trolleys and spare wheels, is a few meshes now, moved by a table as the cars are
(`100_view_service.js`): 226 draws, a third less time, and the same picture. Raindrops no longer work out where they
started again in every frame (`147_view_effects.js`).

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
not at all on phones, and a device whose browser didn't survive it twice is left alone. Hub sessions keep the old rule, so that everyone in
a race starts alike. While racing, `195b_view_pace.js` is the second opinion: if frames still come late because of the
graphics chip, the 3D picture shrinks a little, and the game remembers it.

How long the game takes on a chip is worked out from two readings, relative to an RTX 3060 Ti, on which the game itself
was timed on 21 December (`bench/gputime.mjs`): full graphics need 1.63 ms × triangles + 1.1 ms × pixels × megapixels,
light ones 0.38 and 0.29. The page's own thread needs 3.4 ms a frame for full graphics where the shakedown's sums take 1,
in Chrome's, Safari's and Firefox's engines alike. Safari's and Firefox's clocks go by whole milliseconds, so every
reading there has to run for longer.

## What a weak phone could do without

Nothing here is switched off: it's a list for the owner to choose from. The numbers are from before the cars, the road
and the scenery got cheaper, so the shares have shifted: measure again before choosing. Measured with `bench/without.mjs`
(the game with and without each part, taking turns every few frames), in a race of eight cars with light graphics. The
savings are good to about 3 points, and weighted for a phone, whose chip spends relatively more on pixels than this
computer's card.

| Left out | Graphics work saved, from behind / from the seat | What one sees |
|---|---|---|
| Mirrors | 0 / 17% | Black glass. Also 18% of the page's time from the seat |
| Bushes on far hills, shine on scenery, specks in the distance, clear coat, the finest parts of the player's own car | 10 / 9% | Hardly anything |
| Trees | 16 / 16% | The most of all these |
| Half the pixels | 25 / 25% | A softer picture. The game lowers its sharpness by itself when a device struggles |
| Fine road surface | 6 / 5% | A flat, darker road |
| Harbour and ships | 4 / 4% | |
| Town | 4 / 4% | Bare hills beside the road |
| Clouds | 4 / 3% | A plain sky |
| Everybody watching | 3 / 3% | Empty stands |
| Waves | 2 / 2% | A flat sea |
| Three of the seven rivals | 3 / 3% | And a tenth of the page's time |
| Mirrors, what hardly shows, trees, road, harbour, clouds, people and waves together | 44 / 44% | |

All cars together are the largest block: a quarter of the work from behind, over a third from the seat, more than half of
it the player's own. Rivals have since got simpler with distance. The player's own car hasn't, and that would be the next
thing to make. Mountains, tyre smoke, the recording for replays and sound cost next to nothing; the instruments take 7%
of the page's time.

A race needed about 420 MB for the page and 240 MB for the graphics then. The page has since let go of what the chip has
(see Kept twice). Sound was 84 MB of the first. With the garage's tune kept as one recording instead of two, and a beep
once instead of four times, it's 54.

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
Nearly all need 52in1 checked out beside this repository, for its library shelf (`HUB` names another place). Those that
open a browser need Playwright from my-game-audio too (`PLAYWRIGHT`):

| | |
|---|---|
| `load.mjs` | Loading, by device and connection |
| `drive.mjs`, `lap.mjs` | Frames while racing, and the first lap of a visit |
| `gputime.mjs` | What a frame costs the graphics chip itself |
| `looks.mjs` | The same moments in both, compared pixel by pixel |
| `vr.mjs` | A whole visit with a headset on, in Meta's emulator (`headset.mjs`): the controls, every menu and event, leaving at bad moments, standstills, memory |
| `rules.mjs` | Races and lessons driven through the simulation, in a browser: laps on the grass count, resets cost nothing, rivals get to the flag |
| `bare-looks.mjs` | What `looks.mjs` does without a browser or a graphics card: the game in Node, drawn by Chrome's WebGPU code (`bare.mjs`). Two builds of this repository, not the original. Slow with full graphics: minutes a picture on a processor |
| `bare-draws.mjs` | In Node too: does every draw get all that changed? |
| `flows.mjs` | In Node too, a player's paths: every menu, race after race, the rainy first race, lessons, split screen |
| `bare-vr.mjs` | In Node too, a visit with a headset on: pointing at the boards, in and out at bad moments, hands on the wheel, twelve races' memory. A stand-in headset, no pictures |
| `monkey.mjs` | In Node, a player who tries everything at the worst moment, at random and repeatable: menus, races, pads pulled out, a full disk, another tab |
| `wearer.mjs` | The same with a headset on: controllers laid down, swapped, taken off in the middle |
| `online.mjs` | Rounds on 52in1 over a bad line: does everybody end with the same places and times? Needs 52in1 beside the folder |
| `profiles.mjs` | In Node too, what a visitor's browser has kept: a career from another build, and thousands of damaged ones. Does the game start, is everything good still there? |
| `rivals.mjs` | 117 races in Node without drawing them, a few seconds each: pile-ups, cars held up, knocks |
| `without.mjs` | What each part of the picture costs a weak device, by leaving it out |
| `engines.mjs` | Safari's and Firefox's engines: menu, race, and what the shakedown makes of them |
| `shaders.mjs`, `draws.mjs`, `textures.mjs`, `profile.mjs`, `tree.mjs`, `timeline.mjs` | Where the time goes |

`original.html` is the page as it was on 52in1 before this (its commit `a01ed451`). my-game-matrix keeps a copy: the record
in it names the run it came from, which is how its `hub-ready.mjs` knows not to offer that run's game to 52in1 again.

The phones are this i9-13900K's slow cores, slowed further to a Galaxy A54's (phone) and a Galaxy A15's (cheap phone)
speed on Geekbench 6, with their screens and touch. They draw on this computer's RTX 3060 Ti, so a real phone's own
graphics limits don't show in the frame rates: 60 there means that the page's own work fits. For the rest there's
`gputime.mjs`, `without.mjs` and the numbers of triangles. A guess from them: a Galaxy A15's graphics chip is some 60
times weaker than this card (1,231 against 73,015 in 3DMark Wild Life Unlimited, by Notebookcheck), and a frame takes the
card 0.40 ms from behind and 0.59 ms from the seat, or did on 21 December. That would be about 40 and 28 frames a second
there before the game lowers its sharpness.

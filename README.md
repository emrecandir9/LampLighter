# Lamplighter

**A story-driven space game that runs in the browser.** In 2140 a solar storm put out every light on Earth. Fifty-one years later you fly the last working ship from Cappadocia to the edge of the solar system, and leave a lamp burning on every world you visit.

[**Play it now**](https://claude.ai/artifact/BSXCFctm1CJZJMozCRwMZk) · [Türkçe](README.tr.md) · [Credits](CREDITS.md) · [Licence](#licence)

![Lamplighter title screen: the lantern-shaped ship above a dark Earth ringed by aurora](docs/images/title.jpg)

Nothing to install, no account needed. English and Turkish, both fully voiced. Best on a desktop with a mouse; touch controls appear on phones.

## The story

The storm hit while Earth's magnetic field was weak. The grids died, the ozone went, and the people who were left moved underground. In Derinkuyu, the old buried city in Cappadocia, they kept one ship working: *Lantern*.

You are the Lamplighter. Emre talks to you over the radio from home, and Wick, the ship's computer, keeps you company when home is hours of radio delay away. On Mars you learn that a second, larger storm is coming. Earth can be shielded by a magnetic ring parked between it and the Sun, and each world on the way holds one piece of it.

## The journey

Nineteen chapters, and every world asks for something new.

| | |
|---|---|
| ![Launch through the aurora](docs/images/launch.jpg) **Earth.** Lift off at sunset and climb through the aurora. | ![Rover under a beam of sunlight on the Moon](docs/images/moon.jpg) **Moon.** Aim mirrors to bring sunlight into a crater that has never seen it. |
| ![Settlers around the magnet on Mars](docs/images/mars.jpg) **Mars.** Ride the heat shield down, then light a path through a dust storm. | ![Mercury ahead of the ship](docs/images/mercury.jpg) **Mercury.** Drive from shadow to shadow and pour metal in a solar foundry. |
| ![Balloon above the clouds of Venus](docs/images/venus.jpg) **Venus.** Sink through the clouds under a balloon to a fallen city. | ![Refinery in the clouds of Jupiter](docs/images/jupiter.jpg) **Jupiter.** Land on a refinery hanging in the storms and distil helium-3. |
| ![Glowing creatures under the ice of Europa](docs/images/europa.jpg) **Europa.** Dive under the ice, where something answers your lamp. | ![Flying through the rings of Saturn](docs/images/saturn.jpg) **Saturn.** Collect clean ice in the plane of the rings. |
| ![Gliding over the lakes of Titan](docs/images/titan.jpg) **Titan.** Glide without an engine over methane lakes to a frozen library. | ![Falling down the cliff on Miranda](docs/images/miranda.jpg) **Miranda.** Fall down the tallest cliff in the solar system. |
| ![Nitrogen geysers on Triton with Neptune in the sky](docs/images/triton.jpg) **Triton.** Fly through nitrogen geysers with Neptune overhead. | ![Black hole at the centre of the galaxy](docs/images/centre.jpg) **Beyond.** Build the shield, then follow a signal to the centre of the galaxy. |

## Controls

| Key | Does |
|---|---|
| `W` `A` `S` `D` or arrows | Move, steer, drive |
| `Space` | Engine, lamp or hop, depending on where you are |
| `Shift` | Down, slower |
| `E` | Use |
| Mouse | Look around |
| `Tab` | Map of the solar system |
| `Enter` | Skip a film |
| `M` / `P` | Sound / pause |

There are no fail screens. A bad landing takes you back a few seconds, and progress is saved in your browser.

## The science

The game keeps to real numbers where it can:

- Planets stand where they are on the date of the story, and the stars come from a real catalogue.
- Surfaces use NASA and USGS maps and elevation data. Radii, axial tilts and gravity are the real ones.
- Skies are computed from light scattering, which is why sunset on Mars is blue.
- Messages from Earth arrive as late as they would over that distance.
- The black hole bends the light of the disc and the stars behind it.

It also cheats, on purpose. Travel times are compressed, the Sun stands higher at the lunar pole than it should so you can see the ground, and beams of light are faintly visible in a vacuum. Wick complains about that one.

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer and a browser with WebGL 2.

```bash
git clone https://github.com/emrecandir9/LampLighter.git
cd LampLighter
npm install
npm run dev
```

Then open <http://localhost:5179>. The page is rebuilt on every reload.

| Command | Does |
|---|---|
| `npm run build` | Builds the static site into `lamplighter/dist/` |
| `npm test` | Checks lines, voices, music cues and planet positions (needs `ffprobe` from FFmpeg) |
| `node lamplighter/tools/play.mjs bot` | A bot plays every chapter to the end, without drawing (needs `npx playwright install chromium`) |

`lamplighter/dist/` is plain static files, so any web host can serve it.

## How it is built

JavaScript and [three.js](https://threejs.org), bundled with esbuild. No game engine and no framework. Terrain, ships, machines, skies and most effects are generated in code; the score is composed and rendered by a Python script.

```
lamplighter/
  src/            the game
    main.js       loop, chapters, films, saving
    chapters.js   Earth and the Moon; one file for each later world
    script.js     every spoken line in English, and what each face feels
    tr.js         Turkish interface
    body.js       people: walking, gestures, faces
    space.js      sky, atmosphere and planets
  assets/         maps, people, music, voices
  tools/          build, bots, music, voices, models
  test/           tests
  docs/design.md  design notes
```

The voices are synthetic and do not imitate a real person.

## Licence

© 2026 Emre Çandır. The code and original content are under [CC BY-NC 4.0](LICENSE): you may use and change them with credit, but not commercially. For anything commercial, please ask first.

Maps, the star catalogue, character models, fonts and libraries belong to their authors and keep their own licences. They are listed in [CREDITS.md](CREDITS.md).

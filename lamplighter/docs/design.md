# Lamplighter, chapter one: Earth and the Moon

**Premise.** 2140: a solar storm hits Earth while its magnetic field is weak. Grids die, the ozone goes, survivors move underground. 2191: you fly Lantern, the only working ship, from the buried city of Derinkuyu. Each world needs light and life, and each one gives Earth something back.

**Verbs, the same everywhere.** WASD = move. Space = engine / up. Mouse = look. E = use. Each is taught alone, when first needed. One goal on screen at a time.

| Beat | Player does | Learns | Story |
|---|---|---|---|
| Prologue | watches, can skip | | the storm, the lights going out |
| Launch | Space to rise, WASD to stay in the beacons | engine, tilt | Emre, Wick, first sunrise |
| Halcyon | flies freely to a dead station, grabs the seed pod | drone flight, E | what was saved |
| Crossing | holds the burn, picks one question to ask | | why the Moon, who Emre is |
| Landing | brakes a real 1.62 m/s² fall with the engine only | landing | nobody has been here for 51 years |
| Shackleton | rover: aims mirrors, starts the pump, plants the seeds | light as a tool | Commander Okafor's log |
| Finale | watches Earth from the Moon | | the first lights; Mars answered |

**Science kept.** Real star positions and colours, planets at computed positions for the date, NASA/USGS based maps, real radii, tilts, gravity and atmosphere scattering coefficients. At the lunar pole the Sun circles the horizon, so shadows are long and sweep a full turn in a month. Permanently shadowed craters hold ice. Dust flies in parabolas because there is no air. Aurora is seen at 38° N because the field is weak.
**Science bent.** Travel time and distances flown are compressed. The polar Sun stands at 6° instead of 1.5° so the ground is readable. Beams of light are faintly visible in vacuum (Wick complains about it).

**No fail screens.** A hard landing rewinds a few seconds. Progress is saved at each beat.

# Part two: the Sun is not finished

**The thread.** On Mars someone is alive and has watched the Sun for 51 years: a second, bigger storm is coming. Earth can be shielded by a magnet ring parked between it and the Sun (a real proposal, made for Mars). Each world gives one piece of it, and Lantern leaves a lamp burning on each. Then the storm comes, the ring holds, it rains on Emre. Last, a call answered long ago: a signal from the centre of the galaxy.

**Radio delay is real.** From Mars on, Emre cannot chat: messages arrive minutes to hours late. Wick is the company. Each world has its own voice.

| Act | Parts (keys) | What the player does (new each time) | World's voice | Gives |
|---|---|---|---|---|
| Mars | `entry`, `mars` | Entry: tilt to stay in the corridor while the shield burns, parachute at the right speed, engine at the last second. Ground: follow a cable through a dust storm and light the lamp posts so the people can walk out | Noor, keeper of Candor, Valles Marineris | the plan, the warning, the magnet's heart. Ends on the true blue Martian sunset |
| Mercury | `mercury` | Hop between shadows: sunlight heats the hull, crater shade cools it. Reach the old solar furnace on the terminator | (old machine logs) | the metal ring segments |
| Venus | `venus` | Sink like a submarine: heat the balloon to rise, vent to sink, find the wreck of the cloud city on the ground before the armour gives in, ride up | Aphrodite's last log | the winding machine for the coil |
| Jupiter | `jupiter`, `europa` | Dive through cloud decks with a scoop, hold the depth where helium-3 flows, get out before the pressure wins. Europa: a small sub under the ice; things down there answer the lamp | none; the sea | fuel, and proof of other life |
| Saturn | `rings`, `titan` | Fly in the plane of the rings. Titan: a long unpowered glide in thick air over methane lakes, riding warm air, landing at the Cold Library | the Library | all of Earth's memory (music, books) and the ring's insulation |
| Uranus, Neptune | `miranda`, `triton` | Miranda: fall 20 km down Verona Rupes in almost no gravity and brake at the end. Triton: fly through nitrogen geysers to fill the coolant tanks | the farthest lamp | coolant; the signal is first heard here |
| Shield | `shield` | Dock the ring segments, hold the field while the storm front passes | Emre, live again | rain |
| Centre | `centre` | Near light speed to Sagittarius A*; years for you, 26,000 for home. Emre's last message | Emre | the last lamp |

**Science to keep.** Mars: 0.006 bar, 3.71 m/s², entry at 5.5 km/s, parachute near 400 m/s, blue sunset. Venus: 92 bar and 465 °C at the ground, clouds of sulphuric acid at 48 to 70 km, 1 bar and 27 °C near 52 km, dim orange light below. Mercury: 430 °C to -180 °C, no air, Sun up to 3 times wider than from Earth. Jupiter: 1 bar at -108 °C, helium in the air, lightning, no ground. Europa: 0.13 g, 15 to 25 km of ice over a sea. Titan: 1.45 bar, 0.14 g, -179 °C, methane rain and lakes, orange haze. Miranda: 0.008 g, cliff about 20 km. Triton: 0.08 g, nitrogen geysers 8 km high, retrograde orbit. Sagittarius A*: 4.3 million solar masses, 26,000 light years.

**Build notes.** `worlds.js`: generic planet view (map, relief, air, rings, moons) in km behind the scene, same place()/orient() use as Space. Each act has its own file and its own `Ground`; textures load when the previous act starts (`G.need`). Voices: Emre = reference voice through Chatterbox (tools/emre), Wick/Okafor = Qwen3-TTS as before.

# Credits

Lamplighter is by Emre Çandır, under [CC BY-NC 4.0](LICENSE). The work of others listed here is not covered by that licence. It keeps its own.

## Maps and data

| Files | Source | Terms | Changes |
|---|---|---|---|
| `earth.jpg` `earth_night.jpg` `earth_clouds.jpg` `moon.jpg` `mars.jpg` `mercury.jpg` `venus.jpg` `jupiter.jpg` `saturn.jpg` `uranus.jpg` `neptune.jpg` `milkyway.jpg` | [Solar System Scope](https://www.solarsystemscope.com/textures/), INOVE | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Resized and recompressed |
| `moon_n.jpg` | [NASA SVS, CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), elevation from LRO / LOLA | Public domain | Elevation turned into a normal map |
| `mars_n.jpg` | NASA MGS / MOLA elevation | Public domain | Elevation turned into a normal map |
| `venus_n.jpg` | NASA Magellan topography, via USGS Astrogeology | Public domain | Gaps filled, turned into a normal map |
| `io.jpg` `europa.jpg` `titan.jpg` `triton.jpg` | [USGS Astrogeology](https://astrogeology.usgs.gov/), from Voyager, Galileo and Cassini images | Public domain | Resized, recompressed, gaps in Triton filled |
| `stars.json` | [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn | BSD 3-Clause, below | Reduced to position, brightness and colour |

All of these are in `lamplighter/assets/`. NASA and USGS do not endorse this project.

## People

The characters are built from the base mesh and system assets of [MakeHuman Community](https://static.makehumancommunity.org/), released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/): bodies, skins, hair, eyes, teeth and some clothes (`lamplighter/assets/people/`). Winter coats, space suits, walking and facial animation are part of this project.

## Voices

All voices are synthetic. They were generated with [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0), [Chatterbox](https://github.com/resemble-ai/chatterbox) (MIT), [VoxCPM2](https://github.com/OpenBMB/VoxCPM) (Apache 2.0) and [Kokoro](https://github.com/hexgrad/kokoro) (Apache 2.0). The models themselves are not included here.

## Libraries and type

| Package | Licence |
|---|---|
| [three.js](https://github.com/mrdoob/three.js) | MIT, © three.js authors |
| [Jost](https://github.com/indestructible-type/Jost), via Fontsource | SIL Open Font License 1.1 |
| [esbuild](https://github.com/evanw/esbuild) | MIT |
| [Playwright](https://github.com/microsoft/playwright) | Apache 2.0 |

## d3-celestial licence

```text
Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

// Who they are: shape (MakeHuman targets), height, skin, what they wear, how the face moves
const face = { blink: { 'eye-left-closure': 1, 'eye-right-closure': 1 }, open: { 'mouth-open': .55 }, round: { 'mouth-pursing': .8, 'mouth-open': .25 }, smile: { 'mouth-corner-puller': .7 }, brows: { 'eyebrows-left-up': .8, 'eyebrows-right-up': .8 } };
const D = [['_diffuse', 1024], ['_normal', 1024]], one = (s = 512) => ({ pics: [['_diffuse', s]] }), brow = (n) => ['eyebrows', 'eyebrow00' + n, { pics: [['', 256]] }], lash = (n) => ['eyelashes', 'eyelashes0' + n, { pics: [['', 256]] }];
// under a coat only the hands and the head are left of the body, and of the trousers what shows below the hem
const under = (hem) => (x, y, z, J, ID) => y < J[ID.neck][1] + .012 && Math.abs(x) < J[ID.handL][0] - .03, jeans = (below) => ['clothes', 'male_casualsuit02', { ...{ pics: D }, below }];
const neck = (x, y, z, J, ID) => y < J[ID.head][1] - .085, soft = { hem: 0, arm: [.06, .05, .04], hat: { kind: 'shawl', low: .135 } }, kid = { hem: .42, flare: .20, arm: [.066, .060, .054], h: .0105, scarf: { r: .092, len: .33 } }, cap = { below: 1.193, tilt: .30 };
export const PEOPLE = {
  emre: { tall: 1.80, skin: 'young_caucasian_male', px: 2048, face, shape: { 'caucasian-male-young': 1 }, wear: [['clothes', 'male_casualsuit05', { pics: D }], ['clothes', 'shoes02', one()], ['hair', 'short02', one(1024)], brow(1), lash(1)], coat: { hem: 0, arm: [.06, .05, .04], on: 'male_casualsuit05', scarf: { r: .088, y: .036 } } },
  // Emre in other clothes, for choosing
  emreB: { base: 'emre', wear: [['clothes', 'male_worksuit01', { pics: D }], ['clothes', 'shoes02', one()], brow(1), lash(1)], coat: { hem: 0, arm: [.06, .05, .04], scarf: { r: .088, y: .036, len: 0 }, hat: { kind: 'beanie' } } },
  emreC: { base: 'emre', wear: [['clothes', 'male_casualsuit01', { pics: D }], ['clothes', 'shoes02', one()], ['hair', 'short01', one(1024)], brow(3), lash(1)], coat: 0 },
  emreD: { base: 'emre', cover: under(), wear: [jeans(.66), ['clothes', 'shoes01', one()], ['hair', 'short04', one(1024)], brow(1), lash(1)], coat: { hem: .56, flare: .10, arm: [.068, .058, .050], scarf: {} } },
  girl: { tall: 1.24, skin: 'young_caucasian_female', face, shape: { 'caucasian-female-child': .55, 'caucasian-female-baby': .45 }, cover: under(), wear: [jeans(.56), ['clothes', 'shoes02', one()], ['hair', 'braid01', { ...one(1024), ...cap }], brow(7), lash(1)], coat: { ...kid, hat: { kind: 'beanie', pom: 1 } } },
  // the girl in other clothes, for choosing
  girlB: { base: 'girl', hair: ['braid01', { below: 1.05 }], coat: { ...kid, scarf: 0, hat: { kind: 'shawl' } } }, girlC: { base: 'girl', hair: ['braid01'], coat: kid }, girlD: { base: 'girl', hair: ['long01', cap], coat: { ...kid, hat: { kind: 'beanie' } } },
  man: { tall: 1.76, skin: 'middleage_caucasian_male', face, shape: { 'caucasian-male-young': .55, 'caucasian-male-old': .45 }, cover: under(), wear: [jeans(.72), ['clothes', 'shoes01', one()], brow(3), lash(1)], coat: { hem: .60, flare: .12, arm: [.066, .057, .050], h: .017, scarf: {}, hat: { kind: 'flat' } } },
  woman: { tall: 1.65, skin: 'middleage_caucasian_female', face, shape: { 'caucasian-female-young': .6, 'caucasian-female-old': .4 }, cover: under(), wear: [jeans(.60), ['clothes', 'shoes01', one()], brow(2), lash(2)], coat: { hem: .44, flare: .18, belt: 1, arm: [.058, .050, .044], h: .017, hat: { kind: 'shawl' } } },
  elder: { tall: 1.70, skin: 'old_caucasian_male', face, shape: { 'caucasian-male-old': 1 }, cover: under(), wear: [jeans(.72), ['clothes', 'shoes01', one()], brow(3), lash(1)], coat: { hem: .56, flare: .14, arm: [.064, .056, .050], h: .017, scarf: {}, hat: { kind: 'beanie' } } },
  // heads for pressure suits: a face in a soft cap, nothing below the neck
  suitF: { tall: 1.70, skin: 'young_caucasian_female', face, shape: { 'caucasian-female-young': .85, 'caucasian-female-old': .15 }, cover: neck, wear: [brow(7), lash(1)], coat: soft },
  suitM: { tall: 1.78, skin: 'middleage_caucasian_male', face, shape: { 'caucasian-male-young': .75, 'caucasian-male-old': .25 }, cover: neck, wear: [brow(3), lash(1)], coat: soft },
  suitK: { tall: 1.24, skin: 'young_caucasian_female', face, shape: { 'caucasian-female-child': .55, 'caucasian-female-baby': .45 }, cover: neck, wear: [brow(7), lash(1)], coat: soft } };
for (const [n, p] of Object.entries(PEOPLE)) if (p.base) { const b = PEOPLE[p.base]; PEOPLE[n] = { ...b, ...p, wear: p.wear ?? b.wear.map((w) => w[0] === 'hair' ? ['hair', p.hair[0], { ...one(1024), ...p.hair[1] }] : w) }; }

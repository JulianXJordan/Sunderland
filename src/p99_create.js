// ---------- character creation, expanded: more peoples, any build, height and frame, skin, eyes, 40 hairstyles, beards, horns and face markings ----------
// ----- eleven more peoples (appended, so saved race indices keep their meaning) -----
{
  const add = (r, look) => { RACES.push(r); RACE_BY_ID[r.id] = r; if (look) RACE_LOOK[r.id] = look; };
  add(R('halforc', 'Half-Orc', 'Half-Orcs', 'Born between warband and village, at home in neither and feared in both.', [2, 1, 0, 0, 2], ['blood', 'storm'], ['Scarborn', 'Ironjaw'], { hp: 0.08, dmg: 0.06 }, 'Relentless: +8% health, +6% damage', '#9aa478', 'orc', 1.05), 'orc');
  add(R('halfelf', 'Half-Elf', 'Half-Elves', 'Two bloodlines, two lifespans, and the knack of fitting into any crowd.', [0, 2, 1, 1, 1], ['radiant', 'tide'], ['Twiceborn', 'Wanderleaf'], { xp: 0.04, mana: 0.1, crit: 0.02 }, 'Twin Heritage: +4% experience, +10% mana', '#dcb08a', 'elf', 1.02), 'elf');
  add(R('aasimar', 'Aasimar', 'Aasimar', 'Mortals touched by a vanished heaven, with light that leaks from their eyes.', [1, 0, 1, 3, 1], ['radiant', 'storm'], ['Haloed', 'Dawnsworn'], { regen: 1.5, mana: 0.12 }, 'Celestial Spark: slow regeneration, +12% mana', '#f0d8c0', 'human', 1.03), 'human');
  add(R('dhampir', 'Dhampir', 'Dhampirs', 'Half-living children of the night, pale and quick and always a little hungry.', [0, 3, 1, 0, 1], ['blood', 'shadow'], ['Nightborn', 'Crimsonveil'], { steal: 0.04, crit: 0.04 }, 'Thirst: heal 4% of damage dealt, +4% crit', '#ddd4dc', 'elf', 1.01), 'elf');
  add(R('duergar', 'Duergar', 'Duergar', 'Grey dwarves of the deepest halls, who traded sunlight for iron will.', [2, 0, 1, 1, 3], ['earth', 'void'], ['Greyhold', 'Deepsworn'], { def: 8, dmg: 0.04 }, 'Iron Will: +8 defense, +4% damage', '#8e8e96', 'dwarf', 0.86), 'dwarf');
  add(R('minotaur', 'Minotaur', 'Minotaurs', 'Horned giants of the labyrinth roads; they never, ever get lost.', [3, 0, -1, 1, 3], ['earth', 'blood'], ['Hornbound', 'Mazewalker'], { hp: 0.12, dmg: 0.08, spd: -0.04 }, 'Goring Charge: +12% health, +8% damage', '#6a4a32', 'giant', 1.2), 'giant');
  add(R('firbolg', 'Firbolg', 'Firbolgs', 'Gentle forest giants who would rather hide than fight, until they are made to.', [2, 0, 1, 3, 2], ['venom', 'earth'], ['Mossborn', 'Hiddenfolk'], { hp: 0.12, regen: 1 }, 'Hidden Step: +12% health, slow regeneration', '#8a9ab0', 'giant', 1.16), 'giant');
  add(R('felinari', 'Felinari', 'Felinari', 'Cat-folk of the dune roads; curious, proud, and never where you left them.', [0, 3, 1, 1, 0], ['storm', 'shadow'], ['Sandpaw', 'Duskwhisker'], { spd: 0.1, crit: 0.06 }, 'Feline Grace: +10% speed, +6% crit', '#c89a5a', 'beast', 1.0), 'beast');
  add(R('saurian', 'Saurian', 'Saurians', 'Cold-blooded marsh hunters with patient eyes and scales like river stones.', [2, 2, 0, 1, 2], ['venom', 'tide'], ['Marshscale', 'Coldblood'], { regen: 2, def: 4 }, 'Cold Blood: regeneration, +4 defense', '#6a8a42', 'draconic', 1.04), 'drake');
  add(R('kobold', 'Kobold', 'Kobolds', 'Small dragon-kin who dig, trap, scheme, and worship anything with wings.', [-1, 3, 1, 0, 1], ['fire', 'earth'], ['Tunnelscale', 'Trapwise'], { spd: 0.08, gold: 0.2 }, 'Trapcraft: +20% gold, +8% speed', '#b8603a', 'draconic', 0.78), 'drake');
  add(R('emberkin', 'Emberkin', 'Emberkin', 'Folk born from a living fire; their skin is cracked with light and their hair smoulders.', [1, 1, 2, 1, 1], ['fire', 'radiant'], ['Cinderborn', 'Ashveined'], { dmg: 0.05, mana: 0.12 }, 'Inner Fire: +5% damage, +12% mana', '#a8502e', 'human', 1.0), 'human');
}
// hair palettes and the race-bound features of the new peoples
Object.assign(RACE_HAIRC, {
  halforc: ['#141414', '#2a1c14', '#4a3020', '#6a4428', '#6a6a6a', '#8a3a18'], halfelf: ['#2a1c14', '#6a4428', '#b88a50', '#d8c8a0', '#8a3a1e', '#e8e0d0'],
  aasimar: ['#f0e8c0', '#ffffff', '#d8b878', '#e8d8b0', '#c8c0b8', '#b89858'], dhampir: ['#141218', '#e8e4ec', '#2a1a22', '#6a1a24', '#c8c0c8', '#3a3a48'],
  duergar: ['#8a8a8a', '#c8c8c8', '#4a4a4a', '#e0e0e0', '#2a2a2a', '#6a5a4a'], minotaur: ['#2a1c14', '#4a3020', '#141414', '#6a4428', '#c8c0b8', '#8a5a30'],
  firbolg: ['#5a6a3a', '#8a6a40', '#c8b890', '#3a4a5a', '#e8e0d0', '#6a8a5a'], felinari: ['#c89a5a', '#8a6030', '#e8d8b8', '#3a2a1a', '#d8a868', '#f0ece4'],
  emberkin: ['#ff8a2a', '#ffc040', '#e8402a', '#2a1410', '#fff0a0', '#c8301a'],
});
const RFEAT = {
  aasimar: { halo: '#ffe9a0', eye: '#ffe8a0' }, dhampir: { eye: '#ff3a3a', fangs: 1 }, duergar: { eye: '#ff8a3a' }, minotaur: { horns: 'bull', hornC: '#e6d8b8', muzzle: 1, ring: 1 },
  firbolg: { ears: 1, nose: 1 }, felinari: { cat: 1 }, kobold: { horns: 'nubs', hornC: '#e6d8b8' }, emberkin: { eye: '#ffb040', embers: 1, mark: 'cracks' }, halfelf: { ears: 0.6 },
};
// ----- every build open to every people, plus a few new ones -----
Object.assign(BODY, {
  willowy: ['Willowy', 0.88, 1.06, 0.88, 0.92, 0], brawny: ['Brawny', 1.1, 1.0, 1.08, 1.2, 0], barrel: ['Barrel-Chested', 1.18, 0.95, 1.2, 1.14, 1],
  petite: ['Petite', 0.9, 0.93, 0.9, 0.9, 0], statuesque: ['Statuesque', 1.0, 1.08, 1.0, 1.06, 0], rotund: ['Rotund', 1.2, 0.96, 1.26, 1.04, 1],
});
const BODY_KEYS = Object.keys(BODY);
Object.assign(BODY_BY_LOOK, { tiefling: BODY_BY_LOOK.tiefling });
{ const bt = bodyType; bodyType = function (o, look) { if (o && o.bodyK && BODY[o.bodyK]) return BODY[o.bodyK]; return bt(o, look); }; }
const HEIGHTS = [['Very short', 0.88], ['Short', 0.93], ['Below average', 0.97], ['Average', 1], ['Tall', 1.04], ['Very tall', 1.08], ['Towering', 1.12]];
const FRAMES = [['Slender', 0.86], ['Lithe', 0.93], ['Balanced', 1], ['Sturdy', 1.07], ['Broad', 1.14]];
// ----- skin, eyes, hair colours -----
const SKIN_EXTRA = {
  human: ['#f6dcc8', '#f0ccb0', '#e8b998', '#d9a679', '#c99064', '#b07a50', '#966240', '#7a4e30', '#5e3a24', '#46291a', '#33201a'],
  highelf: ['#f4e4d0', '#ecd6bd', '#e0c4a4', '#f0e0e8', '#d8c8b0'], woodelf: ['#c8a27a', '#a87e56', '#8a6440', '#d8b48c', '#6e5034'],
  darkelf: ['#6d6a8f', '#4a4868', '#8a7aa0', '#5a6a8a', '#3a3450', '#7a6a7a'], tiefling: ['#b3475a', '#8a2a3a', '#7a3a8a', '#3a5a9a', '#8a8a92', '#c8603a', '#d89a7a'],
  orc: ['#6f9a5a', '#8aa45a', '#5a7a4a', '#4a6a5a', '#9a8a5a', '#7a7a6a', '#5a5a48'], goblin: ['#8bb04a', '#a8c060', '#6a8a3a', '#c8a050', '#9a7a5a', '#5a7a6a'],
  undine: ['#5fb4c8', '#4a9ab8', '#6ac8b0', '#3a7aa8', '#8ad8e0', '#5a8ac8'], fey: ['#d9a8e0', '#a8d8b0', '#f0c8d8', '#b8c8f0', '#e8e0a8', '#c8b0f0'],
  shardborn: ['#a8e0f0', '#d0b0f0', '#f0b0c8', '#b0f0c0', '#f0e0a0', '#e0e8f0'], revenant: ['#9aa4a8', '#b8b4a8', '#8a948a', '#c8c4b8', '#7a8088'],
  dragonborn: ['#3f8f7a', '#a83a2a', '#c8a03a', '#2a2a30', '#3a5aa8', '#e8e4dc', '#9a6a3a', '#b87a4a', '#a8b0b8', '#4a8a3a'],
  goliath: ['#a9b0b8', '#8a9098', '#c8c0b0', '#9a8a7a', '#7a8a98'], beastkin: ['#a07a50', '#6a4a30', '#c8a070', '#3a3028', '#e8dcc8', '#8a8a88', '#b85a2a'],
  felinari: ['#c89a5a', '#e8d8b8', '#3a2a1a', '#a86a3a', '#8a8a88', '#f0ece4', '#d8a050'], saurian: ['#6a8a42', '#4a6a3a', '#8a7a4a', '#3a5a5a', '#7a5a3a', '#5a7a2a'],
  kobold: ['#b8603a', '#8a3a2a', '#3a3a40', '#5a7a3a', '#c8903a', '#4a5a8a'], emberkin: ['#a8502e', '#c8602a', '#7a3020', '#d88040', '#5a2a1e'],
  minotaur: ['#6a4a32', '#3a2a20', '#8a6a48', '#2a2420', '#a88a68', '#5a5048'], firbolg: ['#8a9ab0', '#9aa898', '#a8a0b8', '#7a8aa0', '#b0b0a8'],
  duergar: ['#8e8e96', '#7a7a82', '#a0a0a8', '#6a6a72'], dhampir: ['#ddd4dc', '#e8e0e8', '#c8c0cc', '#d8ccc0', '#b8b0bc'],
  aasimar: ['#f0d8c0', '#f8e8d8', '#d9a679', '#a87050', '#6a4430', '#e8d0b0'],
};
function skinPalette(race) { const b = race.skin, out = [b]; for (const c of SKIN_EXTRA[race.id] || []) if (!out.includes(c)) out.push(c); for (const k of [0.78, 0.9, 1.1, 1.22]) { const c = shade(b, k); if (out.length < 14 && !out.includes(c)) out.push(c); } return out; }
const EYES = [['Natural', null], ['Brown', '#5a3a1e'], ['Hazel', '#7a6a2a'], ['Green', '#4a7a3a'], ['Blue', '#3a6aaa'], ['Grey', '#7a8088'], ['Amber', '#c88a20'], ['Violet', '#7a4ab0'], ['Gold', '#d8b030'], ['Red', '#a8201e'],
  ['Ember glow', '#ff9a30', 1], ['Frost glow', '#9ae8ff', 1], ['Fel glow', '#8aff5a', 1], ['Void glow', '#b07aff', 1], ['Radiant glow', '#fff2b0', 1], ['Blood glow', '#ff3030', 1]];
const HAIR_UNI = ['#141210', '#2a1c14', '#4a3020', '#6a4428', '#8a3a1e', '#b0582a', '#c8702e', '#9a7440', '#c89a58', '#e8dcc0', '#a8a098', '#c8c8cc', '#f0eee8',
  '#a01828', '#d86a9a', '#7a4ab8', '#2a3a8a', '#5ab0e0', '#2a9a8a', '#5a8a3a', '#9ae03a'];
function hairPal2(race) { const out = []; for (const c of hairPalette(race.id, race.skin).concat(HAIR_UNI)) if (!out.includes(c)) out.push(c); return out; }
// ----- sixteen new hairstyles -----
{
  const N0 = HAIRSTYLES.length, T = (k, fn) => fn(k);
  HAIRSTYLES.push(
    ['Pixie', (k) => { k.cap('top'); for (let i = -3; i <= 3; i++) { const a = k.sp(FRONT + i * 0.2, 0.7); k.lock(a, [a[0] + 0.1, a[1] - 0.06, a[2] - 0.04], 0.09, 0.04); } for (let i = 0; i < 10; i++) { const az = (i / 10) * TAU; if (Math.abs(az - FRONT) < 0.8) continue; k.fall(az, 0.25, 0.1, 0.3, 0.09, 0.04); } }],
    ['Afro', (k) => { k.cap('big'); for (let i = 0; i < 34; i++) { const az = (i / 34) * TAU * 3, el = 0.15 + (i / 34) * 1.25; if (Math.abs(((az % TAU) - FRONT)) < 0.55 && el < 0.55) continue; k.puff(az, el, 0.2, i % 3 ? null : shade(k.c, 1.12)); } }],
    ['Cornrows', (k) => { k.cap('full', shade(k.c, 0.8)); for (let r = -3; r <= 3; r++) { const pts = []; for (let i = 0; i < 9; i++) { const el = 1.25 - (i / 8) * 1.45, az = el > 0.75 ? FRONT : 0, p = k.sp(r * 0.16 + (i < 3 ? FRONT : 0), i < 3 ? 0.75 + i * 0.25 : 1.5 - (i - 3) * 0.3, 1.04); pts.push(p); } k.braid(pts, 0.04); } }],
    ['High Ponytail', (k) => { k.cap('full'); k.H.add('metal', GEO.band, 0, 0.3, 0.22 * k.R, 0.1, 0.06, 0.1, '#5a3a24', 1.0, 0, 0); for (let i = 0; i < 6; i++) k.lock([(i - 2.5) * 0.02, 0.32, 0.25 * k.R], [(i - 2.5) * 0.04, -0.25 - (i % 2) * 0.08, 0.42 * k.R], 0.1, 0.06, i % 2 ? shade(k.c, 1.1) : null); }],
    ['Twin Tails', (k) => { k.cap('full'); for (const s of [-1, 1]) { k.H.add('metal', GEO.band, s * 0.24 * k.R, 0.24, 0.12, 0.08, 0.05, 0.08, '#c83a5a', 0, 0, s * 0.8); for (let i = 0; i < 4; i++) k.lock([s * 0.25 * k.R, 0.24, 0.12], [s * (0.36 + i * 0.02) * k.R, -0.42 - i * 0.05, 0.16 + i * 0.02], 0.09, 0.06, i % 2 ? shade(k.c, 1.12) : null); } }],
    ['Samurai Knot', (k) => { k.cap('crown', shade(k.c, 0.9)); k.H.add('fur', GEO.fsph, 0, 0.38, 0.12, 0.1, 0.09, 0.14, k.c).add('metal', GEO.band, 0, 0.38, 0.2, 0.06, 0.04, 0.06, '#e8e0d0', Math.PI / 2, 0, 0); k.lock([0, 0.4, 0.06], [0, 0.42, -0.14], 0.07, 0.05); for (let i = 0; i < 12; i++) { const az = (i / 12) * TAU; if (Math.abs(az - FRONT) < 0.9) continue; k.fall(az, 0.15, 0.08, 0.2, 0.09, 0.04); } }],
    ['Wolf Cut', (k) => { k.cap('big'); for (let i = 0; i < 24; i++) { const az = (i / 24) * TAU, el = 0.15 + (i % 3) * 0.22; if (Math.abs(az - FRONT) < 0.5 && el < 0.5) continue; k.fall(az, el, 0.22 + (i % 4) * 0.06, 0.7, 0.12, 0.05, i % 3 ? null : shade(k.c, 1.15)); } for (let i = -3; i <= 3; i++) k.fall(FRONT + i * 0.16, 0.65, 0.18, 0.4, 0.1, 0.04); }],
    ['Mullet', (k) => { k.cap('top'); for (let i = -3; i <= 3; i++) k.fall(FRONT + i * 0.22, 0.62, 0.1, 0.9, 0.09, 0.05); for (let i = 0; i < 9; i++) { const az = -0.9 + i * 0.225; k.fall(az, 0.15, 0.48, 0.12, 0.13, 0.05, i % 3 ? null : shade(k.c, 1.1)); } }],
    ['Crown Braid', (k) => { k.cap('full'); const pts = []; for (let i = 0; i <= 20; i++) pts.push(k.sp((i / 20) * TAU, 0.55, 1.06)); k.braid(pts, 0.065); for (let i = 0; i < 14; i++) { const az = (i / 14) * TAU; if (Math.abs(az - FRONT) < 0.7) continue; k.fall(az, 0.1, 0.12, 0.2, 0.1, 0.04); } }],
    ['Shaved Sides', (k) => { k.cap('crown', shade(k.c, 0.95)); for (let i = -2; i <= 2; i++) { const a = k.sp(FRONT + i * 0.14, 1.0); k.lock(a, [a[0], a[1] + 0.06, a[2] + 0.3], 0.12, 0.05); } for (let i = 0; i < 7; i++) k.fall(-0.45 + i * 0.15, 0.5, 0.62, 0.15, 0.12, 0.05, i % 2 ? null : shade(k.c, 1.1)); }],
    ['Space Buns', (k) => { k.cap('full'); for (const s of [-1, 1]) { k.H.add('fur', GEO.fsph, s * 0.2 * k.R, 0.36, 0.06, 0.15, 0.14, 0.15, shade(k.c, 1.06)); k.H.add('metal', GEO.band, s * 0.2 * k.R, 0.3, 0.06, 0.09, 0.04, 0.09, '#e86ab8', 0, 0, s * 0.4); } for (let i = 0; i < 16; i++) { const az = (i / 16) * TAU; if (Math.abs(az - FRONT) < 0.6) continue; k.fall(az, 0.2, 0.2, 0.15, 0.11, 0.05); } }],
    ['Long Curls', (k) => { k.cap('full'); for (let i = 0; i < 16; i++) { const az = (i / 16) * TAU; if (Math.abs(az - FRONT) < 0.7) continue; const a = k.sp(az, 0.15, 1.06), r = norm3([a[0], 0, a[2]]); for (let j = 0; j < 5; j++) k.H.add('fur', GEO.fsph, a[0] + r[0] * (0.03 + j * 0.012) + Math.sin(j * 2 + i) * 0.02, a[1] - j * 0.13, a[2] + r[2] * (0.03 + j * 0.012), 0.08, 0.08, 0.08, (i + j) % 3 ? k.c : shade(k.c, 1.18)); } }],
    ['Feathered Plumes', (k) => { k.cap('full'); for (let i = 0; i < 9; i++) { const az = -0.8 + i * 0.2, a = k.sp(az, 0.9 - Math.abs(i - 4) * 0.08); k.lock(a, [a[0] * 1.5, a[1] + 0.22 - Math.abs(i - 4) * 0.03, a[2] + 0.42], 0.1, 0.03, i % 2 ? shade(k.c, 1.3) : shade(k.c, 0.8)); } for (let i = 0; i < 14; i++) { const az = (i / 14) * TAU; if (Math.abs(az - FRONT) < 0.7) continue; k.fall(az, 0.2, 0.3, 0.2, 0.11, 0.04); } }],
    ['Warrior Braids', (k) => { k.cap('crown', shade(k.c, 0.9)); const pts = []; for (let i = 0; i < 10; i++) pts.push([0, 0.36 - i * 0.1, 0.18 + Math.min(i, 3) * 0.05]); k.braid(pts, 0.075); k.H.add('metal', GEO.band, 0, -0.56, 0.33, 0.08, 0.05, 0.08, '#c9a24a'); for (const s of [-1, 1]) { const q = []; for (let i = 0; i < 6; i++) q.push([s * 0.27 * k.R, 0.05 - i * 0.09, -0.12]); k.braid(q, 0.04); } }],
    ['Flowing Mane', (k) => { k.cap('big'); for (let i = 0; i < 26; i++) { const az = (i / 26) * TAU; if (Math.abs(az - FRONT) < 0.95) continue; const back = Math.cos(az) > 0; k.fall(az, 0.25, back ? 1.05 : 0.7, 0.18, 0.14, 0.05, i % 3 ? null : shade(k.c, 1.15)); } }],
    ['Fringe Bob', (k) => { k.cap('full'); for (let i = 0; i < 22; i++) { const az = (i / 22) * TAU; if (Math.abs(az - FRONT) < 0.5) continue; k.fall(az, 0.15, 0.24, 0.15, 0.12, 0.05); } for (let i = -4; i <= 4; i++) k.fall(FRONT + i * 0.11, 0.7, 0.2, 0.25, 0.08, 0.04); }],
  );
  // townsfolk get the new styles too
  for (const id in RACE_HAIR) for (let i = N0; i < HAIRSTYLES.length; i++) RACE_HAIR[id].push(i);
  void T;
}
// ----- beards, horns, race features (built into the head's merged parts) -----
const BEARDS = ['None', 'Stubble', 'Moustache', 'Goatee', 'Short Beard', 'Full Beard', 'Long Beard', 'Braided Beard', 'Forked Beard', 'Mutton Chops', 'Wizard Beard'];
const HORNS = ['None', 'Small Nubs', 'Straight', 'Swept Back', 'Ram', 'Bull', 'Antlers', 'Unicorn'];
const HORNC = [['Bone', '#e6d8b8'], ['Black', '#262022'], ['Ruby', '#8a1a24'], ['Gold', '#c9a24a'], ['Obsidian', '#3a2a4a'], ['Ivory', '#f4eee0']];
const MARKS = ['None', 'War Paint', 'Tribal Stripes', 'Scar', 'Freckles', 'Runes', 'Ash Mask', 'Starmarks', 'Cracks of Light'];
function beardBuild(H, o, big, c) {
  const b = o.beard | 0; if (b < 2) return;
  const k = HairKit(H, c, big, 'human'), pt = (x, y, off) => [x, y, -(faceBase(x, y, big) + (off || 0.012))];
  const stache = () => { for (const s of [-1, 1]) { k.lock(pt(s * 0.012, -0.128), pt(s * 0.078, -0.168, 0.022), 0.045, 0.03); k.lock(pt(s * 0.06, -0.15), pt(s * 0.088, -0.2, 0.024), 0.03, 0.025); } };
  const jaw = (len, wid, rows, nar) => {
    for (let r = 0; r < rows; r++) for (let i = 0; i <= 12; i++) {
      const t = -1 + i / 6; if (Math.abs(t) < (nar || 0)) continue;
      const x = 0.19 * t * big, y0 = -0.04 - 0.16 * (1 - t * t) - r * 0.05, a = pt(x, y0, 0.01 + r * 0.012), yz = Math.max(-0.31, y0 - len), z1 = -(faceBase(x * 0.9, Math.max(-0.3, yz), big) + 0.03);
      k.lock(a, [x * (1 - len * 0.6), y0 - len, z1], wid, 0.045, (i + r) % 3 ? null : shade(c, 1.12));
    }
  };
  if (b === 2) stache();
  else if (b === 3) { stache(); for (const x of [-0.03, 0, 0.03]) { const a = pt(x, -0.22); k.lock(a, [x * 0.7, -0.38, a[2] + 0.06], 0.055, 0.04); } }
  else if (b === 4) { stache(); jaw(0.1, 0.07, 1); }
  else if (b === 5) { stache(); jaw(0.22, 0.08, 2); }
  else if (b === 6) { stache(); jaw(0.42, 0.08, 2); }
  else if (b === 7) { stache(); jaw(0.12, 0.07, 1); const p = []; for (let i = 0; i < 7; i++) p.push([0, -0.3 - i * 0.08, -0.17 + i * 0.012]); k.braid(p, 0.06); H.add('metal', GEO.band, 0, -0.82, -0.1, 0.06, 0.05, 0.06, '#c9a24a'); }
  else if (b === 8) { stache(); jaw(0.14, 0.07, 1); for (const s of [-1, 1]) { const p = []; for (let i = 0; i < 6; i++) p.push([s * (0.04 + i * 0.012), -0.3 - i * 0.08, -0.16 + i * 0.012]); k.braid(p, 0.05); } }
  else if (b === 9) { stache(); jaw(0.12, 0.08, 1, 0.45); }
  else if (b === 10) { stache(); jaw(0.7, 0.07, 2); }
}
function hornBuild(H, kind, col, big) {
  if (!kind) return;
  const C = (pts, r0, r1) => curveAdd(H, 'metal', pts.map((p) => [p[0] * big, p[1] * big, p[2] * big]), r0, r1, col);
  for (const s of [-1, 1]) {
    if (kind === 1) H.add('metal', GEO.cone, s * 0.13 * big, 0.33 * big, -0.02, 0.07, 0.14, 0.07, col, -0.2, 0, -s * 0.3);
    else if (kind === 2) C([[s * 0.12, 0.3, -0.04], [s * 0.15, 0.44, -0.06], [s * 0.17, 0.6, -0.05], [s * 0.18, 0.72, -0.02]], 0.05, 0.012);
    else if (kind === 3) C([[s * 0.12, 0.3, -0.05], [s * 0.16, 0.42, 0.1], [s * 0.18, 0.46, 0.3], [s * 0.17, 0.4, 0.48]], 0.05, 0.012);
    else if (kind === 4) C([[s * 0.2, 0.24, 0.04], [s * 0.31, 0.32, 0.14], [s * 0.39, 0.2, 0.24], [s * 0.38, 0.02, 0.14], [s * 0.31, -0.03, -0.02], [s * 0.3, 0.06, -0.12]], 0.065, 0.02);
    else if (kind === 5) C([[s * 0.22, 0.22, 0.02], [s * 0.38, 0.26, 0.0], [s * 0.47, 0.37, -0.06], [s * 0.45, 0.5, -0.13]], 0.065, 0.015);
    else if (kind === 6) { C([[s * 0.14, 0.3, 0.02], [s * 0.26, 0.5, 0.06], [s * 0.36, 0.72, 0.04], [s * 0.42, 0.9, 0.0]], 0.035, 0.015); C([[s * 0.26, 0.5, 0.06], [s * 0.22, 0.66, -0.08]], 0.022, 0.01); C([[s * 0.34, 0.68, 0.04], [s * 0.46, 0.76, -0.06]], 0.02, 0.008); C([[s * 0.38, 0.8, 0.02], [s * 0.32, 0.94, -0.04]], 0.018, 0.008); }
  }
  if (kind === 7) C([[0, 0.3, -0.18], [0, 0.48, -0.26], [0, 0.66, -0.32]], 0.05, 0.008);
}
function raceFeatBuild(H, o, skin, big) {
  const F = RFEAT[o.rid]; if (!F) return;
  if (F.halo) H.add('metal', GEO.band, 0, 0.5 * big, 0.2, 0.42 * big, 0.035, 0.42 * big, F.halo, -0.5, 0, 0);
  if (F.muzzle) { H.add('skin', GEO.snout, 0, -0.1, -0.29, 0.34, 0.24, 0.3, shade(skin, 1.08)).add('metal', GEO.fsph, 0, -0.07, -0.44, 0.1, 0.06, 0.05, '#1a1210'); if (F.ring) H.add('metal', GEO.band, 0, -0.14, -0.45, 0.08, 0.02, 0.08, '#c9a24a', Math.PI / 2, 0, 0); for (const s of [-1, 1]) H.add('skin', GEO.cone4, s * 0.3, 0.12, 0.02, 0.1, 0.2, 0.05, skin, 0, 0, -s * 1.3); }
  if (F.ears) for (const s of [-1, 1]) H.add('skin', GEO.cone4, s * 0.29, 0.06, 0.04, 0.06, 0.18 * F.ears, 0.035, skin, -0.2, 0, -s * 0.95);
  if (F.nose) H.add('skin', GEO.fsph, 0, -0.05, -0.31, 0.08, 0.1, 0.08, shade(skin, 0.95));
}
{
  const rh = raceHeadExtras;
  raceHeadExtras = function (H, look, o, skin, hair, big, hooded, helm) {
    rh.apply(this, arguments);
    try {
      const F = RFEAT[o.rid] || {};
      // townsfolk of the bearded peoples sometimes wear one
      if (o.beard === undefined && ['human', 'orc', 'halfling', 'giant'].includes(look)) { const h = hashStr('beard|' + (o.name || '') + skin + (o.cloth || '')) >>> 0; o.beard = h % 10 < 3 ? 2 + (h >> 4) % 9 : 0; }
      if (!helm || (o.beard | 0) >= 5) beardBuild(H, o, big, hairColour(o));
      const hk = o.hornK !== undefined && o.hornK !== null ? o.hornK : F.horns ? HORNS.findIndex((h) => h.toLowerCase().includes(F.horns)) : 0;
      if (hk > 0 && !(helm && hk < 4)) hornBuild(H, hk, o.hornC || F.hornC || '#e6d8b8', big);
      raceFeatBuild(H, o, skin, big);
    } catch (e) {}
  };
  // felinari are always cat-headed; beastkin may choose
  let FORCE_HEAD = 0; const bc = beastIsCat;
  beastIsCat = function (key, skin) { return FORCE_HEAD ? FORCE_HEAD === 2 : bc(key, skin); };
  const bh = buildHumanoid;
  buildHumanoid = function (o) {
    if (o && RFEAT[o.rid] && RFEAT[o.rid].eye && !o.eye && !o.iris) o = Object.assign({}, o, { eye: RFEAT[o.rid].eye });
    if (o && RFEAT[o.rid] && RFEAT[o.rid].mark && o.mark === undefined) o = Object.assign({}, o, { mark: MARKS.indexOf('Cracks of Light') });
    FORCE_HEAD = o && o.rid === 'felinari' ? 2 : o && o.beastK ? o.beastK : 0;
    try { return bh(o); } finally { FORCE_HEAD = 0; }
  };
}
// ----- face paint, scars, freckles, chosen eye colour, stubble: painted into the face texture -----
{
  const pf = paintFace;
  paintFace = function (c, S, o, look, b, em) {
    const P = faceParams(look), oldIris = P.iris;
    if (o.iris) P.iris = [o.iris];
    try { pf(c, S, o, look, b, em); } finally { P.iris = oldIris; }
    try {
      const W = 0.25 * b, X = (x) => ((x + W) / (2 * W)) * S, Y = (y) => (1 - (y - FACE_Y0) / (FACE_Y1 - FACE_Y0)) * S, rng = new RNG(hashStr('mark|' + (o.name || '') + o.skin));
      const line = (ctx, pts, col, w, a) => { ctx.save(); ctx.globalAlpha = a === undefined ? 1 : a; ctx.strokeStyle = col; ctx.lineWidth = w * S / 256; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])))); ctx.stroke(); ctx.restore(); };
      const dot = (ctx, x, y, r, col, a) => { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(x), Y(y), r * S / 256, 0, TAU); ctx.fill(); ctx.restore(); };
      if ((o.beard | 0) === 1 && !P.snout) { const hc = o.hair || shade(o.skin, 0.45); for (let i = 0; i < 1100; i++) { const x = rng.range(-0.19, 0.19), y = rng.range(-0.34, -0.08); if (faceBase(x, y, b) < 0.06) continue; if (Math.abs(x) < 0.06 && y > -0.2 && y < -0.13) continue; if (y > -0.12 && Math.abs(x) < 0.12) continue; dot(c, x, y, 0.9, hc, 0.45); } }
      const m = MARKS[o.mark | 0]; if (!m || m === 'None') return;
      const pc = o.markC || (m === 'Ash Mask' ? '#1a1616' : m === 'Runes' || m === 'Starmarks' ? '#7ad8ff' : '#9a1a1a');
      if (m === 'War Paint') for (const sx of [-1, 1]) { line(c, [[sx * 0.06, -0.02], [sx * 0.18, -0.1]], pc, 6, 0.8); line(c, [[sx * 0.07, -0.05], [sx * 0.17, -0.13]], pc, 4, 0.8); }
      else if (m === 'Tribal Stripes') { line(c, [[0, 0.24], [0, 0.12]], pc, 5, 0.75); for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) line(c, [[sx * 0.05, -0.03 - i * 0.04], [sx * 0.19, -0.03 - i * 0.04]], pc, 3, 0.75); line(c, [[0, -0.22], [0, -0.32]], pc, 4, 0.75); }
      else if (m === 'Scar') { const sx = (o.name || '').length % 2 ? 1 : -1; line(c, [[sx * 0.05, 0.18], [sx * 0.1, 0.06], [sx * 0.14, -0.08]], mixHex(o.skin, '#e8b0a8', 0.6), 4, 0.9); line(c, [[sx * 0.05, 0.18], [sx * 0.1, 0.06], [sx * 0.14, -0.08]], shade(o.skin, 0.5), 1.5, 0.8); }
      else if (m === 'Freckles') for (let i = 0; i < 70; i++) { const sx = rng.chance(0.5) ? 1 : -1, x = sx * rng.range(0.02, 0.16), y = rng.range(-0.08, 0.01) + (Math.abs(x) < 0.04 ? 0.04 : 0); dot(c, x, y, rng.range(1, 2.2), shade(o.skin, 0.6), 0.55); }
      else if (m === 'Ash Mask') { c.save(); c.globalAlpha = 0.7; c.fillStyle = pc; c.beginPath(); c.ellipse(X(0), Y(0.04), 0.2 * S / (2 * W), 0.06 * S / (FACE_Y1 - FACE_Y0), 0, 0, TAU); c.fill(); c.restore(); }
      const glowPaint = (ctx, col) => {
        if (m === 'Runes') for (const sx of [-1, 1]) { line(ctx, [[sx * 0.15, 0.12], [sx * 0.17, -0.02], [sx * 0.13, -0.08]], col, 3, 0.9); for (let i = 0; i < 3; i++) line(ctx, [[sx * (0.16 + 0.01 * i), 0.08 - i * 0.05], [sx * (0.19 + 0.01 * i), 0.06 - i * 0.05]], col, 2.5, 0.9); }
        else if (m === 'Starmarks') for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.35; dot(ctx, sx * (0.108 + Math.cos(a) * 0.075), 0.035 + Math.sin(a) * 0.06 - 0.03, 2.2, col, 0.95); }
        else if (m === 'Cracks of Light') { const r2 = new RNG(hashStr('crack|' + o.skin)); for (let i = 0; i < 7; i++) { let x = r2.range(-0.17, 0.17), y = r2.range(-0.3, 0.22); const pts = [[x, y]]; for (let j = 0; j < 4; j++) { x += r2.range(-0.04, 0.04); y += r2.range(-0.05, 0.02); pts.push([x, y]); } if (Math.abs(pts[0][0]) > 0.05 || pts[0][1] < 0) line(ctx, pts, col, 2.2, 0.95); } }
      };
      if (m === 'Runes' || m === 'Starmarks' || m === 'Cracks of Light') { const col = m === 'Cracks of Light' ? '#ffb040' : pc; glowPaint(c, col); if (em) glowPaint(em, col); }
    } catch (e) {}
  };
  // the face texture cache must know about the new choices
  const ft = faceTextures;
  faceTextures = function (o, look, b) {
    if (o && (o.mark || o.iris || (o.beard | 0) === 1)) {
      return ft(Object.assign({}, o, { cloth: (o.cloth || '') + '|' + (o.mark | 0) + '|' + (o.iris || '') + '|' + (o.beard | 0) }), look, b);
    }
    return ft(o, look, b);
  };
}
// ----- the hero's look: chosen at creation, kept in the save -----
function lookApply(o, L, race) {
  if (!L || L.v !== 2) return o;
  if (L.bk && BODY[L.bk]) o.bodyK = L.bk;
  o.sc = (o.sc || 1) * (HEIGHTS[L.ht] ? HEIGHTS[L.ht][1] : 1);
  o.broad = (o.broad || 1) * (FRAMES[L.fr] ? FRAMES[L.fr][1] : 1);
  if (L.sk) o.skin = L.sk;
  const E = EYES[L.ey | 0]; if (E && E[1]) { if (E[2]) o.eye = E[1]; else if (!o.eye) o.iris = E[1]; }
  if (L.hk !== undefined && L.hk !== null && HAIRSTYLES[L.hk]) o.hairStyle = L.hk;
  if (L.hx) { o.hairCol = L.hx; o.hairC = undefined; o.hair = L.hx; }
  o.beard = L.bd | 0; o.hornK = L.hn | 0; o.hornC = HORNC[L.hc2 | 0] ? HORNC[L.hc2 | 0][1] : null; o.mark = L.mk | 0; if (L.bh) o.beastK = L.bh;
  void race; return o;
}
{
  const ho = heroOpts;
  heroOpts = function (ch) {
    const o = ho(ch);
    const isHero = G.P && (ch === G.P.ch || (ch.name === G.P.ch.name && ch.race === G.P.ch.race));
    const L = isHero ? G.ext && G.ext.look : ch.look;
    if (L && L.v === 2) lookApply(o, L, ch.race); else if (isHero && o.beard === undefined) o.beard = 0;
    return o;
  };
}
// ----- the creation sheet -----
const CC = { tab: 'body' };
function ccDefaults(race) {
  const pal = skinPalette(race), hp = hairPal2(race), list = RACE_HAIR[race.id] || RACE_HAIR.human, F = RFEAT[race.id] || {};
  if (SEL.ccRace !== race.id) {
    SEL.ccRace = race.id; SEL.sk = 0; SEL.hx = 0; SEL.ey = 0; SEL.hn = F.horns ? HORNS.findIndex((h) => h.toLowerCase().includes(F.horns)) : 0; SEL.hc2 = 0;
    SEL.bk = bodyList(RACE_LOOK[race.id] || 'human')[0]; if (SEL.hk === undefined || SEL.hk === null) SEL.hk = list[(SEL.hs || 0) % list.length];
    if (SEL.bd === undefined) SEL.bd = 0; if (SEL.mk === undefined || F.mark) SEL.mk = F.mark ? MARKS.indexOf('Cracks of Light') : 0; SEL.bh = 0;
  }
  if (SEL.ht === undefined) SEL.ht = 3; if (SEL.fr === undefined) SEL.fr = 2;
  SEL.sk = Math.min(SEL.sk | 0, pal.length - 1); SEL.hx = Math.min(SEL.hx | 0, hp.length - 1);
  return { pal, hp };
}
function selLook() {
  const race = RACES[SEL.race], { pal, hp } = ccDefaults(race);
  return { v: 2, bk: SEL.bk, ht: SEL.ht, fr: SEL.fr, sk: pal[SEL.sk | 0], ey: SEL.ey | 0, hk: SEL.hk, hx: hp[SEL.hx | 0], bd: SEL.bd | 0, hn: SEL.hn | 0, hc2: SEL.hc2 | 0, mk: SEL.mk | 0, bh: SEL.bh | 0, hs: SEL.hs || 0, hc: SEL.hc || 0 };
}
function ccPanel() {
  const race = RACES[SEL.race], look = RACE_LOOK[race.id] || 'human', { pal, hp } = ccDefaults(race);
  const chips = (field, items, cur, label) => '<p class="ccrow"><span class="cclab">' + label + '</span>' + items.map((it, i) => '<button class="chip' + (String(it[0]) === String(cur) ? ' on' : '') + '" data-cc="' + field + ':' + it[0] + '"' + (it[2] ? ' style="' + it[2] + '"' : '') + '>' + it[1] + '</button>').join('') + '</p>';
  const sw = (c) => 'background:' + c + ';min-width:30px;border-color:' + shade(c, 0.6);
  const tabs = [['body', 'Body'], ['hair', 'Hair'], ['face', 'Face'], ['feat', 'Features']];
  let h = '<div id="ccpanel"><div class="cctabs">' + tabs.map((t) => '<button class="cctab' + (CC.tab === t[0] ? ' on' : '') + '" data-cct="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
  if (CC.tab === 'body') {
    const rec = bodyList(look);
    const keys = rec.concat(BODY_KEYS.filter((k) => !rec.includes(k)));
    h += chips('bk', keys.map((k) => [k, BODY[k][0] + (rec.includes(k) ? '' : '')]), SEL.bk, 'Build');
    h += chips('ht', HEIGHTS.map((x, i) => [i, x[0]]), SEL.ht, 'Height');
    h += chips('fr', FRAMES.map((x, i) => [i, x[0]]), SEL.fr, 'Frame');
    h += chips('sk', pal.map((c, i) => [i, '&nbsp;', sw(c)]), SEL.sk, look === 'drake' ? 'Scales' : look === 'beast' ? 'Fur' : 'Skin');
  } else if (CC.tab === 'hair') {
    const rec = RACE_HAIR[race.id] || RACE_HAIR.human, order = rec.concat(HAIRSTYLES.map((_, i) => i).filter((i) => !rec.includes(i)));
    h += chips('hk', order.map((i) => [i, HAIRSTYLES[i][0]]), SEL.hk, 'Style');
    h += chips('hx', hp.map((c, i) => [i, '&nbsp;', sw(c)]), SEL.hx, 'Colour');
  } else if (CC.tab === 'face') {
    h += chips('bd', BEARDS.map((b, i) => [i, b]), SEL.bd | 0, 'Beard');
    h += chips('ey', EYES.map((e, i) => [i, e[0], e[1] ? 'border-color:' + e[1] + (e[2] ? ';box-shadow:0 0 6px ' + e[1] : '') : '']), SEL.ey | 0, 'Eyes');
    h += chips('mk', MARKS.map((m, i) => [i, m]), SEL.mk | 0, 'Markings');
  } else {
    h += chips('hn', HORNS.map((m, i) => [i, m]), SEL.hn | 0, 'Horns');
    h += chips('hc2', HORNC.map((c, i) => [i, c[0], 'border-color:' + c[1]]), SEL.hc2 | 0, 'Horn colour');
    if (look === 'beast' && race.id !== 'felinari') h += chips('bh', [[0, 'By bloodline'], [1, 'Wolf'], [2, 'Cat']], SEL.bh | 0, 'Head');
  }
  return h + '</div>';
}
{
  const rc = renderCreate;
  renderCreate = function () {
    rc();
    try {
      const pv = $('preview'); if (!pv || !pv.querySelector) return;
      for (const id of ['bodies', 'hairs', 'haircs']) { const e = pv.querySelector('#' + id); if (e && e.remove) e.remove(); }
      // preview first, then the appearance panel, then the skills
      const tags = pv.querySelector('p'), box = pv.querySelector('#cpvbox');
      if (box && tags && tags.insertAdjacentElement) tags.insertAdjacentElement('afterend', box);
      const anchor = box || tags, html = ccPanel();
      if (anchor && anchor.insertAdjacentHTML) anchor.insertAdjacentHTML('afterend', html); else pv.insertAdjacentHTML('beforeend', html);
      const prev = pv.onclick;
      pv.onclick = (e) => {
        const tb = e.target.closest && e.target.closest('[data-cct]'); if (tb) { CC.tab = tb.dataset.cct; renderCreate(); return; }
        const t = e.target.closest && e.target.closest('[data-cc]');
        if (t) { const [f, v] = t.dataset.cc.split(':'); SEL[f] = f === 'bk' ? v : +v; renderCreate(); return; }
        if (prev) prev.call(pv, e);
      };
    } catch (e) {}
  };
  const sg = startNewGame;
  startNewGame = function (o) {
    sg(o);
    try { if (o && !o.restore && !o.demo) { G.ext = G.ext || {}; G.ext.look = Object.assign(G.ext.look || {}, selLook()); if (G.P && G.P.ch && typeof refreshPlayer === 'function') { try { refreshPlayer(); } catch (e) {} } } } catch (e) {}
  };
  const rh = randomHero;
  randomHero = function () {
    rh(); const race = RACES[SEL.race]; SEL.ccRace = null; ccDefaults(race);
    const r = () => Math.random(), { pal, hp } = ccDefaults(race), rec = RACE_HAIR[race.id] || RACE_HAIR.human;
    SEL.bk = r() < 0.7 ? bodyList(RACE_LOOK[race.id] || 'human')[(r() * 4) | 0] || SEL.bk : BODY_KEYS[(r() * BODY_KEYS.length) | 0];
    SEL.ht = 1 + ((r() * 5) | 0); SEL.fr = 1 + ((r() * 3) | 0); SEL.sk = (r() * Math.min(pal.length, 6)) | 0; SEL.hk = rec[(r() * rec.length) | 0]; SEL.hx = (r() * Math.min(hp.length, 8)) | 0;
    SEL.bd = r() < 0.5 ? 0 : (r() * BEARDS.length) | 0; SEL.ey = r() < 0.6 ? 0 : 1 + ((r() * 9) | 0); SEL.mk = RFEAT[race.id] && RFEAT[race.id].mark ? SEL.mk : r() < 0.7 ? 0 : (r() * MARKS.length) | 0;
  };
  // the live 3D preview follows every choice
  const co = cpvOpts;
  cpvOpts = function () { const o = co(); lookApply(o, selLook(), RACES[SEL.race]); return o; };
  const cb = cpvBuild;
  let lastK = '';
  cpvBuild = function () { const k = JSON.stringify(selLook()); if (k !== lastK) { lastK = k; CPV.key = ''; } return cb.apply(this, arguments); };
}

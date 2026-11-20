// ---------- more weapons: every class gets three kinds of its own ----------
// kind: melee | ranged (costs 1 stamina) | spell (costs 1 mana) | throw (costs 1 stamina)
Object.assign(WPN, {
  greatsword: { n: 'Greatsword', cd: 0.85, mul: 1.7, reach: 4.1, kind: 'melee', kb: 4.2, arc: 0.0 },
  mace: { n: 'Mace', cd: 0.55, mul: 1.2, reach: 3.2, kind: 'melee', kb: 3.6, stun: 0.18 },
  scythe: { n: 'Scythe', cd: 0.75, mul: 1.35, reach: 4.5, kind: 'melee', kb: 2.6, arc: -0.35 },
  whip: { n: 'Whip', cd: 0.5, mul: 0.85, reach: 6.2, kind: 'melee', kb: 3, arc: 0.72 },
  claws: { n: 'Claws', cd: 0.24, mul: 0.55, reach: 2.8, kind: 'melee', kb: 0.9, crit: 0.08 },
  knives: { n: 'Throwing Knives', cd: 0.55, mul: 0.6, kind: 'ranged', speed: 44, count: 3, spread: 0.11, proj: 'knife' },
  crossbow: { n: 'Crossbow', cd: 1.1, mul: 1.9, kind: 'ranged', speed: 72, pierce: true, proj: 'bolt' },
  handcannon: { n: 'Hand Cannon', cd: 1.3, mul: 2.1, kind: 'ranged', speed: 52, aoe: 2.2, proj: 'ball' },
  wand: { n: 'Wand', cd: 0.32, mul: 0.55, kind: 'spell', speed: 44 },
  tome: { n: 'Tome', cd: 0.7, mul: 1.05, kind: 'spell', speed: 24, home: true },
  skull: { n: 'Skull', cd: 0.65, mul: 0.95, kind: 'spell', speed: 30, pierce: true },
  orb: { n: 'Orb', cd: 0.95, mul: 1.45, kind: 'spell', speed: 19, aoe: 3 },
  gauntlets: { n: 'Spell Gauntlets', cd: 0.45, mul: 0.9, kind: 'spell', speed: 34, count: 2, spread: 0.16, life: 0.5, kb: 3 },
  totem: { n: 'Totem', cd: 0.8, mul: 1.1, kind: 'spell', speed: 28, aoe: 2 },
  lute: { n: 'Lute', cd: 0.6, mul: 0.8, kind: 'spell', speed: 24, pierce: true, wide: true },
});
// how each is held (grip point along the weapon) and which animation family it borrows
Object.assign(WHOLD, {
  greatsword: { hy: 0.05, hy2: -0.18, len: 2.05, two: true }, mace: { hy: 0.05, hy2: 0.05, len: 1.0, two: false },
  scythe: { hy: 0.55, hy2: 0.12, len: 1.95, two: true }, whip: { hy: 0.05, hy2: 0.05, len: 1.4, two: false },
  claws: { hy: 0.0, hy2: 0.0, len: 0.7, two: false }, knives: { hy: 0.0, hy2: 0.0, len: 0.45, two: false },
  crossbow: { hy: 0.05, hy2: 0.45, len: 0.95, two: false }, handcannon: { hy: 0.0, hy2: 0.0, len: 0.85, two: false },
  wand: { hy: 0.02, hy2: 0.02, len: 0.65, two: false }, tome: { hy: 0.02, hy2: 0.02, len: 0.55, two: false },
  skull: { hy: 0.02, hy2: 0.02, len: 0.6, two: false }, orb: { hy: 0.02, hy2: 0.02, len: 0.55, two: false },
  gauntlets: { hy: 0.0, hy2: 0.0, len: 0.4, two: false }, totem: { hy: 0.6, hy2: 0.2, len: 1.75, two: true },
  lute: { hy: 0.75, hy2: 0.3, len: 1.2, two: false },
});
const WFAM = { greatsword: 'sword', mace: 'axe', scythe: 'hammer', whip: 'dagger', claws: 'dagger', knives: 'flask', crossbow: 'flask', handcannon: 'flask', wand: 'flask', tome: 'flask', skull: 'flask', orb: 'flask', gauntlets: 'flask', totem: 'staff', lute: 'flask' };
Object.assign(WVAR, {
  greatsword: [['Zweihänder', 1, '#cfd6de', 1], ['Flamberge', 1.05, '#dfe4ea', 1.04], ['Executioner’s Blade', 1.3, '#a8b0bc', 1.1], ['Bastard Sword', 0.85, '#d6dbe2', 0.95], ['Dragonslayer', 1.5, '#868e9a', 1.16], ['Moonblade', 1, '#c8d8f8', 1.05]],
  mace: [['Flanged Mace', 1, '#b9c0ca', 1], ['Morning Star', 1.1, '#aab2be', 1.05], ['Holy Scepter', 0.9, '#e8d48a', 1], ['Bone Club', 1.2, '#e2d8c0', 0.96], ['Crowned Mace', 1, '#d8c070', 1.06], ['Iron Knot', 1.3, '#8a929c', 1.1]],
  scythe: [['War Scythe', 1, '#c8ced6', 1], ['Reaper’s Crescent', 1.1, '#9aa2ae', 1.08], ['Grave Sickle', 0.85, '#d8d0b8', 0.95], ['Harvest Moon', 1, '#e8e0c0', 1.04], ['Widowmaker', 1.2, '#6a7280', 1.1], ['Soul Reaver', 1, '#b8a8e8', 1.07]],
  whip: [['Bullwhip', 1, '#cfd6de', 1], ['Chain Lash', 1.2, '#a8b0bc', 1.06], ['Thornwhip', 0.9, '#a8c890', 1], ['Scourge', 1.1, '#c8a8a8', 1.04], ['Serpent Coil', 1, '#9ad8a8', 1.03], ['Lion Tamer', 1.1, '#e0c890', 1.05]],
  claws: [['Tiger Claws', 1, '#dfe4ea', 1], ['Katars', 1.15, '#c4cad4', 1.06], ['Bone Talons', 0.95, '#e8e0cc', 0.97], ['Wyrm Claws', 1.2, '#a8b8a0', 1.08], ['Bagh Nakh', 0.85, '#d6dbe2', 0.96], ['Nightrakes', 1, '#b0a0d8', 1.05]],
  knives: [['Throwing Knives', 1, '#dfe4ea', 1], ['Kunai', 0.9, '#c4cad4', 1.02], ['Shuriken Belt', 1, '#d6dbe2', 0.98], ['Sliver Darts', 0.8, '#e8ecf2', 0.95], ['Fang Set', 1.1, '#e8e0cc', 1.04], ['Gutting Knives', 1.2, '#b8c0ca', 1.07]],
  crossbow: [['Light Crossbow', 0.9, '#cfd6de', 0.95], ['Arbalest', 1.3, '#a8b0bc', 1.1], ['Repeater', 1, '#d8c890', 1], ['Hand Crossbow', 0.75, '#e0e4ea', 0.9], ['Siege Bow', 1.5, '#8a929c', 1.15], ['Wyrmspitter', 1.1, '#b8d0a0', 1.06]],
  handcannon: [['Hand Cannon', 1, '#9aa2ae', 1], ['Blunderbuss', 1.3, '#c8a868', 1.08], ['Dragon Pistol', 1.1, '#b8786a', 1.05], ['Thunder Tube', 1.2, '#8a929c', 1.07], ['Brass Barker', 1, '#e0c070', 1.02], ['Storm Musket', 0.9, '#a8b8d8', 1.04]],
  wand: [['Wand', 1, '#e0c890', 1], ['Ashwood Wand', 0.9, '#c8a878', 0.97], ['Bone Wand', 1, '#e8e0cc', 1], ['Crystal Rod', 1.1, '#a8d8f0', 1.05], ['Wand of Whispers', 0.9, '#b8a8d8', 1.02], ['Starwand', 1, '#f0e8a8', 1.06]],
  tome: [['Spellbook', 1, '#d8b870', 1], ['Grimoire', 1.1, '#a87a5a', 1.05], ['Codex', 1.2, '#d8c890', 1.03], ['Book of Ash', 1, '#c88a6a', 1.04], ['Hymnal', 0.9, '#e8d8a8', 0.98], ['Necronomicon', 1.1, '#8a7a9a', 1.08]],
  skull: [['Ritual Skull', 1, '#d8ccb0', 1], ['Lich Skull', 1.1, '#c8c8d8', 1.06], ['Horned Skull', 1.2, '#c8b898', 1.04], ['Gilded Skull', 1, '#e8c870', 1.03], ['Wyrm Skull', 1.3, '#b8b0a0', 1.08], ['Weeping Skull', 0.9, '#d8d0d8', 0.98]],
  orb: [['Crystal Orb', 1, '#d8c070', 1], ['Seer’s Globe', 1.1, '#c8b898', 1.04], ['Storm Sphere', 1, '#a8b8d8', 1.05], ['Void Pearl', 0.9, '#8a7aa8', 1.03], ['Sunstone', 1.1, '#e8b860', 1.06], ['Frost Eye', 1, '#c8e0f0', 1.02]],
  gauntlets: [['Spell Gauntlets', 1, '#b9c0ca', 1], ['Runefists', 1.1, '#a8b0bc', 1.05], ['Ember Grips', 1, '#c88a6a', 1.04], ['Stormhands', 1.05, '#a8b8d8', 1.04], ['Gravel Fists', 1.2, '#9a9080', 1.06], ['Gilded Palms', 1, '#e0c070', 1.02]],
  totem: [['Spirit Totem', 1, '#c8a878', 1], ['Thunderbird Pole', 1.1, '#b8a888', 1.05], ['Ancestor Post', 1.2, '#a88a68', 1.04], ['Bear Totem', 1.3, '#8a6a4a', 1.07], ['Raven Totem', 0.9, '#6a6a7a', 1], ['Salmon Totem', 1, '#c88a7a', 1.03]],
  lute: [['Lute', 1, '#d8b870', 1], ['Lyre', 0.9, '#e0c890', 0.98], ['Warharp', 1.2, '#c8a868', 1.06], ['Mandolin', 0.9, '#d8a878', 1], ['Skald’s Lute', 1.1, '#b89868', 1.04], ['Siren’s Cithara', 1, '#a8d8e0', 1.06]],
});
// three weapon kinds per class: its signature first
const CLASS_WPN = {
  Warrior: ['sword', 'greatsword', 'mace'], Knight: ['sword', 'mace', 'spear'], Barbarian: ['axe', 'greatsword', 'hammer'], Duelist: ['sword', 'dagger', 'whip'],
  Ronin: ['sword', 'spear', 'knives'], Rogue: ['dagger', 'claws', 'knives'], Ranger: ['bow', 'knives', 'spear'], Archer: ['bow', 'crossbow', 'knives'],
  Monk: ['fists', 'claws', 'gauntlets'], Bouncer: ['fists', 'mace', 'gauntlets'], Mage: ['staff', 'wand', 'tome'], Pyromancer: ['staff', 'wand', 'gauntlets'],
  Cryomancer: ['staff', 'wand', 'orb'], Stormcaller: ['staff', 'gauntlets', 'orb'], Necromancer: ['staff', 'skull', 'scythe'], Warlock: ['staff', 'skull', 'tome'],
  Cleric: ['staff', 'mace', 'tome'], Paladin: ['hammer', 'mace', 'greatsword'], Druid: ['staff', 'claws', 'totem'], Shaman: ['staff', 'totem', 'orb'],
  Bard: ['dagger', 'lute', 'whip'], Alchemist: ['flask', 'wand', 'knives'], Artificer: ['flask', 'crossbow', 'handcannon'], Hunter: ['bow', 'spear', 'claws'],
  Gladiator: ['spear', 'whip', 'mace'], Reaver: ['axe', 'scythe', 'greatsword'], Sentinel: ['hammer', 'mace', 'spear'], Spellblade: ['sword', 'wand', 'gauntlets'],
  Witch: ['staff', 'skull', 'wand'], Dragoon: ['spear', 'greatsword', 'crossbow'], Corsair: ['sword', 'handcannon', 'knives'], Trickster: ['dagger', 'knives', 'wand'],
  Inquisitor: ['sword', 'crossbow', 'tome'], Geomancer: ['staff', 'gauntlets', 'totem'], Chronomancer: ['staff', 'orb', 'tome'],
};
function wtypes(cls) { return (cls && CLASS_WPN[cls.n]) || [cls ? cls.weapon : 'sword']; }
// the weapon a character actually fights with: the one in hand, or for companions without one, a kind picked by their nature
function wtype(ch) {
  if (!ch || !ch.cls) return 'sword';
  const w = ch.weapon, list = wtypes(ch.cls);
  if (w && w.type && WPN[w.type] && list.includes(w.type)) return w.type;
  if (ch.wt && list.includes(ch.wt)) return ch.wt;
  if (ch.comp && ch.comp.seed) return list[hashStr(ch.comp.seed + '|wt') % list.length];
  return ch.cls.weapon;
}
function pickWType(rng, cls) { const l = wtypes(cls), r = rng.next(); return r < 0.5 ? l[0] : r < 0.75 ? l[1 % l.length] : l[2 % l.length]; }
// ----- models: lists of parts [slot, geo, x, y, z, sx, sy, sz, colour, rx, ry, rz]; slot 'glow' shines, 'glass' is see-through -----
function rotP(x, y, a) { return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }
const WMODEL = {
  greatsword(c) {
    const P = [];
    P.push(['cloth', 'cyl8', 0, 0.02, 0, 0.075, 0.5, 0.075, c.leather]);
    for (let i = 0; i < 5; i++) P.push(['metal', 'cyl8', 0, -0.19 + i * 0.1, 0, 0.088, 0.024, 0.088, c.gold]);
    P.push(['metal', 'sph', 0, -0.3, 0, 0.17, 0.15, 0.17, c.gold], ['glow', 'sph', 0, -0.3, -0.075, 0.06, 0.06, 0.03, c.gem]);
    P.push(['metal', 'box', 0, 0.32, 0, 0.74, 0.08, 0.12, c.steel], ['metal', 'sph', 0, 0.32, 0, 0.17, 0.17, 0.15, c.gold], ['glow', 'sph', 0, 0.32, -0.07, 0.06, 0.06, 0.03, c.gem]);
    P.push(['metal', 'cone4', -0.42, 0.37, 0, 0.09, 0.2, 0.08, c.gold, 0, 0, 0.9], ['metal', 'cone4', 0.42, 0.37, 0, 0.09, 0.2, 0.08, c.gold, 0, 0, -0.9]);
    P.push(['metal', 'box', 0, 0.46, 0, 0.17, 0.2, 0.05, c.dsteel]);
    P.push(['metal', 'cone4', -0.12, 0.6, 0, 0.07, 0.14, 0.04, c.steel, 0, 0, 2.2], ['metal', 'cone4', 0.12, 0.6, 0, 0.07, 0.14, 0.04, c.steel, 0, 0, -2.2]);
    P.push(['metal', 'box', 0, 1.22, 0, 0.23, 1.38, 0.045, c.metal]);
    P.push(['metal', 'cone4', 0, 2.06, 0, 0.23, 0.32, 0.045, c.metal, 0, Math.PI / 4, 0]);
    P.push(['metal', 'box', 0, 1.12, 0.024, 0.05, 1.12, 0.012, c.dsteel], ['metal', 'box', 0, 1.12, -0.024, 0.05, 1.12, 0.012, c.dsteel]);
    P.push(['metal', 'box', -0.11, 1.22, 0, 0.014, 1.32, 0.05, '#f1f5f9'], ['metal', 'box', 0.11, 1.22, 0, 0.014, 1.32, 0.05, '#f1f5f9']);
    return P;
  },
  mace(c) {
    const P = [['cloth', 'cyl8', 0, 0.22, 0, 0.07, 0.62, 0.07, c.wood], ['cloth', 'cyl8', 0, 0.02, 0, 0.085, 0.3, 0.085, c.leather]];
    for (let i = 0; i < 3; i++) P.push(['metal', 'cyl8', 0, -0.08 + i * 0.1, 0, 0.095, 0.022, 0.095, c.gold]);
    P.push(['metal', 'cone4', 0, -0.2, 0, 0.12, 0.14, 0.12, c.gold, Math.PI, 0, 0], ['metal', 'cyl8', 0, 0.53, 0, 0.14, 0.06, 0.14, c.gold]);
    P.push(['metal', 'sph2', 0, 0.74, 0, 0.27, 0.3, 0.27, c.steel]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; P.push(['metal', 'box', Math.cos(a) * 0.15, 0.74, Math.sin(a) * 0.15, 0.15, 0.34, 0.032, c.metal, 0, -a, 0]); P.push(['metal', 'cone4', Math.cos(a) * 0.15, 0.93, Math.sin(a) * 0.15, 0.05, 0.08, 0.03, c.metal, 0, -a, 0]); P.push(['metal', 'cone4', Math.cos(a) * 0.15, 0.55, Math.sin(a) * 0.15, 0.05, 0.08, 0.03, c.metal, Math.PI, -a, 0]); }
    P.push(['metal', 'cyl8', 0, 0.9, 0, 0.17, 0.04, 0.17, c.gold], ['metal', 'cone4', 0, 1.0, 0, 0.1, 0.22, 0.1, c.metal], ['glow', 'sph', 0, 0.74, -0.15, 0.05, 0.05, 0.03, c.gem]);
    return P;
  },
  scythe(c) {
    const P = [['cloth', 'cyl8', 0, 0.75, 0, 0.06, 1.95, 0.06, c.dwood], ['metal', 'cone4', 0, -0.27, 0, 0.08, 0.16, 0.08, c.gold, Math.PI, 0, 0]];
    P.push(['cloth', 'cyl8', 0, 0.02, 0, 0.075, 0.26, 0.075, c.leather], ['cloth', 'cyl8', 0, 0.95, 0, 0.072, 0.2, 0.072, c.leather]);
    P.push(['cloth', 'cyl8', 0.12, 0.95, 0, 0.045, 0.24, 0.045, c.dwood, 0, 0, Math.PI / 2]);
    P.push(['metal', 'box', 0, 1.72, 0, 0.11, 0.18, 0.11, c.gold], ['metal', 'sph', 0, 1.62, -0.06, 0.1, 0.1, 0.08, '#e8e0cc']);
    let px = 0, py = 1.74; const N = 9;
    for (let i = 1; i <= N; i++) {
      const t = i / N, x = -1.0 * t, y = 1.74 + 0.22 * Math.sin(Math.PI * t * 0.85) - 0.42 * t * t;
      const mx = (px + x) / 2, my = (py + y) / 2, L = Math.hypot(x - px, y - py) + 0.02, a = Math.atan2(y - py, x - px), w = 0.2 * (1 - t * 0.85) + 0.02;
      P.push(['metal', 'box', mx, my, 0, L, w, 0.03, c.metal, 0, 0, a]);
      const ex = mx + Math.sin(a) * w * 0.5, ey = my - Math.cos(a) * w * 0.5;
      P.push(['metal', 'box', ex, ey, 0, L, 0.025, 0.036, '#f1f5f9', 0, 0, a]);
      px = x; py = y;
    }
    P.push(['metal', 'cone4', px - 0.04, py - 0.04, 0, 0.04, 0.14, 0.03, c.metal, 0, 0, 2.3]);
    return P;
  },
  whip(c) {
    const P = [['cloth', 'cyl8', 0, 0.05, 0, 0.085, 0.36, 0.085, c.leather], ['metal', 'sph', 0, -0.15, 0, 0.12, 0.12, 0.12, c.gold], ['metal', 'cyl8', 0, 0.25, 0, 0.1, 0.04, 0.1, c.gold]];
    for (let i = 0; i < 3; i++) P.push(['metal', 'cyl8', 0, -0.06 + i * 0.1, 0, 0.095, 0.018, 0.095, c.gold]);
    let x = 0, y = 0.27, a = 0; const N = 16;
    for (let i = 0; i < N; i++) {
      a = 0.06 * i + Math.sin(i * 0.55) * 0.35; const L = 0.11, nx = x + Math.sin(a) * L, ny = y + Math.cos(a) * L, th = 0.055 - i * 0.0027;
      P.push(['cloth', 'cyl8', (x + nx) / 2, (y + ny) / 2, 0, th, L + 0.02, th, i % 2 ? c.leather : c.dleather, 0, 0, -a]);
      x = nx; y = ny;
    }
    P.push(['cloth', 'cone3', x + Math.sin(a) * 0.06, y + Math.cos(a) * 0.06, 0, 0.05, 0.14, 0.02, '#e8e0c8', 0, 0, -a]);
    return P;
  },
  claws(c) {
    const P = [['cloth', 'box', 0, -0.12, 0, 0.21, 0.32, 0.17, c.leather], ['metal', 'box', 0, -0.02, 0, 0.23, 0.04, 0.19, c.gold], ['metal', 'box', 0, -0.22, 0, 0.23, 0.04, 0.19, c.gold]];
    P.push(['metal', 'box', 0, 0.1, 0, 0.25, 0.09, 0.13, c.steel], ['glow', 'sph', 0, 0.1, -0.07, 0.05, 0.05, 0.02, c.gem]);
    for (const x of [-0.08, 0, 0.08]) {
      P.push(['metal', 'box', x, 0.3, 0, 0.038, 0.32, 0.014, c.metal, 0, 0, -0.06]);
      P.push(['metal', 'cone4', x - 0.035, 0.58, 0, 0.038, 0.3, 0.014, c.metal, 0, Math.PI / 4, 0.22]);
      P.push(['metal', 'box', x + 0.016, 0.32, 0, 0.008, 0.3, 0.018, '#f1f5f9', 0, 0, -0.06]);
    }
    return P;
  },
  knives(c) {
    const P = [];
    for (const a of [-0.38, 0, 0.38]) {
      const k = (x, y) => rotP(x, y, a);
      let [x, y] = k(0, 0.02); P.push(['cloth', 'cyl8', x, y, 0, 0.045, 0.16, 0.045, c.leather, 0, 0, a]);
      [x, y] = k(0, -0.08); P.push(['metal', 'cyl8', x, y, 0, 0.06, 0.012, 0.06, c.gold, Math.PI / 2, 0, a]);
      [x, y] = k(0, 0.11); P.push(['metal', 'box', x, y, 0, 0.11, 0.025, 0.04, c.gold, 0, 0, a]);
      [x, y] = k(0, 0.24); P.push(['metal', 'box', x, y, 0, 0.05, 0.22, 0.014, c.metal, 0, 0, a]);
      [x, y] = k(0, 0.4); P.push(['metal', 'cone4', x, y, 0, 0.05, 0.12, 0.014, c.metal, 0, Math.PI / 4, a]);
    }
    return P;
  },
  crossbow(c) {
    const P = [['cloth', 'box', 0, 0.28, 0, 0.11, 0.86, 0.1, c.wood], ['cloth', 'box', 0, -0.22, 0.02, 0.13, 0.24, 0.15, c.dwood], ['metal', 'box', 0, 0.42, -0.055, 0.04, 0.6, 0.02, c.dsteel]];
    P.push(['metal', 'box', 0, 0.08, 0.085, 0.03, 0.12, 0.05, c.steel], ['metal', 'box', 0, 0.68, 0, 0.14, 0.06, 0.12, c.gold]);
    for (const s of [-1, 1]) {
      P.push(['metal', 'box', s * 0.25, 0.64, 0, 0.44, 0.055, 0.05, c.steel, 0, 0, s * -0.16]);
      P.push(['metal', 'sph', s * 0.47, 0.6, 0, 0.06, 0.06, 0.06, c.gold]);
      const sx = s * 0.47, sy = 0.6, nx = 0, ny = 0.36, L = Math.hypot(sx - nx, sy - ny);
      P.push(['cloth', 'box', (sx + nx) / 2, (sy + ny) / 2, -0.03, 0.012, L, 0.012, '#e6dfc6', 0, 0, Math.atan2(sx - nx, ny - sy) + Math.PI]);
    }
    P.push(['cloth', 'cyl8', 0, 0.62, -0.08, 0.025, 0.56, 0.025, '#d8c9a0'], ['metal', 'cone4', 0, 0.94, -0.08, 0.06, 0.12, 0.06, c.metal]);
    P.push(['cloth', 'box', 0, 0.38, -0.08, 0.1, 0.07, 0.008, '#c43a3a'], ['metal', 'box', 0, 0.78, 0, 0.18, 0.03, 0.03, c.steel]);
    return P;
  },
  handcannon(c) {
    const P = [['cloth', 'box', 0, -0.1, 0.06, 0.1, 0.32, 0.11, c.dwood, 0.55, 0, 0], ['metal', 'sph', 0, -0.24, 0.15, 0.12, 0.1, 0.13, c.gold]];
    P.push(['cloth', 'box', 0, 0.3, 0.07, 0.1, 0.58, 0.06, c.wood]);
    P.push(['metal', 'cyl8', 0, 0.4, 0, 0.13, 0.74, 0.13, c.dsteel], ['metal', 'cyl8', 0, 0.8, 0, 0.19, 0.09, 0.19, c.steel], ['metal', 'cone', 0, 0.87, 0, 0.22, 0.08, 0.22, c.steel, Math.PI, 0, 0]);
    P.push(['metal', 'cyl8', 0, 0.86, 0, 0.11, 0.1, 0.11, '#141414']);
    for (const y of [0.12, 0.42, 0.68]) P.push(['metal', 'cyl8', 0, y, 0, 0.155, 0.04, 0.155, c.gold]);
    P.push(['metal', 'box', 0, 0.06, -0.08, 0.05, 0.1, 0.06, c.gold, -0.4, 0, 0], ['metal', 'box', 0, 0.0, 0.12, 0.03, 0.1, 0.04, c.steel]);
    P.push(['glow', 'sph', 0, 0.1, -0.12, 0.035, 0.035, 0.035, '#ffb040']);
    return P;
  },
  wand(c) {
    const P = [['cloth', 'cyl8', 0, 0.0, 0, 0.055, 0.24, 0.055, c.dwood], ['metal', 'cyl8', 0, 0.12, 0, 0.07, 0.03, 0.07, c.gold], ['metal', 'cyl8', 0, -0.12, 0, 0.07, 0.03, 0.07, c.gold], ['glow', 'sph', 0, -0.16, 0, 0.06, 0.06, 0.06, c.gem]];
    P.push(['cloth', 'cone', 0, 0.36, 0, 0.06, 0.48, 0.06, c.wood]);
    for (let i = 0; i < 7; i++) { const a = i * 1.5, y = 0.15 + i * 0.055, r = 0.032 - i * 0.003; P.push(['metal', 'sph', Math.cos(a) * r, y, Math.sin(a) * r, 0.022, 0.022, 0.022, c.gold]); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; P.push(['metal', 'cone3', Math.cos(a) * 0.04, 0.6, Math.sin(a) * 0.04, 0.025, 0.12, 0.025, c.gold, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]); }
    P.push(['glow', 'ico', 0, 0.64, 0, 0.1, 0.13, 0.1, c.gem]);
    return P;
  },
  tome(c) {
    const P = [['cloth', 'box', 0, 0.27, 0, 0.42, 0.52, 0.11, c.cover], ['cloth', 'box', 0.015, 0.27, 0, 0.385, 0.48, 0.085, '#ece2c6'], ['cloth', 'box', -0.215, 0.27, 0, 0.055, 0.52, 0.12, shade(c.cover, 0.6)]];
    for (const [x, y] of [[-0.19, 0.04], [0.19, 0.04], [-0.19, 0.5], [0.19, 0.5]]) for (const z of [-0.058, 0.058]) P.push(['metal', 'box', x, y, z, 0.07, 0.07, 0.008, c.gold]);
    P.push(['metal', 'box', 0.215, 0.27, 0, 0.05, 0.1, 0.125, c.gold], ['metal', 'cyl8', 0, 0.27, -0.058, 0.2, 0.008, 0.2, c.gold, Math.PI / 2, 0, 0]);
    P.push(['glow', 'box', 0, 0.27, -0.064, 0.12, 0.12, 0.006, c.gem, 0, 0, Math.PI / 4], ['glow', 'box', 0, 0.27, -0.065, 0.05, 0.2, 0.004, c.gem]);
    P.push(['cloth', 'box', 0.05, -0.04, 0, 0.03, 0.18, 0.006, '#c43a3a'], ['cloth', 'box', 0.1, -0.02, 0, 0.03, 0.14, 0.006, '#e8c070']);
    return P;
  },
  skull(c) {
    const bone = c.bone;
    const P = [['cloth', 'cyl8', 0, 0.0, 0, 0.06, 0.3, 0.06, bone], ['cloth', 'cyl8', 0, 0.02, 0, 0.068, 0.12, 0.068, c.leather], ['metal', 'cyl8', 0, 0.15, 0, 0.09, 0.03, 0.09, c.gold]];
    P.push(['cloth', 'sph', 0, 0.2, 0, 0.11, 0.05, 0.11, bone], ['cloth', 'sph', 0, 0.25, 0, 0.13, 0.05, 0.13, bone]);
    P.push(['cloth', 'sph2', 0, 0.44, 0, 0.3, 0.28, 0.33, bone], ['cloth', 'box', 0, 0.31, -0.06, 0.2, 0.08, 0.16, bone], ['cloth', 'box', 0, 0.355, -0.13, 0.17, 0.04, 0.05, shade(bone, 0.9)]);
    for (let i = 0; i < 6; i++) P.push(['cloth', 'box', -0.065 + i * 0.026, 0.33, -0.142, 0.018, 0.035, 0.012, '#f2ecdc']);
    P.push(['cloth', 'sph', -0.068, 0.44, -0.135, 0.09, 0.085, 0.05, '#1a1416'], ['cloth', 'sph', 0.068, 0.44, -0.135, 0.09, 0.085, 0.05, '#1a1416']);
    P.push(['glow', 'sph', -0.068, 0.44, -0.15, 0.045, 0.045, 0.03, c.gem], ['glow', 'sph', 0.068, 0.44, -0.15, 0.045, 0.045, 0.03, c.gem], ['cloth', 'cone3', 0, 0.385, -0.16, 0.04, 0.05, 0.02, '#1a1416', Math.PI, 0, 0]);
    for (const s of [-1, 1]) { P.push(['cloth', 'cone', s * 0.15, 0.55, 0.02, 0.06, 0.2, 0.06, '#3a3030', 0.3, 0, -s * 0.85]); P.push(['cloth', 'cone', s * 0.24, 0.66, 0.06, 0.04, 0.14, 0.04, '#2a2424', 0.5, 0, -s * 0.2]); }
    P.push(['metal', 'box', 0, 0.58, -0.02, 0.18, 0.03, 0.2, c.gold], ['glow', 'sph', 0, 0.6, -0.12, 0.04, 0.04, 0.03, c.gem]);
    return P;
  },
  orb(c) {
    const P = [['cloth', 'cyl8', 0, 0.0, 0, 0.06, 0.32, 0.06, c.dwood], ['metal', 'cyl8', 0, -0.17, 0, 0.08, 0.05, 0.08, c.gold], ['metal', 'cyl8', 0, 0.1, 0, 0.075, 0.025, 0.075, c.gold]];
    P.push(['metal', 'cyl8', 0, 0.18, 0, 0.16, 0.05, 0.16, c.gold], ['metal', 'cone4', 0, 0.14, 0, 0.12, 0.08, 0.12, c.gold, Math.PI, 0, 0]);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; P.push(['metal', 'cone4', Math.cos(a) * 0.13, 0.32, Math.sin(a) * 0.13, 0.045, 0.3, 0.045, c.gold, Math.sin(a) * -0.35, 0, Math.cos(a) * 0.35]); }
    P.push(['glow', 'ico', 0, 0.38, 0, 0.17, 0.17, 0.17, c.gem], ['glass', 'sph2', 0, 0.38, 0, 0.29, 0.29, 0.29, c.gem]);
    return P;
  },
  gauntlets(c) {
    const P = [['metal', 'cyl8', 0, -0.06, 0, 0.21, 0.22, 0.2, c.steel], ['metal', 'cyl8', 0, 0.045, 0, 0.225, 0.03, 0.215, c.gold], ['metal', 'cyl8', 0, -0.17, 0, 0.225, 0.03, 0.215, c.gold]];
    P.push(['metal', 'box', 0, 0.15, 0, 0.21, 0.18, 0.12, c.metal], ['metal', 'box', 0, 0.23, -0.01, 0.22, 0.05, 0.13, c.steel]);
    for (let i = 0; i < 4; i++) { const x = -0.075 + i * 0.05; P.push(['metal', 'box', x, 0.3, -0.015, 0.042, 0.1, 0.05, c.metal, -0.35, 0, 0]); P.push(['metal', 'box', x, 0.36, -0.05, 0.04, 0.07, 0.045, c.steel, -0.9, 0, 0]); P.push(['metal', 'cone4', x, 0.255, -0.07, 0.03, 0.06, 0.03, c.gold, -Math.PI / 2, 0, 0]); }
    P.push(['metal', 'box', -0.13, 0.17, -0.02, 0.05, 0.13, 0.05, c.metal, 0, 0, 0.5]);
    P.push(['glow', 'box', 0, 0.15, 0.065, 0.075, 0.075, 0.012, c.gem, 0, 0, Math.PI / 4], ['glow', 'box', 0, -0.06, 0.104, 0.15, 0.018, 0.01, c.gem], ['glow', 'box', 0, -0.11, 0.104, 0.1, 0.018, 0.01, c.gem]);
    P.push(['glow', 'sph', -0.05, 0.47, -0.05, 0.045, 0.045, 0.045, c.gem], ['glow', 'sph', 0.06, 0.5, -0.03, 0.035, 0.035, 0.035, c.gem]);
    return P;
  },
  totem(c) {
    const P = [['cloth', 'cyl8', 0, 0.6, 0, 0.085, 1.6, 0.085, c.wood], ['cloth', 'cone4', 0, -0.26, 0, 0.1, 0.16, 0.1, c.dwood, Math.PI, 0, 0], ['cloth', 'cyl8', 0, 0.05, 0, 0.1, 0.28, 0.1, c.leather]];
    P.push(['cloth', 'box', 0, 1.06, 0, 0.24, 0.26, 0.22, '#8a5a3a'], ['cloth', 'box', 0, 1.2, -0.03, 0.26, 0.04, 0.26, '#3a2a1a'], ['cloth', 'cone4', 0, 1.02, -0.14, 0.06, 0.1, 0.08, '#6a3a2a', -Math.PI / 2, 0, 0]);
    P.push(['glow', 'box', -0.06, 1.1, -0.115, 0.05, 0.03, 0.01, c.gem], ['glow', 'box', 0.06, 1.1, -0.115, 0.05, 0.03, 0.01, c.gem], ['cloth', 'box', 0, 0.97, -0.112, 0.12, 0.025, 0.01, '#e8e0d0']);
    P.push(['cloth', 'box', 0, 1.36, 0, 0.2, 0.22, 0.2, '#3a6a5a'], ['cloth', 'box', -0.05, 1.39, -0.105, 0.04, 0.04, 0.01, '#e8e0d0'], ['cloth', 'box', 0.05, 1.39, -0.105, 0.04, 0.04, 0.01, '#e8e0d0']);
    P.push(['cloth', 'cone4', 0, 1.3, -0.15, 0.07, 0.14, 0.07, '#d8a040', -Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) { P.push(['cloth', 'box', s * 0.27, 1.54, 0, 0.38, 0.13, 0.03, '#a83030', 0, 0, s * 0.3]); P.push(['cloth', 'box', s * 0.32, 1.5, -0.01, 0.3, 0.06, 0.035, '#e8e0d0', 0, 0, s * 0.3]); }
    P.push(['cloth', 'box', 0, 1.56, 0, 0.16, 0.2, 0.16, '#2a2a2a'], ['cloth', 'cone4', 0, 1.53, -0.12, 0.05, 0.12, 0.05, '#d8a040', -Math.PI / 2, 0, 0], ['glow', 'sph', -0.04, 1.6, -0.08, 0.03, 0.03, 0.02, c.gem], ['glow', 'sph', 0.04, 1.6, -0.08, 0.03, 0.03, 0.02, c.gem]);
    P.push(['metal', 'cyl8', 0, 0.86, 0, 0.12, 0.03, 0.12, c.gold]);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; P.push(['cloth', 'cone3', Math.cos(a) * 0.1, 0.72, Math.sin(a) * 0.1, 0.045, 0.24, 0.02, i % 2 ? '#c43a3a' : '#e8e0d0', Math.PI, 0, 0]); }
    return P;
  },
  lute(c) {
    const P = [['cloth', 'sph2', 0, 0.34, 0.02, 0.44, 0.52, 0.2, c.wood], ['cloth', 'sph2', 0, 0.34, 0.05, 0.42, 0.5, 0.16, c.dwood], ['cloth', 'cyl8', 0, 0.4, -0.085, 0.13, 0.01, 0.13, '#1e140c', Math.PI / 2, 0, 0]];
    P.push(['metal', 'cyl8', 0, 0.4, -0.083, 0.16, 0.006, 0.16, c.gold, Math.PI / 2, 0, 0], ['cloth', 'box', 0, 0.18, -0.085, 0.16, 0.03, 0.025, c.dwood]);
    P.push(['cloth', 'box', 0, 0.84, -0.02, 0.075, 0.5, 0.045, c.dwood], ['cloth', 'box', 0, 0.84, -0.045, 0.07, 0.5, 0.008, '#2a1a10']);
    P.push(['cloth', 'box', 0, 1.13, 0.0, 0.085, 0.17, 0.05, c.dwood, 0.45, 0, 0]);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) P.push(['metal', 'cyl8', s * 0.06, 1.08 + i * 0.05, 0.02 + i * 0.02, 0.02, 0.05, 0.02, c.gold, 0, 0, Math.PI / 2]);
    for (let i = 0; i < 4; i++) P.push(['metal', 'box', -0.021 + i * 0.014, 0.62, -0.06, 0.005, 0.9, 0.005, '#efe6cc']);
    for (let i = 0; i < 5; i++) P.push(['metal', 'box', 0, 0.66 + i * 0.07, -0.05, 0.075, 0.006, 0.006, c.gold]);
    return P;
  },
};
function wmodelColors(glow) {
  return { metal: '#cfd6de', steel: '#8d98a4', dsteel: '#5e6874', wood: '#7a5636', dwood: '#4c3322', gold: '#c9a24a', leather: '#4a3326', dleather: '#2e2018', gem: glow || '#9ad8ff', bone: '#ddd2b6', cover: '#6a2228' };
}
{
  const wm = weaponMesh;
  weaponMesh = function (type, mats, glow, vr) {
    const mk = WMODEL[type]; if (!mk) return wm(type, mats, glow, vr);
    const w = new THREE.Group(), kit = newKit(mats || []), p = Parts(kit), col = wmodelColors(glow);
    const ud = w.userData = { type, hold: WHOLD[type] || null, glows: [] };
    if (type === 'tome' && vr && vr[2]) col.cover = shade(vr[2], 0.55);
    for (const q of mk(col)) {
      const [slot, g, x, y, z, sx, sy, sz, c, rx, ry, rz] = q;
      if (slot === 'glow' || slot === 'glass') {
        const m = mkMesh(GEO[g], c, sx, sy, sz, x, y, z, null, slot === 'glow' ? c : null); m.rotation.set(rx || 0, ry || 0, rz || 0);
        if (slot === 'glass') { m.material.transparent = true; m.material.opacity = 0.28; m.material.depthWrite = false; } else ud.glows.push(m);
        w.add(m);
      } else p.add(slot, GEO[g], x, y, z, sx, sy, sz, c, rx, ry, rz);
    }
    p.into(w);
    if (vr) {
      if (vr[1] && vr[1] !== 1) { const k = vr[1] > 1 ? 1 + (vr[1] - 1) * 0.6 : vr[1]; w.scale.x *= k; w.scale.z *= k; }
      if (vr[2] && kit.sm.metal && kit.sm.metal.color && kit.sm.metal.color.setHex) { const a = hexInt(vr[2]), b = vr[4] ? hexInt(vr[4]) : a, t = vr[4] ? 0.32 : 0; const ch = (sh) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t); kit.sm.metal.color.setHex((ch(16) << 16) | (ch(8) << 8) | ch(0)); }
      if (vr[4] && vr[5]) weaponOrnament(w, type, vr[4], vr[5]);
    }
    return w;
  };
}

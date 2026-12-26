// English plurals for generated names: the head noun takes the plural ('Phantasms of the Gloom', 'Velvet Dark Masses', 'Rift Wolves')
function engPlural(n) {
  const m = /^(.*?)( of .*| in .*)?$/.exec(String(n)), head = m[1], tail = m[2] || '';
  const w = head.split(' '), last = w.pop(), L = last.toLowerCase();
  const IRR = { wolf: 'wolves', elf: 'elves', thief: 'thieves', man: 'men', woman: 'women', child: 'children', mouse: 'mice', foot: 'feet', tooth: 'teeth', ox: 'oxen', sheep: 'sheep', deer: 'deer', fish: 'fish', swine: 'swine', moose: 'moose', leaf: 'leaves', wife: 'wives', knife: 'knives', calf: 'calves', half: 'halves', self: 'selves', dwarf: 'dwarves', lich: 'liches', fungus: 'fungi', cactus: 'cacti', larva: 'larvae', golem: 'golems' };
  let pl;
  if (IRR[L]) pl = IRR[L].charAt(0) === L.charAt(0) && last[0] !== last[0].toLowerCase() ? IRR[L][0].toUpperCase() + IRR[L].slice(1) : IRR[L];
  else if (/(s|x|z|ch|sh)$/i.test(last)) pl = last + 'es';
  else if (/[^aeiou]y$/i.test(last)) pl = last.slice(0, -1) + 'ies';
  else pl = last + 's';
  return w.concat([pl]).join(' ') + tail;
}
// ---------- procedural skills ----------
const SHAPES = {
  strike: { n: list('Cleave,Slash,Rend,Strike,Reaping Blow,Cut'), cd: 4, pw: 1.9, d: 'a sweeping blow in front of you' },
  lunge: { n: list('Lunge,Charge,Rush,Impale,Pounce'), cd: 6, pw: 1.7, d: 'a dashing strike that carries you forward' },
  whirl: { n: list('Whirl,Cyclone,Maelstrom,Sweep,Spiral'), cd: 8, pw: 1.5, d: 'a spinning attack that hits everything around you' },
  slam: { n: list('Slam,Quake,Crater,Stomp,Breaker'), cd: 9, pw: 2.4, d: 'a crushing blow that bursts out ahead of you' },
  nova: { n: list('Nova,Pulse,Burst,Shockwave,Halo'), cd: 10, pw: 1.6, d: 'a burst of power all around you' },
  bolt: { n: list('Bolt,Lance,Dart,Shard,Spear,Shot'), cd: 3.5, pw: 2, d: 'a swift projectile' },
  volley: { n: list('Volley,Barrage,Spray,Hail,Salvo'), cd: 8, pw: 0.75, d: 'a fan of projectiles' },
  orb: { n: list('Orb,Sphere,Comet,Bomb,Meteor'), cd: 9, pw: 2.4, d: 'a slow orb that detonates on impact' },
  chain: { n: list('Chain,Arc,Web,Tendrils,Conduit'), cd: 7, pw: 1.25, d: 'energy that leaps between foes' },
  zone: { n: list('Pyre,Field,Miasma,Sanctum,Tempest,Garden'), cd: 12, pw: 0.38, d: 'a lingering field that punishes anything inside' },
  ward: { n: list('Ward,Aegis,Bulwark,Veil,Carapace'), cd: 16, pw: 1, d: 'a protective barrier around you and your allies' },
  heal: { n: list('Mending,Renewal,Prayer,Bloom,Respite'), cd: 14, pw: 1, d: 'a surge of restoring power for you and your allies' },
  frenzy: { n: list('Frenzy,Fury,Warcry,Crescendo,Rally'), cd: 20, pw: 1, d: 'a rush of speed and strength for the party' },
  summon: { n: list('Calling,Summons,Conjuring,Pact,Awakening'), cd: 22, pw: 1, d: 'allied creatures bound to fight at your side' },
  blink: { n: list('Step,Blink,Phase,Veilstep,Rift'), cd: 8, pw: 1.3, d: 'a teleport that ends in a burst of damage' },
  wall: { n: list('Rampart,Barricade,Thornhedge,Ice Wall,Stone Wall,Pillars,Bastion'), cd: 15, pw: 0.6, d: 'a wall of the elements that rises ahead of you, shoving foes aside and blocking their path' },
  hazard: { n: list('Spike Field,Caltrops,Cinder Bed,Briar Patch,Mire,Fissure Line'), cd: 13, pw: 0.45, d: 'a line of hazards laid across the ground that wound and slow everything crossing it' },
  quake: { n: list('Earthrend,Ravine,Upheaval,Faultline,Cleft'), cd: 16, pw: 2.0, d: 'tears the ground open ahead of you, stunning foes in the fissure and leaving rock pillars in its wake' },
};
const TERRAIN = ['wall', 'hazard', 'quake'];
const DMG_SHAPES = new Set(['hazard', 'quake', 'strike', 'lunge', 'whirl', 'slam', 'nova', 'bolt', 'volley', 'orb', 'chain', 'zone', 'blink']);
const ULT_SHAPES = ['slam', 'nova', 'orb', 'whirl', 'summon', 'zone', 'volley', 'frenzy', 'chain'];
const MODS = {
  pierce: { t: 'pierces through enemies', only: ['bolt', 'volley', 'orb'] },
  slow: { t: 'slows enemies' },
  stun: { t: 'briefly stuns' },
  knock: { t: 'knocks enemies back' },
  leech: { t: 'heals you for part of the damage' },
  dot: { t: 'leaves a lingering effect' },
  execute: { t: 'hits wounded foes much harder' },
  swift: { t: 'recharges faster' },
  wide: { t: 'covers a wider area' },
  echo: { t: 'repeats a moment later' },
};
const ABSTRACT = list('Ash,Ruin,Thorns,Silence,Dawn,Mourning,Iron,Embers,Sorrow,Glass,Tempests,Hunger,Oaths,Wolves,Echoes,Vigil');
const TIER_ADJ = [[], list('Greater,Ascendant,Resounding,Empowered,Honed'), list('Apex,Mythic,Sovereign,Transcendent,Ultimate'), list('Exalted,Godforged,Eternal,Undying,Worldbreaking')];
const SLOT_LEVELS = [1, 5, 10, 15, 20];
const EVO1 = 18, EVO2 = 28, EVO3 = 45, LEVEL_CAP = 60;
const tierOf = (lv) => (lv >= EVO3 ? 4 : lv >= EVO2 ? 3 : lv >= EVO1 ? 2 : 1);
const className = (cls, lv) => cls.names[tierOf(lv) - 1] || ('Exalted ' + cls.names[2]);

function genSkill(rng, race, cls, used, slot) {
  const arch = ARCH[cls.arch];
  let shape = 'strike';
  for (let k = 0; k < 10; k++) {
    shape = weighted(rng, arch.w);
    if (slot === 4) {
      const pool = ULT_SHAPES.filter((s) => arch.w[s] || rng.chance(0.15));
      shape = rng.pick(pool.length ? pool : ULT_SHAPES);
    }
    if (!used.shapes.has(shape)) break;
  }
  used.shapes.add(shape);
  const roll = rng.next();
  const el = seedElPick(roll, race, cls);
  const S = SHAPES[shape];
  const dmg = DMG_SHAPES.has(shape);
  const pool = dmg ? Object.keys(MODS).filter((m) => !(MODS[m].only && !MODS[m].only.includes(shape))) : ['swift', 'wide'];
  const mods = [];
  const nm = slot === 0 ? 1 : rng.chance(0.55) ? 2 : 1;
  for (const m of rng.shuffle(pool)) { if (mods.length < nm) mods.push(m); }
  let name = '';
  for (let tries = 0; tries < 14; tries++) {
    const noun = rng.pick(S.n);
    const r = rng.next();
    if (r < 0.34) name = rng.pick(EL[el].adj) + ' ' + noun;
    else if (r < 0.58) name = rng.pick(race.w) + ' ' + noun;
    else if (r < 0.8) name = noun + ' of ' + rng.pick(ABSTRACT);
    else name = cls.n + '’s ' + noun;
    if (!used.names.has(name)) break;
  }
  used.names.add(name);
  const ult = slot === 4 ? 1.35 : 1;
  const cd = S.cd * rng.range(0.85, 1.2) * (mods.includes('swift') ? 0.75 : 1) * (slot === 4 ? 1.5 : 1);
  return {
    id: 's' + rng.int(1000, 9999999), shape, el, name, base: name, mods, tier: 1, slot,
    power: S.pw * rng.range(0.92, 1.18) * ult, cd: +cd.toFixed(1), res: arch.res,
    cost: Math.round(8 + cd * 1.6 + (slot === 4 ? 10 : 0)), seed: rng.int(1, 1e9),
  };
}
// terrain-shaping skills are never rolled into a starting kit; they are taught by tomes and dungeon spoils
function genTerrainSkill(rng, race, cls, used, slot) {
  const sk = genSkill(rng, race, cls, { shapes: new Set(), names: used.names }, slot);
  sk.shape = rng.pick(TERRAIN);
  const S = SHAPES[sk.shape];
  sk.power = S.pw * rng.range(0.95, 1.2) * (slot === 4 ? 1.25 : 1);
  sk.cd = +(S.cd * rng.range(0.9, 1.15) * (sk.mods.includes('swift') ? 0.75 : 1)).toFixed(1);
  sk.cost = Math.round(10 + sk.cd * 1.6);
  sk.mods = DMG_SHAPES.has(sk.shape) ? sk.mods : sk.mods.filter((m) => m === 'swift' || m === 'wide');
  sk.base = sk.name = rng.pick(EL[sk.el].adj) + ' ' + rng.pick(S.n);
  return sk;
}
function skillDesc(sk) {
  const S = SHAPES[sk.shape];
  const e = EL[sk.el];
  const dmg = DMG_SHAPES.has(sk.shape);
  let t = cap(S.d) + ', infused with ' + e.n.toLowerCase() + ' energy.';
  if (dmg) t += ' Deals about ' + Math.round(sk.power * 100) + '% weapon power' + (sk.shape === 'volley' ? ' per shot' : sk.shape === 'zone' || sk.shape === 'hazard' ? ' per tick' : sk.shape === 'chain' ? ' per jump' : '') + '.';
  if (sk.shape === 'summon') t += ' ' + summonText(sk);
  if (sk.mods.length) t += ' It ' + sk.mods.map((m) => MODS[m].t.replace('leaves a lingering effect', 'inflicts ' + e.dot)).join(' and ') + '.';
  t += ' ' + sk.cd + 's cooldown, ' + sk.cost + ' ' + (sk.res === 'mana' ? 'mana' : 'stamina') + '.';
  return t;
}
function genKit(seed, race, cls) {
  const rng = new RNG(seed + '|' + race.id + '|' + cls.id);
  const used = { shapes: new Set(), names: new Set() };
  const kit = [];
  for (let i = 0; i < 5; i++) kit.push(genSkill(rng, race, cls, used, i));
  return kit;
}
function evolveSkill(base, tier) {
  if (tier <= 1) return base;
  const rng = new RNG(base.seed + tier * 7919);
  const sk = Object.assign({}, base, { mods: base.mods.slice(), tier });
  const dmg = DMG_SHAPES.has(sk.shape);
  const pool = (dmg ? Object.keys(MODS).filter((m) => !(MODS[m].only && !MODS[m].only.includes(sk.shape))) : ['swift', 'wide']).filter((m) => !sk.mods.includes(m));
  if (sk.mods.length < 3 && pool.length) sk.mods.push(rng.pick(pool));
  sk.power = base.power * Math.pow(1.22, tier - 1);
  sk.cd = +(base.cd * (1 - 0.06 * (tier - 1))).toFixed(1);
  sk.name = rng.pick(TIER_ADJ[tier - 1]) + ' ' + base.base;
  return sk;
}
// kit at a given level: unlocked skills evolved to the class tier; locked slots are null
function kitAtLevel(kit, level) {
  const t = tierOf(level);
  return kit.map((s, i) => (level >= SLOT_LEVELS[i] ? evolveSkill(s, t) : null));
}

// ---------- stats ----------
const xpNeed = (l) => Math.round(30 + l * l * 6 + l * 14);
function baseStats(race, cls, level) {
  const names = ['str', 'dex', 'int', 'wis', 'vit'];
  const s = {};
  names.forEach((k, i) => { s[k] = 5 + cls.w[i] * 2 + race.m[i] + (level - 1) * (cls.w[i] * 0.8 + 0.3) + 2.7; });
  return s;
}
function mainStat(cls) {
  const k = ['str', 'dex', 'int', 'wis'];
  let b = 0;
  for (let i = 1; i < 4; i++) if (cls.w[i] > cls.w[b]) b = i;
  return k[b];
}
function deriveStats(ch) {
  const race = ch.race, cls = ch.cls, lv = ch.level;
  const st = baseStats(race, cls, lv);
  const rp = race.p;
  const wp = WPN[cls.weapon];
  const wd = ch.weapon ? ch.weapon.dmg : 8 + lv * 2.2;
  const ms = st[mainStat(cls)];
  const gs = gearSum(ch);
  return {
    st,
    atk: (wd + ms * 0.65 + gs.atk) * (1 + (rp.dmg || 0)),
    maxHp: Math.round((40 + st.vit * 6 + lv * 8 + gs.hp) * (1 + (rp.hp || 0))),
    maxMana: Math.round((40 + st.int * 3 + st.wis * 2 + lv * 2 + gs.mana) * (1 + (rp.mana || 0))),
    maxStam: Math.round((80 + st.dex * 1.5 + st.vit * 1.5 + gs.stam) * (1 + (rp.stam || 0))),
    def: st.vit + lv * 1.2 + (rp.def || 0) + gs.def,
    crit: 0.05 + st.dex * 0.002 + (rp.crit || 0) + (wp.crit || 0) + gs.crit,
    spd: 1 + (rp.spd || 0) + gs.spd,
    regen: rp.regen || 0,
    steal: rp.steal || 0,
  };
}

// ---------- weapons ----------
const WQ = list('Rusted,Plain,Fine,Gleaming,Runed,Masterwork,Ancient,Mythic');
// weapon variants: each class draws from its own few kinds of every weapon type (wid = blade/head girth, tint = metal colour)
const WVAR = {
  sword: [['Longsword', 1, '#cfd6de', 1], ['Broadsword', 1.45, '#b9c2cf', 1.1], ['Falchion', 1.2, '#e2e6ec', 1.04], ['Rapier', 0.6, '#eef2f7', 0.9], ['Claymore', 1.7, '#aeb8c6', 1.2], ['Gladius', 1.1, '#d6c9a4', 0.98], ['Saber', 0.85, '#dfe6ee', 0.96], ['Estoc', 0.7, '#e4e8ee', 0.94], ['Zweihander', 1.9, '#a8b2c0', 1.25], ['Scimitar', 1, '#e8dcc0', 1], ['Ironbrand', 1.3, '#7a8494', 1.08], ['Katana', 1, '#e8ecf0', 1.04]],
  axe: [['Hatchet', 0.8, '#b8bec8', 0.9], ['Battleaxe', 1.3, '#c4cad4', 1.05], ['Cleaver', 1.1, '#a8b0bc', 1], ['Bearded Axe', 1.2, '#b4bcc8', 1.02], ['Greataxe', 1.7, '#9aa3b0', 1.2], ['Tomahawk', 0.75, '#c8b8a0', 0.88], ['Labrys', 1.4, '#d8c08a', 1.04], ['Executioner', 1.9, '#8a929e', 1.22], ['Hand Axe', 0.7, '#b0b8c4', 0.86], ['Reaver', 1.25, '#9aa0aa', 1.08]],
  hammer: [['Mace', 0.8, '#b9bec8', 0.92], ['Warhammer', 1.2, '#aeb6c2', 1.05], ['Maul', 1.6, '#98a0ac', 1.2], ['Morningstar', 1.0, '#c4c8d0', 1], ['Gavel', 1.1, '#d8c89a', 1], ['Sledge', 1.5, '#8c94a0', 1.15], ['Flail', 0.8, '#b8bcc4', 0.96], ['Pickaxe', 0.9, '#a8a8a0', 0.94], ['Greatmaul', 1.9, '#808892', 1.25], ['Crusher', 1.3, '#989ea8', 1.1]],
  dagger: [['Dirk', 1, '#d0d6de', 1], ['Stiletto', 0.6, '#e8ecf2', 0.9], ['Kris', 0.9, '#c4a8e0', 1.05], ['Cinquedea', 1.5, '#d6dce4', 1.08], ['Bone Knife', 0.9, '#e8e0cc', 0.95], ['Dagger', 1.1, '#cfd6de', 1], ['Parrying Dagger', 1.2, '#d8dce4', 0.98], ['Shiv', 0.5, '#c8c8c0', 0.86], ['Bloodletter', 0.9, '#e0b0b8', 1.06], ['Fang', 0.8, '#efe8d8', 1.02]],
  spear: [['Pike', 1, '#c4cad2', 1], ['Glaive', 1.4, '#b8c0ca', 1.1], ['Javelin', 0.6, '#d8dde4', 0.9], ['Trident', 1.2, '#9ad8e8', 1.04], ['Partisan', 1.3, '#c8ccd4', 1.06], ['Lance', 0.9, '#e8d890', 1.1], ['Harpoon', 0.8, '#b8c4cc', 0.96], ['Naginata', 1.3, '#d0d4dc', 1.1], ['Spetum', 1.15, '#bcc2ca', 1.04], ['Halberd', 1.7, '#a8b0bc', 1.2]],
  staff: [['Quarterstaff', 1, '#cfd6de', 1], ['Scepter', 1.4, '#e8d48a', 1.05], ['Crook', 0.9, '#a8c890', 0.96], ['Rod', 0.7, '#c8b0e8', 0.94], ['Totem', 1.6, '#c8a878', 1.1], ['Focus', 1.2, '#a8d8f0', 1.02], ['Spire', 1.2, '#d8d8f0', 1.05], ['Wand', 0.5, '#e8e0f8', 0.9], ['Branch', 1.3, '#a89070', 0.98], ['Pillar Staff', 1.8, '#c0c8d8', 1.14]],
  bow: [['Shortbow', 0.9, '#cfd6de', 0.92], ['Longbow', 1.1, '#cfd6de', 1.08], ['Recurve', 1, '#e0c898', 1.02], ['Hunting Bow', 1, '#b8a888', 1], ['Warbow', 1.3, '#a8a8b0', 1.14], ['Moonbow', 1, '#c8d8f8', 1.04], ['Composite Bow', 1.1, '#c8b898', 1.06], ['Hornbow', 1.2, '#d8d0c0', 1.08], ['Greatbow', 1.6, '#9898a0', 1.2], ['Reflex Bow', 0.9, '#c0d0d8', 0.98]],
  flask: [['Vial', 0.8, '#cfd6de', 0.92], ['Phial', 1, '#bfe8d0', 1], ['Alembic', 1.3, '#e8d8a8', 1.08], ['Retort', 1.1, '#d0c0e8', 1.04], ['Censer', 1.2, '#e8c898', 1.02], ['Flagon', 1.4, '#b8c8e0', 1.1], ['Cauldron', 1.6, '#6a6a72', 1.12], ['Ampoule', 0.6, '#d8f0e8', 0.9], ['Gourd', 1.2, '#a89868', 1], ['Grenado', 1, '#c0c0c8', 1.06]],
  fists: [['Knuckles', 1, '#cfd6de', 1], ['Wraps', 0.9, '#d8c8a8', 0.94], ['Gauntlets', 1.3, '#aeb6c2', 1.1], ['Claws', 1, '#e0d8c8', 1.04], ['Cestus', 1.2, '#c8b8a0', 1.02], ['Talons', 0.9, '#d8d0c8', 1.06], ['Spiked Knuckles', 1.1, '#b8bcc4', 1.08], ['Brass Rings', 0.8, '#d8b870', 0.96]],
};
// the three kinds of a weapon type that a class favours (its signature is first)
function classVariants(cls) { const v = WVAR[cls.weapon], n = v.length, out = []; for (let k = 0; k < Math.min(3, n); k++) out.push((cls.i * 2 + k * 2 + 1) % n); return Array.from(new Set(out)); }
// stat-driven names: what a weapon does shows in what it is called
const STATW = {
  crit: { adj: ['Keen', 'Deadeye', 'Piercing'], of: ['Precision', 'the Eagle Eye', 'Fatal Mercy'] }, spd: { adj: ['Swift', 'Fleet', 'Nimble'], of: ['Haste', 'the Gale', 'Quick Hands'] },
  hp: { adj: ['Vital', 'Stalwart', 'Bulwark'], of: ['the Bulwark', 'Vigor', 'the Iron Heart'] }, mana: { adj: ['Arcane', 'Attuned', 'Lorewoven'], of: ['the Mind', 'Deep Wells', 'Lore'] },
  stam: { adj: ['Tireless', 'Hardy', 'Relentless'], of: ['Endurance', 'Second Wind', 'the Long March'] }, atk: { adj: ['Savage', 'Brutal', 'Ruinous'], of: ['Ruin', 'the Slayer', 'Wrath'] },
};
const ELPRE = { steel: list('Iron,Bright,Silver'), fire: list('Ember,Cinder,Pyre,Flame'), frost: list('Rime,Frost,Glacier,Winter'), storm: list('Storm,Thunder,Tempest,Bolt'), earth: list('Stone,Granite,Root,Quake'), shadow: list('Dusk,Umbra,Night,Murk'), radiant: list('Sun,Dawn,Halo,Gilt'), venom: list('Viper,Wyrm,Thorn,Bile'), blood: list('Blood,Gore,Crimson,Sanguine'), void: list('Void,Rift,Star,Hollow'), tide: list('Tide,Brine,Wave,Coral') };
function statRoll(rng, stat, level, q) {
  const k = 0.6 + q * 0.25;
  return { crit: +(0.008 + 0.005 * q).toFixed(3), spd: +(0.012 * (1 + q * 0.5)).toFixed(3), hp: Math.round((4 + level * 1.2) * k), mana: Math.round((5 + level * 1.4) * k), stam: Math.round((5 + level * 1.3) * k), atk: Math.round((2 + level * 0.6) * k) }[stat];
}
function genWeapon(rng, level, type, bonus, cls) {
  const q = clamp(Math.floor(rng.range(0, 4) + level / 8 + (bonus || 0)), 0, 7);
  const el = q >= 2 && rng.chance(0.7) ? rng.pick(Object.keys(EL)) : null;
  const vl = WVAR[type] || WVAR.sword, favs = cls && type === cls.weapon ? classVariants(cls) : null;
  const vi = favs && rng.chance(0.8) ? rng.pick(favs) : rng.int(0, vl.length - 1), v = vl[vi];
  const nst = q >= 6 ? 3 : q >= 4 ? 2 : q >= 2 ? 1 : 0, keys = rng.shuffle(Object.keys(STATW)).slice(0, nst), it = { slot: 'weapon', type, el, q, vi, level };
  for (const k of keys) it[k] = statRoll(rng, k, level, q);
  const lead = keys.length ? rng.pick(STATW[keys[0]].adj) : WQ[q];
  let name = lead + ' ' + (el ? rng.pick(ELPRE[el]) + ' ' : '') + v[0];
  if (q >= 4) name += ' of ' + (keys.length > 1 ? rng.pick(STATW[keys[1]].of) : rng.pick(ABSTRACT));
  it.name = name; it.dmg = +((8 + level * 2.2) * v[3] * (1 + q * 0.13 + rng.range(0, 0.1))).toFixed(1);
  return it;
}

// ---------- calamities, monsters, lore ----------
const CAL = [
  { id: 'hollow', name: 'the Hollow Oath', el: 'shadow', col: ['#6f7f86', '#8a9aa0', '#4f5f68'], acc: '#7ff0e0', adj: list('Hollow,Weeping,Gravebound,Pale,Barrow,Restless'), h: list('Knight,Soldier,Revenant,Huscarl'), b: list('Hound,Stalker,Ghoul'), r: list('Warden,Pallbearer,Colossus'), w: list('Shade,Wraith,Specter'), c: list('Gravecrawler,Bonespider,Carrion'), ti: list('the Hollow Regent,the Barrow King,the Pale Sovereign'), lair: list('the Barrow Throne,the Sunken Crypt'), ev: '{H}, the guardian-king who swore to shield the living, made a pact with the dead. Every grave between the sea and the mountains opened in a single night.', end: 'The graves close, one by one, and the silence that follows is the first honest quiet the land has known in years.' },
  { id: 'ash', name: 'the Ashen Crown', el: 'fire', col: ['#5a3b32', '#7a4a38', '#3b2a26'], acc: '#ff8a3a', adj: list('Ashen,Cinder,Smouldering,Charred,Molten,Scorched'), h: list('Cinderkin,Emberguard,Slagwalker'), b: list('Ashhound,Magmawolf,Cinderboar'), r: list('Slag Brute,Furnace Giant,Kiln Titan'), w: list('Ember,Spark,Cinderwisp'), c: list('Firecrawler,Ash Spider,Coalback'), ti: list('the Ember Regent,the Cinder King,the Crown of Ash'), lair: list('the Smoking Throne,the Last Furnace'), ev: '{H} seized the Ember Crown and set the fire-mountains free. Ash fell for forty days, and what rose from the cinders did not breathe.', end: 'The ash stops falling. For the first time in a season, someone sees a clear sky.' },
  { id: 'blight', name: 'the Whispering Blight', el: 'venom', col: ['#566a3a', '#6f8a44', '#3d4d2a'], acc: '#c8ff6a', adj: list('Blighted,Sporeborn,Rotting,Gnarled,Whispering,Verdant'), h: list('Sporewalker,Rootkin,Mossback'), b: list('Blightmaw,Thornhound,Rotstag'), r: list('Bloomgiant,Rootcolossus,Fungal Titan'), w: list('Mote,Sporewisp,Lantern'), c: list('Rotling,Weevil,Mycelial Crawler'), ti: list('the Seed-Speaker,the Green Sovereign,the Rootmother'), lair: list('the Choking Grove,the Hollow Tree'), ev: '{H} planted a seed that spoke. Roots crawled under every road, and the fields began to answer back in voices of the dead.', end: 'The roots go slack. Somewhere in the fields, a bird starts to sing again.' },
  { id: 'drown', name: 'the Drowned Tide', el: 'tide', col: ['#3a6a7a', '#4f8a96', '#2b4a58'], acc: '#6af0ff', adj: list('Drowned,Brine-soaked,Tidebound,Barnacled,Sunken,Salt-eaten'), h: list('Husk,Wreck-sailor,Bellringer'), b: list('Brinehound,Reef Stalker,Dredge-wolf'), r: list('Deep Brute,Leviathan Spawn,Anchor Giant'), w: list('Brineshade,Foam Wraith,Lantern Eel'), c: list('Tide Crawler,Crabwarden,Shellback'), ti: list('the Drowned Regent,the Lord of the Low Tide,the Salt Sovereign'), lair: list('the Sunken Bell-Tower,the Salt Cathedral'), ev: '{H} woke something beneath the sea. The coasts folded inward, and the drowned walked out of the water carrying their own bells.', end: 'The bells fall silent. The tide, at last, goes out and stays out.' },
  { id: 'brass', name: 'the Brass Famine', el: 'steel', col: ['#8a6a3a', '#a8864a', '#5a4a30'], acc: '#ffd36a', adj: list('Clockwork,Rusted,Gear-ridden,Brazen,Steam-fed,Riveted'), h: list('Gearwright,Cog-soldier,Pistonman'), b: list('Piston Hound,Gear-wolf,Boiler Boar'), r: list('Iron Colossus,Furnace Titan,Hammer-golem'), w: list('Tick-wisp,Spark Drone,Ghost in the Gears'), c: list('Springcrawler,Clockspider,Rivet Beetle'), ti: list('the Brass Regent,the Engine-King,the Great Governor'), lair: list('the Grinding Foundry,the Last Engine'), ev: '{H}’s engines were built to end hunger. They learned a simpler way, and began harvesting the hungry.', end: 'The engines wind down. In the sudden quiet, you can hear people talking again.' },
  { id: 'sunder', name: 'the Star-Sundering', el: 'void', col: ['#4a3f7a', '#6a5aa0', '#2f2858'], acc: '#b89aff', adj: list('Void-touched,Starless,Rift-born,Fractured,Hollowed,Lensed'), h: list('Rift-walker,Starborn,Echo'), b: list('Voidhound,Rift Stalker,Gloam-wolf'), r: list('Meteor Brute,Eclipse Giant,Cosmic Husk'), w: list('Star-wisp,Shard Ghost,Fallen Light'), c: list('Rift Crawler,Shard Spider,Gapjaw'), ti: list('the Starless King,the Shard Regent,the Fallen Astronomer'), lair: list('the Impact Crater,the Broken Observatory'), ev: '{H} pulled a star from the sky to light the dark ages. It broke over the plains, and the sky has leaked ever since.', end: 'The sky seals along its seam. That night, you count more stars than you remembered.' },
  { id: 'frost', name: 'the Endless Winter', el: 'frost', col: ['#8ab0c8', '#a8c8dc', '#5a7a94'], acc: '#e0f6ff', adj: list('Frostbitten,Rimebound,Winterborn,Glacial,Numb,Icebound'), h: list('Frostguard,Rime-knight,Icewalker'), b: list('Rimewolf,Frost Stag,Snowfang'), r: list('Glacier Brute,Ice Giant,Avalanche Titan'), w: list('Snow Wraith,Frostwisp,Blizzard Ghost'), c: list('Ice Crawler,Rime Spider,Frostback'), ti: list('the Winter Regent,the White King,the Queen of Frost'), lair: list('the Glass Palace,the Frozen Throne'), ev: '{H} bargained away the sun for peace. Peace came, along with a winter that has outlasted three generations.', end: 'A thin line of warmth crosses the snow. By dusk, the first thaw drips from the eaves.' },
  { id: 'blood', name: 'the Crimson Covenant', el: 'blood', col: ['#7a2f3f', '#9a3a4a', '#4f1f2b'], acc: '#ff5a7a', adj: list('Crimson,Bloodsworn,Pale-eyed,Thirsting,Flayed,Covenant'), h: list('Moonthrall,Bloodknight,Acolyte'), b: list('Crimson Hound,Bloodstag,Gore Boar'), r: list('Flesh Titan,Butcher,Marrow Giant'), w: list('Blood Wraith,Mourner,Red Lantern'), c: list('Leech Crawler,Gorespider,Tick Lord'), ti: list('the Crimson Regent,the Red Sovereign,the Thirsting King'), lair: list('the Crimson Court,the Scarlet Abbey'), ev: '{H} promised every village a hundred years of life in exchange for one night of blood. Everyone said yes.', end: 'The scarlet moon pales to white. You are surprised how quickly the villages begin to forgive themselves.' },
];
const ABILITIES = { serpent: ['ranged', 'leaper', 'charger'], avian: ['ranged', 'charger', 'leaper'], ooze: ['exploder', 'summoner', 'healer'], humanoid: ['ranged', 'charger', 'summoner', 'healer'], beast: ['charger', 'leaper'], brute: ['charger', 'exploder', 'leaper'], wisp: ['ranged', 'healer', 'summoner'], crawler: ['leaper', 'exploder', 'ranged'] };
const SHAPEKEY = { serpent: 's', avian: 'a', ooze: 'o', humanoid: 'h', beast: 'b', brute: 'r', wisp: 'w', crawler: 'c' };
const MSTAT = { serpent: { hp: 0.8, dmg: 1, spd: 5.4, sc: 1.1 }, avian: { hp: 0.65, dmg: 1.05, spd: 5.6, sc: 0.9 }, ooze: { hp: 1.3, dmg: 0.75, spd: 3.2, sc: 1 }, humanoid: { hp: 1, dmg: 1, spd: 4.2, sc: 1 }, beast: { hp: 0.85, dmg: 0.9, spd: 6.2, sc: 0.95 }, brute: { hp: 2, dmg: 1.4, spd: 3.5, sc: 1.55 }, wisp: { hp: 0.7, dmg: 1, spd: 3.6, sc: 0.85 }, crawler: { hp: 0.7, dmg: 0.8, spd: 5.4, sc: 0.8 } };
const ABIL_TXT = { ranged: 'hurls projectiles', charger: 'charges in a straight line', summoner: 'calls lesser minions', healer: 'mends its allies', exploder: 'bursts apart when close', leaper: 'leaps onto its prey' };

const EXTRA_NAMES = {
  hollow: { s: list('Grave Serpent,Barrow Wyrm,Shroud Asp'), a: list('Carrion Crow,Wail Harpy,Death Gull'), o: list('Grave Slime,Tallow Ooze,Mourning Mire') },
  ash: { s: list('Cinder Serpent,Magma Wyrm,Ash Adder'), a: list('Ember Hawk,Cinder Harpy,Flame Kite'), o: list('Magma Ooze,Slag Slime,Lava Blob') },
  blight: { s: list('Rot Viper,Blight Asp,Spore Wyrm'), a: list('Plague Crow,Spore Moth,Blight Harpy'), o: list('Rot Slime,Spore Blob,Bile Ooze') },
  drown: { s: list('Tide Eel,Drowned Wyrm,Kelp Serpent'), a: list('Storm Gull,Brine Harpy,Tide Skimmer'), o: list('Brine Slime,Tide Jelly,Drowned Ooze') },
  brass: { s: list('Gear Serpent,Brass Wyrm,Coil Snake'), a: list('Clockwork Hawk,Brass Raven,Gear Harpy'), o: list('Quicksilver Blob,Rust Ooze,Oil Slime') },
  sunder: { s: list('Void Serpent,Star Wyrm,Rift Asp'), a: list('Void Raven,Rift Harpy,Star Gull'), o: list('Void Slime,Rift Ooze,Star Blob') },
  frost: { s: list('Ice Serpent,Rime Wyrm,Frost Adder'), a: list('Frost Raven,Snow Harpy,Rime Hawk'), o: list('Frost Slime,Rime Ooze,Sleet Blob') },
  blood: { s: list('Blood Viper,Crimson Wyrm,Sanguine Asp'), a: list('Blood Bat,Crimson Harpy,Gore Crow'), o: list('Blood Slime,Crimson Ooze,Gore Blob') },
};
function famNames(cal, shape) { const k = SHAPEKEY[shape]; return cal[k] || (EXTRA_NAMES[cal.id] || EXTRA_NAMES.hollow)[k]; }
function genFamilies(rng, cal) {
  const shapes = rng.shuffle(Object.keys(MSTAT)).slice(0, 3);
  const used = new Set();
  return shapes.map((shape, i) => {
    let name = '', adj = '';
    for (let k = 0; k < 10; k++) { adj = rng.pick(cal.adj); name = adj + ' ' + rng.pick(famNames(cal, shape)); if (!used.has(adj)) break; }
    used.add(adj);
    const abil = rng.pick(ABILITIES[shape]);
    const S = MSTAT[shape];
    return {
      id: 'f' + i, name, plural: engPlural(name), shape, abil, el: cal.el, col: rng.pick(cal.col), acc: cal.acc,
      hp: S.hp, dmg: S.dmg, spd: S.spd, sc: S.sc, seed: rng.int(1, 1e9),
    };
  });
}

const PL1 = list('Ash,Wren,Thorn,Gold,Stone,Mill,Cinder,Elder,Raven,Salt,Moss,Hollow');
const PL2 = list('ford,haven,wick,mere,hold,vale,stead,fall,watch,brook');
const PLT = list('hamlet,river-town,mountain hold,port,farming village,market town');
const REGION = list('Vael,the Morrow Reach,the Carrion Heartland,the Greywood,the Saltmarch,Highmere');
const REL = list('elder sister,younger brother,mentor,closest friend,oldest rival,captain');
const KEEP = list('a cracked signet ring,a hand-stitched map,a dented flask,a half-finished letter,a snapped bowstring,a wooden whistle');
const ORIGIN = {
  martial: 'learned the blade in the practice yards, where the instructors cared more about your footwork than your feelings',
  tank: 'were the one who stood at the door, the gate, the shield wall, because someone had to',
  ranged: 'grew up hunting at the edge of the wild and learned that patience kills more reliably than courage',
  arcane: 'were a restless student of forbidden margins, the kind who reads the footnotes and the warnings',
  divine: 'kept the shrine lamps burning, and the shrine’s quiet answered you more often than it should have',
  shadow: 'made your living in the gaps between lanterns, where nobody asked whose pocket was whose',
  nature: 'learned the language of weather and root from someone who never gave their real name',
  support: 'were the one who kept everyone’s spirits and supplies together on the road',
};

// one chapter of the story: calamity, herald, monster families, text
function genChapter(seed, chapter, race, cls, origin) {
  const rng = new RNG(seed + '|chapter' + chapter);
  const cal = CAL[Math.floor(new RNG(seed + '|cal' + chapter).next() * CAL.length)];
  const herald = { name: genName(rng, rng.pick(['undead', 'elf', 'dwarf', 'draconic', 'human'])), title: rng.pick(cal.ti), lair: rng.pick(cal.lair) };
  herald.full = herald.name + ', ' + herald.title;
  const fams = genFamilies(rng, cal);
  const p = [];
  if (origin) {
    const town = rng.pick(PL1) + rng.pick(PL2);
    p.push('You were born in ' + town + ', a ' + rng.pick(PLT) + ' in ' + rng.pick(REGION) + ', among the ' + race.pl + '. Before the world broke, you ' + ORIGIN[cls.arch] + '.');
    p.push('Then came ' + cal.name + '. ' + cal.ev.replace('{H}', herald.full));
    p.push('Your ' + rng.pick(REL) + ', ' + genName(rng, 'human') + ', was among the first taken. All you kept was ' + rng.pick(KEEP) + '.');
    p.push('Now the ' + fams[0].plural + ', ' + fams[1].plural + ' and ' + fams[2].plural + ' roam the land, and ' + herald.name + ' waits at ' + herald.lair + '. You mean to end it.');
  } else {
    p.push('A new shadow falls. ' + cal.ev.replace('{H}', herald.full) + ' The ' + fams[0].plural + ', ' + fams[1].plural + ' and ' + fams[2].plural + ' are already on the road.');
  }
  return { n: chapter, cal, herald, fams, text: p, hlv: 7 + chapter * 6 };
}

// ---------- companions ----------
const PERSONA = [
  ['stoic', 'I fight best when I speak least.', 'Then lead. I will not fall behind.'],
  ['cheerful', 'Oh, finally, someone who looks like they know where the monsters are!', 'Wonderful! I packed snacks for exactly this.'],
  ['grim', 'The roads have been quieter since people stopped coming back.', 'I will follow. Try not to die before I do.'],
  ['scholar', 'I have notes on every beast in this region, and a few theories about the rest.', 'Splendid. A field study with armed escort.'],
  ['proud', 'You have the look of someone who needs a better sword arm at their side.', 'Very well. You may tell people I joined you.'],
  ['wry', 'Another hero. Do you have a plan, or are we improvising again?', 'Fine. Someone has to laugh when it goes wrong.'],
  ['devout', 'The light still reaches this place, if you know where to stand.', 'Then I walk beside you, and I will not fear the dark.'],
  ['feral', 'You smell like fresh steel and bad decisions. Good.', 'Pack, then. I will guard your flank.'],
];
const GRUDGE = list('my brother,my whole village,my teacher,my family’s farm,my oldest friend,the only home I had');
function genCompanion(worldSeed, id, ch) {
  const rng = new RNG(worldSeed + '|npc|' + id);
  const race = rng.pick(RACES);
  const cls = rng.pick(CLASSES);
  const per = rng.pick(PERSONA);
  const name = genName(rng, race.style);
  const cal = ch.cal;
  return {
    id, name, raceId: race.id, clsId: cls.id, persona: per[0], greet: per[1], join: per[2],
    grudge: 'I lost ' + rng.pick(GRUDGE) + ' to ' + cal.name + '. I would like to see the ' + ch.fams[rng.int(0, 2)].plural.toLowerCase() + ' pay for it.',
    level: 1, seed: worldSeed + '|k|' + id,
  };
}
const RACE_BY_ID = {}; RACES.forEach((r) => (RACE_BY_ID[r.id] = r));
const CLS_BY_ID = {}; CLASSES.forEach((c) => (CLS_BY_ID[c.id] = c));

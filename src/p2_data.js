// ---------- elements, races, classes, weapons ----------
const EL = {
  steel: { n: 'Steel', c: '#c8d0d8', dot: 'bleeding', adj: list('Honed,Tempered,Whetted,Ironsworn,Keen') },
  fire: { n: 'Fire', c: '#ff7a2e', dot: 'burning', adj: list('Searing,Cinder,Blazing,Emberlit,Scorched') },
  frost: { n: 'Frost', c: '#8fd8ff', dot: 'frostbite', adj: list('Rime,Glacial,Frostbitten,Winterborn,Hoarfrost') },
  storm: { n: 'Storm', c: '#b8a8ff', dot: 'static burn', adj: list('Thunderous,Tempest,Crackling,Stormwoven,Skyfall') },
  earth: { n: 'Earth', c: '#b48a56', dot: 'crushing', adj: list('Stonebound,Quaking,Granite,Rootforged,Deepdelved') },
  shadow: { n: 'Shadow', c: '#8a63c8', dot: 'withering', adj: list('Umbral,Duskveiled,Gloaming,Nightfall,Murk') },
  radiant: { n: 'Radiant', c: '#ffe58a', dot: 'searing light', adj: list('Gilded,Dawnlit,Sunforged,Hallowed,Lucent') },
  venom: { n: 'Venom', c: '#7fd45a', dot: 'poison', adj: list('Virulent,Thornwoven,Wyrmgall,Creeping,Bilious') },
  blood: { n: 'Blood', c: '#d8345a', dot: 'bleeding', adj: list('Crimson,Sanguine,Rending,Bloodsworn,Gory') },
  void: { n: 'Void', c: '#7a6cff', dot: 'unraveling', adj: list('Hollowing,Starless,Riftborn,Voidtouched,Abyssal') },
  tide: { n: 'Tide', c: '#3fc7c0', dot: 'drowning', adj: list('Brine,Drowning,Surging,Tidecalled,Seafoam') },
};

// str, dex, int, wis, vit modifiers
const R = (id, n, pl, d, m, el, w, p, pt, skin, style, sc) => ({ id, n, pl, d, m, el, w, p, pt, skin, style, sc: sc || 1 });
const RACES = [
  R('human', 'Human', 'Humans', 'Adaptable and stubborn. They learn faster than any other people.', [1, 1, 1, 1, 1], ['storm', 'radiant'], ['Valorous', 'Wayfarer'], { xp: 0.08 }, 'Quick Study: +8% experience', '#d9a679', 'human'),
  R('highelf', 'High Elf', 'High Elves', 'Tall, long-lived scholars of the old star-magic.', [-1, 1, 3, 2, -1], ['radiant', 'storm'], ['Aurelian', 'Starlit'], { mana: 0.25 }, 'Arcane Lineage: +25% mana', '#ecd6bd', 'elf', 1.05),
  R('woodelf', 'Wood Elf', 'Wood Elves', 'Fleet foresters who read the wind like a map.', [0, 3, 0, 2, 0], ['venom', 'earth'], ['Thornwild', 'Leafstep'], { spd: 0.1, crit: 0.04 }, 'Fleet of Foot: +10% speed, +4% crit', '#c8a27a', 'elf', 1.02),
  R('darkelf', 'Dark Elf', 'Dark Elves', 'Exiles of the deep gloom, patient and exact.', [0, 3, 2, 0, -1], ['shadow', 'void'], ['Duskmoor', 'Nightsilk'], { crit: 0.08 }, 'Shadowblood: +8% crit', '#6d6a8f', 'elf', 1),
  R('dwarf', 'Dwarf', 'Dwarves', 'Barrel-chested delvers who never forgive and never tire.', [2, 0, 0, 1, 3], ['earth', 'fire'], ['Deepforge', 'Stonewrought'], { hp: 0.15, def: 6 }, 'Stoneblood: +15% health, +6 defense', '#c98f6a', 'dwarf', 0.86),
  R('orc', 'Orc', 'Orcs', 'Warband kin who measure a life in scars.', [3, 1, -1, 0, 2], ['blood', 'fire'], ['Warbrand', 'Bonecrusher'], { dmg: 0.12 }, 'Bloodrage: +12% damage', '#6f9a5a', 'orc', 1.12),
  R('goblin', 'Goblin', 'Goblins', 'Small, loud, and very hard to pin down.', [-1, 3, 1, 0, 0], ['fire', 'venom'], ['Scrapwise', 'Cackling'], { spd: 0.08, gold: 0.3 }, 'Scavenger: +30% gold, +8% speed', '#8bb04a', 'goblin', 0.78),
  R('halfling', 'Halfling', 'Halflings', 'Hearth-lovers with uncanny luck and big appetites.', [-1, 3, 0, 2, 1], ['tide', 'earth'], ['Hearthbound', 'Lucky'], { crit: 0.06, stam: 0.2 }, 'Lucky Heart: +6% crit, +20% stamina', '#e2b58c', 'human', 0.76),
  R('gnome', 'Gnome', 'Gnomes', 'Tinkerers who treat magic as a very interesting machine.', [-1, 1, 3, 1, 0], ['fire', 'storm'], ['Cogwhistle', 'Tinkerborn'], { mana: 0.12, spd: 0.04 }, 'Tinkermind: +12% mana', '#e0a98a', 'gnome', 0.74),
  R('tiefling', 'Tiefling', 'Tieflings', 'Horned, hot-blooded, and stared at everywhere they go.', [0, 1, 2, 1, 1], ['fire', 'shadow'], ['Infernal', 'Ashhorn'], { dmg: 0.06, mana: 0.1 }, 'Infernal Heritage: +6% damage, +10% mana', '#b3475a', 'elf', 1.02),
  R('dragonborn', 'Dragonborn', 'Dragonborn', 'Scaled warriors who carry a dragon\'s pride.', [3, 0, 1, 0, 2], ['fire', 'storm'], ['Drakescale', 'Wyrmsworn'], { dmg: 0.08, hp: 0.08 }, 'Dragonblood: +8% damage, +8% health', '#3f8f7a', 'draconic', 1.12),
  R('beastkin', 'Beastkin', 'Beastkin', 'Pack-minded wanderers with fangs, tails, and instincts.', [1, 3, 0, 1, 1], ['blood', 'earth'], ['Fangsworn', 'Packbound'], { spd: 0.12, regen: 1.5 }, 'Wild Vigor: +12% speed, slow regeneration', '#a07a50', 'beast', 1.02),
  R('undine', 'Undine', 'Undines', 'Water-born folk whose skin ripples like a pond.', [-1, 1, 2, 2, 1], ['tide', 'frost'], ['Tidesung', 'Coralbound'], { regen: 2.5, mana: 0.1 }, 'Rippling Flesh: regeneration, +10% mana', '#5fb4c8', 'fey', 1),
  R('revenant', 'Revenant', 'Revenants', 'The dead who refused to stay that way.', [0, 0, 2, 1, 2], ['void', 'shadow'], ['Gravewrought', 'Ashen'], { steal: 0.05, def: 3 }, 'Deathless: heal 5% of damage dealt', '#9aa4a8', 'undead', 1),
  R('fey', 'Fey', 'Fey', 'Moonlit tricksters bound by oaths they enjoy bending.', [-1, 2, 2, 3, -1], ['radiant', 'venom'], ['Gossamer', 'Moonpetal'], { mana: 0.2, crit: 0.03, regen: 1 }, 'Wildglamour: +20% mana, +3% crit', '#d9a8e0', 'fey', 0.68), // Julian Dec 25: shorter than a Gnome, floating on their wings (Muse models M 1.203 m / F 1.131 m)
  R('goliath', 'Goliath', 'Goliaths', 'Mountain giants who treat doorframes as suggestions.', [3, -1, 0, 1, 3], ['earth', 'storm'], ['Titanborn', 'Peakwalker'], { hp: 0.2, spd: -0.05, dmg: 0.05 }, 'Giantblood: +20% health, +5% damage', '#a9b0b8', 'giant', 1.25),
  R('shardborn', 'Shardborn', 'Shardborn', 'Living crystal that sings when struck.', [1, 0, 2, 1, 2], ['frost', 'radiant'], ['Prismatic', 'Facet'], { def: 10, mana: 0.05 }, 'Crystalline: +10 defense', '#a8e0f0', 'crystal', 1.05),
];

const ARCH = {
  martial: { d: 'Front-line fighters who win through weapon skill and stamina.', res: 'stam', w: { strike: 3, lunge: 2, whirl: 2, slam: 2, frenzy: 1, nova: 1, blink: 0.5, ward: 0.5, bolt: 0.5 } },
  tank: { d: 'Immovable guardians who protect allies and break enemy momentum.', res: 'stam', w: { slam: 3, ward: 3, strike: 2, nova: 2, heal: 1, frenzy: 1, whirl: 1 } },
  ranged: { d: 'Marksmen who punish from a distance.', res: 'stam', w: { bolt: 3, volley: 3, orb: 1.5, zone: 1.5, blink: 1, lunge: 0.5, frenzy: 1, summon: 0.5 } },
  arcane: { d: 'Spellcasters who bend raw power into destruction.', res: 'mana', w: { bolt: 2, orb: 3, chain: 2, nova: 2, zone: 2, volley: 1, blink: 1, summon: 1, ward: 1 } },
  divine: { d: 'Faithful healers and smiters who channel a higher power.', res: 'mana', w: { heal: 3, nova: 2, ward: 2, zone: 2, bolt: 1.5, slam: 1, strike: 1, frenzy: 1 } },
  shadow: { d: 'Fast, deadly skirmishers who fight from the gaps.', res: 'stam', w: { blink: 3, lunge: 2, strike: 2, volley: 1, zone: 1, whirl: 1, summon: 1, chain: 1 } },
  nature: { d: 'Wardens who command beasts, weather, and living ground.', res: 'mana', w: { zone: 3, summon: 2.5, heal: 2, bolt: 1.5, volley: 1, chain: 1, nova: 1, slam: 1, frenzy: 1 } },
  support: { d: 'Morale-makers who turn a party into more than the sum of its parts.', res: 'mana', w: { frenzy: 3, heal: 2, ward: 2, nova: 2, strike: 1, bolt: 1, summon: 1, zone: 1 } },
};

const WPN = {
  sword: { n: 'Sword', cd: 0.45, mul: 1, reach: 3.5, kind: 'melee', kb: 1.5 },
  axe: { n: 'Axe', cd: 0.6, mul: 1.25, reach: 3.3, kind: 'melee', kb: 2.5 },
  hammer: { n: 'Hammer', cd: 0.78, mul: 1.55, reach: 3.2, kind: 'melee', kb: 5 },
  dagger: { n: 'Dagger', cd: 0.3, mul: 0.7, reach: 2.9, kind: 'melee', kb: 0.5, crit: 0.1 },
  spear: { n: 'Spear', cd: 0.55, mul: 1.1, reach: 4.7, kind: 'melee', kb: 1.5 },
  fists: { n: 'Fists', cd: 0.28, mul: 0.6, reach: 2.8, kind: 'melee', kb: 1 },
  bow: { n: 'Bow', cd: 0.7, mul: 1.1, kind: 'ranged', speed: 46 },
  staff: { n: 'Staff', cd: 0.55, mul: 0.95, kind: 'spell', speed: 30 },
  flask: { n: 'Flask', cd: 0.8, mul: 1.05, kind: 'throw', speed: 24 },
};

const CLS_SRC = `Warrior|Champion|Warlord|martial|sword|steel|31002
Knight|Banneret|Paragon|tank|sword|radiant|21013
Barbarian|Berserker|Titan|martial|axe|blood|32002
Duelist|Swashbuckler|Bladedancer|martial|sword|tide|13001
Ronin|Blademaster|Sword Saint|martial|sword|storm|23001
Rogue|Assassin|Shadowlord|shadow|dagger|shadow|13001
Ranger|Pathfinder|Warden of the Wild|ranged|bow|venom|13101
Archer|Marksman|Skyhunter|ranged|bow|storm|03011
Monk|Ascetic|Grandmaster|martial|fists|radiant|22021
Bouncer|Enforcer|Kingpin|martial|fists|earth|31003
Mage|Wizard|Archmage|arcane|staff|storm|00310
Pyromancer|Infernalist|Phoenix Lord|arcane|staff|fire|00301
Cryomancer|Frostweaver|Winter Sovereign|arcane|staff|frost|00211
Stormcaller|Tempest|Thunder Regent|arcane|staff|storm|01301
Necromancer|Lich Adept|Deathlord|arcane|staff|shadow|00211
Warlock|Hexblade|Void Pactbearer|arcane|staff|void|01301
Cleric|Priest|Hierophant|divine|staff|radiant|00131
Paladin|Crusader|Radiant Avenger|tank|hammer|radiant|20122
Druid|Shapeshifter|Archdruid|nature|staff|venom|00221
Shaman|Spiritcaller|Ancestral Voice|nature|staff|tide|10221
Bard|Skald|Muse of War|support|dagger|storm|02221
Alchemist|Transmuter|Philosopher|arcane|flask|venom|01301
Artificer|Tinkerer|Machinist Prime|ranged|flask|fire|02301
Hunter|Beastmaster|Primal Lord|ranged|bow|blood|12011
Gladiator|Arena Champion|Colossus|martial|spear|steel|31002
Reaver|Bloodknight|Crimson Overlord|martial|axe|blood|31012
Sentinel|Bulwark|Immortal Wall|tank|hammer|earth|20013
Spellblade|Arcane Knight|Eldritch Blade|arcane|sword|void|12201
Witch|Hag|Crone Queen|arcane|staff|venom|00311
Dragoon|Lancer|Sky Lance|martial|spear|fire|23001
Corsair|Pirate Lord|Tide Admiral|martial|sword|tide|13011
Trickster|Illusionist|Mirage Lord|shadow|dagger|void|03201
Inquisitor|Witchhunter|Grand Inquisitor|divine|sword|radiant|21022
Geomancer|Earthshaker|Mountain Sovereign|arcane|staff|earth|10211
Chronomancer|Timewarden|Lord of Hours|arcane|staff|void|01301`;

const CLASSES = CLS_SRC.split('\n').map((ln, i) => {
  const p = ln.split('|');
  return { id: 'c' + i, i, names: [p[0], p[1], p[2], 'Exalted ' + p[2]], n: p[0], arch: p[3], weapon: p[4], el: p[5], w: p[6].split('').map(Number) };
});

const NM = {
  human: [list('Al,Bran,Cor,Dar,Ed,Gar,Hal,Jor,Mar,Ser,Tam,Wil,Isa,Lyn,Mer'), list(',e,a,o,i,en,ar'), list('wyn,ric,den,na,ward,la,mund,beth,ton,lin')],
  elf: [list('Ae,Ela,Fae,Ith,Lor,Mir,Syl,Thae,Vae,Cae,Nim'), list('la,ri,the,ndi,sa,vo'), list('ril,wen,ior,dis,thas,leth,nor,iel')],
  dwarf: [list('Bar,Dur,Gim,Thor,Brun,Har,Kaz,Mor,Dag'), list('a,i,u,o'), list('din,grim,li,rek,bold,dur,nir,mund')],
  orc: [list('Gor,Mug,Ug,Zug,Krag,Gash,Dro,Brak,Ghar'), list('a,u,o'), list('thak,gash,nar,mok,zug,rok,kul')],
  goblin: [list('Nix,Snik,Grub,Zit,Rik,Pok,Fizz,Skab,Wik'), list('i,a,u'), list('kit,nik,zle,bo,rik,ggle')],
  gnome: [list('Fizz,Nim,Wib,Tink,Zook,Pim,Dib'), list('a,o,e'), list('wick,zle,bin,gle,nock,fizz')],
  draconic: [list('Ky,Rhaz,Tor,Sav,Bal,Dra,Vir'), list('ar,ex,or,ash,ak'), list('ion,th,kas,ryx,ax,ius')],
  beast: [list('Rakh,Sha,Tarn,Grr,Fen,Yar,Kesh'), list('a,i,e'), list('ra,ik,en,ash,uur,eth')],
  fey: [list('Pip,Wisp,Briar,Lun,Tan,Fenn,Moss'), list('e,a,i'), list('bell,thorn,dew,lyn,wing,let')],
  undead: [list('Mor,Vel,Cry,Ash,Sorr,Nec,Ghul'), list('a,e,o,u'), list('thos,wight,mourn,vane,drex,mor')],
  crystal: [list('Quar,Prism,Gal,Ory,Lume,Beryl,Cal'), list('i,a,e'), list('tz,lith,ix,line,ite,onyx')],
  giant: [list('Thun,Kor,Vaa,Gru,Hroth,Bal'), list('a,u'), list('dar,gen,rok,mun,gar')],
};
function genName(rng, style) {
  const s = NM[style] || NM.human;
  return cap((rng.pick(s[0]) + rng.pick(s[1]) + rng.pick(s[2])).toLowerCase());
}

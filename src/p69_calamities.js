// ---------- twenty more calamities: their names, their Heralds, their lore ----------
const CX = (id, name, el, col, acc, adj, h, b, r, w, c, s, a, o, ti, lair, ev, end) => {
  CAL.push({ id, name, el, col, acc, adj: list(adj), h: list(h), b: list(b), r: list(r), w: list(w), c: list(c), ti: list(ti), lair: list(lair), ev, end });
  EXTRA_NAMES[id] = { s: list(s), a: list(a), o: list(o) };
};
CX('rust', 'the Rust-Rot Epiphany', 'steel', ['#7a4a2e', '#8a5a3a', '#5a3a28'], '#6af0b8', 'Rusted,Corroded,Flaking,Verdigris,Oxidized,Pitted',
  'Scrapwalker,Rust Knight,Flake-Husk', 'Rust Hound,Scrap Jackal,Iron-Pox Cur', 'Scrap Colossus,Boiler Brute,Girder Giant', 'Rust Mote,Flake Wraith,Tetanus Shade', 'Verdigris Mite,Scrap Spider,Flange Beetle',
  'Rust Wyrm,Chain Serpent,Scrap Eel', 'Rust Kite,Scrap Crow,Flake Harpy', 'Rust Ooze,Oil Sludge,Verdigris Slime',
  'the Arch-Oxidizer,the Core of Flakes,the Rust Saint', 'the Collapsed Foundry,the Scrapyard Cathedral',
  '{H} breathed on the first iron and it wept orange. The plague spread from blade to hinge to bone, until the cities groaned like rusting ships.',
  'The last flake falls. Somewhere a smith lifts a hammer and finds it whole.');
CX('veins', 'the Eclipse of Veins', 'blood', ['#6a2230', '#8a2a3a', '#4a1822'], '#ff3a5a', 'Veined,Clotted,Pulsing,Anemic,Arterial,Bloodshot',
  'Pulse-Cultist,Vein Knight,Bled Pilgrim', 'Leech-Hound,Vein Stalker,Clot Wolf', 'Aortic Brute,Flesh Juggernaut,Clot Titan', 'Anemic Specter,Pulse Wraith,Red Haze', 'Capillary Weaver,Vein Spider,Clot Tick',
  'Artery Wyrm,Vein Serpent,Clot Eel', 'Flesh Gargoyle,Vein Bat,Clot Harpy', 'Thrombus Ooze,Plasma Slime,Clot Mass',
  'the Heart of the Eclipse,the Sanguine Sun,the Pulse-Lord', 'the Beating Cathedral,the Ventricle Throne',
  '{H} opened a wound in the sky. A web of veins spread across the sun until it went dark, and now warm red rain falls on every roof.',
  'The great heart stops. The rain turns clear, and the sun bleeds through the veins until it burns them away.');
CX('glassfrost', 'the Frost-Glass Regolith', 'frost', ['#6a8aa8', '#8ab0c8', '#4a6a88'], '#bff4ff', 'Prismatic,Shard-Clad,Refracted,Glassbitten,Splintered,Paned',
  'Pane Sentinel,Shard Knight,Glass Husk', 'Prism Stalker,Shardback Hound,Glass Wolf', 'Cryo-Titan,Glacier Golem,Pane Giant', 'Refraction Wraith,Prism Ghost,Shard Shade', 'Shard Mite,Glass Spider,Crystal Tick',
  'Shard Wyrm,Prism Serpent,Glass Eel', 'Shard Kite,Glass Raven,Prism Hawk', 'Slush Ooze,Glass Slime,Rime Mass',
  'the Glass Sovereign,the Master of the Sharp Gale,the Prism King', 'the Throne of Panes,the Shattered Spire',
  '{H} shattered the sky. It fell as razor-glass and froze where it landed, and every living thing it touched was sealed in a clear, cold tomb.',
  'The glass stops falling. Sunlight shines through the frozen tombs and, one by one, they melt.');
CX('quake', 'the Somber Quake', 'earth', ['#4a4a50', '#5a5a60', '#2e2e34'], '#8ab8ff', 'Weeping,Sorrowful,Fault-Torn,Brine-Black,Grieving,Sunken',
  'Tear-Drenched Shambler,Mourner,Sorrow Knight', 'Silt-Vein Hound,Grief Hound,Fault Jackal', 'Sorrow-Stitched Brute,Tectonic Titan,Weeping Giant', 'Brimstone Mourner,Tear Wraith,Grief Shade', 'Fault-Line Crawler,Silt Spider,Rift Beetle',
  'Fault Wyrm,Tear Serpent,Silt Eel', 'Grief Crow,Mourning Harpy,Silt Gull', 'Abyssal Sludge,Black Brine,Tear Ooze',
  'the Weeping Mother Lode,the Sobbing Mountain,the Lady of the Fault', 'the Lake of Black Tears,the Grieving Pit',
  '{H} wept, and the earth wept with her. The ground turned to black brine and swallowed whole cities into pits that echo with crying.',
  'The weeping stops. The ground firms beneath your feet, and for the first time in months it is just ground.');
CX('voidweed', 'the Void-Weed Inundation', 'void', ['#2a2238', '#3a2e4a', '#1a1626'], '#c08aff', 'Overgrown,Star-Thorned,Nebula,Root-Bound,Hollow-Bloom,Midnight',
  'Stellar-Spore Husk,Thorn Knight,Root Husk', 'Root-Bound Chimera,Thorn Hound,Nebula Wolf', 'Gristle-Seed Construct,Bramble Giant,Root Colossus', 'Petal Wraith,Starseed,Nebula Wisp', 'Thorn-Swarm Beetle,Vine Spider,Seed Tick',
  'Vine Serpent,Thorn Wyrm,Root Eel', 'Thorn Moth,Seed Crow,Petal Harpy', 'Sap Ooze,Nectar Slime,Root Mass',
  'the World-Root Matriarch,the Overgrowth Sovereign,the Star-Eating Bloom', 'the World-Root,the Black Arbor',
  '{H} took root in a fallen star. Midnight vines with thorns that eat the light spread over forest and field, and the animals inside are only hollow flowers now.',
  'The black vines wither. Under them, green shoots that remember what grass looks like.');
CX('pyre', 'the Sunken Pyre', 'fire', ['#2a3a44', '#3a2a28', '#1e2a30'], '#ff7a2a', 'Scalding,Boiling,Steam-Wreathed,Hydrothermal,Ashen-Wet,Magma-Veined',
  'Scalding Revenant,Boil-Knight,Trench Husk', 'Coral-Flame Kelpie,Steam Hound,Scald Wolf', 'Magma-Crab Vanguard,Vent Giant,Basalt Brute', 'Steam-Vent Siren,Scald Wraith,Vapour Shade', 'Hydrothermal Lurker,Vent Crab,Boil Tick',
  'Abyssal Boiler-Eel,Magma Serpent,Steam Wyrm', 'Ash Gull,Steam Harpy,Cinder Tern', 'Oily Sludge Tide,Tar Ooze,Brine Boil',
  'the Magma-Core Leviathan,the Sunken Emperor,the Lord of the Boiling Deep', 'the Boiling Trench,the Drowned Caldera',
  '{H} split the sea floor open. Magma met the ocean, and the bays boiled white, and things that should have been cooked alive crawled out of the steam.',
  'The steam clears. The sea is only the sea again, cold and grey and wonderful.');
CX('tick', 'the Clockwork Famine', 'storm', ['#7a6038', '#5a5a5a', '#8a7048'], '#d8b8ff', 'Ticking,Wound,Stuttering,Hollowed,Mainspring,Rusted-Gear',
  'Hollow Automaton,Pendulum Stalker,Wind-Up Soldier', 'Mainspring Hound,Gear Jackal,Coil Wolf', 'Hydraulic Piston Brute,Clock Titan,Gear Colossus', 'Brass Horn Siren,Tick Ghost,Lost Second', 'Gear-Weaver Arachnid,Cog Spider,Escapement Mite',
  'Chain Serpent,Spring Wyrm,Gear Eel', 'Saw-Winged Scavenger,Clock Crow,Gear Moth', 'Vitriol Cask,Oil Slick,Quicksilver Mass',
  'the Grand Chronarch,the Last Second,the Clock at the End', 'the Stopped Tower,the Hall of Pendulums',
  '{H} stopped the world’s clock and demanded payment for every second it moved again. Living things paid in heat and motion until they were dry, ticking toys.',
  'Every clock in the land strikes at once, and then they all keep time. Ordinary, boring, perfect time.');
CX('starfall', 'the Star-Fall Cataclysm', 'radiant', ['#3a3048', '#4a3a2a', '#2a2440'], '#7ae8ff', 'Fallen,Irradiated,Meteoric,Gravity-Bent,Plasma-Burnt,Comet-Struck',
  'Plasma Walker,Singularity Herald,Star-Burnt Husk', 'Corona Hound,Comet Wolf,Crater Jackal', 'Asteroid Juggernaut,Pulsar Sentinel,Meteor Titan', 'Dark-Matter Horror,Plasma Wisp,Star Ghost', 'Gravity-Web Spider,Crater Mite,Orbit Beetle',
  'Comet Serpent,Plasma Wyrm,Orbit Eel', 'Corona Drake,Comet Hawk,Star Raven', 'Plasma Ooze,Stardust Slime,Molten Ore',
  'the Core-Devourer,the Star-Eater,the Dead Sun', 'the Impact Crater,the Fallen Observatory',
  '{H} pulled the dead stars down. Meteors rain on every horizon, gravity bends in the craters, and the things that rode the stars down are hungry.',
  'The last star falls into the sea and goes out. Above you, the night is full of stars that stay where they belong.');
CX('dust', 'the Endless Dust Veil', 'earth', ['#8a7e6a', '#a89a80', '#6a6050'], '#e8d8a8', 'Calcified,Dust-Choked,Mummified,Bone-Dry,Sirocco,Bleached',
  'Bone-Dust Shambler,Mummified Centurion,Dust Husk', 'Calcified Hound,Bone Jackal,Dune Wolf', 'Arid Titan,Sandstone Brute,Obelisk Giant', 'Sirocco Wraith,Mirage Siren,Dust Ghost', 'Dune-Weaver Beetle,Scorpion-Mimic,Scarab Swarm',
  'Dune Serpent,Sand Wyrm,Bone Asp', 'Bone Vulture,Dust Kite,Carrion Hawk', 'Dust Ooze,Silt Slime,Bone Mud',
  'the Pharaoh of the Shifting Waste,the Hourglass King,the Lord of Decay', 'the Sunken Pyramid,the Tomb of Sand',
  '{H} turned the great hourglass on its side. Grey bone-dust now blows forever, blinding the land and drying every corpse into a patient soldier.',
  'The wind stops. The dust settles like snow and, for the first time in a year, you can see the horizon.');
CX('velvet', 'the Velvet Night', 'shadow', ['#1e1a2a', '#2a2436', '#141018'], '#e8e0a0', 'Lightless,Muffled,Sightless,Velvet,Hushed,Gloom-Born',
  'Echolocating Stalker,Blind Oracle,Hush Knight', 'Gloom Hound,Echo Wolf,Hush Jackal', 'Muffled Brute,Dark Colossus,Velvet Giant', 'Phantasm of the Gloom,Hush Wraith,Blind Ghost', 'Shadow-Weaver Arachnid,Dark Mite,Hush Spider',
  'Gloom Serpent,Velvet Wyrm,Dark Eel', 'Bat-Winged Imp,Night Bat,Hush Owl', 'Choking Velvet Sludge,Ink Ooze,Dark Mass',
  'the Unseen Maw,the Eclipse Beast,the Sovereign of Blackness', 'the Lightless Cathedral,the Velvet Pit',
  '{H} swallowed the light. Lanterns gutter, the sun is a rumour, and things that hunt by sound and heartbeat walk the roads.',
  'Light returns all at once. People weep in the streets, blinking at a sun that never looked so bright.');
CX('gilded', 'the Gilded Rot', 'radiant', ['#a8822a', '#c8a040', '#7a5a1a'], '#fff0a0', 'Gilded,Midas-Touched,Golden,Pyrite,Gold-Plated,Treasured',
  'Gold-Plated Revenant,Crowned Automaton,Gilt Knight', 'Alchemical Pyrite Beast,Gold Hound,Midas Wolf', 'Statue Brute,Vault Golem,Gold Colossus', 'Treasurer’s Wraith,Midas-Touched Sprite,Coin Ghost', 'Pyrite Beetle,Gold Spider,Coin Mite',
  'Gilded Serpent,Jewel Wyrm,Gold Asp', 'Statue-Gargoyle,Gold Raven,Gilt Hawk', 'Liquid Gold Ooze,Molten Coin,Gilt Slime',
  'the Sovereign of the Solid Vault,the Midas King,the Gold That Walks', 'the Solid Vault,the Gilded Throne',
  '{H} touched the crown, and the crown touched everything. Soil, water, skin and bone are turning to heavy gold, and a whole kingdom stands frozen in it.',
  'The gold softens and falls away like old paint. Underneath, the people take their first breath in a year.');
CX('sonic', 'the Sonic Shatter', 'storm', ['#5a4a6a', '#8a5a3a', '#3a3a5a'], '#9ae8ff', 'Resonant,Shrieking,Ringing,Deafening,Harmonic,Fractured',
  'Bell-Chested Executioner,Vibration Stalker,Bell Knight', 'Echo Hound,Shriek Wolf,Hum Jackal', 'Acoustic Titan,Crystal-Diapason Construct,Gong Brute', 'Resonance Wraith,Screaming Siren,Hum Ghost', 'Harmonic Swarm,Tuning Spider,Chime Beetle',
  'Sonic-Wave Drake,Hum Serpent,Chord Wyrm', 'Shriek Bat,Bell Crow,Chime Harpy', 'Humming Ooze,Glass Slime,Echo Mass',
  'the Maestro of the Fractured Ear,the Conductor,the Endless Note', 'the Bell Cathedral,the Shattered Organ',
  '{H} struck one note from deep in the earth and never let it end. Glass shatters, teeth rattle loose, and sound itself has learned to cut.',
  'The note ends. The silence is so deep you can hear your own heart, and it is beautiful.');
CX('bog', 'the Bog of Forgotten Names', 'venom', ['#3a4a3a', '#4a5038', '#2a3428'], '#9affc8', 'Nameless,Mud-Drowned,Mire,Forgotten,Peat-Black,Lost',
  'Nameless Wanderer,Drowned Knight,Mud Husk', 'Bog Hound,Mire Wolf,Peat Jackal', 'Drowned Giant,Mire Brute,Peat Colossus', 'Will-o’-the-Wisp,Silt-Witch,Lost Name', 'Peat-Muck Lurker,Leech-Swarm,Mire Spider',
  'Mire Serpent,Leech Wyrm,Peat Eel', 'Bog Heron,Mire Crow,Marsh Harpy', 'Peat Ooze,Mud Slime,Bog Mass',
  'the Archivist of the Muddy Ledger,the Hollow Sovereign,the Name-Thief', 'the Drowned Library,the Muddy Ledger',
  '{H} began to write down every name in the land, and as each was written the mud took the one who owned it. Hollow wanderers drift through the mist, looking for who they were.',
  'The ledger burns. Across the marsh, a hundred voices remember their names at once.');
CX('glassstorm', 'the Glass-Storm Horizon', 'radiant', ['#a8905a', '#8a8070', '#c8b080'], '#ffd890', 'Scoured,Silica,Amber-Lit,Sandblasted,Refractive,Glass-Edged',
  'Silica Stalker,Amber Knight,Glass Husk', 'Silica Hound,Sand Wolf,Glass Jackal', 'Colossal Glass Titan,Amber-Core Construct,Dune Golem', 'Sandstorm Wraith,Mirage Demon,Glare Ghost', 'Sand Mite,Glass Scorpion,Silica Beetle',
  'Dune-Cracking Worm,Sand Wyrm,Glass Serpent', 'Glass-Winged Vulture,Sand Kite,Amber Hawk', 'Refractive Ooze,Molten Glass,Sand Slime',
  'the Glass Emperor,the Lens of Scouring,the Burning Eye', 'the Glass Ziggurat,the Lens Throne',
  '{H} raised a lens the size of a mountain. Now the sky is amber, the wind is made of glass, and whole armies melt into slag where its light falls.',
  'The great lens cracks. The wind dies, the sand settles, and the sky is blue again from end to end.');
CX('mycel', 'the Parasitic Bloom', 'venom', ['#4a2a5a', '#6a3a6a', '#3a2a3a'], '#d07aff', 'Spore-Burst,Mycelial,Cap-Headed,Hive-Bound,Glowing,Infested',
  'Spore-Burst Husk,Cap-Head Soldier,Mycelium Stalker', 'Fungal Chimera,Spore Hound,Cap Wolf', 'Cap-Head Brute,Blighted Tree-Sentinel,Mushroom Giant', 'Glowing Spore Swarm,Spore Wisp,Hive Ghost', 'Vine-Weaver Arachnid,Spore Tick,Cap Beetle',
  'Mycel Serpent,Root Wyrm,Spore Eel', 'Spore Moth,Cap Crow,Hive Bat', 'Spore Ooze,Mycel Slime,Hive Mass',
  'the Mycelial Overlord,the Central Cap,the Hive-Mind Sovereign', 'the Hive Under the Mountain,the Central Cap',
  '{H} woke beneath the mountains and reached up. Glowing purple threads cover the cities now, and the infected walk in perfect step, breathing spores.',
  'The purple light goes out across the land at once. The infected sit down where they stand and, slowly, wake up.');
CX('foundry', 'the Molten Foundry', 'fire', ['#2a2420', '#3a2a22', '#4a3a30'], '#ff8a20', 'Molten,Slag-Caked,Forged,Furnace-Fed,Anvil-Struck,Smelted',
  'Slag-Heap Shambler,Anvil-Caster Fiend,Forge Knight', 'Furnace Hound,Slag Wolf,Ember Jackal', 'Hydraulic Hammer-Brute,Forge Titan,Anvil Giant', 'Cinder-Sprite Swarm,Forge Spirit,Spark Ghost', 'Furnace Beetle,Slag Spider,Ember Mite',
  'Slag Serpent,Molten Wyrm,Lava Eel', 'Molten-Core Gargoyle,Spark Hawk,Cinder Crow', 'Smelting Ooze,Liquid Steel,Slag Slime',
  'the Arch-Forge Titan,the Eternal Hearth,the Master Smith', 'the Continental Anvil,the Great Furnace',
  '{H} lit the world’s core as a forge. Lava runs through the streets like canals, and automated overseers hammer out weapons for a war at the end of the world.',
  'The great furnace goes cold. The streets cool to black glass, and children chalk pictures on them.');
CX('echo', 'the Hollow Echo', 'shadow', ['#8a8a9a', '#6a6a80', '#a8a8b8'], '#c8b8ff', 'Mirrored,Faceless,Echoing,Repeated,Silvered,Mimic',
  'Doppelgänger Stalker,Labyrinth Warden,Faceless Knight', 'Echo-Mimic Beast,Mirror Hound,Copy Wolf', 'Labyrinth Brute,Mirror Golem,Glass Colossus', 'Mirror-Image Wraith,Echo Ghost,Static Shade', 'Static-Noise Swarm,Mirror Spider,Echo Mite',
  'Mirror Serpent,Echo Wyrm,Silver Eel', 'Mirror Crow,Echo Harpy,Static Moth', 'Distorted Reflection Ooze,Quicksilver,Mirror Slime',
  'the Faceless Mirror Sovereign,the Prism Lord of Lies,the One Who Repeats', 'the Infinite Hall,the House of Mirrors',
  '{H} cracked the mirror between the world and its reflection. Rooms repeat, roads loop back, and things wearing your friends’ voices call to you from the dark.',
  'The mirrors crack and go dull. Every road leads somewhere again, and every friend is only themselves.');
CX('drought', 'the Starving Sea', 'fire', ['#a8865a', '#8a6a48', '#c8a878'], '#ffb050', 'Desiccated,Salt-Encrusted,Parched,Bone-Dry,Sun-Cracked,Thirsting',
  'Desiccated Mariner,Salt Knight,Dry Husk', 'Salt-Encrusted Shark-Beast,Dust Hound,Salt Jackal', 'Bone-Dry Leviathan,Salt-Crystal Golem,Dune Brute', 'Dust-Storm Wraith,Mirage-Water Siren,Thirst Ghost', 'Arid-Crust Crawler,Salt Spider,Crack Beetle',
  'Salt Serpent,Dry Eel,Sand Wyrm', 'Dust Gull,Salt Vulture,Dry Kite', 'Brine Crust,Salt Slime,Mud Ooze',
  'the Great Desiccator,the Sun-Parched King,the Drought Sovereign', 'the Salt Throne,the Dry Harbour',
  '{H} drank the sea in a single night. The oceans are white salt flats now, leviathans rot in the dust, and every well is a battlefield.',
  'Rain. Actual rain. People stand in it with their mouths open, laughing, while the rivers find their old beds.');
CX('deep', 'the Abyssal Deep-Shift', 'tide', ['#1e3038', '#2a3a40', '#14242a'], '#5affe8', 'Abyssal,Pressure-Crushed,Bioluminescent,Trench-Born,Lightless,Deep',
  'Pressure-Crushed Revenant,Deep-Sea Angler Stalker,Trench Knight', 'Angler Hound,Trench Wolf,Lure Jackal', 'Hydro-Pressure Construct,Trenched Leviathan,Deep Brute', 'Abyssal Siren,Lure Wisp,Deep Ghost', 'Chitinous Trench-Crawler,Isopod,Deep Spider',
  'Trench Eel,Gulper Serpent,Abyss Wyrm', 'Deep Gull,Lure Moth,Trench Harpy', 'Bioluminescent Jelly-Swarm,Deep Ooze,Brine Pool',
  'the Leviathan of the Rift,the Sovereign of the Trench,the Many-Jawed', 'the Rift Gate,the Trench Palace',
  '{H} turned the world upside down. The ocean floor rose into the sky, black and freezing, and the upper world sank into crushing dark lit only by lures.',
  'The trench closes like a wound healing. Sunlight falls on the land, warm and heavy, and nobody minds.');
CX('feathers', 'the Eclipse of Feathers', 'storm', ['#2a2a30', '#4a4038', '#1a1a1e'], '#ffb040', 'Black-Winged,Carrion,Bone-Beaked,Talon-Footed,Feathered,Shrieking',
  'Talon-Footed Brute,Harpy Knight,Feather-Shield Guardian', 'Winged Chimera,Bone-Beak Stalker,Crow Hound', 'Feather Giant,Roost Colossus,Talon Titan', 'Harpy Wraith,Siren of the High Roost,Feather Ghost', 'Carrion Mite,Bone Beetle,Quill Spider',
  'Feather Serpent,Quill Wyrm,Crow Eel', 'Carrion-Crow Swarm,Iron Raven,Roc Hawk', 'Carrion Ooze,Bone Slime,Feather Mass',
  'the Roc-King of the Eclipse,the Avian Sovereign,the Wings That Blot the Sun', 'the High Roost,the Bone Aerie',
  '{H} called the birds. Billions of black wings choke the sky, and whole kingdoms are stripped to white bone in an afternoon.',
  'The flocks scatter and are gone. Sunlight floods a sky so empty and blue it hurts to look at.');

// ---------- every new chapter brings a calamity it has not had before ----------
function calPick(seed, chapter) {
  const order = new RNG(seed + '|calorder').shuffle(CAL.map((c) => c.id)), byId = (id) => CAL.find((c) => c.id === id);
  const own = G && G.ext && seed === G.seed && (G.ext.calSeed === undefined || G.ext.calSeed === seed);
  if (!own) return byId(order[(chapter - 1) % order.length]);
  const e = G.ext;
  if (e.calSeed === undefined) { e.calSeed = seed; e.calMap = e.calMap || {}; if (G.restoring) e.calLegacy = G.chapter; } // saves from before: keep their old calamities
  e.calMap = e.calMap || {};
  if (e.calMap[chapter] && byId(e.calMap[chapter])) return byId(e.calMap[chapter]);
  let c;
  if (e.calLegacy && chapter <= e.calLegacy) c = CAL[Math.floor(new RNG(seed + '|cal' + chapter).next() * 8)];
  else { const used = new Set(Object.keys(e.calMap).filter((k) => +k !== chapter).map((k) => e.calMap[k])); c = byId(order.find((id) => !used.has(id)) || order[(chapter - 1) % order.length]); }
  e.calMap[chapter] = c.id;
  return c;
}
genChapter = function (seed, chapter, race, cls, origin) {
  const rng = new RNG(seed + '|chapter' + chapter);
  const cal = calPick(seed, chapter);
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
};

// ---------- what the Heralds say, what the villagers whisper ----------
Object.assign(HERALD_BY_CAL, {
  rust: ['Everything ends as rust, ember. I am only honest about it.', 'Your sword is already dying. Listen — it sighs.', 'I was a smith once. I loved iron so much I let it rest.', 'The Epiphany came to me in a flake of red. It will come to you too.', 'Hinges, nails, blades, bones. All of it returns to dust.', 'Do you feel it itching in your joints? That is the truth arriving.', 'I burn the old metal in my core. Yours will make good fuel.', 'Your armour is a promise rust always breaks.', 'Polish all you like. I am patient.', 'Every cathedral of iron becomes my scrapyard in the end.'],
  veins: ['Listen. Can you hear it beat? That is the sky’s heart.', 'Every drop of rain is a gift from me.', 'The sun was cold and selfish. I gave it a pulse.', 'Your blood and mine are the same river.', 'I stretched my veins across the heavens so the world would never be lonely.', 'Bleed for me and you will never be forgotten.', 'The eclipse is not darkness. It is a heart closing its eyes.', 'Your companions’ hearts are racing. How sweet.', 'Every artery in this land runs to me.', 'Thump. Thump. Thump. That is the sound of the end.'],
  glassfrost: ['Look at you, all warmth and mess. I can fix that.', 'The sky was a lie. I broke it to show you.', 'Every shard is a perfect, clear thought.', 'I will set you in glass, and you will be beautiful forever.', 'The cold makes everything honest. Look how you shake.', 'Light bends to me. So will you.', 'My tombs are full of people who stopped struggling.', 'Clarity, ember. Clarity is cold.', 'You are a smudge on my window.', 'The gale carries a million blades. All of them know your name.'],
  quake: ['Do you hear the earth weeping? It weeps for you.', 'I lost everything, so the world lost everything with me.', 'Every sob of mine is a city falling.', 'Come down into the black tears. It is quiet there.', 'Grief is heavier than stone. I would know.', 'My children are buried under these mountains. Yours will join them.', 'The ground is only sorrow that forgot to move.', 'I cannot stop crying. So the earth cannot stop shaking.', 'Your footsteps hurt me. Stop walking.', 'Mourn with me, or be mourned.'],
  voidweed: ['The stars were seeds, ember. I planted them.', 'Root, bloom, consume. It is the oldest prayer.', 'Your forests were so small. Now they reach the ionosphere.', 'The thorns drink light. They will drink you too.', 'Every beast in my garden is a flower now. Hollow and lovely.', 'You breathe my pollen with every word you speak.', 'I am the mother of the black orchard.', 'Lie down. The roots will hold you.', 'Your sky is choking, and it has never looked more alive.', 'Cut me down and a thousand of me grow back.'],
  pyre: ['The sea was too cold. I warmed it for you.', 'Steam is just the ocean screaming.', 'I was crowned in the trench where fire meets water.', 'Your blood will boil long before you drown.', 'Every bay is my cauldron.', 'The deep has always burned. You were only too shallow to notice.', 'Breathe the steam, little one. It is my breath.', 'My veins pump the world’s fire through the frozen dark.', 'The fish cooked in their schools. You will cook in yours.', 'I sweep my tail and an entire coast boils.'],
  tick: ['Tick. Tick. You are behind schedule.', 'Every second you move costs you. I am collecting.', 'You were a clock all along. I simply wound you.', 'Time is food. You are starving.', 'I stopped the world and it was finally quiet.', 'Your heart has a limited number of beats. I own them now.', 'The Great Tick does not stop for heroes.', 'Wind down, little toy. Wind down.', 'I am in every pendulum in the land.', 'Your future is a gear I have already removed.'],
  starfall: ['I ate a sun. You are a snack.', 'The stars fell because I called them home.', 'Gravity bows to me. So will you.', 'Look up. Every light up there is falling toward you.', 'I am made of dead suns and the hole where they went.', 'Your world is one more horizon to swallow.', 'Plasma does not hate you. It simply burns.', 'The sky is an orchard and I am harvesting.', 'Your gods were stars. I have eaten them.', 'Everything collapses eventually. I am eventually.'],
  dust: ['The sands of your hourglass are mine to tip.', 'Decay is patience, and I have all of it.', 'I preserved my people perfectly. They are still loyal.', 'Breathe. That grey in your lungs is your ancestors.', 'Every kingdom becomes a tomb. I only hurry them.', 'Gold and bone. That is all that lasts.', 'I can make a second last a thousand years. Or a thousand years a second.', 'Your flesh is a garment. Mine wore out long ago.', 'The wind remembers every name I buried.', 'Bow to the Pharaoh, or be buried beneath him.'],
  velvet: ['Shh. I can hear your heartbeat from here.', 'Light was a lie you told yourselves.', 'I do not need eyes. I have thousands, and none of them see.', 'Your courage flickers. I smell it going out.', 'Every lantern you light is a bell calling me.', 'The dark is not empty. It is full of me.', 'Close your eyes. It makes no difference now.', 'Fear has such a lovely warmth.', 'I swallowed the sun. It was small and bright and gone.', 'Run if you like. I hear every step.'],
  gilded: ['Why weep? You will be worth so much more.', 'Gold never ages, never sickens, never betrays.', 'I give every subject a statue. They are the statue.', 'Touch my hand, ember. Become precious.', 'My treasury is a kingdom, and my kingdom is a treasury.', 'Your blood is so cheap. Let me improve it.', 'Midas wept. I learned to love it.', 'The rot is golden. Nothing has ever been so beautiful.', 'Every coin in the land jingles for me.', 'You will gleam in my hall for a thousand years.'],
  sonic: ['Can you hear it? The note under the world?', 'Your bones are tuning forks. Let me play them.', 'Silence was a disease. I cured it.', 'Every scream is a chord in my symphony.', 'I conduct the earth, and the earth cracks in time.', 'Your heartbeat is out of tempo. I will correct it.', 'Glass, stone, flesh: everything shatters at the right pitch.', 'Hum along. It hurts less if you hum.', 'The final movement begins now.', 'Your ears will bleed before your blade lands.'],
  bog: ['What was your name again? It is on the tip of my tongue.', 'I keep a ledger. You are written in it already.', 'The mud is hungry for who you were.', 'Your companions will forget you before nightfall.', 'Names are heavy. Let me carry yours.', 'Every wanderer here was a hero once. Ask them. They cannot answer.', 'I have read every page of you.', 'The mist does not steal. It borrows forever.', 'Sign here, in the mud, and rest.', 'You came to end me. Who are you, again?'],
  glassstorm: ['Stand in my light, ember. Become glass.', 'The sun is a weapon. I only aimed it.', 'Every grain of this storm is a blade.', 'Armies melt into slag beneath my gaze.', 'I see everything through my lens. Mostly, I see ash.', 'Your skin will scour away before you reach me.', 'Amber skies, amber eyes, amber everything.', 'I focus the noon until it is a needle.', 'The horizon is mine. It burns.', 'Kneel in the sand. It will polish you.'],
  mycel: ['We are many. We are one. We are hungry.', 'Your mind is so lonely. Join us.', 'Every spore is a thought I am thinking.', 'The infected do not suffer. They agree.', 'I am in the soil, the walls, the bread, the breath.', 'Purple light, purple dreams. Sleep.', 'Your companions are already half ours.', 'The network sees through a million eyes.', 'Cut a thread and the web grows ten.', 'Bloom, ember. Bloom.'],
  foundry: ['The world is ore. I am the hammer.', 'Every city is a crucible now.', 'I forge weapons for a war at the end of time.', 'Your bones would make fine nails.', 'Stand on the anvil, little blade. Let me temper you.', 'Lava is the blood of the earth. I opened its veins.', 'The furnace is never full.', 'My overseers do not sleep, do not rest, do not stop.', 'You will be slag before you are a hero.', 'Hear the hammer? That is the heartbeat of the end.'],
  echo: ['Did you hear your friend call your name? That was me.', 'I wear the faces of everyone you lost.', 'Turn around. You have been here before.', 'Which of your companions is real? Are you sure?', 'I have no face, so I borrow yours.', 'Every room repeats. Every road loops. Every scream echoes.', 'Your fears are my favourite masks.', 'Look into me and see yourself, broken.', 'The mirror cracked. I climbed out.', 'You. You. You. You. You.'],
  drought: ['Thirsty? So was I. I drank the sea.', 'Water is a luxury the world no longer affords.', 'Your blood is the last river in this land.', 'The leviathans begged for the tide. I gave them dust.', 'Salt preserves. Salt remembers. Salt is all.', 'The sun is my crown and it is very heavy.', 'Every well is a grave I have not filled yet.', 'Your tears dry before they fall. How efficient.', 'I am the heat at noon and the crack in the earth.', 'Drink, ember. Oh. There is nothing left.'],
  deep: ['The pressure here would crush a mountain. Welcome.', 'Follow the light, little fish.', 'I have a thousand teeth and I am smiling with all of them.', 'Your sky is my seabed now.', 'The deep was never empty. It was waiting.', 'Every lure is a promise. Every promise is a jaw.', 'You breathe so loudly for something so small.', 'Down here, the cold is a crown.', 'The trench opened to let me out. It will close over you.', 'Swim to the lights. They are so warm.'],
  feathers: ['Look up, ember. That is my shadow.', 'The flock is hungry and the flock is endless.', 'Bones are clean. Bones are honest. Bones are all that is left.', 'Every wingbeat of mine is a storm.', 'Your kingdoms were picnics for my children.', 'Iron feathers, iron talons, iron hunger.', 'The sky is mine. You may keep the ground. Briefly.', 'A billion eyes watch you from above.', 'I will pick your city clean by noon.', 'Run. They love it when you run.'],
});
Object.assign(CAL_NARR, {
  rust: ['Hinges scream and snap in every doorway.', 'Swords crumble in their scabbards overnight.', 'A man coughed up flakes of rust at the market and could not stop.', 'The bridges groan like dying animals.', 'Green dust gathers in the corners of every forge.'],
  veins: ['Warm red rain falls every evening.', 'Through the eclipse, you can see something pulse.', 'Wells run pink, then dark.', 'Veins grow across the walls of houses like ivy.', 'Everyone hears a heartbeat at night, and it is never their own.'],
  glassfrost: ['Glass rain falls from a clear sky and freezes where it lands.', 'Whole families stand sealed in ice in their kitchens.', 'The aurora never leaves now, even at noon.', 'Every surface is sharp. Every step crunches.', 'Light comes from everywhere at once, splitting into colours.'],
  quake: ['The ground sobs under your feet at night.', 'Black brine seeps up through cellar floors.', 'A whole town sank into the earth last week. You can still hear the bells.', 'Statues in the temples have begun to weep.', 'Nobody sleeps; the tremors come every hour.'],
  voidweed: ['Black vines with thorns like stars cover the roads.', 'Animals walk the woods hollow, flowers blooming from their eyes.', 'The sky is choked with spore-pods at dusk.', 'Gardens grow overnight, and the gardeners vanish into them.', 'The great tree is visible from every hill now.'],
  pyre: ['The bays boil and the beaches steam.', 'Fishing boats come back cooked to the waterline.', 'Hot ash rains into the sea and hisses for hours.', 'Coral that burns like coal washes up on the shore.', 'Sea serpents with glowing veins thrash in the shallows.'],
  tick: ['Every clock in the land runs a different time.', 'People freeze mid-step for whole minutes, then go on.', 'Children’s toys wind themselves at night.', 'The famine is real: eat, and you are still empty.', 'Somewhere under the city, a great pendulum swings.'],
  starfall: ['Meteors fall every night like burning rain.', 'Near the craters, rocks float a hand above the ground.', 'Things with too many limbs crawled out of the last impact.', 'Compasses spin and stars move in the wrong directions.', 'A second sun rose last week. It was falling.'],
  dust: ['The grey wind never stops.', 'Corpses dry into mummies in a single day.', 'People wrap their faces and still cough bone-dust.', 'An hourglass the size of a tower was seen in the storm.', 'Old soldiers in clay-baked armour march out of the dunes.'],
  velvet: ['Lanterns die the moment they are lit.', 'People hold hands in the street so as not to lose each other.', 'Things in the dark answer when you call out.', 'The sun has not risen in forty days.', 'You can hear wings, always, just above you.'],
  gilded: ['A farmer turned to gold mid-harvest, scythe raised.', 'Rivers run thick and yellow and heavy.', 'Rich men weep: their gold multiplies and kills them.', 'Statues that were people stand in every square.', 'Fairy-light glitters on everything, and everything it touches stiffens.'],
  sonic: ['A hum rises from the ground that never stops.', 'Every window in the city shattered at once.', 'People bleed from the ears and laugh, because they cannot hear themselves.', 'Bells ring with no one to ring them.', 'The cathedral organ plays by itself, louder each night.'],
  bog: ['The mist steals your name if you step into the mud.', 'Wanderers drift through the marsh, unable to say who they are.', 'Lights dance over the water and lead people in.', 'Libraries rot; the ink runs into the soil.', 'Mothers write their children’s names on their arms each morning.'],
  glassstorm: ['The sky is amber from horizon to horizon.', 'Sandstorms of fine glass strip paint and skin alike.', 'A beam of light the width of a river burned a city to glass.', 'Mirages show oases that cut you when you reach them.', 'The dunes sing with grinding glass.'],
  mycel: ['Purple threads cover the walls of every house.', 'The infected walk in step, breathing out glowing spores.', 'Mushrooms grow from the dead within the hour.', 'The night glows violet now.', 'People hear a single voice in the hum of the spores.'],
  foundry: ['Lava runs through the streets like canals.', 'Automated overseers hammer in the market square, day and night.', 'The air tastes of iron and smoke.', 'Gargoyles of molten stone perch on every spire.', 'The volcano at the centre of the world never stops roaring.'],
  echo: ['Your friend calls from the next room; your friend is beside you.', 'Roads loop back on themselves.', 'Mirrors show rooms that are not there.', 'Faceless dolls appear on doorsteps.', 'Echoes answer before you speak.'],
  drought: ['The sea is gone. Salt flats stretch past the horizon.', 'Leviathans rot in the dust where the harbour used to be.', 'Every well is guarded, and some guards are skeletons.', 'Mirages of water drive people mad.', 'The heat cracks the earth into hexagons.'],
  deep: ['The sky is black water now, lit by drifting lures.', 'The pressure makes your ears ring and your bones ache.', 'Jellyfish drift over the fields, glowing blue.', 'Anglers with lantern lures stalk the roads at noon.', 'A great gate rose from the trench, and it is open.'],
  feathers: ['The sky is black with birds.', 'Whole herds are stripped to bone in an hour.', 'Feathers fall like snow and cut like knives.', 'People live under stone roofs and never go outside.', 'A shadow the size of a city passes over at noon.'],
});
Object.assign(LAIR_THEME, { rust: 'tomb', veins: 'crypt', glassfrost: 'frozen', quake: 'crypt', voidweed: 'overgrown', pyre: 'inferno', tick: 'tomb', starfall: 'void', dust: 'tomb', velvet: 'void', gilded: 'tomb', sonic: 'crypt', bog: 'sunken', glassstorm: 'tomb', mycel: 'hive', foundry: 'inferno', echo: 'void', drought: 'tomb', deep: 'sunken', feathers: 'crypt' });
// every Herald wears something regal, even when its title names no shape
{ const bs = bossStyle; bossStyle = function (fam) { const d = bs(fam); if (fam && fam.id === 'boss' && !fam._deco && !fam._noDress) fam._deco = 'crown'; return (fam && fam._deco) || d; }; }

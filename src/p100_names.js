// ---------- the naming engine: every name is built from a culture's sounds, the land it was born in, the elements and the calamity ----------
// Cultures have their own phonology (onsets, vowels, codas, endings) and their own way of making a family name. Places draw on the
// culture that holds that region, the biome's words, an element's words and, for cursed places, the calamity's.
const LANGS = {
  human: { on: list(',b,br,c,d,dr,g,gr,h,j,k,l,m,n,p,r,s,st,t,th,tr,v,w,ed,al'), nu: list('a,e,i,o,u,ae,ea,ai,y,o,a,e'), co: list(',n,r,l,d,s,th,m,nd,rd,ld,n,r'), syl: [1, 2, 2, 2, 3], end: list('ric,wyn,mund,ard,en,a,ia,ella,os,ton,ley,win,ith,ora,an,eth'), endP: 0.5, sur: 'compound', el: ['storm', 'radiant', 'earth', 'steel'], place: list('ford,haven,wick,mere,hold,vale,stead,fall,watch,brook,bury,ton,cross,well,bridge,moor,gate,field') },
  elf: { on: list(',l,th,s,v,f,n,r,m,c,gl,el,ae,ith,sh,y'), nu: list('ae,a,e,i,ia,ie,ea,y,o,ui,a,e'), co: list(',l,n,r,s,th,nd,ll,rn,ss,,'), syl: [2, 2, 3, 3], end: list('iel,wen,ion,ith,ael,or,anil,eth,ira,las,ril,dor,wyn,iel,thas,lor'), endP: 0.6, sur: 'elven', el: ['radiant', 'storm', 'tide'], place: list('dor,lond,thil,ost,iel,nor,wen,alas,ion,orë,lin,dell') },
  dwarf: { on: list('b,d,g,k,kh,th,br,dr,gr,thr,m,n,t,h,b,d'), nu: list('a,o,u,i,au,ai,o,u'), co: list('r,n,k,m,rn,rk,nd,ld,r,n,zz,l'), syl: [1, 2, 2], end: list('in,din,grim,rik,li,mund,dar,gar,ra,dis,dur,bek,nar,thor'), endP: 0.65, sur: 'clan', el: ['earth', 'fire', 'steel'], place: list('grund,hold,dum,heim,zad,karak,delve,forge,deep,barad') },
  orc: { on: list('g,gr,k,kr,z,th,sh,m,b,dr,n,r,ur,og'), nu: list('a,o,u,ua,aa,o,u,a'), co: list('k,g,sh,rz,th,gh,rg,zz,k,g,sh,'), syl: [1, 2, 2], end: list('ak,ug,ash,oth,uk,gar,ra,za,ok,rag,mash,gul'), endP: 0.5, apos: 0.25, sur: 'deed', el: ['blood', 'fire'], place: list("gor,thak,grat,mok,dush,gash,'karr,'zul,rok,lug") },
  goblin: { on: list('sn,gr,n,z,skr,r,b,k,fl,gl,sk,w,gn,sp'), nu: list('i,e,a,ee,o,i'), co: list('k,g,x,b,zz,t,kk,rt,sh,b'), syl: [1, 2, 2], end: list('ik,ix,nik,gle,bit,snik,wort,z,lob,nob,grub'), endP: 0.6, sur: 'nick', el: ['fire', 'venom'], place: list('warren,dump,heap,burrow,midden,pit,nest,hole') },
  gnome: { on: list('f,b,w,t,p,z,n,g,d,tw,fl,br,gl,n'), nu: list('i,o,e,a,oo,ee,u,i'), co: list('b,zz,m,n,ck,p,dd,x,,n'), syl: [2, 2, 3], end: list('wick,bell,ble,kin,nock,pip,fizz,wiz,lin,bo,nella,ina'), endP: 0.6, sur: 'gnome', el: ['fire', 'storm'], place: list('sprocket,wick,cog,bottom,burrow,works,whistle,nook') },
  draconic: { on: list('k,kr,v,z,th,sh,d,dr,r,x,gh,rh,s,b'), nu: list('a,e,i,o,u,aa,ae,y,a'), co: list('x,r,th,sh,n,rr,k,ss,r,n'), syl: [2, 2, 3], end: list('rax,thar,vor,ix,oth,ynn,ash,arra,esh,iss,ondar,ira'), endP: 0.55, sur: 'clan', el: ['fire', 'storm', 'venom'], place: list('thrax,vor,kesh,ossar,yrr,dra,shar,ixis') },
  beast: { on: list('r,gr,k,f,sh,t,w,h,m,br,fr,s,n'), nu: list('a,o,u,e,aa,oo,au,i'), co: list('r,n,rr,f,k,sh,th,wl,rk,'), syl: [1, 2, 2], end: list('fang,ra,ka,rin,ash,uun,ef,ir,ahn'), endP: 0.4, apos: 0.12, sur: 'pack', el: ['blood', 'earth', 'storm'], place: list('den,run,lair,howl,hollow,track,rest') },
  feline: { on: list('s,m,r,n,p,t,k,sh,z,y,f,l'), nu: list('a,i,e,ia,ai,o,u,a'), co: list('r,n,s,rr,sh,,l,'), syl: [2, 2, 3], end: list('ri,sha,ira,mau,eesh,ani,ka,iri,arr,ess'), endP: 0.5, apos: 0.2, sur: 'feline', el: ['storm', 'shadow'], place: list('rest,sands,oasis,shade,ridge,camp') },
  saurian: { on: list('s,ss,k,t,x,h,ch,z,q,y,th'), nu: list('a,e,i,o,u,aa,ii'), co: list('s,ss,k,x,th,sh,l,,'), syl: [2, 3], end: list('ess,ix,ak,ath,ish,ux,isk,eth'), endP: 0.55, apos: 0.3, sur: 'clan', el: ['venom', 'tide'], place: list('fen,ssith,mire,kesh,pool,nest') },
  fey: { on: list(',f,l,p,s,th,w,m,n,b,qu,ph,t,r'), nu: list('i,ee,ae,ia,y,e,ie,ea,i'), co: list(',l,ll,n,s,sh,th,f,,'), syl: [2, 2, 3], end: list('bell,wisp,dew,lilt,ra,ny,pip,lume,thistle,ris,mae'), endP: 0.55, sur: 'fey', el: ['radiant', 'venom', 'tide'], place: list('glen,bower,ring,dell,hollow,glade,moon') },
  undead: { on: list('m,v,s,th,k,ch,n,d,gr,hr,w,l,z'), nu: list('o,u,a,ae,au,y,oe,o'), co: list('rn,th,s,l,r,sk,m,x,n'), syl: [2, 2, 3], end: list('oth,eth,aun,ul,mar,ris,os,ath,or,yr'), endP: 0.5, sur: 'undead', el: ['void', 'shadow'], place: list('barrow,mourn,grave,rest,crypt,hollow,mound') },
  crystal: { on: list(',k,t,s,v,z,qu,l,c,x,y'), nu: list('i,y,a,ae,e,io,i'), co: list('l,n,x,th,r,s,ll,,'), syl: [2, 3], end: list('ith,yx,ae,ine,al,ix,yth,ia'), endP: 0.5, apos: 0.3, sur: 'facet', el: ['frost', 'radiant'], place: list('spire,facet,prism,vein,lattice,geode') },
  giant: { on: list('b,g,gr,k,th,h,sk,st,v,m,r,br,dr,j,ul'), nu: list('a,o,u,oa,au,e,a,o'), co: list('rn,r,k,ld,m,nd,rg,th,lf,n'), syl: [2, 2, 3], end: list('ar,ung,or,orm,ul,ra,olf,ag,und,mir'), endP: 0.5, sur: 'giant', el: ['earth', 'storm', 'frost'], place: list('stead,howe,fell,hall,stane,garth,crag') },
  infernal: { on: list('m,z,b,az,v,k,s,l,d,n,ar,x'), nu: list('a,e,i,o,ae,ia,u'), co: list('l,z,s,th,r,x,m,,n'), syl: [2, 3], end: list('azel,iel,oth,ira,ax,ael,eus,ith,ora,ros'), endP: 0.55, sur: 'infernal', el: ['fire', 'shadow'], place: list('pyre,brand,coil,gate,scar,throne') },
  celestial: { on: list('a,el,s,c,l,v,th,m,r,ur,ser'), nu: list('a,e,ae,ia,io,u,i'), co: list('l,n,r,s,,el'), syl: [2, 3], end: list('iel,ael,on,ara,iah,uel,ena,ias'), endP: 0.65, sur: 'celestial', el: ['radiant', 'storm'], place: list('sanctum,light,haven,choir,crest,dawn') },
};
Object.assign(RACE_BY_ID.tiefling || {}, { style: 'infernal' }); Object.assign(RACE_BY_ID.aasimar || {}, { style: 'celestial' }); Object.assign(RACE_BY_ID.felinari || {}, { style: 'feline' }); Object.assign(RACE_BY_ID.saurian || {}, { style: 'saurian' });
// words of the elements and of the land
const ELW = {
  fire: list('Ash,Ember,Cinder,Flame,Pyre,Sear,Brand,Scorch,Blaze,Kiln'), frost: list('Rime,Frost,Ice,Winter,Hoar,Snow,Glacier,Sleet,Cold'), storm: list('Storm,Thunder,Gale,Bolt,Sky,Tempest,Squall,Wind'),
  earth: list('Stone,Iron,Root,Clay,Granite,Flint,Boulder,Loam'), shadow: list('Shade,Dusk,Gloam,Night,Umber,Murk,Raven,Black'), radiant: list('Dawn,Sun,Gold,Bright,Glory,Halo,Lumen,Day'),
  venom: list('Thorn,Briar,Nettle,Adder,Bane,Hemlock,Wasp,Viper'), blood: list('Blood,Red,Crimson,Scar,Vein,Rust,Gore,Ruby'), void: list('Void,Hollow,Null,Star,Abyss,Rift,Nether,Silent'),
  tide: list('Tide,Wave,Salt,Brine,Pearl,Coral,Kelp,Gull'), steel: list('Steel,Iron,Blade,Anvil,Hammer,Forge,Chain,Shield'),
};
const BIOW = {
  forest: list('Oak,Elm,Holt,Glade,Fern,Ash,Birch,Wood,Bramble,Hazel'), plains: list('Field,Barrow,Heath,Meadow,Wheat,Hill,Lark,Barley,Mead'), desert: list('Sand,Dune,Sun,Dust,Mesa,Salt,Scorpion,Amber'),
  tundra: list('Snow,Rime,White,Ice,Pine,Elk,Frost,Bleak'), swamp: list('Fen,Mire,Bog,Reed,Marsh,Moss,Murk,Peat'), ash: list('Ash,Cinder,Coal,Char,Slag,Smoke,Soot'),
  high: list('Crag,Peak,Cliff,Eagle,Storm,Scree,Tor,High'), jungle: list('Vine,Orchid,Jade,Liana,Parrot,Canopy,Mango'), autumn: list('Amber,Russet,Maple,Harvest,Copper,Rowan'),
  bloom: list('Rose,Petal,Lily,Blossom,Honey,Clover'), badlands: list('Red,Mesa,Bone,Rust,Canyon,Dry'), glacier: list('Glacier,Blue,Rime,Shard,Floe'), blight: list('Blight,Rot,Spore,Gall,Canker'),
  crystal: list('Crystal,Prism,Shard,Glass,Gleam'), ocean: list('Gull,Salt,Tide,Harbour,Anchor,Brine,Wave,Coral'),
};
const BIOPLACE = { forest: list('holt,wood,glade,dell,shaw'), plains: list('field,ton,stead,ley,barrow'), desert: list('well,oasis,sands,rest'), tundra: list('hold,watch,fast,cairn'), swamp: list('fen,mire,wick,ham,bog'), ash: list('pyre,brand,scar,forge'), high: list('crag,peak,stair,gate,watch'), ocean: list('port,haven,quay,mouth,harbour') };
const SURW = {
  compound: [list('Ash,Brook,Hill,Stone,Wood,Black,White,Red,Green,Gold,Fair,Hart,Hawk,Thorn,Merri,Cold,Bright,Long'), list('ford,wood,well,smith,ridge,brook,field,helm,ward,stone,fall,crest,more,son,ley,wright,hall,bury')],
  elven: [list('Star,Moon,Silver,Dawn,Leaf,Mist,Wind,Sun,Night,Dew,Ever,Swan,Whisper,Glimmer'), list('whisper,song,leaf,shade,brook,bough,glade,fall,gleam,wind,bloom,thorn,weaver,fire,river')],
  clan: [list('Iron,Stone,Deep,Gold,Anvil,Hammer,Grim,Copper,Flint,Granite,Ember,Coal,Rune,Oak'), list('beard,helm,delve,fist,forge,shield,hammer,mantle,brow,heart,arm,vein,mane,born')],
  deed: [list('Skull,Bone,Iron,Blood,War,Gut,Stone,Axe,Fang,Neck,Ear,Spine,Head'), list('splitter,crusher,gnasher,biter,breaker,render,taker,ripper,smasher,eater,cleaver')],
  nick: [list('Rust,Mud,Quick,Sticky,Pot,Rat,Soot,Snot,Lucky,Tin,Grub,Shiny,Fizzy'), list('pocket,fingers,grin,nose,toes,knife,teeth,ears,boots,belly,thumbs')],
  gnome: [list('Tumble,Cog,Fizz,Spark,Wobble,Tinker,Glim,Puzzle,Copper,Gear,Whizz,Bramble'), list('whistle,bottom,sprocket,wick,button,gear,spindle,bolt,widget,kettle')],
  pack: [list('Swift,Red,Grey,Silver,Night,Storm,Long,Black,Torn,Moon,Iron,Frost'), list('claw,fang,mane,howl,stride,eye,tail,hide,paw,scar')],
  feline: [list('Sand,Dusk,Amber,Quiet,Velvet,Sun,Lantern,Whisker,Soft,Golden'), list('paw,tail,whisker,step,eye,shadow,purr,coat,ear')],
  fey: [list('Thistle,Dew,Moth,Night,Briar,Gossamer,Rose,Bramble,Hazel,Willow,Dandelion,Moon'), list('down,bloom,wing,song,spark,glimmer,petal,light,whisper,dance')],
  giant: [list('Stone,Peak,Storm,Frost,Cloud,Thunder,Mountain,Snow,Boulder,Sky'), list('caller,walker,breaker,born,singer,shaper,heart,shoulder,striker')],
  undead: [list('the Twice-Buried,the Unquiet,the Pale,Gravesworn,the Hollow,the Ashen,Barrowborn,the Unforgotten,the Last,the Restless,Coldhand,the Lantern-Eyed'), null],
  facet: [list('Seven,Nine,Many,Bright,Cold,Singing,Silent,Clear,Broken,First'), list('Lights,Facets,Edges,Echoes,Prisms,Colours,Chimes')],
  infernal: [list('Hope,Sorrow,Ember,Vigil,Mercy,Temper,Reverie,Torment,Solace,Wrath,Quiet,Ruin,Song,Despair,Faith'), null],
  celestial: [list('Dawn,Sun,Bright,Star,Halo,Morning,Glory,Light,Lumen,Gold'), list('sworn,born,blessed,heart,song,ward,crown,wing,fire')],
};
const EPITHETS = list('the Bold,the Grey,the Lame,the Quiet,the Kind,the Cruel,the Wanderer,the Younger,the Elder,Half-Hand,One-Eye,the Fair,the Unbowed,the Lucky,the Twice-Wed,Oathkeeper,the Red,Long-Shadow');
const NM_CTX = { el: null, biome: null };
const NM_V = /[aeiouy]/i;
function nmJoin(rng, a, b) { if (!a) return b; if (!NM_V.test(a.slice(-1)) && !NM_V.test(b[0]) && b[0] !== "'") return a + rng.pick(['a', 'e', 'i', 'o', 'a']) + b; return a + b; }
function nmTidy(s) {
  s = s.toLowerCase().replace(/([aeiouy])([aeiouy])[aeiouy]+/g, '$1$2').replace(/(.)\1\1+/g, '$1$1');
  s = s.replace(/(?!^)([^aeiouy'])([^aeiouy'])([^aeiouy']+)/g, (m, a, b, c) => (/h/.test(b) ? a + b : a + c.slice(-1)));
  return s.replace(/^'+|'+$/g, '');
}
function nmWord(rng, L, syl) {
  let s = ''; const n = syl || rng.pick(L.syl);
  for (let i = 0; i < n; i++) { const on = i === 0 || rng.chance(0.7) ? rng.pick(L.on) : ''; s = nmJoin(rng, s, on + rng.pick(L.nu)); if (i < n - 1 && rng.chance(0.3)) s += rng.pick(L.co); else if (i === n - 1 && rng.chance(0.45)) s += rng.pick(L.co); }
  if (rng.chance(L.endP)) { const st = s.replace(/[aeiouy]+$/, ''); s = nmJoin(rng, st.length >= 2 ? st : s, rng.pick(L.end)); }
  s = nmTidy(s);
  if (s.length < 3) s = nmJoin(rng, s, rng.pick(L.end));
  if (s.length > 10) { s = s.slice(0, 7 + rng.int(0, 2)); s = s.replace(/[^aeiouy]{2,}$/, (m) => m[0]); }
  if (L.apos && rng.chance(L.apos) && s.length > 4) { const k = 2 + rng.int(0, Math.max(0, s.length - 4)); if (s[k - 1] !== "'" && s[k] !== "'") s = s.slice(0, k) + "'" + s.slice(k); }
  return cap(s);
}
function nmSurname(rng, style, L, ctx) {
  const W = SURW[L.sur] || SURW.compound, el = (ctx && ctx.el) || (rng.chance(0.4) ? rng.pick(L.el) : null), bio = ctx && ctx.biome && BIOW[BB(ctx.biome)] ? BB(ctx.biome) : null;
  if (L.sur === 'undead') return rng.pick(W[0]);
  if (L.sur === 'infernal') return rng.chance(0.5) ? nmWord(rng, L, 2) : rng.pick(ELW[el || 'fire']) + rng.pick(list('brand,born,tongue,horn,heart,mark'));
  if (L.sur === 'facet') return 'of ' + rng.pick(W[0]) + ' ' + rng.pick(W[1]);
  if (L.sur === 'pack' && rng.chance(0.35)) return 'of the ' + rng.pick(list('Red Moon,Long Night,Grey Howl,Ash Track,Broken Fang,Silver Mane,Three Rivers,Thunder Run')) + ' Pack';
  if (L.sur === 'clan' && style === 'draconic' && rng.chance(0.5)) return 'of Clan ' + nmWord(rng, L, 2);
  if (L.sur === 'clan' && rng.chance(0.25)) return rng.pick(list('son,daughter,child')) + ' of ' + nmWord(rng, L, 1);
  let a = rng.pick(W[0]);
  if (el && ELW[el] && rng.chance(0.4)) a = rng.pick(ELW[el]); else if (bio && rng.chance(0.35)) a = rng.pick(BIOW[bio]);
  let b = W[1] ? rng.pick(W[1]) : '';
  if (a.toLowerCase().endsWith(b.slice(0, 2))) b = rng.pick(W[1]);
  return a + b;
}
// people: given name, family name, sometimes an epithet
function nmPerson(rng, style, ctx) {
  const L = LANGS[style] || LANGS.human, given = L.sur === 'infernal' && rng.chance(0.3) ? rng.pick(SURW.infernal[0]) : nmWord(rng, L);
  let out = given;
  if (rng.chance(0.85)) out += ' ' + nmSurname(rng, style, L, ctx || NM_CTX);
  else if (rng.chance(0.5)) out += ' ' + rng.pick(EPITHETS);
  return out;
}
genName = function (rng, style) { return nmPerson(rng, style); };
// the culture that holds a region of the world, leaning on the land
const CULT_BY_BIOME = {
  forest: ['elf', 'human', 'fey', 'beast', 'elf'], plains: ['human', 'human', 'orc', 'beast', 'gnome'], desert: ['human', 'draconic', 'feline', 'crystal', 'feline'], tundra: ['giant', 'human', 'dwarf', 'giant'],
  swamp: ['goblin', 'saurian', 'undead', 'human', 'saurian'], ash: ['orc', 'draconic', 'infernal', 'dwarf'], high: ['dwarf', 'giant', 'human', 'dwarf'], jungle: ['saurian', 'beast', 'feline', 'elf'],
  autumn: ['human', 'elf', 'fey', 'gnome'], bloom: ['fey', 'elf', 'gnome', 'human'], badlands: ['orc', 'goblin', 'draconic', 'human'], glacier: ['giant', 'crystal', 'dwarf'], blight: ['undead', 'goblin', 'saurian'], crystal: ['crystal', 'celestial', 'elf'],
};
function cultureAt(x, z, biome) {
  const rk = Math.floor(x / 1600) + ',' + Math.floor(z / 1600), b = BB(biome || 'plains'), opts = CULT_BY_BIOME[b] || CULT_BY_BIOME.plains;
  return opts[(hashStr(WORLD_SEED + '|culture|' + rk + '|' + b) >>> 0) % opts.length];
}
function worldCal() { try { return CAL[Math.floor(new RNG(WORLD_SEED + '|cal1').next() * CAL.length)]; } catch (e) { return null; } }
// places: hamlets, towns, cities, landmarks, dungeons, seas
function nmPlace(rng, kind, ctx) {
  const c = ctx || {}, cult = c.culture || 'human', L = LANGS[cult] || LANGS.human, b = BB(c.biome || 'plains'), bw = BIOW[b] || BIOW.plains, el = c.el && ELW[c.el] ? ELW[c.el] : null;
  const common = () => { const a = el && rng.chance(0.3) ? rng.pick(el) : rng.pick(bw), s = rng.chance(0.5) && BIOPLACE[b] ? rng.pick(BIOPLACE[b]) : rng.pick(LANGS.human.place); return a + (a.toLowerCase().endsWith(s[0]) ? s.slice(1) : s); };
  const tongue = () => { let w = nmWord(rng, L, 1).replace(/'/g, '').toLowerCase(); if (w.length > 5) w = w.slice(0, 4 + rng.int(0, 1)); const s = rng.pick(L.place).replace(/'/g, ''); return cap(nmTidy(nmJoin(rng, w, s))); };
  if (kind === 'hamlet' || kind === 'town') return rng.chance(cult === 'human' ? 0.65 : 0.4) ? common() : tongue();
  if (kind === 'city') { const r = rng.next(); return r < 0.35 ? tongue() : r < 0.65 ? cap(rng.pick(list('high,old,king,crown,great,white,silver,north,south,east,west'))) + common().toLowerCase() : cap(nmTidy(nmJoin(rng, nmWord(rng, L, 1).replace(/'/g, '').toLowerCase().slice(0, 5), rng.pick(list('moor,garde,helm,spire,reach,crest,gate,haven,hold'))))); }
  if (kind === 'region') return rng.chance(0.5) ? 'the ' + rng.pick(bw) + ' ' + rng.pick(list('Reach,Marches,Wilds,Downs,Expanse,Heartland,Vale,Coast,Barrens')) : nmWord(rng, L, 2).replace(/'/g, '');
  if (kind === 'sea') { const r = rng.next(); return r < 0.4 ? 'the ' + (el ? rng.pick(el) : rng.pick(BIOW.ocean)) + ' ' + rng.pick(list('Sea,Deep,Reach,Expanse,Sound,Main,Waters,Gulf')) : r < 0.75 ? 'the ' + rng.pick(list('Sea,Deep,Gulf,Sound,Strait,Waters')) + ' of ' + nmWord(rng, L, 2).replace(/'/g, '') : 'the ' + rng.pick(list('Weeping,Drowned,Silent,Thousand-Wave,Bitter,Shining,Lantern,Whalesong,Kraken,Mariner’s,Moonlit,Broken')) + ' ' + rng.pick(list('Sea,Deep,Reach,Expanse,Sound,Waters')); }
  if (kind === 'island') return rng.chance(0.5) ? rng.pick(list('Gull,Skull,Palm,Smuggler’s,Witch’s,Thorn,Lantern,Black,Salt,Wreck,Turtle,Serpent')) + ' ' + rng.pick(list('Isle,Rock,Cay,Key,Atoll,Island,Reef')) : nmWord(rng, L, 2).replace(/'/g, '') + ' ' + rng.pick(list('Isle,Island,Atoll'));
  if (kind === 'ship') return 'the ' + rng.pick(list('Black,Red,Salt,Drowned,Sorrowful,Iron,Laughing,Silver,Grey,Wicked,Lucky,Last')) + ' ' + rng.pick(list('Gull,Widow,Maiden,Star,Serpent,Duchess,Wolf,Lantern,Fortune,Tide,Crown,Hound'));
  if (kind === 'landmark' || kind === 'dungeon') {
    const r = rng.next(), owner = nmWord(rng, L, 2).replace(/'/g, '');
    if (c.cal && r < 0.25) return rng.pick(c.cal.adj);
    if (r < 0.55) return owner + '’s';
    if (r < 0.8) return el ? rng.pick(el) + rng.pick(list('maw,grave,hollow,deep,reach,fang,mire,crown')) : common();
    return 'Old ' + owner;
  }
  return common();
}
// ----- wire it into the world -----
{
  const ti = townInfo;
  townInfo = function (cx, cz) {
    const had = townCache.has(cx + ',' + cz), t = ti(cx, cz);
    if (t && !had && !t._nm) {
      t._nm = 1; const rng = new RNG(WORLD_SEED + '|tname|' + t.key), cult = cultureAt(t.x, t.z, t.biome);
      t.culture = cult; if (!t.home || rng.chance(1)) t.name = nmPlace(rng, t.city ? 'city' : t.hamlet ? 'hamlet' : 'town', { culture: cult, biome: t.biome });
    }
    return t;
  };
  const li = lmInfo;
  lmInfo = function (cx, cz) {
    const d = li(cx, cz); if (!d || d._nm) return d; d._nm = 1;
    const rng = new RNG(WORLD_SEED + '|lmname|' + d.key), cult = cultureAt(d.x, d.z, d.biome), nm = LMNAMES[d.biome];
    if (nm && rng.chance(0.45)) { const pre = nmPlace(rng, 'landmark', { culture: cult, biome: d.biome, cal: rng.chance(0.3) ? worldCal() : null }), noun = rng.pick(nm[1]); d.name = /’s$/.test(pre) ? pre + ' ' + noun : 'The ' + pre + ' ' + noun; }
    return d;
  };
  // dungeons: named for an old owner, the land, an element, or the calamity that took them
  const dg = dgInfo;
  dgInfo = function (cx, cz) {
    const had = dgCache.has(cx + ',' + cz), d = dg(cx, cz); if (!d || had || d._nm) return d; d._nm = 1;
    try {
      const rng = new RNG(WORLD_SEED + '|dgname|' + d.key), cult = cultureAt(d.x, d.z, d.biome), noun = d.name.slice(d.pre.length + 1) || d.name;
      const pre = nmPlace(rng, 'dungeon', { culture: cult, biome: d.biome, el: BIOMES[d.theme] && BIOMES[d.theme].el, cal: rng.chance(0.35) ? worldCal() : null });
      if (/’s$/.test(pre)) { d.name = pre + ' ' + noun; d.pre = pre.slice(0, -2); } else { d.name = pre + ' ' + noun; d.pre = pre; }
      if (d.bossFam) { const own = /’s$/.test(pre) || /^Old /.test(pre), nm = d.bossFam.name.split(' of ')[0] + ' of ' + (own ? d.pre : 'the ' + noun); d.bossFam.name = d.bossFam.plural = nm; }
    } catch (e) {}
    return d;
  };
  // town folk are named after the region they live in
  const bt = buildTown;
  buildTown = function (t) { const o = { el: NM_CTX.el, biome: NM_CTX.biome }; NM_CTX.biome = t && t.biome; try { return bt.apply(this, arguments); } finally { NM_CTX.el = o.el; NM_CTX.biome = o.biome; } };
  // the opening chapter names your real home town and the region it lies in
  const gc = genChapter;
  genChapter = function (seed, chapter, race, cls, origin) {
    const ch = gc(seed, chapter, race, cls, origin);
    try { if (origin && ch.text[0] && typeof WORLD_SEED !== 'undefined') { const home = townInfo(0, 0), rng = new RNG(seed + '|region'); if (home) ch.text[0] = ch.text[0].replace(/born in [^,]+, a ([^,]+) in [^,]+,/, 'born in ' + home.name + ', a $1 in ' + nmPlace(rng, 'region', { culture: home.culture, biome: home.biome }) + ','); } } catch (e) {}
    return ch;
  };
  // the seas, by the culture of the nearest shore
  if (typeof seaRegion === 'function') seaRegion = function (x, z) { const k = Math.floor(x / 2400) + ',' + Math.floor(z / 2400), rng = new RNG(WORLD_SEED + '|seaname|' + k); return nmPlace(rng, 'sea', { culture: cultureAt(x, z, 'plains'), el: rng.chance(0.3) ? rng.pick(['tide', 'storm', 'frost', 'void', 'shadow']) : null }); };
}

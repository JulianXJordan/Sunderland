// =============================== Addendum 15: Small Lives — eighteen species, regional shelves, temperament, the earned layer, one fall, the small funeral, naming, release ===============================
// New worlds only; canon's six-pet shelf is untouched. Mounts are out of scope by Julian's ruling (Dec 20, 2026) and nothing here touches p46.
// ---- §2.2 the twelve new rows (the shipped six stay verbatim) ----
PETS.push(
  { id: 'brine', n: 'Brine Serpent', shape: 'serpent', col: '#3a7a72', acc: '#3fc7c0', sc: 0.55, hp: 0.9, dmg: 1.2, spd: 6.6, price: 340, el: 'tide', d: 'Smells of low tide. Bites like high tide.', nw: 1 },
  { id: 'roc', n: 'Storm Roc Chick', shape: 'avian', col: '#8a90b8', acc: '#b8a8ff', sc: 0.5, hp: 0.75, dmg: 1.3, spd: 8.4, price: 420, el: 'storm', d: 'Mostly beak and weather. One day it will blot out the sun.', nw: 1 },
  { id: 'skitter', n: 'Thornback Skitter', shape: 'crawler', col: '#4a6a2a', acc: '#7fd45a', sc: 0.5, hp: 0.9, dmg: 1.25, spd: 6.8, price: 320, el: 'venom', d: 'Venom in every spine, and it has so many spines.', nw: 1 },
  { id: 'cub', n: 'Bloodmane Cub', shape: 'beast', col: '#7a3a30', acc: '#d8345a', sc: 0.6, hp: 1.2, dmg: 1.2, spd: 7, price: 480, el: 'blood', d: 'It will grow into its mane. It has already grown into its temper.', nw: 1 },
  { id: 'moth', n: 'Riftmoth', shape: 'avian', col: '#2a2440', acc: '#7a6cff', sc: 0.45, hp: 0.6, dmg: 1.6, spd: 7.6, price: 620, el: 'void', d: 'Its wings show a sky that is not this one.', nw: 1 },
  { id: 'finch', n: 'Dawn Finch', shape: 'avian', col: '#e8d8a0', acc: '#ffe58a', sc: 0.45, hp: 0.8, dmg: 1.1, spd: 7.8, price: 540, el: 'radiant', d: 'Sings at first light, whether you are awake or not. You will be awake.', nw: 1 },
  { id: 'stag', n: 'Moon Stag Calf', shape: 'beast', col: '#9aa8c0', acc: '#d8e4ff', sc: 0.58, hp: 1, dmg: 1.05, spd: 7.6, price: 560, el: 'lunar', d: 'Its antlers bud silver. It startles at its own shadow, and yours.', nw: 1 },
  { id: 'awisp', n: 'Ancestor Wisp', shape: 'wisp', col: '#c8d4c0', acc: '#a8ffd8', sc: 0.55, hp: 0.65, dmg: 1.45, spd: 7.2, price: 580, el: 'spirit', d: 'It hums in a voice almost like your grandmother\'s.', nw: 1 },
  { id: 'ooze', n: 'Vitriol Ooze', shape: 'ooze', col: '#6a8a3a', acc: '#c8ff4a', sc: 0.6, hp: 1.4, dmg: 1, spd: 4.8, price: 440, el: 'acid', d: 'Do not pet it. It knows. It is sorry.', nw: 1 },
  { id: 'gcrawl', n: 'Grave Crawler', shape: 'crawler', col: '#8a8074', acc: '#e8dcc0', sc: 0.6, hp: 1.5, dmg: 0.95, spd: 5.6, price: 500, el: 'bone', d: 'It was sleeping in a tomb. It prefers your company. Probably.', nw: 1 },
  { id: 'lode', n: 'Lodestone Calf', shape: 'brute', col: '#4a4a58', acc: '#7a68b0', sc: 0.5, hp: 2.4, dmg: 0.85, spd: 4.6, price: 760, el: 'gravity', d: 'Everything iron leans toward it, including, once, a knight.', nw: 1 },
  { id: 'dserp', n: 'Dream Serpent', shape: 'serpent', col: '#5a4a7a', acc: '#d58cff', sc: 0.55, hp: 0.85, dmg: 1.15, spd: 6.2, price: 880, el: 'dream', d: 'It dreams with its eyes open. Sometimes you dream with it.', nw: 1 },
);
PETS.forEach((p) => { PET_BY_ID[p.id] = p; });
// the canon shelf is the shipped six; new worlds read the eighteen
const PETS_CANON = PETS.filter((p) => !p.nw);
// §3 temperament and §2.3 homes ('plains (coast)' is plains; crypt is the dungeon threshold, stocked by desert tamers)
const PET_TEMP = { hound: 'faithful', wolf: 'faithful', cat: 'territorial', beetle: 'faithful', wisp: 'skittish', golem: 'territorial', brine: 'territorial', roc: 'skittish', skitter: 'territorial', cub: 'faithful', moth: 'skittish', finch: 'faithful', stag: 'skittish', awisp: 'faithful', ooze: 'territorial', gcrawl: 'faithful', lode: 'territorial', dserp: 'skittish' };
const PET_HOME = { hound: ['ash', 'badlands'], wolf: ['tundra', 'glacier'], cat: ['forest', 'blight'], beetle: ['high', 'badlands'], wisp: ['ash', 'desert'], golem: ['forest', 'swamp'], brine: ['plains', 'bloom'], roc: ['high', 'crystal'], skitter: ['swamp', 'jungle'], cub: ['badlands', 'plains'], moth: ['crystal', 'blight'], finch: ['bloom', 'plains'], stag: ['tundra', 'autumn'], awisp: ['blight', 'swamp'], ooze: ['swamp', 'blight'], gcrawl: ['desert', 'crypt'], lode: ['crystal', 'high'], dserp: ['bloom', 'jungle'] };
const TEMP_WORD = { faithful: 'It will stand by you to the end — the bold ones die bold.', skittish: 'It bolts when it is badly hurt, and nothing catches it unless it is cornered.', territorial: 'It goes after whatever hurts you first, and it does not let go.' };
function petsNW() { return !G.canonWorld; }
// ---- §4.1 OC-6 adjacency: home-row co-occurrence plus high <-> tundra ----
const PET_ADJ = (() => { const A = {}; const link = (a, b) => { (A[a] = A[a] || new Set()).add(b); (A[b] = A[b] || new Set()).add(a); };
  for (const id in PET_HOME) { const h = PET_HOME[id]; for (const a of h) for (const b of h) if (a !== b) link(a, b); } link('high', 'tundra'); return A; })();
function townBiomeKeys(t) { const b = t.biome || biomeAt(t.x, t.z), base = (BIOMES[b] && BIOMES[b].base) || b, K = new Set([b, base]); if (base === 'desert' || b === 'badlands') K.add('crypt'); return K; }
function petLocals(t) {
  const X = ext(); X.petLoc = X.petLoc || {}; if (X.petLoc[t.key]) return X.petLoc[t.key];
  const K = townBiomeKeys(t), N = new Set(); for (const k of K) for (const n of PET_ADJ[k] || []) if (!K.has(n)) N.add(n);
  const ids = PETS.map((p) => p.id), rng = new RNG(WORLD_SEED + '|petloc|' + t.key);
  const home = rng.shuffle(ids.filter((id) => PET_HOME[id].some((h) => K.has(h)))), near = rng.shuffle(ids.filter((id) => !home.includes(id) && PET_HOME[id].some((h) => N.has(h))));
  const rest = rng.shuffle(ids.filter((id) => !home.includes(id) && !near.includes(id)));
  return (X.petLoc[t.key] = home.concat(near, rest).slice(0, 3));
}
// ---- §4.3 the coverage pass: dealt once per world over the cities nearest the start, parity 0 then parity 1, skipping locals ----
let _PT = null;
function petTamers() { // City-born towns by key order, widening until there are eighteen or more
  if (_PT && _PT.seed === WORLD_SEED) return _PT.L;
  const L = []; for (let R = 6; R <= 24 && L.length < 18; R += 2) { L.length = 0; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const t = townInfo(i, j); if (t && t.city) L.push(t); } }
  L.sort((a, b) => (a.key < b.key ? -1 : 1)); _PT = { seed: WORLD_SEED, L }; return L;
}
function petCoverage() {
  const X = ext(); if (X.petCov && X.petCov.seed === WORLD_SEED) return X.petCov;
  const T = petTamers(), ids = PETS.map((p) => p.id), cov = { seed: WORLD_SEED, a: {} };
  for (const par of [0, 1]) {
    let q = ids.slice();
    for (const t of T) {
      const loc = petLocals(t), have = cov.a[t.key] || (cov.a[t.key] = []);
      if (!q.length) q = ids.slice();
      let k = q.findIndex((id) => !loc.includes(id) && !have.includes(id)); if (k < 0) k = 0;
      have[par] = q.splice(k, 1)[0];
    }
  }
  return (X.petCov = cov);
}
function petCircuit(t) { const C = petCoverage().a[t.key]; if (C) return C; const r = new RNG(WORLD_SEED + '|petcirc|' + t.key), loc = petLocals(t), pool = PETS.map((p) => p.id).filter((id) => !loc.includes(id)); return [r.pick(pool), r.pick(pool)]; }
// ---- §4.2 the rotation counter: tier rises and chapter turns, nothing else ----
function petRot(t) {
  const X = ext(); X.petRot = X.petRot || {}; const tier = townTier(t);
  let R = X.petRot[t.key]; if (!R) R = X.petRot[t.key] = { n: 0, tier, ch: G.chapter || 1 };
  if (tier > R.tier) { R.n += tier - R.tier; R.tier = tier; }
  if ((G.chapter || 1) > R.ch) { R.n += (G.chapter || 1) - R.ch; R.ch = G.chapter || 1; }
  return R.n;
}
function petStock(t) {
  const n = petRot(t), loc = petLocals(t), circ = petCircuit(t)[n % 2], out = loc.slice();
  if (!out.includes(circ)) out.push(circ);
  if (!t.hamlet) { const r = new RNG(WORLD_SEED + '|petfree|' + t.key + '|' + n), pool = PETS.map((p) => p.id).filter((id) => !out.includes(id)); out.push(r.pick(pool)); }
  const sold = (ext().petSold || {})[t.key + '|' + n] || [];
  return out.map((id) => ({ id, sold: sold.includes(id) }));
}
// ---- §5 the mirror plus the earned layer; §5.3 record v2 ----
function petRec() { const p = G.pet; if (!p) return null; if (p.v !== 2) { const sp = PET_BY_ID[p.id]; Object.assign(p, { v: 2, name: p.name || (sp ? sp.n : 'Pet'), fights: p.fights || 0, tamer: p.tamer || null, chapter: p.chapter || G.chapter || 1, legacy: !p.name }); delete p.bond; } p.bonus = Math.min(10, Math.floor((p.fights || 0) / 10)); return p; }
function petWord(p) { const b = p.bonus || 0; return b >= 10 ? 'an old soldier' : b >= 6 ? 'a veteran' : b >= 3 ? 'seasoned' : 'green'; }
function petTemp(p) { return PET_TEMP[p && p.id] || 'faithful'; }
{
  const mp = makePet;
  makePet = function (pet) {
    const e = mp.apply(this, arguments);
    if (!petsNW()) return e;
    const R = petRec(), k = 1 + 0.02 * (R.bonus || 0);
    e.maxHp *= k; e.hp = e.maxHp; e.atk *= k; e.name = R.name; e.temp = petTemp(R); e.petRec = R;
    return e;
  };
}
// ---- §3.1 temperament in minionAI; the Skittish floor and its door ----
{
  const mai = minionAI;
  minionAI = function (a, dt) {
    if (!a.pet || !a.temp || G.canonWorld) return mai.apply(this, arguments);
    const P = G.P, live = G.enemies.filter((t) => alive(t));
    if (a.temp === 'skittish' && !a.atBay && a.hp <= a.maxHp * 0.25 && live.length) {
      let n = null, nd = 1e9; for (const t of live) { const d = Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z); if (d < nd) { nd = d; n = t; } }
      a.fleeing = true; a.mv = 0; if (a.buffs.stun > 0) return;
      const R = (G.arena && G.arena.r) || ARENA_R || 20, rim = R - Math.hypot(a.pos.x, a.pos.z);
      if (rim < 1.5 && nd < 4) { a.atBay = true; a.fleeing = false; fxText(a, 'AT BAY', '#ffb07a', false); return mai.apply(this, arguments); }
      let dx = a.pos.x - n.pos.x, dz = a.pos.z - n.pos.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      faceTo(a, dx, dz, dt * 10); moveEnt(a, dx, dz, a.spd * dt); a.mv = 1; return;
    }
    a.fleeing = false;
    if (a.temp === 'territorial' && live.length) {
      const f = G._heroFoe1 && alive(G._heroFoe1) ? G._heroFoe1 : null;
      if (f) { a.ai.tgt = f; a.ai.retarget = 1; }
      else if (a.ai.retarget <= 0 || !a.ai.tgt || !alive(a.ai.tgt)) { let b = null, bd = 1e9; for (const t of live) { const d = Math.hypot(t.pos.x - P.pos.x, t.pos.z - P.pos.z); if (d < bd) { bd = d; b = t; } } a.ai.tgt = b; a.ai.retarget = 0.6; }
    }
    return mai.apply(this, arguments);
  };
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (!G.canonWorld && t) {
      if (t === G.P && src && src.team === 'e' && !G._heroFoe1) G._heroFoe1 = src;
      if (t.pet && t.fleeing && !t.atBay) dmg = Math.min(dmg, Math.max(0, (t.hp - 1) / (t.vuln > 0 ? 2 : 1)));
    }
    return hu.call(this, t, dmg, src, o);
  };
  const ba = beginArena;
  beginArena = function (keep) { if (keep !== true) { G._heroFoe1 = null; G.petDied = null; } return ba.apply(this, arguments); };
}
// ---- §6 one fall: death, recorded at the moment, the pet cleared at the fight's end ----
const PET_KILLLINE = { faithful: 'No — no. Stay. Stay—', skittish: 'It ran so well. It always ran so well.', territorial: 'It died doing its job. It died doing its job.' };
const PET_LAST = { beast: 'It looked back once, at the end.', avian: 'One short cry, and the sky had it.', wisp: 'The light went out all at once, like a snuffed candle.', crawler: 'It curled, the way they sleep.', brute: 'The ground took the sound of it.', serpent: 'It coiled around nothing, and was still.', ooze: 'It kept its shape a moment longer than it should have.' };
const CH_ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
function chapterWord(n) { return CH_ORD[n - 1] || n + 'th'; }
function petPlace() { const pk = G.encPack; if (pk && pk.enc === 'colo') return 'the coliseum sand'; if (pk && (pk.dg || pk.mega)) return 'the Depths'; const t = nearestTown(G.P.pos.x, G.P.pos.z); return t ? 'the country near ' + t.name : 'the wilds'; }
function petDeath(e, src) {
  const R = e.petRec || petRec(); if (!R || G.petDied) return;
  const sp = PET_BY_ID[R.id], P = G.P, pk = G.encPack, wx = pk && pk.x !== undefined ? pk.x : P.pos.x, wz = pk && pk.z !== undefined ? pk.z : P.pos.z, t = nearestTown(wx, wz), home = R.tamer && townByKey(R.tamer);
  const nan = src && (!isFinite(src.atk) || !isFinite(src.hp) || !isFinite(src.maxHp));
  const foe = nan ? null : (src && src.name) || 'the enemy', gt = home || t;
  const rec = { kind: 'pet', id: 'pet:' + R.id + ':' + (R.chapter || 1) + ':' + R.name, name: R.name, speciesId: R.id, species: sp.n, fights: R.fights || 0, level: P.ch.level, chapter: G.chapter, foe: foe || 'a wrongness in the world', nan: !!nan, place: petPlace(), town: gt ? gt.key : null, tname: gt ? gt.name : 'the wilds', tx: gt ? gt.x : wx, tz: gt ? gt.z : wz, words: PET_LAST[sp.shape] || PET_LAST.beast, temp: petTemp(R), riteDone: true };
  fallenList().push(rec); G.fallenNow = G.fallenNow || []; G.fallenNow.push(rec); G.petDied = rec;
  const X = ext(); X.petMourn = { name: R.name, species: sp.n }; X.petGrief = { name: R.name, camp: (G.camp && G.camp.n || 0) };
  try { fxSprite({ x: e.pos.x, y: e.pos.y + 0.6, z: e.pos.z }, 24, (EL[sp.el] && EL[sp.el].col) || 0xffffff, 3, 1.4); } catch (er) {}
  banner(R.name + ' has fallen', '“' + PET_KILLLINE[rec.temp] + '”', 3600);
  saveGame();
}
{
  const kl = kill;
  kill = function (e, src) { const was = e && e.dead; const r = kl.apply(this, arguments); try { if (!G.canonWorld && e && e.pet && e.dead && !was) petDeath(e, src); } catch (er) { if (G.dbg) console.log(er); } return r; };
}
function petFightEnd() {
  if (G.canonWorld || !G.pet) return;
  if (G.petDied) { G.pet = null; try { syncPet(true); } catch (e) {} return; }
  const R = petRec(), e = G.allies.find((a) => a.pet && !a.dead);
  if (e) { R.fights = (R.fights || 0) + 1; R.bonus = Math.min(10, Math.floor(R.fights / 10)); }
}
{
  const vc = victory;
  victory = function () { const was = G.state === 'combat'; const r = vc.apply(this, arguments); try { if (was && G.state === 'victory') petFightEnd(); } catch (e) {} return r; };
  const df = defeat;
  defeat = function () {
    const r = df.apply(this, arguments);
    try {
      if (G.canonWorld) return r;
      const died = G.petDied, alive0 = G.pet && !died && G.allies.some((a) => a.pet && !a.dead);
      petFightEnd();
      if (alive0) ext().petWaited = 1;
      if (died) { G.fallenNow = (G.fallenNow || []).filter((x) => x !== died); funeralCut([died]); } // the rite plays when you wake, before you walk on
    } catch (e) {}
    return r;
  };
}
// ---- §7 the funeral: the same rite, the pet's own words ----
function petEpitaph(d) {
  return 'Here lies ' + d.name + ', a ' + d.species + ', who fell at your side in ' + d.place + (d.nan ? ', taken by a wrongness in the world' : ' fighting ' + d.foe) + ', in the ' + chapterWord(d.chapter) + ' chapter, after ' + d.fights + ' fight' + (d.fights === 1 ? '' : 's') + ' at your heel. A small stone will stand for them in ' + d.tname + '.';
}
{
  // the funeral is the companions' (p56 townFuneral, at the grave beside the nearest town); pets go last, and their stone reads the pet epitaph
  const fc = funeralCut;
  funeralCut = function (dead) {
    if (dead && dead.some((d) => d.kind === 'pet')) { dead = dead.filter((d) => d.kind !== 'pet').concat(dead.filter((d) => d.kind === 'pet')); for (const d of dead) if (d.kind === 'pet') (G._petEpi = G._petEpi || {})[d.name] = petEpitaph(d); }
    return fc.call(this, dead);
  };
  const pc = playCut;
  playCut = function (shots) {
    try { const E = G._petEpi; if (E) for (const s of shots || []) if (s && typeof s.line === 'string' && s.line.indexOf('Here lies ') === 0) for (const n in E) if (s.line.indexOf('Here lies ' + n + ',') === 0) { s.line = E[n]; G._petFuneral = (G._petFuneral || 0) + 1; delete E[n]; } } catch (e) {}
    return pc.apply(this, arguments);
  };
  const bg = buildGrave;
  buildGrave = function (f, idx) { const r = bg.apply(this, arguments); try { if (f && f.kind === 'pet') r.g.scale.setScalar(0.6); } catch (e) {} return r; };
}
// §7.3 the ledger: Small Lives, formatted like the companions' Fallen, beneath it
{
  const ch = chronicleHtml;
  chronicleHtml = function () {
    const h = ch.apply(this, arguments);
    try {
      if (G.canonWorld) return h; const L = fallenList(), C = L.filter((f) => f.kind !== 'pet'), S = L.filter((f) => f.kind === 'pet'); if (!L.length) return h;
      const row = (t) => '<div class="hint">' + t + '</div>';
      return h + (C.length ? '<h3 style="color:var(--gold)">The Fallen</h3>' + C.map((f) => row(esc(f.name) + ' — level ' + f.level + ' · fell to ' + esc(f.foe) + ' · chapter ' + f.chapter)).join('') : '')
        + (S.length ? '<h3 style="color:var(--gold)">Small Lives</h3>' + S.map((f) => row(esc(f.name) + ' — ' + esc(f.species) + ' · ' + f.fights + ' fights · fell to ' + esc(f.foe) + ' · chapter ' + f.chapter)).join('') : '');
    } catch (e) { return h; }
  };
}
// §7.4 the empty place at the fire: noticed, never paid for — no bond moves
const PET_FIRE = { feral: 'It knew. At the end, it knew, and it stayed. That is the whole of it. There is nothing else.', devout: 'Whatever keeps the small ones, keep {N}. That is all I will ask tonight.', wry: '…', cheerful: 'I keep looking for {N} by the fire. Then I remember.', grim: 'Small graves are the worst ones. {N} deserved better than a small grave.', stoic: '{N} did not run. I will remember that.', proud: 'Few warriors in this camp fought harder than {N}.', scholar: 'Their kind lives short and fights long. {N} fought longer than most.' };
{
  const ec = enterCamp;
  enterCamp = function () {
    const r = ec.apply(this, arguments);
    try {
      const X = ext(), g = X.petGrief; if (G.canonWorld || !g) return r; X.petGrief = null;
      const c = (G.party || [])[0]; if (!c || !c.comp) { toast('The place by the fire where ' + g.name + ' used to lie is empty.'); return r; }
      const per = c.comp.persona || 'stoic', line = (PET_FIRE[per] || PET_FIRE.stoic).replace(/\{N\}/g, g.name);
      partySay(c, per === 'wry' ? '(' + c.name.split(' ')[0] + ' looks at the empty place by the fire, and says nothing.)' : '“' + line + '”');
    } catch (e) {}
    return r;
  };
}
// ---- §8 naming: a seeded suggestion, the player's word, once renamed for 50g ----
const PET_WORDS = { fire: ['Cinder', 'Ember', 'Soot', 'Brand'], frost: ['Rime', 'Sleet', 'Frost', 'Hail'], tide: ['Brine', 'Shoal', 'Kelp'], storm: ['Squall', 'Thunder', 'Gale'], venom: ['Nettle', 'Sting', 'Hemlock'], blood: ['Rust', 'Garnet', 'Scarlet'], void: ['Hollow', 'Nyx', 'Null'], radiant: ['Dawn', 'Gleam', 'Sol'], lunar: ['Selene', 'Crescent', 'Pale'], spirit: ['Whisper', 'Echo', 'Gran'], acid: ['Bile', 'Fizz', 'Lime'], bone: ['Marrow', 'Knuckle', 'Ossie'], gravity: ['Anchor', 'Lodey', 'Plumb'], dream: ['Reverie', 'Somna', 'Drift'], earth: ['Pebble', 'Moss', 'Cobble'], shadow: ['Smudge', 'Dusk', 'Inky'] };
const PET_STYLE = { tundra: 'nordic', glacier: 'nordic', high: 'dwarven', desert: 'sand', badlands: 'sand', ash: 'infernal', forest: 'elven', jungle: 'elven', autumn: 'elven', swamp: 'goblin', blight: 'goblin', plains: 'human', bloom: 'human', crystal: 'dwarven' };
function petSuggest(id, tkey) {
  const t = townByKey(tkey), n = t ? petRot(t) : 0, r = new RNG(WORLD_SEED + '|petname|' + id + '|' + tkey + '|' + n), sp = PET_BY_ID[id];
  if (r.next() < 0.5 && PET_WORDS[sp.el]) return r.pick(PET_WORDS[sp.el]);
  const b = t ? (t.biome || biomeAt(t.x, t.z)) : 'plains'; let nm = 'Pip'; try { nm = genName(r, PET_STYLE[b] || 'human').split(' ')[0]; } catch (e) { nm = r.pick(PET_WORDS[sp.el] || ['Pip']); }
  return nm;
}
function petNameClean(s) { s = String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 18); return s; }
function petNameAsk(text, sugg, ok, back) {
  dlgText(text, [['That is its name', ok], ['Back', back]]);
  G._pnSugg = sugg;
  try { const box = document.getElementById('dopts'); if (box && box.insertAdjacentHTML) { box.insertAdjacentHTML('afterbegin', '<input type="text" id="pnin" maxlength="18" value="' + esc(sugg) + '" aria-label="Pet name" style="width:100%;margin-bottom:6px">'); const i = document.getElementById('pnin'); if (i) { i.addEventListener('keydown', (e) => e.stopPropagation()); i.focus(); i.select && i.select(); } } } catch (e) {}
}
function petNameRead() { let v = null; if (G._petNameIn !== undefined) v = G._petNameIn; else try { const i = document.getElementById('pnin'); if (i) v = i.value; } catch (e) {} v = petNameClean(v); return v || G._pnSugg || 'Pip'; }
// ---- §9 release: a goodbye at the pen, and a row the old animal keeps for one chapter ----
const PET_PART = { faithful: '“She\'ll work the pens. She\'ll watch the gate for you a while first. They do that.”', skittish: '“Gone. That\'s their way. It was never really ours, was it? It was only ever yours, and now it\'s the sky\'s.”', territorial: '“It\'ll sulk in the pen a week. Then it\'ll guard my gate like it guarded you. Don\'t take it personal. It won\'t.”' };
function petRelease(tkey) {
  const R = petRec(); if (!R) return ''; const tm = petTemp(R), X = ext(); X.petFree = X.petFree || {};
  if (tm !== 'skittish') X.petFree[tkey] = { rec: Object.assign({}, R), ch: G.chapter || 1 };
  G.pet = null; try { syncPet(true); } catch (e) {}
  return PET_PART[tm];
}
function petFreeRow(tkey) { const F = (ext().petFree || {})[tkey]; if (!F) return null; if ((G.chapter || 1) > F.ch) { delete ext().petFree[tkey]; return null; } return F; }
// ---- the tamer's counter, in new worlds ----
function tamerTown(d) { try { return townByKey((d.loc && d.loc.tkey) || String(d.id).split(':')[0]); } catch (e) { return null; } }
function petPrice(sp) { return WP(sp.price, 'plain'); }
function petShelf(npc) {
  const t = tamerTown(npc.data), X = ext();
  let pre = '';
  if (X.petMourn) { pre = 'Word travels. I\'m sorry about ' + X.petMourn.name + '. A ' + X.petMourn.species + ' is not a thing you replace; it\'s a thing you have again, when you\'re ready. '; X.petMourn = null; }
  if (X.petWaited && G.pet) { pre += 'It came back to the fire without you. It has not left the fire since. '; X.petWaited = 0; }
  if (!t) return dlgText(pre + '“No pens here.”', [['Back', 'back']]);
  const S = petStock(t), o = S.map((s) => { const sp = PET_BY_ID[s.id]; return [sp.n + ' (' + PET_TEMP[s.id] + ')' + (s.sold ? ' • gone' : ' • ' + petPrice(sp) + 'g') + (G.pet && G.pet.id === s.id ? ' • yours' : ''), 'pbuy:' + s.id]; });
  const F = petFreeRow(t.key); if (F) { const sp = PET_BY_ID[F.rec.id]; o.push([F.rec.name + ' — your ' + sp.n + ', if you want them back (' + Math.round(petPrice(sp) / 2) + 'g, ' + petWord(F.rec) + ')', 'pback:' + t.key]); }
  o.push(['Ask about other pens', 'prum'], ['Back', 'back'], ['Leave', 'leave']);
  return dlgText(pre + '“You keep one at a time. Choose with your eyes open. The bold ones die bold.”', o);
}
function petRumour(npc) {
  const t = tamerTown(npc.data); if (!t) return dlgText('“Ask the road.”', [['Back', 'pets']]);
  const here = petStock(t).map((s) => s.id), T = petTamers().filter((q) => q.key !== t.key).sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z));
  const want = new RNG(WORLD_SEED + '|petrum|' + t.key + '|' + petRot(t)).shuffle(PETS.map((p) => p.id).filter((id) => !here.includes(id)));
  for (const id of want) for (const q of T) if (petStock(q).some((s) => s.id === id)) return dlgText('“The tamer at ' + settlementName(q, townTier(q)) + ' keeps a ' + PET_BY_ID[id].n + ' — or did, last moon.”', [['Back', 'pets'], ['Leave', 'leave']]);
  return dlgText('“Every pen I know of keeps what I keep.”', [['Back', 'pets']]);
}
{
  const sc = shopClick;
  shopClick = function (a, npc) {
    if (!npc || !npc.data || npc.data.role !== 'tamer' || !a) return sc.apply(this, arguments);
    if (!petsNW()) { // canon keeps its shipped six on the shelf
      if (a === 'pets') { dlgText('“Beasts that are raised with care will fight at your side. You can keep one at a time; a new one replaces the old.”', PETS_CANON.map((p) => [p.n + ' (' + p.shape + ') • ' + WP(p.price, 'plain') + 'g' + (G.pet && G.pet.id === p.id ? ' • yours' : ''), 'pbuy:' + p.id]).concat([['Back', 'back'], ['Leave', 'leave']])); return true; }
      return sc.apply(this, arguments);
    }
    const d = npc.data, t = tamerTown(d);
    if (a === 'pets') { petShelf(npc); return true; }
    if (a === 'prum') { petRumour(npc); return true; }
    if (a.startsWith('pbuy:')) {
      const id = a.slice(5), sp = PET_BY_ID[id], S = t ? petStock(t) : [], s = S.find((x) => x.id === id);
      if (!sp || !s) { dlgText('“That one is not in my pens.”', [['Back', 'pets']]); return true; }
      if (s.sold) { dlgText('“That one went home with someone else. The pens fill again when the season turns.”', [['Back', 'pets']]); return true; }
      const c = petPrice(sp); if (G.gold < c) { dlgText('“' + c + ' gold for the ' + sp.n + '. They eat well.”', [['Back', 'pets']]); return true; }
      G._petBuy = { id, t: t.key, c };
      const lead = '“' + sp.d + ' ' + TEMP_WORD[PET_TEMP[id]] + '”';
      if (G.pet) { const R = petRec(); dlgText(lead + '\n\nYou have ' + R.name + ' already. You keep one at a time — taking the ' + sp.n + ' means giving ' + R.name + ' up at this pen.', [['Say goodbye to ' + R.name, 'pswap'], ['Back', 'pets']]); return true; }
      petNameAsk(lead + '\n\nThe tamer lifts it out of the pen. “What will you call it?”', petSuggest(id, t.key), 'pnok', 'pets'); return true;
    }
    if (a === 'pswap') { const B = G._petBuy; if (!B) return true; const line = petRelease(B.t); petNameAsk(line + '\n\nThen the tamer lifts the ' + PET_BY_ID[B.id].n + ' out of the pen. “What will you call it?”', petSuggest(B.id, B.t), 'pnok', 'pets'); return true; }
    if (a === 'pnok') {
      const B = G._petBuy; if (!B) return true; if (G.gold < B.c) { dlgText('“Come back with the coin.”', [['Back', 'pets']]); return true; }
      const nm = petNameRead(); G.gold -= B.c; G._petBuy = null;
      const X = ext(); X.petSold = X.petSold || {}; const tw = townByKey(B.t), sk = B.t + '|' + (tw ? petRot(tw) : 0); (X.petSold[sk] = X.petSold[sk] || []).push(B.id);
      G.pet = { v: 2, id: B.id, name: nm, fights: 0, bonus: 0, tamer: B.t, chapter: G.chapter || 1 }; syncPet(true); sfx('level'); toast(nm + ' follows you now.'); saveGame();
      dlgText('“' + nm + '. A good name. Treat them well.”', [['Back', 'back'], ['Leave', 'leave']]); return true;
    }
    if (a.startsWith('pback:')) {
      const F = petFreeRow(a.slice(6)); if (!F) { dlgText('“They\'ve gone on. Someone else\'s now.”', [['Back', 'pets']]); return true; }
      const c = Math.round(petPrice(PET_BY_ID[F.rec.id]) / 2); if (G.gold < c) { dlgText('“Half price, for an old friend. Still ' + c + ' gold.”', [['Back', 'pets']]); return true; }
      if (G.pet) petRelease(t.key); G.gold -= c; G.pet = Object.assign({}, F.rec); delete ext().petFree[a.slice(6)]; syncPet(true); saveGame();
      dlgText(F.rec.name + ' knows you from the far end of the pen.', [['Back', 'back'], ['Leave', 'leave']]); return true;
    }
    if (a === 'petinfo' && G.pet) {
      const R = petRec(), sp = PET_BY_ID[R.id], o = [];
      if (R.legacy) o.push(['Give it a name (free)', 'pren']); else if (!R.renamed) o.push(['Rename it (50g)', 'pren']);
      o.push(['Release it', 'prelease'], ['Back', 'back']);
      dlgText('“Your ' + R.name + ' — ' + sp.d + ' ' + TEMP_WORD[petTemp(R)] + ' ' + (R.fights ? 'Still ' + petWord(R) + ', by the look of them.' : 'Still green.') + '”', o); return true;
    }
    if (a === 'pren' && G.pet) {
      const R = petRec(); if (R.renamed && !R.legacy) { dlgText('“A name given twice is a name half-given. The second one is the true one; there is no third.”', [['Back', 'back']]); return true; }
      petNameAsk(R.legacy ? '“Every beast should have a name. What is theirs?”' : '“One rename, and then it is theirs for good. Fifty gold.”', R.name, 'prenok', 'back'); return true;
    }
    if (a === 'prenok' && G.pet) {
      const R = petRec(), free = R.legacy; if (!free && G.gold < 50) { dlgText('“Fifty gold. A name is worth that.”', [['Back', 'back']]); return true; }
      if (!free) { G.gold -= 50; R.renamed = true; } R.legacy = false; R.name = petNameRead(); saveGame();
      dlgText('“' + R.name + ' it is.”', [['Back', 'back'], ['Leave', 'leave']]); return true;
    }
    if (a === 'prelease' && G.pet) { const line = petRelease(t ? t.key : null); dlgText(line, [['Back', 'back'], ['Leave', 'leave']]); return true; }
    return sc.apply(this, arguments);
  };
  const sm = shopMenu;
  shopMenu = function (npc, opts) {
    const r = sm.apply(this, arguments);
    try { if (petsNW() && npc.data.role === 'tamer' && G.pet) { const i = opts.findIndex((o) => o[1] === 'petinfo'); if (i >= 0) opts[i][0] = 'Your companion: ' + petRec().name; } } catch (e) {}
    return r;
  };
}
// the coliseum books beasts honestly
{
  const nm = npcMenu;
  npcMenu = function (npc, text) {
    try { if (!G.canonWorld && npc && npc.data && npc.data.role === 'arenamaster' && G.pet && !ext().petColoWarn) { ext().petColoWarn = 1; text = (text || '') + ' “Beasts fall here same as anywhere. Bring one you can lose, or none.”'; } } catch (e) {}
    return nm.call(this, npc, text);
  };
}
Object.assign(PET_BARK, { avian: PET_BARK.avian || 'Keep that bird off the washing line.', serpent: PET_BARK.serpent || 'Is that thing — is it looking at the baby?', ooze: PET_BARK.ooze || 'Don\'t let that touch the well.' });

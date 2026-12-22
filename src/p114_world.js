// =============================== Addendum 1: the world has a temper (WTR + Seed Identity + C5 curve) ===============================
// One record per world, rolled once from the seed and the starting hero (the protection rule), never re-rolled.
// Worlds created before v69 keep canon behaviour (no record): ext().wtrV marks a world that has one.
const EL_CORE = ['fire', 'frost', 'storm', 'tide', 'earth', 'steel', 'blood', 'venom', 'shadow', 'radiant', 'void'];
const EL_EXOTIC = ['arcane', 'sonic', 'lunar', 'spirit', 'acid', 'gravity', 'bone', 'ash', 'dream'];
const EL_FAMILY = { fire: 'el', frost: 'el', storm: 'el', tide: 'el', acid: 'el', earth: 'ph', steel: 'ph', sonic: 'ph', gravity: 'ph', bone: 'ph' }; // the rest are occult
const PRIMER_EL = { scorch: 'fire', wet: 'tide', shock: 'storm', dusk: 'shadow', gleam: 'radiant', ashen: 'ash', chill: 'frost', corrode: 'acid', poison: 'venom', bleed: 'blood', haunt: 'spirit', root: 'earth', frozen: 'frost', weighted: 'gravity', calcify: 'earth', resonate: 'sonic', moonstruck: 'lunar', dread: 'dream' };
const HARD_CC = new Set(['frozen', 'fear', 'confuse', 'petrify', 'root', 'hush', 'blind']);
const TEMPERS = [
  { id: 'wildfire', n: 'Wildfire', els: ['fire'], t: 'Fire spreads: a fire hit may also scorch the nearest other foe.', dur: {} },
  { id: 'deepfreeze', n: 'Deepfreeze', els: ['frost'], t: 'Chill lasts 6 s and Frozen 2 s.', dur: { chill: 1.2, frozen: 1.11 } },
  { id: 'stormfront', n: 'Stormfront', els: ['storm'], t: 'Shocked lasts 5 s.', dur: { shock: 1.25 } },
  { id: 'lowwater', n: 'Low Water', els: ['tide'], t: 'Soaked lasts 7.5 s.', dur: { wet: 1.25 } },
  { id: 'patient', n: 'Patient Earth', els: ['earth', 'bone'], t: 'Calcify holds longer.', dur: { calcify: 1.2 } },
  { id: 'venom', n: 'Thick Venom', els: ['venom'], t: 'Poison bites harder (+20% poison).', dur: {}, dot: { venom: 1.2 } },
  { id: 'eclipse', n: 'Long Eclipse', els: ['shadow', 'radiant'], t: 'Dusked and Gleaming last 5 s.', dur: { dusk: 1.25, gleam: 1.25 } },
  { id: 'heavy', n: 'Heavy World', els: ['gravity'], t: 'Weighted lasts 6 s.', dur: { weighted: 1.2 } },
  { id: 'moon', n: 'Bright Moon', els: ['lunar'], t: 'Moonstruck lasts longer.', dur: { moonstruck: 1.2 } },
  { id: 'thinair', n: 'Thin Air', els: ['acid', 'sonic'], t: 'Corrode lasts 7 s; Resonating stacks last 6 s.', dur: { corrode: 1.17, resonate: 1.2 } },
  { id: 'ash', n: 'Restless Ash', els: ['ash', 'dream'], t: 'Ashen lasts 6 s; Dread lasts 7 s.', dur: { ashen: 1.2, dread: 1.17 } },
];
const OMENS = [
  { id: 'redmoon', n: 'Red Moon', t: 'Bleeding bites harder; Bloodmarked lasts a second longer.', dur: { bloodmark: 1.2 }, dot: { blood: 1.15 } },
  { id: 'longnight', n: 'Long Night', t: 'Dusked and Gleaming last a quarter longer; heroes are blinded for less.', dur: { dusk: 1.25, gleam: 1.25 } },
  { id: 'ashfall', n: 'Ashfall', t: 'Ashen lasts a quarter longer; fire burns 5% weaker.', dur: { ashen: 1.25 }, dmg: { fire: 0.95 } },
  { id: 'flood', n: 'Flood Season', t: 'Soaked lasts 1.5 s longer.', dur: { wet: 1.25 } },
  { id: 'ironwinter', n: 'Iron Winter', t: 'Chill lasts a second longer.', dur: { chill: 1.2 } },
  { id: 'plague', n: 'Plague Season', t: 'Poison, plague and rot tick 10% harder.', dot: { venom: 1.1 } },
  { id: 'silent', n: 'Silent Season', t: 'Hushed lasts longer; sonic damage is 10% weaker.', dur: { hush: 1.1 }, dmg: { sonic: 0.9 } },
  { id: 'grave', n: 'Grave Season', t: 'Haunting lasts a quarter longer.', dur: { haunt: 1.25 } },
  { id: 'chains', n: 'Season of Chains', t: 'Weighted holds harder.', dur: { weighted: 1.1 } },
  { id: 'bright', n: 'Bright Season', t: 'Gleaming lasts a quarter longer.', dur: { gleam: 1.25 } },
];
const LAWS = [
  { id: 'glass', g: 'WAR', w: 10, n: 'Glass War', t: 'Heroes deal 10% more damage and take 10% more.' },
  { id: 'wound', g: 'WAR', w: 9, n: 'Law of the Open Wound', t: 'The first hit on an unhurt foe deals 40% more.' },
  { id: 'slow', g: 'WAR', w: 8, n: 'Slow War', t: 'Monsters move 10% slower.' },
  { id: 'linger', g: 'SUFFERING', w: 11, n: 'Law of Lingering Wounds', t: 'Ailments heroes apply last 30% longer; ailments on heroes last 20% longer.' },
  { id: 'shared', g: 'SUFFERING', w: 9, n: 'Law of Shared Pain', t: 'Reactions deal 10% more and can fire again after 0.75 s.' },
  { id: 'clean', g: 'SUFFERING', w: 8, n: 'Clean Blood Law', t: 'Ailment damage on monsters is 15% higher.' },
  { id: 'gilded', g: 'MERCANTILE', w: 11, n: 'Gilded World', t: 'Gold drops 35% richer.' },
  { id: 'scarce', g: 'MERCANTILE', w: 10, n: 'Law of Scarcity', t: 'Gold drops 25% leaner; elites and named foes drop gear more often.' },
  { id: 'tithe', g: 'MERCANTILE', w: 7, n: 'Tithe Law', t: 'A tenth of looted gold is tithed away.' },
  { id: 'roads', g: 'ROAMING', w: 10, n: 'Law of Short Roads', t: 'Overland travel is 15% faster.' },
  { id: 'deep', g: 'ROAMING', w: 9, n: 'Law of Deep Places', t: 'Lair bosses carry 10% more health.' },
  { id: 'heralds', g: 'ROAMING', w: 8, n: 'Law of Wandering Heralds', t: 'Herald packs drop 25% more gold.' },
  { id: 'debts', g: 'GODWARD', w: 9, n: 'Law of Seven Debts', t: 'The gods keep accounts (recorded; the gauntlet itself is unchanged).' },
  { id: 'silentgods', g: 'GODWARD', w: 8, n: 'Law of Silent Gods', t: 'Haven helpers fight harder (recorded; the gods are unchanged).' },
  { id: 'throne', g: 'GODWARD', w: 7, n: 'Law of the Borrowed Throne', t: 'Heroes enter god fights rested (recorded; the gods are unchanged).' },
];
const LAW_GROUPS = ['WAR', 'SUFFERING', 'MERCANTILE', 'ROAMING', 'GODWARD'];
function wPick(r, items, wf) { let s = 0; for (const it of items) s += wf(it); let x = r.next() * s; for (const it of items) { x -= wf(it); if (x <= 0) return it; } return items[items.length - 1]; }
function rollIdentity(seed) { // B.0: the seed's identity, from its own hash stream; the Cut reads it before any hero exists
  const r = new RNG(hashStr(seed + '|seedIdentity|v1')), W = { omen: null, laws: [], dom: null, dead: null, favored: [] };
  // A.5 the omen
  W.omen = r.pick(OMENS).id;
  // B.1 laws: 2 (60%) or 3 (40%), one per group
  const nL = r.chance(0.6) ? 2 : 3, groups = LAW_GROUPS.slice();
  for (let i = 0; i < nL; i++) { const g = groups.splice(r.int(0, groups.length - 1), 1)[0]; W.laws.push(wPick(r, LAWS.filter((l) => l.g === g), (l) => l.w).id); }
  // B.2 dominant and dead, from the 11 core elements
  W.dom = r.pick(EL_CORE); do { W.dead = r.pick(EL_CORE); } while (W.dead === W.dom);
  // B.4 favoured affix trio (recorded and shown; affixes are derived per item, so weights are not yet applied)
  const af = Object.keys(typeof AFX !== 'undefined' ? AFX : {}); for (let i = 0; i < 3 && af.length; i++) W.favored.push(af.splice(r.int(0, af.length - 1), 1)[0]);
  return W;
}
function rollWorld(seed, race, cls) {
  const r = new RNG(hashStr(seed + '|wtr|v1')), W = { v: 1, attune: {}, temper: [], drift: {}, remap: [], omen: null, laws: [], dom: null, dead: null, favored: [] };
  const protect = new Set([race.el[0], race.el[1], cls.el]);
  const ALL = EL_CORE.concat(EL_EXOTIC);
  // A.1 attunement
  const nE = wPick(r, [[2, 15], [3, 50], [4, 25], [5, 10]], (x) => x[1])[0], nW = wPick(r, [[1, 20], [2, 50], [3, 30]], (x) => x[1])[0];
  const order = ALL.slice(); for (let i = order.length - 1; i > 0; i--) { const j = r.int(0, i); [order[i], order[j]] = [order[j], order[i]]; }
  let ex = 0;
  for (const el of order) { if (Object.keys(W.attune).length >= nE) break; const isEx = EL_EXOTIC.includes(el); if (isEx && ex >= 1) continue; if (isEx) ex++; W.attune[el] = { d: (8 + 2 * r.int(0, 5)) / 100, p: (10 + r.int(0, 10)) / 100 }; }
  let exW = 0, nw = 0;
  for (const el of order.slice().reverse()) { if (nw >= nW) break; if (W.attune[el] || protect.has(el)) continue; const isEx = EL_EXOTIC.includes(el); if (isEx && exW >= 1) continue; if (isEx) exW++; W.attune[el] = { d: -(6 + 3 * r.int(0, 3)) / 100, p: -(5 + r.int(0, 5)) / 100 }; nw++; }
  // A.2 temperaments: 0/1/2, never the same element, never a priming pair
  const nT = wPick(r, [[0, 25], [1, 50], [2, 25]], (x) => x[1])[0], tp = TEMPERS.slice();
  for (let i = 0; i < nT && tp.length; i++) { const t = tp.splice(r.int(0, tp.length - 1), 1)[0]; if (W.temper.some((x) => TEMPERS.find((y) => y.id === x).els.some((e) => t.els.includes(e))) || (W.temper.length && ((t.id === 'wildfire' && W.temper.includes('lowwater')) || (t.id === 'lowwater' && W.temper.includes('wildfire'))))) { i--; continue; } W.temper.push(t.id); }
  // A.3 drift: 6-10 ailments drift noticeably in duration (±6-20%; hard control −15%..+10%); the rest drift within ±5% (shown as none)
  const ails = Object.keys(STAT || {}).filter((k) => !['pact', 'phyl', 'augury', 'mirror', 'ledger', 'lantern', 'martyr', 'thorns', 'conduct', 'echo', 'challenge', 'bounty', 'bomb', 'seed'].includes(k));
  const nD = wPick(r, [[6, 20], [7, 25], [8, 25], [9, 15], [10, 15]], (x) => x[1])[0];
  const ap = ails.slice(); for (let i = 0; i < nD && ap.length; i++) { const k = ap.splice(r.int(0, ap.length - 1), 1)[0]; const hard = HARD_CC.has(k); let f = hard ? r.range(-0.15, 0.10) : r.range(-0.2, 0.2); if (Math.abs(f) < 0.06) f = f < 0 ? -0.06 : 0.06; W.drift[k] = Math.round(f * 100) / 100; }
  // A.4 reaction remapping: 2-4 paired swaps of single-element detonators inside one family; chains never touched
  const nS = wPick(r, [[2, 40], [3, 40], [4, 20]], (x) => x[1])[0];
  const fam = (el) => EL_FAMILY[el] || 'oc';
  const singles = (typeof REACT !== 'undefined' ? REACT : []).map((R, i) => ({ i, need: Array.isArray(R[0]) ? R[0] : [R[0]], dets: R[1] })).filter((x) => x.need.length === 1);
  const used = new Set();
  for (let tries = 0; W.remap.length < nS && tries < 200; tries++) {
    const X = r.pick(singles), Y = r.pick(singles); if (X.i === Y.i || used.has(X.i) || used.has(Y.i)) continue;
    const a = r.pick(X.dets), b = r.pick(Y.dets); if (a === b || fam(a) !== fam(b)) continue;
    if (X.dets.includes(b) || Y.dets.includes(a)) continue; // no duplicate recipe
    if (PRIMER_EL[X.need[0]] === b || PRIMER_EL[Y.need[0]] === a) continue; // no self-loop
    if (a === cls.el || b === cls.el) continue; // the hero's class element keeps its taught reactions
    used.add(X.i); used.add(Y.i); W.remap.push([X.i, a, Y.i, b]);
  }
  Object.assign(W, rollIdentity(seed)); // identity first, from its own stream: it never depends on the hero
  // B.8 Seed Power Index: the modelled best-case DPS swing for this seed's Dominant element and Laws
  W.spi = Math.round(((1 + 0.6 * 0.15) * (1 + 0.25 * 0.2) * (W.laws.includes('glass') ? 1.1 : 1) - 1) * 1000) / 1000;
  return W;
}
function spiBossHp(W) { return 1 + Math.min(0.08, Math.max(0, (W ? W.spi : 0) - 0.1)); }
function wtr() { return G.wtr || null; }
function hasLaw(id) { const W = wtr(); return !!(W && W.laws.includes(id)); }
// ---- the numbers the world changes ----
function worldElDmg(el, heroSide) { // Section A element layers (capped +35% / −25%) and Section B dominant/dead (heroes only)
  const W = wtr(); if (!W || !el) return 1;
  let a = 1; const at = W.attune[el]; if (at) a *= 1 + at.d;
  const om = OMENS.find((o) => o.id === W.omen); if (om && om.dmg && om.dmg[el]) a *= om.dmg[el];
  a = clamp(a, 0.75, 1.35);
  if (heroSide) { if (el === W.dom) a *= 1.15; else if (el === W.dead) a *= 0.8; }
  return a;
}
function worldDur(k, t, src) { // ailment durations: drift, temperaments, omen, primer attunement, dominant/dead, lingering law
  const W = wtr(); if (!W) return 1;
  let f = 1 + (W.drift[k] || 0);
  for (const id of W.temper) { const T = TEMPERS.find((x) => x.id === id); if (T && T.dur[k]) f *= T.dur[k]; }
  const om = OMENS.find((o) => o.id === W.omen); let of = om && om.dur && om.dur[k] ? om.dur[k] : 1;
  // an omen and a temperament on the same value: the larger applies, not both
  const tf = W.temper.map((id) => TEMPERS.find((x) => x.id === id)).filter((T) => T && T.dur[k]).reduce((m, T) => Math.max(m, T.dur[k]), 1);
  if (tf > 1 && of > 1) f = (f / tf) * Math.max(tf, of); else f *= of;
  const pe = PRIMER_EL[k]; if (pe) { const at = W.attune[pe]; if (at) f *= 1 + at.p; if (pe === W.dom) f *= 1.25; else if (pe === W.dead) f *= 0.75; }
  if (hasLaw('linger')) { const heroSrc = src && (src === G.P || src.team === 'p'); if (t && (t === G.P || t.team === 'p')) f *= 1.2; else if (heroSrc) f *= 1.3; }
  return HARD_CC.has(k) ? clamp(f, 0.8, 1.1) : clamp(f, 0.75, 1.6);
}
function reactCd() { return hasLaw('shared') ? 0.75 : 0.9; }
function worldReact() { // the per-world copy of the reaction table; canon REACT is never mutated
  const W = wtr(); if (!W || !W.remap.length) return REACT;
  if (W._react && W._reactN === REACT.length) return W._react;
  const T = REACT.map((R) => R.slice()); for (const [xi, a, yi, b] of W.remap) { if (!T[xi] || !T[yi]) continue; T[xi][1] = T[xi][1].map((e) => (e === a ? b : e)); T[yi][1] = T[yi][1].map((e) => (e === b ? a : e)); T[xi]._changed = T[yi]._changed = true; }
  Object.defineProperty(W, '_react', { value: T, enumerable: false, configurable: true, writable: true }); Object.defineProperty(W, '_reactN', { value: REACT.length, enumerable: false, configurable: true, writable: true });
  return T;
}
function reactMul(el, src) {
  const W = wtr(); if (!W) return 1;
  let m = 1; const at = W.attune[el]; if (at) m *= 1 + Math.trunc((at.d * 100) / 2) / 100;
  if (src && (src === G.P || src.team === 'p')) { if (el === W.dom) m *= 1.2; else if (el === W.dead) m *= 0.8; }
  if (hasLaw('shared')) m *= 1.1;
  return m;
}
// skill element roll, reweighted before the 14% exotic swap (B.2): Dominant ×1.5, Dead ×0.5
function seedElPick(roll, race, cls) {
  const W = wtr(), slots = [[race.el[0], 45], [race.el[1], 27], [cls.el, 28]];
  if (W) for (const s of slots) s[1] *= s[0] === W.dom ? 1.5 : s[0] === W.dead ? 0.5 : 1;
  const tot = slots[0][1] + slots[1][1] + slots[2][1]; let x = roll * tot;
  for (const s of slots) { x -= s[1]; if (x < 0) return s[0]; }
  return slots[2][0];
}
// ---- C5: calamity pressure on top of level parity, at 25% of the published curve (Julian, Dec 22) ----
const C5_SHARE = 0.25;
function calamityMul(n) { n = Math.max(1, n || 1); return { hp: 1 + C5_SHARE * 0.18 * (n - 1), dmg: 1 + C5_SHARE * 0.07 * (n - 1) }; }
// ---- wiring ----
{
  const sng = startNewGame;
  startNewGame = function (o) {
    const race = RACES[o.raceI], cls = CLASSES[o.clsI];
    const has = !G.canonWorld && (!o.restore || (o.restore.ext && o.restore.ext.wtrV));
    G.wtr = has && race && cls ? rollWorld(o.seed, race, cls) : null;
    const r = sng.apply(this, arguments);
    if (G.wtr) ext().wtrV = 1;
    return r;
  };
  const me = makeEnemy;
  makeEnemy = function (fam, level, o) {
    const e = me(fam, level, o); o = o || {};
    const realm = G.realm || (G.encPack && (G.encPack.kind === 'realm' || G.encPack.enc === 'colo'));
    if (!realm) { // C5 (gods and the coliseum are exempt)
      const c = calamityMul(G.chapter); e.maxHp *= c.hp; e.hp = e.maxHp; e.atk *= c.dmg;
    }
    const W = wtr();
    if (W && fam && !realm) {
      if (fam.el === W.dom) { e.maxHp *= 1.1; e.hp = e.maxHp; e.atk *= 1.08; } else if (fam.el === W.dead) { e.maxHp *= 0.92; e.hp = e.maxHp; }
      if (hasLaw('slow')) e.spd *= 0.9;
      if (o.boss) { e.maxHp *= spiBossHp(W); e.hp = e.maxHp; } // B.8 trim, calamity bosses only (gods exempt)
      if (hasLaw('deep') && o.boss && G.encPack && (G.encPack.story || G.encPack.boss)) { e.maxHp *= 1.1; e.hp = e.maxHp; }
    }
    return e;
  };
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) {
    const W = wtr(); if (!W || !src || !tgt) return dh(src, tgt, mult, sk, dx, dz);
    const heroSide = src === G.P || src.team === 'p', el = sk ? sk.el : src.weaponEl || (src.fam && src.fam.el) || null;
    let m = worldElDmg(el, heroSide);
    if (hasLaw('glass')) { if (heroSide) m *= 1.1; else if (tgt === G.P || tgt.team === 'p') m *= 1.1; }
    if (hasLaw('wound') && heroSide && tgt.kind === 'enemy' && tgt.hp >= tgt.maxHp) m *= 1.4;
    const r = dh(src, tgt, mult * m, sk, dx, dz);
    if (el === 'fire' && W.temper.includes('wildfire') && Math.random() < 0.5) { let nb = null, nd = 5; for (const f of (heroSide ? G.enemies : [G.P].concat(G.allies))) if (f !== tgt && f && !f.dead && f.pos) { const d = Math.hypot(f.pos.x - tgt.pos.x, f.pos.z - tgt.pos.z); if (d < nd) { nd = d; nb = f; } } if (nb) try { stAdd(nb, 'scorch', 4, src); } catch (er) {} }
    return r;
  };
  const sa = stAdd;
  stAdd = function (t, k, dur, src, n) { return sa(t, k, typeof dur === 'number' && dur > 0 && dur < 900 ? Math.max(k in PRIMER_EL ? Math.min(dur, 3) : 0, dur * worldDur(k, t, src)) : dur, src, n); };
  const ad = addDot;
  addDot = function (t, src, dps, dur, el) { const W = wtr(); if (W) { for (const id of W.temper) { const T = TEMPERS.find((x) => x.id === id); if (T && T.dot && T.dot[el]) dps *= T.dot[el]; } const om = OMENS.find((x) => x.id === W.omen); if (om && om.dot && om.dot[el]) dps *= om.dot[el]; if (hasLaw('clean') && t && t.kind === 'enemy') dps *= 1.15; } return ad(t, src, dps, dur, el); };
  const sd = spawnDrop;
  spawnDrop = function (kind, x, z, o) {
    if (kind === 'gold' && o && typeof o.amt === 'number' && wtr()) { let m = 1; if (hasLaw('gilded')) m *= 1.35; if (hasLaw('scarce')) m *= 0.75; if (hasLaw('tithe')) m *= 0.9; if (hasLaw('heralds') && G.encPack && G.encPack.boss) m *= 1.25; o.amt = Math.max(1, Math.round(o.amt * m)); }
    return sd(kind, x, z, o);
  };
  const iv = itemValue;
  itemValue = function (it) { return iv(it); }; // prices: Gilded World is applied at the shop counter (shopPrice), never to sale value
}
function shopPrice(g) { return hasLaw('gilded') ? Math.round(g * 1.2) : g; }
// ---- "This World": the record in plain words (system menu); nothing is hidden but the remap pairs ----
const EL_N = (e) => (EL[e] ? EL[e].n : cap(e));
function worldHtml() {
  const W = wtr(); if (!W) return '<h3 style="margin-top:12px">This World</h3><p class="hint">This world was made before worlds had tempers. It keeps the old, even rules.</p>';
  const om = OMENS.find((o) => o.id === W.omen), pct = (v) => (v > 0 ? '+' : '') + Math.round(v * 100) + '%';
  const att = Object.entries(W.attune), up = att.filter((x) => x[1].d > 0), dn = att.filter((x) => x[1].d < 0);
  const fams = [...new Set(W.remap.map((x) => ({ el: 'Elemental', ph: 'Physical', oc: 'Occult' })[EL_FAMILY[x[1]] || 'oc']))];
  const drifts = Object.entries(W.drift).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3);
  let h = '<h3 style="margin-top:12px">This World</h3>';
  h += '<p><b>Omen — ' + esc(om.n) + '.</b> ' + esc(om.t) + '</p>';
  h += '<p><b>Laws:</b> ' + W.laws.map((id) => { const L = LAWS.find((x) => x.id === id); return '<b>' + esc(L.n) + '</b> — ' + esc(L.t); }).join(' · ') + '</p>';
  h += '<p><b>Dominant:</b> ' + esc(EL_N(W.dom)) + ' (heroes +15%, its monsters stronger) · <b>Dead:</b> ' + esc(EL_N(W.dead)) + ' (heroes −20%, its monsters weaker)</p>';
  h += '<p><b>Empowered:</b> ' + up.map(([e, a]) => esc(EL_N(e)) + ' ' + pct(a.d)).join(', ') + ' · <b>Weakened:</b> ' + dn.map(([e, a]) => esc(EL_N(e)) + ' ' + pct(a.d)).join(', ') + '</p>';
  if (W.temper.length) h += '<p><b>Temperaments:</b> ' + W.temper.map((id) => { const T = TEMPERS.find((x) => x.id === id); return '<b>' + esc(T.n) + '</b> — ' + esc(T.t); }).join(' · ') + '</p>';
  if (drifts.length) h += '<p><b>Ailments run differently:</b> ' + drifts.map(([k, f]) => esc(cap(k)) + ' ' + pct(f)).join(', ') + '</p>';
  if (W.remap.length) h += '<p><b>Changed reactions:</b> ' + W.remap.length + ' pairs of reactions answer to different elements here (' + fams.join(', ') + '). Find them.</p>';
  h += '<p class="hint">Favoured affixes: ' + W.favored.map((id) => esc(AFX[id] ? AFX[id].n : id)).join(', ') + '.</p>';
  return h;
}
{
  const rm = renderMenu;
  renderMenu = function (tab) { rm(tab); if (tab !== 'sys') return; try { $('mbody').insertAdjacentHTML('beforeend', worldHtml()); } catch (e) {} };
}

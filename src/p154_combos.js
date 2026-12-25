// =============================== Addendum 16 Part 1: team combos — earned by friendship, Julian's 5%, delivered through the canon reaction system ===============================
// No input, no prompt, no number shown. The film is optional; the combo is not. New worlds only.
const CMB_RATE = 0.05, CMB_DARK = 0.025, CMB_PET = 0.02, CMB_UNLOCK = 5, CMB_DEEP = 8, CMB_GCD = 20, CMB_PARTY = 2, CMB_OVR = 1.8, CMB_SIG = 1.25;
const EL_PRIM = { tide: 'wet', fire: 'scorch', frost: 'chill', storm: 'shock', shadow: 'dusk', radiant: 'gleam', blood: 'bleed', steel: 'bleed', venom: 'poison', lunar: 'moonstruck', spirit: 'haunt', acid: 'corrode', earth: 'calcify', bone: 'calcify', ash: 'blind', dream: 'confuse', sonic: 'resonate', void: 'hollow' };
// ---- §6.4 the line banks ----
const COMBO_CALL = {
  stoic: ['With you.', 'Now — together.', 'I have your flank. Strike.'],
  cheerful: ['Ooh, ooh — me too!', 'Leave some for me!', 'Together! Like we practised! We never practised!'],
  grim: ['Then let us end it.', 'Hold it there. I will finish it.', 'One more grave. Ours to dig.'],
  scholar: ['The angle is perfect — now!', 'If my reckoning holds — yes!', 'Primed! Exactly as theorised!'],
  proud: ['Watch how a {R} answers.', 'Stand aside — this is mine as much as yours!', 'Again, and they will write songs!'],
  wry: ['Oh, we\'re doing this? We\'re doing this.', 'Fine. FINE. Together.', 'Don\'t tell anyone I enjoyed this.'],
  devout: ['The light goes between us!', 'Two hands, one prayer!', 'Bear witness — together!'],
  feral: ['Mine! Mine — together!', 'Pack! PACK!', 'Bite with me!'],
};
const COMBO_SIGCALL = { stoic: '{C}. As before.', cheerful: '{C}! Our one!', grim: '{C}. Again.', scholar: '{C} — the proof repeats!', proud: '{C}! Say it with me!', wry: 'Ah. {C}. Our little tradition.', devout: '{C}, by the light!', feral: '{C}! Hunt it!' };
const COMBO_AFTER = {
  stoic: ['Good. Again, if they ask for it.', 'That is how it is done.'], cheerful: ['Did you SEE that?', 'We are SO good together!'],
  grim: ['That one will not get up.', 'Quieter now.'], scholar: ['I am writing that down.', 'Remarkable. Utterly remarkable.'],
  proud: ['They will remember that.', 'Tell them who did it.'], wry: ['Huh. That actually worked.', 'I take back every complaint. Most of them.'],
  devout: ['Something blessed that.', 'Thank you — whoever was listening.'], feral: ['Ha! HA!', 'Again! Again!'],
};
const COMBO_WITNESS = ['They fight like one person now.', 'Did you two rehearse that?', 'Remind me to stand next to you two.', 'I have never seen anything like that.', 'That — that was beautiful.', 'Gods, the pair of them.', 'Do that again and I will buy every drink.', 'I felt that one in my teeth.'];
const COMBO_FIRST = ['Did they just — together? They fought as one.', 'That was the first time. I saw it. Remember I saw it.', 'Now we are a company.', 'Something changed just then. Between them.'];
const COMBO_FOE = ['They\'re — that was one move. That was ONE move.', 'Two of them at once?!', 'Break them apart!', 'They are working together — kill the pair!', 'What was THAT?', 'Nobody fights like that!', 'Fall back, fall back!', 'That is not fair. That is not FAIR.'];
const TRIO_HOLD = ['Hold it — hold it — not yet—', 'I set it. You finish it.', 'Waiting on you — make it count.', 'It is primed. Your turn.'];
const TRIO_CALL = ['Now! All three!', 'Finish it — together!', 'For the company!', 'Here I come!'];
const TRIO_NAR = ['Three hands. One blow.', 'The company strikes as one body.', 'Three answers to one question.', 'All of them, at once.'];
const DARK_CALL = ['As it is written — together.', 'The Chosen strike as one.', 'Scripture, brother. Now.', 'Two of the four, one verdict.'];
const DARK_WIT = ['They fight like we do. Gods. They fight like we do.', 'They have learned it too.', 'Their four are a company. Like us.'];
const PET_LUNGE = { faithful: '{N} — at your heel!', territorial: '{N} was already moving!', skittish: '{N} darts in — and is gone!' };
// ---- §2.3 the pair record ----
function cmbOn() { return !G.canonWorld; }
function bondOfCh(ch) { try { return ch && ch.comp ? (cdata(ch).bond || 0) : 0; } catch (e) { return 0; } }
function pairKey(x, y) { const id = (e) => (e === G.P ? 'hero' : e.comp ? e.comp.id : e.name); const a = id(x), b = id(y); return a === 'hero' || b === 'hero' ? 'hero|' + (a === 'hero' ? b : a) : [a, b].sort().join('|'); }
function pairRec(x, y) {
  const X = ext(), k = pairKey(x, y);
  if (k.startsWith('hero|')) { const c = x === G.P ? y : x; const d = cdata(c.ch || c); return d.pair || (d.pair = { known: {}, firstCombo: null, signature: null, lastComboFight: -9 }); }
  X.pair = X.pair || {}; return X.pair[k] || (X.pair[k] = { known: {}, firstCombo: null, signature: null, lastComboFight: -9 });
}
function pairBond(x, y) { if (x === G.P) return bondOfCh(y.ch); if (y === G.P) return bondOfCh(x.ch); return Math.min(bondOfCh(x.ch), bondOfCh(y.ch)); }
function pairOpen(x, y) { const b = pairBond(x, y); return x === G.P || y === G.P ? b >= CMB_UNLOCK : b >= CMB_DEEP; }
// signature crowning on crossing bond 8: the most-used pairing, ties to the most detonations, then the seed
function crownSig(R) {
  if (R.signature) return; const ks = Object.keys(R.known); if (!ks.length) return;
  ks.sort((a, b) => (R.known[b].uses - R.known[a].uses) || ((R.known[b].det || 0) - (R.known[a].det || 0)) || (hashStr(WORLD_SEED + a) - hashStr(WORLD_SEED + b)));
  R.signature = ks[0];
}
// ---- casting surface: who is a combatant, what is a damaging skill, what is ready ----
function isDmgSkill(sk) { return !!sk && !NONDMG_SHAPES[sk.shape] && (sk.power || 0) > 0; }
function cmbKit(e) { return e === G.P ? { kit: G.P.kit, cds: G.P.cds } : { kit: e.kit || [], cds: e.cds || [] }; }
function readyAnswers(e) { const K = cmbKit(e), out = []; for (let i = 0; i < K.kit.length; i++) { const s = K.kit[i]; if (isDmgSkill(s) && !(K.cds[i] > 0) && !nullAt(e.pos.x, e.pos.z, s.el)) out.push([s, i]); } return out; }
function standing2(e) { return e && (e === G.P ? !G.P.down && G.P.hp > 0 : alive(e) && !e.down); }
function cmbTarget(c, aim, dir) {
  const foes = foesOf(c).filter((t) => alive(t)); if (!foes.length) return null;
  if (aim) { let b = null, bd = 1e9; for (const t of foes) { const d = Math.hypot(t.pos.x - aim.x, t.pos.z - aim.z); if (d < bd) { bd = d; b = t; } } return b; }
  let b = null, bs = -1e9; const fx = dir ? dir.x : 0, fz = dir ? dir.z : 1;
  for (const t of foes) { const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1, s = (dx * fx + dz * fz) / d * 2 - d / 15; if (s > bs) { bs = s; b = t; } }
  return b;
}
function reactsWith(t, el) { if (!t || !t.buffs) return false; for (const R of worldReact()) { const need = Array.isArray(R[0]) ? R[0] : [R[0]]; if (R[1].includes(el) && need.every((k) => stHas(t, k))) return true; } return false; }
function primeMatch(el, primers) { for (const R of worldReact()) { const need = Array.isArray(R[0]) ? R[0] : [R[0]]; if (R[1].includes(el) && need.length === 1 && primers.includes(need[0])) return true; } return false; }
function chainFor(pA, pB, elC) { for (const R of worldReact()) { if (!Array.isArray(R[0]) || R[0].length !== 2) continue; const n = R[0]; if (((n[0] === pA && n[1] === pB) || (n[0] === pB && n[1] === pA)) && R[1].includes(elC)) return R; } return null; }
// ---- §5.1 names ----
function skParts(name) { const w = String(name || '').replace(/\s+of the\s+.*$/i, '').split(/\s+/).filter(Boolean); return w.length >= 2 ? { mod: w.slice(0, -1).join(' '), noun: w[w.length - 1] } : { mod: w[0] || 'Twin', noun: w[0] || 'Strike' }; }
function comboName(skA, skB, formal, seed) {
  const A = skParts(skA.name), B = skParts(skB.name);
  if (formal) return 'The ' + A.mod + ' ' + B.noun;
  return new RNG(seed).next() < 0.6 ? B.mod + ' ' + A.noun : A.noun + ' of the ' + B.mod + (B.mod === B.noun ? '' : ' ' + B.noun);
}
// ---- the per-fight ledger ----
function cmbFight() { return G._cmb || (G._cmb = { n: 0, lastT: -99, pairs: new Set(), trio: false, dark: false, pet: false, casts: 0 }); }
{
  const ba = beginArena;
  beginArena = function (keep) { if (keep !== true) { G._cmb = null; G._cmbPend = null; const X = ext(); X.fightN = (X.fightN || 0) + 1; } return ba.apply(this, arguments); };
}
// ---- §3 the trigger ----
function cmbPartners(c) {
  const P = G.P, allies = G.allies.filter((a) => a.kind === 'ally' && a.comp && standing2(a)), F = cmbFight(), fn = ext().fightN || 0, out = [];
  const cands = c === P ? allies : [P].concat(allies.filter((a) => a !== c));
  for (const p of cands) {
    if (!standing2(p) || !pairOpen(c, p)) continue;
    const R = pairRec(c, p), k = pairKey(c, p);
    if (F.pairs.has(k) || R.lastComboFight === fn - 1 || R.lastComboFight === fn) continue;
    const ans = readyAnswers(p); if (!ans.length) continue;
    out.push({ p, ans, R, k, bond: pairBond(c, p) });
  }
  return out;
}
function wantsCombo(c, sk, dir, aim) {
  if (!cmbOn() || G._cmbNow || G._cineNow || G.cut || G.state !== 'combat' || !G.inArena || !isDmgSkill(sk)) return null;
  if (c !== G.P && !(c.kind === 'ally' && c.comp)) return null;
  const F = cmbFight(); if (F.n >= CMB_PARTY || (G.time || 0) - F.lastT < CMB_GCD) return null;
  const L = cmbPartners(c); if (!L.length) return null;
  F.casts++;
  const roll = G._cmbForce !== undefined ? (G._cmbForce ? 0 : 1) : new RNG(String(G.seed) + '|combo|' + (ext().fightN || 0) + '|' + F.casts).next();
  if (roll >= CMB_RATE) return null;
  const t = cmbTarget(c, aim, dir); if (!t) return null;
  // selection: an answer that completes a reaction against what the target carries (the caster's primer counted), then the trio, then bond, then the seed
  const prims = Object.keys(EL_PRIM).length ? [EL_PRIM[sk.el]].filter(Boolean) : [];
  try { const st = t.buffs.st || {}; for (const k in st) if (st[k] && st[k].t > 0) prims.push(k); } catch (e) {}
  const rng = new RNG(String(G.seed) + '|cmbpick|' + (ext().fightN || 0) + '|' + F.casts);
  const score = (o) => { const det = o.ans.some(([s]) => primeMatch(s.el, prims) || reactsWith(t, s.el)); return (det ? 100 : 0) + o.bond + rng.next() * 0.01; };
  L.sort((a, b) => score(b) - score(a));
  const pick = L[0], best = pick.ans.slice().sort((a, b) => ((primeMatch(b[0].el, prims) || reactsWith(t, b[0].el)) - (primeMatch(a[0].el, prims) || reactsWith(t, a[0].el))) || (b[0].power - a[0].power))[0];
  let trio = null;
  if (!F.trio && pick.bond >= CMB_DEEP && (c === G.P || pick.p === G.P)) {
    const pA = EL_PRIM[sk.el], pB = EL_PRIM[best[0].el];
    if (pA && pB && pA !== pB) for (const x of [G.P].concat(G.allies.filter((a) => a.kind === 'ally' && a.comp))) {
      if (x === c || x === pick.p || !standing2(x)) continue;
      const ca = readyAnswers(x).find(([s]) => chainFor(pA, pB, s.el)); if (ca) { trio = { x, sk: ca[0], i: ca[1], row: chainFor(pA, pB, ca[0].el) }; break; }
    }
  }
  return { c, sk, dir, aim, t, p: pick.p, R: pick.R, key: pick.k, ask: best[0], ai: best[1], trio };
}
// the answer: a real skill, free of fuel, on its full cooldown, delivered as one detonating strike
function cmbStrike(src, t, sk, flags) {
  if (!alive(t)) return false;
  const r0 = G.reactions || 0; G._comboHit = flags || {}; G._cmbNow = true;
  try { dealHit(src, t, sk.power || 1, sk, t.pos.x - src.pos.x, t.pos.z - src.pos.z); } finally { G._comboHit = null; G._cmbNow = false; }
  return (G.reactions || 0) > r0;
}
function cmbSpend(e, i, sk) { const K = cmbKit(e); if (K.cds && i >= 0) K.cds[i] = sk.cd * (e.kind === 'enemy' ? 1.4 : 1); }
{
  // the reaction seam (§4.3): a combo detonation fires once inside the 0.9 s window, and stretches it to 1.8 s; the trio's held primer suppresses the early pair
  const xr = xpReact;
  xpReact = function (src, t, el, d) {
    const H = G._comboHit;
    if (!H || !t) return xr.apply(this, arguments);
    if (H.hold) return;
    if (H.used) return xr.apply(this, arguments);
    const saved = t._reactT, r0 = G.reactions || 0; t._reactT = 0;
    const r = xr.apply(this, arguments);
    if ((G.reactions || 0) > r0) { H.used = true; t._reactT = (G.time || 0) + CMB_OVR; } else t._reactT = saved;
    return r;
  };
  const rm = reactMul;
  reactMul = function (el, src) { const m = rm.apply(this, arguments); return G._comboHit && G._comboHit.sig ? m * CMB_SIG : m; };
  const wc = wantsCine;
  wantsCine = function (c, sk) { return G._cmbNoCine ? null : wc.apply(this, arguments); };
}
function cmbReady(Q) {
  const t = Q.t; if (!alive(t)) return true;
  const pA = EL_PRIM[Q.sk.el];
  if (Q.trio) return !pA || !!stHas(t, pA);
  return reactsWith(t, Q.ask.el) || !pA || !!stHas(t, pA);
}
function cmbArm(Q) { if (Q.done || Q.armed) return; if (cmbReady(Q)) return cmbResolve(Q); Q.armed = true; Q.wait = 1.5; (G._cmbPend = G._cmbPend || []).push(Q); }
{
  // the caster's primer may still be in flight when the film ends: the answer waits for it (1.5 s at most), then lands
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc.apply(this, arguments);
    const L = G._cmbPend; if (!L || !L.length) return;
    for (const Q of L.slice()) { Q.wait -= dt; if (cmbReady(Q) || Q.wait <= 0) { L.splice(L.indexOf(Q), 1); cmbResolve(Q); } }
  };
}
function cmbResolve(Q) {
  // exactly once, whatever the film did
  if (Q.done) return; Q.done = true;
  const { p, ask, ai, R } = Q; let t = Q.t;
  if (!alive(t)) { const f = foesOf(Q.c).filter(alive).sort((a, b) => Math.hypot(a.pos.x - t.pos.x, a.pos.z - t.pos.z) - Math.hypot(b.pos.x - t.pos.x, b.pos.z - t.pos.z))[0]; if (!f) return; t = Q.t = f; }
  const key = (Q.sk.el || '?') + '>' + (ask.el || '?');
  cmbSpend(p, ai, ask);
  let det;
  if (Q.trio) {
    const T = Q.trio; cmbStrike(p, t, ask, { hold: true }); const pB = EL_PRIM[ask.el]; if (pB && !stHas(t, pB)) stAdd(t, pB, 4, p);
    cmbSpend(T.x, T.i, T.sk); det = cmbStrike(T.x, t, T.sk, {});
    cmbFight().trio = true;
  } else det = cmbStrike(p, t, ask, { sig: R.signature === key });
  if (!det) { try { fxBurst(center(t), elHex(Q.sk.el), 14, 7); fxBurst(center(t), elHex(ask.el), 14, 7); } catch (e) {} }
  Q.det = det; cmbRecord(Q, key, det);
}
function cmbRecord(Q, key, det) {
  const R = Q.R, F = cmbFight(), fn = ext().fightN || 0;
  F.n++; F.lastT = G.time || 0; F.pairs.add(Q.key); R.lastComboFight = fn;
  const K = Q.trio ? key + '>' + Q.trio.sk.el : key;
  const k = R.known[K] || (R.known[K] = { name: Q.name, firstChapter: G.chapter, uses: 0, det: 0, form: det ? 'detonation' : 'fusion', trio: !!Q.trio });
  k.uses++; if (det) { k.det = (k.det || 0) + 1; k.form = 'detonation'; }
  if (!R.firstCombo) { R.firstCombo = { chapter: G.chapter, place: cmbPlace(), name: k.name, foe: Q.t && Q.t.name }; Q.first = true; const X = ext(); (X.cmbChron = X.cmbChron || []).push({ a: cmbWho(Q.c), b: cmbWho(Q.p), name: k.name, foe: Q.t ? Q.t.name : 'the enemy', place: R.firstCombo.place, ch: G.chapter }); }
  if (pairBond(Q.c, Q.p) >= CMB_DEEP) crownSig(R);
  G._cmbLog = (G._cmbLog || 0) + 1;
}
function cmbWho(e) { return e === G.P ? G.P.ch.name.split(' ')[0] : (e.name || '').split(' ')[0]; }
function cmbPlace() { const pk = G.encPack; if (pk && pk.enc === 'colo') return 'the coliseum'; if (pk && (pk.dg || pk.mega)) return 'the Depths'; const t = nearestTown(G.P.pos.x, G.P.pos.z); return t ? 'the country near ' + t.name : 'the wilds'; }
function cmbNameFor(Q) {
  const key = (Q.sk.el || '?') + '>' + (Q.ask.el || '?'), K = Q.trio ? key + '>' + Q.trio.sk.el : key, k = Q.R.known[K];
  if (k) return k.name;
  return Q.trio ? comboName(Q.sk, Q.trio.sk, true, '') : comboName(Q.sk, Q.ask, false, WORLD_SEED + '|cname|' + Q.key + '|' + key);
}
// ---- §6 the film: wind-up, the answer's run-in, the fused release, the reaction ----
function comboFilm(Q, castA) {
  const r = CUT_RNG(), c = Q.c, p = Q.p, isP = c === G.P, A = cineActor(c), sk = Q.sk, col = '#' + elHex(sk.el).toString(16).padStart(6, '0'), col2 = '#' + elHex(Q.ask.el).toString(16).padStart(6, '0');
  const cn = isP ? G.P.ch.name.split(' ')[0] : c.name, pn = p === G.P ? G.P.ch.name.split(' ')[0] : p.name;
  const per = (p.comp && p.comp.persona) || (p === G.P ? 'stoic' : 'stoic'), key = (sk.el || '?') + '>' + (Q.ask.el || '?'), sig = Q.R.signature === key;
  const call = sig ? fill(COMBO_SIGCALL[per] || COMBO_SIGCALL.stoic, { C: Q.name }) : fill(r.pick(COMBO_CALL[per] || COMBO_CALL.stoic), { R: (p.ch && p.ch.race ? p.ch.race.n : 'friend') });
  const t = Q.t, gy = groundY(c.pos.x, c.pos.z), sx = p.pos.x, sz = p.pos.z, tx = t.pos.x, tz = t.pos.z;
  const shots = [];
  shots.push({ cam: camClose(A, r.chance(0.5) ? 0.55 : -0.55, 2.6), who: cn, line: fill(r.pick(CINE_SHOUT[cineKind(sk) || 'special']), { S: sk.name }), col, voice: isP ? { name: G.P.ch.name, race: G.P.ch.race } : c, d: 2.2, fn: () => { G.cut.pose = { c, k: 'gather', t: 0 }; try { runeCircle(c.pos.x, c.pos.z, 3.2, elHex(sk.el), 3); } catch (e) {} } });
  // the answer: the partner comes in at the run
  const PA = p === G.P ? null : p;
  shots.push({ cam: (k) => { const e = Math.min(1, k * 1.15), mx = lerp(sx, lerp(sx, tx, 0.6), e), mz = lerp(sz, lerp(sz, tz, 0.6), e);
      if (PA) { PA.pos.x = mx; PA.pos.z = mz; try { PA.m.g.position.set(mx, groundY(mx, mz), mz); PA.m.g.rotation.y = Math.atan2(tx - mx, tz - mz); animateModel(PA.m, G.time + k * 3, 1, 1 / 60); } catch (er) {} }
      else { const ct = G.cut; if (ct && ct.hero) { ct.hero.g.position.set(mx, groundY(mx, mz), mz); ct.hero.g.rotation.y = Math.atan2(tx - mx, tz - mz); ct.dpose = e < 1 ? 'run' : 'stand'; } }
      const a = Math.atan2(tz - mz, tx - mx) + Math.PI * 0.75; return [mx + Math.cos(a) * 3.2, groundY(mx, mz) + 1.7, mz + Math.sin(a) * 3.2, mx, groundY(mx, mz) + 1.2, mz]; },
    who: pn, line: call, col: col2, voice: PA || { name: G.P.ch.name, race: G.P.ch.race }, d: 2.0, fn: () => { G.cut.pose = null; } });
  if (Q.trio) shots.push({ cam: camClose(PA || A, 0.5, 2.8), who: pn, line: r.pick(TRIO_HOLD), col: col2, voice: PA || { name: G.P.ch.name, race: G.P.ch.race }, d: 1.8, fn: castA });
  // the fused release: the answer fires, the reaction detonates, the narration names it
  const wide = 10;
  shots.push({ cam: (kk) => { const e = kk * kk * (3 - 2 * kk), a = (c.yaw || 0) + 0.3 + e * 1.4, cx = (c.pos.x + tx) / 2, cz = (c.pos.z + tz) / 2, rr = wide + e * 3; return [cx + Math.cos(a) * rr, gy + 2.4 + e * 2.4, cz + Math.sin(a) * rr, cx, gy + 1.1, cz]; },
    line: Q.trio ? Q.name + '. ' + r.pick(TRIO_NAR) : Q.name + '.', col, voice: false, d: 2.6,
    fn: () => { castA(); G._cineNow = true; try { cmbArm(Q); } finally { G._cineNow = false; } G.shake = Math.max(G.shake || 0, 0.4); try { sfx('boom'); } catch (e) {} } });
  const allies = G.allies.filter((a) => a.kind === 'ally' && !a.dead && !a.down && a !== c && a !== p), foes = G.enemies.filter((e) => alive(e) && !e.colossal);
  const first = !Q.R.firstCombo, rl = r.next();
  if ((first || rl < 0.45) && allies.length) { const w = r.pick(allies); faceEach([w], tx, tz); shots.push({ cam: camClose(w, -0.5, 2.6), who: w.name, line: r.pick(first ? COMBO_FIRST : COMBO_WITNESS), col: '#9ff0b0', voice: w, d: 2.4 }); }
  else if (rl < 0.7 && PA) shots.push({ cam: camClose(PA, -0.5, 2.6), who: pn, line: r.pick(COMBO_AFTER[per] || COMBO_AFTER.stoic), col: '#9ff0b0', voice: PA, d: 2.4 });
  else if (foes.length) { const f = r.pick(foes); faceEach([f], c.pos.x, c.pos.z); shots.push({ cam: camClose(f, 0.5, 3), who: f.name, line: r.pick(COMBO_FOE), col: '#ff9a8a', voice: f, d: 2.4 }); }
  return shots;
}
function comboRun(Q, cs) {
  Q.name = cmbNameFor(Q);
  let aDone = false; const castA = () => { if (aDone) return; aDone = true; G._cmbNoCine = true; G._cmbNow = true; try { cs(Q.c, Q.sk, Q.dir, Q.aim); } finally { G._cmbNoCine = false; G._cmbNow = false; } };
  if (G.cutsOff || !G.inArena) { castA(); cmbArm(Q); return true; }
  const shots = comboFilm(Q, castA);
  playCut(shots, () => { G.cut = null; castA(); cmbArm(Q); try { if (G._cineStand) { const s = G._cineStand; if (s.g.parent) s.g.parent.remove(s.g); G._cineStand = null; } } catch (e) {} });
  return true;
}
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    let Q = null;
    try { Q = wantsCombo(c, sk, dir, aim) || wantsDark(c, sk, dir, aim); } catch (e) { Q = null; if (G.dbg) console.log(e); }
    if (Q) return comboRun(Q, cs);
    const r = cs.apply(this, arguments);
    try { petMicro(c, sk, dir, aim); } catch (e) {}
    return r;
  };
}
// ---- §8 enemy combos: the Severer plus one, from the Prophets tier, at 2.5% ----
function wantsDark(c, sk, dir, aim) {
  if (!cmbOn() || G._cmbNow || G._cineNow || G.cut || G.state !== 'combat' || !c || c.team !== 'e' || c.dhOffice === undefined || !isDmgSkill(sk)) return null;
  if (typeof dhTier !== 'function' || dhTier() < 3) return null;
  const F = cmbFight(); if (F.dark || F.n >= CMB_PARTY + 1 || (G.time || 0) - F.lastT < CMB_GCD) return null;
  const R = dhRec(c.dhFid); if (!R) return null; const sev = R.severer;
  const four = G.enemies.filter((e) => alive(e) && e.dhFid === c.dhFid && e !== c && (c.dhOffice === sev || e.dhOffice === sev));
  const L = four.map((p) => ({ p, ans: readyAnswers(p) })).filter((o) => o.ans.length); if (!L.length) return null;
  F.casts++;
  const roll = G._cmbForceDark !== undefined ? (G._cmbForceDark ? 0 : 1) : new RNG(String(G.seed) + '|dcombo|' + (ext().fightN || 0) + '|' + F.casts).next();
  if (roll >= CMB_DARK) return null;
  const t = cmbTarget(c, aim, dir); if (!t) return null;
  F.dark = true; const o = L[0], X = ext(); X.dkPair = X.dkPair || {}; const pk = c.dhFid + '|dark';
  const PR = X.dkPair[pk] || (X.dkPair[pk] = { known: {}, firstCombo: null, signature: null, lastComboFight: -9 });
  return { c, sk, dir, aim, t, p: o.p, R: PR, key: pk, ask: o.ans[0][0], ai: o.ans[0][1], trio: null, dark: true };
}
{
  const cf = comboFilm;
  comboFilm = function (Q, castA) {
    const shots = cf.apply(this, arguments);
    if (!Q.dark) return shots;
    const r = CUT_RNG(); shots[1].line = r.pick(DARK_CALL);
    const X = ext(); if (!X.dkSeen) { X.dkSeen = 1; const w = G.allies.find((a) => a.kind === 'ally' && !a.dead && !a.down); if (w) shots.push({ cam: camClose(w, -0.5, 2.6), who: w.name, line: r.pick(DARK_WIT), col: '#9ff0b0', voice: w, d: 2.6 }); }
    return shots;
  };
}
// ---- §9 the pet micro-combo: veterans only, 2%, once per fight, no film ----
function petMicro(c, sk, dir, aim) {
  if (!cmbOn() || c !== G.P || G.state !== 'combat' || !isDmgSkill(sk) || !G.pet || G._cmbNow) return;
  const R = typeof petRec === 'function' ? petRec() : null; if (!R || (R.bonus || 0) < 5) return;
  const F = cmbFight(); if (F.pet) return;
  const pe = G.allies.find((a) => a.pet && alive(a) && !a.fleeing); if (!pe) return;
  F.casts++;
  const roll = G._cmbForcePet !== undefined ? (G._cmbForcePet ? 0 : 1) : new RNG(String(G.seed) + '|pcombo|' + (ext().fightN || 0) + '|' + F.casts).next();
  if (roll >= CMB_PET) return;
  const t = cmbTarget(c, aim, dir); if (!t) return;
  F.pet = true; const sp = PET_BY_ID[R.id], el = sp && sp.el;
  const ang = Math.atan2(pe.pos.z - t.pos.z, pe.pos.x - t.pos.x); pe.pos.x = t.pos.x + Math.cos(ang) * (t.r + 0.9); pe.pos.z = t.pos.z + Math.sin(ang) * (t.r + 0.9);
  G._cmbNow = true; try { hurt(t, (pe.atk || 10) * 1.5, pe); } finally { G._cmbNow = false; }
  if (el && EL_PRIM[el] && alive(t)) stAdd(t, EL_PRIM[el], 5, pe);
  try { fxText(pe, fill(PET_LUNGE[petTemp(R)] || PET_LUNGE.faithful, { N: R.name }), '#ffe08a', false); } catch (e) {}
  G._petMicroLog = (G._petMicroLog || 0) + 1;
}
// ---- §5.3 the Chronicle: firsts of the heart, and what each pair knows ----
{
  const ch = chronicleHtml;
  chronicleHtml = function () {
    const h = ch.apply(this, arguments);
    try {
      if (G.canonWorld) return h; const L = ext().cmbChron || []; const rows = [];
      for (const f of L) rows.push('<div class="hint">' + esc(f.a) + ' and ' + esc(f.b) + ' first fought as one: <b>' + esc(f.name) + '</b>, against ' + esc(f.foe) + ', in ' + esc(f.place) + ', chapter ' + f.ch + '.</div>');
      const known = []; for (const c of G.party || []) { try { const d = cdata(c), R = d.pair; if (!R) continue; const ks = Object.keys(R.known); if (!ks.length) continue; known.push('<div class="hint"><b>' + esc(c.name.split(' ')[0]) + '</b>: ' + ks.map((k) => esc(R.known[k].name) + (R.signature === k ? ' (theirs)' : '') + ' ×' + R.known[k].uses).join(' · ') + '</div>'); } catch (e) {} }
      if (!rows.length && !known.length) return h;
      return h + '<h3 style="color:var(--gold)">Fought as One</h3>' + rows.join('') + known.join('');
    } catch (e) { return h; }
  };
}
// harness instrumentation (§18 acceptance (a)/(b)): damage dealt by the party, and the share delivered inside combos
{
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    const A = G._dmgAudit;
    if (A && t && t.team === 'e' && src && (src === G.P || src.team === 'p') && dmg > 0) { const d = Math.min(dmg, Math.max(0, t.hp)); A.party += d; if (G._cmbNow) A.combo += d; }
    return hu.apply(this, arguments);
  };
}

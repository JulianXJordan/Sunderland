// =============================== Addendum 7 §2–§3: tags, the viability invariant, Silence traits, Nullifier auras, ward layers ===============================
const NONDMG_SHAPES = { ward: 1, heal: 1, frenzy: 1, summon: 1, blink: 1, flight: 1 };
const AREA_SHAPES = { nova: 1, zone: 1, rain: 1, slam: 1, wall: 1, cone: 1, whirl: 1 };
function skBeh(sk) { if (!sk) return null; if (sk.prj && sk.prj.beh) return sk.prj.beh; if (sk.mods && sk.mods.includes('pierce')) return 'pierce'; return sk.shape === 'orb' ? 'ballistic' : (sk.shape === 'bolt' || sk.shape === 'volley') ? 'straight' : null; }
function skTags(sk) { return { el: sk.el, shape: sk.shape, beh: skBeh(sk) }; }
function partyKits() { const out = [G.P.kit]; for (const a of G.allies) if (a.kind === 'ally' && !a.dead && a.kit) out.push(a.kit); return out; }
function silenced(sk, S) { if (!S || !sk) return false; const t = skTags(sk); return t[S.dim] === S.tag; }
// §2.2: ≥ 3 of 5 usable, at least one usable damage skill, for every member
function viable(S, kits) {
  for (const kit of kits) {
    const sk = kit.filter(Boolean); const live = sk.filter((s) => !silenced(s, S));
    if (live.length < Math.min(3, sk.length)) return false;
    if (sk.some((s) => !NONDMG_SHAPES[s.shape]) && !live.some((s) => !NONDMG_SHAPES[s.shape])) return false;
  }
  return true;
}
const SILENCE_WORDS = { el: (t) => 'The air here drinks ' + (EL[t] ? EL[t].n.toLowerCase() : t) + ' — keep it sheathed.', shape: (t) => 'Something here unmakes every ' + t + ' cast. Use the rest of what you know.', beh: (t) => 'Nothing ' + ({ pierce: 'piercing', homing: 'seeking', ballistic: 'lobbed', wave: 'rolling', straight: 'flying straight' }[t] || t) + ' survives in this place.' };
function rollSilence(rng, kits, wards) {
  const tags = { el: new Set(), shape: new Set(), beh: new Set() };
  for (const kit of kits) for (const s of kit) if (s) { const t = skTags(s); for (const d in t) if (t[d]) tags[d].add(t[d]); }
  for (let i = 0; i < 12; i++) {
    const dim = rng.pick(['el', 'shape', 'beh']), list = Array.from(tags[dim]); if (!list.length) continue;
    const S = { dim, tag: rng.pick(list) };
    if (wards.some((k) => k === 'armour') && dim === 'beh' && S.tag === 'pierce') continue; // never the sole strip answer for the encounter's own wards
    if (viable(S, kits)) return S;
  }
  return null; // no legal assignment: the encounter ships without the trait
}
// ---- ward layers ----
const WARD = {
  armour: { n: 'Armour Ward', need: 6, col: 0xc0a070 },
  mirror: { n: 'Mirror Ward', need: 12, col: 0xc0e8ff },
  regen: { n: 'Regen Ward', need: 1, col: 0x80ff90 },
  swarm: { n: 'Swarm Ward', need: 1, col: 0xffb060 },
};
function partyHas(fn) { return partyKits().some((k) => k.some((s) => s && fn(s))); }
function wardFor(e, rng) {
  const pool = ['mirror', 'regen']; if (partyHas((s) => skBeh(s) === 'pierce')) pool.push('armour'); // a strip category the party can reach
  if (e.boss) pool.push('swarm');
  return rng.pick(pool);
}
function wardLayers(e, band) { if (isCalBoss(e)) return 2 + (hashStr(String(G.seed) + G.chapter) % 2); if (e.boss || (e.aff && band >= 3)) return 2; return e.aff ? 1 : 0; }
function topWard(e) { return e && e.wards && e.wards.length ? e.wards[0] : null; }
function stripWard(e) {
  const w = e.wards.shift(); if (!w) return;
  try { fxText(e, w.n.toUpperCase() + ' BROKEN', '#ffe080', true); fxRing({ x: e.pos.x, y: e.pos.y + 1, z: e.pos.z }, 2, WARD[w.k].col, 0.5); sfx('ehit'); } catch (er) {}
  const X = ext(); if (!X.wardBark) { X.wardBark = 1; const who = G.allies.find((a) => a.kind === 'ally' && !a.down); try { if (who) partySay(who, 'Its armour\'s open — now the rest of you, work!'); } catch (er) {} }
}
function credit(e, w, n) { w.got = (w.got || 0) + n; if (w.got >= WARD[w.k].need - 1e-9) stripWard(e); }
// the damage context: what kind of hit this is, read at dealHit
let DMG = null;
{
  const dh = dealHit;
  dealHit = function (src, t, mult, sk, dx, dz) {
    const prev = DMG; DMG = { src, sk, basic: !sk, pierce: skBeh(sk) === 'pierce', area: sk && AREA_SHAPES[sk.shape] };
    try { return dh(src, t, mult, sk, dx, dz); } finally { DMG = prev; }
  };
  const hr = hurt;
  hurt = function (t, amt, src, o) {
    const w = !G.canonWorld && topWard(t);
    if (!w || !(amt > 0) || !src || src.team === 'e') return hr.call(this, t, amt, src, o);
    const ctx = DMG || {}, react = (o && o.reaction) || G._react;
    let q = false, cr = 0;
    switch (w.k) {
      case 'armour': if (react || ctx.pierce) { q = true; cr = 1; } else if (ctx.basic) cr = 0.25; break;
      case 'mirror': if (react) { q = true; cr = 1; } else if (ctx.sk && !ctx.area && src !== t) { try { hr.call(this, src, amt * 0.3, t, { reflect: true }); fxText(src, 'REFLECTED', '#c0e8ff'); } catch (er) {} } break;
      case 'regen': { q = true; const L = w.log || (w.log = []); L.push([G.time, amt]); while (L.length && G.time - L[0][0] > 2) L.shift(); if (L.reduce((s, x) => s + x[1], 0) >= t.maxHp * 0.15) cr = 1; break; }
      case 'swarm': { const adds = G.enemies.filter((x) => alive(x) && x !== t && !x.boss && !x.crownObj).length; if (adds >= 3) amt *= 0.4; else { q = true; cr = 1; } break; }
    }
    if (!q && w.k !== 'swarm') amt *= 0.6; // the answer lands in full; everything else is taxed, never walled
    const r = hr.call(this, t, amt, src, o);
    if (cr > 0 && topWard(t) === w) credit(t, w, cr);
    return r;
  };
  // DoT ticks strip Mirror Wards (12 ticks); the regen ward mends 2% max HP a second
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    const w = !G.canonWorld && topWard(e);
    if (!w) return ub(e, dt);
    const before = e.buffs.dots.map((d) => d.acc || 0);
    ub(e, dt);
    if (w.k === 'mirror') { let n = 0; e.buffs.dots.forEach((d, i) => { if (i < before.length && (d.acc || 0) < before[i]) n++; }); if (n && topWard(e) === w) credit(e, w, n); }
    if (w.k === 'regen' && !e.dead && e.hp > 0) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.02 * dt);
  };
}
// ---- Nullifier auras ----
function nullAt(x, z, el) { for (const e of G.enemies) if (e && e.nullEl === el && alive(e) && Math.hypot(e.pos.x - x, e.pos.z - z) < 8) return e; return null; }
function nullifiedFor(c, sk) {
  if (G.canonWorld || !sk || !G.inArena) return null;
  if (G.silence && silenced(sk, G.silence)) return 'silence';
  if (c && c.pos && nullAt(c.pos.x, c.pos.z, sk.el)) return 'aura';
  return null;
}
function nullifyFloater(c, sk, why) {
  try { fxText(c, 'NULLIFIED', '#b0b0ff', true); } catch (e) {}
  if (c === G.P) { G.P._nullLock = 0.5; const X = ext(); if (!G._nullTold) { G._nullTold = 1; const who = G.allies.find((a) => a.kind === 'ally' && !a.down), line = why === 'aura' ? 'That one\'s dome eats ' + (EL[sk.el] ? EL[sk.el].n.toLowerCase() : sk.el) + '. Kill it, or step out.' : SILENCE_WORDS[G.silence.dim](G.silence.tag); try { if (who) partySay(who, line); else toast(line); } catch (e) {} } }
}
{
  // the hero: a nullified cast does not fire, costs nothing, and locks casting for 0.5 s
  const us = useSkill;
  useSkill = function (i) {
    const P = G.P, sk = P && P.kit[i];
    if (P && P._nullLock > 0) return;
    const why = nullifiedFor(P, sk); if (why) { nullifyFloater(P, sk, why); return; }
    return us(i);
  };
  // everyone else: symmetric physics — the dome and the silence bind enemies too
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) { if (c !== G.P) { const why = nullifiedFor(c, sk); if (why) { nullifyFloater(c, sk, why); return; } } return cs(c, sk, dir, aim); };
  // a projectile of the nullified element dies at the dome's boundary
  const upj = updateProj;
  updateProj = function (dt) {
    const doms = G.canonWorld ? [] : G.enemies.filter((e) => e && e.nullEl && alive(e));
    if (!doms.length) return upj(dt);
    const was = new Map(); for (const p of G.proj) was.set(p, doms.some((d) => d.nullEl === p.el && Math.hypot(p.x - d.pos.x, p.z - d.pos.z) < 8));
    upj(dt);
    for (const p of G.proj.slice()) { if (was.get(p) !== false) continue; if (doms.some((d) => d.nullEl === p.el && Math.hypot(p.x - d.pos.x, p.z - d.pos.z) < 8)) { try { fxBurst({ x: p.x, y: p.y, z: p.z }, 0xb0b0ff, 4, 2); } catch (e) {} prjKill(p); } }
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    if (G.P && G.P._nullLock > 0) G.P._nullLock -= dt;
    if (G.canonWorld || G.state !== 'combat') return;
    for (const e of G.enemies) if (e && !e._wardRolled && !e.dead) rollWards(e); // later pulses arrive warded too
    for (const e of G.enemies) if (e && e.nullEl && alive(e)) { e._domeT = (e._domeT || 0) - dt; if (e._domeT <= 0) { e._domeT = 1; try { fxRing({ x: e.pos.x, y: groundY(e.pos.x, e.pos.z) + 0.1, z: e.pos.z }, 8, elHex(e.nullEl), 1); fxText(e, '⊘ ' + (EL[e.nullEl] ? EL[e.nullEl].n : e.nullEl), '#b0b0ff'); } catch (er) {} } }
    if (G.silence && G._silenceHud !== G.silence) { G._silenceHud = G.silence; }
  };
}
function rollWards(e) {
  if (!e || e._wardRolled || G.canonWorld || G.realm || e.crownObj || e.minion || e.inert) return; e._wardRolled = true;
  const n = wardLayers(e, bandOf()); if (!n) return;
  const rng = new RNG(hashStr(String(G.seed) + '|ward|' + (e.k || 0) + '|' + G.chapter + '|' + (G.dgRoom || 0)));
  e.wards = []; for (let i = 0; i < n; i++) { const k = wardFor(e, rng); e.wards.push({ k, n: WARD[k].n }); }
}
// ---- generation at the start of each fight: wards, the Silence, the Nullifier (all seeded, all checked) ----
function necessityRoll() {
  G.silence = null; G._nullTold = 0;
  if (G.canonWorld || G.realm || !G.encPack || G.encPack.enc === 'colo') return;
  const p = G.encPack, band = bandOf(), rng = new RNG(hashStr(String(G.seed) + '|necessity|' + (p.id || 'x') + '|' + (G.dgRoom || 0)));
  const foes = G.enemies.filter((e) => alive(e) && !e.crownObj && !e.minion);
  const kinds = [];
  for (const e of foes) { rollWards(e); if (e.wards) for (const w of e.wards) kinds.push(w.k); }
  const bossy = foes.some((e) => e.boss) || !!p.boss, elite = foes.some((e) => e.aff) || p.elite;
  if (band >= 2 && (bossy || (elite && rng.next() < 1 / 3))) {
    const S = rollSilence(rng, partyKits(), kinds);
    if (S) { G.silence = S; try { banner('Silence', SILENCE_WORDS[S.dim](S.tag), 3200); } catch (e) {} }
  }
  if (band >= 2 && rng.next() < 1 / 3) { // §3.2: the Nullifier — fragile, from the support class, one aura (two in Band III)
    const W = typeof wtr === 'function' ? wtr() : null, cal = G.chapterInfo && G.chapterInfo.cal;
    const els = [W && W.dom, cal && cal.el].filter(Boolean); if (!els.length) return;
    const n = band >= 3 ? 2 : 1, cands = foes.filter((e) => !e.boss && !e.aff); const used = new Set();
    for (let i = 0; i < n && cands.length; i++) {
      const el = els.find((x) => !used.has(x)); if (!el) break; used.add(el);
      const e = cands.splice(rng.int(0, cands.length - 1), 1)[0]; e.nullEl = el; e.maxHp *= 0.7; e.hp = Math.min(e.hp, e.maxHp); e.name = 'Nullifying ' + e.name;
    }
  }
}
{
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); try { necessityRoll(); } catch (e) {} };
}

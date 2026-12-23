// =============================== Addendum 4 §6.3, §10.3, §10.5 remainder (+ Addendum 7 §8): ingredients & greater draughts, scars, the Herald bar, Mortal capture, prison routes ===============================
// ---- Surges and local ingredients ----
function surgeId() { return G.chron ? Math.ceil(G.chapter / 3) : Math.ceil(calIndex() / 4); } // a Chronicle reads 9 positions as three Surges; a canon world groups four calamities
function surgeName() { const c = G.chapterInfo && G.chapterInfo.cal; return (c && c.el && EL[c.el] ? EL[c.el].n : 'Wild') + ' Surge'; }
function ingr() {
  const X = ext(); if (!X.ingr) X.ingr = { s: surgeId(), n: 0 };
  if (X.ingr.s !== surgeId()) { // a Surge ends: raw ingredients render down 4 → 1 salt
    const s = Math.floor(X.ingr.n / 4); if (s > 0) X.salts = (X.salts || 0) + s;
    if (X.ingr.n > 0) try { toast('The ' + X.ingr.n + ' ingredients of the last Surge lose their potency (' + s + ' Draught Salt' + (s === 1 ? '' : 's') + ').'); } catch (e) {}
    X.ingr = { s: surgeId(), n: 0 };
  }
  return X.ingr;
}
function addIngr(n, why) { const I = ingr(); I.n += n; try { toast('+' + n + ' ' + surgeName() + ' ingredient' + (n > 1 ? 's' : '') + (why ? ' (' + why + ')' : '')); } catch (e) {} }
function greaterN() { return Math.min(G.potions || 0, ext().gpot || 0); }
function greaterCost() { return 40 + 2 * (G.P ? G.P.ch.level : 1); }
{
  // elites and a Herald's court carry the Surge's ingredient; ordinary monsters do not
  const dl = dropLoot;
  dropLoot = function (e) {
    const r = dl.apply(this, arguments);
    try { if (e && !e.minion && !e.crownObj && G.state === 'combat' && !G.realm) { if (e.boss) addIngr(2, 'the Herald\'s court'); else if (e.aff && hashStr(String(G.time) + '|ing|' + (e.k || 0)) % 100 < 35) addIngr(1); } } catch (er) {}
    return r;
  };
  // a cache before the Herald holds one ingredient
  const se = startEncounter;
  startEncounter = function (pack) { const st = G.state; const r = se(pack); try { if (pack && pack.boss && st !== 'combat' && !pack._cacheIng) { pack._cacheIng = 1; addIngr(1, 'lair cache'); } } catch (e) {} return r; };
  // a greater draught: 60% of max health and one cleanse (never hard control); used first when it matters
  const up = usePotion;
  usePotion = function () {
    const P = G.P, X = G.P ? ext() : null;
    if (P && X && greaterN() > 0 && !(G.potCd > 0) && G.potions > 0 && !P.down && P.hp < P.maxHp) {
      const ail = (P.buffs && P.buffs.st) ? CLEANSABLE.find((k) => !HARD_CC.has(k) && stHas(P, k)) : null;
      if (P.hp < P.maxHp * 0.35 || ail) {
        const sv = ail ? Object.assign({}, stOf(P)[ail]) : null;
        if (ail) { const s = stOf(P)[ail]; s.t = 0; s.n = 0; } // the cleanse comes first, so the ailment cannot spoil the draught
        const hp0 = P.hp, n0 = G.potions; up();
        if (G.potions < n0) {
          X.gpot = Math.max(0, (X.gpot || 0) - 1);
          const gain = P.hp - hp0, extra = gain > 0 ? gain * 0.5 : 0; // the belt's 40% becomes 60%, still under Draught Sickness
          heal(P, extra);
          if (ail) try { fxText(P, 'CLEANSED', '#a0ffd0', true); } catch (e) {}
        } else if (sv) Object.assign(stOf(P)[ail], sv); // nothing was drunk: the ailment stays
        return;
      }
    }
    return up();
  };
  // camp crafting: greater draughts from local ingredients; salts back into standard draughts
  const fm = fireMenu;
  fireMenu = function (text) {
    const r = fm(text);
    try {
      const I = ingr(), X = ext(), box = $('dopts');
      if (box && box.insertAdjacentHTML) {
        let h = '';
        if (I.n > 0) h += '<div class="dopt" data-d="gcraft">Brew a greater draught — ' + greaterCost() + ' gold + 1 ' + surgeName() + ' ingredient (' + I.n + ' carried)</div>';
        if ((X.salts || 0) > 0 && G.potions < potCap()) h += '<div class="dopt" data-d="salt">Render a Draught Salt into a draught (' + X.salts + ' salts)</div>';
        if (h) box.insertAdjacentHTML('afterbegin', h);
      }
    } catch (e) {}
    return r;
  };
  const cf = campfireClick;
  campfireClick = function (a) {
    const X = G.P ? ext() : null;
    if (a === 'gcraft') {
      const I = ingr(), c = greaterCost();
      if (I.n < 1) return fireMenu('You have no ingredient from this Surge.');
      if (G.gold < c) return fireMenu('The greater draught needs ' + c + ' gold in reagents.');
      if (G.potions >= potCap() && greaterN() >= G.potions) return fireMenu('Your belt is full of greater draughts already.');
      G.gold -= c; I.n--; if (G.potions < potCap()) G.potions++; X.gpot = Math.min(G.potions, (X.gpot || 0) + 1); saveGame();
      return fireMenu('The ' + surgeName().toLowerCase() + ' ingredient dissolves into the draught. It smells of the place you took it from.');
    }
    if (a === 'salt') {
      if (!(X.salts > 0) || G.potions >= potCap()) return fireMenu();
      X.salts--; G.potions++; saveGame(); return fireMenu('The salt takes water and becomes a draught again.');
    }
    return cf(a);
  };
}
// ---- scars: a named penalty assigned when a companion is Mauled; removed only by kingdom treatment ----
const SCARS = {
  limp: { n: 'Limp', d: '−5% movement speed' },
  eye: { n: 'Dimmed Eye', d: '−8% damage with ranged skills' },
  nerve: { n: 'Shaken Nerve', d: '−8% skill recovery' },
  focus: { n: 'Cracked Focus', d: '−8% skill recovery' },
  lung: { n: 'Scarred Lung', d: '−5% max health' },
  hand: { n: 'Trembling Hand', d: '−5% damage with melee skills' },
};
const SCAR_IDS = Object.keys(SCARS);
const RANGED_SHAPES = { bolt: 1, orb: 1, chain: 1, rain: 1, beam: 1, volley: 1 }, MELEE_SHAPES = { strike: 1, slam: 1, cleave: 1, whirl: 1, dash: 1 };
function scarOf(ch) { const d = ch && ch.comp ? cdata(ch) : null; return d && d.scar ? d.scar : null; }
function assignScar(ch, src) {
  const d = cdata(ch); if (d.scar) return d.scar; // never more than one active scar
  const key = (src && src.fam && src.fam.shape) || '', loc = /brute|beast|wolf|hound/.test(key) ? ['limp', 'lung', 'hand'] : /wisp|spirit|caster/.test(key) ? ['eye', 'focus', 'nerve'] : SCAR_IDS;
  d.scar = loc[hashStr(ch.name + '|' + (G.encPack ? G.encPack.id : G.chapter)) % loc.length];
  return d.scar;
}
function scarRegenPen(ch) { const w = compWounds(ch), s = scarOf(ch); let p = 0; if (w >= 2) p += 0.10; if (s === 'nerve' || s === 'focus') p += 0.08; return Math.min(0.15, p); }
{
  const kl = kill;
  kill = function (e, src) {
    const isComp = e && e.kind === 'ally' && e.ch && e.ch.comp && !e.temp && !e.ward, w0 = isComp ? compWounds(e.ch) : 0, was = e && (e.down || e.dead);
    // Addendum 7 §8.3: a fall at two wounds at the close of a qualifying boss defeat is a Mortal capture, not a death
    if (isComp && !was && w0 >= 2 && G.state === 'combat' && canCapture(G.encPack) && G.P && (G.P.down || G.P.hp <= 0)) { e.hp = 0; e.down = true; e._mortal = true; try { refreshPlayer(true); } catch (er) {} return; }
    kl(e, src);
    if (isComp && !was && e.down && !e.perma && compWounds(e.ch) >= 2 && !scarOf(e.ch)) { const s = assignScar(e.ch, src); try { fxText(e, SCARS[s].n.toUpperCase(), '#e0a080', true); } catch (er) {} }
  };
  const ds = deriveStats;
  deriveStats = function (ch) {
    const d = ds(ch);
    try { const s = ch && ch.comp && G.P && ch !== G.P.ch ? scarOf(ch) : null; if (s === 'limp') d.spd *= 0.95; if (s === 'lung') d.maxHp *= 0.95; } catch (e) {}
    return d;
  };
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) {
    if (src && src.kind === 'ally' && src.ch && sk) { const s = scarOf(src.ch); if (s === 'eye' && RANGED_SHAPES[sk.shape]) mult *= 0.92; if (s === 'hand' && MELEE_SHAPES[sk.shape]) mult *= 0.95; }
    return dh(src, tgt, mult, sk, dx, dz);
  };
  const aa = allyAI;
  allyAI = function (a, dt) {
    aa(a, dt);
    try { if (a && a.ch && a.ch.comp && a.cds) { const p = scarRegenPen(a.ch); if (p > 0) for (let i = 0; i < a.cds.length; i++) if (a.cds[i] > 0) a.cds[i] += dt * p; } } catch (e) {}
  };
  // kingdom treatment needs one local ingredient and removes the scar penalty
  const kh = kingdomHeal;
  kingdomHeal = function (i) {
    const c = G.party[i]; if (!c) return false;
    if (ingr().n < 1) return false;
    const w = compWounds(c), s = scarOf(c);
    if (w < 2 && !s) return false;
    const cost = 300 + 10 * c.level; if (G.gold < cost) return false;
    if (w >= 2) { if (!kh(i)) return false; } else { G.gold -= cost; }
    ingr().n--; const d = cdata(c); d.scar = null; d.recovering = false; refreshPlayer(true); saveGame(); return true;
  };
  const cmn = courtMenu;
  courtMenu = function (fid, text) {
    G.party.forEach((c, i) => { if (compWounds(c) < 2 && scarOf(c)) (G._xopts = G._xopts || []).push(['Have the court healers treat ' + c.name + '’s ' + SCARS[scarOf(c)].n + ' — ' + (300 + 10 * c.level) + ' gold + 1 ingredient', 'kheal:' + i]); });
    return cmn(fid, text);
  };
}
// ---- the Herald bar: a Mauled or recovering companion sits out the next Herald attempt ----
function heraldBarred(ch) { if (!ch || !ch.comp) return false; const d = cdata(ch); return compWounds(ch) >= 2 || !!d.recovering; }
{
  const ba = beginArena;
  beginArena = function (keep) {
    const p = G.encPack;
    if (keep === true || !p || !p.boss) return ba(keep);
    const out = G.party.filter(heraldBarred); if (!out.length) return ba(keep);
    const keepParty = G.party.slice(); G.party = G.party.filter((c) => !heraldBarred(c));
    try { ba(keep); } finally { G.party = keepParty; }
    try { banner(out.map((c) => c.name).join(' and ') + (out.length > 1 ? ' stay' : ' stays') + ' behind', 'Too badly hurt to face a Herald. A healer, or five clean battles, first.', 3600); } catch (e) {}
  };
  // the Mortal capture keeps the shortened window; the recovering flag clears when the wound drops
  const vc = victory;
  victory = function () { vc.apply(this, arguments); for (const c of G.party) { const d = c && c.comp ? cdata(c) : null; if (d && d.recovering && compWounds(c) < 2) d.recovering = false; } };
}
// ---- prison routes: a jailer pack holds each captive near the lair; breaking it frees them ----
function prisonId(c) { return 'prison|' + c.comp.id; }
function ensurePrisons() {
  if (!G.P || !G.lair) return;
  for (const c of captives()) {
    const id = prisonId(c); if (G.packs.has(id) || (G.defeated && G.defeated.has(id))) continue;
    const a = (hashStr(id) % 628) / 100, x = G.lair.x + Math.cos(a) * 55, z = G.lair.z + Math.sin(a) * 55;
    if (Math.hypot(G.P.pos.x - x, G.P.pos.z - z) > 260) continue; // spawned when the hero is in the region, like any pack
    const p = { id, x, z, seed: hashStr(id), label: 'Jailers — ' + c.comp.name + ' is held here', lcol: '#ffb070' };
    try { spawnPack(p, null); p.elite = true; p.prison = c.comp.id; p.nw = 1; } catch (e) {}
  }
}
{
  const ue = updateExplore;
  let acc = 0;
  updateExplore = function (dt) { ue(dt); acc += dt; if (acc >= 2) { acc = 0; try { ensurePrisons(); } catch (e) {} } };
  const vc = victory;
  victory = function () {
    const st = G.state, p = G.encPack; vc.apply(this, arguments);
    if (st !== 'combat' || !p || !p.prison) return;
    const c = captives().find((x) => x.comp.id === p.prison); if (c) rescueCaptive(c, 'The jailers are broken. ' + c.comp.name + ' limps out of the cage and takes up a weapon.');
  };
}

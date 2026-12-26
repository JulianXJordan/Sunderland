// =============================== Addendum 4 §4: Crown mechanics — late Heralds teach the gods' governing ideas at mortal scale ===============================
const CROWNS = [
  { id: 'anchor', n: 'Anchor', god: 'Orrogath', el: 'earth', tip: 'Anchors rise. While one stands, the Herald takes half damage — break it.' },
  { id: 'bloom', n: 'Bloom Clock', god: 'Ysmeral', el: 'venom', tip: 'Blooms open on a clock. Move out, or destroy them before they open.' },
  { id: 'prism', n: 'Prism Veil', god: 'Vaelith', el: 'frost', tip: 'Veiled: direct damage is cut to a quarter. Detonated reactions land in full.' },
  { id: 'toll', n: 'Toll', god: 'The Tolling Veil', el: 'shadow', tip: 'When the bell strikes, be in a shelter ring — or break the clapper to silence it.' },
  { id: 'starfall', n: 'Starfall', god: 'Azhrakar', el: 'void', tip: 'Circles mark where stars will fall. Keep moving.' },
  { id: 'anvil', n: 'Anvil', god: 'Mordrahn', el: 'fire', tip: 'The Chainbound takes a quarter of the Herald\'s pain. Kill it to expose the Herald.' },
  { id: 'hour', n: 'Borrowed Hour', god: 'Chronoveth', el: 'void', tip: 'At half health the Herald rewinds its wounds. Control or interrupt the cast.' },
];
function crownFor(seed, chapter, el, shape, impEl) {
  let i = CROWNS.findIndex((c) => c.el === el);
  if (i < 0) { const s = shape || ''; i = /brute|golem|giant/.test(s) ? 0 : /beast|wolf|hound/.test(s) ? 1 : /wisp|spirit|ghost/.test(s) ? 3 : -1; }
  if (i < 0) i = hashStr(String(seed) + '|crown|' + chapter) % CROWNS.length;
  if (impEl && CROWNS[i].el === impEl) i = (i + 1) % CROWNS.length; // never duplicate the Imprint's core gate
  return CROWNS[i];
}
function crownTier() { const i = calIndex(); return i >= 20 ? 'crown' : i >= 14 ? 'prelude' : null; }
function crownObj(H, name, frac, x, z, col) {
  const f = { id: 'crown_obj', name, plural: engPlural(name), shape: 'wisp', abil: 'none', el: H.fam.el, col: '#2a2a32', acc: col || '#d0c080', hp: 1, dmg: 0, spd: 0, sc: 1, seed: 991 };
  const e = makeEnemy(f, H.level, { elite: true, k: 300 + (G._crownK = (G._crownK || 0) + 1) });
  e.maxHp = Math.max(1, H.maxHp * frac); e.hp = e.maxHp; e.atk = 0; e.spd = 0; e.inert = true; e.crownObj = true;
  e.pos.set(x, 0, z); try { clampEnt(e); } catch (er) {}
  G.enemies.push(e); try { G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar); } catch (er) {}
  return e;
}
function crownAnnounce(C) { const X = ext(); X.crownSeen = X.crownSeen || {}; const first = !X.crownSeen[C.id]; X.crownSeen[C.id] = 1; try { banner('Crown of ' + C.god + ': ' + C.n, C.tip, first ? 4600 : 2400); } catch (e) {} }
function heroes() { return [G.P].concat(G.allies.filter((a) => a.kind === 'ally')).filter((h) => h && alive(h)); }
function crownInit(H) {
  const tier = crownTier(); if (!tier) return;
  const cal = G.chapterInfo && G.chapterInfo.cal, C = crownFor(G.seed, G.chapter, cal && cal.el, H.fam && H.fam.shape, H._imp && H._imp.el);
  H._crown = { C, tier, t: 0, done: {}, log: [], cyc: 0, objs: [] };
  crownAnnounce(C);
}
function crownStep(H, dt) {
  const K = H._crown, C = K.C, f = H.hp / H.maxHp, pre = K.tier === 'prelude';
  K.t += dt;
  const thr = (k, at) => { if (!K.done[k] && f <= at) { K.done[k] = 1; return true; } return false; };
  const live = (o) => o && !o.dead && G.enemies.includes(o);
  K.objs = K.objs.filter(live);
  switch (C.id) {
    case 'anchor':
      for (const at of pre ? [0.66] : [0.66, 0.33]) if (thr('a' + at, at)) { const a = Math.random() * TAU; K.objs.push(K.anchor = crownObj(H, 'Anchor', 0.08, H.pos.x + Math.cos(a) * 7, H.pos.z + Math.sin(a) * 7, '#c8a060')); fxText(K.anchor, 'ANCHOR', '#c8a060', true); }
      break;
    case 'bloom':
      if (K.bloom) {
        K.bloom.t -= dt;
        if (K.bloom.t <= 0) {
          for (const b of K.bloom.list) {
            if (live(b)) { fxRing(b.pos, 2.5, 0x80d040, 0.5); for (const h of heroes()) if (Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z) < 2.5 + (h.r || 0.5)) { stAdd(h, 'poison', 5, H); stAdd(h, 'root', 1.5, H); } kill(b, null); }
            else if (!b._bloomed) { b._bloomed = 1; for (const h of heroes()) heal(h, h.maxHp * 0.02); }
          }
          K.bloom = null;
        } else for (const b of K.bloom.list) if (!live(b) && !b._bloomed) { b._bloomed = 1; for (const h of heroes()) heal(h, h.maxHp * 0.02); }
      } else if (K.t >= 25 * (K.cyc + 1) && !(pre && K.cyc >= 1)) {
        K.cyc++; const list = [];
        for (let i = 0; i < 3; i++) { const h = heroes()[i % Math.max(1, heroes().length)] || G.P, a = Math.random() * TAU; list.push(crownObj(H, 'Bloom', 0.02, h.pos.x + Math.cos(a) * 2.5, h.pos.z + Math.sin(a) * 2.5, '#80d040')); }
        K.bloom = { t: 6, list }; K.objs.push(...list);
      }
      break;
    case 'prism':
      if (K.veil > 0) { K.veil -= dt; if (K.veil <= 0) fxText(H, 'VEIL BREAKS', '#c0e8ff', true); }
      for (const at of pre ? [0.66] : [0.66, 0.33]) if (thr('p' + at, at)) { K.veil = 8; K.crack = 0; fxText(H, 'PRISM VEIL', '#c0e8ff', true); }
      break;
    case 'toll':
      if (K.silenced) break;
      if (!K.clapper && !K.clapGone) { K.clapper = crownObj(H, 'Clapper', 0.10, H.pos.x - 9, H.pos.z, '#8070a0'); K.objs.push(K.clapper); K.shelters = [0, 1].map((i) => ({ x: H.pos.x + (i ? 12 : -12), z: H.pos.z + 10 })); }
      if (K.clapper && !live(K.clapper)) { K.clapper = null; K.clapGone = 1; K.silenced = true; K.toll = null; fxText(H, 'THE BELL IS SILENT', '#c0b0ff', true); break; }
      if (K.toll) {
        K.toll.t -= dt; if (Math.random() < dt * 3) for (const s of K.shelters) fxRing(s, 3, 0xc0b0ff, 0.3);
        if (K.toll.t <= 0) {
          for (const h of heroes()) { if (K.shelters.some((s) => Math.hypot(h.pos.x - s.x, h.pos.z - s.z) < 3)) continue; hurt(h, (H.atk || 10) * 1.2, H); stAdd(h, 'dread', 4, H); }
          fxRing(H.pos, 20, 0x8070a0, 0.6); sfx('boom'); K.toll = null;
        }
      } else if (K.t >= 30 * (K.cyc + 1) && !(pre && K.cyc >= 1)) { K.cyc++; K.toll = { t: 3 }; fxText(H, 'THE BELL TOLLS', '#c0b0ff', true); }
      break;
    case 'starfall':
      for (const s of (K.stars || [])) { s.t -= dt; if (s.t <= 0 && !s.hit) { s.hit = 1; fxRing(s, 2.4, 0x9060ff, 0.5); for (const h of heroes()) if (Math.hypot(h.pos.x - s.x, h.pos.z - s.z) < 2.4) hurt(h, (H.atk || 10) * 1.0, H); } }
      K.stars = (K.stars || []).filter((s) => !s.hit);
      if (K.t >= 12 * (K.cyc + 1) && !(pre && K.cyc >= 1)) { K.cyc++; for (const h of heroes()) { const s = { x: h.pos.x, z: h.pos.z, t: 1.5 }; K.stars.push(s); fxRing(s, 2.4, 0x5030a0, 1.5); } }
      break;
    case 'anvil':
      if (K.exposed > 0) K.exposed -= dt;
      if (K.chain && !live(K.chain)) { K.chain = null; K.exposed = 5; fxText(H, 'EXPOSED', '#ffe080', true); }
      for (const at of pre ? [0.5] : [0.75, 0.5, 0.25]) if (thr('v' + at, at) && !K.chain) {
        const mn = makeEnemy(enemySummonFam(H), Math.max(1, H.level - 2), { minion: true, k: 400 + at * 100 }); mn.name = 'Chainbound ' + (mn.name || ''); mn.chainbound = true;
        mn.pos.set(H.pos.x + 3, 0, H.pos.z + 3); clampEnt(mn); G.enemies.push(mn); G.combatGroup.add(mn.mesh); G.combatGroup.add(mn.bar); K.chain = mn; fxText(mn, 'CHAINBOUND', '#ff8040', true);
      }
      break;
    case 'hour':
      K.log = K.log.filter((x) => K.t - x[0] <= 4);
      if (K.rew) { K.rew.t -= dt; if (K.rew.t <= 0) { const amt = K.rew.amt; heal(H, amt); fxText(H, 'THE HOUR RETURNS', '#a0c0ff', true); K.rew = null; } }
      else if (thr('h', 0.5)) { const amt = K.log.reduce((s, x) => s + x[1], 0); K.rew = { t: 1.5, amt }; fxText(H, 'BORROWED HOUR', '#a0c0ff', true); }
      break;
  }
}
function crownCancel(H, why) { const K = H && H._crown; if (!K) return; if (K.rew) { K.rew = null; fxText(H, 'HOUR LOST', '#ffe080', true); } if (K.toll && why !== 'damage') { K.toll = null; fxText(H, 'TOLL BROKEN', '#ffe080', true); } }
{
  const me = makeEnemy;
  makeEnemy = function () {
    const e = me.apply(this, arguments);
    try { if (e && isCalBoss(e) && !G.realm && !(G.encPack && G.encPack.enc === 'colo')) { G._crownH = e; crownInit(e); } } catch (er) {}
    return e;
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    const H = G._crownH; if (!H || !H._crown || G.state !== 'combat') return;
    if (H.dead || !G.enemies.includes(H)) { for (const o of H._crown.objs) if (!o.dead) kill(o, null); G._crownH = null; return; }
    if (H.buffs && H.buffs.stun > 0) crownCancel(H, 'stun');
    try { crownStep(H, dt); } catch (er) {}
  };
  const hr = hurt;
  hurt = function (t, amt, src, o) {
    const K = t && t._crown;
    if (K && amt > 0) {
      const C = K.C.id, react = o && o.reaction;
      if (C === 'anchor' && K.anchor && !K.anchor.dead) amt *= 0.5;
      if (C === 'prism' && K.veil > 0 && !react) { K.crack = (K.crack || 0) + amt; amt *= 0.25; if (K.crack >= t.maxHp * 0.12) { K.veil = 0; fxText(t, 'VEIL CRACKS', '#c0e8ff', true); } }
      if (C === 'anvil') { if (K.exposed > 0) amt *= 1.25; else if (K.chain && !K.chain.dead) { const tr = amt * 0.25; amt -= tr; hr.call(this, K.chain, tr, src, o); } }
      const h0 = t.hp, r = hr.call(this, t, amt, src, o);
      if (C === 'hour') { K.log.push([K.t, Math.max(0, h0 - t.hp)]); if (K.rew && Math.max(0, h0 - t.hp) >= t.maxHp * 0.06) crownCancel(t, 'interrupt'); }
      return r;
    }
    return hr.call(this, t, amt, src, o);
  };
  const sa = stAdd;
  stAdd = function (t, k, dur, src, n) {
    const r = sa.apply(this, arguments);
    try { if (t && t._crown && (HARD_CC.has(k) || k === 'stasis' || k === 'timebomb')) crownCancel(t, k); } catch (e) {}
    return r;
  };
}

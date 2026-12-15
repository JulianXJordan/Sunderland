// ---------- skills keep the strength they were learned at: levelling makes you stronger, not your old spells ----------
// A skill's rank is the level it was learned at. Its damage, healing and summons are worked out as if you were still that level,
// so a skill learned at level 5 falls behind by level 20 — and the new skills you find along the way are the ones worth slotting.
const SKREF = new Map();
function skRef(L) { // attack from level alone: no weapon, no gear
  const ch = G.P.ch, k = ch.race.id + '|' + ch.cls.id + '|' + L;
  if (!SKREF.has(k)) SKREF.set(k, deriveStats({ name: ch.name, race: ch.race, cls: ch.cls, level: L, weapon: null, gear: {}, xp: 0 }).atk);
  return SKREF.get(k);
}
function skScale(sk, lvl) { if (!sk || !sk.lv || !lvl || !G.P || sk.lv >= lvl) return 1; return clamp(skRef(sk.lv) / skRef(lvl), 0.08, 1); }
function stampSkills() {
  const P = G.P, ch = P.ch;
  if (ch.over) for (const sk of ch.over) if (sk && !sk.lv) sk.lv = ch.level;
  P.kit = ch.kit.map((s, i) => {
    const o = ch.over && ch.over[i];
    if (o) return Object.assign({}, o, { mods: o.mods.slice() });
    return ch.level >= SLOT_LEVELS[i] ? Object.assign({}, s, { mods: s.mods.slice(), tier: 1, lv: SLOT_LEVELS[i] }) : null;
  });
  for (const L of [typeof dvs === 'function' ? dvs().list : [], typeof sts === 'function' ? sts().list : []]) for (const sk of L) if (!sk.lv) sk.lv = ch.level;
}
{
  const rp = refreshPlayer;
  refreshPlayer = function (keep) { rp(keep); if (G.P && G.P.ch && G.P.ch.kit) stampSkills(); };
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) { if (sk && sk.lv && src === G.P) mult *= skScale(sk, G.P.level); return dh(src, tgt, mult, sk, dx, dz); };
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) { const was = G._castScale; G._castScale = c === G.P && sk && sk.lv ? skScale(sk, G.P.level) : 1; try { return cs(c, sk, dir, aim); } finally { G._castScale = was; } };
  const hl = heal;
  heal = function (e, amt) { return hl(e, G._castScale && G._castScale < 1 ? amt * G._castScale : amt); };
  const ms = makeSummon;
  makeSummon = function (owner, sk, level) { const m = ms(owner, sk, level); if (owner === G.P && sk && sk.lv) { const f = skScale(sk, G.P.level); m.maxHp *= f; m.hp = m.maxHp; m.atk *= f; } return m; };
  const gd = grantDivine; if (typeof gd === 'function') grantDivine = function (sk) { if (sk && !sk.lv && G.P) sk.lv = G.P.ch.level; return gd(sk); };
  const gs = grantStory; if (typeof gs === 'function') grantStory = function (sk) { if (sk && !sk.lv && G.P) sk.lv = G.P.ch.level; return gs(sk); };
  const sd = skillDesc;
  skillDesc = function (sk) {
    const base = sd(sk); if (!sk || !sk.lv || !G.P) return base;
    const f = skScale(sk, G.P.level);
    return base + ' Learned at Lv ' + sk.lv + (f < 0.995 ? ' — now at ' + Math.round(f * 100) + '% of the strength of a skill learned today.' : '.');
  };
}
// a steady supply of new skills: an insight every three levels from level 6, plus tomes, dungeons, the coliseum, relics and Heralds
const INSIGHT_EVERY = 3;
{
  const ax = addXp;
  addXp = function (n) {
    const ch = G.P && G.P.ch, l0 = ch ? ch.level : 0; const r = ax(n);
    if (ch) for (let L = l0 + 1; L <= ch.level; L++) if (L >= 6 && L % INSIGHT_EVERY === 0) { ext().ins = (ext().ins || 0) + 1; }
    return r;
  };
  const ue = updateExplore;
  updateExplore = function (dt) {
    ue(dt);
    if (G.noInsights || !ext().ins || G.state !== 'explore' || G.paused || G.cut || G.dialog || (typeof MV !== 'undefined' && MV.open)) return;
    ext().ins--; offerInsight();
  };
}
function offerInsight() {
  const P = G.P, ch = P.ch, rng = new RNG(hashStr(G.seed + '|insight|' + ch.level + '|' + (G.insightN = (G.insightN || 0) + 1)));
  const used = { shapes: new Set(P.kit.filter(Boolean).map((s) => s.shape)), names: new Set(P.kit.filter(Boolean).map((s) => s.name)) };
  const slot = rng.int(1, 4), base = genSkill(rng, ch.race, ch.cls, used, slot);
  const sk = Object.assign({}, base, { id: 'ins' + ch.level + '_' + G.insightN, seed: rng.int(1, 1e9), mods: base.mods.slice(), power: base.power * rng.range(1.0, 1.12), lv: ch.level, src: 'Insight' });
  sk.lv = ch.level;
  offerSkill(sk, 'Insight — Lv ' + ch.level);
}
{
  const rm = renderMenu;
  renderMenu = function (tab) {
    rm(tab); if (tab !== 'skills') return;
    try {
      const b = $('mbody'); b.innerHTML = b.innerHTML.replace(/At Lv 18 and Lv 28 your class evolves and each skill grows stronger and gains a new property\./, 'Skills keep the strength of the level you learned them at — they do not grow as you level. Every three levels from Lv 6 you gain an insight: a new skill at your current level to swap in. Tomes, dungeons, the Coliseum, relics and Heralds give more.');
      let h = '<h3 style="margin-top:12px">Skill strength</h3>';
      G.P.kit.forEach((sk, i) => { if (!sk) return; const f = skScale(sk, G.P.level), col = f > 0.85 ? '#9fe0a0' : f > 0.6 ? '#ffd45a' : '#ff8a7a'; h += '<div class="hint">' + (i + 1) + '. ' + esc(sk.name) + ' — learned at Lv ' + sk.lv + ' — <b style="color:' + col + '">' + Math.round(f * 100) + '%</b>' + (f < 0.6 ? ' (time to replace it)' : '') + '</div>'; });
      b.insertAdjacentHTML('beforeend', h);
    } catch (e) {}
  };
}

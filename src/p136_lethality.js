// =============================== Addendum 7 §7: target priority, sticky hero wounds, elite affixes ===============================
const PRIO_REEVAL = 4, FOCUS_CAP = 0.6;
function logPush(L, v) { const now = G.time || 0; L.push([now, v]); while (L.length && now - L[0][0] > 5) L.shift(); }
function logSum(L) { const now = G.time || 0; let s = 0; if (L) for (const x of L) if (now - x[0] <= 5) s += x[1]; return s; }
let HIT_SRC = null, LEECHBANE = false;
{
  const hr = hurt;
  hurt = function (t, amt, src, o) {
    if (G.canonWorld || !t) return hr.call(this, t, amt, src, o);
    // Executioner: +25% against targets below 35% health
    if (src && src.exec && t.hp < t.maxHp * 0.35 && amt > 0) amt *= 1.25;
    const partySrc = src && (src === G.P || src.kind === 'ally' || src.team === 'p');
    const h0 = t.hp, prev = HIT_SRC, lb = LEECHBANE;
    HIT_SRC = partySrc ? src : prev; LEECHBANE = partySrc && !!t.leechbane;
    let r;
    try { r = hr.call(this, t, amt, src, o); } finally { HIT_SRC = prev; LEECHBANE = lb; }
    const dealt = Math.max(0, h0 - t.hp);
    if (partySrc && t.team !== 'p' && t !== G.P && dealt > 0) logPush(src._dmgLog || (src._dmgLog = []), dealt);
    // a single heavy hit of ≥ 30% max health leaves a wound (if the fight is won)
    if (t === G.P && src && src.team !== 'p' && src !== G.P && dealt >= t.maxHp * 0.3 && G.state === 'combat') G.P._pendW = Math.min(2, (G.P._pendW || 0) + 1);
    return r;
  };
  const hl = heal;
  heal = function (e, amt, kind) {
    if (!G.canonWorld && amt > 0) {
      if (LEECHBANE && e === HIT_SRC) amt *= 0.25; // Leechbane: lifesteal against this enemy is cut by three quarters
      const healer = G._healer || (HIT_SRC && e === HIT_SRC ? HIT_SRC : null);
      if (healer) logPush(healer._healLog || (healer._healLog = []), Math.min(amt, Math.max(0, e.maxHp - e.hp)));
    }
    return hl.apply(this, [e, amt, kind].slice(0, arguments.length));
  };
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) { const p0 = G._healer; if (sk && sk.shape === 'heal') G._healer = c; try { return cs(c, sk, dir, aim); } finally { G._healer = p0; } };
}
// ---- §7.1 enemies choose ----
function threatOf(m) { return logSum(m._dmgLog) + 1.5 * logSum(m._healLog); }
{
  const pt = pickTarget;
  pickTarget = function (e) {
    if (G.canonWorld || !e || e.team === 'p' || G.state !== 'combat') return pt(e);
    const now = G.time || 0, C = e._tp;
    if (C && C.t && alive(C.t) && now < C.until && C.epoch === (G._prioEpoch || 0)) return C.t;
    const cands = [G.P].concat(G.allies).filter((m) => m && alive(m) && !m.ward);
    if (!cands.length) return pt(e);
    const tot = cands.reduce((s, m) => s + threatOf(m), 0) + 1e-6, ranged = e.abil === 'ranged';
    let maxS = -1e9; const sc = cands.map((m) => { const d = Math.hypot(m.pos.x - e.pos.x, m.pos.z - e.pos.z); const s = (threatOf(m) / tot) * 100 - d * (ranged ? 1 : 4); maxS = Math.max(maxS, s); return [m, s]; });
    for (const x of sc) if (x[0]._prioBonus > now) x[1] = maxS + 1; // the Nullifier's killer is everyone's business, briefly
    sc.sort((a, b) => b[1] - a[1]);
    let pick = sc[0][0];
    if (ranged && sc.length > 1) { // no more than 60% of the pack's ranged attackers on one target
      const shooters = G.enemies.filter((x) => alive(x) && x.abil === 'ranged'), cap = Math.max(1, Math.floor(shooters.length * FOCUS_CAP));
      const load = (m) => shooters.filter((x) => x !== e && x._tp && x._tp.t === m && now < x._tp.until).length;
      const under = sc.find(([m]) => load(m) < cap);
      pick = under ? under[0] : sc.slice().sort((a, b) => load(a[0]) - load(b[0]))[0][0]; // everyone at the cap: the least-watched target
    }
    e._tp = { t: pick, until: now + PRIO_REEVAL, epoch: G._prioEpoch || 0 };
    return pick;
  };
  const kl = kill;
  kill = function (e, src) {
    const r = kl(e, src);
    if (!G.canonWorld && e && e.nullEl && src && (src === G.P || src.kind === 'ally')) { src._prioBonus = (G.time || 0) + PRIO_REEVAL; G._prioEpoch = (G._prioEpoch || 0) + 1; }
    if (!G.canonWorld && e && e.team !== 'p' && e !== G.P) G._prioEpoch = (G._prioEpoch || 0) + 1; // deaths re-evaluate
    return r;
  };
}
// ---- §7.2 sticky hero wounds: −5% max health each, two at most, cleared only by treatment ----
function heroW() { return ext().heroW || 0; }
function setHeroW(n) { ext().heroW = clamp(n, 0, 2); try { refreshPlayer(true); } catch (e) {} }
{
  const uc = updateCombat;
  updateCombat = function (dt) {
    const P = G.P, was = P && P.down;
    uc(dt);
    if (!G.canonWorld && P && was && !P.down && G.state === 'combat') P._pendW = Math.min(2, (P._pendW || 0) + 1); // revived before the fight closed
    if (!G.canonWorld && G.state === 'combat') for (const e of G.enemies) if (e && e.aff && !e._aff2 && !e.dead) rollAffix2(e);
  };
  const vc = victory;
  victory = function () { const st = G.state; vc.apply(this, arguments); const P = G.P; if (st === 'combat' && P && P._pendW) { setHeroW(heroW() + P._pendW); P._pendW = 0; try { toast(heroW() >= 2 ? 'You are carrying two wounds now. They will not close on their own.' : 'That one will need dressing.'); } catch (e) {} } };
  const df = defeat;
  defeat = function () { if (G.P) G.P._pendW = 0; return df.apply(this, arguments); }; // a Fall is never taxed twice
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); if (G.P && keep !== true) G.P._pendW = 0; };
  const ds = deriveStats;
  deriveStats = function (ch) { const d = ds(ch); try { if (!G.canonWorld && G.P && ch === G.P.ch && heroW() > 0) d.maxHp *= 1 - 0.05 * heroW(); } catch (e) {} return d; };
  // camp dressing clears the first wound; kingdom treatment the second
  const fm = fireMenu;
  fireMenu = function (text) {
    if (!G.canonWorld && heroW() === 1) G._xopts = (G._xopts || []).concat([['Dress your own wound — ' + (120 + 4 * G.P.ch.level) + ' gold', 'hwound']]);
    if (!text && heroW() >= 2) text = 'You rest, but the two wounds you carry will not close by a fire. A healer — a kingdom, a temple — first.';
    return fm(text);
  };
  const cf = campfireClick;
  campfireClick = function (a) {
    if (a === 'hwound') { const c = 120 + 4 * G.P.ch.level; if (heroW() !== 1) return fireMenu(); if (G.gold < c) return fireMenu('You need ' + c + ' gold in salves and linen.'); G.gold -= c; setHeroW(0); saveGame(); return fireMenu('You clean it, pack it and bind it. It will scar, but it will close.'); }
    return cf(a);
  };
  const cmn = courtMenu;
  courtMenu = function (fid, text) { if (!G.canonWorld && heroW() > 0) G._xopts = (G._xopts || []).concat([['Have the court healers treat your wounds — ' + (300 + 10 * G.P.ch.level) + ' gold', 'hkheal']]); return cmn(fid, text); };
  const cc = courtClick;
  courtClick = function (a) {
    if (a === 'hkheal') { const c = 300 + 10 * G.P.ch.level; if (G.gold < c) return courtMenu(G.dialog.court, 'The healers ask ' + c + ' gold.'); G.gold -= c; setHeroW(heroW() - 1); saveGame(); return courtMenu(G.dialog.court, 'The healers work through the night. You leave lighter by one wound.'); }
    return cc(a);
  };
  const rm = renderMenu;
  renderMenu = function (tab) { rm(tab); if (tab !== 'char' || !G.P || !heroW()) return; try { $('mbody').insertAdjacentHTML('beforeend', '<p class="hint">' + (heroW() >= 2 ? 'Two fresh wounds, bound and bleeding through.' : 'A fresh wound, bound.') + '</p>'); } catch (e) {} };
}
// ---- §7.5 elite affixes, from Band II: one per elite, two in Band III ----
const AFFIX2 = ['leechbane', 'exec', 'secondskin'], AFFIX2_N = { leechbane: 'Leechbane', exec: 'Executioner', secondskin: 'Second Skin' };
function rollAffix2(e) {
  e._aff2 = true; const band = bandOf(); if (band < 2 || G.realm) return;
  const rng = new RNG(hashStr(String(G.seed) + '|aff2|' + (e.k || 0) + '|' + G.chapter)), n = band >= 3 ? 2 : 1, pool = AFFIX2.slice();
  for (let i = 0; i < n; i++) {
    const k = pool.splice(rng.int(0, pool.length - 1), 1)[0];
    if (k === 'leechbane') e.leechbane = true;
    if (k === 'exec') e.exec = true;
    if (k === 'secondskin') { e.wards = e.wards || []; const w = wardFor(e, rng); e.wards.push({ k: w, n: WARD[w].n }); }
    e.name = AFFIX2_N[k] + ' ' + e.name;
  }
}

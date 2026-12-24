// =============================== Addendum 7 §4–§5: basics build what skills spend; companion cast discipline ===============================
const BASIC_GAIN = 0.10, POOL_START = 0.5, TIER_COST = [0, 25, 30, 35, 40], DET_REFUND = 0.25;
function resKey(c) { const a = ARCH[(c.ch || G.P.ch).cls.arch]; return a && a.res === 'mana' ? 'mana' : 'stam'; }
function resMax(c, k) { return k === 'mana' ? c.maxMana : c.maxStam; }
function econOn() { return !G.canonWorld && G.state === 'combat'; }
function skillCostNow(sk) { if (!sk || NONDMG_SHAPES[sk.shape]) return null; const P = G.P, k = sk.res === 'mana' ? 'mana' : 'stam', M = resMax(P, k) || 100; return M * TIER_COST[clamp(sk.tier || 1, 1, 4)] / 100; }
{
  // the encounter starts at half a bar
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); if (!G.canonWorld && keep !== true && G.P) { G.P.mana = Math.min(G.P.mana, G.P.maxMana * POOL_START); G.P.stam = Math.min(G.P.stam, G.P.maxStam * POOL_START); } };
  // a basic hit generates 10% of the class resource (a multi-hit basic splits it)
  const dh = dealHit;
  dealHit = function (src, t, mult, sk, dx, dz) {
    const r = dh(src, t, mult, sk, dx, dz);
    if (econOn() && src === G.P && !sk && t && t.team !== 'p' && t !== G.P) {
      const P = G.P, k = resKey(P), M = resMax(P, k), now = G.time || 0;
      P._bg = P._bg && now - P._bg.t < 0.25 ? P._bg : { t: now, n: 0 };
      const give = Math.max(0, M * BASIC_GAIN - P._bg.n); P._bg.n += give; P[k] = Math.min(M, P[k] + give);
    }
    return r;
  };
  // damaging skills spend 25/30/35/40% of the bar by tier
  const us = useSkill;
  useSkill = function (i) {
    const P = G.P, sk = P && P.kit[i];
    if (!econOn() || !sk) return us(i);
    const c = skillCostNow(sk); if (c === null) return us(i);
    const c0 = sk.cost; sk.cost = c; try { return us(i); } finally { sk.cost = c0; }
  };
  // a detonation refunds a quarter of the detonator's cost: reactions are the efficient route
  const xr = xpReact;
  xpReact = function (src, t, el, d) {
    const before = t ? t._reactT : undefined, r = xr(src, t, el, d);
    try {
      if (econOn() && src === G.P && DMG && DMG.sk && t && t._reactT !== before) { const P = G.P, k = DMG.sk.res === 'mana' ? 'mana' : 'stam', c = skillCostNow(DMG.sk) || DMG.sk.cost || 0; P[k] = Math.min(resMax(P, k), P[k] + c * DET_REFUND); }
    } catch (e) {}
    return r;
  };
}
// §5.2: companions cast utility on triggers, and never into a known aura or Silence
function heavyIncoming(a) { return G.enemies.some((e) => alive(e) && e.ai && e.ai.st === 'wind' && { slam: 1, charge: 1, leap: 1, ring: 1, fuse: 1 }[e.ai.kind] && Math.hypot(e.pos.x - a.pos.x, e.pos.z - a.pos.z) < 12); }
{
  const aa = allyAI;
  allyAI = function (a, dt) {
    if (!G.canonWorld && a && a.kit && a.cds && G.state === 'combat') {
      const party = [G.P].concat(G.allies).filter(alive), low60 = party.some((f) => f.hp < f.maxHp * 0.6);
      for (let i = 0; i < a.kit.length; i++) {
        const sk = a.kit[i]; if (!sk || a.cds[i] > 0) continue;
        if (nullifiedFor(a, sk)) { a.cds[i] = 0.6; continue; } // the companion can see the dome too
        if (sk.shape === 'ward' && !low60 && !heavyIncoming(a)) a.cds[i] = 0.3; // a shield waits for a reason
      }
    }
    return aa(a, dt);
  };
}

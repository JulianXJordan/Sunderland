// =============================== Addendum 4 §3: the demand scheduler — Band II demands D4 Interrupt, D5 Stolen Detonation, D6 Guarded Engine ===============================
const DEMANDS = {
  D4: { n: 'Interrupt', first: 'A caster is gathering power. Break the cast — hard control, three Sundered stacks, or a heavy blow — before it lands.' },
  D5: { n: 'Stolen Detonation', first: 'A detonator-bearer reaches for your primer. Detonate it yourself before the Spark Call completes — a primer is a promise, not a savings account.' },
  D6: { n: 'Guarded Engine', first: 'A guard shields the healer. Break the guard, interrupt the healer, or pull them apart.' },
};
function demandSeen(id) { const X = ext(); X.demSeen = X.demSeen || {}; if (X.demSeen[id]) return true; X.demSeen[id] = G.time || 1; try { banner(DEMANDS[id].n, DEMANDS[id].first, 4200); } catch (e) {} return false; }
function bandOf() { const i = calIndex(); return i >= 20 ? 3 : i >= 10 ? 2 : 1; }
function intrWindow(first) { if (first) return 1.5; const i = clamp(calIndex(), 10, 19); return 1.2 - 0.4 * (i - 10) / 9; } // 1.2 s at 10 → 0.8 s by 19; first sight is slower
// ---- scheduling: at most two demand flags per pack (three for a Herald, counting its mutation/Imprint) ----
function scheduleDemands() {
  const p = G.encPack; if (!p || G.realm || (p.enc === 'colo') || bandOf() < 2) return;
  const foes = G.enemies.filter((e) => e && !e.dead && e.team === 'e' && !e.minion);
  const elite = foes.some((e) => e.aff) || p.boss || p.elite;
  if (!elite) return;
  let flags = 0; const cap = p.boss ? 2 : 2; // a Herald's third system is its mutation/Imprint
  const caster = foes.find((e) => !e.boss && (e.abil === 'healer' || e.abil === 'summoner'));
  if (caster && flags < cap) { caster._intr = true; flags++; }
  const healer = foes.find((e) => !e.boss && e.abil === 'healer');
  if (healer && flags < cap) {
    const guard = foes.find((e) => e !== healer && !e.boss && e.abil !== 'ranged' && e.abil !== 'healer' && e.abil !== 'exploder');
    if (guard) { guard._guardOf = healer; healer._guard = guard; flags++; }
  }
  if (flags < cap) {
    // no compounding denial: the bearer never comes with the party's own cast-breaker under pressure — it takes the last slot only
    const bearer = foes.find((e) => !e.boss && e.aff && !e._intr && !e._guardOf && e !== healer);
    if (bearer) { bearer._bearer = { cd: 6 }; flags++; }
  }
  G._demFlags = flags;
}
// ---- D4: interruptible casts ----
function interrupt(e, how) {
  const ai = e.ai; if (!ai || !ai.icast || ai.st !== 'wind') return false;
  try { endWind(e.m, ai.kind); flashModel(e.m, false); } catch (er) {}
  ai.icast = null; ai.st = 'recover'; ai.t = 1.4; ai.cd = Math.max(ai.cd || 0, 6);
  try { fxText(e, 'INTERRUPTED', '#ffe080', true); sfx('ehit'); } catch (er) {}
  G._interrupts = (G._interrupts || 0) + 1;
  return true;
}
{
  const sw = startWind;
  startWind = function (e, kind, w) {
    if (e && e._intr && (kind === 'heal' || kind === 'summon')) {
      const first = !demandSeen('D4'); w = intrWindow(first);
      sw(e, kind, w); e.ai.icast = { dmg: 0, hp0: e.hp, kind };
      try { fxText(e, kind === 'heal' ? 'MENDING…' : 'CALLING…', '#9fe0ff', true); } catch (er) {}
      if (stHas(e, 'sunder') && stHas(e, 'sunder').n >= 3) interrupt(e, 'sunder');
      return;
    }
    return sw(e, kind, w);
  };
  const hr = hurt;
  hurt = function (t, amt, src, o) {
    const ai = t && t.ai, h0 = t ? t.hp : 0;
    const r = hr.apply(this, arguments);
    if (ai && ai.icast && ai.st === 'wind' && src && (src === G.P || src.team === 'p' || src.kind === 'ally')) {
      ai.icast.dmg += Math.max(0, h0 - t.hp);
      if (ai.icast.dmg >= 0.06 * t.maxHp) interrupt(t, 'damage');
    }
    return r;
  };
  const sa = stAdd;
  stAdd = function (t, k, dur, src, n) {
    const r = sa.apply(this, arguments);
    try {
      if (t && t.ai && t.ai.icast && t.ai.st === 'wind') {
        if (HARD_CC.has(k)) interrupt(t, 'control');
        else if (k === 'sunder' && stHas(t, 'sunder') && stHas(t, 'sunder').n >= 3) interrupt(t, 'sunder');
      }
      // primer bookkeeping for D5: when did the party prime this monster?
      if (t && t.team === 'e' && PRIMER_EL[k] && src && (src === G.P || src.team === 'p' || src.kind === 'ally')) { t._primed = t._primed || {}; if (!t._primed[k] || !stHas(t, k)) t._primed[k] = G.time; }
    } catch (er) {}
    return r;
  };
  // a cast that completes is a named failure: Mending Surge heals more, a completed Calling brings a third
  const ai0 = enemyAI;
  enemyAI = function (e, dt) {
    const ai = e && e.ai, was = ai && ai.icast && ai.st === 'wind' ? ai.icast : null;
    if (was && e.buffs && e.buffs.stun > 0) { interrupt(e, 'stun'); return ai0(e, dt); }
    const tgt = ai && ai.heal;
    ai0(e, dt);
    if (was && ai.icast === was && ai.st !== 'wind') {
      ai.icast = null;
      try {
        if (was.kind === 'heal' && tgt && !tgt.dead) { heal(tgt, tgt.maxHp * 0.15); fxText(tgt, 'MENDING SURGE', '#7ff0a0', true); }
        if (was.kind === 'summon') { const mn = makeEnemy(enemySummonFam(e), Math.max(1, e.level - 3), { minion: true, k: 3 }); mn.pos.set(e.pos.x + 2, 0, e.pos.z - 2); clampEnt(mn); G.enemies.push(mn); G.combatGroup.add(mn.mesh); G.combatGroup.add(mn.bar); }
      } catch (er) {}
    }
  };
}
// ---- D5: Stolen Detonation ----
function sparkTarget(b) {
  let best = null, bd = 18;
  for (const t of G.enemies) {
    if (!t || t.dead || t === b || !t._primed) continue;
    if (t.boss && !(bandOf() >= 3 && b._court)) continue; // Heralds are never stolen from before Band III, and then only by a court bearer
    const d = Math.hypot(t.pos.x - b.pos.x, t.pos.z - b.pos.z); if (d > bd) continue;
    for (const k in t._primed) if (stHas(t, k) && G.time - t._primed[k] >= 4) { best = { t, k }; bd = d; break; }
  }
  return best;
}
function sparkComplete(b, S) {
  const t = S.t, k = S.k; if (!stHas(t, k)) return;
  const st = stOf(t)[k]; st.t = 0; st.n = 0; delete t._primed[k];
  let R = null; for (const r of worldReact()) { const need = Array.isArray(r[0]) ? r[0] : [r[0]]; if (need.includes(k)) { R = r; break; } }
  let bonus = 0; try { bonus = R ? R[4](b, t, b.atk || 10) * 0.6 : (b.atk || 10) * 1.2; } catch (e) { bonus = (b.atk || 10) * 1.2; }
  const half = bonus / 2;
  G._react = true;
  try {
    if (alive(t)) hurt(t, half, b, { reaction: true });
    for (const h of [G.P].concat(G.allies)) if (alive(h) && Math.hypot(h.pos.x - t.pos.x, h.pos.z - t.pos.z) < 4 + (h.r || 0.5)) hurt(h, half, b, { reaction: true });
    fxText(t, 'STOLEN DETONATION', '#ff9060', true); fxRing(t.pos, 4, 0xff9060, 0.5); sfx('boom');
  } catch (e) {} finally { G._react = false; }
}
{
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    if (G.state !== 'combat') return;
    for (const b of G.enemies) {
      if (!b || !b._bearer || b.dead) continue;
      const B = b._bearer;
      if (B.exposed > 0) B.exposed -= dt;
      if (B.call) {
        B.call.t -= dt;
        if (!stHas(B.call.t0 ? B.call.tgt : B.call.tgt, B.call.k)) { // the party detonated first: the call fails and the bearer is exposed
          B.call = null; B.exposed = 2; B.cd = 12; try { fxText(b, 'EXPOSED', '#ffe080', true); } catch (e) {} continue;
        }
        if (B.call.t <= 0) { sparkComplete(b, { t: B.call.tgt, k: B.call.k }); B.call = null; B.cd = 12; }
        else try { if (Math.random() < dt * 8) fxBeam(center(b), center(B.call.tgt), 0xff9060); } catch (e) {}
        continue;
      }
      B.cd -= dt; if (B.cd > 0) continue;
      const S = sparkTarget(b); if (!S) { B.cd = 0.5; continue; }
      demandSeen('D5');
      B.call = { tgt: S.t, k: S.k, t: 1.0 }; try { fxText(b, 'SPARK CALL', '#ff9060', true); } catch (e) {}
    }
    // D6: the guard stays with its engine
    for (const g of G.enemies) {
      if (!g || g.dead || !g._guardOf) continue;
      const h = g._guardOf; if (h.dead) { g._guardOf = null; continue; }
      const d = Math.hypot(h.pos.x - g.pos.x, h.pos.z - g.pos.z);
      if (d > 3.5 && !(g.buffs && g.buffs.stun > 0)) { try { moveEnt(g, (h.pos.x - g.pos.x) / d, (h.pos.z - g.pos.z) / d, (g.spd || 3) * 0.8 * dt); } catch (e) {} }
    }
  };
  // the guarded engine takes 40% less while its guard stands within 4 m; an exposed bearer takes 25% more
  const hr = hurt;
  hurt = function (t, amt, src, o) {
    if (t && t._guard && !t._guard.dead && !(o && o.reaction) && Math.hypot(t._guard.pos.x - t.pos.x, t._guard.pos.z - t.pos.z) <= 4) { amt *= 0.6; if (!t._guardSeen) { t._guardSeen = 1; demandSeen('D6'); try { fxText(t, 'GUARDED', '#c0d0ff', true); } catch (e) {} } }
    if (t && t._bearer && t._bearer.exposed > 0) amt *= 1.25;
    return hr.call(this, t, amt, src, o);
  };
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); if (keep !== true) try { scheduleDemands(); } catch (e) {} };
}

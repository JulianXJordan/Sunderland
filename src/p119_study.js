// =============================== Addendum 4 §5: Herald's Study — a late Herald remembers how you fought this calamity ===============================
const STUDY_NONDMG = { ward: 1, heal: 1, frenzy: 1, summon: 1, blink: 1 };
function studyRec() { const X = ext(); if (!X.study || X.study.ch !== G.chapter) X.study = { ch: G.chapter, el: {}, fam: {}, n: 0 }; return X.study; }
function calIndex() { return G.chron ? 1 + (G.chapter - 1) * 27 / 8 : G.chapter; }
function studyCount(sk) {
  if (!sk || STUDY_NONDMG[sk.shape] || !G.P) return;
  const S = studyRec(); S.n++; S.el[sk.el] = (S.el[sk.el] || 0) + 1; S.fam[sk.shape] = (S.fam[sk.shape] || 0) + 1;
  const B = G._studyBoss; if (B && B._study) { const w = B._study.win; w.push([sk.el, sk.shape]); if (w.length > 20) w.shift(); }
}
function studyLead(map, n) { let k = null, v = 0; for (const x in map) if (map[x] > v) { v = map[x]; k = x; } return k ? { k, p: v / n } : null; }
// evaluate at the lair threshold, 66% and 33%
function studyEval(e, stage) {
  const S = studyRec(); if (S.n < 24) return;
  const st = e._study || (e._study = { el: null, fam: null, elR: 0, famR: 0, win: [], decay: 0, lastP: {} });
  const le = studyLead(S.el, S.n), lf = studyLead(S.fam, S.n), learned = [];
  if (stage < 2) {
    if (!st.el && le && le.p >= 0.4) { st.el = le.k; st.elR = 0.12; learned.push(EL[le.k] ? EL[le.k].n.toLowerCase() + ' craft' : le.k); }
    if (!st.fam && lf && lf.p >= 0.35) { st.fam = lf.k; st.famR = 0.10; learned.push(lf.k + ' technique'); }
  } else { // at 33%: no increase; replace only if overtaken by 10 points
    if (st.el && le && le.k !== st.el && le.p - (S.el[st.el] || 0) / S.n >= 0.1) { st.el = le.k; learned.push(EL[le.k] ? EL[le.k].n.toLowerCase() + ' craft' : le.k); }
    if (st.fam && lf && lf.k !== st.fam && lf.p - (S.fam[st.fam] || 0) / S.n >= 0.1) { st.fam = lf.k; learned.push(lf.k + ' technique'); }
  }
  if (learned.length) try { toast((e.name || 'The Herald') + ' has studied your ' + learned.join(' and ') + '.'); } catch (er) {}
}
function studyDecay(e, dt) {
  const st = e._study; if (!st) return;
  st.decay += dt; if (st.decay < 10) return; st.decay = 0;
  const w = st.win, n = w.length || 1;
  if (st.el && w.filter((x) => x[0] === st.el).length / n < 0.3) st.elR = Math.max(0.05, st.elR - 0.02);
  if (st.fam && w.filter((x) => x[1] === st.fam).length / n < 0.3) st.famR = Math.max(0.04, st.famR - 0.02);
}
function studyMul(e, sk) {
  const st = e && e._study; if (!st || !sk) return 1;
  let m = 1;
  if (st.el && sk.el === st.el) m *= 1 - st.elR;
  if (st.fam && sk.shape === st.fam) m *= 1 - st.famR;
  m = Math.max(0.8, m); // combined Study reduction never more than 20%
  const W = typeof wtr === 'function' ? wtr() : null;
  if (W && W.dead && sk.el === W.dead) m = Math.max(m, 0.7 / 0.8); // dead-element floor: dead × study never below 70%
  return m;
}
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) { if (c === G.P && G.P) studyCount(sk); return cs(c, sk, dir, aim); };
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) {
    if (src === G.P && sk && tgt && tgt._study) mult *= studyMul(tgt, sk);
    return dh(src, tgt, mult, sk, dx, dz);
  };
  const me = makeEnemy;
  makeEnemy = function () {
    const e = me.apply(this, arguments);
    try { if (e && isCalBoss(e) && !G.realm && calIndex() >= 10 && !(G.encPack && G.encPack.enc === 'colo')) { G._studyBoss = e; e._studyStage = 0; studyEval(e, 0); } } catch (er) {}
    return e;
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    const e = G._studyBoss; if (!e || e.dead || !G.enemies.includes(e)) return;
    const f = e.hp / e.maxHp;
    if (e._studyStage < 1 && f <= 0.66) { e._studyStage = 1; studyEval(e, 1); }
    if (e._studyStage < 2 && f <= 0.33) { e._studyStage = 2; studyEval(e, 2); }
    studyDecay(e, dt);
  };
  // the memory ends with the calamity
  const sc = setupChapter;
  setupChapter = function () { sc.apply(this, arguments); G._studyBoss = null; };
}

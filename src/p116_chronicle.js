// =============================== Addendum 2, Part 2: the Chronicle Cut — 7 races, 7 classes, 9 calamities ===============================
// Drawn from the seed after the Seed Identity (D and X), before character creation, never widened (Julian: "the Cut is pure").
// Worlds from before v69 keep the full pool and 28 chapters.
const CUT_N = { races: 7, classes: 7, cals: 9 };
const STAM_ARCH = new Set(['martial', 'tank', 'shadow', 'ranged']), HEAL_ARCH = new Set(['divine', 'nature', 'support']);
const MELEE_ARCH = new Set(['martial', 'tank', 'shadow']), RANGE_ARCH = new Set(['ranged', 'arcane']);
function cutRaceOk(rs, D, X) {
  if (D !== 'steel' && !rs.some((r) => r.el.includes(D))) return 'R1';
  const xs = rs.filter((r) => r.el.includes(X)); if (xs.length > 1 || xs.some((r) => !r.el.includes(D))) return 'R2';
  const cov = new Set(); for (const r of rs) for (const e of r.el) cov.add(e); if (cov.size < 8) return 'R3';
  if (!cov.has('frost') && !cov.has('void')) return 'R4';
  return null;
}
function cutClassOk(cs, D) {
  const st = cs.filter((c) => STAM_ARCH.has(c.arch)).length; if (st < 3 || cs.length - st < 3) return 'C1';
  if (!cs.some((c) => HEAL_ARCH.has(c.arch))) return 'C2';
  if (!cs.some((c) => c.arch === 'tank')) return 'C3';
  if (cs.filter((c) => MELEE_ARCH.has(c.arch)).length < 2 || cs.filter((c) => RANGE_ARCH.has(c.arch)).length < 2) return 'C4';
  if (D === 'steel' && !cs.some((c) => c.n === 'Warrior' || c.n === 'Gladiator')) return 'C5';
  const by = {}; for (const c of cs) by[c.arch] = (by[c.arch] || 0) + 1; if (Object.values(by).some((v) => v > 3)) return 'C6';
  return null;
}
function cutCalOk(ks, D, X) {
  if (!ks[0] || ks[0].el !== D) return 'K1';
  if (!ks.slice(6).some((k) => k.el === X)) return 'K2';
  const by = {}; for (const k of ks) by[k.el] = (by[k.el] || 0) + 1;
  if (Object.keys(by).length < 6) return 'K3';
  if (Object.values(by).some((v) => v > 3)) return 'K5';
  return null;
}
function drawUntil(r, pool, n, ok, anchor) { // constructive draw: anchors first, then free slots; the stream is reproducible
  for (let t = 0; t < 400; t++) {
    const left = pool.slice(), out = [];
    if (anchor) { const a = left.filter(anchor); if (a.length) { const x = a[r.int(0, a.length - 1)]; out.push(x); left.splice(left.indexOf(x), 1); } }
    while (out.length < n && left.length) out.push(left.splice(r.int(0, left.length - 1), 1)[0]);
    if (!ok(out)) return out;
  }
  return null;
}
function theCut(seed) {
  const I = rollIdentity(seed), D = I.dom, X = I.dead;
  for (let k = 0; k < 20; k++) {
    const r = new RNG(hashStr(seed + '|theCut|v1|' + k));
    const races = drawUntil(r, RACES.filter((x) => !(x.el.includes(X) && !x.el.includes(D))).concat(RACES.filter((x) => x.el.includes(X) && x.el.includes(D))), CUT_N.races, (rs) => cutRaceOk(rs, D, X), D !== 'steel' ? (x) => x.el.includes(D) : null);
    const classes = drawUntil(r, CLASSES.slice(), CUT_N.classes, (cs) => cutClassOk(cs, D), D === 'steel' ? (c) => c.n === 'Warrior' || c.n === 'Gladiator' : (c) => c.arch === 'tank');
    let cals = null;
    for (let t = 0; t < 400 && !cals; t++) {
      const dPool = CAL.filter((c) => c.el === D), xPool = CAL.filter((c) => c.el === X), rest = CAL.filter((c) => c.el !== D && c.el !== X);
      if (!dPool.length || !xPool.length) break;
      const first = dPool[r.int(0, dPool.length - 1)], last = xPool[r.int(0, xPool.length - 1)], mid = [];
      const left = rest.concat(dPool.filter((c) => c !== first)).concat(xPool.filter((c) => c !== last));
      while (mid.length < 7) mid.push(left.splice(r.int(0, left.length - 1), 1)[0]);
      const xAt = 6 + r.int(0, 2), ks = [first].concat(mid); ks.splice(xAt, 0, last); ks.length = 9;
      if (!cutCalOk(ks, D, X)) cals = ks;
    }
    if (races && classes && cals) return { races: races.map((x) => x.id), classes: classes.map((c) => c.n), cals: cals.map((c) => c.id), D, X };
  }
  return null; // unreachable in practice (the 10,000-draw test proves it); the caller then keeps the full pool
}
function chron() { return G.chron || null; }
function cutRaceIdx(seed) { const C = theCut(seed); return C ? C.races.map((id) => RACES.findIndex((x) => x.id === id)).filter((i) => i >= 0) : null; }
function cutClassIdx(seed) { const C = theCut(seed); return C ? C.classes.map((n) => CLASSES.findIndex((c) => c.n === n)).filter((i) => i >= 0) : null; }
{
  const sng = startNewGame;
  startNewGame = function (o) {
    const isNew = !o.restore && !o.demo && !G.canonWorld, keep = o.restore && o.restore.ext && o.restore.ext.chron;
    G.chron = isNew || keep ? theCut(o.seed) : null;
    if (G.chron && isNew) { // the Cut binds the hero too: an out-of-Cut pick falls to the first legal one
      const ri = cutRaceIdx(o.seed), ci = cutClassIdx(o.seed);
      if (!ri.includes(o.raceI)) o.raceI = ri[0]; if (!ci.includes(o.clsI)) o.clsI = ci[0];
    }
    const r = sng.apply(this, arguments);
    if (G.chron) ext().chron = 1;
    return r;
  };
  // the nine calamities, in Index order
  const cp = calPick;
  calPick = function (seed, chapter) { const C = chron(); if (C && seed === G.seed) { const id = C.cals[Math.min(9, Math.max(1, chapter)) - 1]; const c = CAL.find((x) => x.id === id); if (c) return c; } return cp(seed, chapter); };
  // after the ninth Herald there is no tenth: the road goes on to the Sage and the Godrealm
  const sc = setupChapter;
  setupChapter = function () { sc(); if (chron() && G.chapter > CUT_N.cals) try { removeBoss(); } catch (e) {} };
  const sv = sageVisit;
  sageVisit = function (n) { return sv(chron() && n >= CUT_N.cals ? 28 : n); };
  // pacing: x3 experience from every source
  const ax = addXp;
  addXp = function (n) { return ax(chron() && typeof n === 'number' && n > 0 ? n * 3 : n); };
}
// the curve read at the effective index: position p stands where calamity 1 + (p-1) x 27/8 stands
{
  const cm = calamityMul;
  calamityMul = function (n) { return cm(chron() ? 1 + (Math.min(CUT_N.cals, Math.max(1, n || 1)) - 1) * 27 / 8 : n); };
}
// companions come only from the Chronicle's peoples and callings
{
  const gc = genCompanion;
  genCompanion = function (...a) {
    const c = gc(...a), C = chron(); if (!C || !c) return c;
    const cn = (CLASSES.find((x) => x.id === c.clsId) || {}).n;
    if (!C.races.includes(c.raceId) || !C.classes.includes(cn)) {
      const h = hashStr(String(c.name || '') + '|cut'), race = RACES.find((x) => x.id === C.races[h % 7]), cls = CLASSES.find((x) => x.n === C.classes[(h >> 3) % 7]);
      if (race) c.raceId = race.id; if (cls) c.clsId = cls.id;
    }
    return c;
  };
}
// character creation: only the Chronicle's 7 x 7, and the seed is the game's, not typed (Addendum 1 B.7)
{
  const rc = renderCreate;
  renderCreate = function () {
    try {
      const ri = cutRaceIdx(SEL.seed), ci = cutClassIdx(SEL.seed);
      if (ri && !ri.includes(SEL.race)) SEL.race = ri[0]; if (ci && !ci.includes(SEL.cls)) SEL.cls = ci[0];
    } catch (e) {}
    rc();
    try {
      const ri = new Set(cutRaceIdx(SEL.seed)), ci = new Set(cutClassIdx(SEL.seed));
      for (const b of document.querySelectorAll('[data-race]')) b.style.display = ri.has(+b.dataset.race) ? '' : 'none';
      for (const b of document.querySelectorAll('[data-cls]')) b.style.display = ci.has(+b.dataset.cls) ? '' : 'none';
      const s = $('cseed'); if (s) { s.readOnly = true; s.title = 'Worlds are made by the game. Share this code to invite a friend into the same world.'; }
    } catch (e) {}
  };
}
// the Chronicle page: what this world drew, and what it sealed
function chronicleHtml() {
  const C = chron(); if (!C) return '';
  const E = (e) => (EL[e] ? EL[e].n : e);
  let h = '<h3 style="margin-top:12px">The Chronicle</h3>';
  h += '<p><b>Peoples:</b> ' + C.races.map((id) => esc((RACES.find((x) => x.id === id) || {}).n || id)).join(', ') + '</p>';
  h += '<p><b>Callings:</b> ' + C.classes.map(esc).join(', ') + '</p>';
  h += '<p><b>The nine calamities:</b> ' + C.cals.map((id, i) => { const c = CAL.find((x) => x.id === id); return (i < G.chapter - 1 ? '<s>' : '') + (i + 1) + '. ' + esc(c ? c.name : id) + ' (' + esc(E(c ? c.el : '')) + ')' + (i < G.chapter - 1 ? '</s>' : ''); }).join(' · ') + '</p>';
  if (C.D === 'steel') h += '<p class="hint">This world\'s Dominant element lives in its warriors, not its peoples.</p>';
  h += '<p class="hint">Sealed — not of this Chronicle: ' + CAL.filter((c) => !C.cals.includes(c.id)).map((c) => esc(c.name)).join(', ') + '.</p>';
  return h;
}
{
  const rm = renderMenu;
  renderMenu = function (tab) { rm(tab); if (tab !== 'sys') return; try { $('mbody').insertAdjacentHTML('beforeend', chronicleHtml()); } catch (e) {} };
}

// ======================= Walker Returns playtest rulings (Julian, Dec 27) =======================
// 1. Companion supply: the wound ladder stays as built; what failed was supply. While the party is under two, every town in reach
//    keeps at least one companion who will join with no gate (a Free one); if a town's only candidates are Bound or Sworn, one of
//    them is made Free. Their muster record is re-rolled from the seed on load, so the check simply runs again.
// 2. Withdraw: from a delve (any dungeon) or a Herald's lair the hero can always leave to rebuild — the delve's progress is lost.
// 3. Aasimar halo: town people built before the race-head kit had arrived never got the halo (nor elf ears, tusks…); the
//    towns are rebuilt once when the kit lands. (A real body attached later shows its fused halo, and hides the procedural one.)
// 4. (a) The Cut fixes the world's races at genesis: their 14 bodies are fetched while the genesis cinematic plays, not when a
//    town first needs them. (b) Held weapons were sized for the procedural body and read about twice too big in a real hand.
const WALK = { wpK: 0.55, t: 0, armed: 0 };
// ---------- 1 ----------
function supplyCandidates(b) {
  const L = [];
  for (const n of b.npcs || []) if (n && n.data && !n.gone) L.push(n.data);
  try { if (typeof PF !== 'undefined' && PF.npcQ) for (const q of PF.npcQ) if (q.b === b && q.a && q.a[1]) L.push(q.a[1]); } catch (e) {}
  return L.filter((d) => d.role === 'companion' && d.muster && !(G.recruited && G.recruited.has(d.id)));
}
function ensureFreeCompanion() {
  if (G.canonWorld || !G.P || (G.party || []).length >= 2) return 0;
  let made = 0;
  for (const b of TOWNS.values()) {
    const C = supplyCandidates(b); if (!C.length) continue;
    const open = (d) => { const g = gates()[d.id]; return !g || (g.state !== 'closed' && g.state !== 'quest'); };
    if (C.some((d) => d.muster.avail === 'free' && open(d))) continue;
    const d = C.find(open); if (!d) continue;
    d.muster.avail = 'free'; d.muster.supply = true; made++;
  }
  if (made) WALK.supplied = (WALK.supplied || 0) + made;
  return made;
}
// ---------- 2 ----------
function inDelve() { const p = G.encPack; return !!p && G.inArena && (p.kind === 'dungeon' || !!p.boss || !!p.mega); }
function canWithdraw() { return inDelve() && !(G.P && (G.P.down || G.P.dead)) && (G.state === 'combat' || (G.state === 'victory' && G.midRoom)) && !G.cut; }
function delveWithdraw() {
  if (!canWithdraw()) return false;
  const pack = G.encPack, name = pack.dg ? pack.dg.name : pack.boss ? 'the lair' : 'the delve';
  G.state = 'transition'; G.paused = false; try { $('pause').classList.add('hidden'); } catch (e) {}
  fade(true);
  setTimeout(() => {
    try { leaveArena(); } catch (e) { if (G.dbg) console.log(e); }
    const P = G.P; if (G.savedPos) P.pos.copy(G.savedPos); if (G.savedYaw !== undefined) P.yaw = G.savedYaw;
    G.dgRoom = 0; G.midRoom = false; pack.abandon = false;
    for (const ch of G.party || []) if (ch.hp !== undefined && ch.maxHp) ch.hp = Math.max(ch.hp || 0, ch.maxHp * 0.4);
    G.state = 'explore'; G.graceT = 8; G.curBiome = '';
    P.pos.y = heightAt(P.pos.x, P.pos.z);
    G.fKey = ''; try { syncFollowers(true); } catch (e) {}
    try { updateChunks(P.pos.x, P.pos.z, 20); } catch (e) {}
    try { saveGame(); } catch (e) {}
    fade(false);
    toast('You withdrew from ' + name + '. Whatever you cleared there is lost — it will be waiting, from the first chamber.');
    WALK.withdrew = (WALK.withdrew || 0) + 1;
  }, 520);
  return true;
}
function withdrawUI() {
  let b = document.getElementById('wdbtn');
  if (!b) {
    b = document.createElement('button'); b.id = 'wdbtn'; b.className = 'btn alt'; b.hidden = true;
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 64px);z-index:30;font-size:13px;padding:6px 12px;opacity:.9';
    b.onclick = (ev) => { ev.stopPropagation(); if (b.dataset.arm === '1') { b.dataset.arm = ''; delveWithdraw(); } else { b.dataset.arm = '1'; b.textContent = 'Tap again — leave and lose this delve’s progress'; WALK.armT = 3; } };
    document.body.appendChild(b);
    const pz = document.querySelector('#pause .row');
    if (pz && !document.getElementById('pwithdraw')) { const q = document.createElement('button'); q.id = 'pwithdraw'; q.className = 'btn alt'; q.textContent = 'Withdraw'; q.onclick = () => { if (q.dataset.arm === '1') { q.dataset.arm = ''; delveWithdraw(); } else { q.dataset.arm = '1'; q.textContent = 'Tap again to withdraw (progress lost)'; } }; pz.appendChild(q); }
  }
  // the HUD button shows between chambers (and in the lair's lulls); the pause menu always offers it in a delve
  const show = canWithdraw() && (G.state === 'victory' || !G.enemies.some((e) => !e.dead));
  if (b.hidden === show) b.hidden = !show;
  if (show && b.dataset.arm !== '1') b.textContent = 'Withdraw from the delve';
  const q = document.getElementById('pwithdraw'); if (q) { const on = canWithdraw(); q.hidden = !on; if (!on) { q.dataset.arm = ''; q.textContent = 'Withdraw'; } }
}
// ---------- 3 ----------
{
  const gr = glbRefresh;
  glbRefresh = function () {
    gr.apply(this, arguments);
    try { if (!WALK.townsRebuilt && GLB_KITG && GLB_KITG.rc_ear && TOWNS.size && G.state === 'explore' && !G.inArena && !G.dialog) { WALK.townsRebuilt = 1; clearTowns(); } } catch (e) {}
  };
}
// ---------- 4a ----------
function preloadCutBodies() {
  try {
    const C = G.chron; if (!C || !C.races) return 0;
    if (typeof rcLoad === 'function') rcLoad();
    if (RC.st !== 'ready') return 0;
    let n = 0;
    for (const rid of C.races) { const r = RC_RACE[rid] || (rid === 'human' ? ['human', 0] : null); if (!r) continue; for (const sx of ['m', 'f']) { const k = r[0] + '_' + sx; if (RC.url[k] && RC.lib[k] === undefined) { rcNeed(k); n++; } } }
    WALK.preloaded = (WALK.preloaded || 0) + n; return n;
  } catch (e) { return 0; }
}
{
  const sng = startNewGame;
  startNewGame = function () { const r = sng.apply(this, arguments); try { preloadCutBodies(); } catch (e) {} return r; };
}
// ---------- 4b ----------
{
  const ra = rcAttach;
  rcAttach = function (m) {
    const was = m && m._rc && m._rc.on, r = ra.apply(this, arguments);
    try { const P = m.parts; if (r && !was && P && P.wp && !P.wp.userData.rcS) { P.wp.userData.rcS = P.wp.scale.x; P.wp.scale.multiplyScalar(WALK.wpK); } } catch (e) {}
    return r;
  };
  const rd = rcDetach;
  rcDetach = function (m) {
    try { const P = m && m.parts; if (P && P.wp && P.wp.userData.rcS) { const k = P.wp.userData.rcS / P.wp.scale.x; P.wp.scale.multiplyScalar(k); delete P.wp.userData.rcS; } } catch (e) {}
    return rd.apply(this, arguments);
  };
}
// ---------- tick ----------
{
  const uf = updateFx;
  updateFx = function (dt) {
    uf.apply(this, arguments);
    WALK.t -= dt;
    if (WALK.t <= 0) { WALK.t = 2; try { if (G.state === 'explore') ensureFreeCompanion(); } catch (e) {} try { if (G.chron && !WALK.preDone && RC.st !== 'off') { preloadCutBodies(); if (RC.st === 'ready') WALK.preDone = 1; } } catch (e) {} }
    try { if (typeof document !== 'undefined' && document.body) withdrawUI(); } catch (e) {}
    if (WALK.armT > 0 && (WALK.armT -= dt) <= 0) { const b = document.getElementById('wdbtn'); if (b) b.dataset.arm = ''; }
  };
}

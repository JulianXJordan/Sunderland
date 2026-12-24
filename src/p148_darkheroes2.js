// =============================== Addendum 12 step 2: the Depths floors (found at the stair, refusable), wars and raids, the Chronicle of rivals ===============================
// ---- §3.5 the dungeon venue: landmark Depths, floor 2 and deeper, 10% per floor, once per Depths run; found, never spawned on top of you ----
{
  const ba = beginArena;
  beginArena = function (keep) {
    const r = ba.apply(this, arguments);
    try {
      G._dhDun = null; const pk = G.encPack;
      if (G.canonWorld || !pk) return r;
      if (pk.ev === 'raid' && !G._dhAmb && dvs().list.length && pk.tkey) { // a raid crashed by a third faction's four, at its midpoint
        const rng = new RNG(WORLD_SEED + '|dhraid|' + (pk.id || pk.tkey) + '|ch' + G.chapter);
        if (rng.next() < 0.10 || G._dhForceRaid) { const fid = dhPick(rng); if (fid) { const sk = dvs().list[dvs().list.length - 1]; G._dhAmb = { fid, boss: null, t: 0, phase: 'wait', target: sk.k, sk, breaks: 0, live: false, venue: 'raid' }; } }
      }
      if (!pk.mega || !pk.dg || (G.dgRoom || 0) < 1 || G.dgRoom >= pk.rooms - 1 || !dvs().list.length) return r;
      const run = G._dgRun || 0; pk._dhRuns = pk._dhRuns || {}; if (pk._dhRuns[run]) return r;
      const rng = new RNG(WORLD_SEED + '|dhfl|' + pk.dg.key + '|' + G.dgRoom);
      if (!(rng.next() < 0.10 || G._dhForceFloor)) return r;
      const fid = dhPick(rng); if (!fid) return r;
      pk._dhRuns[run] = true;
      const sk = dvs().list[dvs().list.length - 1];
      G._dhDun = { fid, sk, shown: false };
    } catch (e) {}
    return r;
  };
  // the floor's own fight comes first; the four hold the stair and wait for it to end
  const vi = victory;
  victory = function () {
    const D = G._dhDun;
    if (D && !D.shown && G.state === 'combat' && !G.canonWorld) { D.shown = true; return dhStair(D); }
    return vi.apply(this, arguments);
  };
}
function dhStair(D) {
  const A = { fid: D.fid, boss: null, t: 0, phase: 'wait', target: D.sk.k, sk: D.sk, breaks: 0, live: false, venue: 'dungeon' };
  const rr = ((G.arena && G.arena.r) || 22) - 3, ang = Math.atan2(-G.P.pos.z, -G.P.pos.x); A.px = Math.cos(ang) * rr; A.pz = Math.sin(ang) * rr;
  G._dhAmb = A; dhArrive(A);
  for (const e of A.four) e.arrive = 1e9; // idle at the stair: visible, not aggressive
  A.held = true;
  const R = dhRec(D.fid), lead = A.four[0];
  const line = dhTier() === 4 && dhGodsSlain() ? dhLine('amb', { fid: D.fid, S: D.sk.name }) : fillS(({ 1: ['You felt the floor change, didn\'t you. We have been ahead of you since the stair.', '{S}. Hand it over and the deep keeps its other secrets.'], 2: ['We dreamed this floor. All four of us, the same dream, the same stair. Tell us again that dreams are nothing.', 'The deep keeps giving you its hearts, {H}. The deep is being corrected.'], 3: ['We no longer hunt the relic. We attend its appearances. There is a difference, and the difference is worship.', 'Floor {N}. We have stood on so many of your floors. The deep is a church now.'], 4: ['We waited where you would come. We would have waited longer.'] })[dhTier()][(R.apps || 0) % 2] || '', { S: D.sk.name, H: G.P.ch.name.split(' ')[0], N: (G.dgRoom || 0) + 1 });
  G.paused = true; G.dialog = { dhStair: A, data: { name: lead ? lead.name : 'The Dark Heroes', id: 'dhstair' } };
  try { document.exitPointerLock && document.exitPointerLock(); $('dialog').classList.remove('hidden'); $('dwho').textContent = 'The Dark Heroes of ' + FAC[D.fid].n; $('dsub').textContent = 'They hold the stair down'; } catch (e) {}
  dlgText('“' + line + '”', [['Face them', 'dhgo'], ['Turn back and climb out of the Depths', 'dhrun']]);
}
{
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]'), A = G.dialog && G.dialog.dhStair;
    if (A && t) {
      const a = t.dataset.d; closeDialog();
      if (a === 'dhgo') { A.held = false; for (const e of A.four) e.arrive = 0.5; return; }
      // evaded: it counts as a meeting, the cooldown applies, and they let you go
      const R = dhRec(A.fid); R.flags.fled = true;
      try { bShout(A.four[0], dhLine('run', { fid: A.fid, S: A.sk.name })); } catch (e) {}
      A.outcome = 'evaded'; A.live = true; dhWithdraw(A, 'e'); G._dhAmb = null;
      const pk = G.encPack; if (pk) { pk.abandon = true; G.midRoom = false; saveGame(); endArena(); }
      return;
    }
    return dc(ev);
  };
}
// ---- §6.1–6.2 wars: the four lead their faction's host — against you, or beside you; never a rite in war ----
{
  const bw = buildSpecialWaves;
  buildSpecialWaves = function (pack) {
    const W = bw.apply(this, arguments);
    try {
      if (G.canonWorld || !pack || pack.enc !== 'war') return W;
      dhAnoint(); const foe = warSides(pack)[1], R = dhRec(foe);
      if (R && !R.ended && R.members.some((m) => m.alive) && W[1]) {
        const lv = pack.level + 3, L = dhLiving(foe, lv), r2 = new RNG(hashStr(pack.id + '|dhwar'));
        W[1] = L.map((ch, i) => ({ hero: ch, level: lv, elite: true, named: ch.name, k: 700 + i, aff: r2.pick(AFFIX) })).concat(W[1].slice(L.length).filter((s, i) => i > 0));
        pack._dhWar = foe; R.apps++;
      }
    } catch (e) {}
    return W;
  };
  const sa = specialAllies;
  specialAllies = function (pack) {
    const r = sa.apply(this, arguments);
    try {
      if (G.canonWorld || !pack || pack.enc !== 'war') return r;
      const fr = warSides(pack)[0], R = dhRec(fr); if (!R || R.ended) return r;
      dhLiving(fr, pack.level + 3).forEach((ch, i) => {
        const a = makeAlly(ch); G.combatGroup.remove(a.mesh); a.m = buildHumanoid(facLook(ch, true)); a.mesh = a.m.g; a.mesh.scale.setScalar(1.25); a.temp = true; a.dhAlly = fr;
        a.pos.set(-6 + i * 4, 0, 9); G.allies.push(a); G.combatGroup.add(a.mesh); if (a.bar) G.combatGroup.add(a.bar);
      });
      pack._dhAlly = fr; R.apps++;
      if (dhTier() >= 2 && !R.flags.allied) { R.flags.allied = true; G.timers.push({ t: 2, fn: () => { const a = G.allies.find((x) => x.dhAlly === fr); if (a) partySay(a, 'The shrine says the loan is recalled. The shrine was not consulted about the seating at this war. Fight well, Unchosen. We are, today, the same sentence.'); } }); }
    } catch (e) {}
    return r;
  };
  const sb = specialBanner;
  specialBanner = function (pack) {
    const r = sb.apply(this, arguments);
    try { if (!G.canonWorld && pack && pack.enc === 'war') { const s = warSides(pack); if (dhRec(s[1]) && !dhRec(s[1]).ended) return ['War', r[1] + ' — and the chosen four of ' + FAC[s[1]].n + ' lead the enemy host.']; if (dhRec(s[0]) && !dhRec(s[0]).ended) return ['War', r[1] + ' — the chosen four of ' + FAC[s[0]].n + ' ride with you.']; } } catch (e) {}
    return r;
  };
}
// ---- the Chronicle of rivals: who was met, who died, who took what ----
function dhCodexHtml() {
  const D = dhAll(), ks = Object.keys(D); if (!ks.length) return '';
  let h = '<h3 style="color:var(--gold)">The Dark Heroes</h3>';
  for (const fid of ks) {
    const R = D[fid], f = FAC[fid];
    h += '<div class="skl"><b style="color:' + f.col + '">' + esc(f.n) + '</b> — met in chapter ' + R.met + '; ' + R.apps + ' appearance' + (R.apps === 1 ? '' : 's') + (R.ended ? '; <i>their line has ended</i>' : '') + '<br>';
    h += R.members.map((m, i) => (m.alive ? '' : '✝ ') + esc(m.alive ? m.name : (m.lastName || m.name)) + (m.vacant ? ' (the office stands empty)' : m.gen ? ' (successor)' : '') + (i === R.severer ? ' — the Severer' : '')).join('<br>');
    if (R.carrying) h += '<br><span style="color:#c88">Carries your ' + esc(R.carrying.sk.name) + '.</span>';
    h += '</div>';
  }
  const L = (ext().dhLog || []).slice(-6); if (L.length) h += '<div class="hint">' + L.map((x) => 'Chapter ' + x.ch + ': ' + FAC[x.fid].n + ' — ' + x.venue + ', ' + ({ theft: 'a relic taken', prevented: 'driven off', evaded: 'evaded at the stair', withdrew: 'withdrew' })[x.outcome || 'withdrew']).join('<br>') + '</div>';
  return h;
}
{
  const ch = codexHtml;
  codexHtml = function () { const h = ch.apply(this, arguments); try { if (!G.canonWorld) return h + dhCodexHtml(); } catch (e) {} return h; };
}

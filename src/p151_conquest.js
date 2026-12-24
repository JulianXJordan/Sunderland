// =============================== Addendum 14 Part A: kingdom conquest — allegiance state, hostility at the gate, the four-phase conquest, takeover, expulsion, the retaking muster, elimination ===============================
// The stones are permanent; the allegiance is state. Canon worlds never change hands (kCtrl/kView in p37 read this record only in new worlds).
const GOV_RANK = { crown: 'Crownsworn Regent', thorn: 'Warden of the Grove', iron: 'Foundry Marshal', veil: 'Veiled Blade' };
const PHASE_N = ['The Gate', 'The Streets', 'The Keep', 'The Throne'];
function kgdm() {
  const X = ext(); if (X.kgdm) return X.kgdm;
  X.kgdm = {}; const P = fx2().fpow;
  for (const seat of Object.keys(KINGDOM)) { const p = P[seat] || 50; X.kgdm[seat] = { controller: seat, governor: null, defence: p >= 60 ? 3 : p >= 40 ? 2 : 1, fortified: 0, fate: null, season: -1, muster: null }; }
  return X.kgdm;
}
function kRec(seat) { return kgdm()[seat]; }
function seatsOf(fid) { return Object.keys(KINGDOM).filter((s) => kRec(s).controller === fid); }
function kHostile(seat) {
  const c = kCtrl(seat), sw = ext().fac;
  if (sw && FAC[c].rivals.includes(sw)) return 'oath';
  if (facRep(c) <= -15 || (ext().bounty[c] || 0) > 0) return 'hated';
  return null;
}
function kName(seat) { return KINGDOM[seat].n; }
// ---- §3.2 the gate scene: stakes stated, refusal free, the worst case binding ----
{
  const se = startEncounter;
  startEncounter = function (pack) {
    try {
      if (!G.canonWorld && pack && pack.mega && pack.dg && pack.dg.kingdom && !pack.gateOk) {
        const seat = pack.dg.seat || pack.dg.fid, c = kCtrl(seat), st = standing(c), why = kHostile(seat);
        pack.dg.fid = c; pack.kingdom = c; pack.seat = seat;
        if (!why) { openCourt(c, seat); if (st !== 'sworn' && st !== 'friend') courtMenu(c, 'The guards look you over and step aside. ' + kName(seat) + ' takes anyone\'s coin.\n\n' + KINGDOM[seat].d); return; }
        return kGate(pack, seat, c, why);
      }
    } catch (e) {}
    return se.apply(this, arguments);
  };
}
function kGate(pack, seat, c, why) {
  const R = kRec(seat), sw = ext().fac, F = FAC[c];
  G.paused = true; G.dialog = { kgate: pack, data: { name: 'The Gate Captain', id: 'kgate' } };
  try { document.exitPointerLock && document.exitPointerLock(); $('dialog').classList.remove('hidden'); $('dwho').textContent = kName(seat); $('dsub').textContent = 'The gate of ' + F.n; } catch (e) {}
  const arrest = why === 'hated' && (ext().bounty[c] || 0) > 0 && c === 'veil';
  const fort = R.fortified ? ' We have buried ' + ['', 'one army', 'two armies', 'three armies'][Math.min(3, R.fortified)] + ' in that gap already.' : '';
  const you = sw ? FAC[sw].short : 'stranger';
  let line = arrest ? 'The captain does not parley. Behind her the first rank is already formed: "There is a price on you, ' + you + '. We were hoping you would come to collect it."' : '"' + kName(seat) + ' is ' + F.short + ' land, ' + you + '. You may turn back to the road with our compliments — or come through that gate as an invader, and be answered as one. There is no third door."' + fort;
  const o = [['Turn back', 'kback0']];
  if (R.season === G.chapter) line += '\n\n(The breach you made is still being mended — they will not let you near the wall again until the season turns.)';
  else if (sw) o.unshift(['Come as an invader', 'kinv']);
  else o.unshift(['Fight your way through the gate', 'kplun']);
  dlgText(line, o);
}
{
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]'), pk = G.dialog && G.dialog.kgate;
    if (pk && t) {
      const a = t.dataset.d; closeDialog();
      if (a === 'kinv' || a === 'kplun') {
        const R = kRec(pk.seat); pk.gateOk = true; pk.conquest = a === 'kinv' ? ext().fac : null; pk.plunder = a === 'kplun';
        pk.rooms = 4; pk.level = clamp(G.P.ch.level + 2 + (R.defence + R.fortified - 1), 3, 95);
        (ext().kLog = ext().kLog || []).push({ ch: G.chapter, t: G.P.ch.name + (pk.conquest ? ' of ' + FAC[pk.conquest].short : '') + ' came to ' + kName(pk.seat) + ' as an invader.' });
        return startEncounter(pk);
      }
      G.graceT = 3; return;
    }
    return dc(ev);
  };
}
// ---- §4 the conquest: four phases from the war machinery; their champions in the streets and keep; the ruler on the throne ----
{
  const bd = buildDungeonWaves;
  buildDungeonWaves = function (pack) {
    const w = bd.apply(this, arguments);
    if (G.canonWorld || !pack || !(pack.conquest || pack.plunder)) return w;
    try {
      const c = pack.kingdom, room = G.dgRoom || 0, R = kRec(pack.seat), lv = pack.level, extra = Math.max(0, R.defence + R.fortified - 2);
      const sol = (i, tag, o) => Object.assign({ hero: soldierChar(c, 100 + i + room * 13, lv, tag + pack.id + room), level: lv, k: i }, o || {});
      let W = [];
      if (room === 0) { W = [[0, 1, 2, 3].map((i) => sol(i, 'g')), [4, 5, 6].map((i) => sol(i, 'g'))]; const cap = soldierChar(c, 199, lv + 1, 'cap' + pack.id); cap.name = 'the Gate Captain'; W[1].push({ hero: cap, level: lv + 1, elite: true, named: 'the Gate Captain', k: 9 }); }
      if (room === 1) { W = [[0, 1, 2, 3].map((i) => sol(i, 's')), [4, 5, 6].map((i) => sol(i, 's'))]; for (let x = 0; x < extra; x++) W.push([7, 8, 9].map((i) => sol(i + x * 3, 's'))); const L = (typeof dhLiving === 'function' && dhRec(c)) ? dhLiving(c, lv + 3).slice(0, 2) : []; L.forEach((ch, i) => W[1].push({ hero: ch, level: lv + 3, elite: true, named: ch.name, k: 800 + i })); pack._dhStreet = L.map((x) => x.office); }
      if (room === 2) { W = [[0, 1, 2].map((i) => sol(i, 'k'))]; const L = (typeof dhLiving === 'function' && dhRec(c)) ? dhLiving(c, lv + 3).filter((ch) => !(pack._dhStreet || []).includes(ch.office)) : []; L.forEach((ch, i) => W[0].push({ hero: ch, level: lv + 3, elite: true, named: ch.name, k: 820 + i })); }
      if (room === 3) {
        const K = kView(pack.seat), ruler = soldierChar(c, 300, lv + 3, 'ruler' + pack.seat); ruler.name = K.ruler; ruler.dark = true;
        const capt = soldierChar(c, 301, lv + 1, 'cmd' + pack.id); capt.name = 'the Captain of the Guard'; capt.dark = true;
        W = [[{ hero: ruler, level: lv + 3, boss: true, named: K.ruler, k: 0 }, { hero: capt, level: lv + 1, elite: true, named: capt.name, k: 1 }]];
      }
      return W.length ? W : w;
    } catch (e) { return w; }
  };
  const ba = beginArena;
  beginArena = function (keep) {
    const r = ba.apply(this, arguments);
    try {
      const pk = G.encPack; if (G.canonWorld || !pk || !(pk.conquest || pk.plunder)) return r;
      const room = G.dgRoom || 0; banner(PHASE_N[room] + ' — ' + kName(pk.seat), ['Break the gate.', 'Through the streets — the shutters are closed.', 'The keep. Their best ground.', 'The throne room.'][room], 2600);
      const sw = pk.conquest; if (!sw || (room !== 1 && room !== 2)) return r;
      // your faction sends a support wave; in the keep, your four may stand beside you
      const add = (ch, i) => { const a = makeAlly(ch); G.combatGroup.remove(a.mesh); a.m = buildHumanoid(facLook(ch, true)); a.mesh = a.m.g; a.temp = true; a.pos.set(G.P.pos.x - 3 + i * 2, 0, G.P.pos.z + 3); G.allies.push(a); G.combatGroup.add(a.mesh); if (a.bar) G.combatGroup.add(a.bar); };
      G.timers.push({ t: 6, fn: () => { if (G.state !== 'combat') return; [0, 1].forEach((i) => add(soldierChar(sw, 400 + i, pk.level, 'sup' + pk.id + room), i)); toast(FAC[sw].short + ' soldiers come through the breach behind you.'); } });
      if (room === 2 && typeof dhRec === 'function' && dhRec(sw) && !dhRec(sw).ended) G.timers.push({ t: 9, fn: () => { if (G.state !== 'combat') return; dhLiving(sw, pk.level + 3).forEach((ch, i) => add(ch, 3 + i)); toast('The chosen four of ' + FAC[sw].n + ' take the field beside you.'); } });
    } catch (e) {}
    return r;
  };
}
// ---- §5 victory: the takeover (or, unsworn, the plunder) ----
{
  const pd = onPackDefeated;
  onPackDefeated = function (pack) {
    if (G.canonWorld || !pack || !pack.kingdom || !(pack.conquest || pack.plunder)) return pd.apply(this, arguments);
    const c = pack.kingdom; delete pack.kingdom; // the old treasury handler is the canon conquest-lite; new worlds write the record instead
    try { pd.apply(this, arguments); } finally { pack.kingdom = c; }
    try { if (pack.conquest) kTakeover(pack.seat, pack.conquest, c); else kPlunder(pack.seat, c); } catch (e) { if (G.dbg) console.log(e); }
  };
}
const FATE_LINE = { fled: (r, k) => r + ' fled by the postern gate.', imprisoned: (r, k) => r + ' is held in the cells beneath the keep.', dead: (r, k) => r + ' died on the throne-room steps.' };
function kFate(seat) { const r = new RNG(WORLD_SEED + '|kfate|' + seat + '|' + G.chapter).next(); return r < 0.6 ? 'fled' : r < 0.88 ? 'imprisoned' : 'dead'; }
function kTakeover(seat, win, lose) {
  const R = kRec(seat), ruler = kView(seat).ruler, fate = kFate(seat), rng = new RNG(WORLD_SEED + '|gov|' + seat + '|' + win + '|' + G.chapter), race = rng.pick(RACES);
  R.controller = win; R.fate = { who: ruler, fate, ch: G.chapter, from: lose };
  R.governor = win === seat ? null : { name: genName(rng, race.style), title: GOV_RANK[win], raceId: race.id, fid: win };
  R.muster = null; R.held = true; R.takenCh = G.chapter;
  const e = fx2(); e.fpow[win] = clamp((e.fpow[win] || 50) + 15, 0, 100); e.fpow[lose] = clamp((e.fpow[lose] || 50) - 20, 0, 100);
  addRep(win, 30, true); addRep(lose, -40, true); for (const f of FACTIONS) if (f.id !== win && f.id !== lose) addRep(f.id, FAC[win].rivals.includes(f.id) ? -6 : 6, true);
  postBounty(lose, 1500 + G.P.ch.level * 60);
  const line = kName(seat) + ' fell to ' + FAC[win].n + '. ' + FATE_LINE[fate](ruler);
  (ext().kLog = ext().kLog || []).push({ ch: G.chapter, t: line });
  try { newsAdd(kName(seat) + ' flies ' + FAC[win].short + ' colours now — ' + FAC[lose].short + ' counts its dead.'); } catch (e) {}
  kRebuild(seat);
  G.timers.push({ t: 1.2, fn: () => banner(kName(seat) + ' is taken', line + (R.governor ? ' ' + R.governor.name + ', ' + R.governor.title + ', holds the court for ' + FAC[win].short + '.' : ''), 6200) });
  kElimCheck(lose); saveGame();
}
function kPlunder(seat, c) {
  const R = kRec(seat), g = 800 + G.P.ch.level * 60; G.gold += g; R.defence = Math.min(3, R.defence + 1);
  (ext().kLog = ext().kLog || []).push({ ch: G.chapter, t: kName(seat) + ' was sacked by a sword with no flag. ' + FAC[c].short + ' holds its seat still, and fortifies.' });
  try { newsAdd('A lone blade sacked ' + kName(seat) + '. ' + FAC[c].short + ' is back on the walls within days.'); } catch (e) {}
  G.timers.push({ t: 1.2, fn: () => banner(kName(seat) + ' is sacked', 'You take ' + g + ' gold and leave the court scattered. Without a flag, you cannot hold it — ' + FAC[c].short + ' will be back on the walls within days.', 6000) });
  saveGame();
}
function kRebuild(seat) {
  try {
    for (const [k, b] of Array.from(LMB)) { if (!b || !b.group) continue; const p = k.split(',').map(Number), d = lmInfo(p[0], p[1]); if (d && d.kingdom && d.seat === seat) { G.world.remove(b.group); for (const c of b.cols || []) { const i = LMCOL.indexOf(c); if (i >= 0) LMCOL.splice(i, 1); } LMB.delete(k); } }
  } catch (e) {}
}
// ---- §6 defeat: expelled, the kingdom fortifies, a closed season ----
{
  const df = defeat;
  defeat = function () {
    const pk = G.encPack;
    try {
      if (!G.canonWorld && pk && pk.seat && (pk.conquest || pk.plunder) && !pk._kLost) {
        pk._kLost = true; const R = kRec(pk.seat), c = kCtrl(pk.seat);
        R.fortified++; R.season = G.chapter;
        if (!((ext().bounty[c] || 0) > 0)) postBounty(c, 600 + G.P.ch.level * 30);
        (ext().kLog = ext().kLog || []).push({ ch: G.chapter, t: 'The assault on ' + kName(pk.seat) + ' was thrown back from ' + PHASE_N[G.dgRoom || 0].toLowerCase() + '.' });
        G.timers.push({ t: 3, fn: () => toast('You wake outside the walls of ' + kName(pk.seat) + '. They are already mending the breach.') });
      }
    } catch (e) {}
    return df.apply(this, arguments);
  };
}
// ---- §7 the retaking war: announced at a chapter's turn, marching at the next; answered in person or resolved by the walls ----
function kChapterTurn() {
  const D = kgdm();
  for (const seat in D) {
    const R = D[seat];
    if (R.muster && R.muster.marchCh <= G.chapter) kMusterResolve(seat);
  }
  for (const seat in D) {
    const R = D[seat]; if (R.controller === seat || R.muster || (R.takenCh === G.chapter)) continue;
    const by = R.fate && R.fate.from && !(ext().elim || {})[R.fate.from] ? R.fate.from : seat; if (by === R.controller) continue;
    if (R.lastMuster === G.chapter) continue;
    R.muster = { by, marchCh: G.chapter + 1 }; R.lastMuster = G.chapter;
    try { newsAdd(FAC[by].short + ' musters against ' + kName(seat) + '. They march when the season turns.'); } catch (e) {}
  }
}
function kMusterResolve(seat) {
  const R = kRec(seat), M = R.muster; R.muster = null; if (!M) return;
  if (M.broken) { try { newsAdd('The muster against ' + kName(seat) + ' broke on its walls.'); } catch (e) {} return; }
  const hold = clamp(0.45 + 0.12 * (R.defence + R.fortified), 0.25, 0.9), r = new RNG(WORLD_SEED + '|muster|' + seat + '|' + G.chapter).next();
  if (r < hold) { R.fortified = Math.min(4, R.fortified + 1); try { newsAdd(kName(seat) + ' held. ' + FAC[M.by].short + ' pulls back from the walls.'); } catch (e) {} return; }
  const was = R.controller, gov = R.governor; R.controller = M.by; R.governor = M.by === seat ? null : { name: genName(new RNG(WORLD_SEED + '|gov2|' + seat + G.chapter), RACES[0].style), title: GOV_RANK[M.by], fid: M.by };
  R.fate = { who: gov ? gov.name : kView(seat).ruler, fate: 'fled', ch: G.chapter, from: was };
  const e = fx2(); e.fpow[M.by] = clamp((e.fpow[M.by] || 50) + 15, 0, 100); e.fpow[was] = clamp((e.fpow[was] || 50) - 20, 0, 100);
  if (ext().fac === was) addRep(was, -5, true);
  (ext().kLog = ext().kLog || []).push({ ch: G.chapter, t: kName(seat) + ' was retaken by ' + FAC[M.by].n + ' while you were elsewhere. ' + (gov ? gov.name + ' fled.' : '') });
  try { newsAdd(kName(seat) + ' flies ' + FAC[M.by].short + ' colours again. Nobody asked the street.'); } catch (er) {}
  kRebuild(seat);
}
{
  const sc = setupChapter;
  setupChapter = function () { const r = sc.apply(this, arguments); try { if (!G.canonWorld && G.P) { const X = ext(); if ((X.kChap || 1) < G.chapter) { X.kChap = G.chapter; kChapterTurn(); } } } catch (e) {} return r; };
}
// the court of a held kingdom: answer the muster in person; the war table speaks in pins and ink, never in numbers
{
  const cc = courtClick;
  courtClick = function (a) {
    try {
      if (!G.canonWorld && G.dialog && G.dialog.court) {
        const seat = G.dialog.seat || G.dialog.court, R = kRec(seat), fid = G.dialog.court;
        if (a === 'kwar') {
          const e = fx2(), band = (v) => v >= 65 ? 'crowd the map' : v >= 45 ? 'hold their lines' : v >= 25 ? 'are thin on the ground' : 'are a few lonely pins';
          let h = 'Maps of the land cover the table. ' + FACTIONS.map((f) => f.short + '\'s pins ' + band(e.fpow[f.id] || 50)).join('; ') + '. ';
          const held = seatsOf(fid).filter((s) => s !== fid); if (held.length && ext().fac === fid) h += 'You hold ' + held.map(kName).join(' and ') + ' for us. The council has noticed. ';
          const o = [['Ride to war against ' + FAC[FAC[fid].rivals[0]].short, 'kgo:' + FAC[fid].rivals[0]], ['Ride to war against ' + FAC[FAC[fid].rivals[1]].short, 'kgo:' + FAC[fid].rivals[1]]];
          if (R.muster && !R.muster.broken && ext().fac === fid) o.unshift(['Meet ' + FAC[R.muster.by].short + '\'s muster at the gate', 'kdef']);
          o.push(['Back', 'kback']);
          return dlgText(h + '\n\n“' + (R.muster ? FAC[R.muster.by].n + ' marches on these walls. The governor asks for your sword, not your prayers.' : FAC[FAC[fid].rivals[0]].n + ' gathers on our border. We march at once, with or without you.') + '”', o);
        }
        if (a === 'kdef' && R.muster) {
          closeDialog(); const pp = G.P.pos;
          return startEncounter({ id: 'kd:' + seat + G.chapter, enc: 'war', fid, fid2: R.muster.by, kdef: seat, level: G.P.ch.level + 2, x: pp.x, z: pp.z, comp: [0], fam: G.chapterInfo.fams[0], nw: 5 });
        }
        if (a === 'kaud' && R.fate && R.fate.fate === 'imprisoned' && R.controller !== seat) return dlgText(kView(seat).ruler + ' receives you.\n\nIn the cells below, ' + R.fate.who + ' is still shouting about the old law. The guards have stopped answering.', [['Back', 'kback'], ['Leave', 'leave']]);
      }
    } catch (e) {}
    return cc.apply(this, arguments);
  };
  const vi = victory;
  victory = function () { const p = G.encPack, d = p && p.kdef && G.state === 'combat'; const r = vi.apply(this, arguments); try { if (d && G.state === 'victory') { const R = kRec(p.kdef); if (R.muster) R.muster.broken = true; R.fortified++; toast('The muster breaks on the walls of ' + kName(p.kdef) + '. You held it.'); } } catch (e) {} return r; };
}
// ---- §8 elimination: unseated and the dark line extinct ----
function kElimCheck(fid) {
  if (seatsOf(fid).length) return false;
  const R = typeof dhRec === 'function' ? dhRec(fid) : null; if (!R || !R.ended) return false;
  const E = ext().elim = ext().elim || {}; if (E[fid]) return true;
  E[fid] = G.chapter; ext().bounty[fid] = 0;
  (ext().kLog = ext().kLog || []).push({ ch: G.chapter, t: FAC[fid].n + ' has no seat and no champions. Its envoys have gone into exile.' });
  try { newsAdd(FAC[fid].n + ' is finished. Its envoys have left the towns; its paper is worthless.'); } catch (e) {}
  return true;
}
{ // the Chronicle keeps the map's changes as history
  const ch = codexHtml;
  codexHtml = function () {
    const h = ch.apply(this, arguments);
    try { if (G.canonWorld) return h; const L = (ext().kLog || []).slice(-10); if (!L.length) return h; return h + '<h3 style="color:var(--gold)">The Kingdoms</h3><div class="hint">' + L.map((x) => 'Chapter ' + x.ch + ': ' + esc(x.t)).join('<br>') + '</div>'; } catch (e) { return h; }
  };
}

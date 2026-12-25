// =============================== Addendum 16 §11.2 (with §11.4): revelations at the fire, the fourth Fall noticed, the empty place ===============================
// Addendum 10/11 own the facts, the gates and the bond arithmetic; this file only takes them out of the menu and puts them in the firelight. Skip and cuts-off change nothing.
const FOURTH_FALL = {
  stoic: '{H}. I have been counting. Somebody should. That is four times you have gone down and got up again. There will not be many more of those.',
  cheerful: 'You know I joke about everything. Not this. Four times, {H}. I watched every one. Please — be careful.',
  grim: 'Four. I know you feel them. I can see them on you, the way you sit. The fifth one does not get up.',
  scholar: 'I keep a tally. Of course I keep a tally. Four Falls, {H}. The pattern does not need a fifth data point.',
  proud: 'Four times I have seen you knocked down. Four times you rose. I would follow that anywhere — but I would rather not bury it.',
  wry: 'Four. That\'s the joke I\'m not making tonight. Notice how I\'m not making it.',
  devout: 'Four marks on you, {H}. I have prayed over each. I do not know how many prayers are left in the jar.',
  feral: '(They sniff at you, then sit close, closer than usual.) You smell like four times nearly dying. No fifth. No.',
};
const FOURTH_NAR = ['The firelight finds the marks on the hero\'s face — four of them now, and none of them fading.', 'Four times the hero has fallen. The fire does not count them. Somebody at the fire does.'];
const REV_MARK = ['The firelight finds it: {S}.', 'They turn it toward the fire so you can see: {S}.', 'In the light, you see it plainly — {S}.'];
const GRIEF_FIRE = { feral: '{N} knew. At the end, {N} knew, and stayed. That is the whole of it.', devout: 'Whatever keeps the small ones, keep {N}.', wry: null, cheerful: 'I keep looking for {N} by the fire. Then I remember.', grim: 'Small graves are the worst ones.', stoic: '{N} did not run. I will remember that.', proud: 'Few in this camp fought harder than {N}.', scholar: 'Their kind lives short and fights long. {N} fought longer than most.' };
function fsActor(c) { return G.allies.find((a) => a.camp && (a.ch === c || (a.comp && c.comp && a.comp.id === c.comp.id))); }
function fsHero() { const P = G.P; return { name: P.ch.name, pos: P.pos, h: 2.3 * (P.ch.race.sc || 1), yaw: P.yaw, ch: P.ch, hero: true }; }
function fsHide() { try { $('dialog').classList.add('hidden'); } catch (e) {} }
function fsOn() { return !G.canonWorld && !G.cutsOff && G.state === 'camp'; }
// the revelation, staged: the companion close in the firelight; at the scar revelation, the camera finds the mark; the hero's reply as the next shot's line
function revShots(c, n, reply) {
  const a = fsActor(c), r = CUT_RNG(), M = c.comp && c.comp.muster, txt = revealText(c, n), H = fsHero(), shots = [];
  if (!a || !txt) return null;
  a.yaw = Math.atan2(-a.pos.x, -a.pos.z);
  shots.push({ cam: camOrbit(0, 0, 7.5, 2.6, 0.2, 0.6, 0.9), line: 'The fire settles. ' + c.name.split(' ')[0] + ' looks at it a long time before speaking.', voice: false, d: 2.6 });
  shots.push({ cam: camClose(a, -0.55, 1.9), who: c.name, line: txt, col: '#9ff0b0', voice: c, d: Math.min(9, 2.6 + txt.length / 46) });
  if (n === 1 && M && M.scar && M.scar.text) shots.push({ cam: (k) => { const x = a.pos.x, z = a.pos.z, gy = groundY(x, z), dx = -x, dz = -z, dl = Math.hypot(dx, dz) || 1; return [x + dx / dl * (1.3 - k * 0.2) + (-dz / dl) * 0.5, gy + 1.0, z + dz / dl * (1.3 - k * 0.2) + (dx / dl) * 0.5, x, gy + 0.95, z]; }, line: fill(r.pick(REV_MARK), { S: M.scar.text }), voice: false, d: 3.0 });
  if (reply) shots.push({ cam: camOrbit(H.pos.x, H.pos.z, 2.6, 1.6, -1.2, -1.0, 1.7), who: G.P.ch.name, line: reply, col: '#ffe08a', voice: { name: G.P.ch.name, race: G.P.ch.race }, d: Math.min(7, 2.4 + reply.length / 46) });
  return shots;
}
{
  // the fireside conversation's revelation topic (Addendum 11): staged at the moment the hero answers
  const cp = convoPick;
  convoPick = function (i, k) {
    const S = G._cv, c = G.party[i];
    try {
      if (fsOn() && S && S.i === i && S.cls === 'reveal' && S.beat === 1 && !S._filmed && c && c.comp && c.comp.muster) {
        const d = cdata(c), n = d.rev || 0, ap = S.ch[k] && S.ch[k][0], reply = ap && RESP.reveal[ap] ? fillS(RESP.reveal[ap], S.x || {}) : null;
        const shots = revShots(c, n, reply);
        if (shots) { S._filmed = true; fsHide(); G._fsRev = (G._fsRev || 0) + 1; return playCut(shots, () => { G.cut = null; cp.call(this, i, k); }); }
      }
    } catch (e) { if (G.dbg) console.log(e); }
    return cp.apply(this, arguments);
  };
  // the companion menu's "Ask about…" (Addendum 10): the same staging, the answer in the menu afterwards
  const cc = campfireClick;
  campfireClick = function (a) {
    try {
      if (fsOn() && typeof a === 'string' && a.startsWith('crv:') && !G._fsCrv) {
        const i = +a.split(':')[1], c = G.party[i], d = c && cdata(c), n = d ? d.rev || 0 : 9;
        if (c && c.comp && c.comp.muster && n < 3 && d.bond >= REV_AT[n]) {
          const shots = revShots(c, n, null);
          if (shots) { fsHide(); G._fsRev = (G._fsRev || 0) + 1; return playCut(shots, () => { G.cut = null; G._fsCrv = true; try { cc.call(this, a); } finally { G._fsCrv = false; } }); }
        }
      }
    } catch (e) { if (G.dbg) console.log(e); }
    return cc.apply(this, arguments);
  };
}
// the fourth Fall, noticed (once per run), and the empty place (the camp after a pet's funeral): both open the camp, before the menu
{
  const ec = enterCamp;
  enterCamp = function () {
    const X = ext(), grief = !G.canonWorld && !G.cutsOff ? X.petGrief : null;
    if (grief) X.petGrief = null; // staged here instead of as a bark
    const st0 = G.state, r = ec.apply(this, arguments);
    if (G.canonWorld) return r;
    if (G.state === st0 && st0 !== 'camp') { if (grief) X.petGrief = grief; return r; } // camp refused
    G._fsPend = { grief };
    return r;
  };
  const uf = updateFx;
  updateFx = function (dt) {
    uf.apply(this, arguments);
    const Pd = G._fsPend; if (!Pd || G.state !== 'camp' || G.cut) return;
    G._fsPend = null;
    try { fsCampOpen(Pd.grief); } catch (e) { if (G.dbg) console.log(e); }
  };
}
function fsCampOpen(grief) {
  const X = ext();
  if (G.cutsOff) { if (grief) X.petGrief = grief; return; }
  const shots = [], rg = CUT_RNG(), al = G.allies.filter((a) => a.camp && a.comp), H = fsHero();
  if (grief) {
    shots.push({ cam: camOrbit(0, 0, 6.5, 1.4, 2.2, 2.9, 0.4), line: '', voice: false, d: 3.0 }); // the place by the fire where it slept: nobody speaks
    const w = al.find((a) => a.comp.persona === 'feral') || al[0], ln = w && GRIEF_FIRE[w.comp.persona];
    if (w && ln) shots.push({ cam: camClose(w, -0.5, 2.2), who: w.name, line: fill(ln, { N: grief.name }), col: '#9ff0b0', voice: w, d: 3.4 });
    else if (w) shots.push({ cam: camClose(w, -0.5, 2.2), line: w.name.split(' ')[0] + ' looks at the empty place by the fire, and says nothing.', voice: false, d: 3.2 });
    else shots.push({ cam: camOrbit(0, 0, 4, 1.2, 0, 0.4, 0.4), line: 'The place by the fire where ' + grief.name + ' used to lie is empty.', voice: false, d: 3.2 });
    G._fsEmpty = (G._fsEmpty || 0) + 1;
  }
  const falls = fate().sealed.length;
  if (falls >= 4 && !X.fourthSeen && al.length) {
    X.fourthSeen = 1; const w = al.slice().sort((a, b) => (cdata(b.ch).bond || 0) - (cdata(a.ch).bond || 0))[0], per = w.comp.persona || 'stoic';
    shots.push({ cam: camOrbit(H.pos.x, H.pos.z, 2.4, 1.5, -1.3, -0.9, 1.65), line: rg.pick(FOURTH_NAR), voice: false, d: 3.4 });
    shots.push({ cam: camClose(w, -0.55, 2.0), who: w.name, line: fill(FOURTH_FALL[per] || FOURTH_FALL.stoic, { H: G.P.ch.name.split(' ')[0] }), col: '#9ff0b0', voice: w, d: 6 });
    G._fsFourth = (G._fsFourth || 0) + 1;
  }
  if (shots.length) { fsHide(); playCut(shots, () => { G.cut = null; try { closeDialog(); } catch (e) {} }); }
}

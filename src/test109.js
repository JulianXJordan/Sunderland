// Addendum 16 §11.2/§11.4: revelations staged at the fire; the fourth Fall noticed; the empty place — films only, arithmetic unchanged
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Brenna Holt', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 5;
const key = Array.from(X.TOWNS.keys())[0], t = X.townByKey(key), WS = X.WORLD_SEED || G.seed;
const mk = (f, tag) => { for (let k = 0; k < 400; k++) { const d = X.genCompanion(WS, key + ':' + tag + k, G.chapterInfo); if (f(d)) { d.role = 'companion'; d.loc = { x: t.x, z: t.z, name: t.name, tkey: key }; const c = { name: d.name, race: X.RACE_BY_ID[d.raceId], cls: X.CLS_BY_ID[d.clsId], level: 5, xp: 0, comp: d, weapon: null }; c.kit = X.genKit(d.seed, c.race, c.cls); return c; } } };
const reveal = (cutsOff, rev) => {
  const A = mk((d) => d.persona === 'proud', 'rv' + (cutsOff ? 'off' : 'on') + rev); G.party = [A]; const d = X.cdata(A); d.bond = [2, 5, 8][rev]; d.rev = rev;
  G.cutsOff = true; X.enterCamp(); run(1.5); G.cutsOff = cutsOff;
  X.campfireClick('cp:0'); X.campfireClick('ct:0'); const S = G._cv; if (!S || S.cls !== 'reveal') return { skip: true };
  const wi = S.ch.findIndex((v) => v[1] > 0), b0 = d.bond; G._fsRev = 0;
  X.campfireClick('cv:0:' + wi);
  const film = G.cut ? G.cut.shots.map((s) => s.line) : null; if (G.cut) X.endCut(true); run(0.3);
  const out = { film, rev: d.rev, db: d.bond - b0, txt: els.dtx.textContent, A };
  G.state = 'explore'; G.dialog = null; return out;
};
const on = reveal(false, 0), off = reveal(true, 0);
chk(!on.skip && on.film && on.film.length === 3, 'the revelation takes the fire: the fire, the companion speaking it, the hero\'s reply (' + (on.film && on.film.length) + ' shots)');
chk(on.film && on.film[1].indexOf(on.A.comp.muster.upbringing.livelihood) >= 0, 'the fact itself is spoken in the firelight');
chk(on.rev === 1 && off.rev === 1 && Math.abs(on.db - off.db) < 1e-9, 'skipped or off: the revelation counts once and the bond moves identically (' + on.db + ' / ' + off.db + ')');
chk(/“/.test(on.txt), 'the conversation resumes in its own dialog after the film');
const scar = reveal(false, 1);
chk(scar.film && scar.film.length === 4 && scar.film[2].indexOf(scar.A.comp.muster.scar.text) >= 0, 'the scar revelation: the camera finds the mark (' + (scar.film && scar.film[2]) + ')');
// the fourth Fall, once per run
G.cutsOff = true; const B = mk((d) => d.persona === 'wry', 'ff'); G.party = [B]; X.cdata(B).bond = 4;
const F = X.fate(); F.sealed = [1, 2, 3].map((i) => ({ ch: i, foe: 'x' }));
G.cutsOff = false; G._fsFourth = 0; X.enterCamp(); run(1.5); chk(!G._fsFourth, 'three Falls: nobody says anything yet'); if (G.cut) X.endCut(true); G.state = 'explore'; G.dialog = null;
F.sealed.push({ ch: 4, foe: 'x' }); X.enterCamp(); run(1.5);
chk(G._fsFourth === 1 && G.cut && G.cut.shots.some((s) => /Four|four/.test(s.line || '')) && !G.cut.shots.some((s) => /\b\d\b/.test(s.line || '')), 'after the fourth Fall, the next camp: a companion counts what the HUD never will — in words, no numerals');
X.endCut(true); G.state = 'explore'; G.dialog = null; X.enterCamp(); run(1.5); chk(G._fsFourth === 1, 'once per run'); if (G.cut) X.endCut(true); G.state = 'explore'; G.dialog = null;
// the empty place: a silent shot, then one grief line, no bond moves
const C = mk((d) => d.persona === 'feral', 'ep'); G.party = [C]; const dc = X.cdata(C); dc.bond = 3; X.ext().petGrief = { name: 'Rime', camp: 0 }; G._fsEmpty = 0;
X.enterCamp(); run(1.5);
chk(G._fsEmpty === 1 && G.cut && G.cut.shots[0].line === '' && /Rime/.test(G.cut.shots[1].line), 'the first camp after a pet\'s funeral: three seconds of silence, then the feral speaks');
X.endCut(true); run(0.2); chk(dc.bond === 3 && !X.ext().petGrief, 'no bond delta in either direction; the grief is spent');
G.cutsOff = true;
console.log('TEST109', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');

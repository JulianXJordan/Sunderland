// Addendum 16 §16.2: the sacrifice, filmed — the film replaces the death scene; skipped or off, the Mark, the death and the record are identical
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Walker', raceI: 0, clsI: 0, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.canonWorld = false;
const mk = (name, persona) => ({ name, race: X.RACES[4], cls: X.CLASSES[1], level: G.P.ch.level, kit: G.P.ch.kit, comp: { id: 'cmp:' + name, persona }, xp: 0 });
const fight = () => { G.state = 'explore'; G.dialog = null; G.paused = false; G.cut = null; const p = Array.from(G.packs.values()).find((q) => !q.boss && !q.mega && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5); };
const trial = (cutsOff) => {
  const hedda = mk('Hedda ' + (cutsOff ? 'Off' : 'On'), 'proud'), ilse = mk('Ilse ' + (cutsOff ? 'Off' : 'On'), 'wry'); G.party = [hedda, ilse]; X.cdata(hedda).oath = 'always'; X.cdata(ilse).oath = 'never';
  G.cutsOff = cutsOff; fight(); if (G.cut) X.endCut(true);
  const a = G.allies.find((x) => x.ch === hedda || (x.comp && x.comp.id === hedda.comp.id)); a.pos.set(G.P.pos.x + 3, 0, G.P.pos.z + 3);
  const foe = G.enemies.find((e) => !e.dead); const b0 = X.fate().burned.length, f0 = X.fallenList().length; G._sacFilmed = 0;
  G.P.hp = 0; X.kill(G.P, foe);
  const filmed = !!G.cut, nshots = G.cut && G.cut.shots ? G.cut.shots.length : 0, lines = filmed ? G.cut.shots.map((s) => s.line) : [];
  if (G.cut) X.endCut(true); run(0.3);
  const rec = X.fallenList()[f0];
  return { filmed, nshots, lines, burned: X.fate().burned.length - b0, rec, hp: G.P.hp, down: G.P.down, a, state: G.state };
};
const on = trial(false);
chk(on.filmed, 'films on: the sacrifice plays its own film');
chk(on.nshots === 7, 'seven shots with a third standing to witness (' + on.nshots + ')');
chk(on.lines[0] === 'The blow is already falling.' && /Remember/.test(on.lines[1]) && /spend it well/.test(on.lines[2]), 'the proud companion\'s line breaks across the interception and the fall');
chk(!on.lines.some((l) => /\d/.test(l || '')), 'no number is named anywhere in the film');
chk(on.burned === 1 && on.rec && on.rec.sac && on.rec.cause === 'sacrifice' && on.hp >= 1 && !on.down && on.a.dead, 'skipped mid-film: one Mark burned, the companion dead, the hero standing, the record marked sacrifice');
chk(on.state === 'combat', 'combat resumes after the film');
const off = trial(true);
chk(!off.filmed && off.burned === 1 && off.rec.sac && off.hp >= 1 && off.a.dead, 'films off: no film, and the identical outcome');
// the funeral's eulogy reads the cause
{ const f = on.rec; f._eulogised = false; const n = f.name.split(' ')[0]; const shots = [{ line: 'They carry ' + n + ' back.' }, { line: 'x' }, { who: G.P.ch.name, col: '#e8d8b0', line: 'We bury a friend today. ' + n + ' died so the rest of us could keep walking.' }, { line: 'Here lies ' + f.name + ', ...' }];
  G.cutsOff = false; X.playCut(shots, () => {}); const L = shots[2].line; if (G.cut) X.endCut(true);
  chk(X.SAC_EULOGY.some((e) => X.fill(e, { N: n }) === L), 'the eulogy is a sacrifice eulogy: "' + L.slice(0, 40) + '…"'); }
// a second sacrifice in the same fight cannot happen (Addendum 4's once per fight), so the film can never play twice
chk(G._sacUsed === true, 'one sacrifice per fight stands (Addendum 4)');
console.log('TEST107', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');

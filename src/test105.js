// Addendum 16 Part 1: team combos — thresholds, the 5% trigger, caps, the override, signature, trio, enemy combos, the pet micro-combo, skip safety
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Walker', raceI: 0, clsI: 3, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true; G.canonWorld = false;
// a companion in the party
const mkComp = (name, persona, cls) => { const r = X.RACES[0]; const ch = { name, race: r, cls: X.CLASSES[cls], level: G.P.ch.level, kit: G.P.ch.kit, comp: { id: 'cmp:' + name, persona }, xp: 0 }; return ch; };
const tideSk = Object.assign({}, G.P.kit[0], { name: 'Valorous Orb', el: 'tide', shape: 'strike', power: 1.2, cd: 6, mods: [], cost: 0 });
const stormSk = Object.assign({}, G.P.kit[0], { name: 'Thundering Verdict', el: 'storm', shape: 'strike', power: 1.2, cd: 8, mods: [], cost: 0 });
const fireSk = Object.assign({}, G.P.kit[0], { name: 'Crackling Brand', el: 'fire', shape: 'strike', power: 1.1, cd: 7, mods: [], cost: 0 });
const healSk = Object.assign({}, G.P.kit[0], { name: 'Soft Mending', el: 'radiant', shape: 'heal', power: 1, cd: 6, mods: [], cost: 0 });
const hedda = mkComp('Hedda Brassvein', 'proud', 1), ilse = mkComp('Ilse Varrow', 'wry', 2), oren = mkComp('Oren Pike', 'feral', 4);
G.party = [hedda]; X.cdata(hedda).bond = 4;
const fight = () => { G.state = 'explore'; G.dialog = null; G.paused = false; G.cut = null; const p = Array.from(G.packs.values()).find((q) => !q.boss && !q.mega && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5); };
const ally = (ch) => G.allies.find((a) => a.ch === ch || (a.comp && a.comp.id === ch.comp.id));
const arm = (a, sk) => { a.kit = [sk]; a.cds = [0]; };
const foe = () => G.enemies.find((e) => !e.dead && !(e.arrive > 0));
const heroCast = (sk) => { const t = foe(); const P = G.P; t.pos.set(P.pos.x, 0, P.pos.z - 2); t._reactT = 0; t.hp = t.maxHp = 1e6; P.yaw = 0; P.pitch = 0; X.castSkill(P, sk, { x: 0, y: 0, z: -1 }, { x: t.pos.x, z: t.pos.z }); run(0.05); return t; };
fight();
// canon: never
G.canonWorld = true; G._cmbForce = true; X.cdata(hedda).bond = 9; arm(ally(hedda), stormSk); chk(!X.wantsCombo(G.P, tideSk, null, null), 'canon worlds never combo'); G.canonWorld = false;
// (d) thresholds
X.cdata(hedda).bond = 4.9; chk(!X.wantsCombo(G.P, tideSk, null, null), 'below bond 5: no combo, ever');
X.cdata(hedda).bond = 6; G._cmb = null; chk(!X.wantsCombo(G.P, healSk, null, null), 'heals never roll');
// a real combo, films off: both casts and the detonation, once
const r0 = G.reactions || 0, t1 = heroCast(tideSk); const F1 = X.cmbFight(), R = X.pairRec(G.P, ally(hedda));
chk(F1.n === 1 && (G.reactions || 0) - r0 === 1 && ally(hedda).cds[0] > 0, 'tide answered by storm: Electrocute detonates once; the answer goes on cooldown');
const k = Object.keys(R.known)[0]; chk(k === 'tide>storm' && R.known[k].uses === 1 && R.known[k].form === 'detonation' && R.firstCombo, 'the pairing is recorded: ' + (R.known[k] && R.known[k].name));
chk(/Maelstrom|Orb|Verdict|Thundering|Valorous/.test(R.known[k].name), 'the name is built from the two skills\' parts');
chk((X.ext().cmbChron || []).length === 1, 'the first combo ever is a Chronicle event');
// caps: once per pair per fight
arm(ally(hedda), stormSk); heroCast(tideSk); chk(X.cmbFight().n === 1, 'once per pair per fight');
// the sit-out: next fight, the pair does not roll
G.state = 'combat'; for (const e of G.enemies) X.kill(e, G.P); run(1); fight(); arm(ally(hedda), stormSk); heroCast(tideSk); chk(X.cmbFight().n === 0, 'the pair sits out the next fight');
for (const e of G.enemies) X.kill(e, G.P); run(1); fight(); arm(ally(hedda), stormSk);
// the override: a target whose window is spent still detonates, and its window stretches to 1.8 s
{ const t = foe(), P = G.P; t.pos.set(P.pos.x, 0, P.pos.z - 2); t.hp = t.maxHp = 1e6; X.stAdd(t, 'wet', 6, P); t._reactT = G.time + 0.8; const rr = G.reactions || 0;
  G._cmb = null; const Q = X.wantsCombo(P, tideSk, { x: 0, y: 0, z: -1 }, { x: t.pos.x, z: t.pos.z }); X.cmbResolveDirect ? 0 : 0; X.castSkill(P, tideSk, { x: 0, y: 0, z: -1 }, { x: t.pos.x, z: t.pos.z }); run(0.05);
  chk((G.reactions || 0) > rr && Math.abs(t._reactT - G.time - 1.8) < 0.2, 'a combo inside the spent 0.9 s window fires once and stretches the window to 1.8 s'); }
// the 20 s global cooldown and the party cap
G.party = [hedda, ilse]; X.cdata(ilse).bond = 6; G.state = 'combat'; for (const e of G.enemies) X.kill(e, G.P); run(1); fight(); X.ext().pair = {}; X.cdata(hedda).pair.lastComboFight = -9;
arm(ally(hedda), stormSk); arm(ally(ilse), stormSk); heroCast(tideSk); const n1 = X.cmbFight().n; heroCast(tideSk); chk(n1 === 1 && X.cmbFight().n === 1, 'no two combos inside 20 s');
G.time += 21; heroCast(tideSk); chk(X.cmbFight().n === 2, 'a second pair may combo after the cooldown'); G.time += 21; X.cdata(oren).bond = 9; heroCast(tideSk); chk(X.cmbFight().n === 2, 'never more than two per fight, party-wide');
// companion pairs: min bond 8 only
G.state = 'combat'; for (const e of G.enemies) X.kill(e, G.P); run(1); fight(); X.ext().pair = {}; X.cdata(hedda).pair = null; X.cdata(ilse).pair = null;
X.cdata(hedda).bond = 9; X.cdata(ilse).bond = 7.5; const ah = ally(hedda), ai = ally(ilse);
chk(!X.pairOpen(ah, ai) && X.pairOpen(G.P, ai), 'companion pair below min-bond 8 is closed; the hero pair at 7.5 is open');
X.cdata(ilse).bond = 8; chk(X.pairOpen(ah, ai), 'companion pair at min-bond 8 opens');
// signature: crowned at bond 8, +25% on the reaction result
{ const RR = X.pairRec(G.P, ah); RR.known = { 'tide>storm': { name: 'Thundering Orb', uses: 5, det: 4 }, 'tide>fire': { name: 'x', uses: 2, det: 1 } }; RR.signature = null;
  G.time += 30; arm(ah, stormSk); arm(ai, fireSk); X.cdata(ilse).bond = 5; heroCast(tideSk);
  chk(RR.signature === 'tide>storm', 'crossing bond 8 crowns the most-used pairing as signature');
  G._comboHit = { sig: true }; const m1 = X.reactMul('storm', G.P); G._comboHit = null; const m0 = X.reactMul('storm', G.P); chk(Math.abs(m1 / m0 - 1.25) < 1e-6, 'the signature detonates at +25% on its reaction result'); }
// trio: tide primes, fire is held, storm completes the chain
G.state = 'combat'; for (const e of G.enemies) X.kill(e, G.P); run(1); fight(); X.ext().pair = {}; X.cdata(hedda).pair = null; X.cdata(ilse).pair = null;
G.party = [hedda, ilse]; X.cdata(hedda).bond = 9; X.cdata(ilse).bond = 3; arm(ally(hedda), fireSk); arm(ally(ilse), stormSk);
{ const rr = G.reactions || 0, t = heroCast(tideSk), RR = X.pairRec(G.P, ally(hedda)), ks = Object.keys(RR.known);
  chk(X.cmbFight().trio && ks[0] === 'tide>fire>storm' && (G.reactions || 0) - rr === 1, 'trio: the answer holds its primer and the third hand completes the chain — one reaction (' + ks[0] + ')'); }
// (c) skip safety: films on, skipped at the first shot
G.state = 'combat'; for (const e of G.enemies) X.kill(e, G.P); run(1); G.cutsOff = false; fight(); G.party = [hedda]; X.cdata(hedda).pair = null; arm(ally(hedda), stormSk);
{ const rr = G.reactions || 0, t = foe(), P = G.P; t.pos.set(P.pos.x, 0, P.pos.z - 2); t.hp = t.maxHp = 1e6; t._reactT = 0; X.castSkill(P, tideSk, { x: 0, y: 0, z: -1 }, { x: t.pos.x, z: t.pos.z });
  const filmed = !!G.cut; if (G.cut) X.endCut(true); run(0.2); if (G.cut) X.endCut(true); run(0.2);
  chk(filmed && X.cmbFight().n === 1 && (G.reactions || 0) - rr === 1 && Object.values(X.pairRec(G.P, ally(hedda)).known)[0].uses === 1, 'the film plays; skipped, both casts and the detonation still resolve exactly once'); }
{ G.state = 'combat'; for (const e of G.enemies) X.kill(e, G.P); run(1); fight(); X.cdata(hedda).pair = null; arm(ally(hedda), stormSk); const t = foe(), P = G.P; t.pos.set(P.pos.x, 0, P.pos.z - 2); t.hp = t.maxHp = 1e6; t._reactT = 0; const rr = G.reactions || 0;
  X.castSkill(P, tideSk, { x: 0, y: 0, z: -1 }, { x: t.pos.x, z: t.pos.z }); let i = 0; while (G.cut && i++ < 200) run(0.25); run(0.3);
  chk(X.cmbFight().n === 1 && (G.reactions || 0) - rr === 1, 'watched to the end: the same result, once'); }
G.cutsOff = true;
// the pet micro-combo: veterans only
G.state = 'combat'; for (const e of G.enemies) X.kill(e, G.P); run(1);
G.pet = { v: 2, id: 'wolf', name: 'Rime', fights: 40, tamer: null, chapter: G.chapter }; G.party = []; fight(); G._cmbForcePet = true; G._petMicroLog = 0;
heroCast(tideSk); chk(!G._petMicroLog, 'a pet below the +10% earned tier never lunges');
G.state = 'combat'; for (const e of G.enemies) X.kill(e, G.P); run(1); G.pet.fights = 50; fight(); G._petMicroLog = 0;
{ const t = heroCast(tideSk); chk(G._petMicroLog === 1 && X.stHas(t, 'chill'), 'a veteran pet lunges: 150% hit carrying its element\'s primer (no detonation of its own)'); heroCast(tideSk); chk(G._petMicroLog === 1, 'once per fight'); }
G._cmbForcePet = undefined; G.pet = null;
// enemy combos: Severer plus one, Prophets tier only
G.state = 'combat'; for (const e of G.enemies) X.kill(e, G.P); run(1); fight();
{ const es = G.enemies.filter((e) => !e.dead); if (es.length < 2) { console.log('  (skip dark: one foe)'); } else {
  const D = X.dhAll(); D.crown = D.crown || { members: [], severer: 1 }; D.crown.severer = 1; const [a, b] = es; a.dhFid = b.dhFid = 'crown'; a.dhOffice = 0; b.dhOffice = 1; a.kit = [tideSk]; a.cds = [0]; b.kit = [stormSk]; b.cds = [0];
  G._cmbForceDark = true; const ch0 = G.chapter; G.chapter = 10; X.castSkill(a, tideSk, null, { x: G.P.pos.x, z: G.P.pos.z }); chk(!X.cmbFight().dark, 'no enemy combos before the Prophets tier');
  G.chapter = 16; G._cmb = null; G._cmb = null; X.castSkill(a, tideSk, null, { x: G.P.pos.x, z: G.P.pos.z }); run(2, () => { G.P.hp = G.P.maxHp; }); chk(X.cmbFight().dark && b.cds[0] > 0, 'from the Prophets tier, the Severer and one other answer each other'); G.chapter = ch0; G._cmbForceDark = undefined; } }
G._cmbForce = undefined;
console.log('TEST105', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');

// Addendum 15: Small Lives — roster, regional shelves and coverage, temperament, earned layer, one fall, the small funeral, naming, release
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Walker', raceI: 0, clsI: 0, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
// canon keeps six
const tamerD = (t) => ({ id: t.key + ':tamer', role: 'tamer', raceId: 'human', loc: { tkey: t.key }, name: 'Tamer', greet: 'x' });
G.canonWorld = true; const T0 = X.petTamers()[0]; G.dialog = { data: tamerD(T0) }; X.shopClick('pets', G.dialog);
chk((els.dopts.innerHTML.match(/pbuy:/g) || []).length === 6, 'canon worlds keep the shipped six on the shelf');
G.canonWorld = false;
// (a) roster
const els18 = new Set(X.PETS.map((p) => p.el));
chk(X.PETS.length === 18 && els18.size === 16 && X.PETS.every((p) => p.price >= 220 && p.price <= 880 && p.sc >= 0.45 && p.sc <= 0.65 && p.shape !== 'humanoid'), 'eighteen species, sixteen elements, priced 220–880, miniature band, no humanoids');
const tc = {}; for (const k in X.PET_TEMP) tc[X.PET_TEMP[k]] = (tc[X.PET_TEMP[k]] || 0) + 1;
chk(tc.faithful === 7 && tc.territorial === 6 && tc.skittish === 5, 'temperaments 7 / 6 / 5');
// (b) the coverage harness over seeds x counters 0-3
let covOk = true, pairOk = true, sizeOk = true, minT = 1e9;
for (const sd of ['seedA', 'c1', 'c2', 'c3', 'c4']) {
  X.initNoise(sd); X.ext().petCov = null; X.ext().petLoc = {}; const T = X.petTamers(); minT = Math.min(minT, T.length);
  const per = [];
  for (let n = 0; n < 4; n++) {
    const cnt = {};
    for (const t of T) { X.ext().petRot = X.ext().petRot || {}; X.ext().petRot[t.key] = { n, tier: 99, ch: 999 }; const S = X.petStock(t); if (S.length < 4 || S.length > 5) sizeOk = false; for (const s of S) cnt[s.id] = (cnt[s.id] || 0) + 1; }
    per.push(cnt); if (!X.PETS.every((p) => cnt[p.id] >= 1)) covOk = false;
  }
  for (let n = 0; n < 3; n++) for (const p of X.PETS) { const towns = (per[n][p.id] || 0) + (per[n + 1][p.id] || 0); if (towns < 2) pairOk = false; }
}
chk(minT >= 18, 'the coverage region holds at least eighteen tamers in every seed (' + minT + ')');
chk(covOk, 'at every counter 0–3, every species is on sale somewhere, in every sampled seed');
chk(pairOk, 'across any two consecutive counters, every species in at least two pens');
chk(sizeOk, 'every shelf holds four or five');
X.initNoise('seedA'); X.ext().petCov = null; X.ext().petLoc = {}; X.ext().petRot = {};
const t = X.petTamers()[0]; const s1 = JSON.stringify(X.petStock(t)); X.ext().petCov = null; X.ext().petLoc = {}; chk(JSON.stringify(X.petStock(t)) === s1, 'the shelf is arithmetic: re-derived, identical (no re-roll on load)');
const n0 = X.petRot(t); run(1); chk(X.petRot(t) === n0, 'the counter does not move with time'); G.chapter++; chk(X.petRot(t) === n0 + 1, 'the counter moves with the chapter'); G.chapter--; X.ext().petRot[t.key].ch = G.chapter;
// (naming) buy with a typed name
G.dialog = { data: tamerD(t) }; G.gold = 99999; X.shopClick('pets', G.dialog);
const first = X.petStock(t).find((s) => !s.sold); X.shopClick('pbuy:' + first.id, G.dialog);
chk(/What will you call it/.test(els.dtx.textContent) && els.dopts.innerHTML.indexOf('pnok') >= 0, 'purchase opens the naming step');
G._petNameIn = '  Sleet<>  '; X.shopClick('pnok', G.dialog); G._petNameIn = undefined;
chk(G.pet && G.pet.name === 'Sleet' && G.pet.fights === 0 && G.pet.tamer === t.key, 'the given name is kept (trimmed, markup stripped); record v2');
chk(X.petStock(t).find((s) => s.id === first.id).sold, 'a bought slot stays bought until the counter turns');
const sug = X.petSuggest(first.id, t.key); chk(sug && sug === X.petSuggest(first.id, t.key), 'the suggestion is seeded: the same animal suggests the same name (' + sug + ')');
// rename once for 50g
X.shopClick('petinfo', G.dialog); const g0 = G.gold; G._petNameIn = 'Hail'; X.shopClick('pren', G.dialog); X.shopClick('prenok', G.dialog);
chk(G.pet.name === 'Hail' && g0 - G.gold === 50, 'renamed once for fifty gold, not wealth-scaled');
X.shopClick('pren', G.dialog); chk(/half-given/.test(els.dtx.textContent), 'there is no third name');
G._petNameIn = undefined;
// (§5.2) the earned layer
G.pet.fights = 0; const e0 = X.makePet(G.pet); G.pet.fights = 34; const e1 = X.makePet(G.pet); G.pet.fights = 500; const e2 = X.makePet(G.pet);
chk(Math.abs(e1.maxHp / e0.maxHp - 1.06) < 0.001 && Math.abs(e2.atk / e0.atk - 1.2) < 0.001, 'earned layer: +2% per ten fights survived, capped at +20%');
chk(e1.name === 'Hail', 'the arena animal carries its name');
G.pet.fights = 34;
// a fight: start one, the pet survives -> counts
const encounter = () => { G.state = 'explore'; G.dialog = null; G.paused = false; const p = Array.from(G.packs.values()).find((q) => !q.boss && !q.mega && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5); return p; };
encounter(); const pet = () => G.allies.find((a) => a.pet);
chk(G.state === 'combat' && pet() && pet().temp, 'the pet enters the arena with its temperament (' + (pet() && pet().temp) + ')');
for (let i = 0; i < 40 && G.state === 'combat'; i++) run(0.5, () => { G.P.hp = G.P.maxHp; pet().hp = pet().maxHp; for (const e of G.enemies) if (!e.dead && !(e.arrive > 0)) X.kill(e, G.P); });
chk(G.pet && G.pet.fights === 35, 'a fight survived is counted (' + (G.pet && G.pet.fights) + ')');
if (G.state === 'victory') { X.endArena(); run(1.5); }
// (d) Skittish: floor in the open, door when cornered
G.pet = { v: 2, id: 'moth', name: 'Flit', fights: 0, tamer: t.key, chapter: G.chapter }; encounter();
let a = pet(), foe = G.enemies.find((e) => !e.dead); a.pos.set(0, 0, 0); foe.pos.set(2, 0, 0); a.hp = a.maxHp * 0.2;
run(0.1); chk(a.fleeing && !a.atBay, 'a Skittish pet at a fifth of its health breaks and runs');
X.hurt(a, 1e9, foe); chk(!a.dead && a.hp >= 1 && a.hp < a.maxHp * 0.2, 'while fleeing in the open, it cannot be killed (floors at 1)');
const R = (G.arena && G.arena.r) || 20; a.pos.set(R - 1, 0, 0); foe.pos.set(R - 3.5, 0, 0); run(0.05);
chk(a.atBay, 'cornered at the rim with a foe close: it turns at bay');
X.hurt(a, 1e9, foe); chk(a.dead, 'at bay, it can die');
chk(G.petDied && G.petDied.name === 'Flit' && X.fallenList().some((f) => f.kind === 'pet' && f.name === 'Flit'), 'one fall is death: the record is written at the moment');
chk(G.pet, 'the place beside you stays empty only when the fight ends (G.pet kept mid-fight)');
for (let i = 0; i < 40 && G.state === 'combat'; i++) run(0.5, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !(e.arrive > 0)) X.kill(e, G.P); });
chk(!G.pet, 'the fight ends: the pet is gone for good');
const rec = X.fallenList().find((f) => f.name === 'Flit');
const ep = X.petEpitaph(rec); chk(/Here lies Flit, a Riftmoth, who fell at your side/.test(ep) && /after 0 fights at your heel/.test(ep), 'the epitaph names the animal, its kind, its fights');
const ch = X.chronicleHtml(); chk(/Small Lives/.test(ch) && ch.indexOf('Flit — Riftmoth · 0 fights') >= 0, 'the ledger gains its Small Lives row');
{ G._petFuneral = 0; X.funeralCut([rec]); const pend = (G.pendingFuneral || []).some((d) => d === rec); const sh = [{ line: 'Here lies Flit, Human Warrior, who fell at level 3 fighting x.', cam: () => [0, 2, 5, 0, 0, 0], d: 0.1 }]; X.playCut(sh, () => {}); chk(pend && sh[0].line === ep && G._petFuneral === 1, 'the funeral is the companions\' rite, queued the same way, with the pet epitaph on the stone'); G.pendingFuneral = null; }
if (G.cut) X.endCut(true);
if (G.state === 'victory') { X.endArena(); run(1.5); }
// the next tamer acknowledges, once
G.state = 'explore'; G.dialog = { data: tamerD(t) }; X.shopClick('pets', G.dialog); chk(/sorry about Flit/.test(els.dtx.textContent), 'word travels: the next tamer is sorry, by name');
X.shopClick('pets', G.dialog); chk(!/sorry about/.test(els.dtx.textContent), '…exactly once');
// coliseum: beasts fall here same as anywhere
G.pet = { v: 2, id: 'hound', name: 'Cinder', fights: 3, tamer: t.key, chapter: G.chapter }; G.dialog = null; G.paused = false; G.state = 'explore'; G.gold = 99999;
X.coloStart(0); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5);
chk(G.state === 'combat' && G.encPack.enc === 'colo' && pet(), 'the coliseum takes the pet in');
X.hurt(pet(), 1e9, G.enemies.find((e) => !e.dead)); chk(G.petDied && G.petDied.name === 'Cinder' && G.petDied.place === 'the coliseum sand', 'and it can die on the sand');
// the hero also falls: the pet's death stands, and the rite still comes
G.P.hp = 0; X.defeat(); run(1);
chk(!G.pet && X.fallenList().some((f) => f.name === 'Cinder') && (G.pendingFuneral || []).some((d) => d.name === 'Cinder'), 'hero falls too: the death stands, and the funeral is queued for when you wake'); G.pendingFuneral = null;
// release and the one-chapter row
G.state = 'explore'; G.P.hp = G.P.maxHp; G.pet = { v: 2, id: 'wolf', name: 'Rime', fights: 40, tamer: t.key, chapter: G.chapter };
G.dialog = { data: tamerD(t) }; X.shopClick('prelease', G.dialog); chk(!G.pet && /watch the gate/.test(els.dtx.textContent), 'release: a goodbye at the pen, shaped by temperament (Faithful)');
X.shopClick('pets', G.dialog); chk(els.dopts.innerHTML.indexOf('pback:') >= 0 && /Rime — your Frost Wolf Pup/.test(els.dopts.innerHTML) && /seasoned/.test(els.dopts.innerHTML), 'the released animal waits one chapter as a named row, its record intact');
X.shopClick('pback:' + t.key, G.dialog); chk(G.pet && G.pet.name === 'Rime' && G.pet.fights === 40, 'a reunion, not a repurchase: name and fights kept');
chk(!X.fallenList().some((f) => f.name === 'Rime'), 'release is not death');
console.log('TEST104', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');

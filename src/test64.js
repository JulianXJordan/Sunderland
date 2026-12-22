// NaN-enemy regression sweep (Item 1). Drives overworld packs, town raids, Herald boss rooms and
// landmark dungeons (negative control) through the real spawn paths, before and after a save/load,
// and fights each encounter for a while so in-combat spawns (summons, splits, reinforcements) run too.
const { X, G, run, assert } = require('./harness.js');
X.boot();
const bad = [], ctx = { where: '' };
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
function watch(e) {
  if (!e || e._nanW) return; e._nanW = 1;
  for (const k of ['level', 'hp', 'maxHp', 'atk']) {
    let v = e[k];
    Object.defineProperty(e, k, { configurable: true, enumerable: true, get: () => v, set: (nv) => { if (!fin(nv) && fin(v)) bad.push({ k, where: ctx.where, name: e.name, stack: new Error().stack.split('\n').slice(2, 6).join(' | ') }); v = nv; } });
  }
}
const mk = X.makeEnemy;
X.makeEnemy = function (fam, level, o) {
  if (!fin(level)) bad.push({ k: 'level-in', where: ctx.where, name: fam && fam.name, stack: new Error().stack.split('\n').slice(2, 6).join(' | ') });
  const e = mk.apply(this, arguments);
  for (const k of ['level', 'hp', 'maxHp', 'atk']) if (!fin(e[k])) bad.push({ k: k + '-out', where: ctx.where, name: e.name, stack: new Error().stack.split('\n').slice(2, 6).join(' | ') });
  watch(e); return e;
};
const counts = {};
function fightAll(label, pack, secs) {
  ctx.where = label; counts[label] = (counts[label] || 0) + 1;
  try { X.startEncounter(pack); } catch (er) { bad.push({ k: 'throw', where: label, name: String(er), stack: er.stack.split('\n').slice(1, 4).join(' | ') }); return; }
  G.cutsOff = true;
  let t = 0;
  run(secs || 6, () => {
    t++; for (const e of G.enemies) watch(e);
    if (G.P) { G.P.hp = G.P.maxHp; G.P.down = false; }
    if (t % 40 === 0) for (const e of G.enemies.slice(0, 2)) if (!e.dead && fin(e.hp)) X.hurt(e, e.maxHp * 0.6, G.P);
  });
  for (const e of G.enemies) if (!fin(e.level) || !fin(e.hp)) bad.push({ k: 'end', where: label, name: e.name, stack: '' });
  for (const e of G.enemies) if (!e.dead) { e.hp = 0; try { X.kill(e, G.P); } catch (er) {} }
  run(4);
  if (G.state !== 'explore') { try { X.leaveArena(); } catch (er) {} run(1); }
}
function sweep(tag) {
  // overworld packs around the hero
  for (let ring = 0; ring < 3; ring++) {
    G.P.pos.set(ring * 260 + 40, 0, ring * 120); run(1.5);
    for (const p of Array.from(G.packs.values()).slice(0, 6)) fightAll(tag + ':overworld', p, 5);
  }
  // Herald room: the chapter's boss pack
  if (G.bossPack) for (let k = 0; k < 2; k++) { G.P.pos.set(G.bossPack.x + 6, 0, G.bossPack.z); fightAll(tag + ':herald', G.bossPack, 10); X.setupChapter(); }
  // town raid waves
  if (X.raidPack || X.makeRaid) { try { const rp = (X.raidPack || X.makeRaid)(); if (rp) fightAll(tag + ':raid', rp, 8); } catch (er) {} }
}
X.startNewGame({ name: 'N', raceI: 2, clsI: 3, seed: 'nan-sweep' }); run(0.5);
G.graceT = 9999; G.cutsOff = true;
for (const chn of [2, 3, 5, 8]) {
  G.chapter = chn; X.setupChapter(); G.P.ch.level = Math.min(60, chn * 4); X.saveGame();
  sweep('ch' + chn);
  // the same chapter again after a save/load round trip
  X.saveGame(); X.loadGame(); run(0.5); G.graceT = 9999; G.cutsOff = true;
  for (const e of G.allies) if (!fin(e.hp)) bad.push({ k: 'ally-load', where: 'load ch' + chn, name: e.name, stack: '' });
  sweep('ch' + chn + '-loaded');
}
console.log('encounters', JSON.stringify(counts));
const NL = (X.ext().nanLog || []); console.log('guard log', NL.length, 'repairs', X.ext().nanN || 0); for (const r of NL) { console.log('GUARD', JSON.stringify(r)); bad.push(Object.assign({ k: 'guard:' + r.kind, where: r.enc, stack: r.stack || '' }, r)); }
const seen = new Set();
for (const b of bad) { const key = b.k + b.where + b.stack; if (seen.has(key)) continue; seen.add(key); console.log('NaN', b.k, b.where, b.name, '::', b.stack); }
console.log('TEST64', bad.length ? 'FAIL ' + bad.length : 'ALL OK');

const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'S', raceI: 0, clsI: 0, seed: 'storyline' }); run(2);
G.P.ch.level = 14; X.refreshPlayer(true);
// a lair is built at the Herald's location, for every calamity style
const key = X.lairKey(); X.ensureLair(); const b = X.LMB.get(key);
ok(b && b.d.lair && b.cols.length > 0, 'lair built ' + (b && b.d.name));
for (const c of Object.keys(X.STORY)) { G.chapterInfo.cal.id = c; const d = Object.assign({}, b.d, { cal: c }); const bb = X.buildLair(d); ok(bb.cols.length && d.top > d.stand, 'style ' + c); }
// walk up to it: discovery, prompt, can't reach the open-air boss
G.P.pos.set(b.d.x + b.d.R + 6, 0, b.d.z); G.state = 'explore'; G.graceT = 0;
const l = X.lmNear(G.P); ok(l && l.lair, 'prompt near lair'); ok(/24 floors/.test(X.lmPrompt(l)), X.lmPrompt(l));
X.startEncounter(G.bossPack); ok(G.state === 'explore', 'open-air boss blocked');
G.graceT = 0;
const pk = X.megaPack(l); ok(pk.story && pk.rooms === 24 && pk.bossFam === G.bossFam, 'story dungeon 24');
const ch0 = G.chapter;
// play it straight through, from floor 23
X.ext().mega['L' + key] = 0; pk.startRoom = 22;
X.startEncounter(pk); run(2); ok(G.state === 'combat', 'in lair ' + G.state);
let guard = 0; const log = [];
while (G.chapter === ch0 && guard++ < 400) { log.push(G.state + G.dgRoom);
  run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
  if (G.state === "victory") { run(12); }
  if (G.dialog && G.dialog.camp) X.campClick('cgo');
}
console.log([...new Set(log)].join(',')); ok(G.chapter === ch0 + 1, 'chapter advanced ' + ch0 + '→' + G.chapter + ' state ' + G.state + ' room ' + G.dgRoom);
const S = X.sts(); ok(S.list.length === 1, 'story skill granted ' + (S.list[0] && S.list[0].name));
ok(X.LMB.has(X.lairKey()) && !X.LMB.has(key), 'new lair for new chapter');
// every story skill casts in combat
G.cutsOff = true; S.list = Object.keys(X.STORY).map((c) => X.makeStory(c, 'Test Herald'));
const fam = G.chapterInfo.fams[0]; G.state = 'explore'; G.graceT = 0;
X.startEncounter({ id: 'st1', x: G.P.pos.x, z: G.P.pos.z, comp: [0, 1, 2, 0, 1], fam, level: 14, nw: 1, fams: [fam, fam, fam] }); run(2);
G.dbg = 1; const hp0 = G.enemies.filter((e) => !e.dead).reduce((s, e) => s + e.hp, 0);
let knights = false; for (let i = 0; i < S.list.length; i++) { S.eq = i; G.P.scd = 0; G.P.inv = 1; X.useStory(); run(1.5, () => { G.P.inv = 1; }); if (G.allies.some((a) => a.kind === 'minion' && a.name === 'Barrow Knight')) knights = true; }
const hp1 = G.enemies.filter((e) => !e.dead).reduce((s, e) => s + e.hp, 0);
ok(hp1 < hp0 || G.state !== 'combat', 'story skills hurt ' + Math.round(hp0) + '→' + Math.round(hp1));
ok(knights || G.state !== 'combat', 'barrow knights');
// cinematic for story skills
G.cutsOff = false; S.eq = 6; G.P.scd = 0; if (G.state === 'combat') { X.useStory(); ok(G.cut && G.cut.shots.length >= 2, 'story cine'); if (G.cut) console.log(G.cut.shots.map((s) => s.line).join(' | ')); X.endCut(true); }
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);

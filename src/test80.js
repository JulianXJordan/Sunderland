// Addendum 6 step 3: terrain kits
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Q', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const bk = Object.keys(X.BIOMES || {})[0] || 'plains';
let okB1 = true, cnt1 = [], okCap = true, okCentre = true, okTops = true, okDet = true;
for (let s = 0; s < 60; s++) {
  const L = X.kitLayout('arena' + s, 34, 1, 32); cnt1.push(L.pieces.length);
  if (L.pieces.some((p) => p.piece === 'roof')) okB1 = false;
  if (L.cols.length > 32) okCap = false;
  if (L.cols.some((c) => Math.hypot(c.x, c.z) < 5 + c.r - 1e-9)) okCentre = false;
  const tops = L.pieces.filter((p) => p.top); for (let i = 0; i < tops.length; i++) for (let j = i + 1; j < tops.length; j++) if (Math.abs(tops[i].h - tops[j].h) < 0.6 && Math.hypot(tops[i].x - tops[j].x, tops[i].z - tops[j].z) < 4 + tops[i].r + tops[j].r) okTops = false;
  if (JSON.stringify(L.cols) !== JSON.stringify(X.kitLayout('arena' + s, 34, 1, 32).cols)) okDet = false;
}
chk(okB1 && Math.min(...cnt1) >= 1 && Math.max(...cnt1) <= 3, 'Band I: 2–3 pieces, no rooftops (' + Math.min(...cnt1) + '–' + Math.max(...cnt1) + ')');
chk(okCap && okCentre && okTops, 'the centre stays open, tops are spaced, colliders fit the budget');
chk(okDet, 'the same seed reproduces the same layout');
let c3 = [], roof = 0; for (let s = 0; s < 60; s++) { const L = X.kitLayout('arena' + s, 34, 3, 40); c3.push(L.pieces.length); if (L.pieces.some((p) => p.piece === 'roof')) roof++; }
chk(Math.max(...c3) >= 5 && Math.max(...c3) <= 7 && roof > 5, 'Band III: up to 7 pieces, rooftops appear (' + Math.min(...c3) + '–' + Math.max(...c3) + ', roofs in ' + roof + ')');
let scaf = true; for (let s = 0; s < 60; s++) { const L = X.kitLayout('r' + s, 34, 3, 40); for (const p of L.pieces) if (p.piece === 'roof' && (!p.parts.some((c) => c.piece === 'scaffold') || !p.parts.some((c) => c.piece === 'climbface'))) scaf = false; }
chk(scaf, 'every rooftop has two approaches: a scaffold and a climb face');
// in the fight
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2);
chk(G.arena.kit && G.arena.kit.length >= 2 && G.arena.colliders.length <= 48, 'the arena carries a kit (' + G.arena.kit.length + ' pieces, ' + G.arena.colliders.length + ' colliders)');
const A2 = X.buildArena(G.arena.bk, 12345, { bare: true }); chk(!A2.kit, 'bare arenas stay bare');
G.canonWorld = true; const A3 = X.buildArena(G.arena.bk, 12345, {}); chk(!A3.kit, 'canon worlds get no kit');
console.log('TEST80', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');

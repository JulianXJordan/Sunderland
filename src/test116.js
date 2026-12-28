// Merge gate: Muse's arena set (obstacles + climbable ruins) dressing the arena kit (Julian pass 3, Dec 27)
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
G.canonWorld = false; X.startNewGame({ name: 'S', raceI: 0, clsI: 0, seed: 'arena1' }); run(1); G.cutsOff = true;
const T = X.THREE, A0 = X.ARN;
const fakeMat = () => ({ clone() { return { emissiveIntensity: 0 }; }, onBeforeCompile: null });
const lib = (set) => { const o = {}; for (const n in X.ARN_DEF) if (X.ARN_DEF[n].set === set) o[n] = { geo: new T.BoxGeometry(1, 1, 1), mat: fakeMat(), lod: null, tell: set === 'ru' && !/^pillars/.test(n) ? new T.BoxGeometry(1, 1, 1) : null }; return o; };
A0.lib.ob = lib('ob'); A0.lib.ru = lib('ru'); A0.st = 2;
A0.u = { uTint: { value: new T.Color() }, uCorr: { value: new T.Color() }, uCorrK: { value: 0 }, uT: { value: 0 } };
chk(X.arnOn(), 'the set reports ready once both files are in');
// the circle transform matches three's Y rotation
const c = X.arnCirc([1, 0, 0.5], 10, 0, Math.PI / 2, 2);
chk(Math.abs(c.x - 10) < 1e-6 && Math.abs(c.z + 2) < 1e-6 && c.r === 1, 'a local circle rotates and scales as the model does');
G.encPack = { dg: true }; // band 3: the full kit, roofs included
const stats = { ob: 0, cp: 0, ru: 0, kit: 0, bad: [], thornOff: 0, portOff: 0, walls: 0, pillars: 0, roofs: 0 };
const biomes = ['forest', 'desert', 'plains', 'crypt', 'tundra', 'tomb', 'ash'];
for (const bk of biomes) for (let s = 0; s < 8; s++) {
  const A = X.buildArena(bk, 1000 + s * 17 + bk.length);
  stats.kit += (A.kit || []).length; stats.ru += (A.arnRu || []).length;
  if (A.colliders.length > 48) stats.bad.push(bk + ' colliders ' + A.colliders.length);
  for (const o of A.arnOb || []) {
    const D = X.ARN_DEF[o.n]; if (D.centre) stats.cp++; else stats.ob++;
    if (o.n === 'ob_thornbriar' && ['forest', 'swamp', 'autumn', 'bloom'].indexOf(bk) < 0) stats.thornOff++;
    if (o.n === 'ob_portcullis' && ['crypt', 'tomb'].indexOf(bk) < 0) stats.portOff++;
    if (D.centre && Math.hypot(o.x, o.z) < A.r - 6) stats.bad.push(o.n + ' too central');
  }
  for (const k of A.colliders) if (k.arn && X.ARN_DEF[k.arn].set === 'ob' && (Math.hypot(k.x, k.z) < 5 + k.r - 1e-6 || Math.hypot(k.x, k.z - 15) < 4 + k.r - 1e-6)) stats.bad.push(k.arn + ' blocks the centre or the arrival point');
  for (const r of A.arnRu || []) {
    const D = X.ARN_DEF[r.n], parts = r.P.parts || [r.P];
    if (D.kind === 'wall') { stats.walls++; const row = parts.filter((p) => p.piece === 'wall'); if (r.models.length !== row.length) stats.bad.push('wall modules ' + r.models.length + '/' + row.length); if (row.some((p) => p._m && p._m.visible)) stats.bad.push('wall block still shown'); }
    if (D.kind === 'pillars') { stats.pillars++; const live = parts.filter((p) => A.colliders.indexOf(p) >= 0); if (live.length !== 2) stats.bad.push('pillars keep ' + live.length + ' columns'); }
    if (D.kind === 'roof') {
      stats.roofs++; const m = r.models[0], rot = m.rotation.y, fx = -Math.sin(rot), fz = -Math.cos(rot), d = Math.hypot(r.P.x, r.P.z) || 1;
      if (fx * -r.P.x / d + fz * -r.P.z / d < 0.99) stats.bad.push('roof stair does not face the centre');
    }
    if (D.kind === 'platform' || D.kind === 'ledge' || D.kind === 'roof') { const M = parts[0], h = M.h; if (!(h >= D.top * 0.749 && h <= D.top * 1.251)) stats.bad.push(r.n + ' top ' + h); if (D.kind !== 'roof' && !M.climb) stats.bad.push(r.n + ' lost its climb'); }
  }
}
console.log('  ', JSON.stringify(stats));
chk(stats.bad.length === 0, 'no rule broken: centre and arrival clear, ≤ 48 colliders, walls and pillars rebuilt, roofs face the centre, tops in band (' + stats.bad.slice(0, 3).join('; ') + ')');
chk(stats.ob >= biomes.length * 8 * 2, 'every arena gets at least two obstacles (' + stats.ob + ')');
chk(stats.cp >= 3, 'centrepieces turn up near the edge in some arenas (' + stats.cp + ')');
chk(stats.thornOff === 0 && stats.portOff === 0, 'obstacles keep to the places they suit');
chk(stats.ru === stats.kit && stats.kit > 0, 'every kit piece is dressed with a ruin (' + stats.ru + '/' + stats.kit + ')');
chk(stats.walls > 0 && stats.pillars > 0 && stats.roofs > 0, 'walls, pillars and roofs all appear');
// the canon world keeps the old arena
G.canonWorld = true; const C = X.buildArena('desert', 77); G.canonWorld = false;
chk(!C.arnOb && !C.arnRu, 'the canon world is untouched');
// not loaded: plain blocks stay
A0.st = 1; const P0 = X.buildArena('desert', 78); A0.st = 2;
chk(!P0.arnOb && (P0.kit || []).length > 0, 'until the set loads, the arena keeps its plain kit blocks');
console.log('test116: ' + ok + ' checks');

const { X, G } = require('./harness.js');
X.boot();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 5, clsI: 4, seed: 'lv19' });
const ch = G.P.ch;
for (const L of [1, 10, 25, 40]) {
  ch.level = L; const ls = []; for (let i = 0; i < 200; i++) ls.push(X.packLevel(i * 97 - 5000, i * 53 + 11 * L));
  const mn = Math.min(...ls), mx = Math.max(...ls); ok(mn >= Math.max(1, L - 2) && mx <= L + 5, 'pack level near player ' + L + ' ' + mn + '-' + mx);
}
ch.level = 15;
// biome-independent: far vs near
ok(Math.abs(X.packLevel(0, 0) - X.packLevel(9000, 9000)) <= 3, 'distance does not matter');
// waves
const cnt = {}; for (let i = 0; i < 300; i++) { const w = X.buildWaves({ id: 'p' + i, kind: 'pack', level: 15, comp: [0, 1, 2, 0], nw: 1 + (i % 6), elite: i % 2 === 0, fam: G.chapterInfo.fams[0] }); cnt[w.length] = (cnt[w.length] || 0) + 1; ok(w.length === 1 + (i % 6), 'wave count'); ok(w.every((x) => x.length >= 2 && x.length <= 6), 'wave size'); }
console.log('wave counts', cnt);
// dungeon rooms
const rc = {}; let mxr = 0, mnr = 99, lv = [];
for (let i = -30; i < 30; i++) for (let j = -30; j < 30; j++) { const d = { key: i + ',' + j, x: i * 500, z: j * 500 }; const r = X.dgRooms(d); mxr = Math.max(mxr, r); mnr = Math.min(mnr, r); rc[Math.floor(r / 5) * 5] = (rc[Math.floor(r / 5) * 5] || 0) + 1; lv.push(X.dgLevel(d) - ch.level); }
console.log('rooms', mnr, mxr, rc, 'dg level offsets', Math.min(...lv), Math.max(...lv));
ok(mnr >= 3 && mxr <= 30, 'rooms range'); ok(Math.min(...lv) >= 2 && Math.max(...lv) <= 3, 'dg +2..3');
// deep dungeon waves bounded
for (const room of [0, 10, 29]) { G.dgRoom = room; const w = X.buildWaves({ id: 'dg:x', kind: 'dungeon', level: 17, rooms: 30, fams: G.chapterInfo.fams, bossFam: G.bossFam || G.chapterInfo.fams[0] }); ok(w.flat().length <= 20, 'deep room size ' + w.flat().length); }
G.dgRoom = 0;
// special skill quality scales
const sp = (rooms) => { const orig = X.dgRooms; return null; };
const dgA = { key: '1,1', name: 'A', theme: 'crypt' }; let lo = null, hi = null;
for (let i = 0; i < 400 && !(lo && hi); i++) { const d = { key: 'k' + i, name: 'D', theme: 'crypt' }; const r = X.dgRooms(d); if (r <= 4 && !lo) lo = d; if (r >= 24 && !hi) hi = d; }
const sl = X.genSpecial(lo, ch), sh = X.genSpecial(hi, ch);
console.log('low', X.dgRooms(lo), sl.name, sl.power.toFixed(2), sl.mods.length, 'tier', sl.tier, '| high', X.dgRooms(hi), sh.name, sh.power.toFixed(2), sh.mods.length, 'tier', sh.tier);
ok(sh.power > sl.power || sh.tier > sl.tier, 'deeper pays more');
// weapons
const rng = new X.RNG('wp'); const names = new Set(); let withEl = 0;
for (const cls of X.CLASSES) for (let q = 0; q < 6; q++) { const w = X.genWeapon(rng, 5 + q * 7, cls.weapon, q, cls); names.add(w.name); if (w.el) withEl++; ok(w.name && Number.isFinite(w.dmg), 'weapon'); const m = X.weaponMesh(cls.weapon, null, '#ffaa00', w.el ? [X.WVAR[cls.weapon][w.vi][0], 1, '#aaa', 1, '#ff0000', w.el] : null); ok(m, 'mesh'); }
console.log('unique names', names.size, 'with element', withEl, [...names].slice(0, 8));
for (const el of Object.keys(X.EL)) for (const t of Object.keys(X.WVAR)) { const m = X.weaponMesh(t, null, '#fff', [t, 1.2, '#ccc', 1, '#f00', el]); ok(m, 'orn ' + el + t); }
const it = X.genWeapon(new X.RNG('z'), 30, 'sword', 6, ch.cls); console.log(it.name, X.itemTip(it));
const before = X.deriveStats(ch).atk; ch.weapon = it; ok(X.deriveStats(ch).maxHp >= 0, 'stats'); console.log('fails', fails);
process.exit(fails ? 1 : 0);

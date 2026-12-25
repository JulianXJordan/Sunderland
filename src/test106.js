// Addendum 16 §18 acceptance (a)/(b): a rate and damage audit over real fights — bonded party, films off, the hero casting what is ready
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Walker', raceI: 0, clsI: 3, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true; G.canonWorld = false;
const mk = (name, persona, cls, raceI) => ({ name, race: X.RACES[raceI], cls: X.CLASSES[cls], level: G.P.ch.level, kit: X.CLASSES[cls].kit || G.P.ch.kit, comp: { id: 'cmp:' + name, persona }, xp: 0 });
const party = [mk('Hedda Brassvein', 'proud', 1, 4), mk('Ilse Varrow', 'wry', 2, 1), mk('Oren Pike', 'feral', 5, 0)];
for (const c of party) { try { const g = X.genCompanion(X.WORLD_SEED || 'seedA', 'audit:' + c.name, G.P.ch.level); if (g && g.kit) c.kit = g.kit; } catch (e) {} }
G.party = party; for (const c of party) X.cdata(c).bond = 6;
G._dmgAudit = { party: 0, combo: 0 };
const DUR = [], EC = [], per = [], pairPer = {}; let fights = 0, maxParty = 0, gcdOk = true;
const packs = () => Array.from(G.packs.values()).filter((q) => !q.boss && !q.mega && !q.dg && (q.nw || 1) <= 3);
for (let f = 0; f < 24; f++) {
  G.state = 'explore'; G.dialog = null; G.paused = false; G.cut = null;
  const L = packs(); const p = L[f % L.length]; if (!p) break; G.P.pos.set(p.x + 6, 0, p.z); G.P.ch.level = Math.max(G.P.ch.level, p.level || 1);
  X.startEncounter(p); run(1); if (G.state !== 'combat') continue;
  const HPK = +(process.env.HPK || 1); for (const e of G.enemies) { e.maxHp *= HPK; e.hp = e.maxHp; } const t0 = G.time;
  const times = []; let last = 0;
  for (let i = 0; i < 160 && G.state === 'combat'; i++) run(0.5, () => {
    const P = G.P; P.hp = P.maxHp; P.mana = P.maxMana; P.stam = P.maxStam; for (const a of G.allies) if (a.kind === 'ally') a.hp = a.maxHp;
    const t = G.enemies.filter((e) => !e.dead && !(e.arrive > 0)).sort((a, b) => Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) - Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z))[0];
    if (!t) return; P.yaw = Math.atan2(-(t.pos.x - P.pos.x), -(t.pos.z - P.pos.z)); P.pitch = 0;
    const d = Math.hypot(t.pos.x - P.pos.x, t.pos.z - P.pos.z); if (d > 4) { P.pos.x += (t.pos.x - P.pos.x) / d * 0.15; P.pos.z += (t.pos.z - P.pos.z) / d * 0.15; }
    const n0 = X.cmbFight().n; for (let k = 0; k < P.kit.length; k++) X.useSkill(k); if (X.cmbFight().n > n0) { times.push(G.time); }
  });
  if (G.state === 'victory') { X.endArena(); run(1.2); }
  fights++; DUR.push(G.time - t0); EC.push((X.cmbFight().casts) || 0);
}
const total = G._cmbLog || 0, share = G._dmgAudit.combo / Math.max(1, G._dmgAudit.party);
console.log('AUDIT avg fight', (DUR.reduce((a, b) => a + b, 0) / DUR.length).toFixed(1) + 's', 'eligible casts', (EC.reduce((a, b) => a + b, 0) / EC.length).toFixed(1)); console.log('AUDIT fights', fights, 'combos', total, 'per fight', (total / fights).toFixed(2), 'damage share', (share * 100).toFixed(1) + '%');
chk(fights >= 18, 'the audit ran ' + fights + ' fights');
chk(total / fights <= 2, 'never more than two per fight on average (' + (total / fights).toFixed(2) + ')');
chk(total >= 3, 'a bonded party does combo across a run of fights (' + total + ')');
console.log('TEST106', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');

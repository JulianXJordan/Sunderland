const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'A', raceI: 0, clsI: 0, seed: 'afx-test' }); run(1); G.cutsOff = true; if (G.cut) X.endCut(true);
// affixes by rarity
const R = new X.RNG('afx'); const cnt = [0, 0, 0, 0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0, 0, 0, 0]; let wings = 0, calls = 0;
for (let i = 0; i < 800; i++) { const it = X.genItem(R, 10 + (i % 50), X.randSlot(R), i % 4, G.P.ch.cls); const f = X.itemFx(it); cnt[it.q] += f.length; n[it.q]++; if (f.some((x) => x.id === 'wings')) wings++; if (f.some((x) => x.id === 'call')) calls++; ok(f === X.itemFx(it), 'stable'); ok(X.itemTip(it).length > 3, 'tip'); }
console.log('avg affixes by q', cnt.map((c, i) => n[i] ? (c / n[i]).toFixed(1) : '-').join(' '), 'wings', wings, 'calls', calls);
ok(cnt[0] === 0 && cnt[7] / Math.max(1, n[7]) >= 2.9, 'rarity scaling');
// sample text
for (let i = 0; i < 6; i++) { const it = X.genItem(R, 40, X.randSlot(R), 4, G.P.ch.cls); console.log(it.name, '|', X.itemTip(it), '|', X.itemFx(it).map((f) => X.AFX[f.id].t(f.v, it)).join('; ')); }
// equip a mythic with every power and fight
const ch = G.P.ch; const w = X.genWeapon(new X.RNG('w'), 30, X.wtype(ch), 6, ch.cls); w.q = 7; w.name = 'Savage Ember Blade of Wolves'; w.fx = [{ id: 'bolt', v: 0.9 }, { id: 'call', v: 0.9 }, { id: 'counter', v: 0.9 }, { id: 'leech', v: 0.05 }];
ch.weapon = w; ch.gear = ch.gear || {}; const b = X.genArmor(new X.RNG('b'), 30, 'boots', 6, ch.cls); b.fx = [{ id: 'swift', v: 0.2 }, { id: 'wings', v: 1 }]; ch.gear.boots = b;
const t = X.genArmor(new X.RNG('t'), 30, 'torso', 6, ch.cls); t.fx = [{ id: 'aegis', v: 0.3 }, { id: 'avenger', v: 1 }, { id: 'thorns', v: 0.3 }, { id: 'mreg', v: 1 }, { id: 'wind', v: 0.4 }]; ch.gear.torso = t;
const spd0 = G.P.spd; X.refreshPlayer(true); ok(G.P.spd > spd0 + 0.15, 'swift ' + spd0 + ' -> ' + G.P.spd); ok(X.canFly(), 'can fly');
// flight
G.state = 'explore'; G.P.stam = G.P.maxStam; X.toggleFly(true); ok(G.P.gfly, 'flying'); run(2); ok(G.P.gflyH > 3, 'altitude ' + G.P.gflyH); X.toggleFly(false); run(2);
// combat procs
ch.level = 30; X.refreshPlayer(true);
X.startEncounter({ id: 'afx1', x: G.P.pos.x + 20, z: G.P.pos.z, level: 30, fam: G.chapterInfo.fams[0], comp: [0, 1, 2], seed: 3, biome: 'plains', nw: 1, fams: G.chapterInfo.fams }); run(2);
let procs = { proj: 0, minion: 0 }; const pr0 = G.proj.length;
for (let k = 0; k < 40 && G.state === 'combat'; k++) { run(0.25, () => { G.P.hp = Math.max(G.P.hp, G.P.maxHp * 0.3); }); const e = G.enemies.find((x) => !x.dead); if (e) { X.dealHit(G.P, e, 0.1, null, 1, 0); X.hurt(G.P, G.P.maxHp * 0.08, e); e.pos.set(G.P.pos.x + 1.5, e.pos.y, G.P.pos.z); } procs.minion = Math.max(procs.minion, G.allies.filter((a) => a.kind === 'minion').length); procs.proj = Math.max(procs.proj, G.proj.length); }
console.log('procs', JSON.stringify(procs), 'shield', G.P.buffs.shield | 0, 'state', G.state);
ok(procs.minion >= 1, 'summon proc'); ok(procs.proj >= 1, 'bolt proc');
for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); run(6); if (G.state !== 'explore') { try { X.leaveArena(); } catch (e) {} }
// level cap
ch.level = 29; ch.xp = 0; for (let i = 0; i < 400; i++) X.addXp(1e6); ok(ch.level === 60, 'cap ' + ch.level); ok(X.tierOf(50) === 4, 'tier 4');
ok(X.BAL.hlv(28) === 60, 'herald 28 ' + X.BAL.hlv(28)); ok(X.BAL.foeAtk(60) > X.BAL.foeAtk(30), 'foe atk');
X.renderMenu('gear'); X.renderMenu('party');
// harbours: find a dock town and build its harbour
let found = null;
for (let cx = -12; cx <= 12 && !found; cx++) for (let cz = -12; cz <= 12 && !found; cz++) { const tt = X.townInfo(cx, cz); if (tt && X.dockInfo(tt)) found = tt; }
ok(found, 'dock town');
if (found) {
  const d = X.dockInfo(found); G.state = 'explore'; G.P.pos.set(d.x0, X.heightAt(d.x0, d.z0), d.z0); X.updateChunks && 0; run(3);
  const hb = X.TOWNS.get('hb:' + found.key); ok(hb, 'harbour built');
  if (hb) {
    const roles = hb.npcs.map((q) => q.data.role); console.log('harbour npcs', roles.join(','));
    ok(roles.includes('shipwright') && roles.includes('harbormaster'), 'harbour folk');
    const sw = hb.npcs.find((q) => q.data.role === 'shipwright'); ok(sw.data.loc.tkey === found.key, 'shipwright loc');
    // walk to the end of the pier
    const ux = Math.cos(d.a), uz = Math.sin(d.a); G.P.pos.set(d.x0 + ux * 2, 0, d.z0 + uz * 2); G.P.yaw = Math.atan2(-ux, -uz);
    const Lp = Math.hypot(d.x1 - d.x0, d.z1 - d.z0); for (let i = 0; i < Math.floor((Lp - 6) / 0.8); i++) { G.P.pos.x += ux * 0.8; G.P.pos.z += uz * 0.8; run(0.05); }
    const along = (G.P.pos.x - d.x0) * ux + (G.P.pos.z - d.z0) * uz; console.log('walked along pier', along.toFixed(1), 'y', G.P.pos.y.toFixed(2), 'WL', X.WL);
    ok(X.onPier(G.P.pos.x, G.P.pos.z) !== null && G.P.pos.y >= X.WL + 1, 'on pier deck');
    const hm = hb.npcs.find((q) => q.data.role === 'harbormaster'); X.openDialog(hm); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'hbsea' } }) } }); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'hbferry' } }) } }); X.closeDialog();
  }
}
// house colliders
let boxes = 0; for (const [, L] of X.HCOL) boxes += L.length; ok(boxes > 0, 'house colliders ' + boxes);
console.log(fails ? 'fails ' + fails : 'ALL OK');

const { X, G, run, flush, assert, els } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'Q', raceI: 2, clsI: 7, seed: 'questy' });
G.graceT = 9999;
const click = (a) => X.dialogClick({ target: { closest: () => ({ dataset: { d: a } }) } });
// ---- world generation
let towns = 0, cities = 0, sites = 0, dgs = 0;
for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const t = X.townInfo(i, j); if (t) { towns++; if (t.city) cities++; } const s = X.siteInfo(i, j); if (s) sites++; }
for (const o of X.nearestDungeons(0, 0, 2400)) dgs++;
console.log('towns', towns, 'cities', cities, 'sites', sites, 'dungeons', dgs);
assert(cities >= 1 && towns > 20 && sites > 15 && dgs >= 3, 'content density');
// ---- go to city
const city = X.townInfo(1, 0);
console.log('city', city.name, city.city, Math.round(city.x), Math.round(city.z));
G.P.pos.set(city.x + 60, 0, city.z + 5); G.state = 'explore'; run(2);
const { TOWNS } = X;
const cb = TOWNS.get(city.key);
assert(cb, 'city built');
console.log('city npcs', cb.npcs.map((n) => n.data.role + ':' + n.data.name).join(', '));
// ---- every npc: open dialog, check menus and quests
let offered = 0;
for (const n of cb.npcs) {
  G.P.pos.set(n.x + 2, 0, n.z); X.openDialog(n); flush();
  const q = X.questFor(n.data); if (q) offered++;
  click('leave');
}
console.log('npcs with quests', offered);
// guild chain
const guild = cb.npcs.find((n) => n.data.role === 'guild');
G.P.pos.set(guild.x + 2, 0, guild.z);
const types = [];
for (let step = 0; step < 5; step++) {
  X.openDialog(guild); click('qoffer'); click('qaccept');
  const q = G.quests[G.quests.length - 1];
  types.push(q.type + ':' + q.title);
  // complete it artificially
  if (q.type === 'slay') { for (let i = 0; i < q.need; i++) X.questKill({ fam: { id: q.famId } }); }
  else if (q.type === 'fetch') { G.P.pos.set(q.tx, 0, q.tz); G.camps.clear(); X.updatePickups(0.1); }
  else if (q.type === 'dungeon') { X.onPackDefeated({ kind: 'dungeon', dg: X.nearestDungeons(0, 0, 4000).find((o) => o.d.key === q.dgKey).d }); }
  else { const c = G.camps.get(q.packId); assert(c, 'camp spawned for ' + q.type); X.onPackDefeated(c); }
  assert(q.ready, 'ready ' + q.type);
  G.P.pos.set(guild.x + 2, 0, guild.z);
  X.openDialog(guild); click('qturn'); click('leave');
}
console.log('guild chain', types.join(' | '), 'qdone', G.qdone);
assert(G.qdone === 5, 'chain done');
// ---- wanderer site quest with real fight
let site = null;
for (let i = -3; i <= 3 && !site; i++) for (let j = -3; j <= 3 && !site; j++) site = X.siteInfo(i, j);
G.P.pos.set(site.x + 40, 0, site.z); G.graceT = 9999; run(1); X.updateSites(site.x, site.z);
const sb = TOWNS.get(site.key); assert(sb, 'site built'); 
const w = sb.npcs[0]; G.P.pos.set(w.x + 2, 0, w.z); X.openDialog(w); click('qoffer'); click('qaccept'); click('leave');
const wq = G.quests[G.quests.length - 1];
console.log('wanderer quest', wq.type, wq.title, '|', wq.text.slice(0, 90));
// waypoint list and rendering
els.wps = { children: [0,1,2,3,4,5].map(() => ({ classList: { add() {}, remove() {} }, style: {}, firstChild: {}, lastChild: {} })) };
console.log('waypoints', X.waypointList().map((x) => x.ic + x.t).join(' ; '));
X.updateWaypoints();
// camp fight if camp quest
if (G.camps.size) {
  const c = Array.from(G.camps.values())[0]; G.P.pos.set(c.x + 10, 0, c.z); G.graceT = 0; run(1);
  console.log('camp encounter state', G.state, 'camp', Math.round(c.x), Math.round(c.z), 'player', Math.round(G.P.pos.x), Math.round(G.P.pos.z), 'grace', G.graceT, 'game state', G.state, 'paused', G.paused, 'dialog', !!G.dialog, 'menuOpen', G.menuOpen);
  run(2);
  for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e9, G.P);
  run(30, () => { for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e9, G.P); G.P.hp = G.P.maxHp; });
  console.log('after camp fight', G.state, 'quest ready', wq.ready, 'camps left', G.camps.size);
}
// ---- dungeon full run
const dg = X.nearestDungeons(0, 0, 1000)[0].d;
console.log('dungeon', dg.name, dg.theme, 'lvl', X.dgLevel(dg));
G.state = 'explore'; G.packs.clear(); X.updateGates(dg.x, dg.z, 0.1); G.P.pos.set(dg.x, 0, dg.z + 3); G.graceT = 0; run(0.1); flush(); run(0.3);
console.log('after gate', G.state, 'room', G.dgRoom, 'biome', G.encBiome);
assert(G.state === 'combat', 'dungeon combat');
const guard = (f) => { try { f(); } catch (e) { console.log('ERR', e.stack.split('\n').slice(0, 5).join('\n')); process.exitCode = 1; } };
let rooms = 0, bossSeen = false;
for (let k = 0; k < 6 && G.encPack && G.encPack.kind === 'dungeon' && (G.state === 'combat' || G.state === 'victory' || G.state === 'transition'); k++) {
  guard(() => run(40, () => { G.P.hp = G.P.maxHp; G.P.mana = G.P.maxMana; for (const e of G.enemies) { if (e.boss) bossSeen = true; if (!e.dead) X.hurt(e, 1e9, G.P); } }));
  rooms++; flush();
  if (G.state === 'explore') break;
}
run(5); flush();
console.log('dungeon done: state', G.state, 'rooms ran', rooms, 'boss seen', bossSeen, 'cleared', G.dgDone.has(dg.key), 'dialog special', !!(G.dialog && G.dialog.special));
// fill all slots then take a special skill
G.P.ch.level = 20; G.P.ch.xp = 0; X.refreshPlayer(true);
X.offerSpecial(dg2());
function dg2() { const o = X.nearestDungeons(0, 0, 3000).find((x) => x.d.key !== dg.key); return o ? o.d : dg; }
console.log('special flow dialog?', !!(G.dialog && G.dialog.special), 'over', G.P.ch.over && G.P.ch.over.filter(Boolean).map((s) => s.name));
if (G.dialog && G.dialog.special) { click('forget:2'); console.log('after forget', G.P.kit.map((s) => s && s.name).join(' / ')); }
// ---- portraits and tabs
console.log('party html len', X.partyTabHtml().length, 'quests html len', X.questsTabHtml().length);
// ---- save and load
X.saveGame();
const lq = G.quests.length, over = G.P.ch.over.filter(Boolean).length, dd = G.dgDone.size;
X.loadGame(); run(1);
console.log('loaded quests', G.quests.length, '(was', lq + ')', 'over', G.P.ch.over && G.P.ch.over.filter(Boolean).length, '(was', over + ')', 'dg done', G.dgDone.size, '(was', dd + ')', 'camps', G.camps.size);
// ---- difficulty sanity
const e1 = require('./harness.js'); 
console.log('TEST8 DONE');
process.exit(process.exitCode || 0);

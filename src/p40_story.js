// ---------- the Herald's lair: a landmark built for each calamity, 24 floors down to the Herald; story skills taken from the fallen ----------
const LAIR_THEME = { hollow: 'crypt', ash: 'inferno', blight: 'overgrown', drown: 'sunken', brass: 'tomb', sunder: 'void', frost: 'frozen', blood: 'crypt' };
const LAIR_FLOORS = 24;
function lairKey() { return 'lair' + G.chapter; }
function lairInfo() {
  if (!G.lair || !G.chapterInfo) return null;
  const ci = G.chapterInfo, x = G.lair.x, z = G.lair.z;
  return { key: lairKey(), x, z, y: heightAt(x, z), biome: BB(biomeAt(x, z)), v: 0, seed: hashStr(G.seed + '|lairlm|' + G.chapter), name: ci.herald.lair, lair: true, cal: ci.cal.id };
}
function buildLair(d) {
  if (!lmMat) { lmMat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }); lmGlowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); }
  const rng = new RNG(d.seed), items = [], glow = [], cols = [], oy = Math.max(d.y, WL + 1) - 1, cal = G.chapterInfo.cal, acc = cal.acc;
  const C = (h) => hexRgb(h);
  const add = (geo, x, y, z, sx, sy, sz, col, rx, ry, rz) => items.push({ geo, m: mat(d.x + x, oy + y, d.z + z, sx, sy, sz, rx, ry, rz), c: C(col) });
  const gl = (geo, x, y, z, sx, sy, sz, col, rx, ry, rz) => glow.push({ geo, m: mat(d.x + x, oy + y, d.z + z, sx, sy, sz, rx, ry, rz), c: C(col) });
  const col = (x, z, r) => cols.push({ x: d.x + x, z: d.z + z, r });
  const ring = (n, r, f) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rng.range(-0.1, 0.1); f(Math.cos(a) * r, Math.sin(a) * r, a, i); } };
  let top = 40, stand = 20; // stand: where the Herald waits, high on its seat
  const gateA = Math.atan2(-d.z, -d.x);
  const gate = (r, h, c) => { const gx = Math.cos(gateA) * r, gz = Math.sin(gateA) * r; add(GEO.box, gx, h / 2, gz, 8, h, 3, '#0a0808', 0, -gateA + Math.PI / 2, 0); gl(GEO.box, gx * 1.02, h * 0.55, gz * 1.02, 6, h * 0.8, 0.4, c || acc, 0, -gateA + Math.PI / 2, 0); };
  switch (d.cal) {
    case 'hollow': { // the Barrow Throne: a vast grave-mound ringed by standing stones, a throne of bone on top
      add(GEO.sph2, 0, 2, 0, 64, 30, 64, '#4a4a3a'); add(GEO.sph2, 0, 10, 0, 44, 22, 44, '#3c3e30');
      ring(14, 40, (x, z, a, i) => { const h = rng.range(9, 16); add(GEO.box, x, h / 2, z, 3, h, 2, i % 2 ? '#6a6a62' : '#55554e', rng.range(-0.1, 0.1), a, rng.range(-0.1, 0.1)); col(x, z, 2.2); });
      add(GEO.box, 0, 22, 0, 10, 4, 8, '#d8d0b8'); add(GEO.box, 0, 30, 3.5, 10, 14, 2, '#c8c0a8'); for (let i = 0; i < 7; i++) add(GEO.cone, -4.5 + i * 1.5, 39 + (i % 2) * 2, 3.5, 0.8, 4 + (i % 2) * 2, 0.8, '#e0d8c0');
      for (let i = 0; i < 9; i++) add(GEO.sph2, rng.range(-5, 5), 24 + rng.range(0, 2), rng.range(-4, 4), 1.4, 1.4, 1.4, '#d8d0b8');
      ring(6, 22, (x, z) => gl(GEO.sph, x, 18, z, 1.4, 1.4, 1.4, acc));
      gate(31, 9); stand = 24; top = 46; col(0, 0, 26); break;
    }
    case 'ash': { // the Cinder Crown: a broken volcano wearing a crown of black spikes
      add(GEO.cone, 0, 22, 0, 80, 46, 80, '#2a2220'); add(GEO.cyl8, 0, 44, 0, 30, 4, 30, '#1a1412'); gl(GEO.cyl8, 0, 46, 0, 22, 1, 22, '#ff6a20');
      ring(12, 15, (x, z, a) => add(GEO.cone4, x, 52, z, 4, 16, 4, '#141010', 0, a, rng.range(-0.25, 0.25)));
      for (let i = 0; i < 6; i++) { const a = rng.range(0, TAU); gl(GEO.box, Math.cos(a) * 24, 20, Math.sin(a) * 24, 2, 40, 1.2, '#ff7a30', 0.55, -a, 0); }
      ring(10, 46, (x, z, a) => { add(GEO.cone4, x, 6, z, 5, 14, 5, '#1a1414', rng.range(-0.3, 0.3), a, rng.range(-0.3, 0.3)); col(x, z, 3); });
      gate(36, 10, '#ff7a30'); stand = 46; top = 62; col(0, 0, 33); break;
    }
    case 'blight': { // the Rootmother's Bloom: a rotting colossal trunk crowned by a flower the size of a village
      add(GEO.cyl8, 0, 22, 0, 26, 44, 26, '#4a3a2a'); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; add(GEO.cone4, Math.cos(a) * 15, 6, Math.sin(a) * 15, 7, 24, 7, '#3a2e20', 0, Math.PI - a, 1.0); col(Math.cos(a) * 18, Math.sin(a) * 18, 4); }
      add(GEO.sph2, 0, 46, 0, 22, 10, 22, '#6a2a4a'); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; add(GEO.sph2, Math.cos(a) * 16, 48, Math.sin(a) * 16, 16, 3, 9, i % 2 ? '#a03a6a' : '#7a2a5a', 0, -a, 0.35); }
      gl(GEO.sph2, 0, 50, 0, 8, 6, 8, acc);
      for (let i = 0; i < 24; i++) { const a = rng.range(0, TAU), r = rng.range(20, 45); gl(GEO.sph, Math.cos(a) * r, rng.range(1, 6), Math.sin(a) * r, 1.6, 1.6, 1.6, i % 2 ? acc : '#d8ff8a'); }
      gate(14, 9); stand = 50; top = 60; col(0, 0, 15); break;
    }
    case 'drown': { // the Drowned Cathedral: a cathedral sunk to its knees in a black pool, coral growing up its spires
      add(GEO.cyl8, 0, 0.3, 0, 90, 1, 90, '#0e1a22'); add(GEO.box, 0, 14, 0, 26, 28, 44, '#4a5a62', 0.04, 0, -0.06); add(GEO.cone4, 0, 34, 0, 26, 14, 44, '#2a3a42', 0.04, 0, -0.06);
      for (const [x, z, h] of [[-12, -20, 50], [12, -20, 46], [0, 22, 38]]) { add(GEO.cyl8, x, h / 2, z, 7, h, 7, '#4a5a62', 0.05, 0, -0.05); add(GEO.cone, x, h + 6, z, 8, 14, 8, '#2a3a42'); for (let i = 0; i < 6; i++) add(GEO.cone, x + rng.range(-3, 3), rng.range(3, h * 0.6), z + rng.range(-3, 3), 1.2, rng.range(3, 7), 1.2, i % 2 ? '#e87a6a' : acc, rng.range(-0.4, 0.4), 0, rng.range(-0.4, 0.4)); col(x, z, 5); }
      gl(GEO.cyl8, 0, 18, -22.2, 9, 9, 0.4, acc, Math.PI / 2, 0, 0);
      add(GEO.cyl8, 30, 15, 18, 1.2, 30, 1.2, '#3a2a1a', 0.3, 0, 0.2);
      gate(24, 9); stand = 30; top = 60; col(0, 0, 22); break;
    }
    case 'brass': { // the Engine-Spire: a tower of gears and pipes that never stops turning
      for (let i = 0; i < 6; i++) add(GEO.cyl8, 0, 5 + i * 9, 0, 34 - i * 4.5, 9, 34 - i * 4.5, i % 2 ? '#8a6a3a' : '#5a4a3a');
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(GEO.cyl8, Math.cos(a) * 18, 18 + (i % 3) * 8, Math.sin(a) * 18, 12, 1.4, 12, '#b08a4a', Math.PI / 2, -a, 0); }
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; add(GEO.cyl8, Math.cos(a) * 10, 52, Math.sin(a) * 10, 2.2, 22, 2.2, '#3a3030'); gl(GEO.cyl8, Math.cos(a) * 10, 63.5, Math.sin(a) * 10, 2, 1, 2, '#ff9a3a'); }
      ring(12, 26, (x, z, a) => add(GEO.cyl8, x, 9, z, 1.2, 18, 1.2, '#6a5a3a', 0.25, -a, 0));
      gl(GEO.sph, 0, 61, 0, 5, 5, 5, acc);
      gate(18, 9, '#ff9a3a'); stand = 58; top = 70; col(0, 0, 19); break;
    }
    case 'sunder': { // the Shattered Observatory: a crater, a broken dome, and shards of a fallen star hanging in the air
      ring(16, 38, (x, z, a) => { add(GEO.box, x, 3, z, 8, 6 + rng.range(0, 6), 5, '#2a2434', rng.range(-0.3, 0.3), a, rng.range(-0.3, 0.3)); col(x, z, 3.5); });
      add(GEO.cyl8, 0, 10, 0, 30, 20, 30, '#3a3448'); add(GEO.sph2, 0, 20, 0, 30, 22, 30, '#2a2438'); add(GEO.cyl8, 0, 34, 0, 3, 18, 3, '#6a6a8a', 0.6, 0, 0.3);
      for (let i = 0; i < 18; i++) { const a = rng.range(0, TAU), r = rng.range(10, 34); gl(GEO.ico, Math.cos(a) * r, rng.range(24, 60), Math.sin(a) * r, rng.range(1.5, 5), rng.range(3, 9), rng.range(1.5, 5), i % 3 ? acc : '#ffffff', rng.range(0, 3), rng.range(0, 3), 0); }
      gl(GEO.ico, 0, 44, 0, 10, 14, 10, acc);
      gate(16, 9); stand = 31; top = 62; col(0, 0, 17); break;
    }
    case 'frost': { // the White Throne: a palace of ice spires around a frozen throne
      add(GEO.cyl8, 0, 4, 0, 40, 8, 40, '#cfe4f0');
      ring(9, 17, (x, z, a, i) => { const h = 26 + (i % 3) * 10; add(GEO.cone4, x, h / 2 + 6, z, 7, h, 7, i % 2 ? '#b4def2' : '#e8f6ff', 0, a, 0); col(x, z, 4); });
      add(GEO.cone4, 0, 34, 0, 12, 60, 12, '#d8f0ff'); add(GEO.box, 0, 12, 0, 8, 8, 6, '#e8f8ff'); add(GEO.box, 0, 20, 2.6, 8, 10, 1.2, '#cfe8f8');
      for (let i = 0; i < 10; i++) gl(GEO.ico, rng.range(-20, 20), rng.range(8, 50), rng.range(-20, 20), 1.2, 1.2, 1.2, '#bfefff');
      gate(21, 9, '#bfefff'); stand = 12; top = 66; col(0, 0, 20); break;
    }
    default: { // blood: the Crimson Cathedral, black-red spires over a pool of blood
      add(GEO.cyl8, 0, 0.3, 0, 70, 1, 70, '#3a0a10'); gl(GEO.cyl8, 0, 0.6, 0, 50, 0.3, 50, '#7a0a1a');
      add(GEO.box, 0, 16, 0, 28, 32, 40, '#2a1418');
      for (const [x, z, h] of [[-12, -18, 58], [12, -18, 58], [-12, 18, 44], [12, 18, 44]]) { add(GEO.cyl8, x, h / 2, z, 6, h, 6, '#341a1e'); add(GEO.cone4, x, h + 8, z, 7, 16, 7, '#1a0a0c'); col(x, z, 4); }
      add(GEO.cone4, 0, 44, 0, 20, 26, 30, '#1a0a0c');
      gl(GEO.cyl8, 0, 22, -20.3, 10, 10, 0.4, '#ff2a3a', Math.PI / 2, 0, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; gl(GEO.box, Math.cos(a) * 3.5, 22 + Math.sin(a) * 3.5, -20.5, 0.4, 3, 0.2, '#ffd0d0', 0, 0, a); }
      gate(22, 10, '#ff2a3a'); stand = 33; top = 66; col(0, 0, 22);
    }
  }
  const g = new THREE.Group();
  if (items.length) g.add(new THREE.Mesh(mergeItems(items), lmMat));
  if (glow.length) g.add(new THREE.Mesh(mergeItems(glow), lmGlowMat));
  let R = 12; for (const c of cols) R = Math.max(R, Math.hypot(c.x - d.x, c.z - d.z) + c.r);
  d.R = R; d.top = oy + top; d.stand = oy + stand;
  return { group: g, cols, d, R };
}
function ensureLair() {
  if (!G.lair || !G.chapterInfo || !G.world) return;
  const key = lairKey();
  for (const [k, b] of Array.from(LMB)) if (k.indexOf('lair') === 0 && k !== key) { if (b) { G.world.remove(b.group); for (const c of b.cols) { const q = LMCOL.indexOf(c); if (q >= 0) LMCOL.splice(q, 1); } } LMB.delete(k); }
  if (LMB.has(key) || G.dgDone.has('L' + key)) return;
  const d = lairInfo(), b = buildLair(d);
  LMB.set(key, b); G.world.add(b.group); for (const c of b.cols) LMCOL.push(c);
  // the Herald waits on its seat, high on the lair, watching you come
  if (G.bossPack && G.bossPack.m) G.bossPack.m.g.position.set(d.x, d.stand, d.z);
}
{
  const ul = updateLandmarks;
  updateLandmarks = function (px, pz) { ensureLair(); return ul(px, pz); };
  const sc = setupChapter;
  setupChapter = function () { sc(); try { ensureLair(); } catch (e) {} };
  // the Herald no longer waits in the open: the way to it is down through the lair
  const mi = megaInfo;
  megaInfo = function (lm) {
    if (!lm.lair) return mi(lm);
    const ci = G.chapterInfo, theme = LAIR_THEME[lm.cal] || 'crypt';
    return { key: 'L' + lm.key, x: lm.x, z: lm.z, biome: lm.biome, theme, kind: 'dungeon', name: ci.herald.lair, rooms: LAIR_FLOORS, mega: true, story: true, seed: hashStr(G.seed + '|lairdg|' + G.chapter), bossFam: G.bossFam };
  };
  const se = startEncounter;
  startEncounter = function (pack) { if (pack && pack === G.bossPack && LMB.has(lairKey())) { G.graceT = 1; return; } return se(pack); };
  const mp = megaPack;
  megaPack = function (lm) { const p = mp(lm); if (lm.lair) { p.story = true; p.level = clamp(G.chapterInfo.hlv - 3, 2, 95); } return p; };
  const lp = lmPrompt;
  lmPrompt = function (lm) {
    if (!lm.lair) return lp(lm);
    const s = ext().mega['L' + lm.key] || 0;
    return 'Descend into ' + G.chapterInfo.herald.lair + ' — ' + LAIR_FLOORS + ' floors, ' + G.chapterInfo.herald.name + ' waits at the bottom' + (s ? ' (camp at ' + s + ')' : '');
  };
  const bd = buildDungeonWaves;
  buildDungeonWaves = function (pack) {
    if (pack.story) pack.boss = G.dgRoom >= pack.rooms - 1; // the last floor is the Herald's own: winning it ends the chapter
    const w = bd(pack);
    if (pack.story && pack.boss) { for (const l of w) for (const s of l) if (s.boss) { s.level = Math.max(s.level, G.chapterInfo.hlv); } }
    return w;
  };
  const os = offerSpecial;
  offerSpecial = function (dg) { if (dg && dg.story) return; return os(dg); };
  const pd = onPackDefeated;
  onPackDefeated = function (pack) { const st = pack && pack.story; if (st) pack.mega = false; try { pd(pack); } finally { if (st) pack.mega = true; } };
  // waypoints: the lair, not an open-air boss
  const wl = waypointList;
  waypointList = function () { const l = wl(); const b = G.bossPack; if (b && G.lair) for (const w of l) if (w.ic === '☠') w.t = G.chapterInfo.herald.lair + ' — ' + G.chapterInfo.herald.name; return l; };
  const ot = objectiveText;
  objectiveText = function () { const q = G.quests.find((x) => x.id === G.track); if (q) return ot(); return 'Descend through ' + G.chapterInfo.herald.lair + ' and slay ' + G.chapterInfo.herald.name + ' — ' + dirText(G.lair.x, G.lair.z); };
}
// =============================== story skills: power taken from a fallen Herald ===============================
const STORY = {
  hollow: { n: 'Legion of the Barrow', el: 'shadow', cd: 55, d: 'raises four barrow knights from the earth to fight for you, and curses every foe near you' },
  ash: { n: 'Crown of Cinders', el: 'fire', cd: 52, d: 'wreathes you in a ring of fire that burns everything close for 8 seconds, drops a cinder meteor on your target and fills you with fury' },
  blight: { n: 'Rootmother’s Bloom', el: 'venom', cd: 55, d: 'grows a carnivorous bloom that spits thorns at foes, slows them with spores and heals your party for 12 seconds' },
  drown: { n: 'The Low Tide', el: 'tide', cd: 50, d: 'sends a tidal wave crashing forward that hurls foes back and drowns them, and wraps your party in water-shields' },
  brass: { n: 'Engine-King’s Sentries', el: 'steel', cd: 55, d: 'deploys two clockwork sentries that fire bolts for 14 seconds, and winds your whole party up to double speed' },
  sunder: { n: 'The Fallen Star', el: 'void', cd: 58, d: 'calls a star down on your target: a huge impact that stuns everything and leaves a rift that keeps burning' },
  frost: { n: 'Winter’s Throne', el: 'frost', cd: 55, d: 'freezes every foe around you solid and coats your party in ice armour' },
  blood: { n: 'The Crimson Covenant', el: 'blood', cd: 52, d: 'drains the blood of every foe nearby to heal your party, and drives you into a red frenzy' },
};
for (const k in STORY) { SHAPES['st_' + k] = { n: [STORY[k].n], cd: STORY[k].cd, pw: 1, d: STORY[k].d }; SHAPE_ANIM['st_' + k] = 'cast'; }
function sts() { const e = ext(); e.story = e.story || { list: [], eq: 0 }; return e.story; }
function makeStory(calId, herald) { const S = STORY[calId] || STORY.hollow; return { k: calId, shape: 'st_' + calId, name: S.n, base: S.n, el: S.el, mods: [], tier: 1, power: 1.8, cd: S.cd, res: 'none', cost: 0, story: true, from: herald, seed: hashStr(calId + herald) }; }
function grantStory(sk) {
  const D = sts(); if (D.list.some((s) => s.k === sk.k)) return false;
  D.list.push(sk); D.eq = D.list.length - 1; saveGame();
  setTimeout(() => { banner('Story skill: ' + sk.name, 'Torn from ' + sk.from + (G.touch ? ' — tap the story skill button to unleash it' : ' — press R to unleash it'), 5600); sfx('level'); }, 1800);
  return true;
}
{
  const orig = summonKind;
  summonKind = function (sk) { if (sk && sk.forceShape) { const R = SUMMON_ROLE[sk.forceShape] || SUMMON_ROLE.beast; return { n: sk.forceName, shape: sk.forceShape, big: !!sk.forceBig, role: R, count: sk.forceN || 1 }; } return orig(sk); };
}
const ST_CAST = {
  hollow(c, sk) {
    castSummon(c, { el: 'shadow', name: 'Barrow Knight', forceShape: 'skeleton', forceName: 'Barrow Knight', forceN: 4, forceBig: true, mods: [], tier: 3 }, { x: c.pos.x, y: c.pos.y, z: c.pos.z }, 0x6a3aa0, 1);
    runeCircle(c.pos.x, c.pos.z, 14, 0x6a3aa0, 1.4);
    for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 14) { const b = t.boss ? 0.5 : 1; t.buffs.weak = Math.max(t.buffs.weak || 0, 9 * b); t.buffs.slow = Math.max(t.buffs.slow || 0, 3 * b); fxSprite(center(t), EL_TILE.shadow, 0x8a5ac8, 1.8, 0.6); }
    sfx('boom'); return true;
  },
  ash(c, sk, aim) {
    const p = aimPoint(c, aim, 10), from = { x: p.x - 4, y: groundY(p.x, p.z) + 26, z: p.z - 3 }, to = { x: p.x, y: groundY(p.x, p.z), z: p.z }, L = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    shoot(c, from, { x: (to.x - from.x) / L, y: (to.y - from.y) / L, z: (to.z - from.z) / L }, { el: 'fire', speed: 30, mult: 3 * sk.power, sk, size: 1.4, aoe: 5, life: 2 });
    c.buffs.might = Math.max(c.buffs.might || 0, 10);
    dvAdd({ life: 8, tick(dt, o) {
      if ((o.t * 6 | 0) !== ((o.t - dt) * 6 | 0)) for (let i = 0; i < 6; i++) { const a = o.t * 2 + (i / 6) * TAU; fxSprite({ x: c.pos.x + Math.cos(a) * 3.4, y: c.pos.y + 0.8, z: c.pos.z + Math.sin(a) * 3.4 }, EL_TILE.fire, 0xff7a30, 1.6, 0.25); }
      for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 4.5 + t.r && !(t._cin > G.time)) { t._cin = G.time + 0.7; dealHit(c, t, 0.45 * sk.power, sk, 0, 0); addDot(t, c, dvPow(c) * 0.2, 3, 'fire'); }
    } });
    sfx('boom'); return true;
  },
  blight(c, sk, aim) {
    const p = aimPoint(c, aim, 6), gy = groundY(p.x, p.z); let m = null;
    try { m = new THREE.Group(); const stem = mkMesh(GEO.cyl8, 0x3a5a2a, 0.5, 3, 0.5, 0, 1.5, 0); const head = mkMesh(GEO.sph2, 0x8a2a5a, 2.2, 1.4, 2.2, 0, 3.4, 0); m.add(stem, head); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, pt = mkMesh(GEO.sph2, 0xb03a7a, 1.8, 0.3, 0.9, Math.cos(a) * 1.3, 3.3, Math.sin(a) * 1.3); pt.rotation.y = -a; m.add(pt); } m.add(mkMesh(GEO.sph, 0xffffff, 0.9, 0.9, 0.9, 0, 3.8, 0, null, '#d8ff8a')); m.position.set(p.x, gy, p.z); G.fxGroup.add(m); } catch (e) { m = null; }
    dvAdd({ life: 12, cd: 0, hc: 1, end() { if (m && m.parent) m.parent.remove(m); }, tick(dt, o) {
      if (m) m.rotation.y += dt;
      for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < 7) t.buffs.slow = Math.max(t.buffs.slow || 0, 0.5);
      o.cd -= dt; if (o.cd <= 0) { o.cd = 0.7; const t = nearestFoe(c, p.x, p.z, 20); if (t) { const s = { x: p.x, y: gy + 3.6, z: p.z }; shoot(c, s, dir3(s, t), { el: 'venom', speed: 24, mult: 0.55 * sk.power, sk, size: 0.4, life: 1.5 }); } }
      o.hc -= dt; if (o.hc <= 0) { o.hc = 2; runeCircle(p.x, p.z, 8, 0x9aff8a, 0.6); for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 12) heal(f, f.maxHp * 0.05 + dvPow(c) * 0.2); }
    } });
    sfx('cast'); return true;
  },
  drown(c, sk) {
    const [fx, fz] = fwdOf(c.yaw), px = -fz, pz = fx;
    dvAdd({ life: 1.6, hit: new Set(), tick(dt, o) {
      const dist = 2 + o.t * 16, cx = c.pos.x + fx * dist, cz = c.pos.z + fz * dist;
      if ((o.t * 12 | 0) !== ((o.t - dt) * 12 | 0)) for (let i = -3; i <= 3; i++) fxSprite({ x: cx + px * i * 1.8, y: groundY(cx, cz) + 1.4, z: cz + pz * i * 1.8 }, EL_TILE.tide, 0x4a9ad8, 2.6, 0.3);
      for (const t of foesOf(c)) if (alive(t) && !o.hit.has(t)) { const rx = t.pos.x - c.pos.x, rz = t.pos.z - c.pos.z, along = rx * fx + rz * fz, side = Math.abs(rx * px + rz * pz); if (Math.abs(along - dist) < 2 && side < 7) { o.hit.add(t); dealHit(c, t, 1.6 * sk.power, sk, fx, fz); if (!t.boss) t.kb.set(fx * 18, 0, fz * 18); t.buffs.slow = Math.max(t.buffs.slow || 0, 3); } }
    } });
    for (const f of friendsOf(c)) if (!f.dead) { f.buffs.shield = Math.max(f.buffs.shield || 0, f.maxHp * 0.3); fxSprite(center(f), EL_TILE.tide, 0x4a9ad8, 2, 0.6); }
    sfx('boom'); return true;
  },
  brass(c, sk) {
    const [fx, fz] = fwdOf(c.yaw), pts = [[-fz * 3 + fx, fx * 3 + fz], [fz * 3 + fx, -fx * 3 + fz]].map(([dx, dz]) => ({ x: c.pos.x + dx, z: c.pos.z + dz }));
    const meshes = [];
    for (const s of pts) { try { const g = new THREE.Group(), gy = groundY(s.x, s.z); g.add(mkMesh(GEO.cyl8, 0x6a5a3a, 0.8, 2, 0.8, 0, 1, 0), mkMesh(GEO.box, 0xb08a4a, 1.2, 0.8, 1.6, 0, 2.3, 0), mkMesh(GEO.cyl8, 0x3a3030, 0.25, 0.25, 1.4, 0, 2.3, -0.9), mkMesh(GEO.sph, 0xffffff, 0.3, 0.3, 0.3, 0, 2.6, -0.4, null, '#ff9a3a')); g.children[2].rotation.x = Math.PI / 2; g.position.set(s.x, gy, s.z); G.fxGroup.add(g); meshes.push(g); s.g = g; s.cd = Math.random() * 0.5; } catch (e) {} }
    for (const f of friendsOf(c)) if (!f.dead) f.buffs.haste = Math.max(f.buffs.haste || 0, 10);
    dvAdd({ life: 14, end() { for (const g of meshes) if (g.parent) g.parent.remove(g); }, tick(dt) {
      for (const s of pts) { s.cd -= dt; const t = nearestFoe(c, s.x, s.z, 26); if (s.g && t) s.g.rotation.y = Math.atan2(-(t.pos.x - s.x), -(t.pos.z - s.z)); if (s.cd > 0 || !t) continue; s.cd = 0.6; const o = { x: s.x, y: groundY(s.x, s.z) + 2.3, z: s.z }; shoot(c, o, dir3(o, t), { el: 'steel', speed: 34, mult: 0.45 * sk.power, sk, size: 0.25, long: 2.2, life: 1.2 }); }
    } });
    sfx('cast'); return true;
  },
  sunder(c, sk, aim) {
    const p = aimPoint(c, aim, 12), gy = groundY(p.x, p.z);
    runeCircle(p.x, p.z, 8, 0xb08aff, 1.4);
    dvAdd({ life: 1.3, tick(dt, o) { if ((o.t * 8 | 0) !== ((o.t - dt) * 8 | 0)) fxSprite({ x: p.x, y: gy + 30 - o.t * 22, z: p.z }, EL_TILE.void, 0xd0b0ff, 5, 0.2); }, end() {
      fxRing({ x: p.x, y: gy, z: p.z }, 9, 0xb08aff, 0.9); fxBurst({ x: p.x, y: gy + 1, z: p.z }, 0xd0b0ff, 50, 14); G.shake = Math.max(G.shake || 0, 0.6); sfx('boom');
      for (const t of foesOf(c)) if (alive(t)) { const dx = t.pos.x - p.x, dz = t.pos.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < 9) { dealHit(c, t, 4 * sk.power * (1 - d / 14), sk, dx / d, dz / d); t.buffs.stun = Math.max(t.buffs.stun || 0, t.boss ? 0.8 : 2.4); } }
      dvAdd({ life: 8, cd: 0, tick(dt2, o2) { o2.cd -= dt2; if (o2.cd > 0) return; o2.cd = 0.5; runeCircle(p.x, p.z, 5, 0x6a3aa0, 0.4); for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < 5) dealHit(c, t, 0.25 * sk.power, sk, 0, 0); } });
    } });
    return true;
  },
  frost(c, sk) {
    fxRing({ x: c.pos.x, y: groundY(c.pos.x, c.pos.z), z: c.pos.z }, 14, 0xbfefff, 0.8);
    for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 14) { t.buffs.stun = Math.max(t.buffs.stun || 0, t.boss ? 1 : 3.5); dealHit(c, t, 0.9 * sk.power, sk, 0, 0); fxSprite(center(t), EL_TILE.frost, 0xbfefff, 2.6, 3); }
    for (const f of friendsOf(c)) if (!f.dead) { f.buffs.shield = Math.max(f.buffs.shield || 0, f.maxHp * 0.35); f.buffs.sanct = Math.max(f.buffs.sanct || 0, 6); }
    sfx('boom'); return true;
  },
  blood(c, sk) {
    let total = 0;
    for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 14) { total += dealHit(c, t, 1.3 * sk.power, sk, 0, 0) || 0; fxBeam(center(t), center(c), 0xc0182a); }
    const fr = friendsOf(c).filter((f) => !f.dead); for (const f of fr) heal(f, total * 0.6 / Math.max(1, fr.length) + f.maxHp * 0.08);
    c.buffs.might = Math.max(c.buffs.might || 0, 12); c.buffs.haste = Math.max(c.buffs.haste || 0, 12); c.buffs.regen = Math.max(c.buffs.regen || 0, 12); c.buffs.regenA = Math.max(c.buffs.regenA || 0, c.maxHp * 0.02);
    try { document.body.classList.add('eclipse'); setTimeout(() => document.body.classList.remove('eclipse'), 1500); } catch (e) {}
    sfx('boom'); return true;
  },
};
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    if (sk && sk.story) { const f = ST_CAST[sk.cast || sk.k]; if (c.m) quickSwing(c.m, 'cast'); return f ? f(c, sk, aim) : false; }
    return cs(c, sk, dir, aim);
  };
  // story skills get their own film, like divine ones
  const ck = cineKind;
  cineKind = function (sk) { return sk && sk.story ? 'story' : ck(sk); };
  CINE_SHOUT.story = ['I took this from a king of ruin. {S}!', 'Remember who fell to me. {S}!', 'Your master’s power answers to me now — {S}!', 'This is what is left of a Herald. {S}!', 'Feel the end of a calamity — {S}!'];
  CINE_ALLY.story = ['That is the Herald’s power… in your hands.', 'I never thought I would see that again. Not on our side.', 'Careful — that power remembers who it used to belong to.', 'That is how you end a calamity!', 'Gods, it still sounds like them.'];
  CINE_FOE.story = ['That power… the Herald’s?! Impossible!', 'They killed it — they wear its power like a cloak!', 'Our master… what have you done to our master?!', 'Run! It is the Herald all over again!'];
  // the cinematic layer decides through castSkill above, so reinstall it on top of the story caster
  const top = castSkill;
  castSkill = function (c, sk, dir, aim) {
    if (sk && sk.story && !G._cineNow) { const k = wantsCine(c, sk); if (k) { let done = false; const cast = () => { if (done) return; done = true; top(c, sk, dir, aim); }; skillCine(c, sk, dir, aim, k, cast); return true; } }
    return top(c, sk, dir, aim);
  };
  const vc = victory;
  victory = function () {
    const p = G.encPack, boss = p && p.boss && G.state === 'combat', ci = G.chapterInfo;
    vc();
    if (boss && G.state === 'victory') grantStory(makeStory(ci.cal.id, ci.herald.full));
  };
  const ucb = updateCombat;
  updateCombat = function (dt) { ucb(dt); const P = G.P; if (P && P.scd > 0 && !G.cut && !G.paused) P.scd -= dt; };
  const la = leaveArena;
  leaveArena = function () { if (G.P) G.P.scd = 0; return la(); };
}
function useStory() {
  const P = G.P, D = sts(), sk = D.list[D.eq];
  if (!sk) { toast('No story skills yet — they are torn from the Heralds you slay.'); return; }
  if (G.state !== 'combat' || !G.inArena || G.cut || G.paused) { if (D.list.length > 1) { D.eq = (D.eq + 1) % D.list.length; saveGame(); } toast('Story skill ready: ' + D.list[D.eq].name); return; }
  if (P.scd > 0 || P.down || P.buffs.stun > 0) { if (P.scd > 0) toast(sk.name + ' returns in ' + Math.ceil(P.scd) + 's'); return; }
  P.scd = sk.cd; P.swing = 0.35; P.swingMax = 0.35; assistAim(0.9);
  let aim = null; const t = nearestFoe(P, P.pos.x, P.pos.z, 30); if (t) aim = { x: t.pos.x, z: t.pos.z };
  castSkill(P, sk, aimVec(P), aim);
}
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if ((e.code === 'KeyR' || e.code === 'Digit7') && G.P && !G.paused && !G.cut && !e.repeat && (G.state === 'combat' || G.state === 'explore')) useStory(); });
function tickStoryBtn() {
  let b = null; try { b = $('storybtn'); } catch (e) { b = null; }
  if (!b && typeof document !== 'undefined' && document.body && document.createElement) { try { b = document.createElement('button'); b.id = 'storybtn'; b.type = 'button'; b.onclick = (e) => { e && e.preventDefault && e.preventDefault(); useStory(); }; b.addEventListener && b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); document.body.appendChild(b); } catch (e) { b = null; } }
  if (!b || !b.style) return;
  const D = sts(), sk = D.list[D.eq], show = sk && G.state === 'combat' && G.inArena && !G.cut;
  b.style.display = show ? 'block' : 'none'; if (!show) return;
  const cd = G.P.scd > 0 ? Math.ceil(G.P.scd) : 0, txt = '♛ ' + (G.touch ? '' : 'R — ') + sk.name + (cd ? ' (' + cd + 's)' : '');
  if (b.textContent !== txt) b.textContent = txt;
  b.classList && b.classList.toggle('cd', !!cd);
}
{
  const uf = updateFx;
  updateFx = function (dt) { uf(dt); try { tickStoryBtn(); } catch (e) {} };
  const rm = renderMenu;
  renderMenu = function (tab) {
    rm(tab); if (tab !== 'skills') return;
    const D = sts(); let h = '<h3 style="margin-top:14px;color:#ff9a8a">♛ Story skills</h3>';
    if (!D.list.length) h += '<p class="hint">Each Herald you slay at the bottom of its lair leaves its power behind. Story skills are themed on the calamity they came from and are carried one at a time on their own key (R).</p>';
    D.list.forEach((s, i) => { h += '<div class="skl"' + (i === D.eq ? ' style="border-color:#c04a4a"' : '') + '><b style="color:' + EL[s.el].c + '">♛ ' + esc(s.name) + ' <span class="tag">Story</span><span class="tag">' + s.cd + 's</span>' + (i === D.eq ? '<span class="tag">Carried</span>' : '') + '</b>' + esc(cap(STORY[s.k].d)) + '. <span class="hint">Torn from ' + esc(s.from || 'a Herald') + '</span>' + (i !== D.eq ? ' <button class="btn alt" data-act="story:' + i + '">Carry this one</button>' : '') + '</div>'; });
    try { $('mbody').insertAdjacentHTML('beforeend', h); } catch (e) {}
  };
  const mc = menuClick;
  menuClick = function (e) { const t = e.target.closest && e.target.closest('[data-act]'); if (t && String(t.dataset.act).indexOf('story:') === 0) { sts().eq = +t.dataset.act.slice(6); saveGame(); renderMenu('skills'); return; } return mc(e); };
}

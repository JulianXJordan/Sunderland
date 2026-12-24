// ---------- balance, war that runs long and ends in film, faction kingdoms, and five new horrors ----------
// =============================== balance ===============================
{ // slower levelling: every experience gain counts for a little over half
  const ax = addXp;
  addXp = function (n) { return ax(Math.max(1, Math.round(n * 0.55))); };
}
{ // fewer potions and items fall: roll the old table, then thin what landed
  const dl = dropLoot;
  dropLoot = function (e) {
    const n0 = (G.drops || []).length; dl(e);
    const ds = G.drops || [];
    for (let i = ds.length - 1; i >= n0; i--) {
      const d = ds[i]; if (e.boss) break;
      const keep = d.kind === 'potion' ? (e.elite ? 0.6 : 0.5) : d.kind === 'item' ? (e.elite ? 0.7 : 0.55) : 1;
      if (Math.random() > keep) { if (d.mesh && d.mesh.parent) d.mesh.parent.remove(d.mesh); ds.splice(i, 1); }
    }
  };
}
// a wider gap between you and what you fight: regular packs range further, and the strong stand well above you
packLevel = function (x, z) {
  const pl = G.P && G.P.ch ? G.P.ch.level : 1, r = new RNG(Math.floor(x) * 31 + Math.floor(z));
  return clamp(Math.round(pl + r.range(-2, Math.min(4.5, 1 + pl * 0.6))), 1, 70);
};
function lvGap(o) { return o.colossal ? 0 : o.boss ? 5 : o.named ? 4 : o.elite ? 3 : 1; }
{
  const me = makeEnemy;
  makeEnemy = function (fam, level, o) { o = o || {}; return me(fam, o.minion ? level : Math.min(99, level + lvGap(o)), o); };
}
// =============================== war: four to eight waves, reinforcements, and an ending on film ===============================
{
  const bw = buildSpecialWaves;
  buildSpecialWaves = function (pack) {
    if (pack.enc !== 'war') return bw(pack);
    const rng = new RNG(hashStr(G.seed + pack.id + 'war')), foe = warSides(pack)[1], lv = pack.level, n = pack.nw >= 4 ? Math.min(8, pack.nw) : rng.int(4, 8), waves = [];
    pack.nw = n;
    for (let w = 0; w < n; w++) {
      const sz = Math.min(11, 5 + Math.floor(w * 0.8) + rng.int(0, 2)), l = [];
      for (let i = 0; i < sz; i++) {
        const elite = (w >= 2 && i === 0) || (w === n - 1 && i < 3);
        l.push({ hero: soldierChar(foe, w * 20 + i, lv + Math.floor(w / 2), 'w' + pack.id), level: lv + Math.floor(w / 2), elite, k: w * 20 + i, aff: elite ? rng.pick(AFFIX) : null });
      }
      if (w === n - 1) { const c = soldierChar(foe, 199, lv + 3, 'cmd' + pack.id); c.dark = true; l.unshift({ hero: c, level: lv + 3, boss: true, named: 'Warmaster ' + c.name.split(' ').pop(), k: 199 }); }
      waves.push(l);
    }
    return waves;
  };
  const sw = spawnWave;
  spawnWave = function () {
    const p = G.encPack;
    if (p && p.enc === 'war' && G.waveI > 0 && G.waveI % 2 === 0 && G.waveI < G.waves.length) {
      const fr = warSides(p)[0], P = G.P;
      for (let i = 0; i < 2; i++) {
        const ch = soldierChar(fr, 60 + G.waveI * 3 + i, p.level, 'rf' + p.id), a = makeAlly(ch);
        G.combatGroup.remove(a.mesh); a.m = buildHumanoid(facLook(ch, false)); a.mesh = a.m.g; a.temp = true;
        a.pos.set(P.pos.x + (i ? 3 : -3), 0, P.pos.z + 4); G.allies.push(a); G.combatGroup.add(a.mesh); if (a.bar) G.combatGroup.add(a.bar);
      }
      toast(FAC[fr].short + ' reinforcements join the line.');
    }
    sw();
    if (p && p.enc === 'war') banner('Wave ' + (G.waveI + 1) + ' of ' + G.waves.length, G.waveI === G.waves.length - 1 ? 'Their Warmaster takes the field' : FAC[warSides(p)[1]].short + ' presses the attack', 1800);
  };
  const sb = specialBanner;
  specialBanner = function (pack) { const r = sb(pack); if (pack.enc === 'war') r[1] += ' — ' + (pack.nw || '4–8') + ' waves'; return r; };
}
function standing(fid) {
  const e = ext(), v = facRep(fid);
  if (e.fac === fid) return 'sworn';
  if (e.fac && FAC[fid].rivals.includes(e.fac)) return 'enemy';
  return v >= 30 ? 'friend' : v <= -15 ? 'enemy' : 'neutral';
}
const WAR_WIN = {
  sworn: ['That is how {R}s fight! Raise the banner — the field is ours!', '{H}, you held the centre when it should have broken. The {F} will hear your name in every hall.', 'Look at them run. Brothers, sisters — tonight we drink to {H}!'],
  friend: ['You fought like one of ours, {H}. There is a place for you under our banner, if you want it.', 'The {F} remembers its friends. You will not be forgotten.', 'Well struck, friend. Without you we would be the ones fleeing.'],
  neutral: ['A sellsword who earns their pay. Rare. Here — and more if you ride with us again.', 'You are not one of us, {H}, but today you might as well have been.', 'Our thanks, stranger. Our coin too.'],
  enemy: ['I do not know why you fought for us, {H}, and I do not trust it. But I will not forget it either.', 'Strange day, when an enemy of the {F} saves its line. Go, before I change my mind.', 'Do not think this buys you peace with us. …But thank you.'],
};
const WAR_LOSE = {
  sworn: ['Fall back! Fall back to the {F} lines — carry the wounded, leave the dead!', 'We lost the field, not the war. Get up, {H}. They will pay for this.', 'The banner fell… pick it up. Pick it up and run!'],
  friend: ['Get out of here, {H}! We will hold them as long as we can!', 'This was not your fight to lose. Live, and come back for us.', 'Go! Tell them the {F} died standing!'],
  neutral: ['Run, sellsword. Nobody pays the dead.', 'The line is broken — every one for themselves!', 'Should have stayed out of this, stranger.'],
  enemy: ['Even with you on our side we fell. Perhaps that is fitting.', 'The {F} breaks… and you watched it happen.', 'No one will sing for us now.'],
};
const WAR_FOE_WIN = ['Is that all the {F} could muster? Strip the dead and burn the banners.', 'Mark that one, the {R}. Next time we take their head.', 'The field is ours. Tell your masters what you saw here.', 'Run home, {H}. Tell them who broke you.'];
const WAR_FOE_LOSE = ['Sound the retreat… sound it! We will be back with ten times as many.', 'This is not over, {H}. The {F} never forgets a defeat.', 'Fall back to the hills! Fall back!'];
function warCut(pack, won) {
  const s = warSides(pack), mine = s[0], foe = s[1], st = standing(mine), r = CUT_RNG(), P = G.P;
  const H = P.ch.name.split(' ')[0], o = { H, F: FAC[mine].short, R: FAC[mine].rank };
  const friends = G.allies.filter((a) => a.temp && !a.dead), foes = G.enemies.filter((e) => !e.dead);
  const speaker = friends.find((a) => a.ch && a.ch.fid === mine) || friends[0], gy = groundY(0, 0), shots = [];
  shots.push({ cam: camOrbit(0, 0, 26, 9, 0.4, 1.3, 1.2), line: won ? 'The ' + FAC[foe].short + ' line breaks. Their banners go down one by one into the mud.' : 'The ' + FAC[mine].short + ' line buckles, then breaks. The field belongs to ' + FAC[foe].n + '.', d: 4.8 });
  if (!won && foes.length) { const f = foes.find((e) => e.boss) || foes[0]; faceEach([f], P.pos.x, P.pos.z); shots.push({ cam: camClose(f, -0.4, 3), who: f.name, line: fill(r.pick(WAR_FOE_WIN), { H, F: FAC[mine].short, R: FAC[mine].rank }), col: FAC[foe].col, voice: f }); }
  if (won && foes.length) { const f = foes[0]; shots.push({ cam: camClose(f, 0.4, 3.2), who: f.name, line: fill(r.pick(WAR_FOE_LOSE), { H, F: FAC[foe].short }), col: FAC[foe].col, voice: f }); }
  if (speaker) { faceEach([speaker], P.pos.x, P.pos.z); shots.push({ cam: camClose(speaker, 0.5, 2.8), who: speaker.name, line: fill(r.pick((won ? WAR_WIN : WAR_LOSE)[st]), o), col: FAC[mine].col, voice: speaker }); }
  else shots.push({ cam: camOrbit(P.pos.x, P.pos.z, 8, 3, 2, 2.6, 1.6), line: won ? 'You stand alone on the field, but you stand.' : 'You are alone, and the enemy is everywhere.', d: 4 });
  const tag = { sworn: 'Your oath to the ' + FAC[mine].short + ' grows stronger.', friend: FAC[mine].n + ' counts you a friend.', neutral: 'To ' + FAC[mine].n + ', you are still a hired blade.', enemy: FAC[mine].n + ' does not trust you, whatever you did today.' }[st];
  shots.push({ cam: camOrbit(0, 0, 40, 16, 2.6, 3.4, 0.8), line: tag, d: 3.8 });
  return shots;
}
{
  const vc = victory;
  victory = function () {
    const p = G.encPack, war = p && p.enc === 'war' && G.state === 'combat';
    vc();
    if (war && G.state === 'victory') {
      // D-1: the war's outcome is written first, whether or not the film plays
      const s = warSides(p), e = fx2(); e.fbattles = e.fbattles || {};
      e.fpow[s[0]] = clamp((e.fpow[s[0]] || 50) + 5, 0, 100); e.fpow[s[1]] = clamp((e.fpow[s[1]] || 50) - 5, 0, 100);
      e.fbattles[s[0]] = (e.fbattles[s[0]] || 0) + 1;
      if (standing(s[0]) === 'sworn') helpFaction(s[0], 3);
      if (!G.cutsOff) playCut(warCut(p, true), () => {});
    }
  };
  const df = defeat;
  defeat = function () {
    const p = G.encPack;
    if (p && p.enc === 'war' && !G._warLost) {
      const s = warSides(p), e = fx2(); e.fbattles = e.fbattles || {};
      e.fpow[s[1]] = clamp((e.fpow[s[1]] || 50) + 5, 0, 100); e.fbattles[s[1]] = (e.fbattles[s[1]] || 0) + 1; // D-1: state first
      if (G.cutsOff) return df();
      G._warLost = true;
      playCut(warCut(p, false), () => { G._warLost = false; df(); });
      return;
    }
    return df();
  };
}
// =============================== faction kingdoms ===============================
const KINGDOM = {
  crown: { n: 'Aurelgard', ruler: 'Queen Aldis the Gilded', style: 'crown', stone: '#d8d0bc', roof: '#d8b04a', trim: '#7a1a2a', glow: '#ffe09a', d: 'White walls and gold roofs. Heralds cry the Queen’s law in every square, and the bells never quite stop.' },
  thorn: { n: 'Briarhold', ruler: 'the Thornmother Ysra', style: 'thorn', stone: '#6a5a40', roof: '#3a6a2a', trim: '#5a9a3a', glow: '#b8ff8a', d: 'A city grown, not built. Houses hang from the boughs of a tree older than any crown, and the air smells of rain.' },
  iron: { n: 'Forgeheim', ruler: 'Forge-Lord Brannoc', style: 'iron', stone: '#4a4a50', roof: '#2a2a2e', trim: '#b05a2a', glow: '#ff8a3a', d: 'Smoke, sparks and hammering. Forgeheim never sleeps; its furnaces light the clouds orange all night.' },
  veil: { n: 'the Umbral Spire', ruler: 'the Veiled Oracle', style: 'veil', stone: '#2a2434', roof: '#1a1422', trim: '#7a4ab0', glow: '#c08aff', d: 'Black spires and silent streets. Every window is lit, and every face is masked.' },
};
// the seat's architecture with its current holder's ruler: canon worlds never change hands
function kCtrl(seat) { try { if (G.canonWorld) return seat; const R = ext().kgdm && ext().kgdm[seat]; return (R && R.controller) || seat; } catch (e) { return seat; } }
function kView(seat) { const K = KINGDOM[seat]; try { const R = !G.canonWorld && ext().kgdm && ext().kgdm[seat]; if (R && R.governor) return Object.assign({}, K, { ruler: R.governor.name + ', ' + R.governor.title }); } catch (e) {} return K; }
function kingdomCells() {
  if (kingdomCells.c && kingdomCells.s === WORLD_SEED) return kingdomCells.c;
  const r = new RNG(WORLD_SEED + '|kingdoms'), off = r.range(0, TAU), out = {};
  FACTIONS.forEach((f, i) => { const a = off + (i / FACTIONS.length) * TAU, d = r.range(3.1, 3.9); out[Math.floor(Math.cos(a) * d) + ',' + Math.floor(Math.sin(a) * d)] = f.id; });
  kingdomCells.c = out; kingdomCells.s = WORLD_SEED; return out;
}
{
  const li = lmInfo;
  lmInfo = function (cx, cz) {
    const key = cx + ',' + cz, fid = kingdomCells()[key];
    if (!fid) return li(cx, cz);
    const x = (cx + 0.5) * LM_CELL, z = (cz + 0.5) * LM_CELL, K = KINGDOM[fid];
    return { key, x, z, y: heightAt(x, z), biome: BB(biomeAt(x, z)), v: 0, seed: hashStr(WORLD_SEED + '|kg|' + fid), name: K.n, fid: kCtrl(fid), seat: fid, kingdom: true };
  };
  const bl = buildLandmark;
  buildLandmark = function (d) { return d.kingdom ? buildKingdom(d) : bl(d); };
}
function buildKingdom(d) {
  const K = Object.assign({}, KINGDOM[d.seat || d.fid], { trim: KINGDOM[d.fid].trim, glow: KINGDOM[d.fid].glow }), F = FAC[d.fid], rng = new RNG(d.seed), items = [], glow = [], cols = [], oy = Math.max(d.y, WL + 1) - 0.5;
  const C = (h) => hexRgb(h);
  const add = (geo, x, y, z, sx, sy, sz, col, rx, ry, rz) => items.push({ geo, m: mat(d.x + x, oy + y, d.z + z, sx, sy, sz, rx, ry, rz), c: C(col) });
  const gl = (geo, x, y, z, sx, sy, sz, col, rx, ry, rz) => glow.push({ geo, m: mat(d.x + x, oy + y, d.z + z, sx, sy, sz, rx, ry, rz), c: C(col) });
  const col = (x, z, r) => cols.push({ x: d.x + x, z: d.z + z, r });
  const R = 46, gateA = Math.atan2(-d.z, -d.x); // the gate faces the heart of the world
  // foundation and outer wall
  add(GEO.cyl8, 0, -1.5, 0, R * 2 + 10, 4, R * 2 + 10, shade(K.stone, 0.7));
  const segs = 28;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * TAU, da = Math.abs(Math.atan2(Math.sin(a - gateA), Math.cos(a - gateA)));
    if (da < 0.16) continue; // the gate gap
    const x = Math.cos(a) * R, z = Math.sin(a) * R, len = (TAU * R) / segs + 0.6;
    if (K.style === 'thorn') { add(GEO.cyl8, x, 7, z, 2.2, 14, 2.2, '#5a4026'); add(GEO.cone, x, 15, z, 2.2, 3, 2.2, '#4a3420'); add(GEO.cone, x + Math.cos(a) * 1.4, 4, z + Math.sin(a) * 1.4, 1, 6, 1, K.trim, Math.PI / 2 * 0.6, -a, 0); }
    else { add(GEO.box, x, 7, z, 3.4, 14, len, K.stone, 0, -a, 0); for (let j = -1; j <= 1; j += 2) add(GEO.box, x, 15, z + 0, 3.8, 2.4, len * 0.3, shade(K.stone, 0.85), 0, -a + j * 0.04, 0); }
    col(x, z, 3.4);
  }
  // gatehouse
  for (const s of [-1, 1]) { const a = gateA + s * 0.2, x = Math.cos(a) * R, z = Math.sin(a) * R; add(GEO.cyl8, x, 11, z, 9, 22, 9, K.stone); add(GEO.cone, x, 26, z, 11, 9, 11, K.roof); add(GEO.box, x, 9, z, 0.6, 12, 4, K.trim, 0, -a, 0); col(x, z, 5); }
  add(GEO.box, Math.cos(gateA) * R, 19, Math.sin(gateA) * R, 4, 4, 16, K.stone, 0, -gateA, 0);
  // towers round the wall
  for (let i = 0; i < 8; i++) {
    const a = gateA + Math.PI / 8 + (i / 8) * TAU; if (Math.abs(Math.atan2(Math.sin(a - gateA), Math.cos(a - gateA))) < 0.3) continue;
    const x = Math.cos(a) * R, z = Math.sin(a) * R, h = 22 + rng.range(0, 8);
    if (K.style === 'veil') { add(GEO.cone4, x, h * 0.75, z, 7, h * 1.5, 7, K.stone, 0, a, 0); gl(GEO.sph, x, h * 1.4, z, 2, 2, 2, K.glow); }
    else if (K.style === 'thorn') { add(GEO.cyl8, x, h / 2, z, 4, h, 4, '#4a3420'); add(GEO.sph2, x, h + 2, z, 12, 8, 12, K.roof); }
    else { add(GEO.cyl8, x, h / 2, z, 8, h, 8, K.stone); add(GEO.cone, x, h + 4, z, 10, 9, 10, K.roof); if (K.style === 'iron') gl(GEO.cyl8, x + 2, h + 3, z, 1.4, 5, 1.4, K.glow); }
    for (let k = 0; k < 3; k++) gl(GEO.box, x + Math.cos(a) * 4.1, 6 + k * 5, z + Math.sin(a) * 4.1, 0.2, 1.4, 0.9, K.glow, 0, -a, 0);
    col(x, z, 5);
  }
  // inside: houses, the keep, banners
  for (let i = 0; i < 18; i++) {
    const a = rng.range(0, TAU), rr = rng.range(16, R - 9); if (Math.abs(Math.atan2(Math.sin(a - gateA), Math.cos(a - gateA))) < 0.35) continue;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr, w = rng.range(5, 8), h = rng.range(5, 9);
    add(GEO.box, x, h / 2, z, w, h, w * 0.8, shade(K.stone, rng.range(0.8, 1.05)), 0, a, 0); add(GEO.cone4, x, h + 2, z, w * 1.15, 4, w * 0.95, K.roof, 0, a + Math.PI / 4, 0);
    gl(GEO.box, x + Math.cos(a) * 0.1, h * 0.55, z + Math.sin(a) * 0.1, 1, 1.2, w * 0.82, K.glow, 0, a, 0); col(x, z, w * 0.6);
  }
  const kh = K.style === 'veil' ? 95 : K.style === 'thorn' ? 70 : 60;
  if (K.style === 'thorn') { // a great living tree is their keep
    add(GEO.cyl8, 0, kh * 0.35, 0, 16, kh * 0.7, 16, '#4a3420'); add(GEO.sph2, 0, kh * 0.78, 0, 52, 28, 52, K.roof); add(GEO.sph2, 0, kh * 0.95, 0, 34, 18, 34, '#4a8a3a');
    for (let i = 0; i < 20; i++) { const a = rng.range(0, TAU), rr = rng.range(4, 22); gl(GEO.sph, Math.cos(a) * rr, kh * rng.range(0.6, 0.9), Math.sin(a) * rr, 1.1, 1.1, 1.1, K.glow); }
    col(0, 0, 9);
  } else if (K.style === 'veil') {
    add(GEO.cone4, 0, kh / 2, 0, 18, kh, 18, K.stone, 0, 0.4, 0); add(GEO.cone4, 7, kh * 0.32, 4, 9, kh * 0.64, 9, K.roof, 0.05, 0.1, 0); add(GEO.cone4, -6, kh * 0.28, -5, 8, kh * 0.56, 8, K.roof, -0.05, 0.7, 0);
    gl(GEO.ico, 0, kh + 4, 0, 6, 6, 6, K.glow); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; gl(GEO.ico, Math.cos(a) * 12, kh * 0.7 + Math.sin(i) * 6, Math.sin(a) * 12, 1.6, 1.6, 1.6, K.glow); }
    col(0, 0, 10);
  } else {
    add(GEO.box, 0, kh * 0.3, 0, 30, kh * 0.6, 24, K.stone); add(GEO.box, 0, kh * 0.62, 0, 32, 3, 26, shade(K.stone, 0.85));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { add(GEO.cyl8, sx * 15, kh * 0.45, sz * 12, 8, kh * 0.9, 8, K.stone); add(GEO.cone, sx * 15, kh * 0.9 + 6, sz * 12, 10, 12, 10, K.roof); }
    add(GEO.cyl8, 0, kh * 0.8, 0, 10, kh * 0.4, 10, K.stone); add(GEO.cone, 0, kh + 7, 0, 13, 16, 13, K.roof);
    for (let k = 0; k < 4; k++) for (let j = -2; j <= 2; j++) gl(GEO.box, j * 5, 8 + k * 7, -12.1, 1.2, 2.2, 0.2, K.glow);
    if (K.style === 'iron') for (let i = 0; i < 4; i++) { add(GEO.cyl8, -10 + i * 7, kh * 0.75, 10, 3, kh * 0.4, 3, '#2a2a2e'); gl(GEO.cyl8, -10 + i * 7, kh * 0.96, 10, 2.4, 1.2, 2.4, K.glow); }
    col(0, 0, 17);
  }
  // banners on the gate and the keep
  for (let i = 0; i < 6; i++) { const a = gateA + (i - 2.5) * 0.5, x = Math.cos(a) * (R - 2), z = Math.sin(a) * (R - 2); add(GEO.cyl8, x, 20, z, 0.4, 12, 0.4, '#2a2420'); add(GEO.box, x, 22, z, 0.2, 7, 3.2, i % 2 ? F.col : F.col2, 0, -a, 0); }
  add(GEO.cyl8, 0, kh + 14, 0, 0.6, 18, 0.6, '#2a2420'); add(GEO.box, 2.6, kh + 19, 0, 5, 3.4, 0.2, F.col);
  // braziers at the gate
  for (const s of [-1, 1]) { const a = gateA + s * 0.13, x = Math.cos(a) * (R + 6), z = Math.sin(a) * (R + 6); add(GEO.cyl8, x, 1.5, z, 1.6, 3, 1.6, '#3a3430'); gl(GEO.cone, x, 4, z, 1.6, 2.6, 1.6, K.glow); }
  const g = new THREE.Group();
  if (items.length) g.add(new THREE.Mesh(mergeItems(items), lmMat));
  if (glow.length) g.add(new THREE.Mesh(mergeItems(glow), lmGlowMat));
  d.R = R + 4; d.top = oy + kh + 20;
  return { group: g, cols, d, R: d.R };
}
// what lies at a kingdom depends on where you stand with its people
{
  const mi = megaInfo;
  megaInfo = function (lm) {
    if (!lm.kingdom) return mi(lm);
    const K = KINGDOM[lm.seat || lm.fid], F = FAC[lm.fid], key = 'L' + lm.key, rng = new RNG(WORLD_SEED + '|siege|' + key);
    const lord = (F.rank || 'Lord') + '-Commander of ' + K.n;
    return { key, x: lm.x, z: lm.z, biome: lm.biome, theme: 'crypt', kind: 'dungeon', name: 'Siege of ' + K.n, rooms: 24 + rng.int(0, 8), mega: true, kingdom: true, fid: lm.fid, seat: lm.seat || lm.fid, seed: rng.int(1, 1e9),
      bossFam: { id: 'dgboss', name: lord, plural: lord, shape: 'humanoid', abil: 'summoner', el: F.el, col: F.col2, acc: F.col, hp: 1.5, dmg: 1.2, spd: MSTAT.humanoid.spd, sc: 1.5, seed: rng.int(1, 1e9) } };
  };
  const mp = megaPack;
  megaPack = function (lm) { const p = mp(lm); if (lm.kingdom) { p.kingdom = lm.fid; p.seat = lm.seat || lm.fid; p.level = clamp(G.P.ch.level + 5, 5, 95); } return p; };
  const bd = buildDungeonWaves;
  buildDungeonWaves = function (pack) {
    const w = bd(pack); if (!pack.kingdom) return w;
    const fid = pack.kingdom, rng = new RNG(hashStr(pack.id + '|' + G.dgRoom));
    return w.map((l) => l.map((s) => {
      if (s.boss) { const c = soldierChar(fid, 300, s.level + 2, 'lord' + pack.id); c.dark = true; return { hero: c, level: s.level + 2, boss: true, named: pack.bossFam.name, k: s.k }; }
      if (rng.chance(0.2)) return s; // war-beasts kept in the kennels
      return { hero: soldierChar(fid, 100 + s.k + G.dgRoom * 13, s.level, 'gar' + pack.id + G.dgRoom), level: s.level, elite: s.elite, k: s.k, aff: s.aff };
    }));
  };
  const lp = lmPrompt;
  lmPrompt = function (lm) {
    if (!lm.kingdom) return lp(lm);
    const st = standing(lm.fid), K = KINGDOM[lm.seat || lm.fid];
    if (st === 'sworn' || st === 'friend') return 'Enter ' + K.n + ', seat of ' + FAC[lm.fid].n;
    if (st === 'enemy') return 'Storm ' + K.n + ' (' + megaInfo(lm).rooms + ' chambers of fortress)';
    return K.n + ' — the gates are shut to strangers';
  };
  const se = startEncounter;
  startEncounter = function (pack) {
    if (pack && pack.mega && pack.dg && pack.dg.kingdom && !pack.gateOk) {
      const st = standing(pack.dg.fid);
      if (st === 'sworn' || st === 'friend') { openCourt(pack.dg.fid, pack.dg.seat); return; }
      if (st === 'neutral') { toast('The gates of ' + KINGDOM[pack.dg.seat || pack.dg.fid].n + ' stay shut. Earn their friendship — or their hatred.'); G.graceT = 3; return; }
    }
    return se(pack);
  };
  const pd = onPackDefeated;
  onPackDefeated = function (pack) {
    pd(pack);
    if (pack && pack.kingdom) {
      const fid = pack.kingdom, e = ext(); addRep(fid, -25, true); if (e.fpow) e.fpow[fid] = Math.max(0, (e.fpow[fid] || 50) - 40);
      for (const r of FAC[fid].rivals) addRep(r, 15, true);
      const g = 800 + G.P.ch.level * 60; G.gold += g;
      setTimeout(() => banner(KINGDOM[fid].n + ' has fallen', 'Its treasury is yours: ' + g + ' gold. Its rivals sing your name.', 5600), 1200);
    }
  };
}
// the court: what a friendly kingdom offers
function openCourt(fid, seat) {
  const K = KINGDOM[seat || fid], F = FAC[fid];
  G.paused = true; G.dialog = { court: fid, seat: seat || fid, data: { name: K.n, id: 'court' } };
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  $('dialog').classList.remove('hidden'); $('dwho').textContent = K.n; $('dsub').textContent = 'Seat of ' + F.n;
  courtMenu(fid);
}
function courtMenu(fid, text) {
  const K = kView(G.dialog && G.dialog.seat || fid), F = FAC[fid], st = standing(fid), e = ext(), P = G.P;
  const greet = st === 'sworn' ? 'The guards at the gate strike their spears on the stones as you pass. One of their own has come home.' : 'The guards let you through with a nod. You are a friend of ' + F.short + ', and that is enough.';
  const o = [['Rest in the barracks (free, full heal)', 'krest'], ['Visit the royal quartermaster', 'kshop'], ['Seek an audience with ' + K.ruler, 'kaud'], ['Sit at the war council', 'kwar']];
  if (st === 'sworn' && typeof grantFactionArmor === 'function') o.push(['Collect your ' + F.short + ' armour from the armoury', 'karm']);
  o.push(['Leave ' + K.n, 'leave']);
  dlgText(text || greet + '\n\n' + K.d, o);
}
function courtClick(a) {
  const fid = G.dialog.court, K = kView(G.dialog.seat || fid), F = FAC[fid], P = G.P, e = ext(), st = standing(fid);
  if (a === 'krest') { P.hp = P.maxHp; P.mana = P.maxMana; P.stam = P.maxStam; for (const c of G.allies) if (c.kind === 'ally') c.hp = c.maxHp; saveGame(); return courtMenu(fid, 'You sleep behind the thickest walls in the land. For one night, nothing hunts you.'); }
  if (a === 'kshop') {
    const day = gameDay(), key = fid + '|qm|' + G.chapter + '|' + day, r = new RNG(hashStr(key)), disc = st === 'sworn' ? 0.6 : 0.8;
    e.qm = e.qm || {}; const Q = e.qm[fid] && e.qm[fid].key === key ? e.qm[fid] : (e.qm[fid] = { key, sold: [] }); // A9: stock is seeded per day, not per menu visit
    G.dialog.stock = [0, 1, 2].map((i) => { const it = genItem(r, P.ch.level + 1, i === 0 ? 'weapon' : randSlot(r), 3, P.ch.cls); return { it, cost: WP(itemValue(it) * 2 * disc, 'gear', it.q), sold: Q.sold.includes(i), i }; });
    return dlgText('“' + (st === 'sworn' ? 'For one of our own, the sworn price.' : 'Friends of the ' + F.short + ' pay less than strangers.') + '”', G.dialog.stock.filter((s) => !s.sold).map((s) => [s.it.name + ' — ' + s.cost + 'g', 'kbuy:' + s.i]).concat([['Potions, five for ' + WP(70, 'potion', 0, 5) + 'g', 'kpot'], ['Back', 'kback']]));
  }
  if (a.indexOf('kbuy:') === 0) { const s = G.dialog.stock[+a.slice(5)]; if (!s || s.sold) return courtClick('kshop'); if (G.gold < s.cost) return dlgText('“Come back with more coin.”', [['Back', 'kshop']]); G.gold -= s.cost; s.sold = true; { const Q = e.qm && e.qm[fid]; if (Q && !Q.sold.includes(s.i)) Q.sold.push(s.i); } giveItem(s.it, true); sfx('pick'); return dlgText('Bought ' + s.it.name + '.', [['More', 'kshop'], ['Back', 'kback']]); }
  if (a === 'kpot') { const c5 = WP(70, 'potion', 0, 5); if (G.gold < c5) return dlgText(c5 === 70 ? '“Seventy, friend.”' : '“' + c5 + ', friend.”', [['Back', 'kshop']]); G.gold -= c5; G.potions += 5; sfx('pick'); return dlgText('Five potions. You now carry ' + G.potions + '.', [['Back', 'kback']]); }
  if (a === 'kaud') {
    const k = 'aud' + fid + G.chapter; e.kaud = e.kaud || {};
    const lines = { crown: ['“The realm survives because people like you choose to hold it together.”', '“My crown is heavy. Today you made it a little lighter.”'], thorn: ['“The roots told me you were coming. They speak well of you.”', '“Every tree you saved remembers. So do I.”'], iron: ['“You are good steel. I can tell by the sound you make when you are struck.”', '“Brannoc does not praise lightly. Consider yourself praised.”'], veil: ['“I have seen a thousand futures. You are in more of them than most.”', '“The threads bend around you, little ember. Interesting.”'] }[fid];
    let text = K.ruler + ' receives you. ' + new RNG(hashStr(k)).pick(lines);
    if (!e.kaud[k]) { e.kaud[k] = true; const g = 150 + P.ch.level * 25; G.gold += g; addRep(fid, 5, true); const it = genItem(new RNG(hashStr(k + 'gift')), P.ch.level + 2, randSlot(new RNG(hashStr(k))), 4, P.ch.cls); giveItem(it, true); text += '\n\nA royal commission for this chapter: ' + g + ' gold and ' + it.name + '.'; saveGame(); }
    else text += '\n\n(You have already received this chapter’s commission.)';
    return dlgText(text, [['Back', 'kback'], ['Leave', 'leave']]);
  }
  if (a === 'kwar') {
    let h = 'Maps of the land cover the table. ';
    if (e.fpow) h += FACTIONS.map((f) => f.short + ' ' + Math.round(e.fpow[f.id] || 50)).join(' • ') + '. ';
    const rv = F.rivals[0];
    return dlgText(h + '\n\n“' + FAC[rv].n + ' gathers on our border. We march at once, with or without you.”', [['Ride to war against ' + FAC[rv].short, 'kgo:' + rv], ['Ride to war against ' + FAC[F.rivals[1]].short, 'kgo:' + F.rivals[1]], ['Back', 'kback']]);
  }
  if (a.indexOf('kgo:') === 0) {
    const rv = a.slice(4); closeDialog(); const pp = P.pos;
    startEncounter({ id: 'kw:' + fid + rv + Math.floor(G.time), enc: 'war', fid, fid2: rv, level: P.ch.level + 1, x: pp.x, z: pp.z, comp: [0], fam: G.chapterInfo.fams[0], nw: 4 + Math.floor(Math.random() * 5) });
    return;
  }
  if (a === 'karm') { grantFactionArmor(fid); return courtMenu(fid, 'The armourer fits you herself: ' + F.short + ' colours, sworn steel.'); }
  if (a === 'kback') return courtMenu(fid);
  closeDialog(); G.graceT = 3;
}
{
  const dc = dialogClick;
  dialogClick = function (ev) {
    if (G.dialog && G.dialog.court) { const t = ev.target.closest('[data-d]'); if (!t) return; return courtClick(t.dataset.d); }
    return dc(ev);
  };
}
// =============================== new horrors ===============================
// hidden from Object.keys so the chapter families of existing worlds stay the same
const MORE_STAT = {
  dragon: { hp: 2.4, dmg: 1.45, spd: 4.6, sc: 1.45 },
  kraken: { hp: 1.8, dmg: 1.1, spd: 3.1, sc: 1.25 },
  skeleton: { hp: 0.75, dmg: 1.0, spd: 4.6, sc: 1.0 },
  eyehand: { hp: 1.25, dmg: 1.15, spd: 4.0, sc: 1.2 },
  eyeball: { hp: 0.9, dmg: 0.9, spd: 3.7, sc: 1.0 },
};
for (const k in MORE_STAT) Object.defineProperty(MSTAT, k, { value: MORE_STAT[k], enumerable: false, writable: true, configurable: true });
Object.assign(ABILITIES, { dragon: ['ranged', 'charger', 'leaper'], kraken: ['summoner', 'ranged', 'charger'], skeleton: ['charger', 'ranged', 'summoner'], eyehand: ['leaper', 'charger', 'ranged'], eyeball: ['ranged', 'summoner', 'healer'] });
Object.assign(NAT_NAME, { dragon: list('Drake,Wyrm,Wyvern,Scaleborn'), kraken: list('Writher,Deepmaw,Tendril-Horror,Grasping One'), skeleton: list('Bonewalker,Grave-Guard,Rattler,Ossuary Knight'), eyehand: list('Watching Hand,Palm-Seer,Clutching Eye,Grasp'), eyeball: list('Gazer,Lidless One,Watcher,Floating Eye') });
{
  const add = { forest: ['eyeball', 'skeleton'], plains: ['skeleton', 'dragon'], desert: ['skeleton', 'dragon', 'eyehand'], tundra: ['dragon', 'skeleton'], swamp: ['kraken', 'eyeball'], ash: ['dragon', 'eyehand'], high: ['dragon', 'eyehand', 'eyeball'] };
  for (const k in add) if (NAT_SHAPES[k]) NAT_SHAPES[k] = NAT_SHAPES[k].concat(add[k]);
  for (const k of ['dragon', 'kraken', 'skeleton', 'eyehand', 'eyeball']) NEW_SHAPES[k] = 1;
  SUMMON_ROLE.skeleton = { n: 3, hp: 0.5, atk: 0.8, spd: 6, sc: 0.8, t: 'rattling bone soldiers that never tire' };
  SUMMON_ROLE.eyeball = { n: 2, hp: 0.6, atk: 0.9, spd: 5, sc: 0.6, t: 'floating eyes that stare foes into ruin' };
  SUMMON_BY_EL.shadow && SUMMON_BY_EL.shadow.push({ n: 'Bone Thrall', shape: 'skeleton' });
  SUMMON_BY_EL.void && SUMMON_BY_EL.void.push({ n: 'Lesser Gazer', shape: 'eyeball' });
  FORM_NAME.dragon = 'Elder Dragon';
  FORM_SHAPE.fire = 'dragon';
}
function bigEye(par, x, y, z, r, acc, kit, lidCol) { // a sclera with an iris and pupil that look toward -z
  const g = pivot(x, y, z); par.add(g);
  const P = Parts(kit); P.add('skin', GEO.sph2, 0, 0, 0, r * 2, r * 2, r * 2, '#e6dccb');
  if (lidCol) P.add('hide', GEO.sph2, 0, r * 0.35, 0.05 * r, r * 2.15, r * 1.3, r * 2.1, lidCol);
  g.add(P.into(new THREE.Group()));
  const iris = mkMesh(GEO.sph, acc, r * 1.05, r * 1.05, r * 0.3, 0, 0, -r * 0.92, null, acc); g.add(iris);
  g.add(mkMesh(GEO.sph, '#050505', r * 0.42, r * 0.42, r * 0.2, 0, 0, -r * 1.02));
  return g;
}
{
  const bn = buildNewMonster;
  buildNewMonster = function (fam, mul, rng) {
    const sh = fam.shape; if (!['dragon', 'kraken', 'skeleton', 'eyehand', 'eyeball'].includes(sh)) return bn(fam, mul, rng);
    const sc = fam.sc * (mul || 1), col = fam.col, acc = fam.acc, dark = shade(col, 0.6), light = shade(col, 1.25), mid = shade(col, 0.88);
    const mats = [], kit = newKit(mats), g = new THREE.Group(), body = new THREE.Group(); body.scale.set(sc, sc, sc); g.add(body);
    const sub = (x, y, z) => { const p = pivot(x, y, z); return p; };
    if (sh === 'dragon') {
      const T = Parts(kit);
      T.add('hide', GEO.sph2, 0, 1.6, 0.1, 1.5, 1.25, 2.6, col).add('hide', GEO.sph2, 0, 1.35, 0.2, 1.2, 0.9, 2.2, light);
      for (let i = 0; i < 7; i++) T.add('hide', GEO.cone4, 0, 2.25 - Math.abs(i - 3) * 0.05, -0.9 + i * 0.35, 0.18, 0.5, 0.3, dark, 0, 0, 0);
      body.add(T.into(new THREE.Group()));
      const neck = sub(0, 2.0, -1.1); body.add(neck); const N = Parts(kit);
      N.add('hide', GEO.cyl8, 0, 0.45, -0.35, 0.55, 1.3, 0.55, col, -0.7, 0, 0).add('hide', GEO.cyl8, 0, 1.0, -0.85, 0.45, 0.9, 0.45, mid, -0.3, 0, 0); neck.add(N.into(new THREE.Group()));
      const head = sub(0, 1.4, -1.15); neck.add(head); const HP = Parts(kit);
      HP.add('hide', GEO.box, 0, 0, -0.25, 0.6, 0.42, 0.95, col).add('hide', GEO.box, 0, -0.06, -0.85, 0.42, 0.3, 0.6, mid).add('hide', GEO.sph2, 0, 0.12, 0.05, 0.7, 0.55, 0.6, dark);
      for (const s of [-1, 1]) HP.add('metal', GEO.cone, s * 0.22, 0.45, 0.25, 0.12, 0.8, 0.12, '#d8d0b8', -0.9, 0, s * 0.3).add('metal', GEO.cone, s * 0.32, 0.25, 0.25, 0.08, 0.45, 0.08, '#d8d0b8', -1.2, 0, s * 0.6);
      head.add(HP.into(new THREE.Group()));
      for (const s of [-1, 1]) head.add(mkMesh(GEO.sph, acc, 0.12, 0.08, 0.08, s * 0.24, 0.12, -0.55, null, acc));
      const jaw = sub(0, -0.16, -0.35); head.add(jaw); const JP = Parts(kit); JP.add('hide', GEO.box, 0, -0.04, -0.45, 0.36, 0.12, 0.85, dark); for (let i = 0; i < 5; i++) JP.add('metal', GEO.cone3, (i - 2) * 0.07, 0.06, -0.78, 0.04, 0.12, 0.04, '#efe8d0'); jaw.add(JP.into(new THREE.Group()));
      const legs = [];
      for (const [x, z] of [[-0.7, -0.8], [0.7, -0.8], [-0.7, 0.9], [0.7, 0.9]]) { const l = sub(x, 1.25, z), LP = Parts(kit); LP.add('hide', GEO.cyl8, 0, -0.45, 0, 0.45, 0.95, 0.45, mid).add('hide', GEO.cyl8, 0, -1.0, -0.1, 0.32, 0.6, 0.32, dark).add('metal', GEO.cone3, 0, -1.3, -0.25, 0.12, 0.25, 0.12, '#d8d0b8', Math.PI / 2, 0, 0); l.add(LP.into(new THREE.Group())); body.add(l); legs.push(l); }
      const wL = sub(-0.6, 2.3, -0.2), wR = sub(0.6, 2.3, -0.2);
      for (const [w, s] of [[wL, -1], [wR, 1]]) { const WP = Parts(kit); WP.add('hide', GEO.cyl8, s * 1.3, 0.2, 0, 0.14, 2.6, 0.14, dark, 0, 0, Math.PI / 2 - s * 0.2); for (let i = 0; i < 4; i++) WP.add('hide', GEO.box, s * (0.6 + i * 0.55), -0.2 - i * 0.05, 0.6, 0.55, 0.04, 1.6 - i * 0.2, i % 2 ? acc : shade(col, 0.75), 0, 0, -s * 0.12); w.add(WP.into(new THREE.Group())); body.add(w); }
      const tail = []; let prev = body;
      for (let i = 0; i < 6; i++) { const t = sub(0, i ? 0 : 1.6, i ? 0.55 : 1.3), TP = Parts(kit), r = 0.5 - i * 0.07; TP.add('hide', GEO.sph2, 0, 0, 0.28, r, r * 0.9, 0.75, i % 2 ? col : mid); if (i === 5) TP.add('metal', GEO.cone4, 0, 0, 0.75, 0.3, 0.6, 0.1, acc, Math.PI / 2, 0, 0); t.add(TP.into(new THREE.Group())); prev.add(t); tail.push(t); prev = t; }
      return { g, body, bs: sc, parts: { head, jaw, neck, wL, wR, legs, tail }, mats, sc, h: 3.4 * sc, shape: 'dragon', fam };
    }
    if (sh === 'kraken') {
      const bob = sub(0, 0.4, 0); body.add(bob);
      const M = Parts(kit); M.add('hide', GEO.sph2, 0, 1.9, 0.25, 1.7, 2.3, 1.7, col).add('hide', GEO.sph2, 0, 1.0, 0, 1.9, 1.2, 1.9, mid).add('hide', GEO.sph2, 0, 2.9, 0.5, 1.1, 1.0, 1.1, light);
      for (let i = 0; i < 9; i++) { const a = i * 2.39, r = 0.82; M.add('hide', GEO.sph, Math.cos(a) * r * 0.9, 1.6 + (i % 3) * 0.45, Math.sin(a) * r * 0.9, 0.22, 0.22, 0.22, dark); }
      bob.add(M.into(new THREE.Group()));
      const head = sub(0, 1.4, -0.75); bob.add(head);
      bigEye(head, -0.32, 0.25, 0, 0.22, acc, kit, dark); bigEye(head, 0.32, 0.25, 0, 0.22, acc, kit, dark); bigEye(head, 0, 0.75, -0.05, 0.14, acc, kit, dark);
      const BK = Parts(kit); BK.add('metal', GEO.cone4, 0, -0.35, -0.1, 0.3, 0.4, 0.3, '#2a2420', Math.PI, 0, 0); head.add(BK.into(new THREE.Group()));
      const tents = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU + 0.2, chain = []; let prev = sub(Math.cos(a) * 0.8, 0.6, Math.sin(a) * 0.8); bob.add(prev); prev.rotation.y = -a + Math.PI / 2; chain.push(prev);
        for (let i = 0; i < 5; i++) { const sg = sub(0, 0, i ? 0.42 : 0.1), SP = Parts(kit), r = 0.28 - i * 0.04; SP.add('hide', GEO.sph2, 0, 0, 0.21, r * 1.3, r * 1.1, 0.5, i % 2 ? col : mid); if (i > 0) SP.add('skin', GEO.sph, 0, -r * 0.5, 0.2, r * 0.5, r * 0.3, r * 0.5, '#d8b0b8'); sg.add(SP.into(new THREE.Group())); prev.add(sg); chain.push(sg); prev = sg; }
        tents.push(chain);
      }
      return { g, body, bs: sc, bob, parts: { head, tents }, mats, sc, h: 3.6 * sc, shape: 'kraken', fam };
    }
    if (sh === 'skeleton') {
      const bone = '#d8d0b8', boneD = '#a89c84';
      const hip = sub(0, 1.0, 0); body.add(hip);
      const PP = Parts(kit); PP.add('hide', GEO.box, 0, 0, 0, 0.5, 0.18, 0.24, bone); hip.add(PP.into(new THREE.Group()));
      const spine = sub(0, 0.08, 0); hip.add(spine); const SP = Parts(kit);
      for (let i = 0; i < 4; i++) SP.add('hide', GEO.box, 0, 0.12 + i * 0.12, 0.05, 0.1, 0.08, 0.1, boneD);
      for (let i = 0; i < 5; i++) SP.add('hide', GEO.box, 0, 0.4 + i * 0.1, -0.02, 0.62 - Math.abs(i - 2) * 0.06, 0.04, 0.34, i % 2 ? bone : boneD);
      SP.add('hide', GEO.box, 0, 0.92, 0, 0.7, 0.07, 0.18, bone);
      if (fam.acc) SP.add('cloth', GEO.box, 0, 0.55, 0.12, 0.66, 0.6, 0.06, shade(col, 0.6));
      spine.add(SP.into(new THREE.Group()));
      const head = sub(0, 1.12, 0); spine.add(head); const HP = Parts(kit);
      HP.add('hide', GEO.sph2, 0, 0.1, 0, 0.38, 0.4, 0.42, bone).add('hide', GEO.box, 0, -0.08, -0.12, 0.26, 0.12, 0.2, boneD);
      head.add(HP.into(new THREE.Group()));
      for (const s of [-1, 1]) { head.add(mkMesh(GEO.sph, '#101010', 0.11, 0.1, 0.06, s * 0.08, 0.12, -0.18)); head.add(mkMesh(GEO.sph, acc, 0.05, 0.05, 0.04, s * 0.08, 0.12, -0.2, null, acc)); }
      const jaw = sub(0, -0.08, -0.06); head.add(jaw); const JP = Parts(kit); JP.add('hide', GEO.box, 0, -0.04, -0.08, 0.24, 0.05, 0.18, bone); jaw.add(JP.into(new THREE.Group()));
      if (new RNG(fam.seed).chance(0.5)) { const hel = Parts(kit); hel.add('metal', GEO.sph2, 0, 0.2, 0.02, 0.44, 0.3, 0.46, '#5a5a62'); head.add(hel.into(new THREE.Group())); }
      const arm = (s) => { const sh2 = sub(s * 0.36, 0.88, 0); spine.add(sh2); const A = Parts(kit); A.add('hide', GEO.cyl8, 0, -0.22, 0, 0.06, 0.44, 0.06, bone); sh2.add(A.into(new THREE.Group())); const el = sub(0, -0.45, 0); sh2.add(el); const B = Parts(kit); B.add('hide', GEO.cyl8, 0, -0.2, 0, 0.05, 0.4, 0.05, boneD).add('hide', GEO.box, 0, -0.44, 0, 0.1, 0.1, 0.06, bone); el.add(B.into(new THREE.Group())); return [sh2, el]; };
      const [aL, eL] = arm(-1), [aR, eR] = arm(1);
      const W = Parts(kit); W.add('metal', GEO.box, 0, -0.5, -0.5, 0.05, 0.08, 0.95, '#8a8478').add('metal', GEO.box, 0, -0.5, 0.0, 0.2, 0.06, 0.06, '#5a4a3a'); eR.add(W.into(new THREE.Group()));
      const leg = (s) => { const l = sub(s * 0.14, -0.05, 0); hip.add(l); const L = Parts(kit); L.add('hide', GEO.cyl8, 0, -0.22, 0, 0.07, 0.45, 0.07, bone); l.add(L.into(new THREE.Group())); const k = sub(0, -0.46, 0); l.add(k); const K = Parts(kit); K.add('hide', GEO.cyl8, 0, -0.2, 0, 0.06, 0.42, 0.06, boneD).add('hide', GEO.box, 0, -0.44, -0.06, 0.1, 0.05, 0.22, bone); k.add(K.into(new THREE.Group())); return l; };
      const legs = [leg(-1), leg(1)];
      return { g, body, bs: sc, parts: { head, jaw, spine, aL, aR, eL, eR, legs }, mats, sc, h: 2.3 * sc, shape: 'skeleton', fam };
    }
    if (sh === 'eyehand') {
      const bob = sub(0, 1.6, 0); body.add(bob);
      const palm = sub(0, 0.6, 0); bob.add(palm);
      const PP = Parts(kit); PP.add('skin', GEO.sph2, 0, 0, 0, 1.5, 1.7, 0.6, col).add('skin', GEO.sph2, 0, -0.9, 0.05, 0.9, 1.0, 0.5, mid);
      for (let i = 0; i < 6; i++) PP.add('skin', GEO.cyl8, (i - 2.5) * 0.12, -1.6 - i % 2 * 0.2, 0.1, 0.07, 0.8, 0.07, i % 2 ? dark : '#7a5a6a', 0.2, 0, (i - 2.5) * 0.12);
      palm.add(PP.into(new THREE.Group()));
      bigEye(palm, 0, 0.05, -0.18, 0.42, acc, kit, shade(col, 0.7));
      const fingers = [];
      const fdef = [[-0.62, 0.55, 0.9], [-0.22, 0.85, 1.05], [0.2, 0.88, 1.1], [0.58, 0.62, 0.95]];
      for (const [x, y, L] of fdef) {
        const f = sub(x, y, 0), F1 = Parts(kit); F1.add('skin', GEO.cyl8, 0, L * 0.25, 0, 0.2, L * 0.5, 0.2, col).add('skin', GEO.sph, 0, L * 0.5, 0, 0.21, 0.21, 0.21, mid); f.add(F1.into(new THREE.Group())); palm.add(f);
        const f2 = sub(0, L * 0.5, 0), F2 = Parts(kit); F2.add('skin', GEO.cyl8, 0, L * 0.22, 0, 0.17, L * 0.44, 0.17, col).add('metal', GEO.cone, 0, L * 0.5, -0.03, 0.12, 0.22, 0.1, '#2a2020'); f2.add(F2.into(new THREE.Group())); f.add(f2);
        fingers.push([f, f2]);
      }
      const th = sub(-0.72, -0.3, -0.05), T = Parts(kit); T.add('skin', GEO.cyl8, -0.25, 0.2, 0, 0.22, 0.65, 0.22, col, 0, 0, 0.9).add('metal', GEO.cone, -0.55, 0.42, 0, 0.12, 0.22, 0.1, '#2a2020', 0, 0, 0.9); th.add(T.into(new THREE.Group())); palm.add(th);
      return { g, body, bs: sc, bob, parts: { palm, fingers, thumb: th, head: palm }, mats, sc, h: 3.6 * sc, shape: 'eyehand', fam };
    }
    // eyeball
    const bob = sub(0, 1.7, 0); body.add(bob);
    const eye = bigEye(bob, 0, 0, 0, 0.75, acc, kit, null);
    const lid = sub(0, 0, 0); bob.add(lid); const LP = Parts(kit); LP.add('hide', GEO.sph2, 0, 0.32, 0.12, 1.62, 1.0, 1.6, dark).add('hide', GEO.sph2, 0, -0.42, 0.18, 1.55, 0.7, 1.5, dark); lid.add(LP.into(new THREE.Group()));
    const veins = Parts(kit); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; veins.add('hide', GEO.box, Math.cos(a) * 0.55, Math.sin(a) * 0.55, -0.46, 0.04, 0.3, 0.02, '#a02a2a', 0, 0, a); } eye.add(veins.into(new THREE.Group()));
    const orbit = sub(0, 0, 0); bob.add(orbit);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; bigEye(orbit, Math.cos(a) * 1.25, Math.sin(a * 2) * 0.25, Math.sin(a) * 1.25, 0.14, acc, kit, dark); }
    const tents = [];
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, chain = []; let prev = sub(Math.cos(a) * 0.35, -0.6, Math.sin(a) * 0.35 + 0.1); bob.add(prev); chain.push(prev); for (let i = 0; i < 4; i++) { const sg = sub(0, -0.28, 0), SP = Parts(kit); SP.add('hide', GEO.cyl8, 0, -0.14, 0, 0.12 - i * 0.02, 0.32, 0.12 - i * 0.02, i % 2 ? col : dark); sg.add(SP.into(new THREE.Group())); prev.add(sg); chain.push(sg); prev = sg; } tents.push(chain); }
    return { g, body, bs: sc, bob, parts: { head: eye, eye, lid, orbit, tents }, mats, sc, h: 2.6 * sc, shape: 'eyeball', fam };
  };
}
function animMore(m, t, mv, dt) {
  const P = m.parts, a = m.atk > 0 ? m.atk : 0, f = m.fol > 0 ? 1 - m.fol : -1, burst = f >= 0 ? Math.sin(clamp(f / 0.35, 0, 1) * Math.PI) : 0;
  stepPhase(m, dt);
  if (m.shape === 'dragon') {
    P.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 7 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.5 * mv; });
    const flap = Math.sin(t * (2 + a * 8)) * (0.25 + a * 0.5 + burst * 0.4);
    P.wL.rotation.z = 0.25 + flap; P.wR.rotation.z = -0.25 - flap;
    P.neck.rotation.x = -0.25 * a + 0.6 * burst + Math.sin(t * 1.3) * 0.05; P.jaw.rotation.x = 0.1 + 0.5 * Math.max(a, burst);
    P.head.rotation.x = -0.15 * a + 0.2 * burst;
    P.tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 2 - i * 0.6) * 0.18; s.rotation.x = 0.06 + burst * 0.1; });
    m.body.position.y = Math.abs(Math.sin(t * 7)) * 0.06 * mv;
  } else if (m.shape === 'kraken') {
    m.bob.position.y = 0.4 + Math.sin(t * 1.6) * 0.12 + a * 0.3;
    P.tents.forEach((c, k) => c.forEach((s, i) => { if (!i) { s.rotation.x = 0.35 + (k < 3 ? -a * 1.2 + burst * 1.4 : 0); return; } s.rotation.x = Math.sin(t * 2.4 + k + i * 0.7) * 0.32 + 0.1; s.rotation.y = Math.cos(t * 1.9 + k * 1.3 + i) * 0.25; }));
    P.head.rotation.y = Math.sin(t * 0.7) * 0.2;
  } else if (m.shape === 'skeleton') {
    const s = Math.sin(t * 8) * 0.6 * mv;
    P.legs[0].rotation.x = s; P.legs[1].rotation.x = -s;
    P.aL.rotation.x = -s * 0.7; P.aR.rotation.x = -0.4 - a * 1.8 + burst * 2.6; P.eR.rotation.x = -0.3 - a * 0.6;
    P.jaw.rotation.x = 0.1 + Math.abs(Math.sin(t * (a > 0 ? 20 : 3))) * 0.25;
    P.spine.rotation.y = Math.sin(t * 4) * 0.05 * mv + burst * 0.5; P.head.rotation.z = Math.sin(t * 1.1) * 0.06;
  } else if (m.shape === 'eyehand') {
    m.bob.position.y = 1.6 + Math.sin(t * 1.8) * 0.2 + a * 0.6 - burst * 1.0; m.bob.position.z = -burst * 0.8;
    const curl = 0.15 + a * 1.1 - burst * 0.6 + Math.sin(t * 1.4) * 0.08;
    P.fingers.forEach(([f1, f2], i) => { f1.rotation.x = -curl * (0.8 + i * 0.05) + Math.sin(t * 3 + i) * 0.06; f2.rotation.x = -curl * 1.1; });
    P.thumb.rotation.z = -0.2 - curl * 0.5; P.palm.rotation.x = 0.1 * mv - a * 0.25 + burst * 0.6;
  } else if (m.shape === 'eyeball') {
    m.bob.position.y = 1.7 + Math.sin(t * 1.5) * 0.22 + a * 0.3; m.bob.position.z = -burst * 0.7;
    P.orbit.rotation.y += dt * (0.8 + a * 3); P.lid.scale.y = 1 - a * 0.25 + burst * 0.2; P.eye.scale.setScalar(1 + burst * 0.15);
    P.tents.forEach((c, k) => c.forEach((s, i) => { if (i) { s.rotation.x = Math.sin(t * 2 + k + i) * 0.35; s.rotation.z = Math.cos(t * 1.7 + k * 1.1 + i) * 0.3; } }));
  }
}
{
  const am = animateModel;
  animateModel = function (m, t, mv, dt) {
    if (m && (m.shape === 'dragon' || m.shape === 'kraken' || m.shape === 'skeleton' || m.shape === 'eyehand' || m.shape === 'eyeball')) { try { animMore(m, t, mv || 0, dt || 0.016); } catch (e) {} return; }
    return am(m, t, mv, dt);
  };
}

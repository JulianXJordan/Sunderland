// ---------- the coliseum, victory showcase, potions for the party, quieter battle chatter ----------
const COLO = [
  { n: 'Beginner Bracket', waves: 4, fee: 40, lv: 0, gold: 150, mul: 1, sz: [2, 3] },
  { n: 'Veteran Bracket', waves: 8, fee: 120, lv: 2, gold: 500, mul: 1.6, sz: [2, 4] },
  { n: 'Ultimate Bracket', waves: 20, fee: 400, lv: 4, gold: 2200, mul: 3, sz: [3, 5] },
];
const TEAM_A = list('Ashen,Iron,Grinning,Crimson,Hollow,Gilded,Broken,Sable,Howling,Last,Bleeding,Silent,Ninth,Rusted,Pale,Wild');
const TEAM_B = list('Hounds,Oaths,Jackals,Lanterns,Crowns,Ravens,Fangs,Saints,Chains,Widows,Wolves,Blades,Vultures,Thorns,Pilgrims,Kings');
const TEAM_COL = [['#c8642a', '#2a1a14'], ['#5a8ad0', '#141a2a'], ['#b04848', '#2a1010'], ['#d8b04a', '#3a2a10'], ['#6aa060', '#14241a'], ['#a070d0', '#1c1428'], ['#d0d0d0', '#262626'], ['#40a8a0', '#0e2422']];
const COLO_SKILLS = [ // first-clear rewards: one unique skill per bracket
  { shape: 'blessing', el: 'radiant', name: 'Roar of the Crowd', power: 1.4, mods: ['wide', 'swift'] },
  { shape: 'transform', el: 'blood', name: 'Gladiator’s Fury', power: 1.5, mods: ['wide'] },
  { shape: 'flight', el: 'storm', name: 'Champion’s Ascension', power: 3.6, mods: ['wide', 'expose', 'stun'] },
];
NPC_LOOK.arenamaster = { cloth: '#7a2a1a', cape: '#2a1a12', armor: true, tag: 'Coliseum Master', col: '#ff9a5a', tabard: '#c8642a', weapon: 'spear' };
GREET.arenamaster = ['Blood, sand and coin. The crowd wants all three — which will you give them?', 'Every champion started as somebody’s warm-up. Sign the ledger.'];
function coloRec() { const e = ext(); e.colo = e.colo || { best: [0, 0, 0], won: [false, false, false], runs: 0 }; return e.colo; }
function arenaMaster(t) {
  const rng = new RNG(WORLD_SEED + '|colo|' + t.key), race = rng.pick(RACES);
  return { id: 'colo:' + t.key, name: genName(rng, race.style), raceId: race.id, clsId: null, role: 'arenamaster', greet: rng.pick(GREET.arenamaster), seed: WORLD_SEED + '|k|colo' + t.key, persona: 'proud' };
}
function coloTeam(seed, k) {
  const r = new RNG(seed + '|team|' + k), c = TEAM_COL[r.int(0, TEAM_COL.length - 1)], id = 'cteam' + (hashStr(seed + k) >>> 0) % 100000;
  const name = 'The ' + r.pick(TEAM_A) + ' ' + r.pick(TEAM_B);
  FAC[id] = { id, n: name, short: name.replace('The ', ''), col: c[0], col2: c[1], rank: name.split(' ').pop().replace(/s$/, ''), rivals: [], el: r.pick(Object.keys(EL)) };
  return id;
}
function coloHero(fid, i, level, seed, champ) {
  const rng = new RNG(seed + '|ch|' + i), race = rng.pick(RACES), cls = rng.pick(CLASSES);
  const ch = { name: champ ? 'Grand Champion ' + genName(rng, race.style).split(' ')[0] : genName(rng, race.style).split(' ')[0], race, cls, level, xp: 0, weapon: null, fid, dark: !!champ };
  ch.kit = genKit(seed + '|ck|' + i, race, cls);
  if (champ) { // the champion carries the arena's own arts
    const extra = COLO_SKILLS.map((s, j) => Object.assign({ id: 'cb' + j, base: s.name, tier: 1, slot: 4, cd: SHAPES[s.shape].cd * 1.4, cost: 0, res: 'mana', seed: 77 + j }, s, { mods: s.mods.slice() }));
    ch.kit = ch.kit.slice(0, 3).concat(extra.slice(1));
  }
  return ch;
}
function coloWaves(pack) {
  const B = COLO[pack.colo], lv = pack.level, seed = pack.id, waves = [];
  pack.teams = [];
  for (let w = 0; w < B.waves; w++) {
    const last = w === B.waves - 1, fid = coloTeam(seed, w), r = new RNG(seed + '|w|' + w);
    const n = last && pack.colo === 2 ? 3 : r.int(B.sz[0], B.sz[1]) + (w >= B.waves * 0.6 ? 1 : 0), wl = lv + Math.floor(w * (pack.colo === 2 ? 0.35 : 0.25));
    const list0 = [];
    if (last && pack.colo === 2) list0.push({ hero: coloHero(fid, 99, wl + 3, seed, true), level: wl + 3, boss: true, champ: true, k: 0, named: null });
    for (let i = 0; i < n; i++) list0.push({ hero: coloHero(fid, i, wl, seed + w), level: wl, elite: i === 0 || r.chance(0.2 + w * 0.02), k: i + 1, aff: null });
    pack.teams.push(FAC[fid].n);
    waves.push(list0);
  }
  return waves;
}
{
  const bw = buildSpecialWaves;
  buildSpecialWaves = function (pack) { return pack.enc === 'colo' ? coloWaves(pack) : bw(pack); };
  const sb = specialBanner;
  specialBanner = function (pack) { return pack.enc === 'colo' ? ['The Coliseum', COLO[pack.colo].n + ' — ' + COLO[pack.colo].waves + ' rounds. The crowd is on its feet.'] : sb(pack); };
  const ao = arenaOpts;
  arenaOpts = function (pack) { return pack && pack.enc === 'colo' ? { R: 30, bare: true, colo: true } : ao(pack); };
  const sd = onSpecialDefeated;
  onSpecialDefeated = function (pack) { if (pack.enc === 'colo') coloWon(pack); else sd(pack); };
}
function coloStart(bi) {
  const B = COLO[bi], P = G.P, rec = coloRec();
  if (G.gold < B.fee) return false;
  G.gold -= B.fee; rec.runs++;
  closeDialog();
  startEncounter({ id: 'colo|' + bi + '|' + rec.runs + '|' + G.seed, enc: 'colo', colo: bi, kind: 'colo', level: clamp(P.ch.level + B.lv, 1, 99), x: P.pos.x, z: P.pos.z, theme: 'desert', comp: [0], fam: G.chapterInfo.fams[0], nw: B.waves });
  return true;
}
function coloWon(pack) {
  const B = COLO[pack.colo], rec = coloRec(), first = !rec.won[pack.colo], ch = G.P.ch;
  rec.won[pack.colo] = true; rec.best[pack.colo] = B.waves;
  const gold = Math.round(B.gold * (1 + ch.level * 0.06)); G.gold += gold;
  const rng = new RNG(Date.now() & 0xfffffff);
  for (let i = 0; i < pack.colo + 1; i++) { const it = genItem(rng, pack.level + 2, randSlot(rng), 3 + pack.colo, ch.cls); toast('Prize: ' + it.name); giveItem(it, true); }
  banner(pack.colo === 2 ? 'Grand Champion of the Coliseum' : B.n + ' won', 'The crowd throws ' + gold + ' gold onto the sand', 4800);
  if (first) {
    const s = COLO_SKILLS[pack.colo], sk = Object.assign({ id: 'colo' + pack.colo, base: s.name, tier: 1, slot: 4, special: true, src: 'the Coliseum', seed: 9100 + pack.colo, res: ch.cls.arch && ARCH[ch.cls.arch].res === 'mana' ? 'mana' : 'stam' }, s, { mods: s.mods.slice() });
    sk.cd = +(SHAPES[s.shape].cd * 0.9).toFixed(1); sk.cost = Math.round(8 + sk.cd * 1.2);
    setTimeout(() => offerSkill(sk, 'Coliseum prize — ' + B.n), 900);
  }
}
function coloMenu(npc, opts) {
  if (npc.data.role !== 'arenamaster') return;
  const rec = coloRec();
  COLO.forEach((B, i) => {
    const locked = i > 0 && !rec.won[i - 1];
    if (!locked) opts.push([B.n + ': ' + B.waves + ' rounds' + (i === 2 ? ' and the Grand Champion' : '') + ' — entry ' + B.fee + 'g' + (rec.won[i] ? ' (won)' : ' — prize: ' + COLO_SKILLS[i].name), 'colo:' + i]);
  });
  if (!rec.won[0]) opts.push(['Ask about the brackets', 'colohelp']);
}
function coloClick(a, npc) {
  if (npc.data.role !== 'arenamaster') return false;
  if (a === 'colohelp') { dlgText('“Three brackets. Beginners fight four teams. Veterans fight eight. The Ultimate is twenty teams back to back, and then the Grand Champion. Win a bracket and the next opens — and the first time you win each, I teach you something the crowd paid to see. Your party fights with you; lose, and you only lose your entry.”', [['Back', 'back'], ['Leave', 'leave']]); return true; }
  if (a.indexOf('colo:') === 0) {
    const i = +a.slice(5), B = COLO[i];
    if (G.gold < B.fee) { dlgText('“The ' + B.n + ' costs ' + B.fee + ' gold to enter. The sand is not free.”', [['Back', 'back']]); return true; }
    coloStart(i); return true;
  }
  return false;
}
{
  const sm = shopMenu; shopMenu = function (npc, opts) { coloMenu(npc, opts); return sm(npc, opts); };
  const sc = shopClick; shopClick = function (a, npc) { return coloClick(a, npc) || sc(a, npc); };
  const pe = putEnvoys;
  putEnvoys = function (put, t, n, angs, rr) { pe(put, t, n, angs, rr); put(arenaMaster(t), angs[0] + 2.2, rr + (n >= 2 ? 4 : 1.5)); };
}
// between rounds the crowd's favour patches the party up
{
  const sw = spawnWave;
  spawnWave = function () {
    const pack = G.encPack;
    if (pack && pack.enc === 'colo' && G.waveI > 0) {
      for (const f of [G.P].concat(G.allies)) { if (f.dead) continue; if (f.down && f.kind === 'ally') { f.down = false; f.hp = 0; f.m.g.rotation.z = 0; if (f.bar) f.bar.visible = true; } f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.3); if (f.mana !== undefined) f.mana = Math.min(f.maxMana || f.mana, f.mana + (f.maxMana || 0) * 0.3); }
      G.P.stam = G.P.maxStam;
      fxText(G.P, 'THE CROWD ROARS', '#ffe08a', true);
    }
    sw();
    if (pack && pack.enc === 'colo') {
      const champ = G.enemies.find((e) => e.champ || (e.boss && !e.dead));
      banner(champ && G.waveI === G.waves.length - 1 ? 'The Grand Champion' : 'Round ' + (G.waveI + 1) + ' of ' + G.waves.length, pack.teams[G.waveI] + ' take the sand', 2400);
      if (champ) { champ.champ = true; champ.maxHp *= 3.2; champ.hp = champ.maxHp; champ.atk *= 1.25; champ.mesh.scale.setScalar(1.9); champ.h *= 1.9; champ.r *= 1.6; }
      coloRec().best[pack.colo] = Math.max(coloRec().best[pack.colo], G.waveI);
    }
  };
  const df = defeat;
  defeat = function () {
    const colo = G.encPack && G.encPack.enc === 'colo', g = G.gold;
    df();
    if (colo) { G.gold = g; $('gotx').textContent = 'The crowd groans as you are dragged off the sand after round ' + (G.waveI) + ' of ' + G.waves.length + '. You keep your gold; only the entry fee is lost.'; }
  };
}
function tickColo() {
  const pack = G.encPack; if (!pack || pack.enc !== 'colo') return;
  const ch = G.enemies.find((e) => e.champ && !e.dead);
  if (ch) bossBar(ch);
}
function dressColoArena(g, R, H) { // tiered stone stands, pillars and braziers around open sand
  const items = [], stone = [0.42, 0.38, 0.33];
  for (let tier = 0; tier < 4; tier++) {
    const rr = R + 2 + tier * 3.2, hh = 2.4 + tier * 2.6, n = 48 + tier * 6;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * rr, z = Math.sin(a) * rr, k = 0.85 + ((i * 7 + tier) % 5) * 0.04; items.push({ geo: GEO.box, m: mat(x, H(x, z) + hh / 2 - 0.5, z, 3.4, hh, (TAU * rr / n) * 1.08, 0, -a, 0), c: [stone[0] * k, stone[1] * k, stone[2] * k] }); }
  }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, x = Math.cos(a) * (R + 1), z = Math.sin(a) * (R + 1); items.push({ geo: GEO.cyl8 || GEO.box, m: mat(x, H(x, z) + 4, z, 1.1, 8, 1.1, 0, 0, 0), c: [0.55, 0.5, 0.44] }); items.push({ geo: GEO.box, m: mat(x, H(x, z) + 8.3, z, 1.6, 0.6, 1.6, 0, a, 0), c: [0.5, 0.45, 0.4] }); }
  g.add(propMesh(items));
  for (let i = 0; i < 8; i++) { // banners
    const a = (i / 8) * TAU + 0.2, c = TEAM_COL[i % TEAM_COL.length][0], x = Math.cos(a) * (R + 1.6), z = Math.sin(a) * (R + 1.6);
    const b = new THREE.Mesh(GEO.box, new THREE.MeshLambertMaterial({ color: hexInt(c) })); b.scale.set(0.1, 4, 1.8); b.position.set(x, H(x, z) + 5.5, z); b.rotation.y = -a; g.add(b);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.6, R - 0.2, 72), new THREE.MeshBasicMaterial({ color: 0xc8642a, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; g.add(ring);
}
{
  const ba = buildArena;
  buildArena = function (bk, seed, opt) { const A = ba(bk, seed, opt); if (opt && opt.colo) dressColoArena(A.group, A.r || opt.R, A.h); return A; };
}
// ----- victory showcase: the camera swings round and the party celebrates -----
const DANCES = ['hop', 'spin', 'cheer', 'flex', 'bow', 'sway'];
{
  const vi = victory;
  victory = function () {
    const was = G.state; vi(); if (was !== 'combat' || G.state !== 'victory') return;
    for (const d of G.drops || []) { collectDrop(d, true); removeDrop(d); } G.drops = [];
    startShowcase(G.midRoom ? 3.2 : 5.5);
  };
}
function startShowcase(dur) {
  const P = G.P, sc = { t: 0, dur, list: [], hero: null };
  try {
    const hm = buildHumanoid(heroOpts(P.ch)); hm.g.position.set(P.pos.x, P.pos.y, P.pos.z); hm.g.rotation.y = P.yaw + Math.PI; G.combatGroup.add(hm.g); sc.hero = hm;
    sc.list.push({ m: hm, d: DANCES[Math.floor(Math.random() * DANCES.length)], ph: Math.random() * 6, e: null });
  } catch (e) { sc.hero = null; }
  for (const a of G.allies) if (!a.dead && a.m) { if (a.down) { a.down = false; a.hp = Math.max(a.hp, 1); a.m.g.rotation.z = 0; } sc.list.push({ m: a.m, d: DANCES[Math.floor(Math.random() * DANCES.length)], ph: Math.random() * 6, e: a }); }
  let cx = 0, cz = 0; for (const s of sc.list) { const p = s.e ? s.e.pos : P.pos; cx += p.x; cz += p.z; }
  sc.cx = cx / sc.list.length; sc.cz = cz / sc.list.length; sc.a0 = P.yaw + Math.PI * 0.75;
  for (const s of sc.list) if (s.e) { s.e.yaw = Math.atan2(-(Math.cos(sc.a0) * 0.3), 1) + sc.a0; }
  if (G.vm) G.vm.visible = false;
  try { $('crosshair') && $('crosshair').classList.add('hidden'); } catch (e) {}
  G.showcase = sc; G.lootT = 999;
}
function endShowcase() {
  const sc = G.showcase; if (!sc) return;
  if (sc.hero) G.combatGroup.remove(sc.hero.g);
  G.showcase = null;
  if (G.vm) G.vm.visible = true;
  try { $('crosshair') && $('crosshair').classList.remove('hidden'); } catch (e) {}
}
function danceModel(s, t) {
  const m = s.m, P = m.parts || {}, tt = t * 6 + s.ph;
  if (!m.g) return;
  const set = (o, x, y, z) => { if (o && o.rotation) o.rotation.set(x, y, z); };
  switch (s.d) {
    case 'hop': m.g.position.y += Math.abs(Math.sin(tt)) * 0.7; set(P.armL, -2.6, 0, 0.3); set(P.armR, -2.6, 0, -0.3); break;
    case 'spin': if (m.body) m.body.rotation.y = t * 7; m.g.position.y += Math.abs(Math.sin(tt * 0.5)) * 0.3; set(P.armL, 0, 0, 1.4); set(P.armR, 0, 0, -1.4); break;
    case 'cheer': set(P.armR, -2.9 + Math.sin(tt) * 0.3, 0, -0.2); set(P.armL, -0.3 + Math.sin(tt + 1) * 0.3, 0, 0.2); m.g.position.y += Math.max(0, Math.sin(tt)) * 0.25; break;
    case 'flex': set(P.armL, -1.4, 0, 1.3 + Math.sin(tt) * 0.15); set(P.armR, -1.4, 0, -1.3 - Math.sin(tt) * 0.15); if (m.upper) m.upper.rotation.x = -0.15; break;
    case 'bow': if (m.upper) m.upper.rotation.x = 0.35 + Math.max(0, Math.sin(tt * 0.4)) * 0.5; set(P.armR, -0.4, 0, -0.9); break;
    default: if (m.upper) m.upper.rotation.z = Math.sin(tt * 0.6) * 0.25; m.g.position.y += Math.abs(Math.sin(tt * 0.6)) * 0.15; set(P.armL, -0.5 + Math.sin(tt * 0.6), 0, 0.6); set(P.armR, -0.5 - Math.sin(tt * 0.6), 0, -0.6);
  }
  if (!m.rig && m.g) { m.g.position.y += Math.abs(Math.sin(tt)) * 0.5; m.g.rotation.y += Math.sin(tt * 0.5) * 0.02; }
}
function tickShowcase(dt) {
  const sc = G.showcase; if (!sc) return;
  if (G.state !== 'victory') { endShowcase(); return; }
  sc.t += dt;
  if (sc.hero) { animateModel(sc.hero, G.time, 0, dt); sc.hero.g.position.y = G.P.pos.y; }
  for (const s of sc.list) { if (s.e && s.e.dead) continue; danceModel(s, sc.t); }
  G.lootT = sc.t >= sc.dur ? 0.0001 : 999;
  if (sc.t >= sc.dur) endShowcase();
}
{
  const uc = updateCamera;
  updateCamera = function (dt) {
    uc(dt);
    const sc = G.showcase; if (!sc || sc.form) return;
    const k = Math.min(1, sc.t / 0.8), a = sc.a0 + sc.t * 0.32, r = 8.5 + sc.list.length * 0.6, c = G.camera;
    const tx = sc.cx + Math.cos(a) * r, tz = sc.cz + Math.sin(a) * r, ty = groundY(sc.cx, sc.cz) + 3.2;
    c.position.set(lerp(c.position.x, tx, k), lerp(c.position.y, ty, k), lerp(c.position.z, tz, k));
    if (c.lookAt) c.lookAt(sc.cx, groundY(sc.cx, sc.cz) + 1.3, sc.cz);
  };
  const sy = syncEnt;
  syncEnt = function (e, dt) { sy(e, dt); if (G.showcase && e.team === 'p' && !e.dead) { const s = G.showcase.list.find((q) => q.e === e); if (s) { e.mesh.rotation.y = Math.atan2(G.camera.position.x - e.pos.x, G.camera.position.z - e.pos.z); danceModel(s, G.showcase.t); } } };
  const la = leaveArena;
  leaveArena = function () { endShowcase(); la(); };
  const uc2 = updateCombat;
  updateCombat = function (dt) { uc2(dt); tickShowcase(dt); tickColo(); tickPotBtn(); };
}
// ----- a potion for a teammate -----
function allyPotionTarget() {
  let best = null, bk = 1;
  for (const a of G.allies) { if (a.kind !== 'ally' || a.dead) continue; const k = a.down ? -1 : a.hp / a.maxHp; if (k < bk) { bk = k; best = a; } }
  return bk < 0.98 ? best : null;
}
function useAllyPotion() {
  if (!G.inArena || G.state !== 'combat' || G.potions <= 0 || (G.potCd || 0) > 0) return;
  const a = allyPotionTarget(); if (!a) { toast('Your party is unhurt.'); return; }
  G.potions--; G.potCd = 1.2;
  if (a.down) { a.down = false; a.hp = a.maxHp * 0.35; if (a.m && a.m.g) a.m.g.rotation.z = 0; if (a.bar) a.bar.visible = true; fxText(a, 'REVIVED', '#7ff0a0', true); }
  else heal(a, a.maxHp * 0.45);
  fxSprite({ x: a.pos.x, y: a.pos.y + a.h * 0.6, z: a.pos.z }, 13, 0x7ff0a0, 2, 0.8);
  sfx('pick');
  partySay(a, a.down ? 'I am back up!' : 'Thank you!');
}
function tickPotBtn() {
  let b = null; try { b = $('allypot'); } catch (e) { b = null; }
  if (!b && typeof document !== 'undefined' && document.body && document.createElement) {
    try {
      b = document.createElement('button'); b.id = 'allypot'; b.type = 'button';
      b.onclick = (e) => { if (e && e.preventDefault) e.preventDefault(); useAllyPotion(); };
      b.addEventListener && b.addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });
      document.body.appendChild(b);
    } catch (e) { b = null; }
  }
  if (!b || !b.style) return;
  const t = G.inArena && G.state === 'combat' ? allyPotionTarget() : null;
  const show = G.inArena && G.state === 'combat' && G.allies.some((a) => a.kind === 'ally');
  b.style.display = show ? 'block' : 'none';
  if (!show) return;
  const nm = t ? t.name.split(' ')[0] : 'party';
  const txt = G.touch ? (t && t.down ? '⟲ Revive ' + nm + ' (2)' : '✚ ' + nm + (t ? ' ' + Math.round(t.hp / t.maxHp * 100) + '%' : '')) + ' · x' + G.potions : 'Potion → ' + (t ? nm + (t.down ? ' (revive: 2 potions)' : ' ' + Math.round(t.hp / t.maxHp * 100) + '%') : 'party') + '  x' + G.potions + '  [G]';
  if (b.textContent !== txt) b.textContent = txt;
  b.disabled = !t || G.potions <= 0;
}
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if (e.code === 'KeyG' && G.inArena && !G.paused) useAllyPotion(); });
// ----- battle chatter: faint, small, out of the way -----
function partySay(a, line) {
  let box = null; try { box = $('chatter'); if (!box && document.body) { box = document.createElement('div'); box.id = 'chatter'; document.body.appendChild(box); } } catch (e) { box = null; }
  if (box && box.appendChild && document.createElement) {
    const d = document.createElement('div'); d.textContent = (a.name || '').split(' ')[0] + ': ' + line; box.appendChild(d);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 3800);
  }
  speak(line, a.ch || a, true);
}
bark = function (a, type, o) {
  if ((G.barkT || 0) > 0 || !a || !BARKS[type]) return;
  G.barkT = 6 + Math.random() * 4;
  const rng = new RNG(Date.now() & 0xffffff);
  partySay(a, rng.pick(BARKS[type]).replace('%N', (o && o.n) || 'big one').replace('%A', (o && o.a) || 'someone'));
};

// ---------- game state, rendering setup, lifecycle ----------
const G = {
  state: 'menu', paused: false, menuOpen: false, dialog: null, time: 0, inArena: false, arena: null,
  packs: new Map(), defeated: new Set(), recruited: new Set(), enemies: [], allies: [], party: [], proj: [], zones: [], fx: [], timers: [],
  dmgList: [], dmgPool: [], gold: 0, potions: 2, kills: 0, xpGain: 0, goldGain: 0, shake: 0, hurtFlash: 0, graceT: 8, chapter: 1, mute: false,
  story: [], keys: {}, mouse: { l: false, r: false }, locked: false, noLock: false, wasLocked: false, followers: [], fKey: '', skyCur: null, skyTar: null,
  P: null, seed: 'ember', curBiome: '', potCd: 0, hudT: 0, objT: 0, bossPack: null, quests: [], qn: {}, dgDone: new Set(), track: null, camps: new Map(), pickups: [], qdone: 0, dgRoom: 0, porAng: {}, offer: null, forgeN: 0, waves: [], waveI: 0, bossFam: null,
};
const SAVE_KEY = 'sunderlands-save-v1';

function initGL() {
  const canvas = $('gl');
  G.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  G.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  G.scene = new THREE.Scene();
  G.scene.fog = new THREE.Fog(0x9fb8c8, 40, 190);
  G.scene.background = new THREE.Color(0x9fb8c8);
  G.camera = new THREE.PerspectiveCamera(74, 1, 0.1, 1500);
  G.camera.rotation.order = 'YXZ';
  G.scene.add(G.camera);
  G.hemi = new THREE.HemisphereLight(0xcfdcf0, 0x5a4c3c, 0.78);
  G.sun = new THREE.DirectionalLight(0xffe4bc, 1.15);
  G.sun.position.set(0.5, 1, 0.3);
  G.scene.add(G.hemi, G.sun);
  initGeo();
  initAssets();
  terrainMat = worldMat({ vertexColors: true }, 0.95);
  propMat = worldMat({ vertexColors: true }, 0.82);
  G.world = new THREE.Group(); G.combatGroup = new THREE.Group(); G.fxGroup = new THREE.Group();
  G.scene.add(G.world, G.combatGroup, G.fxGroup);
  G.water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), (typeof THREE.MeshStandardMaterial === 'function' ? new THREE.MeshStandardMaterial({ color: 0x2f6f8a, transparent: true, opacity: 0.78, roughness: 0.18, metalness: 0.1 }) : new THREE.MeshLambertMaterial({ color: 0x2f6f8a, transparent: true, opacity: 0.74 })));
  G.water.rotation.x = -Math.PI / 2; G.water.position.y = WL;
  G.world.add(G.water);
  const sg = new THREE.SphereGeometry(1100, 16, 12);
  sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count * 3), 3));
  G.sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  G.sky.renderOrder = -1;
  G.scene.add(G.sky);
  G.fire = new THREE.PointLight(0xff9a50, 1.6, 46);
  G.fire.visible = false;
  G.scene.add(G.fire);
  G.dmgBox = $('dmgbox');
  initAmbient();
  initGfx();
  G.skyCur = { top: hexRgb('#6aa8e4'), bot: hexRgb('#e6e6c6'), fog: hexRgb('#cfd9b0') };
  G.skyTar = { top: G.skyCur.top.slice(), bot: G.skyCur.bot.slice(), fog: G.skyCur.fog.slice() };
  applySky();
  const resize = () => { const w = innerWidth, h = innerHeight; G.renderer.setSize(w, h, false); G.camera.aspect = w / h; G.camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
}
function setBiomeLook(bk, instant) {
  const B = BIOMES[bk];
  G.skyTar = { top: hexRgb(B.sky[0]), bot: hexRgb(B.sky[1]), fog: hexRgb(B.fog) };
  setAmbient(B.amb);
  if (instant) { G.skyCur = { top: G.skyTar.top.slice(), bot: G.skyTar.bot.slice(), fog: G.skyTar.fog.slice() }; applySky(); }
}
function applySky() {
  const c = gradeSky(G.skyCur), f = new THREE.Color(c.fog[0], c.fog[1], c.fog[2]), gk = lerp(0.3, 1, dayK());
  G.scene.fog.color.copy(f); G.scene.background.copy(f);
  const col = G.sky.geometry.attributes.color, pos = G.sky.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = sstep(-0.05, 0.75, pos.getY(i) / 1100);
    const m = mixRgb(c.bot, c.top, t);
    let gl = 0;
    if (G.sunDir) { const L = Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)) || 1, dd = (pos.getX(i) * G.sunDir.x + pos.getY(i) * G.sunDir.y + pos.getZ(i) * G.sunDir.z) / L; if (dd > 0) gl = (Math.pow(dd, 900) * 2.2 + Math.pow(dd, 24) * 0.22) * gk; }
    col.setXYZ(i, m[0] + gl, m[1] + gl * 0.92, m[2] + gl * 0.72);
  }
  col.needsUpdate = true;
}
function tickSky(dt) {
  const k = Math.min(1, dt * 0.9);
  let ch = false;
  for (const key of ['top', 'bot', 'fog']) for (let i = 0; i < 3; i++) { const d = G.skyTar[key][i] - G.skyCur[key][i]; if (Math.abs(d) > 0.002) { G.skyCur[key][i] += d * k; ch = true; } }
  if (ch) applySky();
}

// ----- input -----
function initInput() {
  const canvas = $('gl');
  for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, primeSpeech, { passive: true });
  addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (G.state === 'menu') return;
    G.keys[e.code] = true;
    if (['Tab', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Tab') { G.menuOpen ? closeMenu() : (G.dialog ? 0 : openMenu()); return; }
    if (e.code === 'Escape') { if (G.menuOpen) closeMenu(); else if (G.dialog) closeDialog(); return; }
    if (G.paused || (G.state !== 'explore' && G.state !== 'combat' && G.state !== 'victory')) return;
    if (e.code === 'Space') dodge();
    if (e.code === 'KeyE' && G.state === 'victory') G.lootT = Math.min(G.lootT || 0, 0.3);
    if (e.code === 'KeyE' && G.state === 'explore') { const n = nearestNpc(G.P.pos.x, G.P.pos.z, 3.6); if (n) openDialog(n); else { const l = lmNear(G.P); if (l) startEncounter(megaPack(l)); } }
    if (e.code === 'KeyH') usePotion();
    if (e.code.startsWith('Digit')) { const i = +e.code.slice(5) - 1; if (i >= 0 && i < 5) useSkill(i); }
  });
  addEventListener('keyup', (e) => { G.keys[e.code] = false; });
  addEventListener('blur', () => { G.keys = {}; G.mouse.l = G.mouse.r = false; });
  canvas.addEventListener('mousedown', (e) => {
    if (G.state === 'menu' || G.paused) return;
    if (G.lastTouch && performance.now() - G.lastTouch < 900) return;
    if (e.button === 0) G.mouse.l = true;
    if (e.button === 2) G.mouse.r = true;
    if (!document.pointerLockElement && !G.noLock) {
      try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { G.noLock = true; }); } catch (err) { G.noLock = true; }
    }
    canvas.focus();
  });
  addEventListener('mouseup', (e) => { if (e.button === 0) G.mouse.l = false; if (e.button === 2) G.mouse.r = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('mousemove', (e) => {
    G.mx = e.clientX; G.my = e.clientY;
    if (G.locked && G.P && !G.paused) { G.P.yaw -= e.movementX * 0.0024; G.P.pitch = clamp(G.P.pitch - e.movementY * 0.0024, -1.3, 1.3); }
  });
  document.addEventListener('pointerlockchange', () => {
    G.locked = document.pointerLockElement === canvas;
    if (G.locked) G.wasLocked = true;
    else if (G.wasLocked && !G.menuOpen && !G.dialog && (G.state === 'explore' || G.state === 'combat' || G.state === 'victory')) { G.paused = true; $('pause').classList.remove('hidden'); }
  });
  document.addEventListener('pointerlockerror', () => { G.noLock = true; });
  $('resume').onclick = () => { $('pause').classList.add('hidden'); G.paused = false; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { G.noLock = true; }); } catch (e) { G.noLock = true; } canvas.focus(); };
  $('pmenu').onclick = () => { $('pause').classList.add('hidden'); openMenu(); };
  $('goreturn').onclick = respawn;
  initTouch();
  initWaypoints();
}

// ----- save / load -----
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function saveGame() {
  if (!G.P) return;
  try {
    const ch = G.P.ch;
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 1, name: ch.name, body: ch.body || 0, raceI: RACES.indexOf(ch.race), clsI: CLASSES.indexOf(ch.cls), seed: G.seed, level: ch.level, xp: ch.xp, weapon: ch.weapon, gear: ch.gear || {}, bag: G.bag || [], lmf: Array.from(LM_FOUND), townRep: G.townRep || {}, tavernRot: G.tavernRot || 0, pet: G.pet || null, stockN: G.stockN || 0, sold: Array.from(G.soldStock || []),
      gold: G.gold, potions: G.potions, party: G.party.map((c) => ({ comp: c.comp, level: c.level })), defeated: Array.from(G.defeated), recruited: Array.from(G.recruited),
      chapter: G.chapter, quests: G.quests, qn: G.qn, dgDone: Array.from(G.dgDone), qdone: G.qdone, track: G.track, over: ch.over || null, forgeN: G.forgeN, x: G.inArena && G.savedPos ? G.savedPos.x : G.P.pos.x, z: G.inArena && G.savedPos ? G.savedPos.z : G.P.pos.z, yaw: G.P.yaw, ext: G.ext || {}, tod: G.tod || 0,
    }));
  } catch (e) { /* storage may be unavailable */ }
}
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s) return;
    startNewGame({ name: s.name, raceI: s.raceI, clsI: s.clsI, seed: s.seed, body: s.body || 0, restore: s });
  } catch (e) { toast('Could not read the save.'); }
}

// ----- chapters -----
function setupChapter() {
  const ch = G.P.ch;
  G.chapterInfo = genChapter(G.seed, G.chapter, ch.race, ch.cls, G.chapter === 1);
  G.story = [];
  for (let i = 1; i <= G.chapter; i++) { const c = i === G.chapter ? G.chapterInfo : genChapter(G.seed, i, ch.race, ch.cls, i === 1); G.story = G.story.concat(c.text); }
  const cal = G.chapterInfo.cal, h = G.chapterInfo.herald, rng = new RNG(G.seed + '|lair' + G.chapter);
  G.bossFam = { id: 'boss', name: h.full, plural: h.name + '’s brood', shape: 'brute', abil: 'summoner', el: cal.el, col: cal.col[0], acc: cal.acc, hp: 1, dmg: 1, spd: 3.5, sc: 1.55, seed: rng.int(1, 1e9) };
  // lair location
  const a = rng.range(0, TAU);
  let d = 520 + Math.min(G.chapter, 4) * 110, x = Math.cos(a) * d, z = Math.sin(a) * d;
  for (let k = 0; k < 40 && (rawH(x, z) < WL + 1.2 || nearTown(x, z, 90)); k++) { d += 14; x = Math.cos(a) * d; z = Math.sin(a) * d; }
  if (G.bossPack) removeBoss();
  G.lair = { x, z };
  const bp = { id: 'boss' + G.chapter, x, z, boss: true, level: G.chapterInfo.hlv, seed: rng.int(1, 1e9), fam: G.bossFam, comp: [0, 1, 2, 0, 1], biome: biomeAt(x, z), elite: false, t: 0 };
  const m = buildMonster(G.bossFam, 1.7, new RNG(5));
  tintModel(m, 0x30103a);
  m.g.position.set(x, heightAt(x, z), z);
  bp.m = m;
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 420, 12, 1, true), new THREE.MeshBasicMaterial({ color: elHex(cal.el), transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  beam.position.set(x, heightAt(x, z) + 200, z);
  g.add(m.g, beam);
  const items = [];
  setPropPalette('high');
  for (let i = 0; i < 8; i++) { const aa = (i / 8) * TAU; items.push({ geo: GEO.cone4, m: mat(x + Math.cos(aa) * 12, heightAt(x + Math.cos(aa) * 12, z + Math.sin(aa) * 12) + 3, z + Math.sin(aa) * 12, 2.4, 7, 2.4, 0, aa, 0), c: C('#2c2630') }); }
  g.add(propMesh(items));
  const lb = labelSprite('Lv ' + bp.level + ' ' + G.bossFam.name, '#d9a8ff');
  lb.position.set(x, heightAt(x, z) + 7, z); lb.scale.set(9, 1.7, 1);
  g.add(lb);
  bp.group = g; G.world.add(g); G.bossPack = bp;
}
function removeBoss() { if (!G.bossPack) return; G.world.remove(G.bossPack.group); G.bossPack = null; }

// ----- new game -----
function startNewGame(o) {
  const race = RACES[o.raceI], cls = CLASSES[o.clsI];
  G.seed = o.seed;
  initNoise(o.seed); siteCache.clear(); dgCache.clear(); clearGates();
  clearChunks(); clearTowns(); resetLandmarks();
  for (const [k, p] of Array.from(G.packs)) removePack(p);
  clearQuestWorld();
  G.quests = o.restore && o.restore.quests ? o.restore.quests : []; G.qn = o.restore && o.restore.qn ? o.restore.qn : {}; G.dgDone = new Set(o.restore && o.restore.dgDone ? o.restore.dgDone : []);
  G.qdone = o.restore && o.restore.qdone ? o.restore.qdone : 0; G.track = o.restore ? o.restore.track || null : null; G.forgeN = o.restore && o.restore.forgeN || 0; G.dgRoom = 0; G.porAng = {};
  G.defeated = new Set(o.restore ? o.restore.defeated : []);
  G.recruited = new Set(o.restore ? o.restore.recruited : []);
  G.chapter = o.restore ? o.restore.chapter : 1;
  G.bag = o.restore && o.restore.bag ? o.restore.bag : []; if (o.restore && o.restore.lmf) for (const k of o.restore.lmf) LM_FOUND.add(k);
  G.townRep = o.restore && o.restore.townRep ? o.restore.townRep : {}; G.tavernRot = o.restore && o.restore.tavernRot || 0; G.pet = o.restore && o.restore.pet || null; G.stockN = o.restore && o.restore.stockN || 0; G.soldStock = new Set(o.restore && o.restore.sold || []);
  G.ext = o.restore && o.restore.ext ? o.restore.ext : {}; G.tod = o.restore && o.restore.tod ? o.restore.tod : 0.3; G.wx = null;
  G.gold = o.restore ? o.restore.gold : 0; G.potions = o.restore ? o.restore.potions : 2; G.kills = 0;
  G.enemies = []; G.allies = []; G.proj = []; G.zones = []; G.timers = []; G.inArena = false; G.arena = null;
  const ch = { name: o.name, race, cls, level: 1, xp: 0, weapon: null, gear: {}, body: o.body || 0, kit: genKit(o.seed, race, cls) };
  if (o.restore) { ch.level = o.restore.level; ch.xp = o.restore.xp; ch.weapon = o.restore.weapon; ch.gear = o.restore.gear || {}; if (o.restore.over) ch.over = o.restore.over; }
  G.P = makePlayer(ch);
  removeBoss();
  setupChapter();
  G.party = [];
  if (o.restore) for (const m of o.restore.party) {
    const c = { name: m.comp.name, race: RACE_BY_ID[m.comp.raceId], cls: CLS_BY_ID[m.comp.clsId], level: m.level, xp: 0, comp: m.comp, weapon: null };
    c.kit = genKit(m.comp.seed, c.race, c.cls); G.party.push(c);
  }
  refreshPlayer(false);
  restoreQuestWorld();
  const t0 = townInfo(0, 0);
  if (o.restore) { G.P.pos.set(o.restore.x, 0, o.restore.z); G.P.yaw = o.restore.yaw; } else { G.P.pos.set(t0.x - 7, 0, t0.z + 7); G.P.yaw = Math.PI * 0.75; }
  G.P.pos.y = heightAt(G.P.pos.x, G.P.pos.z);
  G.world.visible = true; G.state = 'explore'; G.paused = false; G.graceT = 8; G.curBiome = '';
  $('create').classList.add('hidden'); $('hud').classList.remove('hidden');
  $('gameover').classList.add('hidden'); $('menu').classList.add('hidden'); $('dialog').classList.add('hidden'); $('pause').classList.add('hidden');
  buildSkillBar(); buildViewmodel();
  updateChunks(G.P.pos.x, G.P.pos.z, 60);
  updateTowns(G.P.pos.x, G.P.pos.z);
  G.fKey = ''; syncFollowers(true); syncPet(true);
  setBiomeLook(biomeAt(G.P.pos.x, G.P.pos.z), true);
  G.renderer.render(G.scene, G.camera);
  banner(o.restore ? 'Welcome back' : 'Sunderlands', o.restore ? ch.name + ' returns to the road.' : cap(G.chapterInfo.cal.name) + ' has broken the land. Press Tab to read your story.', 5200);
  $('gl').focus();
}
function makePlayer(ch) {
  return {
    team: 'p', kind: 'player', ch, name: ch.name, level: ch.level, pos: new THREE.Vector3(), kb: new THREE.Vector3(), yaw: 0, pitch: 0, buffs: newBuffs(), r: 0.45, h: 1.8,
    guard: false, perfect: 0, inv: 0, atkCd: 0, swing: 0, swingMax: 0.3, dash: null, dodgeCd: 0, sprint: false, stamLock: 0, cds: [0, 0, 0, 0, 0], kit: [], dead: false, down: false,
    hp: 1, maxHp: 1, mana: 1, maxMana: 1, stam: 1, maxStam: 1, atk: 10, def: 1, crit: 0.05, spd: 1, steal: 0, weaponEl: null, mv: 0, id: 0,
  };
}
function refreshPlayer(keep) {
  const P = G.P, ch = P.ch, d = deriveStats(ch);
  const r = keep ? [P.hp / P.maxHp, P.mana / P.maxMana, P.stam / P.maxStam] : [1, 1, 1];
  P.maxHp = d.maxHp; P.maxMana = d.maxMana; P.maxStam = d.maxStam;
  P.hp = P.maxHp * r[0]; P.mana = P.maxMana * r[1]; P.stam = P.maxStam * r[2];
  P.atk = d.atk; P.def = d.def; P.crit = d.crit; P.spd = d.spd; P.steal = d.steal; P.regen = d.regen;
  P.kit = kitAtLevel(ch.kit, ch.level);
  if (ch.over) ch.over.forEach((sk, i) => { if (sk) P.kit[i] = evolveSkill(sk, tierOf(ch.level)); });
  P.level = ch.level; P.weaponEl = ch.weapon ? ch.weapon.el : null;
}

// ----- xp, loot, potions -----
function addXp(n) {
  const ch = G.P.ch;
  if (ch.level >= LEVEL_CAP) return;
  ch.xp += Math.round(n * (1 + (ch.race.p.xp || 0)));
  while (ch.level < LEVEL_CAP && ch.xp >= xpNeed(ch.level)) {
    ch.xp -= xpNeed(ch.level);
    const old = className(ch.cls, ch.level);
    ch.level++;
    refreshPlayer(true);
    G.P.hp = Math.min(G.P.maxHp, G.P.hp + G.P.maxHp * 0.4);
    if (G.canonWorld) for (const c of G.party) c.level = Math.max(c.level, ch.level - 1); // new worlds: participation levelling (Addendum 10 §5)
    sfx('level');
    toast('Level ' + ch.level + '!');
    if (SLOT_LEVELS.includes(ch.level)) toast('A new skill slot unlocks: ' + G.P.kit[SLOT_LEVELS.indexOf(ch.level)].name);
    if (tierOf(ch.level) !== tierOf(ch.level - 1)) {
      banner('Your class evolves', old + ' → ' + className(ch.cls, ch.level), 5200);
      toast('Every skill you know has grown stronger and gained a new property.');
      buildViewmodel(); G.fKey = '';
    }
  }
  if (ch.level >= LEVEL_CAP) ch.xp = 0;
}
function usePotion() {
  const P = G.P;
  if (!P || G.potCd > 0 || G.potions <= 0 || P.hp >= P.maxHp || P.down) return;
  G.potions--; G.potCd = 1.2;
  heal(P, P.maxHp * 0.4); sfx('pick');
}
// ----- followers on the overworld -----
function syncFollowers(force) {
  const key = G.party.map((c) => c.name).join('|');
  if (!force && key === G.fKey) return;
  G.fKey = key;
  for (const f of G.followers) G.world.remove(f.m.g);
  G.followers = G.party.map((c, i) => {
    const m = buildHumanoid(heroOpts(c));
    const lb = labelSprite(c.name, '#a8e8ff'); lb.position.y = 2.7 * c.race.sc + 0.3; m.g.add(lb);
    m.g.position.set(G.P.pos.x + 2 + i, G.P.pos.y, G.P.pos.z + 2);
    G.world.add(m.g);
    return { m, ch: c, x: m.g.position.x, z: m.g.position.z, t: Math.random() * 5, yaw: 0 };
  });
}
function updateFollowers(dt) {
  const P = G.P, [fx, fz] = fwdOf(P.yaw);
  G.followers.forEach((f, i) => {
    const side = i % 2 ? 1 : -1, back = 2.6 + Math.floor(i / 2) * 1.6 + (i === 2 ? 0.8 : 0);
    const tx = P.pos.x - fx * back + Math.cos(P.yaw) * side * 1.5, tz = P.pos.z - fz * back - Math.sin(P.yaw) * side * 1.5;
    let dx = tx - f.x, dz = tz - f.z;
    const d = Math.hypot(dx, dz);
    if (d > 30) { f.x = tx; f.z = tz; dx = dz = 0; }
    const sp = Math.min(d * 3, 9.5) * dt;
    if (d > 0.3) { f.x += (dx / d) * sp; f.z += (dz / d) * sp; f.yaw += angDiff(f.yaw, Math.atan2(-dx, -dz)) * Math.min(1, dt * 8); }
    f.t += dt;
    f.m.g.position.set(f.x, Math.max(heightAt(f.x, f.z), WL - 0.5), f.z);
    f.m.g.rotation.y = f.yaw;
    animateModel(f.m, f.t, d > 0.3 ? clamp(sp / dt / 6, 0, 1.3) : 0, dt); // at the post: true zero, so the idle takes over
  });
}

// ----- first-person weapon -----
function buildViewmodel() {
  if (G.vm) G.camera.remove(G.vm);
  const ch = G.P.ch, g = new THREE.Group();
  const cloth = shade(EL[ch.cls.el].c, 0.7);
  const kit = newKit([]), P = Parts(kit), sk = ch.race.skin;
  P.add('cloth', GEO.box, 0, -0.1, 0.2, 0.19, 0.19, 0.7, cloth).add('metal', GEO.cyl8, 0, -0.1, 0.0, 0.23, 0.23, 0.3, '#8d98a4', Math.PI / 2, 0, 0).add('skin', GEO.sph2, 0, -0.1, -0.14, 0.23, 0.22, 0.26, sk)
    .add('skin', GEO.box, 0.1, -0.08, -0.14, 0.05, 0.05, 0.12, sk).add('skin', GEO.box, 0.06, -0.16, -0.2, 0.05, 0.05, 0.1, sk);
  g.add(P.into(new THREE.Group()));
  if (wtype(ch) === 'fists') {
    const a2 = mkMesh(GEO.sph2, ch.race.skin, 0.22, 0.22, 0.22, -0.8, 0.0, -0.05);
    g.add(a2); G.vmW = null; // no weapon: drop the last one's reference
  } else {
    const w = weaponMesh(wtype(ch), null, EL[ch.cls.el].c, wvarFor(ch));
    w.scale.setScalar(0.75); w.position.set(0, -0.1, -0.12); w.rotation.x = -0.55;
    if (wtype(ch) === 'bow') { w.scale.setScalar(0.9); w.position.set(-0.05, 0.12, -0.3); w.rotation.set(0, Math.PI / 2, 0); }
    g.add(w); G.vmW = w;
  }
  const tr = tierOf(ch.level);
  if (tr >= 2) {
    const ec = EL[ch.cls.el].c; G.vmOrbs = [];
    for (let i = 0; i < (tr >= 4 ? 6 : tr >= 3 ? 4 : 2); i++) { const o = mkMesh(GEO.sph, ec, 0.045, 0.045, 0.045, 0, 0, 0, null, ec); g.add(o); G.vmOrbs.push(o); }
  } else G.vmOrbs = null;
  try {
    let av = document.getElementById('auravig');
    if (!av) { av = document.createElement('div'); av.id = 'auravig'; av.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;transition:box-shadow .6s'; document.body.appendChild(av); }
    av.style.boxShadow = tr >= 2 ? 'inset 0 0 ' + (tr >= 3 ? 160 : 100) + 'px ' + (tr >= 3 ? 22 : 8) + 'px ' + EL[ch.cls.el].c + (tr >= 3 ? '66' : '40') : 'none';
  } catch (e) { /* no DOM */ }
  g.position.set(0.42, -0.42, -0.78);
  G.camera.add(g);
  G.vm = g;
}
function updateViewmodel(dt) {
  const P = G.P, vm = G.vm, w = WPN[wtype(P.ch)];
  const s = P.swing > 0 ? 1 - P.swing / P.swingMax : 0, sw = Math.sin(s * Math.PI);
  let px = 0.42, py = -0.42, pz = -0.78, rx = 0, rz = 0;
  if (P.guard) { px = 0.08; py = -0.3; pz = -0.68; rx = 0.35; rz = 0.7; }
  else if (w.kind === 'melee' || P.bashT > 0) { rx = -sw * 1.2; rz = 0.2 - s * 0.9 * (P.swing > 0 ? 1 : 0); px -= sw * 0.3; pz -= sw * 0.12; }
  else { pz += sw * 0.2; rx = sw * 0.3; py += sw * 0.04; }
  if (G.vmW && G.vmW.userData && G.vmW.userData.setPull) G.vmW.userData.setPull(P.swing > 0 ? Math.min(0.55, s * 1.3) * (s < 0.75 ? 1 : 0) : 0.0);
  if (wtype(P.ch) === 'fists') { if (P.guard) { py = -0.18; rz = 0.35; } else { py += 0.24; pz += 0.08; } } // a monk's fists held up in view (audit follow-up)
  const bob = Math.sin(G.time * 9) * 0.012 * P.mv;
  if (G.vmOrbs) G.vmOrbs.forEach((o, i) => { const a = G.time * 2.2 + i * 1.6; o.position.set(Math.cos(a) * 0.2, -0.05 + Math.sin(a * 1.3) * 0.12, -0.12 + Math.sin(a) * 0.2); });
  const k = Math.min(1, dt * 18);
  vm.position.x += (px - vm.position.x) * k; vm.position.y += (py + bob - vm.position.y) * k; vm.position.z += (pz - vm.position.z) * k;
  vm.rotation.x += (rx - vm.rotation.x) * k; vm.rotation.z += (rz - vm.rotation.z) * k;
}

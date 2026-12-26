// ---------- overhaul: colossus arenas and mechanics, grand armies, true summons, spoken battle voices ----------
// ----- summons: what answers the call depends on the skill's element and wording -----
const SUMMON_BY_EL = {
  steel: [{ n: 'Iron Hound', shape: 'beast' }, { n: 'Blade Wraith', shape: 'humanoid', big: true }],
  fire: [{ n: 'Cinder Imp', shape: 'crawler' }, { n: 'Magma Golem', shape: 'brute', big: true }],
  frost: [{ n: 'Rime Wolf', shape: 'beast' }, { n: 'Ice Golem', shape: 'brute', big: true }],
  storm: [{ n: 'Storm Hawk', shape: 'avian' }, { n: 'Thunder Wisp', shape: 'wisp', big: true }],
  earth: [{ n: 'Burrow Worm', shape: 'serpent' }, { n: 'Stone Golem', shape: 'brute', big: true }],
  shadow: [{ n: 'Night Stalker', shape: 'beast' }, { n: 'Dread Shade', shape: 'wisp', big: true }],
  radiant: [{ n: 'Dawn Hawk', shape: 'avian' }, { n: 'Seraph Mote', shape: 'wisp', big: true }],
  venom: [{ n: 'Spore Crawler', shape: 'crawler' }, { n: 'Elder Viper', shape: 'serpent', big: true }],
  blood: [{ n: 'Blood Hound', shape: 'beast' }, { n: 'Gore Ooze', shape: 'ooze', big: true }],
  void: [{ n: 'Rift Eye', shape: 'wisp' }, { n: 'Void Spawn', shape: 'ooze', big: true }],
  tide: [{ n: 'Tide Serpent', shape: 'serpent' }, { n: 'Brine Jelly', shape: 'ooze', big: true }],
};
// per-body traits: count, health, attack, speed, size, ranged
const SUMMON_ROLE = {
  beast: { n: 2, hp: 1, atk: 1, spd: 7.6, sc: 0.85, t: 'fast pack hunters that run down the nearest foe' },
  crawler: { n: 3, hp: 0.55, atk: 0.7, spd: 6.6, sc: 0.6, t: 'a skittering swarm that overwhelms by number' },
  avian: { n: 2, hp: 0.7, atk: 1.05, spd: 8.4, sc: 0.75, t: 'swift fliers that harry from every side' },
  serpent: { n: 2, hp: 0.9, atk: 1.25, spd: 5.8, sc: 0.9, t: 'coiling strikers with a heavy bite' },
  wisp: { n: 2, hp: 0.6, atk: 0.85, spd: 5, sc: 0.75, rng: true, t: 'hovering casters that fire bolts from range' },
  ooze: { n: 1, hp: 2.6, atk: 0.9, spd: 3.8, sc: 1.15, t: 'a slow, soaking mass that holds the line' },
  brute: { n: 1, hp: 3.2, atk: 1.7, spd: 4.2, sc: 1.35, t: 'a towering guardian that hits like a falling wall' },
  humanoid: { n: 2, hp: 1.2, atk: 1.15, spd: 5.6, sc: 0.95, t: 'armed phantoms that fight as soldiers' },
};
function summonKind(sk) {
  const pair = SUMMON_BY_EL[sk.el] || SUMMON_BY_EL.steel, nm = String(sk.base || sk.name || '');
  const big = /Pact|Awakening/.test(nm) ? true : /Calling|Summons|Conjuring/.test(nm) ? false : (hashStr(nm) & 1) === 1;
  const k = pair[big ? 1 : 0], R = SUMMON_ROLE[k.shape];
  return { n: k.n, shape: k.shape, big: !!k.big, role: R, count: R.n + (k.big && R.n > 1 ? -1 : 0) };
}
function summonText(sk) {
  const k = summonKind(sk), wide = sk.mods && sk.mods.includes('wide') ? 1 : 0, n = k.count + wide;
  return 'Calls ' + n + ' ' + k.n + (n > 1 ? 's' : '') + ': ' + k.role.t + '.';
}
function makeSummon(owner, sk, level) {
  const k = summonKind(sk), R = k.role, col = EL[sk.el].c, bigMul = k.big ? 1.25 : 1;
  const fam = { shape: k.shape, col: shade(col, 0.7), acc: col, sc: R.sc * bigMul, seed: hashStr(k.n) % 100000 + 3, hp: 1, dmg: 1, el: sk.el, name: k.n };
  const m = buildMonster(fam, 1, new RNG(fam.seed));
  const maxHp = owner.maxHp * 0.22 * R.hp * bigMul;
  return {
    id: ENT_ID++, team: 'p', kind: 'minion', name: k.n, level,
    pos: new THREE.Vector3(), kb: new THREE.Vector3(), yaw: 0, hp: maxHp, maxHp, atk: owner.atk * 0.38 * R.atk * bigMul, def: owner.def * 0.4 * (k.shape === 'brute' || k.shape === 'ooze' ? 1.6 : 1), spd: R.spd, r: 0.5 * R.sc * bigMul, h: m.h || 1.8,
    m, mesh: m.g, bar: null, buffs: newBuffs(), ai: { cd: 0.6, tgt: null, retarget: 0 }, life: k.big ? 24 : 18, flash: 0, t: Math.random() * 10, dead: false, down: false, mv: 0, crit: 0.05, el: sk.el, rng: !!R.rng, fam,
  };
}
function castSummon(c, sk, p, col, wide) {
  const k = summonKind(sk), n = k.count + (wide > 1 ? 1 : 0);
  for (let j = 0; j < n; j++) {
    if (G.allies.filter((a) => a.kind === 'minion').length >= 7) break;
    const mn = makeSummon(c, sk, c.level || 1);
    const a = (j / n) * TAU + c.yaw;
    mn.pos.set(p.x + Math.cos(a) * 2.4, p.y, p.z + Math.sin(a) * 2.4);
    mn.atk *= 1 + ((sk.tier || 1) - 1) * 0.3;
    G.allies.push(mn); G.combatGroup.add(mn.mesh);
    fxBurst(mn.pos, col, 10, 5);
  }
  if (c === G.P) toast(k.n + (n > 1 ? 's answer' : ' answers') + ' the call.');
}
function minionShoot(a, t) {
  const o = { x: a.pos.x, y: a.pos.y + a.h * 0.6, z: a.pos.z };
  shoot(a, o, dir3(o, t), { speed: 26, mult: 1, el: a.el, size: 0.22, rad: 0.45 });
}
// what a monster summoner drags into the fight
function enemySummonFam(e) {
  const k = (SUMMON_BY_EL[e.fam.el] || SUMMON_BY_EL.shadow)[0], S = MSTAT[k.shape];
  if (k.shape === e.fam.shape) return e.fam;
  return Object.assign({}, e.fam, { id: 'thr', shape: k.shape, name: k.n, plural: engPlural(k.n), hp: S.hp, dmg: S.dmg, spd: S.spd, sc: S.sc * 0.85, abil: 'none', seed: hashStr(k.n + e.fam.seed) });
}

// ----- telegraphed strikes (used by colossi and by army artillery) -----
let teleGeo = null;
function telegraph(x, z, rad, delay, color, dmg, src, label) {
  teleGeo = teleGeo || new THREE.RingGeometry(0.86, 1, 36);
  const y = groundY(x, z) + 0.12;
  const m = new THREE.Mesh(teleGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(rad, rad, rad);
  const d = new THREE.Mesh(GEO.disc, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16 }));
  d.rotation.x = -Math.PI / 2; d.position.set(x, y - 0.03, z); d.scale.set(rad, rad, rad);
  G.fxGroup.add(m); G.fxGroup.add(d);
  G.fx.push({ m, life: delay, max: delay, own: true, tele: true, op: 0.9 }); G.fx.push({ m: d, life: delay, max: delay, own: true, tele: true, op: 0.2 });
  G.timers.push({ t: delay, fn: () => {
    fxBurst({ x, y: y + 0.5, z }, color, 16, 9); fxRing({ x, y, z }, rad, color, 0.35); G.shake = Math.max(G.shake, 0.22); sfx('boom');
    const hitAll = (list) => { for (const f of list) if (alive(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < rad + f.r * 0.5 && !(f.teleT > G.time)) { f.teleT = G.time + 0.6; hurt(f, dmg, src); knock(f, f.pos.x - x, f.pos.z - z, 0.5); } };
    hitAll([G.P].concat(G.allies));
  } });
}
// ----- colossi -----
function colossusOf() { for (const e of G.enemies) if (e.colossal && !e.dead) return e; return null; }
function bossBar(e) {
  let el = $('bossbar');
  if (!el || !el.dataset || !el.dataset.made) {
    try {
      el = document.createElement('div'); el.id = 'bossbar'; el.dataset.made = '1';
      el.innerHTML = '<div id="bossname"></div><div id="bosstrack"><b id="bossfill"></b></div>';
      document.body.appendChild(el);
      if (typeof els !== 'undefined') els.bossbar = el;
    } catch (err) { return; }
    G.bossEl = el;
  }
  el = G.bossEl || el;
  if (!e) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  const nm = el.querySelector('#bossname'), fl = el.querySelector('#bossfill');
  if (nm) nm.textContent = e.name + ' • Lv ' + e.level + (e.vuln > 0 ? ' • STAGGERED' : e.enraged ? ' • ENRAGED' : '');
  if (fl) fl.style.width = Math.max(0, (e.hp / e.maxHp) * 100).toFixed(1) + '%';
}
function hideBossBar() { if (G.bossEl) G.bossEl.style.display = 'none'; }
function tickColossus(dt) {
  const e = colossusOf();
  if (!e) { if (G.bossEl && G.bossEl.style.display !== 'none') hideBossBar(); return; }
  bossBar(e);
  const P = G.P, col = hexInt(e.fam.acc), dP = Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z);
  e.vuln = Math.max(0, (e.vuln || 0) - dt);
  // every step shakes the ground
  if (e.mv > 0 && !(e.buffs.stun > 0)) {
    e.stepT = (e.stepT || 0) - dt;
    if (e.stepT <= 0) { e.stepT = 0.62; G.shake = Math.max(G.shake, clamp(0.3 - dP * 0.006, 0.05, 0.3)); fxRing(e.pos, e.r * 1.6, 0x8a7a6a, 0.3); e.stepN = (e.stepN || 0) + 1; if (e.stepN % 2 === 0) sfx('ehit'); }
  }
  // stagger each time a fifth of its health is carved away
  const st = Math.floor((1 - e.hp / e.maxHp) * 5);
  if (e.stagN === undefined) e.stagN = 0;
  if (st > e.stagN && st < 5) {
    e.stagN = st; e.buffs.stun = 4; e.vuln = 4;
    banner('The colossus staggers', 'Strike now — it takes double damage', 2600); sfx('parry'); fxRing(e.pos, e.r * 3, 0xffffff, 0.6);
    bark(G.allies.find((x) => x.kind === 'ally' && !x.down), 'stagger');
  }
  if (!e.enraged && e.hp < e.maxHp * 0.3) { e.enraged = true; e.atk *= 1.25; e.spd *= 1.2; tintModel(e.m, 0x5a0a0a); banner(e.name, 'Enraged — the sky itself seems to lean in', 3200); sfx('boom'); G.shake = 0.4; }
  if (e.buffs.stun > 0 || e.ai.st === 'spawn') return;
  e.cT = (e.cT === undefined ? 5 : e.cT) - dt;
  if (e.cT > 0) return;
  const phase = e.hp < e.maxHp * 0.3 ? 3 : e.hp < e.maxHp * 0.65 ? 2 : 1;
  e.cT = (phase === 3 ? 4.2 : phase === 2 ? 5.6 : 7) + Math.random() * 2;
  const pick = Math.random();
  if (pick < 0.45) { // falling debris on everyone
    const tg = [P].concat(G.allies.filter((a) => alive(a))).slice(0, 5 + phase);
    toast(e.name.split(',')[0] + ' tears the sky down!');
    tg.forEach((t, i) => telegraph(t.pos.x + (Math.random() - 0.5) * 3, t.pos.z + (Math.random() - 0.5) * 3, 4.2, 1.5 + i * 0.12, col, e.atk * 0.55, e));
    for (let i = 0; i < 2 + phase * 2; i++) { const a = Math.random() * TAU, r = Math.random() * (G.arena.r - 6); telegraph(Math.cos(a) * r, Math.sin(a) * r, 4.2, 1.6 + Math.random() * 0.8, col, e.atk * 0.55, e); }
  } else if (pick < 0.8) { // shockwaves rolling outward: dodge through them
    toast('The ground heaves — dodge through the shockwave!');
    const ox = e.pos.x, oz = e.pos.z;
    for (let w = 0; w < phase; w++) shockwave(e, ox, oz, 1.0 + w * 0.9, col);
    beginWind(e.m, 'slam'); G.timers.push({ t: 0.9, fn: () => { if (!e.dead) endWind(e.m, 'slam'); } });
  } else { // a line of eruptions marching at the player
    const dx = (P.pos.x - e.pos.x) / (dP || 1), dz = (P.pos.z - e.pos.z) / (dP || 1);
    toast('A fissure races toward you!');
    for (let i = 1; i <= 9; i++) telegraph(e.pos.x + dx * (e.r + i * 4.5), e.pos.z + dz * (e.r + i * 4.5), 3.4, 0.7 + i * 0.16, col, e.atk * 0.6, e);
  }
}
function shockwave(e, ox, oz, delay, col) {
  G.timers.push({ t: delay, fn: () => {
    if (e.dead) return;
    G.shake = Math.max(G.shake, 0.35); sfx('boom');
    const st = { r: e.r + 1, hit: new Set() };
    const m = new THREE.Mesh(teleGeo || (teleGeo = new THREE.RingGeometry(0.86, 1, 36)), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(ox, groundY(ox, oz) + 0.25, oz);
    G.fxGroup.add(m);
    G.waves2 = G.waves2 || [];
    G.waves2.push({ m, st, ox, oz, e, max: G.arena.r + 4 });
  } });
}
function tickShockwaves(dt) {
  const L = G.waves2; if (!L || !L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const w = L[i]; w.st.r += 17 * dt;
    w.m.scale.set(w.st.r, w.st.r, w.st.r); w.m.material.opacity = 0.85 * (1 - w.st.r / w.max * 0.6);
    for (const f of [G.P].concat(G.allies)) {
      if (!alive(f) || w.st.hit.has(f.id || 'P')) continue;
      const d = Math.hypot(f.pos.x - w.ox, f.pos.z - w.oz);
      if (Math.abs(d - w.st.r) < 1.3) { w.st.hit.add(f.id || 'P'); if (!(f === G.P && (G.P.inv > 0 || G.P.dash))) { hurt(f, w.e.atk * 0.6, w.e); knock(f, f.pos.x - w.ox, f.pos.z - w.oz, 0.9); } }
    }
    if (w.st.r > w.max) { G.fxGroup.remove(w.m); w.m.material.dispose(); L.splice(i, 1); }
  }
}
function clearShockwaves() { if (G.waves2) for (const w of G.waves2) { G.fxGroup.remove(w.m); w.m.material.dispose(); } G.waves2 = []; }

// ----- arenas for the great battles -----
function arenaOpts(pack) {
  if (!pack) return null;
  if (pack.enc === 'colossus') return { R: 50, bare: true, colossus: true };
  if (pack.enc === 'army' || pack.enc === 'war') return { R: 40, field: true };
  return null;
}
function dressColossusArena(g, R, H, bk) { // a ring of standing stones far outside the open floor, and scorched rings on it
  const B = BIOMES[bk], items = [], rock = hexRgb(BIOMES[bk].rock || '#6a6a70');
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU, r = R + 5 + (i % 2) * 3, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 11 + (i * 7 % 5) * 2.2;
    items.push({ geo: GEO.boulderHi || GEO.box, m: GEO.boulderHi ? mat(x, H(x, z) - 1.5, z, 4.2, h * 1.7, 4.2, 0, a * 3.1 + i, 0) : mat(x, H(x, z) + h / 2 - 1, z, 3.4, h, 3.4, 0, a, 0), c: rockTint([rock[0] * 0.8, rock[1] * 0.8, rock[2] * 0.8]), ph: GEO.boulderHi ? 'r' : null });
    if (i % 3 === 0 && GEO.boulderHi) { const a2 = a + 0.11, r2 = R + 16 + (i % 5) * 4, x2 = Math.cos(a2) * r2, z2 = Math.sin(a2) * r2; items.push({ geo: GEO.boulderHi, m: mat(x2, H(x2, z2) - 1, z2, 7, 9 + (i % 4) * 2, 7, 0, i * 1.3, 0), c: rockTint(rock), ph: 'r' }); }
  }
  g.add(propMesh(items));
  const acc = hexInt(EL[G.chapterInfo.cal.el].c);
  for (const rr of [12, 24, 36, R - 1.5]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(rr - 0.18, rr + 0.18, 72), new THREE.MeshBasicMaterial({ color: acc, transparent: true, opacity: rr > 40 ? 0.5 : 0.2, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; g.add(ring);
  }
}
// ----- army battles -----
function armySetup(pack) {
  G.armyCmd = null; G.armyRout = false; G.artT = 9 + Math.random() * 5; G.momN = 0;
  if (pack.enc !== 'army') return;
  // a faction that calls you friend sends a company to stand with you
  let best = null;
  for (const f of FACTIONS) { if (f.id === pack.fid && pack.npc) continue; const v = facRep(f.id); if (v >= 10 && (!best || v > facRep(best.id))) best = f; }
  if (best) {
    const n = facRep(best.id) >= 30 ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const ch = soldierChar(best.id, 60 + i, pack.level, 'ar' + pack.id), a = makeAlly(ch);
      a.m = buildHumanoid(facLook(ch, false)); a.mesh = a.m.g; a.temp = true;
      a.pos.set(-12 + i * 4, 0, 20 + (i % 2) * 2.5);
      G.allies.push(a); G.combatGroup.add(a.mesh); G.combatGroup.add(a.bar);
    }
    toast(best.n + ' sends a company to fight beside you.');
  }
}
function formationPos(i, n) { // ranks of eight, facing the player
  const per = 8, row = Math.floor(i / per), inRow = Math.min(per, n - row * per), c = i % per;
  return { x: (c - (inRow - 1) / 2) * 3.4 + (Math.random() - 0.5) * 0.8, z: -(11 + row * 4.2 + Math.random() * 0.8) };
}
function tickArmy(dt) {
  const pack = G.encPack; if (!pack || (pack.enc !== 'army' && pack.enc !== 'war') || G.state !== 'combat') return;
  // momentum: every five kills steadies the player
  if (G.kills >= (G.momN || 0) + 5) {
    G.momN = (G.momN || 0) + 5; const P = G.P;
    P.mana = Math.min(P.maxMana, P.mana + P.maxMana * 0.12); P.stam = Math.min(P.maxStam, P.stam + P.maxStam * 0.5); P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.04);
    fxText(P, 'MOMENTUM ×' + G.momN, '#ffe08a', true); sfx('pick');
  }
  // the commander: when the warlord falls the rest of the wave breaks
  const cmd = G.armyCmd;
  if (cmd && cmd.dead && !G.armyRout) {
    G.armyRout = true; banner('The warlord falls', 'Their line breaks — finish them', 2800); sfx('level');
    for (const e of G.enemies) if (!e.dead && e !== cmd) { e.hp = Math.max(1, e.hp * 0.5); e.buffs.slow = 20; e.atk *= 0.75; }
  }
  // artillery from beyond the field
  G.artT -= dt;
  if (G.artT <= 0 && G.enemies.some((e) => !e.dead)) {
    G.artT = 10 + Math.random() * 6;
    const P = G.P, lv = pack.level, dmg = (6 + lv * 3.1) * 1.6;
    toast('Incoming — move!');
    for (let i = 0; i < 4; i++) telegraph(P.pos.x + (Math.random() - 0.5) * 16, P.pos.z + (Math.random() - 0.5) * 16, 3.6, 1.7 + i * 0.25, 0xffa040, dmg, null);
  }
}
const WAVE_LINES = ['The first line advances', 'The second line advances', 'Their veterans take the field', 'The reserves are committed', 'The last of them come on'];

// ----- voices that are actually heard -----
const TTS = { fail: 0, ok: 0, primed: false, keep: [] };
function primeSpeech() {
  if (TTS.primed) return; TTS.primed = true;
  try {
    if (typeof speechSynthesis === 'undefined') return;
    speechSynthesis.getVoices();
    const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u);
  } catch (e) {}
}
// a small formant voice: used when the device will not speak, so a bark is never silent
const VOWF = { a: [800, 1200], e: [500, 1900], i: [320, 2300], o: [500, 900], u: [350, 800], y: [320, 2100] };
function vocalize(text, who) {
  if (G.mute) return;
  const ac = audioCtx(); if (!ac) return;
  try {
    if (ac.state === 'suspended' && ac.resume) ac.resume();
    const key = hashStr(String((who && (who.id || who.name)) || 'x')) >>> 0, race = who && (who.race || (typeof RACE_BY_ID !== 'undefined' && RACE_BY_ID[who.raceId]));
    const sc = race ? race.sc : 1, f0 = clamp(150 - (sc - 1) * 170 + ((key >> 3) % 9 - 4) * 9, 70, 300);
    const words = String(text).toLowerCase().replace(/[^a-z\s!?]/g, '').split(/\s+/).filter(Boolean).slice(0, 9);
    const excl = /!/.test(text), out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
    let t = ac.currentTime + 0.03;
    words.forEach((w, wi) => {
      const syl = w.match(/[aeiouy]+/g) || ['a'];
      syl.slice(0, 3).forEach((s, si) => {
        const v = VOWF[s[0]] || VOWF.a, dur = 0.1 + Math.min(0.08, s.length * 0.03), last = wi === words.length - 1 && si === Math.min(syl.length, 3) - 1;
        const o = ac.createOscillator(); o.type = 'sawtooth';
        const pf = f0 * (excl ? 1.18 : 1) * (1 + 0.1 * Math.sin(wi * 1.7 + si)) * (last ? (excl ? 1.12 : 0.86) : 1);
        o.frequency.setValueAtTime(pf * 1.04, t); o.frequency.linearRampToValueAtTime(pf * 0.96, t + dur);
        const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.02); g.gain.setValueAtTime(0.5, t + dur - 0.03); g.gain.linearRampToValueAtTime(0.0001, t + dur);
        for (const [fi, ff] of v.entries()) { const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff; bp.Q.value = fi === 0 ? 6 : 9; const fg = ac.createGain(); fg.gain.value = fi === 0 ? 1 : 0.6; o.connect(bp); bp.connect(fg); fg.connect(g); }
        g.connect(out); o.start(t); o.stop(t + dur + 0.02);
        t += dur + 0.012;
      });
      t += 0.05;
    });
  } catch (e) {}
}
// speak aloud; if the device's speech never starts, fall back to the synthetic voice
function speak(text, who, urgent) {
  if (G.mute || G.voice === false || !text) return;
  if (!voiceOn()) { if (G.voice !== false && !G.mute) vocalize(text, who); return; }
  if (TTS.fail >= 2 && TTS.ok === 0) { vocalize(text, who); return; }
  try {
    const clean = String(text).replace(/[“”"]/g, '').slice(0, 320);
    const u = new SpeechSynthesisUtterance(clean);
    const key = hashStr(String((who && (who.id || who.name)) || 'x')) >>> 0, race = who && (who.race || RACE_BY_ID[who.raceId]);
    const vs = (speechSynthesis.getVoices() || []).filter((v) => /^en/i.test(v.lang));
    if (vs.length) u.voice = vs[key % vs.length];
    const sc = race ? race.sc : 1;
    u.pitch = clamp(1.05 - (sc - 1) * 1.6 + ((key >> 3) % 7 - 3) * 0.07, 0.3, 1.8);
    u.rate = clamp((urgent ? 1.12 : 1) + ((key >> 6) % 5 - 2) * 0.05, 0.85, 1.25); u.volume = 1;
    let started = false, done = false;
    const fb = () => { if (done || started) return; done = true; TTS.fail++; vocalize(clean, who); };
    u.onstart = () => { started = true; TTS.ok++; };
    u.onerror = fb;
    TTS.keep.push(u); if (TTS.keep.length > 6) TTS.keep.shift(); // keep a reference so the browser does not drop it
    const go = () => { try { if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) { fb(); } };
    if (urgent && (speechSynthesis.speaking || speechSynthesis.pending)) { speechSynthesis.cancel(); setTimeout(go, 80); } else go();
    setTimeout(() => { if (!started && !speechSynthesis.speaking) fb(); }, 1100);
  } catch (e) { vocalize(text, who); }
}
Object.assign(BARKS, {
  stagger: ['It is down — hit it now!', 'Now! Everything you have!'],
  kill: ['One less!', 'That one is finished!'],
  colossus: ['By every god — look at the size of it!', 'Stay out from under its feet!'],
  army: ['Shields up! Here they come!', 'Hold together! Do not let them split us!'],
});
function bark(a, type, o) {
  if ((G.barkT || 0) > 0 || !a || !BARKS[type]) return;
  G.barkT = 6 + Math.random() * 4;
  const rng = new RNG(Date.now() & 0xffffff);
  const line = rng.pick(BARKS[type]).replace('%N', (o && o.n) || 'big one').replace('%A', (o && o.a) || 'someone');
  toast(a.name.split(' ')[0] + ': “' + line + '”');
  speak(line, a.ch || a, true);
}

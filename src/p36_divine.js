// ---------- landmarks you cannot walk through, films that pull back, a look at the boss below, a gate prompt, divine relic skills ----------
// ----- landmarks are solid -----
{
  const bl = buildLandmark;
  buildLandmark = function (d) {
    const b = bl(d);
    let R = 12; for (const c of b.cols) R = Math.max(R, Math.hypot(c.x - d.x, c.z - d.z) + c.r);
    d.R = R; b.R = R;
    try { const box = new THREE.Box3().setFromObject(b.group); if (isFinite(box.max.y)) d.top = box.max.y; } catch (e) {}
    if (!d.top || !isFinite(d.top)) d.top = (d.y || 0) + R * 1.5;
    return b;
  };
  const cw = collideWorld;
  collideWorld = function (pos, r) { cw(pos, r); if (typeof collideLandmarks === 'function' && LMCOL.length) collideLandmarks(pos, r); };
  lmNear = function (P) {
    if (G.state !== 'explore' || G.graceT > 0) return null;
    for (const [k, b] of LMB) {
      if (!b || G.dgDone.has('L' + b.d.key)) continue;
      if (Math.hypot(P.pos.x - b.d.x, P.pos.z - b.d.z) < Math.max(46, (b.d.R || 30) + 12)) return b.d;
    }
    return null;
  };
}
// ----- landmark films: every shot starts close and pulls back -----
function lmDims(d) { const gy = heightAt(d.x, d.z), R = d.R || 30, H = Math.max(25, (d.top || gy + R * 1.5) - gy); return { gy, R, H }; }
function pullOrbit(d, a0, a1, r0, r1, h0, h1, l0, l1) { // radius, height and look height all ease from the first value to the second
  const { gy } = lmDims(d);
  return (k) => {
    const e = k * k * (3 - 2 * k), ang = lerp(a0, a1, e), rad = lerp(r0, r1, e), x = d.x + Math.cos(ang) * rad, z = d.z + Math.sin(ang) * rad;
    return [x, Math.max(heightAt(x, z) + 2.5, gy + lerp(h0, h1, e)), z, d.x, gy + lerp(l0, l1, e), d.z];
  };
}
landmarkShots = function (d, entering) {
  const r = CUT_RNG(), { R, H } = lmDims(d), a0 = r.range(0, TAU), shots = [];
  const find = LM_FIND[d.biome] || LM_GENERIC;
  // 1: at its foot, looking up — then backing away
  shots.push({ cam: pullOrbit(d, a0, a0 + 0.35, R + 6, R * 1.9 + 14, 3, H * 0.35, H * 0.55, H * 0.45), line: entering ? r.pick(LM_GENERIC.slice(4)) : d.name + '. ' + r.pick(find), d: 5.2 });
  // 2: halfway up, drifting round and out
  shots.push({ cam: pullOrbit(d, a0 + 1.6, a0 + 2.4, R * 1.3 + 8, R * 2.6 + 20, H * 0.5, H * 0.75, H * 0.6, H * 0.4), line: r.pick(LM_GENERIC), d: 5 });
  if (!entering) {
    // 3: the grand reveal — far out and high, the whole thing against the sky
    shots.push({ cam: pullOrbit(d, a0 + 3.4, a0 + 3.8, R * 2.4 + 20, R * 4.2 + 50, H * 0.7, H * 1.25, H * 0.5, H * 0.3), line: r.pick(LM_GENERIC), d: 5.4 });
    return shots;
  }
  return shots;
};
// ----- the boss, waiting in its arena far below: a small diorama built for the film -----
function bossDiorama(pack) {
  const T = BIOMES[pack.theme] || BIOMES.crypt || {}, g = new THREE.Group(), fam = pack.bossFam, cx = pack.x + 0, cz = pack.z + 0, cy = heightAt(pack.x, pack.z) - 520;
  g.position.set(cx, cy, cz);
  const mat = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c, fog: false }, o || {}));
  const floorC = T.col ? shade(T.col, 0.55) : '#3a3430', wallC = T.col ? shade(T.col, 0.3) : '#1a1614';
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 1, 40), mat(floorC)); floor.position.y = -0.5; g.add(floor);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(34, 24, 16), mat(wallC, { side: THREE.BackSide })); dome.position.y = -2; g.add(dome);
  const acc = fam.acc || '#ff6040', lights = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, x = Math.cos(a) * 15, z = Math.sin(a) * 15, h = 9 + (i % 3) * 3;
    const p = new THREE.Mesh(GEO.cyl8 || new THREE.CylinderGeometry(1, 1, 1, 8), mat(shade(floorC, 0.8))); p.scale.set(1.3, h, 1.3); p.position.set(x, h / 2, z); g.add(p);
    if (i % 2 === 0) { const f = new THREE.Mesh(GEO.sph || new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: acc, fog: false })); f.scale.set(0.6, 0.9, 0.6); f.position.set(x * 0.85, 2.2, z * 0.85); g.add(f); }
  }
  for (let i = 0; i < 3; i++) { const L = new THREE.PointLight(acc, 2.2, 40); const a = i * 2.1; L.position.set(Math.cos(a) * 9, 6, Math.sin(a) * 9); g.add(L); lights.push(L); }
  const top = new THREE.PointLight('#c8d0ff', 1.2, 50); top.position.set(0, 18, 0); g.add(top);
  // runes on the floor around the boss
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, rune = new THREE.Mesh(GEO.box || new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: acc, fog: false })); rune.scale.set(0.5, 0.05, 2.4); rune.position.set(Math.cos(a) * 6, 0.03, Math.sin(a) * 6); rune.rotation.y = -a; g.add(rune); }
  let m = null; try { m = buildMonster(fam, 1.7, new RNG(fam.seed)); m.g.position.set(0, 0, 0); m.g.scale.multiplyScalar(1.15); g.add(m.g); } catch (e) { m = null; }
  G.scene.add(g);
  return { g, m, cy, cx, cz, t: 0, dispose() { if (g.parent) g.parent.remove(g); } };
}
function bossShots(pack, dio) {
  const r = CUT_RNG(), fam = pack.bossFam, H = 3.2 * 1.15 * (fam.sc || 1.7) * 0.6 + 2, pool = MEGA_VOICE[fam._deco] || MEGA_VOICE.spikes;
  const look = (rad, h, a0, a1, lh) => (k) => {
    dio.t += 1 / 60; if (dio.m) try { animateModel(dio.m, dio.t, 0, 1 / 60); if (dio.m.spin) dio.m.spin.rotation.y += 0.02; } catch (e) {}
    const e = k * k * (3 - 2 * k), ang = lerp(a0, a1, e);
    return [dio.cx + Math.cos(ang) * rad(e), dio.cy + h(e), dio.cz + Math.sin(ang) * rad(e), dio.cx, dio.cy + lh, dio.cz];
  };
  const a = -Math.PI / 2 + r.range(-0.4, 0.4); // the boss faces -z, so the camera starts in front of it
  return [
    { cam: look((e) => lerp(17, 12, e), (e) => lerp(9, 5, e), a + 0.9, a + 0.4, H * 0.6), line: 'Far below, in a hall no living eye has seen, something stirs: ' + fam.name + '.', d: 5 },
    { cam: look((e) => lerp(5.5, 8.5, e), (e) => lerp(1.2, 2.2, e), a - 0.15, a + 0.15, H * 0.8), who: fam.name, line: r.pick(pool), col: '#ff9ad0', voice: { name: fam.name, race: { sc: 1.6 } }, d: 4.6 },
  ];
}
// ----- going down: film (first time), then a question at the gate -----
const LM_FILMED = new Set();
function lmGate(pack) {
  const d = pack.dg, s = ext().mega[d.key] || 0;
  G.paused = true; G.dialog = { lmgate: pack, data: { name: d.name, id: 'lmgate' } };
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  $('dialog').classList.remove('hidden');
  $('dwho').textContent = d.name; $('dsub').textContent = d.rooms + ' chambers • ' + (BIOMES[d.theme] ? BIOMES[d.theme].n : 'the Depths') + ' • recommended level ' + pack.level;
  const lines = d.kingdom ? ['The walls of ' + d.name.replace('Siege of ', '') + ' loom over you. Their sentries have seen you.', 'Somewhere inside, ' + pack.bossFam.name + ' is already calling the garrison to arms.'] : ['The way down is open. Cold air breathes up from the dark.', 'The stairs vanish into the earth. Somewhere below, ' + pack.bossFam.name + ' waits.', 'Your companions check their straps and blades and look to you.'];
  dlgText(lines[0] + ' ' + lines[1] + (s ? '\n\nYour camp at chamber ' + s + ' is still standing.' : '') + '\n\nAre you ready to enter?', [[(d.kingdom ? 'Storm the gates' : 'Enter the Depths') + (s ? ' (resume at chamber ' + (s + 1) + ')' : ''), 'lmgo'], ['Watch the descent again', 'lmfilm'], ['Not yet', 'leave']]);
}
{
  const se = startEncounter;
  startEncounter = function (pack) {
    if (!pack || !pack.mega || pack.gateOk || G.cutsOff || G.state !== 'explore') return se(pack);
    pack.filmed = true; // the older descent film is replaced by this one
    if (G.cut) return;
    if (!LM_FILMED.has(pack.dg.key) || pack.refilm) { LM_FILMED.add(pack.dg.key); playLmDescent(pack); return; }
    lmGate(pack);
  };
  const dc = dialogClick;
  dialogClick = function (e) {
    const g = G.dialog && G.dialog.lmgate;
    if (g) {
      const t = e.target.closest('[data-d]'); if (!t) return;
      const a = t.dataset.d;
      if (a === 'lmgo') { closeDialog(); g.gateOk = true; G.graceT = 0; startEncounter(g); return; }
      if (a === 'lmfilm') { closeDialog(); g.refilm = true; startEncounter(g); g.refilm = false; return; }
      closeDialog(); G.graceT = 3; return;
    }
    return dc(e);
  };
}
function playLmDescent(pack) {
  const b = LMB.get(pack.dg.key.slice(1)), d = b && b.d ? b.d : { x: pack.x, z: pack.z, biome: pack.dg.biome, name: pack.dg.name, R: 30 };
  bossStyle(pack.bossFam);
  let dio = null; try { dio = bossDiorama(pack); } catch (e) { dio = null; }
  const shots = landmarkShots(d, true);
  if (dio) for (const s of bossShots(pack, dio)) shots.push(s);
  if (G.party.length) { const c = G.party[0], r = CUT_RNG(), P = G.P, gy = heightAt(P.pos.x, P.pos.z); shots.push({ cam: camDolly([P.pos.x + 3.5, gy + 2.2, P.pos.z + 3.5], [P.pos.x + 2.2, gy + 1.9, P.pos.z + 1.8], [P.pos.x, gy + 1.7, P.pos.z]), who: c.name, line: r.pick(L_DEPTH_PARTY), col: '#9ff0b0', voice: c }); }
  playCut(shots, () => { if (dio) dio.dispose(); if (G.state === 'explore') lmGate(pack); });
}
// =============================== divine relic skills ===============================
// Found only in the landmark Depths. Each does several things at once. One is carried at a time on its own key (F).
const DIVINE = {
  pyrewall: { n: 'Wall of Pyres', el: 'fire', cd: 45, d: 'raises a wall of burning pyres that sears anything crossing it and hurls fireballs at your foes for 9 seconds' },
  seraph: { n: 'Seraph Warden', el: 'radiant', cd: 50, d: 'calls down a winged guardian that fights at your side and pulses healing light over the party' },
  spire: { n: 'Storm Spire', el: 'storm', cd: 42, d: 'drives a lightning spire into the ground that chains bolts between foes and quickens every ally near it' },
  starfall: { n: 'Starfall', el: 'void', cd: 48, d: 'tears open the sky over an area: falling stars hammer it for five seconds' },
  sanctuary: { n: 'Sanctuary of Dawn', el: 'radiant', cd: 55, d: 'a dome of light: allies inside take half damage and heal, enemies are thrown out of it' },
  choir: { n: 'Choir of Blades', el: 'steel', cd: 44, d: 'six singing blades orbit you, cutting anything close and flying out at distant foes' },
  eclipse: { n: 'Eclipse', el: 'shadow', cd: 46, d: 'darkness falls: every foe nearby is cursed and loses sight of you while your blows land far harder' },
  rootheart: { n: 'Heart of the Old Wood', el: 'venom', cd: 46, d: 'roots erupt and hold an area, crushing and stunning foes and feeding their life to your party' },
  maelstrom: { n: 'Maelstrom', el: 'tide', cd: 44, d: 'a whirlpool drags foes into its centre, grinding them, then bursts with a tidal blast' },
  phoenix: { n: 'Phoenix Covenant', el: 'fire', cd: 70, d: 'a burst of holy fire; for 25 seconds the first of your party to fall rises again in flames' },
};
for (const k in DIVINE) { SHAPES['dv_' + k] = { n: [DIVINE[k].n], cd: DIVINE[k].cd, pw: 1, d: DIVINE[k].d }; SHAPE_ANIM['dv_' + k] = 'cast'; }
const DIV_BY_EL = { fire: ['pyrewall', 'phoenix'], radiant: ['seraph', 'sanctuary'], storm: ['spire'], void: ['starfall'], steel: ['choir'], shadow: ['eclipse'], venom: ['rootheart'], earth: ['rootheart', 'choir'], tide: ['maelstrom'], frost: ['starfall', 'maelstrom'], blood: ['eclipse', 'phoenix'] };
function dvs() { const e = ext(); e.div = e.div || { list: [], eq: 0 }; return e.div; }
function makeDivine(seed, el, where) {
  const r = new RNG(hashStr(String(seed))), pool = (DIV_BY_EL[el] || []).concat(Object.keys(DIVINE)), k = r.chance(0.6) && DIV_BY_EL[el] ? r.pick(DIV_BY_EL[el]) : r.pick(Object.keys(DIVINE));
  const D = DIVINE[k], have = dvs().list.map((s) => s.k);
  let kk = k; if (have.includes(kk)) { const free = Object.keys(DIVINE).filter((x) => !have.includes(x)); if (free.length) kk = r.pick(free); }
  const DD = DIVINE[kk];
  return { k: kk, shape: 'dv_' + kk, name: DD.n, base: DD.n, el: DD.el, mods: [], tier: 1, power: 1.6, cd: DD.cd, res: 'none', cost: 0, divine: true, from: where, seed: r.int(1, 1e9) };
}
function grantDivine(sk) {
  const D = dvs(); if (D.list.some((s) => s.k === sk.k)) { G.gold += 200; toast('You already know ' + sk.name + ' — the relic crumbles into 200 gold.'); return false; }
  D.list.push(sk); D.eq = D.list.length - 1; saveGame(); sfx('level');
  banner('Divine skill: ' + sk.name, sk.from + (G.touch ? ' — tap the Divine button to unleash it' : ' — press F to unleash it'), 5200);
  return true;
}
function divLevel() { return G.P ? G.P.ch.level : 1; }
function dvPow(c) { return (c.atk || 10) * (1 + divLevel() * 0.015); }
G.dvo = [];
function dvAdd(o) { o.t = 0; G.dvo.push(o); return o; }
function nearestFoe(c, x, z, max, not) { let b = null, bd = max; for (const t of foesOf(c)) { if (!alive(t) || (not && not.has(t))) continue; const d = Math.hypot(t.pos.x - x, t.pos.z - z); if (d < bd) { bd = d; b = t; } } return b; }
function aimPoint(c, aim, dist) { const [fx, fz] = fwdOf(c.yaw); return aim ? { x: aim.x, z: aim.z } : { x: c.pos.x + fx * dist, z: c.pos.z + fz * dist }; }
function zap(c, a, t, mult, el) { fxBeam(a, center(t), elHex(el)); dealHit(c, t, mult, { el, mods: [], tier: 1, power: mult, shape: 'divine' }, 0, 0); }
const DV_CAST = {
  pyrewall(c, sk, aim) {
    const p = aimPoint(c, aim, 7), [fx, fz] = fwdOf(c.yaw), px = -fz, pz = fx, pyres = [];
    for (let i = -2; i <= 2; i++) pyres.push({ x: p.x + px * i * 2.4, z: p.z + pz * i * 2.4, cd: 0.4 + (i + 2) * 0.25 });
    runeCircle(p.x, p.z, 7, 0xff7a30, 1.2);
    dvAdd({ life: 9, tick(dt, o) {
      for (const y of pyres) {
        if ((o.t * 4 | 0) !== ((o.t - dt) * 4 | 0)) fxSprite({ x: y.x, y: groundY(y.x, y.z) + 1.3, z: y.z }, EL_TILE.fire, 0xff8a3a, 3.2, 0.45);
        for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - y.x, t.pos.z - y.z) < 1.8 + t.r && !(t._pyre > G.time)) { t._pyre = G.time + 0.8; dealHit(c, t, 0.45 * sk.power, sk, 0, 0); addDot(t, c, dvPow(c) * 0.25, 3, 'fire'); }
        y.cd -= dt;
        if (y.cd <= 0) { y.cd = 1.3; const t = nearestFoe(c, y.x, y.z, 24); if (t) { const o3 = { x: y.x, y: groundY(y.x, y.z) + 2.2, z: y.z }; shoot(c, o3, dir3(o3, t), { el: 'fire', speed: 22, mult: 0.7 * sk.power, sk, size: 0.45, aoe: 2.2, life: 2 }); } }
      }
    } });
    sfx('boom'); return true;
  },
  seraph(c, sk) {
    const n0 = G.allies.length;
    castSummon(c, { shape: 'summon', el: 'radiant', mods: ['wide'], tier: 3, name: 'Seraph' }, { x: c.pos.x, y: c.pos.y, z: c.pos.z }, 0xffe08a, 1);
    const mine = G.allies.slice(n0).filter((a) => a.kind === 'minion');
    if (!mine.length) return true;
    const S = mine[0]; S.name = 'Seraph Warden'; S.maxHp *= 1.8; S.hp = S.maxHp; S.atk *= 1.5; S.life = 22; S.mesh.scale.multiplyScalar(1.25);
    for (const x of mine.slice(1)) { x.life = 0.01; }
    dvAdd({ life: 22, cd: 0.5, tick(dt, o) {
      if (S.dead) { o.t = o.life; return; }
      if (G.time % 0.5 < dt) fxSprite({ x: S.pos.x, y: S.pos.y + S.h + 0.6, z: S.pos.z }, EL_TILE.radiant, 0xffe08a, 2, 0.5);
      o.cd -= dt; if (o.cd > 0) return; o.cd = 2.5;
      runeCircle(S.pos.x, S.pos.z, 9, 0xffe08a, 0.8);
      for (const f of friendsOf(c)) if (alive(f) && f !== S && Math.hypot(f.pos.x - S.pos.x, f.pos.z - S.pos.z) < 10) { heal(f, f.maxHp * 0.06 + dvPow(c) * 0.3); fxSprite(center(f), 6, 0xffe08a, 1.6, 0.5); }
    } });
    toast('A Seraph Warden descends.'); sfx('level'); return true;
  },
  spire(c, sk, aim) {
    const p = aimPoint(c, aim, 6), gy = groundY(p.x, p.z), top = { x: p.x, y: gy + 5, z: p.z };
    let m = null; try { m = new THREE.Mesh(GEO.cone, new THREE.MeshBasicMaterial({ color: 0x9ad8ff })); m.scale.set(0.5, 5, 0.5); m.position.set(p.x, gy + 2.5, p.z); G.fxGroup.add(m); } catch (e) {}
    dvAdd({ life: 10, cd: 0, end() { if (m && m.parent) m.parent.remove(m); }, tick(dt, o) {
      if (G.time % 0.3 < dt) fxSprite(top, EL_TILE.storm, 0x9ad8ff, 2.2, 0.3);
      for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 9) f.buffs.haste = Math.max(f.buffs.haste || 0, 0.5);
      o.cd -= dt; if (o.cd > 0) return; o.cd = 0.9;
      const hit = new Set(); let from = top;
      for (let j = 0; j < 3; j++) { const t = nearestFoe(c, from.x, from.z, j ? 10 : 16, hit); if (!t) break; hit.add(t); zap(c, from, t, (0.55 - j * 0.1) * sk.power, 'storm'); if (Math.random() < 0.3) t.buffs.stun = Math.max(t.buffs.stun, t.boss ? 0.2 : 0.6); from = center(t); }
      if (hit.size) sfx('hit');
    } });
    runeCircle(p.x, p.z, 9, 0x9ad8ff, 1.2); sfx('cast'); return true;
  },
  starfall(c, sk, aim) {
    const p = aimPoint(c, aim, 10);
    runeCircle(p.x, p.z, 9, 0xb08aff, 5.2);
    dvAdd({ life: 5, cd: 0, tick(dt, o) {
      o.cd -= dt; if (o.cd > 0) return; o.cd = 0.3;
      const t = Math.random() < 0.6 ? nearestFoe(c, p.x, p.z, 9) : null;
      const a = Math.random() * TAU, rr = Math.random() * 8, x = t ? t.pos.x + (Math.random() - 0.5) * 2 : p.x + Math.cos(a) * rr, z = t ? t.pos.z + (Math.random() - 0.5) * 2 : p.z + Math.sin(a) * rr;
      const from = { x: x - 3, y: groundY(x, z) + 22, z: z - 2 }, to = { x, y: groundY(x, z), z }, L = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
      shoot(c, from, { x: (to.x - from.x) / L, y: (to.y - from.y) / L, z: (to.z - from.z) / L }, { el: 'void', speed: 34, mult: 0.75 * sk.power, sk, size: 0.7, aoe: 2.8, life: 1.5 });
    } });
    sfx('cast'); return true;
  },
  sanctuary(c, sk) {
    const x = c.pos.x, z = c.pos.z, R = 7.5;
    dvAdd({ life: 8, tick(dt, o) {
      if ((o.t * 2 | 0) !== ((o.t - dt) * 2 | 0)) runeCircle(x, z, R, 0xfff0b0, 0.6);
      for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < R) { f.buffs.sanct = Math.max(f.buffs.sanct || 0, 0.3); heal(f, f.maxHp * 0.025 * dt); }
      for (const t of foesOf(c)) if (alive(t)) { const dx = t.pos.x - x, dz = t.pos.z - z, d = Math.hypot(dx, dz) || 1; if (d < R + t.r && !t.boss) { t.kb.set((dx / d) * 9, 0, (dz / d) * 9); t.buffs.slow = Math.max(t.buffs.slow || 0, 1.5); } }
    } });
    fxRing({ x, y: groundY(x, z), z }, R, 0xfff0b0, 0.8); sfx('level'); return true;
  },
  choir(c, sk) {
    const n = 6, last = new Map();
    dvAdd({ life: 10, cd: 1.2, tick(dt, o) {
      const R = 3, spin = o.t * 3.2;
      for (let i = 0; i < n; i++) {
        const a = spin + (i / n) * TAU, x = c.pos.x + Math.cos(a) * R, z = c.pos.z + Math.sin(a) * R;
        if ((o.t * 10 | 0) !== ((o.t - dt) * 10 | 0)) fxSprite({ x, y: c.pos.y + 1.3, z }, EL_TILE.steel, 0xd8e0f0, 1.1, 0.12);
      }
      for (const t of foesOf(c)) if (alive(t)) { const d = Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z); if (d < R + 1 + t.r && (last.get(t) || 0) < G.time) { last.set(t, G.time + 0.45); dealHit(c, t, 0.32 * sk.power, sk, 0, 0); } }
      o.cd -= dt; if (o.cd > 0) return; o.cd = 1.4;
      const t = nearestFoe(c, c.pos.x, c.pos.z, 22); if (t && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) > 5) { const s = { x: c.pos.x, y: c.pos.y + 1.4, z: c.pos.z }; shoot(c, s, dir3(s, t), { el: 'steel', speed: 30, mult: 0.6 * sk.power, sk, size: 0.35, long: 3, pierce: true, life: 1.2 }); }
    } });
    sfx('swing'); return true;
  },
  eclipse(c, sk) {
    runeCircle(c.pos.x, c.pos.z, 18, 0x6a3aa0, 1.6);
    for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 18) {
      const bs = t.boss ? 0.5 : 1; t.buffs.weak = Math.max(t.buffs.weak || 0, 8 * bs); t.buffs.expose = Math.max(t.buffs.expose || 0, 8 * bs);
      if (t.ai && t.ai.tgt === c) { t.ai.tgt = null; t.ai.retarget = 3; } fxSprite(center(t), EL_TILE.shadow, 0x8a5ac8, 2, 0.6);
    }
    c.buffs.veil = 6; G.shake = Math.max(G.shake, 0.15);
    dvAdd({ life: 6, tick(dt) { for (const t of foesOf(c)) if (t.ai && t.ai.tgt === c && !t.boss) { t.ai.tgt = null; t.ai.retarget = 1; } } });
    try { document.body.classList.add('eclipse'); setTimeout(() => document.body.classList.remove('eclipse'), 6000); } catch (e) {}
    sfx('cast'); return true;
  },
  rootheart(c, sk, aim) {
    const p = aimPoint(c, aim, 8), R = 7;
    runeCircle(p.x, p.z, R, 0x6ad06a, 7.2);
    dvAdd({ life: 7, cd: 0, tick(dt, o) {
      for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < R + t.r) t.buffs.slow = Math.max(t.buffs.slow || 0, 0.5);
      o.cd -= dt; if (o.cd > 0) return; o.cd = 1;
      let total = 0;
      for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < R + t.r) {
        total += dealHit(c, t, 0.4 * sk.power, sk, 0, 0) || 0; if (Math.random() < 0.35) t.buffs.stun = Math.max(t.buffs.stun, t.boss ? 0.25 : 0.8);
        fxSprite({ x: t.pos.x, y: t.pos.y + 0.6, z: t.pos.z }, EL_TILE.venom, 0x6ad06a, 1.8, 0.5);
      }
      const fr = friendsOf(c).filter(alive); if (total && fr.length) for (const f of fr) heal(f, (total * 0.4) / fr.length + 1);
    } });
    sfx('boom'); return true;
  },
  maelstrom(c, sk, aim) {
    const p = aimPoint(c, aim, 9), R = 9;
    dvAdd({ life: 6, cd: 0, tick(dt, o) {
      if ((o.t * 3 | 0) !== ((o.t - dt) * 3 | 0)) runeCircle(p.x, p.z, R * (1 - (o.t % 1) * 0.5), 0x4a9ad8, 0.4);
      for (const t of foesOf(c)) if (alive(t)) { const dx = p.x - t.pos.x, dz = p.z - t.pos.z, d = Math.hypot(dx, dz); if (d < R + 3 && d > 0.6 && !t.boss) { const k = 7; t.kb.set((dx / d) * k - (dz / d) * 3, 0, (dz / d) * k + (dx / d) * 3); } }
      o.cd -= dt; if (o.cd > 0) return; o.cd = 0.5;
      for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < R) dealHit(c, t, 0.2 * sk.power, sk, 0, 0);
    }, end() {
      fxRing({ x: p.x, y: groundY(p.x, p.z), z: p.z }, R, 0x4a9ad8, 0.7); fxBurst({ x: p.x, y: groundY(p.x, p.z) + 1, z: p.z }, 0x4a9ad8, 30, 10); sfx('boom');
      for (const t of foesOf(c)) if (alive(t)) { const dx = t.pos.x - p.x, dz = t.pos.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < R) dealHit(c, t, 2.2 * sk.power, sk, dx / d, dz / d); }
      G.shake = Math.max(G.shake, 0.3);
    } });
    sfx('cast'); return true;
  },
  phoenix(c, sk) {
    fxRing({ x: c.pos.x, y: groundY(c.pos.x, c.pos.z), z: c.pos.z }, 8, 0xff7a30, 0.7); fxSprite(center(c), EL_TILE.fire, 0xffa040, 6, 0.8);
    for (const t of foesOf(c)) if (alive(t)) { const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 8) { dealHit(c, t, 1.4 * sk.power, sk, dx / d, dz / d); addDot(t, c, dvPow(c) * 0.3, 4, 'fire'); } }
    for (const f of friendsOf(c)) if (!f.dead) f.buffs.phoenix = 25;
    toast('The Phoenix Covenant burns over your party.'); sfx('boom'); return true;
  },
};
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    if (sk && sk.divine) { const f = DV_CAST[sk.k]; if (c.m) quickSwing(c.m, 'cast'); return f ? f(c, sk, aim) : false; }
    return cs(c, sk, dir, aim);
  };
  const h = hurt;
  hurt = function (t, dmg, src, o) {
    if (t && t.buffs) { if (t.buffs.sanct > 0) dmg *= 0.5; if (t.buffs.veil > 0) dmg *= 0.7; }
    if (src && src.buffs && src.buffs.veil > 0) dmg *= 1.45;
    return h(t, dmg, src, o);
  };
  const kl = kill;
  kill = function (e, src) {
    if (e && !e.dead && e.team === 'p' && e.buffs && e.buffs.phoenix > 0 && e.kind !== 'minion') {
      for (const f of friendsOf(e)) if (f.buffs) f.buffs.phoenix = 0;
      e.hp = e.maxHp * 0.5; e.down = false; if (e.m && e.m.g) e.m.g.rotation.z = 0;
      fxRing({ x: e.pos.x, y: groundY(e.pos.x, e.pos.z), z: e.pos.z }, 6, 0xff7a30, 0.8); fxSprite(center(e), EL_TILE.fire, 0xffa040, 5, 0.9);
      for (const t of foesOf(e)) if (alive(t) && Math.hypot(t.pos.x - e.pos.x, t.pos.z - e.pos.z) < 6) dealHit(e, t, 1.2, null, 0, 0);
      banner((e === G.P ? 'You rise' : e.name + ' rises') + ' from the ashes', 'The Phoenix Covenant is spent.', 2400); sfx('level');
      return;
    }
    return kl(e, src);
  };
  const ucb = updateCombat;
  updateCombat = function (dt) {
    ucb(dt);
    if (!G.inArena || G.cut || G.paused) return;
    for (let i = G.dvo.length - 1; i >= 0; i--) { const o = G.dvo[i]; o.t += dt; try { o.tick(dt, o); } catch (e) { if (G.dbg) console.log('dv err', e.message); } if (o.t >= o.life) { try { o.end && o.end(); } catch (e) {} G.dvo.splice(i, 1); } }
    for (const f of [G.P].concat(G.allies, G.enemies)) { const B = f && f.buffs; if (!B) continue; if (B.sanct > 0) B.sanct -= dt; if (B.veil > 0) B.veil -= dt; if (B.phoenix > 0) B.phoenix -= dt; }
    const P = G.P; if (P.dcd > 0) P.dcd -= dt;
  };
  const la = leaveArena;
  leaveArena = function () { for (const o of G.dvo) try { o.end && o.end(); } catch (e) {} G.dvo = []; if (G.P) G.P.dcd = 0; return la(); };
}
function useDivine() {
  const P = G.P, D = dvs(), sk = D.list[D.eq];
  if (!sk) { toast('No divine skill yet — they are found in the Depths below the great landmarks.'); return; }
  if (G.state !== 'combat' || !G.inArena || G.cut || G.paused) { cycleDivine(); return; }
  if (P.dcd > 0 || P.down || P.buffs.stun > 0) { if (P.dcd > 0) toast(sk.name + ' returns in ' + Math.ceil(P.dcd) + 's'); return; }
  P.dcd = sk.cd; P.swing = 0.35; P.swingMax = 0.35;
  assistAim(0.9);
  let aim = null; const t = G.enemies.find((e) => e === (P.tgt || null)) || nearestFoe(P, P.pos.x, P.pos.z, 30); if (t) aim = { x: t.pos.x, z: t.pos.z };
  banner(sk.name, null, 1400);
  castSkill(P, sk, aimVec(P), aim);
}
function cycleDivine() { const D = dvs(); if (D.list.length < 2) { if (D.list[0]) toast('Divine skill: ' + D.list[0].name); return; } D.eq = (D.eq + 1) % D.list.length; toast('Divine skill ready: ' + D.list[D.eq].name); saveGame(); }
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if ((e.code === 'KeyF' || e.code === 'Digit6') && G.P && !G.paused && !G.cut && !e.repeat && (G.state === 'combat' || G.state === 'explore')) useDivine(); });
function tickDivBtn() {
  let b = null; try { b = $('divbtn'); } catch (e) { b = null; }
  if (!b && typeof document !== 'undefined' && document.body && document.createElement) {
    try { b = document.createElement('button'); b.id = 'divbtn'; b.type = 'button'; b.onclick = (e) => { e && e.preventDefault && e.preventDefault(); useDivine(); }; b.addEventListener && b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); document.body.appendChild(b); } catch (e) { b = null; }
  }
  if (!b || !b.style) return;
  const D = dvs(), sk = D.list[D.eq], show = sk && G.state === 'combat' && G.inArena && !G.cut;
  b.style.display = show ? 'block' : 'none'; if (!show) return;
  const cd = G.P.dcd > 0 ? Math.ceil(G.P.dcd) : 0, txt = '✦ ' + (G.touch ? '' : 'F — ') + sk.name + (cd ? ' (' + cd + 's)' : '');
  if (b.textContent !== txt) b.textContent = txt;
  b.classList && b.classList.toggle('cd', !!cd);
}
{
  const uf = updateFx;
  updateFx = function (dt) { uf(dt); try { tickDivBtn(); } catch (e) {} };
}
// relics: claimed from the heart of each Depths (shrine praying was removed)
{
  const cm = campMenu;
  campMenu = function (text) {
    const pack = G.dialog && G.dialog.camp;
    if (false && pack && pack.mega && !(pack.prayed || {})[G.dgRoom]) {
      cm(text);
      try { const o = $('dopts'); o.insertAdjacentHTML('afterbegin', '<button class="btn" data-d="cshrine" style="border-color:#d8b04a;color:#ffe08a">✦ Pray at the shrine of the Depths</button>'); } catch (e) {}
      return;
    }
    return cm(text);
  };
  const cc = campClick;
  campClick = function (a) {
    const pack = G.dialog.camp;
    if (false && a === 'cshrine' && pack) {
      pack.prayed = pack.prayed || {}; pack.prayed[G.dgRoom] = true;
      const r = new RNG(hashStr(pack.dg.key + '|shrine|' + G.dgRoom + '|' + G.seed));
      if (r.chance(0.55)) { const sk = makeDivine(pack.dg.key + G.dgRoom + G.seed, BIOMES[pack.theme] ? BIOMES[pack.theme].el : 'fire', 'The shrine of ' + pack.dg.name); const ok = grantDivine(sk); return campMenu(ok ? '✦ Light pours from the old stone into your hands. You have learned ' + sk.name + ': ' + DIVINE[sk.k].d + '.' : '“The shrine gives you something you already carry. It turns to gold in your palm.”'); }
      const g = 60 + G.P.ch.level * 8; G.gold += g; G.P.hp = G.P.maxHp; return campMenu('The shrine is silent tonight, but warmth washes over you. Fully healed, and ' + g + ' gold in old offerings lies at its foot.');
    }
    return cc(a);
  };
  const pd = onPackDefeated;
  onPackDefeated = function (pack) {
    pd(pack);
    if (pack && pack.mega && pack.dg) {
      const sk = makeDivine(pack.dg.key + '|heart|' + G.seed, BIOMES[pack.theme] ? BIOMES[pack.theme].el : 'radiant', 'The heart of ' + pack.dg.name);
      setTimeout(() => grantDivine(sk), 2600);
    }
  };
}
// the skills tab lists divine skills and lets you pick which one you carry
{
  const rm = renderMenu;
  renderMenu = function (tab) {
    rm(tab);
    if (tab !== 'skills') return;
    const D = dvs(); let h = '<h3 style="margin-top:14px;color:#ffe08a">✦ Divine skills</h3>';
    if (!D.list.length) h += '<p class="hint">Divine skills are relics found only in the Depths beneath the great landmarks — claim one from the heart of each Depths you clear. You carry one at a time on its own key (F).</p>';
    D.list.forEach((s, i) => { h += '<div class="skl"' + (i === D.eq ? ' style="border-color:#d8b04a"' : '') + '><b style="color:' + EL[s.el].c + '">✦ ' + esc(s.name) + ' <span class="tag">Divine</span><span class="tag">' + s.cd + 's</span>' + (i === D.eq ? '<span class="tag">Carried</span>' : '') + '</b>' + esc(DIVINE[s.k].d.charAt(0).toUpperCase() + DIVINE[s.k].d.slice(1)) + '. <span class="hint">' + esc(s.from || '') + '</span>' + (i !== D.eq ? ' <button class="btn alt" data-act="div:' + i + '">Carry this one</button>' : '') + '</div>'; });
    try { $('mbody').insertAdjacentHTML('beforeend', h); } catch (e) {}
  };
  const mc = menuClick;
  menuClick = function (e) {
    const t = e.target.closest && e.target.closest('[data-act]');
    if (t && String(t.dataset.act).indexOf('div:') === 0) { dvs().eq = +t.dataset.act.slice(4); saveGame(); renderMenu('skills'); return; }
    return mc(e);
  };
}
// companions: use their own divine relic? No — divine relics answer only to the one who claimed them.

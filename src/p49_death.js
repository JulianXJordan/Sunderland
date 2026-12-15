// ---------- the fallen: reviving costs two potions; a companion who falls three times in one battle dies for good ----------
const FALL_LIMIT = 3, REVIVE_COST = 2;
const DYING = {
  stoic: ['Tell my company… I held the line.', 'It is all right. I knew… one day…'],
  cheerful: ['Hey… do not make that face. You will be fine. You will… be fine.', 'Was it… a good adventure? Tell me it was.'],
  grim: ['Finally… quiet.', 'Do not… mourn me. Finish it.'],
  scholar: ['I never… finished the book…', 'So this is… what it is like. Fascinating…'],
  proud: ['Remember… my name. Say it… loud.', 'I fell… facing them. Tell them that.'],
  wry: ['Of all the… stupid ways to go…', 'Guess I… owe you that drink… forever.'],
  devout: ['I can see the light… it is warm…', 'Pray for me. Just once. For me.'],
  feral: ['Run with the pack… for me…', 'The hunt… goes on… without me…'],
};
const HERO_NO = ['NO!', 'No, no, no — stay with me!', 'Look at me. LOOK at me! Breathe!', 'Not you. Not like this!'];
const HERO_GRIEF = ['I am sorry. I am so sorry.', 'Rest. I will finish this. I swear it.', 'You should have run. Why did you not run?', 'I will carry you home. I promise.'];
const MOURN = ['{N} was the bravest of us. Always first through the door.', 'I will carry {N}’s blade from now on.', '{N} could make us laugh on the worst days. Who will do that now?', 'We should have been faster. We should have—', 'Rest now, {N}. We will finish what you started.', 'I keep expecting {N} to make some joke about this.', 'The world is smaller without {N} in it.'];
const EULOGY = ['We bury a friend today. {N} died so the rest of us could keep walking. We will not waste a single step.', '{N} stood with me when no one else would. Let the stone say so, for as long as stones last.', 'Sleep, {N}. When this is over, we will come back and tell you how it ended.'];
function fallenList() { const e = ext(); e.fallen = e.fallen || []; return e.fallen; }
// ----- reviving costs two potions now -----
useAllyPotion = function () {
  if (!G.inArena || G.state !== 'combat' || (G.potCd || 0) > 0) return;
  const a = allyPotionTarget(); if (!a) { toast('Your party is unhurt.'); return; }
  const cost = a.down ? REVIVE_COST : 1;
  if (G.potions < cost) { toast(a.down ? 'Reviving ' + a.name + ' takes ' + REVIVE_COST + ' potions.' : 'No potions left.'); return; }
  G.potions -= cost; G.potCd = 1.2;
  const was = a.down;
  if (a.down) { a.down = false; a.hp = a.maxHp * 0.35; if (a.m && a.m.g) a.m.g.rotation.z = 0; if (a.bar) a.bar.visible = true; fxText(a, 'REVIVED', '#7ff0a0', true); }
  else heal(a, a.maxHp * 0.45);
  fxSprite({ x: a.pos.x, y: a.pos.y + a.h * 0.6, z: a.pos.z }, 13, 0x7ff0a0, 2, 0.8); sfx('pick');
  partySay(a, was ? (a.falls >= FALL_LIMIT - 1 ? 'That was close… too close.' : 'I am back up!') : 'Thank you!');
};
// ----- counting the falls -----
{
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); for (const a of G.allies) if (a.kind === 'ally') a.falls = 0; if (keep !== true) G.fallenNow = []; };
  const kl = kill;
  kill = function (e, src) {
    const wasDown = e && (e.down || e.dead); kl(e, src);
    if (!e || wasDown || !e.down || e.kind !== 'ally' || !e.ch || !e.ch.comp || e.temp || e.ward) return;
    e.falls = (e.falls || 0) + 1;
    if (e.falls >= FALL_LIMIT) permaDeath(e, src);
    else { toast(e.name + ' is down! (' + e.falls + '/' + FALL_LIMIT + ' — revive with ' + REVIVE_COST + ' potions)'); if (e.falls === FALL_LIMIT - 1) banner(e.name + ' is badly hurt', 'One more fall and they will not get up again', 2400); }
  };
}
function permaDeath(a, src) {
  a.dead = true; a.down = true; a.perma = true; if (a.bar) a.bar.visible = false;
  const ch = a.ch, i = G.party.indexOf(ch); if (i >= 0) G.party.splice(i, 1);
  const P = G.P, pk = G.encPack, wx = pk && pk.x !== undefined ? pk.x : P.pos.x, wz = pk && pk.z !== undefined ? pk.z : P.pos.z, t = nearestTown(wx, wz);
  const per = (ch.comp && ch.comp.persona) || 'stoic', r = new RNG(hashStr(ch.name + G.time));
  const foe = src && src.name ? src.name : 'the enemy';
  const rec = { id: ch.comp ? ch.comp.id : ch.name, name: ch.name, raceId: ch.race.id, clsId: ch.cls.id, level: ch.level, chapter: G.chapter, foe, town: t ? t.key : null, tname: t ? t.name : 'the wilds', tx: t ? t.x : wx, tz: t ? t.z : wz, words: r.pick(DYING[per] || DYING.stoic), persona: per };
  fallenList().push(rec);
  try { const cd = ext().cmp && ext().cmp[rec.id]; if (cd) cd.dead = true; } catch (e) {}
  G.fallenNow = G.fallenNow || []; G.fallenNow.push(rec);
  saveGame();
  if (G.cutsOff) { banner(ch.name + ' has died', '“' + rec.words + '”', 4200); return; }
  deathCut(a, rec);
}
// ----- the death scene, in the middle of the fight -----
function deathCut(a, rec) {
  const r = CUT_RNG(), P = G.P, ax = a.pos.x, az = a.pos.z, gy = groundY(ax, az), H = P.ch.name;
  const sx = P.pos.x, sz = P.pos.z, dx = ax - sx, dz = az - sz, L = Math.hypot(dx, dz) || 1, kx = ax - (dx / L) * 1.1, kz = az - (dz / L) * 1.1;
  const yawTo = Math.atan2(-dx, -dz), body = { pos: { x: ax, y: gy, z: az }, h: 0.9, yaw: yawTo + Math.PI, name: a.name };
  const kneel = { pos: { x: kx, y: gy, z: kz }, h: 1.4, yaw: yawTo, name: H };
  let rt = 0;
  const run = (k) => { // the hero sprints to the body
    const ct = G.cut; rt += 1 / 60; if (ct && ct.hero) { const e = Math.min(1, k * 1.2), x = lerp(sx, kx, e), z = lerp(sz, kz, e); ct.hero.g.position.set(x, groundY(x, z), z); ct.hero.g.rotation.y = yawTo; ct.dpose = e < 1 ? 'run' : 'kneel'; }
    const px = -dz / L, pz = dx / L; return [ax + px * 6 - (dx / L) * 2, gy + 2.2, az + pz * 6 - (dz / L) * 2, lerp(sx, ax, 0.6), gy + 1.1, lerp(sz, az, 0.6)];
  };
  const hold = () => { const ct = G.cut; if (ct && ct.hero) { ct.hero.g.position.set(kx, gy, kz); ct.hero.g.rotation.y = yawTo; ct.dpose = 'kneel'; } };
  const shots = [
    { cam: camClose(body, 0.6, 2.6), line: a.name + ' falls — and this time does not try to rise.', d: 3, fn: () => { G.cut.dpose = 'stand'; } },
    { cam: run, who: H, line: r.pick(HERO_NO), col: '#ff8a7a', voice: { name: H, race: P.ch.race }, d: 2.8 },
    { cam: (k) => { hold(); return camClose(kneel, -0.7, 2.2 - k * 0.5)(k); }, who: a.name, line: rec.words, col: '#9ff0b0', voice: a, d: 4.6 },
    { cam: (k) => { hold(); const ang = yawTo + 1.2 + k * 0.5; return [ax + Math.cos(ang) * 4.5, gy + 1.6 + k * 1.5, az + Math.sin(ang) * 4.5, ax, gy + 0.5, az]; }, who: H, line: r.pick(HERO_GRIEF), col: '#ff8a7a', voice: { name: H, race: P.ch.race }, d: 3.6 },
  ];
  const others = G.allies.filter((x) => x.kind === 'ally' && !x.dead && !x.down && x !== a);
  if (others.length && r.chance(0.7)) { const o = r.pick(others); faceEach([o], ax, az); shots.push({ cam: camClose(o, 0.5, 2.6), who: o.name, line: r.pick([a.name.split(' ')[0] + '! No…', 'They will pay for this. Every one of them.', 'Get up. Please get up.', 'Focus! Grieve later — fight now!']), col: '#9ff0b0', voice: o, d: 2.6 }); }
  playCut(shots, () => { banner(a.name + ' has died', 'They will be remembered', 2800); });
}
{
  const tc = tickCut;
  tickCut = function (dt) {
    tc(dt);
    const ct = G.cut; if (!ct || !ct.dpose || !ct.hero) return;
    const m = ct.hero, P = m.parts || {}, set = (o, x, y, z) => { if (o && o.rotation) o.rotation.set(x, y, z); };
    if (ct.dpose === 'run') { animateModel(m, G.time, 1, dt); animateModel(m, G.time + dt * 3, 1, dt); }
    else if (ct.dpose === 'kneel') {
      m.g.position.y = groundY(m.g.position.x, m.g.position.z) - 0.42; set(P.legL, -1.6, 0, 0); set(P.legR, 0.3, 0, 0); if (m.upper) m.upper.rotation.x = 0.45;
      set(P.armL, -1.0, 0, 0.35); set(P.armR, -1.0, 0, -0.35); if (P.head) P.head.rotation.x = 0.45;
      m.g.position.y += Math.sin(G.time * 5) * 0.012; // shoulders shaking
    }
  };
}
// ----- the funeral, after a won battle -----
{
  const vc = victory;
  victory = function () {
    const was = G.state === 'combat'; vc();
    if (!was || G.state !== 'victory' || !G.fallenNow || !G.fallenNow.length) return;
    const dead = G.fallenNow.slice(); G.fallenNow = [];
    if (G.showcase) try { endShowcase(); } catch (e) {}
    if (G.cutsOff) { G.lootT = Math.min(G.lootT || 2, 2); return; }
    G.lootT = 999; funeralCut(dead);
  };
}
function funeralCut(dead) {
  const r = CUT_RNG(), P = G.P, cx = P.pos.x * 0.5, cz = P.pos.z * 0.5, gy = groundY(cx, cz), names = dead.map((d) => d.name.split(' ')[0]);
  const g = new THREE.Group(); g.position.set(cx, gy, cz);
  dead.forEach((d, i) => { const ox = (i - (dead.length - 1) / 2) * 2.4; g.add(mkMesh(GEO.sph2, 0x4a3a2a, 2.0, 0.6, 3.0, ox, 0.1, 0)); g.add(mkMesh(GEO.box, 0x8a8a84, 0.9, 1.3, 0.22, ox, 0.65, -1.6)); g.add(mkMesh(GEO.box, 0x8a8a84, 1.1, 0.14, 0.26, ox, 1.2, -1.6)); for (let k = 0; k < 3; k++) g.add(mkMesh(GEO.sph, 0xffffff, 0.12, 0.18, 0.12, ox - 0.6 + k * 0.6, 0.35, 1.7, null, '#ffcf7a')); });
  try { const L = new THREE.PointLight(0xffb060, 1.6, 14); L.position.set(0, 2, 1); g.add(L); } catch (e) {}
  G.combatGroup.add(g);
  // the living stand round the grave, heads bowed
  const mourners = G.allies.filter((a) => a.kind === 'ally' && !a.dead);
  mourners.forEach((a, i) => { const ang = Math.PI * 0.2 + (i / Math.max(1, mourners.length)) * Math.PI * 0.6, x = cx + Math.cos(ang) * 4.2, z = cz + Math.sin(ang) * 4.2; a.down = false; a.hp = Math.max(a.hp, 1); if (a.m && a.m.g) a.m.g.rotation.z = 0; a.pos.set(x, 0, z); a.yaw = Math.atan2(-(cx - x), -(cz - z)); if (a.m && a.m.parts && a.m.parts.head) a.m.parts.head.rotation.x = 0.4; });
  P.pos.set(cx, 0, cz + 4.5); P.yaw = 0;
  const N = names.join(' and '), dn = dead[0];
  const shots = [{ cam: camOrbit(cx, cz, 9, 4, 0.6, 1.5, 0.8), line: 'When the fighting is over, there is a grave to dig' + (dead.length > 1 ? ' — two of them.' : '.'), d: 4.4 }];
  for (const a of r.shuffle(mourners.slice()).slice(0, 3)) shots.push({ cam: camClose(a, r.chance(0.5) ? 0.5 : -0.5, 2.4), who: a.name, line: fill(r.pick(MOURN), { N: names[0] }), col: '#9ff0b0', voice: a, d: 3.6 });
  shots.push({ cam: camClose(heroActor(), 0.5, 2.6), who: P.ch.name, line: fill(r.pick(EULOGY), { N }), col: '#e8d8b0', voice: { name: P.ch.name, race: P.ch.race }, d: 4.6 });
  for (const d of dead) shots.push({ cam: (k) => [cx + Math.sin(k * 0.4) * 1.5, gy + 1.4, cz + 3 - k * 0.6, cx + (dead.length > 1 ? (dead.indexOf(d) - 0.5) * 2.4 : 0), gy + 0.8, cz - 1.6], line: 'Here lies ' + d.name + ', ' + (RACE_BY_ID[d.raceId] ? RACE_BY_ID[d.raceId].n : '') + ' ' + (CLS_BY_ID[d.clsId] ? CLS_BY_ID[d.clsId].n : '') + ', who fell at level ' + d.level + ' fighting ' + d.foe + '. A stone will stand for them in ' + d.tname + '.', d: 5 });
  playCut(shots, () => { if (g.parent) g.parent.remove(g); G.lootT = 0.5; });
}
// ----- tombstones in the town nearest to where they fell -----
G.graveMeshes = new Map();
function graveSpot(f, idx) { const a = (hashStr(f.town || 'wild') % 628) / 100, rr = 31 + Math.floor(idx / 6) * 2.6, off = (idx % 6 - 2.5) * 0.09; return { x: f.tx + Math.cos(a + off) * rr, z: f.tz + Math.sin(a + off) * rr }; }
function buildGrave(f, idx) {
  const s = graveSpot(f, idx), y = heightAt(s.x, s.z), g = new THREE.Group(); g.position.set(s.x, y, s.z);
  g.rotation.y = Math.atan2(f.tx - s.x, f.tz - s.z);
  g.add(mkMesh(GEO.box, 0x7a7a74, 0.9, 1.4, 0.24, 0, 0.7, 0), mkMesh(GEO.cyl8, 0x7a7a74, 0.9, 0.24, 0.9, 0, 1.4, 0), mkMesh(GEO.sph2, 0x3a3020, 1.4, 0.35, 2.2, 0, 0.05, 1.2));
  g.children[1].rotation.x = Math.PI / 2;
  for (let k = 0; k < 4; k++) g.add(mkMesh(GEO.sph, 0xffffff, 0.14, 0.14, 0.14, -0.45 + k * 0.3, 0.25, 0.4 + (k % 2) * 0.3, null, ['#ff8aa0', '#ffe08a', '#c8a0ff', '#ffffff'][k]));
  const lb = labelSprite(f.name, '#d8d0c0'); lb.position.set(0, 2.2, 0); lb.scale.set(4, 0.8, 1); g.add(lb);
  G.world.add(g); return { g, x: s.x, z: s.z };
}
{
  const ue = updateExplore;
  let acc = 0;
  updateExplore = function (dt) {
    ue(dt); acc += dt; if (acc < 0.6) return; acc = 0;
    const P = G.P, L = fallenList(); if (!L.length) return;
    const perTown = {};
    L.forEach((f) => {
      const k = f.town || 'wild', idx = (perTown[k] = (perTown[k] || 0) + 1) - 1, key = f.id + '|' + f.chapter + '|' + f.name, near = Math.hypot(P.pos.x - f.tx, P.pos.z - f.tz) < 260, have = G.graveMeshes.get(key);
      if (near && !have) G.graveMeshes.set(key, buildGrave(f, idx));
      else if (!near && have) { G.world.remove(have.g); G.graveMeshes.delete(key); }
      const gm = G.graveMeshes.get(key);
      if (gm && Math.hypot(P.pos.x - gm.x, P.pos.z - gm.z) < 3.5 && !(gm.shown > G.time - 30)) { gm.shown = G.time; banner('Here lies ' + f.name, '“' + f.words + '” — fell at level ' + f.level + ' fighting ' + f.foe, 4200); }
    });
  };
  const cq = clearQuestWorld;
  clearQuestWorld = function () { cq(); for (const [, v] of G.graveMeshes) G.world.remove(v.g); G.graveMeshes.clear(); };
}

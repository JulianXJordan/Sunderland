// ---------- random events: someone runs up screaming, and the world asks you for help ----------
const EVENTS = {
  undead: { n: 'Undead Invasion', sub: 'Protect the survivor through three waves of the risen' },
  rift: { n: 'Dimensional Rift', sub: 'Shatter the four rift crystals — the monsters will not stop until you do' },
  raid: { n: 'Raid on the Town', sub: 'Stand with the townsfolk and drive the raiders out' },
  hunt: { n: 'The Rare Beast', sub: 'Help the hunters bring down a colossal quarry' },
  children: { n: 'The Stolen Children', sub: 'Keep the children alive while you cut through the bandits' },
  ritual: { n: 'The Blood Ritual', sub: 'Kill the three ritualists before the summoning completes' },
  caravan: { n: 'Caravan Ambush', sub: 'Keep the wagon in one piece through the ambush' },
};
const EV_INTRO = {
  undead: { who: 'Frightened villager', role: 'support', lines: ['Help! Please, help me! They came out of the graves — my whole village… gone, all of it!', 'They are right behind me! Do not let them take me!'], narr: 'Then the earth around you splits, and bony hands claw their way up into the light. Twenty of them. Then more behind those.', hero: ['Stay behind me. Whatever happens, stay behind me.', 'Get down — I have got you.'] },
  rift: { who: 'Panicked scholar', role: 'arcane', lines: ['Stand back! The sky — it is tearing open!', 'Four crystals are holding the rift open. Break them, or it will swallow everything for a mile!'], narr: 'With a sound like ripping silk, the air splits in a ragged purple seam. Things are already climbing through.', hero: ['Then we break the crystals.', 'Stay clear. This is going to get loud.'] },
  raid: { who: 'Town guard', role: 'tank', lines: ['Raiders at the gates! Anyone who can swing a blade — to the square!', 'There are too many of them. We cannot hold without you!'], narr: 'Smoke rises over the rooftops. The bells are ringing, and the raiders are already in the streets.', hero: ['Show me where they are.', 'Gather everyone who can fight. We hold here.'] },
  hunt: { who: 'Hunt-leader', role: 'ranged', lines: ['Easy, friend. We mean no harm. We have been tracking a {B} for nine days.', 'It is bigger than a house, and it has already killed two of ours. Help us bring it down and we split the bounty.'], narr: 'In the distance, trees sway that should not sway. Something enormous is feeding.', hero: ['A beast that big? Count me in.', 'Lead the way.'] },
  children: { who: 'Desperate mother', role: 'support', lines: ['Bandits! They took the children — three of them! They are just babies!', 'They went toward the old road — please, please hurry!'], narr: 'You catch up at a ruined waystation. The children are huddled in the middle of the bandit camp, and the bandits have seen you.', hero: ['I will bring them home.', 'Nobody touches those children.'] },
  ritual: { who: 'Wounded monk', role: 'divine', lines: ['The cult… they have begun a ritual at the old stones. Three of them, chanting.', 'If the chant finishes, something comes through. Something that should never walk here.'], narr: 'Blood-red light pulses between three hooded figures. The air hums with the chant, and it is speeding up.', hero: ['Then we stop the chant.', 'How long do we have? Never mind — run.'] },
  caravan: { who: 'Merchant', role: 'support', lines: ['Ambush! Bandits on the road — guard the wagon!', 'Everything I own is on that wagon. I will pay whatever you ask!'], narr: 'Arrows thud into the wagon boards. Bandits pour out of the trees on both sides.', hero: ['Get under the wagon and stay there.', 'Keep your head down. I will handle this.'] },
};
const EV_BEASTS = [['Thunderhide Behemoth', 'brute', 'storm'], ['Elder Wyrm', 'dragon', 'fire'], ['Great Tusked Mother', 'beast', 'earth'], ['Abyssal Writher', 'kraken', 'tide'], ['Frostmaw Colossus', 'brute', 'frost'], ['The Pale Stag-King', 'beast', 'radiant']];
const EV_WARD_CRY = ['Help! It is getting closer!', 'Do not let them reach me!', 'I am scared — please!', 'Behind you!', 'Oh gods, oh gods…'];
function evState() { const e = ext(); e.ev = e.ev || { t: 220, done: 0 }; return e.ev; }
function evChar(role, name, level, tag) {
  const r = new RNG(hashStr(tag)), race = r.pick(RACES), pool = CLASSES.filter((c) => c.arch === role), cls = r.pick(pool.length ? pool : CLASSES);
  const ch = { name: name + ' ' + genName(r, race.style).split(' ')[0], race, cls, level: Math.max(1, level), xp: 0, weapon: null }; ch.kit = genKit(tag, race, cls); return ch;
}
function evFam(kind, lv) {
  if (kind === 'undead') return { id: 'ev_skel', name: 'Risen Skeleton', plural: 'Risen Skeletons', shape: 'skeleton', abil: 'charger', el: 'shadow', col: '#5a5048', acc: '#8affd0', hp: 0.5, dmg: 0.7, spd: 4.6, sc: 1, seed: 4242 };
  const f = G.chapterInfo.fams[(Math.random() * 3) | 0];
  return Object.assign({}, f, { id: 'ev_rift', name: 'Rift-born ' + f.name.split(' ').pop(), plural: 'Rift-born', el: 'void', acc: '#c08aff', hp: f.hp * 0.7, dmg: f.dmg * 0.85 });
}
function startEvent(kind) {
  const P = G.P, lv = P.ch.level, t = nearestTown(P.pos.x, P.pos.z);
  if (!kind) {
    const nearT = t && Math.hypot(P.pos.x - t.x, P.pos.z - t.z) < 70;
    kind = nearT ? 'raid' : new RNG((Math.random() * 1e9) | 0).pick(['undead', 'rift', 'hunt', 'children', 'ritual', 'caravan', 'undead', 'rift']);
  }
  const pack = { id: 'ev:' + kind + ':' + Math.floor(G.time), enc: 'ev_' + kind, ev: kind, level: lv, x: P.pos.x, z: P.pos.z, comp: [0], fam: G.chapterInfo.fams[0], fams: G.chapterInfo.fams, nw: 1, tkey: t ? t.key : null, tname: t ? t.name : 'the town' };
  if (kind === 'hunt') { const b = new RNG(hashStr(pack.id)).pick(EV_BEASTS); pack.beast = b; }
  evState().t = 260 + Math.random() * 200;
  if (G.cutsOff) { if (kind === 'hunt') return evAsk(pack); return startEncounter(pack); }
  evIntro(pack);
}
function evIntro(pack) {
  const P = G.P, I = EV_INTRO[pack.ev], r = CUT_RNG(), [fx, fz] = fwdOf(P.yaw), H = P.ch.name.split(' ')[0];
  const ch = evChar(I.role, I.who.split(' ').pop(), P.ch.level, pack.id + '|runner'), m = buildHumanoid(heroOptsRC(ch.race, ch.cls));
  const sx = P.pos.x + fx * 24 + (r.next() - 0.5) * 8, sz = P.pos.z + fz * 24 + (r.next() - 0.5) * 8, ex = P.pos.x + fx * 2.6, ez = P.pos.z + fz * 2.6;
  m.g.position.set(sx, heightAt(sx, sz), sz); G.scene.add(m.g);
  const runner = { pos: { x: ex, y: heightAt(ex, ez), z: ez }, h: 2.3 * ch.race.sc, yaw: Math.atan2(-(P.pos.x - ex), -(P.pos.z - ez)), name: I.who };
  const vars = { B: pack.beast ? pack.beast[0] : 'beast', H, T: pack.tname };
  let rt = 0;
  const runCam = (k) => {
    rt += 1 / 60; const e = Math.min(1, k * 1.15), x = lerp(sx, ex, e), z = lerp(sz, ez, e), y = heightAt(x, z);
    m.g.position.set(x, y, z); m.g.rotation.y = Math.atan2(-(P.pos.x - x), -(P.pos.z - z)); try { animateModel(m, rt, e < 1 ? 1 : 0, 1 / 60); } catch (er) {}
    const side = -fz * 5, sidez = fx * 5; return [P.pos.x + side + fx * 3, heightAt(P.pos.x, P.pos.z) + 2.4, P.pos.z + sidez + fz * 3, x, y + 1.5, z];
  };
  const shots = [
    { cam: runCam, who: I.who, line: fill(I.lines[0], vars), col: '#ffd45a', voice: { name: I.who, race: ch.race }, d: 4.2 },
    { cam: camClose(runner, 0.5, 2.3), who: I.who, line: fill(I.lines[1], vars), col: '#ffd45a', voice: { name: I.who, race: ch.race }, d: 3.8 },
    { cam: camClose(heroActor(), -0.5, 2.4), who: P.ch.name, line: r.pick(I.hero), col: '#e8d8b0', voice: { name: P.ch.name, race: P.ch.race }, d: 2.6 },
    { cam: camOrbit(P.pos.x, P.pos.z, 14, 6, P.yaw + 1, P.yaw + 2.2, 1.4), line: fill(I.narr, vars), d: 4.6 },
  ];
  if (G.followers && G.followers.length && r.chance(0.6)) { const f = r.pick(G.followers); shots.splice(3, 0, { cam: camClose({ pos: { x: f.x, y: f.m.g.position.y, z: f.z }, h: 2.2, yaw: f.yaw, name: f.ch.name }, 0.5, 2.4), who: f.ch.name, line: r.pick(['Here we go again.', 'Weapons out. Now.', 'I knew today was too quiet.', 'Stay close, everyone.']), col: '#9ff0b0', voice: f.ch, d: 2.4 }); }
  pack.wardCh = ch;
  playCut(shots, () => { if (m.g.parent) m.g.parent.remove(m.g); if (G.state !== 'explore') return; if (pack.ev === 'hunt') evAsk(pack); else startEncounter(pack); });
}
function evAsk(pack) {
  G.paused = true; G.dialog = { evask: pack, data: { name: 'Hunt-leader', id: 'evask' } };
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  $('dialog').classList.remove('hidden'); $('dwho').textContent = 'The Rare Beast'; $('dsub').textContent = pack.beast[0] + ' • a colossal quarry';
  dlgText('“We have three good bows and a lot of rope. With you, we might actually walk away from this. The bounty is big enough for all of us.”', [['Join the hunt', 'evgo'], ['Not today', 'leave']]);
}
{
  const dc = dialogClick;
  dialogClick = function (e) {
    const p = G.dialog && G.dialog.evask;
    if (p) { const t = e.target.closest('[data-d]'); if (!t) return; closeDialog(); if (t.dataset.d === 'evgo') startEncounter(p); else { G.graceT = 3; toast('The hunters move on without you.'); } return; }
    return dc(e);
  };
}
// ----- the fights -----
{
  const bw = buildSpecialWaves;
  buildSpecialWaves = function (pack) {
    if (!pack.ev) return bw(pack);
    const lv = pack.level, rng = new RNG(hashStr(pack.id)), k = pack.ev, fams = G.chapterInfo.fams;
    const mon = (fam, i, elite) => ({ fam, level: lv, elite: !!elite, k: i, aff: elite ? rng.pick(AFFIX) : null });
    const ban = (i, elite, fid, tag) => { const ch = soldierChar(fid, i, lv, tag + pack.id); ch.name = (tag === 'r' ? 'Raider ' : 'Bandit ') + ch.name.split(' ').pop(); ch.dark = true; return { hero: ch, level: lv, elite: !!elite, k: i, aff: elite ? rng.pick(AFFIX) : null }; };
    const fid = rng.pick(FACTIONS).id;
    if (k === 'undead') { const f = evFam('undead'), fr = Object.assign({}, f, { id: 'ev_skela', name: 'Skeleton Archer', abil: 'ranged' }); return [0, 1, 2].map((w) => { const l = []; for (let i = 0; i < 20; i++) l.push(mon(i % 4 === 3 ? fr : f, w * 20 + i, (w === 2 && i < 3) || i === 0)); return l; }); }
    if (k === 'rift') { const l = [{ crystal: true, k: 0 }, { crystal: true, k: 1 }, { crystal: true, k: 2 }, { crystal: true, k: 3 }]; for (let i = 0; i < 4; i++) l.push(mon(evFam('rift'), 10 + i, i === 0)); return [l]; }
    if (k === 'raid') return [0, 1, 2].map((w) => { const l = []; for (let i = 0; i < 7 + w * 2; i++) l.push(ban(w * 20 + i, i === 0 && w > 0, fid, 'r')); if (w === 2) { const c = soldierChar(fid, 99, lv + 2, 'rc' + pack.id); c.name = 'Raid-Captain ' + c.name.split(' ').pop(); c.dark = true; l.unshift({ hero: c, level: lv + 2, boss: true, named: c.name, k: 99 }); } return l; });
    if (k === 'hunt') { const [nm, shape, el] = pack.beast, S = MSTAT[shape]; const fam = { id: 'ev_beast', name: nm, plural: nm, shape, abil: shape === 'dragon' ? 'ranged' : 'charger', el, col: shade(EL[el].c, 0.45), acc: EL[el].c, hp: S.hp, dmg: S.dmg, spd: S.spd, sc: S.sc, seed: hashStr(nm) }; return [[{ fam, level: lv + 6, boss: true, colossal: true, k: 0 }]]; }
    if (k === 'children' || k === 'caravan') return [0, 1, 2].map((w) => { const l = []; for (let i = 0; i < 6 + w * 2; i++) l.push(ban(w * 20 + i, i === 0, fid, 'b')); if (w === 2) { const c = soldierChar(fid, 98, lv + 2, 'bc' + pack.id); c.name = (k === 'children' ? 'Child-Taker ' : 'Bandit Chief ') + c.name.split(' ').pop(); c.dark = true; l.unshift({ hero: c, level: lv + 2, boss: true, named: c.name, k: 98 }); } return l; });
    if (k === 'ritual') { const l = []; for (let i = 0; i < 3; i++) { const c = evChar('arcane', 'Ritualist', lv + 1, pack.id + 'rt' + i); c.fid = 'veil'; l.push({ hero: c, level: lv + 1, elite: true, named: c.name, k: i, ritual: true }); } for (let i = 0; i < 6; i++) l.push(ban(10 + i, i === 0, 'veil', 'b')); const w2 = []; for (let i = 0; i < 8; i++) w2.push(ban(30 + i, i < 2, 'veil', 'b')); return [l, w2]; }
    return bw(pack);
  };
  const sb = specialBanner;
  specialBanner = function (pack) { if (pack.ev) return [EVENTS[pack.ev].n, EVENTS[pack.ev].sub]; return sb(pack); };
  const ao = arenaOpts;
  arenaOpts = function (pack) {
    if (pack && pack.ev === 'hunt') return { R: 50, bare: true, colossus: true };
    if (pack && (pack.ev === 'undead' || pack.ev === 'rift' || pack.ev === 'raid')) return { R: 34, field: true };
    return ao(pack);
  };
  // spawn: crystals, ritualists, a ring of the risen around the survivor
  const sw = spawnWave;
  spawnWave = function () {
    const pack = G.encPack, specs = G.waves[G.waveI];
    if (!pack || !pack.ev || !specs) return sw();
    const crys = specs.filter((s) => s.crystal); if (crys.length) G.waves[G.waveI] = specs.filter((s) => !s.crystal);
    const n0 = G.enemies.length; sw(); if (crys.length) G.waves[G.waveI] = specs;
    const fresh = G.enemies.slice(n0), c = pack.wardAt || { x: 0, z: 0 };
    if (pack.ev === 'undead' || pack.ev === 'children' || pack.ev === 'caravan') fresh.forEach((e, i) => { const a = (i / fresh.length) * TAU + Math.random() * 0.2, r = 14 + (i % 3) * 2.5; e.pos.set(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r); e.yaw = Math.atan2(-(c.x - e.pos.x), -(c.z - e.pos.z)); });
    const rits = fresh.filter((e) => e.ritual || /^Ritualist/.test(e.name));
    rits.forEach((e, i) => { const a = (i / 3) * TAU - Math.PI / 2; e.pos.set(Math.cos(a) * 9, 0, -14 + Math.sin(a) * 9); e.inert = true; e.ritual = true; e.maxHp *= 1.6; e.hp = e.maxHp; });
    if (rits.length) { pack.ritT = 50; pack.altar = { x: 0, z: -14 }; banner('The chant has begun', 'Kill the three ritualists within 50 seconds', 2800); }
    crys.forEach((s, i) => {
      const a = (i / 4) * TAU + Math.PI / 4, x = Math.cos(a) * 16, z = Math.sin(a) * 16;
      const f = { id: 'ev_crys', name: 'Rift Crystal', plural: 'Rift Crystals', shape: 'wisp', abil: 'none', el: 'void', col: '#3a2a5a', acc: '#c08aff', hp: 1, dmg: 0, spd: 0, sc: 1, seed: 77 + i };
      const e = makeEnemy(f, pack.level, { elite: true, k: 200 + i });
      G.combatGroup.remove(e.mesh);
      const g = new THREE.Group(); const core = mkMesh(GEO.ico, 0xffffff, 1.6, 4.2, 1.6, 0, 2.6, 0, null, '#c08aff'); g.add(core); for (let j = 0; j < 4; j++) { const sh = mkMesh(GEO.ico, 0xffffff, 0.6, 1.6, 0.6, Math.cos(j * 1.57) * 1.4, 1, Math.sin(j * 1.57) * 1.4, null, '#8a5ad0'); sh.rotation.z = Math.cos(j * 1.57) * 0.5; sh.rotation.x = Math.sin(j * 1.57) * 0.5; g.add(sh); }
      e.m = { g, parts: {}, mats: [], h: 5, shape: 'crystal', core }; e.mesh = g; e.h = 5; e.r = 1.6; e.inert = true; e.crystal = true; e.maxHp *= 3.5; e.hp = e.maxHp; e.atk = 0; e.spd = 0;
      e.pos.set(x, 0, z); G.enemies.push(e); G.combatGroup.add(g); if (e.bar) G.combatGroup.add(e.bar);
    });
    if (crys.length) { pack.riftOpen = true; pack.spawnT = 1; banner('The rift is open', 'Shatter all four crystals', 2600); }
  };
  const ea = enemyAI;
  enemyAI = function (e, dt) { if (e.inert) { e.mv = 0; return; } return ea(e, dt); };
  const al = allyAI;
  allyAI = function (a, dt) {
    if (!a.ward) return al(a, dt);
    a.mv = 0; const c = G.encPack && G.encPack.wardAt || { x: 0, z: 0 };
    let ne = null, nd = 1e9; for (const e of G.enemies) if (!e.dead && !e.inert) { const d = Math.hypot(e.pos.x - a.pos.x, e.pos.z - a.pos.z); if (d < nd) { nd = d; ne = e; } }
    let tx = c.x + (a.slot || 0), tz = c.z;
    if (ne && nd < 6 && !a.wagon) { tx = a.pos.x - (ne.pos.x - a.pos.x); tz = a.pos.z - (ne.pos.z - a.pos.z); }
    const dx = tx - a.pos.x, dz = tz - a.pos.z, d = Math.hypot(dx, dz);
    if (!a.wagon && d > 0.6) { const sp = Math.min(d, a.spd * 0.7 * dt); a.pos.x += (dx / d) * sp; a.pos.z += (dz / d) * sp; a.mv = 0.8; a.yaw = Math.atan2(-dx, -dz); clampEnt(a); }
    else if (ne) a.yaw = Math.atan2(-(ne.pos.x - a.pos.x), -(ne.pos.z - a.pos.z));
    a._cry = (a._cry || 3) - dt; if (a._cry <= 0 && !a.wagon) { a._cry = 5 + Math.random() * 5; if (ne && nd < 10 && typeof partySay === 'function') partySay(a, new RNG((Math.random() * 1e9) | 0).pick(EV_WARD_CRY)); }
  };
  const am = animateModel;
  animateModel = function (m, t, mv, dt) { if (m && m.shape === 'crystal') { if (m.core) { m.core.rotation.y += (dt || 0.016) * 0.8; m.core.position.y = 2.6 + Math.sin(t * 2) * 0.25; } return; } return am(m, t, mv, dt); };
  const ba = beginArena;
  beginArena = function (keep) {
    ba(keep);
    const pack = G.encPack; if (!pack || !pack.ev || keep === true) return;
    const P = G.P, [fx, fz] = fwdOf(P.yaw), lv = pack.level;
    pack.wardAt = { x: P.pos.x + fx * 4, z: P.pos.z + fz * 4 };
    const addAlly = (ch, x, z, o) => { const a = makeAlly(ch); a.temp = true; Object.assign(a, o || {}); a.pos.set(x, 0, z); G.allies.push(a); G.combatGroup.add(a.mesh); if (a.bar) G.combatGroup.add(a.bar); return a; };
    const W = pack.wardAt;
    if (pack.ev === 'undead') { const ch = pack.wardCh || evChar('support', 'Villager', lv, pack.id + 'w'); ch.level = lv; addAlly(ch, W.x, W.z, { ward: true, name: ch.name }); }
    if (pack.ev === 'children') for (let i = 0; i < 3; i++) { const ch = evChar('support', 'Child', Math.max(1, lv - 4), pack.id + 'c' + i); const a = addAlly(ch, W.x + (i - 1) * 1.4, W.z, { ward: true, slot: (i - 1) * 1.3 }); a.mesh.scale.multiplyScalar(0.62); a.h *= 0.62; a.maxHp *= 0.6; a.hp = a.maxHp; }
    if (pack.ev === 'caravan') {
      const ch = evChar('support', 'Wagon', lv, pack.id + 'wg'); const a = makeAlly(ch); a.temp = true; a.ward = true; a.wagon = true; a.name = 'The Wagon';
      const g = new THREE.Group(); g.add(mkMesh(GEO.box, 0x6a4a2a, 2.4, 1.2, 4.4, 0, 1.3, 0), mkMesh(GEO.box, 0xd8ccb0, 2.2, 1.6, 3.8, 0, 2.6, 0)); for (const [x, z] of [[-1.2, -1.4], [1.2, -1.4], [-1.2, 1.4], [1.2, 1.4]]) { const w = mkMesh(GEO.cyl8, 0x3a2a1a, 1.2, 0.25, 1.2, x, 0.6, z); w.rotation.z = Math.PI / 2; g.add(w); }
      a.m = { g, parts: {}, mats: [], h: 3.4, shape: 'crystal' }; G.combatGroup.remove(a.mesh); a.mesh = g; a.h = 3.4; a.r = 2.2; a.maxHp *= 4; a.hp = a.maxHp; a.def *= 2; a.pos.set(W.x, 0, W.z); G.allies.push(a); G.combatGroup.add(g); if (a.bar) G.combatGroup.add(a.bar);
    }
    if (pack.ev === 'raid') for (let i = 0; i < 4; i++) addAlly(evChar(i % 2 ? 'tank' : 'martial', 'Militia', lv - 1, pack.id + 'm' + i), P.pos.x + (i - 1.5) * 2.5, P.pos.z + 3);
    if (pack.ev === 'hunt') for (let i = 0; i < 3; i++) addAlly(evChar('ranged', 'Hunter', lv, pack.id + 'h' + i), P.pos.x + (i - 1) * 3, P.pos.z + 4);
    if (pack.ev === 'ritual') { try { const alt = new THREE.Group(); alt.add(mkMesh(GEO.cyl8, 0x2a1418, 5, 1, 5, 0, 0.5, 0), mkMesh(GEO.sph, 0xffffff, 1.4, 1.4, 1.4, 0, 2.2, 0, null, '#ff2a3a')); alt.position.set(0, groundY(0, -14), -14); (G.arena && G.arena.group ? G.arena.group : G.combatGroup).add(alt); pack.altarMesh = alt; } catch (e) {} }
  };
  const ucb = updateCombat;
  updateCombat = function (dt) {
    ucb(dt);
    const p = G.encPack; if (!p || !p.ev || G.state !== 'combat' || G.cut || G.paused) return;
    if (p.riftOpen) {
      const crystals = G.enemies.filter((e) => e.crystal && !e.dead);
      if (!crystals.length) { p.riftOpen = false; banner('The rift collapses', 'The last crystal shatters — everything that came through is torn back', 3000); G.shake = 0.4; sfx('boom'); for (const e of G.enemies) if (!e.dead) { e.hp = 0; kill(e, G.P); } }
      else {
        p.spawnT -= dt;
        const alive = G.enemies.filter((e) => !e.dead && !e.inert).length;
        if (p.spawnT <= 0 && alive < 12) {
          p.spawnT = 1.6; const c = crystals[(Math.random() * crystals.length) | 0], e = makeEnemy(evFam('rift'), p.level, { k: 300 + ((Math.random() * 1e5) | 0), elite: Math.random() < 0.12 });
          e.pos.set(c.pos.x + (Math.random() - 0.5) * 4, 0, c.pos.z + (Math.random() - 0.5) * 4); G.enemies.push(e); G.combatGroup.add(e.mesh); G.combatGroup.add(e.bar); fxBurst({ x: e.pos.x, y: groundY(e.pos.x, e.pos.z) + 1, z: e.pos.z }, 0xc08aff, 10, 5);
        }
        if ((G.time * 2 | 0) !== ((G.time - dt) * 2 | 0)) for (const c of crystals) fxBeam({ x: c.pos.x, y: groundY(c.pos.x, c.pos.z) + 4, z: c.pos.z }, { x: 0, y: groundY(0, 0) + 9, z: 0 }, 0xc08aff);
      }
    }
    if (p.ritT !== undefined && p.ritT > 0) {
      const rits = G.enemies.filter((e) => e.ritual && !e.dead);
      if (!rits.length) { p.ritT = -1; banner('The chant breaks', 'The circle goes dark', 2400); if (p.altarMesh) p.altarMesh.visible = false; }
      else {
        const t0 = p.ritT; p.ritT -= dt;
        for (const m of [30, 15, 5]) if (t0 > m && p.ritT <= m) banner(m + ' seconds', 'The chant is quickening', 1400);
        if ((G.time * 2 | 0) !== ((G.time - dt) * 2 | 0)) for (const r of rits) fxBeam(center(r), { x: 0, y: groundY(0, -14) + 2.2, z: -14 }, 0xff2a3a);
        if (p.ritT <= 0) {
          for (const r of rits) { r.inert = false; r.hp = 0; kill(r, null); }
          const f = { id: 'ev_horror', name: 'The Summoned Horror', plural: 'Horrors', shape: 'eyehand', abil: 'leaper', el: 'blood', col: '#5a1418', acc: '#ff2a3a', hp: 2.2, dmg: 1.3, spd: 4, sc: 1.6, seed: 666 };
          const h = makeEnemy(f, p.level + 3, { boss: true, k: 666 }); h.pos.set(0, 0, -14); G.enemies.push(h); G.combatGroup.add(h.mesh); G.combatGroup.add(h.bar);
          banner('The ritual is complete', 'Something has come through', 3200); G.shake = 0.6; sfx('boom'); if (p.altarMesh) p.altarMesh.visible = false;
        }
      }
    }
  };
  const kl = kill;
  kill = function (e, src) {
    const was = e && (e.dead || e.down); kl(e, src);
    if (!e || was || !(e.dead || e.down)) return;
    if (e.crystal) { fxBurst(center(e), 0xc08aff, 40, 10); const left = G.enemies.filter((x) => x.crystal && !x.dead).length; if (left) toast('A rift crystal shatters — ' + left + ' left'); }
    if (e.ward && G.encPack && G.encPack.ev) evFail(e.wagon ? 'The wagon has been destroyed.' : e.name + ' has fallen.');
  };
  const sd = onSpecialDefeated;
  onSpecialDefeated = function (pack) {
    if (!pack.ev) return sd(pack);
    if (pack.evFailed) { toast('No reward this time.'); return; }
    const P = G.P, lv = pack.level, rng = new RNG((Math.random() * 1e9) | 0), S = evState(); S.done++;
    const gold = Math.round((80 + lv * 18) * { undead: 1.4, rift: 1.6, raid: 1.3, hunt: 2.4, children: 1.4, ritual: 1.6, caravan: 1.5 }[pack.ev]); G.gold += gold;
    const it = genItem(rng, lv + 2, randSlot(rng), pack.ev === 'hunt' ? 5 : 3, P.ch.cls); giveItem(it, true);
    let extra = '';
    if (pack.ev === 'raid' && pack.tkey) { townRepAdd(pack.tkey); townRepAdd(pack.tkey); extra = ' The town will not forget this.'; }
    if (pack.ev === 'children' || pack.ev === 'undead') { G.potions += 2; extra = ' Two potions pressed into your hands with shaking thanks.'; }
    if (pack.ev === 'hunt') extra = ' The hunters carve you the best trophy.';
    banner(EVENTS[pack.ev].n + ' — victory', gold + ' gold and ' + it.name + '.' + extra, 5200);
    if (typeof cqBump === 'function') cqBump('special', 1);
  };
}
function evFail(why) {
  const p = G.encPack; if (!p || p.evFailed || G.state !== 'combat') return;
  p.evFailed = true;
  banner('Event failed', why, 4200); sfx('boom');
  for (const e of G.enemies) if (!e.dead) { e.dead = true; e.fade = 0.5; }
  G.state = 'victory'; G.lootT = 3.5; G.midRoom = false; G.leaving = false;
}
// ----- when they happen -----
{
  const ue = updateExplore;
  updateExplore = function (dt) {
    ue(dt);
    if (G.noEvents || G.state !== 'explore' || G.cut || G.paused || G.graceT > 0 || G.dialog) return;
    const S = evState(); S.t -= dt;
    if (S.t <= 0) { S.t = 240 + Math.random() * 240; if (Math.random() < 0.7) startEvent(); }
  };
  const rm = renderMenu;
  renderMenu = function (tab) { rm(tab); if (tab !== 'sys') return; try { $('mbody').insertAdjacentHTML('beforeend', '<h3 style="margin-top:12px">Random events</h3><p class="hint">Every few minutes on the road, something may happen: undead invasions, rifts, raids, rare-beast hunts, stolen children, blood rituals and ambushed caravans. Completed: ' + evState().done + '.</p>' + (DEV_MODE ? '<p><button class="btn alt" data-act="evnow">Sandbox: trigger a random event now</button></p>' : '')); } catch (e) {} };
  const mc = menuClick;
  menuClick = function (e) { const t = e.target.closest && e.target.closest('[data-act]'); if (t && t.dataset.act === 'evnow' && DEV_MODE) { closeMenu(); if (G.state === 'explore') setTimeout(() => startEvent(), 300); return; } return mc(e); };
}

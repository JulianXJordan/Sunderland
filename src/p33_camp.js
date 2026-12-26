// ---------- the camp: a safe fire, a tent, talk, trade, and companion oaths ----------
// companion records live in the save (ext().cmp) so their gear, bond and oaths survive
function cdata(ch) {
  const e = ext(); e.cmp = e.cmp || {};
  const id = ch.comp ? ch.comp.id : ch.name;
  const d = e.cmp[id] || (e.cmp[id] = { gear: {}, weapon: null, bond: 0, cq: 0, prog: 0, done: [], talked: -1 });
  if (!d.done || !d.gear || d.bond === undefined) { for (const [k, v] of [['gear', {}], ['weapon', null], ['bond', 0], ['cq', 0], ['prog', 0], ['done', []], ['talked', -1]]) if (d[k] === undefined) d[k] = v; } // heal records written without defaults (pre-v101 recruits)
  return d;
}
function syncParty() { for (const c of G.party) { const d = cdata(c); c.gear = d.gear; if (d.weapon) c.weapon = d.weapon; } }
{
  const ds = deriveStats;
  deriveStats = function (ch) {
    const d = ds(ch);
    if (ch && ch.comp && G.ext && G.ext.cmp && G.ext.cmp[ch.comp.id]) {
      const c = G.ext.cmp[ch.comp.id], k = 1 + Math.min(10, c.bond || 0) * 0.01 + (c.done || []).length * 0.05;
      d.atk *= k; d.maxHp = Math.round(d.maxHp * (k + c.done.length * 0.03)); d.def += c.done.length * 3;
    } else if (G.P && ch === G.P.ch && G.ext && G.ext.cmp) {
      let oaths = 0; for (const k in G.ext.cmp) if ((G.ext.cmp[k].done || []).length >= 3) oaths++;
      if (oaths) { d.atk *= 1 + oaths * 0.04; d.maxHp = Math.round(d.maxHp * (1 + oaths * 0.04)); }
    }
    return d;
  };
}
// ----- companion oaths: three personal quests each -----
const CQ_KIND = ['slay', 'win', 'elite', 'dungeon'];
function cqSpec(ch, step) {
  const r = new RNG((ch.comp ? ch.comp.seed : ch.name) + '|cq|' + step), fams = G.chapterInfo.fams;
  const k = step === 2 ? r.pick(['dungeon', 'elite']) : r.pick(['slay', 'win', 'slay']);
  const f = fams[r.int(0, 2)];
  if (k === 'slay') return { k, n: 10 + step * 6, fam: f.name, t: 'Slay ' + (10 + step * 6) + ' ' + f.plural };
  if (k === 'win') return { k, n: 4 + step * 2, t: 'Win ' + (4 + step * 2) + ' battles together' };
  if (k === 'elite') return { k, n: 3 + step, t: 'Bring down ' + (3 + step) + ' elite or named foes' };
  return { k, n: 1, t: 'Clear a dungeon to its last chamber' };
}
const CQ_TITLE = ['The First Debt', 'Old Wounds', 'Oathbound'];
const CQ_ASK = {
  stoic: ['There is a thing I must do. I would rather not do it alone.', 'I made a promise once. Help me keep it.'],
  cheerful: ['Okay, this is a little embarrassing, but — would you help me with something? It matters to me.', 'I have a plan! It is a bad plan. Help me make it a good one?'],
  grim: ['The dead keep a ledger. I mean to settle mine.', 'Someone has to answer for what happened. Help me make them.'],
  scholar: ['I have a theory about what happened to me. Testing it requires… violence.', 'There is a gap in my notes I need to close. A dangerous one.'],
  proud: ['My name was shamed once. I will not carry that into the next fight.', 'I need witnesses for what I am about to do. Be mine.'],
  wry: ['So. I have a small personal vendetta. Very small. Enormous, really.', 'Remember when I said I had no regrets? That was a lie. Want to help fix one?'],
  devout: ['I prayed for a sign. Then I met you. Walk this road with me.', 'There is a vow I swore before the altar. It is time.'],
  feral: ['The pack does not forget. Hunt with me.', 'I smell an old enemy on the wind. We go together.'],
};
const CQ_DONE = ['It is done. I feel lighter than I have in years.', 'Thank you. I did not know how much I needed that.', 'One less ghost walking beside me.'];
function cqActive(ch) { const d = cdata(ch); return d.cq > d.done.length ? cqSpec(ch, d.done.length) : null; }
function cqBump(kind, amt, fam) {
  for (const c of G.party) {
    const s = cqActive(c); if (!s || s.k !== kind) continue;
    if (kind === 'slay' && !(fam === s.fam || (fam && fam.endsWith(' ' + s.fam)))) continue;
    const d = cdata(c); if (d.prog >= s.n) continue;
    d.prog += amt || 1;
    if (d.prog >= s.n) toast((c.name || '').split(' ')[0] + '’s oath can be fulfilled — talk at camp.');
  }
}
{
  const kl = kill;
  kill = function (e, src) {
    const was = e.dead; kl(e, src);
    if (!was && e.dead && e.team !== 'p' && G.party.length) { if (e.fam) cqBump('slay', 1, e.fam.name); if (e.elite || e.boss || e.named) cqBump('elite', 1); }
  };
  const vi = victory;
  victory = function () { const was = G.state; vi(); if (was === 'combat' && G.state === 'victory' && G.encPack && G.encPack.enc !== 'colo') { cqBump('win', 1); if (G.encPack.kind === 'dungeon' && !G.midRoom) cqBump('dungeon', 1); } };
  const ba = beginArena;
  beginArena = function (keep) { syncParty(); ba(keep); };
}
// ----- conversations -----
const TALK = {
  journey: ['We have walked {D} leagues of {B} since I joined you. My boots have opinions about it.', 'Remember the {F} near {T}? I still dream about the sound they made.', 'We have put down {K} of the things {C} spat out. It does not feel like enough.', 'The land changes when {C} spreads. Have you noticed how quiet the birds are?'],
  faction: ['You swore to {FN}. I hope they deserve you.', 'The {FN} pay well. I just wonder what they are paying for.', 'Still no oath to any banner? Smart. Or lonely.'],
  colo: ['They still talk about us in the Coliseum, you know. Mostly the bleeding.', 'One day I want my name on that wall in the Coliseum. Under yours is fine.'],
  self: {
    stoic: ['I do not say much. It does not mean I do not notice.', 'You fight well. I fight better beside you.'],
    cheerful: ['Honestly? This is the best terrible adventure I have ever been on.', 'I saved you the burnt half of dinner. The good half. It was all burnt.'],
    grim: ['When this ends, there will not be much left of me to go home with.', 'I count the faces of the ones we lose. I do not want to count yours.'],
    scholar: ['The {C} follows a pattern. I almost have it. Almost.', 'I have filled three journals since we met. Most of it is about you nearly dying.'],
    proud: ['They will write songs about this company. I intend to be the chorus.', 'I have never followed anyone before. Do not make me regret it.'],
    wry: ['If we survive this, I am opening a tavern. You can drink for half price. Quarter. Fine, free.', 'Another day, another thing with too many teeth.'],
    devout: ['I pray for you every night. You need it more than the rest of us.', 'Even here, the light reaches. I see it around this fire.'],
    feral: ['You smell like smoke and stubbornness. Good pack smell.', 'Sleep. I will watch the dark. I always do.'],
  },
};
function talkCtx(c) {
  const e = ext(), P = G.P;
  return { D: Math.max(3, Math.round((e.stats && e.stats.dist || 0) / 1000) + G.chapter * 7), B: BIOMES[biomeAt(P.pos.x, P.pos.z)] ? BIOMES[biomeAt(P.pos.x, P.pos.z)].n : 'wilderness', F: G.chapterInfo.fams[0].plural, T: (nearestTown(P.pos.x, P.pos.z) || { name: 'the last town' }).name, K: (e.stats && e.stats.kills) || G.kills || 30, C: G.chapterInfo.cal.name, FN: e.fac ? FAC[e.fac].n : '' };
}
function talkLine(c) {
  const r = new RNG((Date.now() + hashStr(c.name)) & 0xfffffff), x = talkCtx(c), e = ext(), per = (c.comp && c.comp.persona) || 'stoic';
  const pool = TALK.journey.concat(TALK.self[per] || TALK.self.stoic, TALK.self[per] || []);
  if (e.fac || r.chance(0.3)) pool.push(...TALK.faction.filter((l) => e.fac ? l.includes('{FN}') : !l.includes('{FN}')));
  if (e.colo && e.colo.runs) pool.push(...TALK.colo);
  return fill(r.pick(pool), x);
}
// ----- trading -----
function tradeOptions(c) {
  const d = cdata(c), out = [];
  (G.bag || []).forEach((it, i) => {
    if (it.slot === 'weapon' && !wtypes(c.cls).includes(it.type)) return;
    const cur = it.slot === 'weapon' ? d.weapon : d.gear[it.slot];
    const better = itemScore(it) > itemScore(cur);
    out.push(['Give ' + it.name + (better ? ' (upgrade)' : '') + ' — ' + itemTip(it), 'cgive:' + i]);
  });
  for (const s of SLOTS) { const it = s === 'weapon' ? d.weapon : d.gear[s]; if (it) out.push(['Take back ' + it.name, 'ctake:' + s]); }
  return out;
}
function giveTo(c, i) {
  const d = cdata(c), it = G.bag[i]; if (!it) return;
  G.bag.splice(i, 1);
  const old = it.slot === 'weapon' ? d.weapon : d.gear[it.slot];
  if (it.slot === 'weapon') { d.weapon = it; c.weapon = it; } else d.gear[it.slot] = it;
  if (old) G.bag.push(old);
  c.gear = d.gear; d.bond = Math.min(10, d.bond + 0.5);
  refreshCampActor(c);
}
function takeFrom(c, s) {
  const d = cdata(c), it = s === 'weapon' ? d.weapon : d.gear[s]; if (!it) return;
  if ((G.bag || []).length >= BAG_MAX) { toast('Your bag is full.'); return; }
  G.bag.push(it); if (s === 'weapon') { d.weapon = null; c.weapon = null; } else delete d.gear[s];
  refreshCampActor(c);
}
// ----- the camp scene -----
function campReady() {
  if (G.state !== 'explore' || G.cut || G.paused) return 'not now';
  const P = G.P;
  for (const [k, p] of G.packs) if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 34) return 'Enemies are too close to make camp.';
  return null;
}
function enterCamp() {
  const why = campReady(); if (why) { if (why !== 'not now') toast(why); return; }
  syncParty();
  const P = G.P, bk = biomeAt(P.pos.x, P.pos.z);
  G.state = 'transition'; fade(true);
  setTimeout(() => {
    G.savedPos = P.pos.clone(); G.savedYaw = P.yaw;
    G.world.visible = false; G.inArena = true; G.encBiome = bk;
    G.arena = buildArena(bk, hashStr(G.seed + '|camp|' + Math.floor(P.pos.x / 50) + ',' + Math.floor(P.pos.z / 50)), { R: 20, bare: true });
    G.combatGroup.add(G.arena.group); setBiomeLook(bk, true);
    const C = buildCampProps(G.arena); G.camp = { props: C, actors: [], n: (ext().campN = (ext().campN || 0) + 1) };
    P.pos.set(0, 0, 4.6); P.pos.y = groundY(0, 4.6); P.yaw = 0; P.pitch = -0.12;
    // heal everyone: a fire, a meal, a night's sleep
    P.hp = P.maxHp; P.mana = P.maxMana; P.stam = P.maxStam; P.buffs = newBuffs();
    G.allies = [];
    G.party.forEach((c, i) => addCampActor(c, i));
    G.state = 'camp'; G.enemies = []; G.proj = []; G.timers = [];
    fade(false);
    $('loc').textContent = BIOMES[bk].n + ' • Camp';
    banner('Camp', 'The fire is lit. Everyone is healed and the game is saved.', 2600);
    saveGame();
    G.timers.push({ t: 0.8, fn: () => fireMenu() });
  }, 520);
}
function campSeat(i, n) { const a = Math.PI * 0.5 + ((i + 1) / (n + 1) - 0.5) * Math.PI * 1.25 + Math.PI; return { x: Math.cos(a) * 3.6, z: Math.sin(a) * 3.6 }; }
function addCampActor(c, i) {
  const a = makeAlly(c), s = campSeat(i, G.party.length);
  a.pos.set(s.x, 0, s.z); a.pos.y = groundY(s.x, s.z); a.yaw = Math.atan2(s.x, s.z);
  a.camp = true; G.allies.push(a); G.combatGroup.add(a.mesh);
  return a;
}
function refreshCampActor(c) {
  if (G.state !== 'camp') return;
  const i = G.allies.findIndex((a) => a.ch === c); if (i < 0) return;
  G.combatGroup.remove(G.allies[i].mesh); G.allies.splice(i, 1);
  const a = addCampActor(c, G.party.indexOf(c)); G.allies.splice(i, 0, G.allies.pop());
  fxBurst(center(a), 0xffe08a, 8, 3);
}
function buildCampProps(A) {
  const g = A.group, H = A.h, items = [], wood = [0.36, 0.24, 0.16], dark = [0.2, 0.14, 0.1];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; items.push({ geo: GEO.cyl8 || GEO.box, m: mat(Math.cos(a) * 0.5, H(0, 0) + 0.18, Math.sin(a) * 0.5, 0.16, 1.3, 0.16, Math.PI / 2 - 0.5, -a, 0), c: dark }); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; items.push({ geo: GEO.dod || GEO.box, m: mat(Math.cos(a) * 1.05, H(0, 0) + 0.1, Math.sin(a) * 1.05, 0.32, 0.22, 0.3, 0, a, 0), c: [0.34, 0.33, 0.32] }); }
  for (let i = 0; i < 3; i++) { const a = Math.PI + (i - 1) * 0.9, x = Math.cos(a) * 4.4, z = Math.sin(a) * 4.4; items.push({ geo: GEO.cyl8 || GEO.box, m: mat(x, H(x, z) + 0.3, z, 0.36, 2.2, 0.36, Math.PI / 2, -a + Math.PI / 2, 0), c: wood }); }
  // the tent behind the fire, bedrolls beside it
  items.push({ geo: GEO.cone4 || GEO.cone, m: mat(-1.5, H(-1.5, -6.5) + 1.25, -6.5, 3.4, 2.5, 3.0, 0, Math.PI / 4, 0), c: [0.52, 0.44, 0.32] });
  items.push({ geo: GEO.box, m: mat(-1.5, H(-1.5, -5) + 0.9, -5.0, 0.9, 1.6, 0.06, 0, 0, 0), c: [0.18, 0.12, 0.08] });
  items.push({ geo: GEO.box, m: mat(2.6, H(2.6, -4.2) + 0.08, -4.2, 0.8, 0.14, 2.0, 0, 0.4, 0), c: [0.44, 0.22, 0.18] });
  items.push({ geo: GEO.box, m: mat(4.2, H(4.2, -2.2) + 0.08, -2.2, 0.8, 0.14, 2.0, 0, 0.9, 0), c: [0.24, 0.32, 0.4] });
  items.push({ geo: GEO.box, m: mat(3.8, H(3.8, -5.6) + 0.35, -5.6, 1.0, 0.7, 0.7, 0, 0.3, 0), c: wood });
  g.add(propMesh(items));
  const fire = [];
  for (let i = 0; i < 3; i++) { const s = fxSpriteObj(i === 2 ? 12 : 0, 0xffa040); if (s) { s.position.set((i - 1) * 0.15, H(0, 0) + 0.7 + i * 0.25, 0); s.material.rotation = Math.PI / 2; s.scale.set(1.5 - i * 0.2, 2 - i * 0.3, 1); g.add(s); fire.push(s); } }
  let light = null;
  if (typeof THREE.PointLight === 'function') { light = new THREE.PointLight(0xff8a3a, 2.2, 22, 2); light.position.set(0, H(0, 0) + 1.4, 0); g.add(light); }
  return { fire, light };
}
function tickCamp(dt) {
  const C = G.camp; if (!C || G.state !== 'camp') return;
  for (let i = G.timers.length - 1; i >= 0; i--) { const t = G.timers[i]; t.t -= dt; if (t.t <= 0) { G.timers.splice(i, 1); t.fn(); } }
  const f = C.props;
  f.fire.forEach((s, i) => { const k = 1 + Math.sin(G.time * (9 + i * 3) + i) * 0.12; s.scale.set((1.5 - i * 0.2) * k, (2 - i * 0.3) * (2 - k), 1); s.material.rotation = Math.PI / 2 + Math.sin(G.time * 3 + i) * 0.15; });
  if (f.light) f.light.intensity = 2.0 + Math.sin(G.time * 13) * 0.3 + Math.sin(G.time * 7.3) * 0.2;
  for (const a of G.allies) { syncEnt(a, dt); a.mesh.position.y -= 0.35; }
  if (!G.cut) {
    const P = G.P, cam = G.camera;
    cam.position.set(P.pos.x + Math.sin(G.time * 0.2) * 0.2, P.pos.y + 1.2, P.pos.z);
    if (cam.lookAt) cam.lookAt(0, P.pos.y + 0.9, -1.5);
  }
}
function leaveCamp() {
  if (G.state !== 'camp') return;
  closeDialog();
  G.state = 'transition'; fade(true);
  setTimeout(() => {
    for (const a of G.allies) G.combatGroup.remove(a.mesh);
    G.allies = [];
    if (G.arena) { G.combatGroup.remove(G.arena.group); disposeGroup(G.arena.group); G.arena = null; }
    G.camp = null; G.world.visible = true; G.inArena = false;
    G.P.pos.copy(G.savedPos); G.P.yaw = G.savedYaw; G.P.pitch = 0; G.P.pos.y = heightAt(G.P.pos.x, G.P.pos.z);
    G.state = 'explore'; G.graceT = 8; G.curBiome = ''; G.fKey = ''; syncFollowers(true);
    refreshPlayer(true); fade(false); saveGame();
  }, 520);
}
// ----- the camp menu (uses the dialogue panel) -----
function campOpen(title, sub, text, opts) {
  G.dialog = { campfire: true }; G.paused = false;
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  $('dialog').classList.remove('hidden'); $('dwho').textContent = title; $('dsub').textContent = sub;
  dlgText(text, opts);
}
function fireMenu(text) {
  if (G.state !== 'camp') return;
  const opts = [];
  G.party.forEach((c, i) => { const s = cqActive(c), d = cdata(c), ready = s && d.prog >= s.n; opts.push(['Sit with ' + c.name + (ready ? ' — an oath can be fulfilled' : d.done.length < CQ_MAX && d.cq <= d.done.length ? ' — something on their mind' : ''), 'cp:' + i]); });
  if (G.party.length) opts.push(['Gather everyone around the fire', 'cfire']);
  opts.push(['Rest until morning', 'cmorn'], ['Break camp', 'cleave']);
  campOpen('Camp', BIOMES[G.encBiome] ? BIOMES[G.encBiome].n : 'Camp', text || (G.party.length ? 'The fire cracks. Your companions settle in, cleaning blades and trading stories. Everyone is rested.' : 'You sit alone by the fire. Recruit companions in taverns and they will share the camp with you.'), opts);
}
function compMenu(i, text) {
  const c = G.party[i]; if (!c) return fireMenu();
  const d = cdata(c), s = cqActive(c), per = (c.comp && c.comp.persona) || 'stoic', opts = [];
  opts.push(['Talk about the journey', 'ct:' + i]);
  if (s) opts.push([d.prog >= s.n ? 'Fulfil the oath: ' + CQ_TITLE[d.done.length] : 'Their oath: ' + s.t + ' (' + Math.min(d.prog, s.n) + '/' + s.n + ')', 'cq:' + i]);
  else if (d.done.length < CQ_MAX) opts.push(['Ask what troubles them', 'cq:' + i]);
  opts.push(['Trade equipment', 'cx:' + i], ['Back', 'cback']);
  const bond = Math.round(d.bond * 10) / 10;
  campOpen(c.name, CLS_BY_ID[c.comp ? c.comp.clsId : ''] ? className(c.cls, c.level) + ' • bond ' + bond + '/10 • oaths ' + d.done.length + '/' + CQ_MAX : 'Companion', text || '“' + talkLine(c) + '”', opts);
}
function campfireClick(a) {
  if (a === 'cleave' || a === 'leave') return leaveCamp();
  if (a === 'cback' || a === 'back') return fireMenu();
  if (a === 'cmorn') { G.tod = 0.27; G.P.hp = G.P.maxHp; G.P.mana = G.P.maxMana; saveGame(); return fireMenu('You sleep. When you wake, grey light is coming up behind the trees and the fire is embers.'); }
  if (a === 'cfire') { closeDialog(); for (const c of G.party) { const d = cdata(c); if (d.talked !== G.camp.n) { d.bond = Math.min(10, d.bond + 0.5); } } return playCut(fireCut(), () => fireMenu('The talk drifts into silence. Somebody adds another log.')); }
  const [k, v] = a.split(':'), c = G.party[+v];
  if (!c && k !== 'cgive' && k !== 'ctake') return fireMenu();
  if (k === 'cp') return compMenu(+v);
  if (k === 'ct') { const d = cdata(c); if (d.talked !== G.camp.n) { d.talked = G.camp.n; d.bond = Math.min(10, d.bond + 1); refreshPlayer(true); } return compMenu(+v, '“' + talkLine(c) + '”'); }
  if (k === 'cx') { G.campTrade = +v; const o = tradeOptions(c); return campOpen(c.name, 'Trade equipment', o.length ? 'What will you hand over — or ask back?' : 'You have nothing in your bag they could use.', o.concat([['Back', 'cp:' + v]])); }
  if (k === 'cgive' || k === 'ctake') { const cc = G.party[G.campTrade]; if (k === 'cgive') giveTo(cc, +v); else takeFrom(cc, v); saveGame(); const o = tradeOptions(cc); return campOpen(cc.name, 'Trade equipment', 'Done. ' + cc.name.split(' ')[0] + ' looks the gear over and nods.', o.concat([['Back', 'cp:' + G.campTrade]])); }
  if (k === 'cq') {
    const d = cdata(c), s = cqActive(c), per = (c.comp && c.comp.persona) || 'stoic';
    if (!s) { d.cq = d.done.length + 1; d.prog = 0; const ns = cqActive(c); saveGame(); return compMenu(+v, '“' + new RNG(hashStr(c.name) + d.cq).pick(CQ_ASK[per] || CQ_ASK.stoic) + '”\n\nOath — ' + CQ_TITLE[d.done.length] + ': ' + ns.t + '.'); }
    if (d.prog >= s.n) {
      d.done.push(d.done.length); d.prog = 0; d.bond = Math.min(10, d.bond + 2);
      refreshPlayer(true); saveGame(); sfx('level');
      const fin = d.done.length >= 3;
      banner(fin ? c.name + ' is Oathbound' : 'Oath fulfilled', fin ? 'Their strength is yours: the whole party fights harder.' : c.name.split(' ')[0] + ' grows stronger (+5% damage, +8% health, +3 defence).', 3600);
      return compMenu(+v, '“' + new RNG(d.done.length + hashStr(c.name)).pick(CQ_DONE) + '”');
    }
    return compMenu(+v, 'Oath — ' + CQ_TITLE[d.done.length] + ': ' + s.t + '. Progress ' + d.prog + '/' + s.n + '.');
  }
  fireMenu();
}
// a short scene at the fire: companions talking to each other
const BANTER = [
  ['Do you ever think about what we will do when this is over?', 'Sleep. For a year. Then complain about being bored.'],
  ['You snore, you know.', 'I keep watch with my eyes closed. It is a technique.'],
  ['That last fight — you saved my life.', 'Then you owe me a drink. Two, if it was close.'],
  ['What did you lose to {C}?', 'Enough. Ask me again when it is gone from the world.'],
  ['The stars look wrong tonight.', 'Everything looks wrong since {C}. The stars are just honest about it.'],
  ['Why do you follow {H}?', 'Because {H} keeps walking toward the thing everyone else runs from.'],
  ['I heard a song about us in the last town.', 'Was I in it?', 'You were the part where everybody runs.'],
];
function fireCut() {
  const al = G.allies.filter((a) => a.camp), r = CUT_RNG(), shots = [], H = G.P.ch.name.split(' ')[0], C = G.chapterInfo.cal.name;
  if (!al.length) return shots;
  shots.push({ cam: camOrbit(0, 0, 9, 3.2, 0.6, 1.4, 0.8), line: 'Sparks climb into the dark. For a while, nobody is hunting anybody.' });
  const lines = r.pick(BANTER), cast = r.shuffle(al.slice());
  if (cast.length === 1) cast.push({ name: G.P.ch.name, pos: G.P.pos, h: 2.3, yaw: G.P.yaw, ch: G.P.ch, hero: true });
  lines.forEach((l, i) => { const sp = cast[i % 2]; shots.push({ cam: sp.hero ? camOrbit(sp.pos.x, sp.pos.z, 2.6, 1.6, -1.2, -1.0, 1.7) : camClose(sp, i % 2 ? 0.6 : -0.6, 2.2), who: sp.name, line: fill(l, { C, H }), col: sp.hero ? '#ffe08a' : '#9ff0b0', voice: sp.ch || sp }); });
  for (const a of al) a.yaw = Math.atan2(a.pos.x, a.pos.z);
  return shots;
}
{
  const dc = dialogClick;
  dialogClick = function (e) {
    if (G.dialog && G.dialog.campfire) { const t = e.target.closest('[data-d]'); if (t) campfireClick(t.dataset.d); return; }
    return dc(e);
  };
  const uf = updateFx;
  updateFx = function (dt) { uf(dt); tickCamp(dt); tickCampBtn(); };
  const uc = updateCamera;
  updateCamera = function (dt) { uc(dt); if (G.state === 'camp' && !G.cut) tickCamp(0); };
}
function tickCampBtn() {
  let b = null; try { b = $('campbtn'); } catch (e) { b = null; }
  if (!b && typeof document !== 'undefined' && document.body && document.createElement) {
    try { b = document.createElement('button'); b.id = 'campbtn'; b.type = 'button'; b.textContent = 'Camp'; b.onclick = (e) => { e.preventDefault(); enterCamp(); }; b.addEventListener && b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); document.body.appendChild(b); } catch (e) { b = null; }
  }
  if (!b || !b.style) return;
  const show = G.state === 'explore' && !G.cut && !G.paused;
  b.style.display = show ? 'block' : 'none';
  if (G.state === 'camp') { const t = G.timers; if (t && !t.length && !G.dialog && !G.cut) fireMenu(); }
}
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if (e.code === 'KeyC' && G.state === 'explore' && !G.paused && !G.cut) enterCamp(); });
// distance walked, for campfire talk
{
  const ux = updateExplore;
  updateExplore = function (dt) { ux(dt); const P = G.P, e = ext(); e.stats = e.stats || { dist: 0, kills: 0 }; if (G._lp) e.stats.dist += Math.min(5, Math.hypot(P.pos.x - G._lp.x, P.pos.z - G._lp.z)); G._lp = { x: P.pos.x, z: P.pos.z }; };
  const kl = kill;
  kill = function (e, src) { const was = e.dead; kl(e, src); if (!was && e.dead && e.team !== 'p') { const x = ext(); x.stats = x.stats || { dist: 0, kills: 0 }; x.stats.kills++; } };
}

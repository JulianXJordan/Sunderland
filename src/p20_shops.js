// ---------- shops: armory, skill tomes, tamer and pets, settlement info ----------
const PETS = [
  { id: 'hound', n: 'Ash Hound', shape: 'beast', col: '#6a4a3a', acc: '#ff8a3a', sc: 0.62, hp: 1, dmg: 1.1, spd: 7.2, price: 220, el: 'fire', d: 'Loyal, quick, and warm to the touch.' },
  { id: 'wolf', n: 'Frost Wolf Pup', shape: 'beast', col: '#8fa4b8', acc: '#cfeaff', sc: 0.6, hp: 1.1, dmg: 1, spd: 7.4, price: 240, el: 'frost', d: 'Silent on snow. Never wet-nosed.' },
  { id: 'cat', n: 'Shadow Cat', shape: 'beast', col: '#2a2a3a', acc: '#b08aff', sc: 0.5, hp: 0.8, dmg: 1.4, spd: 8, price: 300, el: 'shadow', d: 'Does what it likes, which happens to be killing.' },
  { id: 'beetle', n: 'Stone Beetle', shape: 'crawler', col: '#6a6a60', acc: '#ffd870', sc: 0.6, hp: 1.6, dmg: 0.8, spd: 6, price: 260, el: 'earth', d: 'A walking boulder with opinions.' },
  { id: 'wisp', n: 'Ember Wisp', shape: 'wisp', col: '#ff9a50', acc: '#ffe090', sc: 0.6, hp: 0.7, dmg: 1.5, spd: 7, price: 380, el: 'fire', d: 'Hovers, glows, and hates the dark.' },
  { id: 'golem', n: 'Moss Golem', shape: 'brute', col: '#4a6a3a', acc: '#a8ff8a', sc: 0.45, hp: 2.2, dmg: 0.9, spd: 5.4, price: 460, el: 'earth', d: 'Small as golems go. Strong as they come.' },
];
const PET_BY_ID = {}; PETS.forEach((p) => { PET_BY_ID[p.id] = p; });
function petFam(p) { return { shape: p.shape, col: p.col, acc: p.acc, sc: p.sc, seed: hashStr('pet' + p.id), hp: 1, dmg: 1, el: p.el, name: p.n }; }
function makePet(pet) {
  const sp = PET_BY_ID[pet.id], P = G.P, d = deriveStats(P.ch);
  const m = buildMonster(petFam(sp), 1, new RNG(hashStr('pet' + sp.id)));
  const maxHp = d.maxHp * 0.55 * sp.hp;
  return {
    id: ENT_ID++, team: 'p', kind: 'minion', pet: true, name: sp.n, level: P.ch.level,
    pos: new THREE.Vector3(), kb: new THREE.Vector3(), yaw: 0, hp: maxHp, maxHp, atk: d.atk * 0.32 * sp.dmg, def: d.def * 0.5, spd: sp.spd, r: 0.5, h: m.h,
    m, mesh: m.g, bar: null, buffs: newBuffs(), ai: { cd: 0.6, tgt: null, retarget: 0 }, life: 1e9, flash: 0, t: Math.random() * 10, dead: false, down: false, mv: 0, crit: 0.08, el: sp.el,
  };
}
function syncPet(force) {
  const key = G.pet ? G.pet.id : '';
  if (!force && key === G.petKey) return;
  G.petKey = key;
  if (G.petM) { G.world.remove(G.petM.g); G.petM = null; }
  if (!G.pet) return;
  const sp = PET_BY_ID[G.pet.id]; if (!sp) { G.pet = null; return; }
  const m = buildMonster(petFam(sp), 1, new RNG(hashStr('pet' + sp.id)));
  m.g.position.set(G.P.pos.x + 2, G.P.pos.y, G.P.pos.z + 2); G.world.add(m.g);
  G.petM = { m, x: G.P.pos.x + 2, z: G.P.pos.z + 2, yaw: 0, t: 0 };
}
function updatePet(dt) {
  const p = G.petM; if (!p) return;
  const P = G.P, tx = P.pos.x - Math.sin(P.yaw) * -2.2 + Math.cos(P.yaw) * 1.6, tz = P.pos.z + Math.cos(P.yaw) * -2.2 - Math.sin(P.yaw) * 1.6;
  let dx = tx - p.x, dz = tz - p.z; const d = Math.hypot(dx, dz);
  if (d > 30) { p.x = tx; p.z = tz; dx = dz = 0; }
  const sp = Math.min(d * 3.2, 10) * dt, mv = d > 0.5 ? 1 : 0;
  if (d > 0.4) { p.x += (dx / d) * sp; p.z += (dz / d) * sp; p.yaw += angDiff(p.yaw, Math.atan2(-dx, -dz)) * Math.min(1, dt * 8); }
  p.t += dt;
  p.m.g.position.set(p.x, Math.max(heightAt(p.x, p.z), WL - 0.5), p.z); p.m.g.rotation.y = p.yaw;
  animateModel(p.m, p.t, mv ? 1 : 0, dt);
}
function armorStock(d) {
  const ch = G.P.ch, tier = tierOfKey(d.loc ? d.loc.tkey : ''), lvl = ch.level + tier * 2, out = [];
  SLOTS.forEach((sl, i) => {
    const rng = new RNG(hashStr(G.seed + '|arm|' + d.id + '|' + (G.stockN || 0) + '|' + Math.floor(ch.level / 3) + '|' + i));
    const it = genItem(rng, lvl, sl, tier >= 3 ? 2 : tier >= 2 ? 1 : 0, ch.cls);
    it.price = WP(itemValue(it) * 3 + 15, 'gear', it.q); it.sid = d.id + '|' + (G.stockN || 0) + '|' + Math.floor(ch.level / 3) + '|' + i;
    if (!(G.soldStock && G.soldStock.has(it.sid))) out.push(it);
  });
  return out;
}
function tomeStock(d) {
  const ch = G.P.ch, out = [];
  for (let i = 0; i < 3; i++) {
    const rng = new RNG(hashStr(G.seed + '|tome|' + d.id + '|' + (G.stockN || 0) + '|' + Math.floor(ch.level / 4) + '|' + i));
    const used = { shapes: new Set(ch.kit.map((s) => s.shape)), names: new Set() };
    const base = i === 1 ? genTerrainSkill(rng, ch.race, ch.cls, used, 2) : genSkill(rng, ch.race, ch.cls, used, i === 2 ? 4 : 2), el = rng.chance(0.5) ? ch.cls.el : rng.pick(Object.keys(EL));
    const sk = Object.assign({}, base, { el, special: true, src: 'the Skill Shop', seed: rng.int(1, 1e9), power: base.power * (1.1 + i * 0.08), mods: base.mods.slice() });
    const dmg = DMG_SHAPES.has(sk.shape), pool = (dmg ? Object.keys(MODS).filter((m) => !(MODS[m].only && !MODS[m].only.includes(sk.shape))) : ['swift', 'wide']).filter((m) => !sk.mods.includes(m));
    if (sk.mods.length < 2 + (i === 2 ? 1 : 0) && pool.length) sk.mods.push(rng.pick(pool));
    sk.base = base.base; sk.name = i === 1 ? base.name : rng.pick(EL[el].adj) + ' ' + base.base;
    sk.price = WP(140 + ch.level * 26 + i * 70, 'tome'); sk.sid = d.id + '|t|' + (G.stockN || 0) + '|' + Math.floor(ch.level / 4) + '|' + i;
    if (!(G.soldStock && G.soldStock.has(sk.sid))) out.push(sk);
  }
  return out;
}
function offerSkill(sk, src) {
  const P = G.P, ch = P.ch;
  if (!ch.over) ch.over = [null, null, null, null, null];
  const empty = P.kit.findIndex((s, i) => !s && (typeof SLOT_LEVELS === 'undefined' || (SLOT_LEVELS[i] || 0) <= ch.level));
  if (empty >= 0) { ch.over[empty] = sk; refreshPlayer(true); banner('New skill: ' + sk.name, src, 3600); saveGame(); return true; }
  G.paused = true; G.dialog = { special: sk };
  $('dialog').classList.remove('hidden');
  $('dwho').textContent = src; $('dsub').textContent = 'A new skill: ' + sk.name;
  dlgText(skillDesc(sk) + ' Your unlocked skill slots are full. Choose a skill to forget and take this one in its place.', P.kit.map((s, i) => (s ? ['Forget ' + (i + 1) + '. ' + s.name, 'forget:' + i] : null)).filter(Boolean).concat([['Decline (refund)', 'declinesk']]));
  return false;
}
function sellSpare() {
  let g = 0, n = 0; G.bag = (G.bag || []).filter((it) => { if (itemScore(it) <= itemScore(equippedOf(G.P.ch, it.slot))) { g += itemValue(it); n++; return false; } return true; });
  G.gold += g; return [n, g];
}
function shopMenu(npc, opts) {
  const d = npc.data;
  if (d.role === 'merchant') opts.push(['Sell spare gear', 'sellspare']);
  if (d.role === 'armorer') opts.push(['Browse the armory', 'armory']);
  if (d.role === 'scholar') opts.push(['Browse skill tomes', 'tomes']);
  if (d.role === 'tamer') { opts.push(['See the beasts for sale', 'pets']); if (G.pet) opts.push(['Your companion: ' + PET_BY_ID[G.pet.id].n, 'petinfo']); }
  if (['innkeeper', 'mayor', 'king', 'board', 'guild'].includes(d.role)) opts.push(['How is this place doing?', 'town']);
}
function shopClick(a, npc) {
  const d = npc.data, ch = G.P.ch;
  if (a === 'rest') { G.tavernRot = (G.tavernRot || 0) + 1; return false; }
  if (a === 'town') { const t = d.loc ? townByKey(d.loc.tkey) : null; dlgText(t && d.loc.kind === 'town' ? '“' + settlementReport(t) + '”' : '“Quiet place. Quiet people.”', [['Back', 'back'], ['Leave', 'leave']]); return true; }
  if (a === 'sellspare') { const [n, g] = sellSpare(); sfx('pick'); dlgText(n ? '“Let me see… ' + n + ' piece' + (n > 1 ? 's' : '') + ', ' + g + ' gold. Done.”' : '“Nothing in your bag is worth less than what you wear. Keep it, or hunt something better.”', [['Back', 'back'], ['Leave', 'leave']]); return true; }
  if (a === 'armory') {
    const st = armorStock(d);
    dlgText(st.length ? '“Everything here fits someone. Maybe you.”' : '“Sold out. The next shipment comes when you have grown a bit.”', st.map((it, i) => [it.name + ' • ' + itemTip(it) + ' • ' + it.price + 'g', 'abuy:' + i]).concat([['Back', 'back'], ['Leave', 'leave']]));
    return true;
  }
  if (a.startsWith('abuy:')) {
    const it = armorStock(d)[+a.slice(5)];
    if (!it) return shopClick('armory', npc) || true;
    if (G.gold < it.price) { dlgText('“Not enough gold for the ' + it.name + '. Come back flush.”', [['Back', 'armory']]); return true; }
    G.gold -= it.price; (G.soldStock = G.soldStock || new Set()).add(it.sid);
    const r = giveItem(Object.assign({}, it, { price: undefined, sid: undefined }), true); sfx('pick');
    dlgText(r === 'equipped' ? '“Wear it well. That is yours now — and already on you.”' : r === 'bag' ? '“Wrapped and in your bag. Not better than what you wear, but yours.”' : '“Your bag is full. I bought it right back — half price, no hard feelings.”', [['Keep browsing', 'armory'], ['Leave', 'leave']]);
    return true;
  }
  if (a === 'tomes') {
    const st = tomeStock(d);
    dlgText(st.length ? '“Each of these was written by someone who learned it the hard way. A tome teaches one skill; learn it, and it replaces one you know.”' : '“Nothing new on the shelves. Come back when you have grown.”', st.map((sk, i) => [sk.name + ' (' + sk.shape + ', ' + EL[sk.el].n + ') • ' + sk.price + 'g', 'tbuy:' + i]).concat([['Back', 'back'], ['Leave', 'leave']]));
    return true;
  }
  if (a.startsWith('tbuy:')) {
    const sk = tomeStock(d)[+a.slice(5)];
    if (!sk) return shopClick('tomes', npc) || true;
    if (G.gold < sk.price) { dlgText('“The tome costs ' + sk.price + ' gold. Knowledge is not a gift.”', [['Back', 'tomes']]); return true; }
    G.gold -= sk.price; (G.soldStock = G.soldStock || new Set()).add(sk.sid); sk.refund = sk.price; sfx('level');
    const gone = sk.price; delete sk.price;
    if (offerSkill(sk, 'Tome from ' + (d.loc ? d.loc.name : 'the shop'))) dlgText('“Study it well. ' + skillDesc(sk) + '”', [['Keep browsing', 'tomes'], ['Leave', 'leave']]);
    return true;
  }
  if (a === 'pets') {
    dlgText('“Beasts that are raised with care will fight at your side. You can keep one at a time; a new one replaces the old.”', PETS.map((p) => [p.n + ' (' + p.shape + ') • ' + WP(p.price, 'plain') + 'g' + (G.pet && G.pet.id === p.id ? ' • yours' : ''), 'pbuy:' + p.id]).concat([['Back', 'back'], ['Leave', 'leave']]));
    return true;
  }
  if (a.startsWith('pbuy:')) {
    const p = PET_BY_ID[a.slice(5)];
    if (!p || (G.pet && G.pet.id === p.id)) { dlgText('“You already have that one.”', [['Back', 'pets']]); return true; }
    if (G.gold < WP(p.price, 'plain')) { dlgText('“' + WP(p.price, 'plain') + ' gold for the ' + p.n + '. They eat well.”', [['Back', 'pets']]); return true; }
    G.gold -= WP(p.price, 'plain'); G.pet = { id: p.id, bond: 0 }; syncPet(true); sfx('level'); toast(p.n + ' follows you now.'); saveGame();
    dlgText('“' + p.d + ' Treat it well.”', [['Back', 'back'], ['Leave', 'leave']]);
    return true;
  }
  if (a === 'petinfo') { const p = PET_BY_ID[G.pet.id]; dlgText('“Your ' + p.n + ' — ' + p.d + ' It fights beside you in every battle, drawing blood on your behalf.”', [['Release it', 'prelease'], ['Back', 'back']]); return true; }
  if (a === 'prelease') { G.pet = null; syncPet(true); dlgText('“It bounds off toward the trees. Perhaps it will wait for you.”', [['Back', 'back'], ['Leave', 'leave']]); return true; }
  return false;
}

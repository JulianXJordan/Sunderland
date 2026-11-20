// ---------- equipment: seven slots, generated armor, bag, scoring ----------
const SLOTS = ['weapon', 'head', 'torso', 'waist', 'legs', 'boots', 'arms'];
const SLOT_N = { weapon: 'Weapon', head: 'Head', torso: 'Torso', waist: 'Waist', legs: 'Legs', boots: 'Boots', arms: 'Arms' };
const MAT_N = ['Cloth', 'Leather', 'Mail', 'Plate'];
const MAT_COL = [['#7a6aa8', '#a8684a', '#5a7a9a', '#8a5a6a', '#6a8a6a'], ['#6a4a2e', '#8a5e36', '#4e3a2a', '#7a6a4a'], ['#8a93a0', '#78828f', '#9a8a70'], ['#c4ccd6', '#d4b86a', '#a8b4c4', '#8a98ac']];
const ARMOR_NAMES = {
  head: [['Circlet', 'Hood', 'Cowl', 'Headwrap'], ['Cap', 'Leather Hood', 'Mask', 'Skullcap'], ['Coif', 'Nasal Helm', 'Kettle Helm', 'Mail Hood'], ['Great Helm', 'Crowned Helm', 'Visored Helm', 'Horned Helm']],
  torso: [['Robe', 'Vestments', 'Tunic', 'Mantle'], ['Jerkin', 'Leather Vest', 'Brigandine', 'Studded Coat'], ['Hauberk', 'Mail Shirt', 'Scale Coat', 'Chainmail'], ['Breastplate', 'Cuirass', 'Plate Harness', 'Warplate']],
  waist: [['Sash', 'Cord', 'Girdle', 'Rope Belt'], ['Belt', 'Utility Belt', 'Bandolier', 'Strap'], ['Mail Belt', 'Chain Girdle', 'Tassets', 'Fauld'], ['War Belt', 'Plate Girdle', 'Champion Belt', 'Cincture']],
  legs: [['Skirt', 'Trousers', 'Leggings', 'Kilt'], ['Leather Pants', 'Hide Leggings', 'Breeches', 'Chaps'], ['Mail Chausses', 'Scale Leggings', 'Mail Skirt', 'Chain Legs'], ['Greaves', 'Cuisses', 'Plate Leggings', 'War Legs']],
  boots: [['Slippers', 'Sandals', 'Wraps', 'Shoes'], ['Boots', 'Hide Boots', 'Treads', 'Walkers'], ['Mail Boots', 'Riveted Boots', 'Chain Sabatons', 'Marchers'], ['Sabatons', 'Plate Boots', 'Warboots', 'Stompers']],
  arms: [['Cuffs', 'Wristwraps', 'Sleeves', 'Armbands'], ['Bracers', 'Leather Gloves', 'Vambraces', 'Archer Guards'], ['Mail Sleeves', 'Chain Gauntlets', 'Ring Bracers', 'Mail Mitts'], ['Gauntlets', 'Pauldrons', 'Plate Vambraces', 'Warbracers']],
};
// which cloth the class would wear: [min material, max material]
const ARCH_MAT = { martial: [1, 3], tank: [2, 3], shadow: [0, 2], ranged: [0, 2], arcane: [0, 1], divine: [0, 2], nature: [0, 1], support: [0, 2] };
const SLOT_W = { head: 0.7, torso: 1.4, waist: 0.5, legs: 1, boots: 0.6, arms: 0.7 };
const RAR = [['Worn', '#8a8f99'], ['Plain', '#cfd4dc'], ['Fine', '#7fe08f'], ['Gleaming', '#6ab8ff'], ['Runed', '#b98aff'], ['Masterwork', '#ffb347'], ['Ancient', '#ff7a4a'], ['Mythic', '#ff4fa8']];
const BAG_MAX = 36;
function genArmor(rng, level, slot, bonus, cls) {
  const q = clamp(Math.floor(rng.range(0, 4) + level / 8 + (bonus || 0)), 0, 7);
  const am = ARCH_MAT[cls ? cls.arch : 'martial'], t = clamp(rng.int(am[0], am[1]) + (q >= 6 && rng.chance(0.4) ? 1 : 0), 0, 3);
  const el = q >= 3 && rng.chance(0.55) ? rng.pick(Object.keys(EL)) : null;
  const base = rng.pick(ARMOR_NAMES[slot][t]);
  let name = (el ? rng.pick(EL[el].adj) + ' ' : '') + WQ[q] + ' ' + base;
  if (q >= 4) name += ' of ' + rng.pick(ABSTRACT);
  const w = SLOT_W[slot], pw = (1 + level * 0.85) * w * (1 + q * 0.13) * (0.75 + t * 0.2) * rng.range(0.92, 1.12);
  const it = { slot, name, q, t, el, level, col: el && rng.chance(0.5) ? EL[el].c : rng.pick(MAT_COL[t]), def: +(pw * 0.9).toFixed(1), hp: 0, mana: 0, stam: 0, crit: 0, spd: 0, atk: 0 };
  if (t >= 2) it.hp = Math.round(pw * 1.6); else if (t === 1) it.stam = Math.round(pw * 1.2); else it.mana = Math.round(pw * 1.4);
  if (t === 0) it.def = +(it.def * 0.6).toFixed(1);
  if (q >= 3) { if (cls && (cls.arch === 'shadow' || cls.arch === 'ranged')) it.crit = +(0.006 * q).toFixed(3); else it.atk = +(pw * 0.25 * (q - 2)).toFixed(1); }
  if (q >= 5 && slot === 'boots') it.spd = +(0.02 * (q - 4)).toFixed(3);
  return it;
}
function genItem(rng, level, slot, bonus, cls) { return slot === 'weapon' ? genWeapon(rng, level, pickWType(rng, cls), bonus, cls) : genArmor(rng, level, slot, bonus, cls); }
function randSlot(rng) { return rng.pick(['weapon', 'head', 'torso', 'torso', 'waist', 'legs', 'boots', 'arms', 'arms', 'head']); }
function itemScore(it) {
  if (!it) return 0;
  return (it.slot === 'weapon' ? it.dmg * 3 : 0) + (it.def || 0) + (it.hp || 0) / 5 + (it.mana || 0) / 6 + (it.stam || 0) / 6 + (it.crit || 0) * 200 + (it.atk || 0) * 1.2 + (it.spd || 0) * 150;
}
function itemValue(it) { return Math.max(2, Math.round(itemScore(it) * 1.4 * (1 + it.q * 0.25))); }
function gearSum(ch) {
  const s = { def: 0, hp: 0, mana: 0, stam: 0, crit: 0, spd: 0, atk: 0 }, g = ch.gear;
  if (g) for (const k of SLOTS) { const it = g[k]; if (it) for (const f in s) s[f] += it[f] || 0; }
  facPerk(ch, s);
  return s;
}
function itemTip(it) {
  if (!it) return '';
  const b = [];
  if (it.def) b.push('Def +' + it.def); if (it.hp) b.push('HP +' + it.hp); if (it.mana) b.push('Mana +' + it.mana); if (it.stam) b.push('Stam +' + it.stam);
  if (it.crit) b.push('Crit +' + (it.crit * 100).toFixed(1) + '%'); if (it.atk) b.push('Atk +' + it.atk); if (it.spd) b.push('Speed +' + (it.spd * 100).toFixed(0) + '%');
  return it.slot === 'weapon' ? 'Damage ' + it.dmg + (it.el ? ' • ' + EL[it.el].n : '') + (b.length ? ' • ' + b.join(', ') : '') : MAT_N[it.t] + ' • ' + b.join(', ');
}
function itemCol(it) { return RAR[it.q][1]; }
// where an item goes: equip when it is an upgrade, else keep in the bag (sell when full)
function equippedOf(ch, slot) { return slot === 'weapon' ? ch.weapon : (ch.gear || {})[slot]; }
function equipItem(ch, it) {
  ch.gear = ch.gear || {};
  const old = equippedOf(ch, it.slot);
  if (it.slot === 'weapon') ch.weapon = it; else ch.gear[it.slot] = it;
  return old;
}
function giveItem(it, quiet) {
  const ch = G.P.ch; G.bag = G.bag || [];
  const cur = equippedOf(ch, it.slot);
  if (itemScore(it) > itemScore(cur) * 1.02 || (!cur && it.slot !== 'weapon')) {
    const old = equipItem(ch, it);
    if (old && G.bag.length < BAG_MAX) G.bag.push(old); else if (old) G.gold += itemValue(old);
    refreshPlayer(true); buildViewmodel(); G.fKey = '';
    if (!quiet) toast('Equipped ' + it.name + ' — ' + itemTip(it));
    return 'equipped';
  }
  if (G.bag.length < BAG_MAX) { G.bag.push(it); if (!quiet) toast('Picked up ' + it.name); return 'bag'; }
  const g = itemValue(it); G.gold += g; if (!quiet) toast('Bag full — sold ' + it.name + ' for ' + g + 'g.'); return 'sold';
}
function gearLook(ch) {
  const g = ch.gear; if (!g) return null;
  const o = {};
  for (const k of SLOTS) if (k !== 'weapon' && g[k]) o[k] = { t: g[k].t, c: g[k].col, q: g[k].q };
  return Object.keys(o).length ? o : null;
}

// how a held weapon is drawn: variant shape and tint, plus an elemental ornament when it carries an element
function wvarFor(ch) {
  const wt = wtype(ch), w = ch.weapon && ch.weapon.type === wt ? ch.weapon : null, vl = WVAR[wt]; if (!vl) return null;
  const v = vl[w && w.vi !== undefined && vl[w.vi] ? w.vi : wt === ch.cls.weapon ? classVariants(ch.cls)[0] : hashStr(ch.name || 'x') % vl.length] || vl[0];
  return w && w.el ? [v[0], v[1], v[2], v[3], EL[w.el].c, w.el] : v;
}

// ---------- body types, personality idles, faction membership and arms, biome bestiaries, monster overhaul ----------
// ----- body types: [name, width, height, depth, shoulder breadth, belly] -----
const BODY = {
  lean: ['Lean', 0.9, 1.03, 0.9, 0.94, 0], average: ['Average', 1, 1, 1, 1, 0], athletic: ['Athletic', 1.02, 1.02, 1, 1.12, 0], heavy: ['Heavy', 1.16, 0.98, 1.22, 1.08, 1],
  towering: ['Towering', 0.97, 1.1, 0.97, 1.04, 0], stocky: ['Stocky', 1.12, 0.92, 1.12, 1.1, 0], gaunt: ['Gaunt', 0.84, 1.05, 0.82, 0.9, 0], hulking: ['Hulking', 1.14, 1.04, 1.12, 1.28, 0], wiry: ['Wiry', 0.92, 0.96, 0.9, 0.98, 0], portly: ['Portly', 1.1, 0.95, 1.2, 1.0, 1],
};
const BODY_BY_LOOK = {
  human: ['average', 'lean', 'athletic', 'heavy', 'towering'], elf: ['lean', 'average', 'towering', 'athletic'], dwarf: ['stocky', 'heavy', 'hulking', 'average'], orc: ['hulking', 'athletic', 'heavy', 'towering'],
  goblin: ['wiry', 'gaunt', 'portly', 'average'], gnome: ['average', 'portly', 'wiry', 'stocky'], halfling: ['average', 'portly', 'lean', 'stocky'], tiefling: ['lean', 'athletic', 'average', 'towering'],
  fey: ['lean', 'wiry', 'average', 'gaunt'], giant: ['hulking', 'towering', 'heavy', 'athletic'], undead: ['gaunt', 'lean', 'average', 'towering'], crystal: ['athletic', 'hulking', 'average', 'lean'],
  drake: ['athletic', 'hulking', 'lean', 'heavy'], beast: ['athletic', 'lean', 'hulking', 'stocky'],
};
function bodyList(look) { return BODY_BY_LOOK[look] || BODY_BY_LOOK.human; }
function bodyType(o, look) {
  const L = bodyList(look);
  const i = o.body !== undefined && o.body !== null ? o.body : (hashStr('body|' + (o.name || '') + o.skin + (o.cloth || '')) >>> 0);
  return BODY[L[i % L.length]];
}
// ----- personality idles -----
const IDLES = ['stoic', 'cheerful', 'grim', 'scholar', 'proud', 'wry', 'devout', 'feral', 'nervous', 'weary'];
const ROLE_IDLE = { merchant: 'cheerful', smith: 'grim', armorer: 'grim', priest: 'devout', scholar: 'scholar', king: 'proud', tamer: 'feral', guard: 'stoic', captain: 'stoic', innkeep: 'cheerful', elder: 'weary', guild: 'proud', board: 'weary' };
function idleFor(o) { return IDLES.includes(o.idle) ? o.idle : IDLES[(hashStr('idle|' + (o.name || '') + o.skin + (o.cloth || '')) >>> 0) % IDLES.length]; }
function animIdle(m, t, mv) {
  const P = m.parts; if (!P || !P.head || mv > 0.08 || m.atk > 0 || m.fol > 0 || m.s0 > 0.02) { if (m.idleK) m.idleK = Math.max(0, m.idleK - 0.08); if (!m.idleK) return; }
  else m.idleK = Math.min(1, (m.idleK || 0) + 0.04);
  const k = m.idleK, h = P.head.rotation, u = m.upper.rotation, ph = m.idleP || (m.idleP = Math.random() * 20), tt = t + ph;
  const pulse = (per, len) => { const x = (tt % per) / len; return x < 1 ? Math.sin(x * Math.PI) : 0; }; // an occasional gesture
  switch (m.idle) {
    case 'cheerful': m.body.position.y += Math.abs(Math.sin(tt * 2.4)) * 0.035 * k; u.z += Math.sin(tt * 1.2) * 0.05 * k; h.z += Math.sin(tt * 1.2 + 1) * 0.1 * k; h.x -= 0.06 * k; break;
    case 'grim': h.x += 0.2 * k; u.x += 0.05 * k; h.y += Math.sin(tt * 0.35) * 0.22 * k; break;
    case 'scholar': h.x += (-0.12 + pulse(9, 2.2) * 0.34) * k; h.y += Math.sin(tt * 0.5) * 0.3 * k; h.z += 0.06 * k; break;
    case 'proud': u.x -= 0.09 * k; h.x -= 0.16 * k; h.y += Math.sin(tt * 0.25) * 0.12 * k; break;
    case 'wry': h.z += 0.17 * k; u.z -= (0.05 + Math.sin(tt * 0.45) * 0.03) * k; h.y += (0.12 + pulse(7, 1.2) * 0.3) * k; break;
    case 'devout': h.x += (0.08 + pulse(8, 4) * 0.32) * k; u.x += pulse(8, 4) * 0.1 * k; break;
    case 'feral': u.x += 0.17 * k; h.x -= 0.1 * k; h.y += (Math.sin(tt * 0.9) * 0.2 + (Math.sin(tt * 7) > 0.92 ? 0.25 : 0)) * k; m.body.position.y -= 0.04 * k; break;
    case 'nervous': h.y += Math.sin(tt * 2.8) * 0.16 * k; u.z += Math.sin(tt * 3.4) * 0.025 * k; m.body.position.y += Math.sin(tt * 6) * 0.006 * k; break;
    case 'weary': u.x += 0.13 * k; h.x += (0.16 + Math.sin(tt * 0.6) * 0.05) * k; m.body.position.y -= (0.03 + Math.sin(tt * 0.9) * 0.012) * k; break;
    default: h.y += Math.sin(tt * 0.2) * 0.05 * k; // stoic: almost motionless
  }
}
// ----- joining a faction: its colours and its arms -----
const FAC_MAT = { crown: 3, iron: 2, thorn: 1, veil: 1 };
const FAC_PERK = { crown: 'Sworn shield: bonus Defence', iron: 'Covenant steel: bonus Attack', thorn: 'Wild blood: bonus Health and Stamina', veil: 'Hidden hand: bonus Critical chance' };
function facTier(fid) { const v = facRep(fid); return v >= 60 ? 2 : v >= 30 ? 1 : 0; }
const FAC_RANKN = ['Initiate', 'Sworn', 'Champion'];
function factionArmor(fid, tier) {
  const F = FAC[fid], ch = G.P.ch, lv = ch.level, t = FAC_MAT[fid], q = [3, 5, 6][tier], out = [];
  for (const slot of SLOTS) {
    if (slot === 'weapon') continue;
    const w = SLOT_W[slot], pw = (1 + lv * 0.85) * w * (1 + q * 0.13) * (0.75 + t * 0.2) * 1.06;
    const it = { slot, name: F.rank.split(' ').pop() + ' ' + ARMOR_NAMES[slot][t][tier % 4] + (tier ? ' of the ' + FAC_RANKN[tier] : ''), q, t, el: F.el, level: lv, col: slot === 'torso' || slot === 'head' || slot === 'arms' ? F.col : shade(F.col2, 1.5), def: +(pw * 0.9).toFixed(1), hp: 0, mana: 0, stam: 0, crit: 0, spd: 0, atk: 0, fac: fid };
    if (t >= 2) it.hp = Math.round(pw * 1.6); else it.stam = Math.round(pw * 1.2);
    if (fid === 'veil') it.crit = +(0.006 * q).toFixed(3); else it.atk = +(pw * 0.25 * (q - 2)).toFixed(1);
    if (slot === 'boots' && q >= 5) it.spd = +(0.02 * (q - 4)).toFixed(3);
    out.push(it);
  }
  return out;
}
function grantFactionArmor(fid) {
  const e = ext(), tier = facTier(fid), ch = G.P.ch;
  for (const it of factionArmor(fid, tier)) { const old = equipItem(ch, it); if (old && !old.fac) { if ((G.bag = G.bag || []).length < BAG_MAX) G.bag.push(old); else G.gold += itemValue(old); } }
  e.facTier = tier; ch.fac = fid;
  refreshPlayer(true); buildViewmodel(); G.fKey = ''; saveGame();
}
function joinFaction(fid) {
  const e = ext(), F = FAC[fid];
  e.fac = fid; grantFactionArmor(fid);
  for (const r of F.rivals) addRep(r, -12);
  banner('Sworn to ' + F.n, 'You wear their colours now. ' + FAC_PERK[fid] + '.', 5200); sfx('level');
}
function leaveFaction() { const e = ext(), fid = e.fac; if (!fid) return; e.fac = null; e.facTier = -1; G.P.ch.fac = null; addRep(fid, -25); refreshPlayer(true); saveGame(); }
function syncFaction() { // keep the hero's look in step with membership (after loading a save, too)
  if (!G.P || !G.P.ch) return;
  const f = ext().fac || null;
  if ((G.P.ch.fac || null) !== f) { G.P.ch.fac = f; refreshPlayer(true); G.fKey = ''; }
}
function facPerk(ch, s) {
  if (!ch.fac) return;
  const lv = ch.level || 1;
  if (ch.fac === 'crown') s.def += 2 + lv * 0.6; else if (ch.fac === 'iron') s.atk += 1 + lv * 0.5; else if (ch.fac === 'thorn') { s.hp += 10 + lv * 2.5; s.stam += 20; } else if (ch.fac === 'veil') s.crit += 0.04;
}
function memberMenu(npc, opts) {
  const d = npc.data; if (!d.fid) return;
  const e = ext(), F = FAC[d.fid];
  if (!e.fac && facRep(d.fid) >= 10) opts.push(['Swear yourself to ' + F.n + ' (receive their arms)', 'fjoin']);
  else if (!e.fac) opts.push(['Ask how to join (' + Math.max(0, 10 - facRep(d.fid)) + ' more standing needed)', 'fhow']);
  if (e.fac === d.fid) { if (facTier(d.fid) > (e.facTier === undefined ? -1 : e.facTier)) opts.push(['Claim the arms of a ' + FAC_RANKN[facTier(d.fid)], 'farms']); opts.push(['Renounce your oath', 'fleave']); }
}
function memberClick(a, npc) {
  const d = npc.data; if (!d.fid) return false;
  const F = FAC[d.fid], back = [['Back', 'back'], ['Leave', 'leave']];
  if (a === 'fhow') { dlgText('“We do not arm strangers. Do our work — ask what we need done — and when we call you Friend, come back and kneel.”', back); return true; }
  if (a === 'fjoin') { if (ext().fac || facRep(d.fid) < 10) return true; joinFaction(d.fid); dlgText('“Rise. From this day the ' + F.short + ' feeds you, arms you and avenges you. Our enemies are yours — they will know it by what you wear.”\n\nYou receive a full set of ' + F.short + ' arms. ' + FAC_PERK[d.fid] + '.', back); return true; }
  if (a === 'farms') { grantFactionArmor(d.fid); sfx('level'); dlgText('“You have earned better steel. Wear it where they can see.”\n\nYour faction arms are reforged for the rank of ' + FAC_RANKN[facTier(d.fid)] + '.', back); return true; }
  if (a === 'fleave') { leaveFaction(); dlgText('“Then go. Keep the armour — it will remind our soldiers who to look for.”', back); return true; }
  return false;
}
// ----- bestiaries: six kinds of monster in every biome, remade each chapter -----
const NAT_SHAPES = { forest: ['beast', 'crawler', 'humanoid', 'avian', 'serpent'], plains: ['beast', 'avian', 'humanoid', 'brute', 'crawler'], desert: ['serpent', 'crawler', 'avian', 'brute', 'humanoid'], tundra: ['beast', 'brute', 'wisp', 'avian', 'humanoid'], swamp: ['ooze', 'serpent', 'crawler', 'wisp', 'humanoid'], ash: ['brute', 'wisp', 'crawler', 'serpent', 'ooze'], high: ['avian', 'brute', 'beast', 'wisp', 'humanoid'] };
const NAT_EL = { forest: ['venom', 'earth', 'shadow'], plains: ['storm', 'steel', 'blood'], desert: ['fire', 'earth', 'venom'], tundra: ['frost', 'storm', 'void'], swamp: ['venom', 'tide', 'blood'], ash: ['fire', 'shadow', 'void'], high: ['storm', 'earth', 'frost'] };
const NAT_ADJ = {
  forest: list('Rootbound,Mossback,Hollow,Thornhide'), plains: list('Gallows,Windworn,Tallgrass,Carrion'), desert: list('Sunbleached,Dune,Glass-Eyed,Parched'), tundra: list('Rime,Whiteout,Frostbitten,Pale'), swamp: list('Drowned,Mire,Leech,Bloated'), ash: list('Cinder,Slag,Smoldering,Charred'), high: list('Crag,Thunder,Skyless,Gale'),
  jungle: list('Strangler,Fever,Vine-Choked,Dripping'), autumn: list('Blood-Leaf,Gallowwood,Rust,Hanging'), bloom: list('Pale-Petal,Moonlit,Dreaming,Sweet-Rot'), badlands: list('Redrock,Bonedry,Vulture,Flayed'), glacier: list('Deep-Ice,Glimmer,Blue-Vein,Entombed'), blight: list('Rot,Pustule,Weeping,Maggot'), crystal: list('Shard,Prism,Faceted,Splintered'),
};
const NAT_NAME = { beast: list('Stalker,Howler,Mauler,Ravener'), crawler: list('Skitterer,Burrower,Weaver,Carrion-Crawler'), humanoid: list('Husk,Cultist,Thrall,Wretch'), brute: list('Hulk,Gorger,Trampler,Behemoth'), wisp: list('Lantern,Whisper,Gloam,Witchlight'), serpent: list('Coil,Lurker,Strangler,Wyrmling'), avian: list('Shrike,Carrion-Wing,Screecher,Harrow'), ooze: list('Blight,Maw,Seep,Glut') };
const BESTIARY = new Map();
function biomeFams(bk) {
  const ch = G.chapterInfo, key = G.seed + '|' + ch.n + '|' + bk;
  if (BESTIARY.has(key)) return BESTIARY.get(key);
  const base = BB(bk), rng = new RNG(WORLD_SEED + '|bestiary|' + ch.n + '|' + bk), B = BIOMES[bk] || BIOMES[base];
  const shapes = rng.shuffle((NAT_SHAPES[base] || NAT_SHAPES.forest).slice()).slice(0, 3), adjs = rng.shuffle((NAT_ADJ[bk] || NAT_ADJ[base] || NAT_ADJ.forest).slice());
  const nat = shapes.map((shape, i) => {
    const S = MSTAT[shape], el = rng.pick(NAT_EL[base] || ['shadow']), touched = ch.n >= 2 ? rng.pick(ch.cal.adj) + ' ' : '';
    const name = touched + adjs[i] + ' ' + rng.pick(NAT_NAME[shape]);
    const gc = B && B.g ? B.g[rng.int(0, 1)] : '#555555';
    return { id: 'n' + i + ':' + bk, name, plural: engPlural(name), shape, abil: rng.pick(ABILITIES[shape]), el, col: mixHex(shade(gc, 0.75), EL[el].c, 0.22), acc: ch.n >= 2 ? ch.cal.acc : EL[el].c, hp: S.hp, dmg: S.dmg, spd: S.spd, sc: S.sc * rng.range(0.9, 1.15), seed: rng.int(1, 1e9), native: bk };
  });
  const six = ch.fams.concat(nat);
  if (BESTIARY.size > 60) BESTIARY.clear();
  BESTIARY.set(key, six);
  return six;
}
function packFams(p) { // the three kinds a given pack is drawn from: a window onto the biome's six
  const six = biomeFams(biomeAt(p.x, p.z)), off = (p.seed >>> 2) % 6;
  return [0, 1, 2].map((c) => six[(c * 2 + off) % 6]);
}
function bestiaryHtml() {
  if (!G.P || G.state === 'title') return '';
  const bk = G.inArena ? G.encBiome : biomeAt(G.P.pos.x, G.P.pos.z); if (!BIOMES[bk] || BIOMES[bk].dg) return '';
  let h = '<h3 style="margin:12px 0 6px">What hunts in ' + esc(BIOMES[bk].n) + '</h3>';
  biomeFams(bk).forEach((f) => { h += '<div class="skl"><b style="color:' + f.acc + '">' + esc(f.name) + (f.native ? ' <span class="tag">native</span>' : ' <span class="tag">calamity</span>') + '</b><span class="hint">A ' + f.shape + ' of ' + EL[f.el].n.toLowerCase() + ' — ' + ABIL_TXT[f.abil] + '</span></div>'; });
  return h + '<p class="hint">Each land has six kinds. They are remade every time the main story moves to a new chapter.</p>';
}
// ----- monster overhaul: patterned hides, living eyes, mutations -----
let _famTex = null, _famEye = null;
const MSKIN = new Map(), MEYE = new Map();
function monsterSkinTex(fam) {
  const key = fam.shape + '|' + (fam.seed % 97);
  if (MSKIN.has(key)) return MSKIN.get(key);
  let t = null;
  try {
    const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
    if (c && c.createRadialGradient && typeof THREE.CanvasTexture === 'function') {
      const r = new RNG(fam.seed), kind = fam.seed % 5;
      c.fillStyle = '#e6e2dc'; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 900; i++) { c.globalAlpha = 0.12; c.fillStyle = r.chance(0.5) ? '#000' : '#fff'; c.fillRect(r.next() * S, r.next() * S, 1.5, 1.5); }
      const wrap = (fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { c.save(); c.translate(dx, dy); fn(); c.restore(); } };
      if (kind === 0) for (let i = 0; i < 9; i++) { const y = (i + 0.5) * S / 9, w = 3 + r.next() * 5, ph = r.next() * 6; wrap(() => { c.globalAlpha = 0.5; c.strokeStyle = '#1a1414'; c.lineWidth = w; c.beginPath(); for (let x = -8; x <= S + 8; x += 8) c.lineTo(x, y + Math.sin(x * 0.098 + ph) * 6); c.stroke(); }); }
      else if (kind === 1) for (let i = 0; i < 46; i++) { const x = r.next() * S, y = r.next() * S, q = 3 + r.next() * 8; wrap(() => { c.globalAlpha = 0.5; c.fillStyle = '#1c1616'; c.beginPath(); c.ellipse(x, y, q, q * 0.75, r.next() * 3, 0, 6.3); c.fill(); c.globalAlpha = 0.3; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, q * 0.4, 0, 6.3); c.fill(); }); }
      else if (kind === 2) for (let i = 0; i < 12; i++) { let x = r.next() * S, y = r.next() * S, a = r.next() * 6.3; const pts = [[x, y]]; for (let k = 0; k < 14; k++) { a += (r.next() - 0.5) * 1.1; x += Math.cos(a) * 7; y += Math.sin(a) * 7; pts.push([x, y]); } wrap(() => { c.globalAlpha = 0.6; c.strokeStyle = '#5a0c14'; c.lineWidth = 2.2; c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); }); }
      else if (kind === 3) { for (let gy = 0; gy < 6; gy++) for (let gx = 0; gx < 6; gx++) { const x = (gx + (gy % 2) * 0.5) * S / 6, y = gy * S / 6; wrap(() => { c.globalAlpha = 0.55; c.strokeStyle = '#161212'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, S / 11, 0.1, Math.PI - 0.1); c.stroke(); c.globalAlpha = 0.14; c.fillStyle = '#000'; c.beginPath(); c.arc(x, y + 3, S / 12, 0, Math.PI); c.fill(); }); } }
      else for (let i = 0; i < 26; i++) { const x = r.next() * S, y = r.next() * S, q = 8 + r.next() * 16; wrap(() => { const g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, r.chance(0.6) ? 'rgba(20,14,16,0.55)' : 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }); }
      t = new THREE.CanvasTexture(cv); if (THREE.RepeatWrapping !== undefined) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    }
  } catch (e) { t = null; }
  if (MSKIN.size > 120) MSKIN.clear();
  MSKIN.set(key, t);
  return t;
}
function monsterEyeTex(acc, style) {
  const key = acc + '|' + style;
  if (MEYE.has(key)) return MEYE.get(key);
  let t = null;
  try {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const c = cv.getContext('2d');
    if (c && c.createRadialGradient && typeof THREE.CanvasTexture === 'function') {
      c.fillStyle = '#1a0c0c'; c.fillRect(0, 0, 128, 64);
      const cx = 96, cy = 32, R = 22;
      const sg = c.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 2.2); sg.addColorStop(0, '#c8b890'); sg.addColorStop(1, '#3a1410'); c.fillStyle = sg; c.beginPath(); c.arc(cx, cy, R * 2.2, 0, 6.3); c.fill();
      c.strokeStyle = '#8a1a1a'; c.lineWidth = 1; for (let i = 0; i < 14; i++) { const a = i * 0.45; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a + 0.2) * R * 2.1, cy + Math.sin(a + 0.2) * R * 2.1); c.stroke(); }
      c.globalAlpha = 1;
      const ig = c.createRadialGradient(cx, cy, 2, cx, cy, R); ig.addColorStop(0, shade(acc, 1.6)); ig.addColorStop(0.6, acc); ig.addColorStop(1, shade(acc, 0.3)); c.fillStyle = ig; c.beginPath(); c.arc(cx, cy, R, 0, 6.3); c.fill();
      c.fillStyle = '#050304'; c.beginPath();
      if (style === 0) c.ellipse(cx, cy, R * 0.16, R * 0.86, 0, 0, 6.3); else if (style === 1) c.ellipse(cx, cy, R * 0.86, R * 0.2, 0, 0, 6.3); else if (style === 2) c.arc(cx, cy, R * 0.34, 0, 6.3); else { c.arc(cx - R * 0.3, cy, R * 0.2, 0, 6.3); c.arc(cx + R * 0.3, cy - R * 0.1, R * 0.16, 0, 6.3); c.arc(cx, cy + R * 0.4, R * 0.14, 0, 6.3); }
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(cx - R * 0.35, cy - R * 0.4, 2.6, 0, 6.3); c.fill();
      t = new THREE.CanvasTexture(cv);
    }
  } catch (e) { t = null; }
  MEYE.set(key, t);
  return t;
}
function eyeMesh(acc, sx, sy, sz, x, y, z, style) {
  const t = monsterEyeTex(typeof acc === 'number' ? '#' + acc.toString(16).padStart(6, '0') : acc, style);
  const o = t ? { map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0 } : { color: hexInt(acc), emissive: hexInt(acc) };
  const m = new THREE.Mesh(GEO.sph, typeof THREE.MeshStandardMaterial === 'function' ? new THREE.MeshStandardMaterial(o) : new THREE.MeshLambertMaterial({ color: hexInt(acc) }));
  m.scale.set(sx * 1.25, sy * 1.25, Math.max(sz, sx * 0.7)); m.position.set(x, y, z);
  return m;
}
function mutateMonster(m, fam) {
  if (!m || !m.g || fam.shape === 'humanoid' || fam.shape === 'brute') return;
  const r = new RNG(fam.seed + 9);
  const wx = r.range(0.86, 1.18), hy = r.range(0.9, 1.14);
  m.g.scale.set(wx, hy, r.range(0.9, 1.15));
  const hd = m.parts && m.parts.head;
  if (hd && hd.scale && hd.scale.setScalar) hd.scale.setScalar(r.range(0.86, 1.3));
  if (hd && hd.add && fam.seed % 3 === 0) { // too many eyes
    const n = 2 + (fam.seed % 4), st = fam.seed % 4;
    for (let i = 0; i < n; i++) { const sx = (i % 2 ? 1 : -1) * r.range(0.06, 0.26), q = r.range(0.05, 0.09); hd.add(eyeMesh(fam.acc, q, q * 0.8, q * 0.6, sx, r.range(0.14, 0.34), -r.range(0.12, 0.34), st)); }
  }
}
function installLife() {
  const bm = buildMonster;
  buildMonster = function (fam, mul, rng) {
    _famTex = monsterSkinTex(fam); _famEye = fam;
    let m; try { m = bm(fam, mul, rng); } finally { _famTex = null; _famEye = null; }
    mutateMonster(m, fam);
    return m;
  };
  const nk = newKit;
  newKit = function (mats) { const k = nk(mats); if (_famTex) k.famTex = _famTex; return k; };
  const mm = mkMesh;
  mkMesh = function (geo, color, sx, sy, sz, x, y, z, mats, emissive) {
    if (_famEye && emissive && !mats && geo === GEO.sph && Math.max(sx, sy, sz) <= 0.2 && color !== '#101010' && color !== '#ffffff') return eyeMesh(emissive, sx, sy, sz, x, y, z, _famEye.seed % 4);
    return mm(geo, color, sx, sy, sz, x, y, z, mats, emissive);
  };
}
installLife();

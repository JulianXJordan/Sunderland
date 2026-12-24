// =============================== Addendum 9 Part 1 steps 2+: tier dressing (§2.3), NPC routines (§2.4), aftermath memory (§2.5), crier (§2.7), hitching post (§2.8), market days (§2.9), sworn presence (§2.10) ===============================
const TIER_AT = [3, 8, 16, 30];
function nextTierAt(rep) { for (const n of TIER_AT) if (rep < n) return n; return null; }
function newsAdd(text) { const X = ext(); X.news = X.news || []; X.news.push({ t: text, day: gameDay() }); if (X.news.length > 12) X.news.shift(); }
function isNightNow() { return sunHeight() < -0.12; }
function marketDay(tkey) { return ((hashStr(WORLD_SEED + '|market|' + tkey) >>> 0) % 5) === (gameDay() % 5); }
const SHOP_ROLES = { armorer: 1, scholar: 1, tamer: 1, merchant: 1 };
const DRESS_MAT = {};
function dmat(c) { return DRESS_MAT[c] || (DRESS_MAT[c] = new THREE.MeshLambertMaterial({ color: c })); }
function dbox(g, x, y, z, w, h, d, c, ry) { const m = new THREE.Mesh(GEO.box, dmat(c)); m.scale.set(w, h, d); m.position.set(x, y, z); if (ry) m.rotation.y = ry; g.add(m); return m; }
function townDress(bd, t) {
  const tier = townTier(t), rep = (G.townRep && G.townRep[t.key]) || 0, rng = new RNG(WORLD_SEED + '|dress|' + t.key), g = new THREE.Group(); g.userData.dress = tier;
  const at = (a, r) => { const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; return [x, groundY(x, z), z]; };
  // the well, always
  { const [x, y, z] = at(2.2, 3.2); dbox(g, x, y + 0.45, z, 1.4, 0.9, 1.4, '#7a7468'); dbox(g, x, y + 1.6, z, 0.12, 1.4, 0.12, '#4a3a2a'); dbox(g, x, y + 2.35, z, 1.6, 0.12, 0.3, '#4a3a2a'); }
  if (tier >= 1) for (let i = 0; i < 2; i++) { const [x, y, z] = at(rng.range(0, TAU), rng.range(9, 12)); dbox(g, x, y + 0.5, z, 1.8, 1, 1, '#8a6a4a'); dbox(g, x, y + 1.9, z, 2.0, 0.08, 1.3, rng.pick(['#b03030', '#3060a0', '#c0a030'])); } // stalls
  if (tier >= 1) { const [x, y, z] = at(rng.range(0, TAU), 14); for (let k = 0; k < 4; k++) dbox(g, x + k * 0.6 - 0.9, y + 1.9, z, 0.45, 0.6, 0.04, rng.pick(['#e0e0d0', '#c0a080', '#a0b0c0'])); } // laundry
  if (tier >= 2) for (let i = 0; i < 4; i++) { const [x, y, z] = at(i * TAU / 4 + 0.4, 7.5); dbox(g, x, y + 1.2, z, 0.1, 2.4, 0.1, '#3a3a3a'); const l = dbox(g, x, y + 2.5, z, 0.3, 0.3, 0.3, '#ffd080'); l.userData.lantern = true; } // lanterns
  if (tier >= 2) for (let i = 0; i < 3; i++) { const [x, y, z] = at(rng.range(0, TAU), rng.range(10, 13)); dbox(g, x, y + 0.3, z, 1, 0.6, 0.5, '#6a4a30'); dbox(g, x, y + 0.75, z, 0.9, 0.3, 0.4, '#4a8a3a'); } // planters
  // the building under construction: its frame fills in toward the next threshold
  const nx = nextTierAt(rep);
  if (nx) {
    const prev = TIER_AT[TIER_AT.indexOf(nx) - 1] || 0, f = clamp((rep - prev) / (nx - prev), 0, 1), [x, y, z] = at(rng.range(0, TAU), 18), posts = 4;
    for (let k = 0; k < posts; k++) { const a = k * TAU / posts + 0.78; dbox(g, x + Math.cos(a) * 2.4, y + 1.6 * Math.max(0.15, f), z + Math.sin(a) * 2.4, 0.2, 3.2 * Math.max(0.15, f), 0.2, '#b08a5a'); }
    if (f > 0.5) dbox(g, x, y + 3.2 * f, z, 5, 0.15, 5, '#a07a4a');
    if (f > 0.85) dbox(g, x, y + 3.6, z, 5.4, 0.5, 5.4, '#7a3a2a');
    g.userData.construction = f;
  }
  // a hitching post by the inn, where a mount would wait
  { const [x, y, z] = at(4.4, 7.5); dbox(g, x, y + 0.6, z, 0.15, 1.2, 0.15, '#4a3a2a'); dbox(g, x + 0.9, y + 0.6, z, 0.15, 1.2, 0.15, '#4a3a2a'); dbox(g, x + 0.45, y + 1.1, z, 1.1, 0.1, 0.1, '#5a4a3a'); }
  // market day: more stalls, more people
  if (marketDay(t.key)) { for (let i = 0; i < 3; i++) { const [x, y, z] = at(i * 2.1 + 0.3, 5.6); dbox(g, x, y + 0.5, z, 1.6, 1, 0.9, '#7a5a3a'); dbox(g, x, y + 1.8, z, 1.8, 0.08, 1.2, rng.pick(['#c04040', '#4070b0', '#d0b040', '#50a050'])); } bd.market = true; }
  // aftermath: the memorial, and the one building that keeps its scars
  const M = townMemo(t.key);
  if (M.fallen && M.fallen.length) { const [x, y, z] = at(-1.2, 4.2); dbox(g, x, y + 0.8, z, 0.9, 1.6, 0.35, '#6a6a70'); const lb = labelSprite('Here they held: ' + M.fallen.slice(-6).join(', '), '#d8d8e0'); lb.position.set(x, y + 2.2, z); lb.scale.set(7, 0.9, 1); g.add(lb); bd.memorial = M.fallen.slice(); }
  if (M.raidWon) { const [x, y, z] = at(rng.range(0, TAU), 22); dbox(g, x, y + 1.6, z, 5.2, 3.3, 5.2, '#2a2420'); dbox(g, x + 1, y + 3.4, z, 2, 0.6, 2, '#1a1614'); bd.scarred = true; }
  bd.group.add(g);
}
{
  const bt = buildTown;
  buildTown = function (t) {
    const bd = bt(t);
    if (G.canonWorld || !bd || (typeof isRuined === 'function' && isRuined(t.key))) return bd;
    try {
      townDress(bd, t);
      if (townTier(t) >= 3 && !bd.npcs.some((n) => n.data && n.data.role === 'crier')) { const d = genCitizen(t.key + ':crier', 'citizen', false); d.role = 'crier'; d.name = 'Town Crier'; d.greet = 'Hear ye — or don\'t, but I\'m saying it anyway.'; addNpc(bd, d, t.x + 6, t.z + 3, t.x, t.z); }
    } catch (e) {}
    return bd;
  };
}
// ---- §2.4 routines: citizens walk seeded loops by day and go home at night; shops shut at dark ----
function npcLoop(n, t) {
  if (n._loop) return n._loop;
  const rng = new RNG(WORLD_SEED + '|loop|' + t.key + '|' + n.data.id);
  const pts = [[n.x, n.z], [t.x + Math.cos(2.2) * 4.6, t.z + Math.sin(2.2) * 4.6], [t.x + rng.range(-5, 5), t.z + rng.range(-5, 5)]];
  return (n._loop = { pts, i: 1, spd: rng.range(0.9, 1.4), home: [n.x, n.z], wait: rng.range(0.5, 1.5) });
}
{
  const ue = updateExplore;
  updateExplore = function (dt) {
    ue(dt);
    if (G.canonWorld || !G.P || G.dialog) return;
    const P = G.P, night = isNightNow();
    for (const [, b] of TOWNS) {
      if (!b.t || Math.hypot(P.pos.x - b.t.x, P.pos.z - b.t.z) > 90) continue;
      for (const n of b.npcs) {
        if (!n.data || n.data.role !== 'citizen' || n.gone || !n.mesh) continue;
        const L = npcLoop(n, b.t);
        const tgt = night ? L.home : L.pts[L.i];
        if (Math.hypot(P.pos.x - n.x, P.pos.z - n.z) < 4) continue; // they stop to let you talk
        if (L.wait > 0) { L.wait -= dt; continue; }
        const dx = tgt[0] - n.x, dz = tgt[1] - n.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { if (!night) { L.i = (L.i + 1) % L.pts.length; L.wait = 2 + (L.i * 1.7) % 3; } continue; }
        const s = Math.min(d, L.spd * dt); n.x += dx / d * s; n.z += dz / d * s;
        const y = groundY(n.x, n.z); n.mesh.g.position.set(n.x, y, n.z); n.mesh.g.rotation.y = Math.atan2(-dx, -dz);
        if (n.label) n.label.position.set(n.x, n.label.position.y, n.z);
        if (n.data.loc) { n.data.loc.x = n.x; n.data.loc.z = n.z; }
      }
    }
  };
  // §2.4 night, §2.7 the crier, §2.10 sworn presence: dialog keys on existing state
  const nm = npcMenu;
  npcMenu = function (npc, text) {
    if (!G.canonWorld && npc && npc.data) {
      const d = npc.data, tk = d.loc && d.loc.tkey, t = tk && townByKey(tk);
      if (SHOP_ROLES[d.role] && isNightNow()) return dlgText('“The shutters are down and the lamp\'s lit for supper. Come back at dawn.”', [['Leave', 'leave']]);
      if (d.role === 'crier') { const N = (ext().news || []).slice(-3).reverse(); return dlgText(N.length ? 'Hear ye! ' + N.map((x) => x.t).join(' — and — ') : '“Quiet days, friend. I\'d almost welcome a war, for the shouting.”', [['Leave', 'leave']]); }
      if (t && !text) {
        try {
          const sw = FACTIONS.find((f) => standing(f.id) === 'sworn');
          if (sw && d.role === 'innkeeper' && townCtrl(t) === sw.id) text = '“Your table\'s kept, ' + (sw.rank || 'friend') + '. Same as always.”';
          else if (sw && /^envoy/.test(d.role || '') && d.fid === sw.id) text = '“' + (sw.rank || 'Sworn') + ' ' + G.P.ch.name.split(' ')[0] + '. The ' + sw.short + ' sees you.”';
          else if (sw && d.role === 'innkeeper' && townCtrl(t) !== sw.id && (sw.rivals || []).includes(townCtrl(t))) text = '“We serve everyone here. Even ' + sw.short + ' colours. Mind your manners.”';
          else if (marketDay(tk) && d.role === 'merchant') text = '“Market day! Fuller shelves, sharper elbows.”';
        } catch (e) {}
      }
    }
    return nm(npc, text);
  };
}
// ---- §2.5 the fallen defenders are remembered; §2.7 news is made by events ----
{
  const kl = kill;
  kill = function (e, src) {
    const was = e && (e.down || e.dead), r = kl(e, src);
    try { const p = G.encPack; if (!G.canonWorld && e && e.townsfolk && !was && (e.down || e.dead) && p && p.ev === 'raid' && p.tkey) { (p._fellNames = p._fellNames || []).push(e.name); } } catch (er) {}
    return r;
  };
  const vc = victory;
  victory = function () {
    const p = G.encPack, st = G.state; vc.apply(this, arguments);
    try { if (!G.canonWorld && st === 'combat' && p && p.ev === 'raid' && p.tkey) { const M = townMemo(p.tkey); if (p._fellNames && p._fellNames.length) M.fallen = (M.fallen || []).concat(p._fellNames); newsAdd(p.tname ? p.tname + ' stood against the raiders, and stands still.' : 'A town held against the raiders.'); const b = TOWNS.get(p.tkey); if (b) { G.world.remove(b.group); TOWNS.delete(p.tkey); } } } catch (e) {} // rebuilt with its scars on the next pass
  };
  const rt = ruinTown;
  ruinTown = function (tkey, why) { const t = townByKey(tkey); rt(tkey, why); if (!G.canonWorld) newsAdd((t ? t.name : 'A town') + ' has fallen. Its people are on the roads.'); };
  // faction power flips make the news
  const tdw = tickDayWeather;
  tickDayWeather = function (dt) {
    const d0 = gameDay(); tdw(dt);
    if (G.canonWorld || gameDay() === d0) return;
    try { const X = ext(), pw = X.fpow || {}, lead = Object.keys(pw).sort((a, b) => pw[b] - pw[a])[0]; if (lead && X._lead && lead !== X._lead) newsAdd(FAC[lead].n + ' now holds the most ground. ' + FAC[X._lead].short + ' banners come down in the border towns.'); X._lead = lead; } catch (e) {}
  };
  // a fallen companion's home temple keeps a rite
  const nm2 = npcMenu;
  npcMenu = function (npc, text) {
    if (!G.canonWorld && npc && npc.data && npc.data.role === 'innkeeper') {
      const tk = npc.data.loc && npc.data.loc.tkey, f = fallenList().find((r) => r.town === tk && !r.riteDone && !r.revenant);
      if (f) G._xopts = (G._xopts || []).concat([['Ask for a rite for ' + f.name, 'rite:' + f.id]]);
    }
    return nm2(npc, text);
  };
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]');
    if (t && typeof t.dataset.d === 'string' && t.dataset.d.indexOf('rite:') === 0) {
      const id = t.dataset.d.slice(5), f = fallenList().find((r) => String(r.id) === id); if (f) { f.riteDone = true; saveGame(); }
      return dlgText('They light a candle in the little temple behind the inn. Someone who knew ' + (f ? f.name : 'them') + ' as a child sings the old words, badly and with feeling. It is enough.', [['Leave', 'leave']]);
    }
    return dc(ev);
  };
}

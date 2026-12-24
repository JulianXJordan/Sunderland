// =============================== Addendum 8 completion: the town factor (§6), belt refills and draught crafting through the price layer (§4.1), the quartermaster's camp line (§7.2) ===============================
// the town factor is a property of the place, drawn once per town from the world seed, settled before standing or wealth
function townFactor(tkey) { if (!tkey) return 1; return 0.85 + 0.35 * ((hashStr(WORLD_SEED + '|townfactor|' + tkey) >>> 0) % 1000) / 999; }
function venueTown() { const d = G.dialog; if (!d) return null; if (d.data && d.data.loc && d.data.loc.tkey) return d.data.loc.tkey; if (d.tkey) return d.tkey; return null; }
{
  const wp = WP;
  WP = function (base, cat, tier, units) {
    if (G.canonWorld || !G.P) return wp(base, cat, tier, units);
    const tf = townFactor(venueTown());
    // base × town → then the wealth term (and its potion floor, which reads the purse, not the place)
    return wp(base * tf, cat, tier, units);
  };
  // greater-draught crafting is a consumable purchase: §4.1 whole
  const gc = greaterCost;
  greaterCost = function () { const c = gc(); return G.canonWorld ? c : WP(c, 'potion', 0, 1); };
}
// belt refills: 2 × hero level per charge, at any innkeeper or quartermaster, priced per charge through §4.1
function beltRefillCost(n) { if (n <= 0) return 0; let c = 0; for (let i = 0; i < n; i++) c += WP(2 * G.P.ch.level, 'potion', 0, 1); return c; }
function beltMissing() { return Math.max(0, potCap() - (G.potions || 0)); }
{
  const nm = npcMenu;
  npcMenu = function (npc, text) {
    if (!G.canonWorld && npc && npc.data && npc.data.role === 'innkeeper' && beltMissing() > 0) { const n = beltMissing(); G._xopts = (G._xopts || []).concat([['Refill your draught belt (' + n + ' charge' + (n > 1 ? 's' : '') + ') — ' + beltRefillCost(n) + 'g', 'beltfill']]); }
    return nm(npc, text);
  };
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]');
    if (t && t.dataset.d === 'beltfill' && G.dialog && G.dialog.data) {
      const n = beltMissing(), c = beltRefillCost(n);
      if (!n) return npcMenu(G.dialog, '“Your belt is already full.”');
      if (G.gold < c) return npcMenu(G.dialog, '“' + c + ' for the lot. Come back with it.”');
      G.gold -= c; G.potions += n; sfx('pick'); saveGame(); return npcMenu(G.dialog, '“There. Every loop filled. Try not to need them.”');
    }
    return dc(ev);
  };
  const cm = campMenu;
  campMenu = function (text) {
    if (!G.canonWorld && beltMissing() > 0) { const n = beltMissing(); G._xopts = (G._xopts || []).concat([['Refill the belt (' + n + ') — ' + beltRefillCost(n) + 'g', 'cbelt']]); }
    return cm(text);
  };
  const cc = campClick;
  campClick = function (a) {
    if (a === 'cbelt') { const n = beltMissing(), c = beltRefillCost(n); if (!n) return campMenu(); if (G.gold < c) return campMenu('“Coin first.”'); G.gold -= c; G.potions += n; sfx('pick'); saveGame(); return campMenu('“Belt’s full. Prices are the prices, down here.”'); }
    // the quartermaster re-reads the purse at the rest; a companion notices when that moves the shelf
    let m0 = null; if (a === 'crest' && !G.canonWorld && G.P && G._wm) m0 = G._wm.M;
    const r = cc(a);
    if (a === 'crest' && m0 !== null) {
      try { const W = wealthVisit(); if (Math.abs(W.M - m0) / m0 > 0.1) { const who = G.allies.find((x) => x.kind === 'ally' && !x.down); const line = 'The quartermaster\'s been watching the packs we haul in. We\'re not fooling anyone about what we\'re worth.'; if (who) partySay(who, line); else toast('“' + line + '”'); } } catch (e) {}
    }
    return r;
  };
}

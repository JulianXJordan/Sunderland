// =============================== Addendum 4 (with Addendum 7 §8): the draught belt, item levels, Fate Marks, companion wounds ===============================
// ---- the draught belt: 8 charges, 10 from the Lv 28 evolution; overflow becomes Draught Salts, never lost ----
function potCap() { return G.P && G.P.ch && G.P.ch.level >= 28 ? 10 : 8; }
function salts() { const X = ext(); return X.salts || 0; }
function beltClamp() { if (!G.P || !finite(G.potions)) return; const c = potCap(); G.potCap = c; if (G.potions > c) { const X = ext(); X.salts = (X.salts || 0) + (G.potions - c); G.potions = c; } }
{
  const sng = startNewGame;
  startNewGame = function (o) {
    const r = sng.apply(this, arguments);
    beltClamp(); // §14.3 migration: potions above the belt convert 1:1 to salts
    const X = ext(); if (!X.fate) X.fate = { sealed: [], burned: [] }; // every hero, old saves included, holds five marks
    for (const it of (G.bag || []).concat(Object.values((G.P && G.P.ch && G.P.ch.gear) || {}))) if (it && it.level > 60) it.level = 60;
    return r;
  };
  // found charges fill the belt; a full belt turns them to salt
  const cd = collectDrop;
  collectDrop = function (d, quiet) {
    if (d && d.kind === 'potion' && G.potions >= potCap()) { const X = ext(); X.salts = (X.salts || 0) + 1; if (!quiet) toast('Your belt is full — the draught is rendered to salt.'); return; }
    return cd(d, quiet);
  };
  // Draught Sickness: each further charge inside 10 s heals 25% less, floor 40%
  const up = usePotion;
  usePotion = function () {
    const P = G.P; if (!P) return up();
    const now = G.time || 0, X = P._dsick || (P._dsick = []); while (X.length && now - X[0] > 10) X.shift();
    const hp0 = P.hp, n0 = G.potions; const r = up.apply(this, arguments);
    if (G.potions < n0) { const f = Math.max(0.4, 1 - 0.25 * X.length); if (f < 1 && P.hp > hp0) P.hp = hp0 + (P.hp - hp0) * f; X.push(now); }
    return r;
  };
  // a cache before a Herald: the belt is at least half full going in
  const se = startEncounter;
  startEncounter = function (pack) { if (pack && pack.boss && G.P) G.potions = Math.max(G.potions, Math.ceil(potCap() / 2)); return se(pack); };
  // the belt is checked whenever the world ticks (shops, quests and rewards all add charges)
  const uc = updateCombat;
  updateCombat = function (dt) { uc(dt); beltClamp(); };
  const tdw = tickDayWeather;
  tickDayWeather = function (dt) { tdw(dt); beltClamp(); };
}
// ---- item level: hero −2…+3 (Herald +5), never above 60 ----
{
  let bossDrop = false;
  const dl = dropLoot;
  dropLoot = function (e) { bossDrop = !!(e && e.boss); try { return dl(e); } finally { bossDrop = false; } };
  const gi = genItem;
  genItem = function (rng, level, slot, bonus, cls) {
    const hl = G.P && G.P.ch ? G.P.ch.level : level;
    if (finite(level) && finite(hl)) level = Math.min(60, clamp(level, Math.max(1, hl - 2), hl + (bossDrop ? 5 : 3)));
    return gi(rng, level, slot, bonus, cls);
  };
}
// ---- Fate Marks: five lost battles end the hero (per-run total, §9) ----
function fate() { const X = ext(); return X.fate || (X.fate = { sealed: [], burned: [] }); }
function marksSpent() { const F = fate(); return F.sealed.length + F.burned.length; }
const FATE_LINES = ['That one nearly took you. Do not make it a habit.', 'Twice now. I am counting, even if you are not.', 'Three. Your hands are shaking — mine too.', 'One more fall, and the Chronicle closes — unless someone burns the last mark for you.'];
{
  const df = defeat;
  defeat = function () {
    const p = G.encPack;
    if (G.P && !G._fallSealed && !(p && p.enc === 'colo' && p.exhibition)) {
      G._fallSealed = true; const F = fate();
      F.sealed.push({ ch: G.chapter, where: p ? String(p.id || '') : '', foe: p ? (p.named || (p.fam && p.fam.name) || p.enc || 'the wilds') : 'the wilds', lv: G.P.ch.level });
      if (marksSpent() >= 5) { heroFalls(); return; }
    }
    return df.apply(this, arguments);
  };
  const rs = respawn;
  respawn = function () {
    if (G.heroDead) { try { location.reload(); } catch (e) {} return; }
    G._fallSealed = false;
    const r = rs.apply(this, arguments);
    const n = fate().sealed.length;
    if (n >= 1) { G.potions = Math.max(G.potions, potCap()); } // the first refill after a Fall is free
    const who = G.allies.find((a) => a.kind === 'ally' && !a.dead);
    if (n >= 1 && n <= 4) setTimeout(() => { try { if (who) partySay(who, FATE_LINES[Math.min(3, marksSpent() - 1)]); else toast('“' + FATE_LINES[Math.min(3, marksSpent() - 1)] + '”'); } catch (e) {} }, 2500);
    return r;
  };
  const vc = victory;
  victory = function () { G._fallSealed = false; return vc.apply(this, arguments); };
}
// the fifth Fall: the Chronicle closes and the save becomes a Fallen Chronicle Record
function heroFalls() {
  const P = G.P, F = fate(), p = G.encPack;
  G.heroDead = true; G.state = 'dead';
  const rec = { name: P.ch.name, race: P.ch.race.id, cls: P.ch.cls.n, level: P.ch.level, seed: G.seed, chapter: G.chapter, cut: G.chron || null, marks: F, party: G.party.map((c) => ({ name: c.name, level: c.level, wounds: (ext().cmp && c.comp && ext().cmp[c.comp.id] && ext().cmp[c.comp.id].wounds) || 0 })), where: p ? String(p.id || '') : '', foe: p ? (p.named || (p.fam && p.fam.name) || '') : '', t: Date.now() };
  try {
    const k = SAVE_KEY + '_fallen', L = JSON.parse(localStorage.getItem(k) || '[]'); L.push(rec); localStorage.setItem(k, JSON.stringify(L.slice(-20)));
    localStorage.removeItem ? localStorage.removeItem(SAVE_KEY) : localStorage.setItem(SAVE_KEY, 'null');
  } catch (e) {}
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  try { $('gotx').textContent = 'The fifth lost battle is the last. ' + P.ch.name + ' falls, and the Chronicle closes. It is kept, unchangeable, among the Fallen Chronicles.'; $('gameover').classList.remove('hidden'); } catch (e) {}
}
function fallenRecords() { try { return JSON.parse(localStorage.getItem(SAVE_KEY + '_fallen') || '[]'); } catch (e) { return []; } }
// diegetic marks on the character page: shapes, never a numeral
function fateGlyphs() { const F = fate(); return F.sealed.map(() => '◆').concat(F.burned.map(() => '◇')).concat(Array(Math.max(0, 5 - marksSpent())).fill('○')).join(' '); }
{
  const rm = renderMenu;
  renderMenu = function (tab) {
    rm(tab); if (tab !== 'char' || !G.P) return;
    try { $('mbody').insertAdjacentHTML('beforeend', '<p class="hint" title="The fifth lost battle is the last.">Fate: <span style="letter-spacing:4px">' + fateGlyphs() + '</span> · Draught belt ' + G.potions + ' of ' + potCap() + (salts() ? ' · Draught Salts ' + salts() : '') + '</p>'); } catch (e) {}
  };
}
// ---- companion wounds (Addendum 7 §8 governs): every fall is a wound; a fall at 2 wounds is death ----
function compRec(a) { const ch = a && (a.ch || a); return ch && ch.comp ? cdata(ch) : null; }
function compWounds(ch) { const d = ch && ch.comp ? cdata(ch) : null; return d ? d.wounds || 0 : 0; }
const WOUND_SAY = { stoic: 'One more fall like that and I don\'t get up. Your call. But know it.', cheerful: 'Ha. Ha. I am fine. I am mostly fine. One more of those and I am… not.', grim: 'Next time I go down, I stay down. Remember that.', scholar: 'Statistically, the next fall is my last. I have checked twice.', proud: 'I can take one more. One. Do not test it.', wry: 'Good news: one more fall and you won\'t have to hear my jokes.', devout: 'If I fall again, pray for me. I will not be getting up.', feral: 'Hurt bad. Next fall — no getting up.' };
{
  const kl = kill;
  kill = function (e, src) {
    const was = e && (e.down || e.dead), isComp = e && e.kind === 'ally' && e.ch && e.ch.comp && !e.temp && !e.ward;
    const w0 = isComp ? compWounds(e.ch) : 0;
    kl(e, src);
    if (!isComp || was || !e.down || e.perma) return;
    const d = cdata(e.ch); e._fellNow = true; d.cleanStreak = 0;
    if (w0 >= 2) { permaDeath(e, src); return; } // trigger 2: the fall at two wounds is the death
    d.wounds = w0 + 1; try { refreshPlayer(true); } catch (er) {}
    if (d.wounds === 2) { const per = (e.ch.comp && e.ch.comp.persona) || 'stoic'; setTimeout(() => { try { partySay(e, WOUND_SAY[per] || WOUND_SAY.stoic); } catch (er) {} }, 1200); }
  };
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); if (keep !== true) for (const a of G.allies) a._fellNow = false; };
  const vc = victory;
  victory = function () {
    const st0 = G.state; vc.apply(this, arguments);
    if (st0 !== 'combat') return;
    for (const a of G.allies) if (a.kind === 'ally' && a.ch && a.ch.comp && !a.perma && !a.dead && !a._fellNow) {
      const d = cdata(a.ch); d.cleanStreak = (d.cleanStreak || 0) + 1;
      if (d.cleanStreak >= 5 && (d.wounds || 0) > 0) { d.wounds--; d.cleanStreak = 0; try { partySay(a, 'The ache is going. I can fight properly again.'); } catch (er) {} }
    }
  };
  // Hurt: −5% max health; Mauled: −10%
  const ds = deriveStats;
  deriveStats = function (ch) { const d = ds(ch); try { const w = ch && ch.comp && G.P && ch !== G.P.ch ? compWounds(ch) : 0; if (w > 0) { d.maxHp *= w >= 2 ? 0.9 : 0.95; } } catch (e) {} return d; };
  // treatment at the fire (Hurt only) and at a kingdom (Mauled → Hurt)
  const cm = compMenu;
  compMenu = function (i, text) {
    const c = G.party[i], w = c ? compWounds(c) : 0;
    if (c && w > 0 && !text) text = w >= 2 ? c.name + ' is badly hurt — one more fall will kill them. Only a healer can mend this: a kingdom, a temple, the Haven. Or five clean battles in a row.' : c.name + ' carries a wound. A night\'s dressing by the fire would clear it (' + (120 + 4 * c.level) + ' gold in salves and linen).';
    if (c && w === 1) G._xopts = [['Dress their wound — ' + (120 + 4 * c.level) + ' gold', 'cw:' + i]];
    cm(i, text); G._xopts = null;
  };
  const cf = campfireClick;
  campfireClick = function (a) {
    if (typeof a === 'string' && a.indexOf('cw:') === 0) {
      const i = +a.slice(3), c = G.party[i], cost = c ? 120 + 4 * c.level : 0;
      if (!c || compWounds(c) !== 1) return compMenu(i);
      if (G.gold < cost) return compMenu(i, 'You do not have the coin for salves and clean linen (' + cost + ' gold).');
      G.gold -= cost; cdata(c).wounds = 0; refreshPlayer(true); saveGame();
      return compMenu(i, 'You clean the wound, pack it and bind it by firelight. By morning ' + c.name + ' moves easily again.');
    }
    return cf(a);
  };
}
function kingdomHeal(i) {
  const c = G.party[i]; if (!c || compWounds(c) < 2) return false; const cost = 300 + 10 * c.level;
  if (G.gold < cost) return false; G.gold -= cost; cdata(c).wounds = 1; refreshPlayer(true); saveGame(); return true;
}
{ // extra dialog options (wound care) are prepended by whoever opens the menu
  const dt = dlgText;
  dlgText = function (text, opts) { if (G._xopts && Array.isArray(opts)) { opts = G._xopts.concat(opts); G._xopts = null; } return dt(text, opts); };
  const cmn = courtMenu;
  courtMenu = function (fid, text) { const x = []; G.party.forEach((c, i) => { if (compWounds(c) >= 2) x.push(['Have the court healers tend ' + c.name + ' — ' + (300 + 10 * c.level) + ' gold', 'kheal:' + i]); }); if (x.length) G._xopts = x; return cmn(fid, text); };
  const cc = courtClick;
  courtClick = function (a) {
    if (typeof a === 'string' && a.indexOf('kheal:') === 0) { const i = +a.slice(6), c = G.party[i]; const ok = kingdomHeal(i); return courtMenu(G.dialog.court, ok ? 'The healers work through the night. ' + c.name + ' will live to fall again — once.' : 'The healers ask for ' + (c ? 300 + 10 * c.level : 0) + ' gold. You do not have it.'); }
    return cc(a);
  };
}

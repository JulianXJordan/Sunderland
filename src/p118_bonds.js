// =============================== Addendum 4 §10.5–§10.7, §11: sacrifice, capture & rescue, the Revenant return, funeral variants ===============================
// ---- the Oath: every recruited companion chooses whether they would die for you (ask me / always / never) ----
const OATHS = { ask: 'Ask me', always: 'Always', never: 'Never' };
function oathOf(ch) { const d = ch && ch.comp ? cdata(ch) : null; return d ? d.oath || 'ask' : 'never'; }
function heroEnc() { return G.state === 'combat' && G.inArena; }
function sacCandidate() {
  const P = G.P; if (!P || G._sacUsed) return null;
  return G.allies.find((a) => a.kind === 'ally' && a.ch && a.ch.comp && !a.temp && !a.ward && !a.dead && !a.down && !a.perma && oathOf(a.ch) !== 'never' && Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) <= 15) || null;
}
const SAC_LINES = { stoic: 'Not today. Not you.', cheerful: 'Hey — my turn to be the hero.', grim: 'Take me instead. I was always going first.', scholar: 'I have done the sums. This is the right answer.', proud: 'Watch this. Remember it.', wry: 'Well. Somebody had to.', devout: 'This is what I was for.', feral: 'Pack first. Always pack first.' };
function resolveSacrifice(a, src) {
  const P = G.P, ch = a.ch, per = (ch.comp && ch.comp.persona) || 'stoic';
  G._sacUsed = true; G._sacAsk = null; closeSacPrompt();
  fate().burned.push({ ch: G.chapter, by: ch.name, lv: P.ch.level });
  P.hp = 1; P.down = false; P.inv = 3;
  a.pos.set(P.pos.x + 0.8, a.pos.y, P.pos.z + 0.8);
  G._deathCause = 'sacrifice'; G._sacWords = SAC_LINES[per] || SAC_LINES.stoic;
  a.hp = 0; permaDeath(a, src);
  G._deathCause = null; G._sacWords = null;
  if (G.cutsOff) banner(ch.name + ' stepped into the blow', 'A Fate Mark burns.', 3600);
}
function closeSacPrompt() { try { const el = document.getElementById('sacask'); if (el) el.remove(); } catch (e) {} }
function openSacPrompt(a) {
  try {
    closeSacPrompt();
    const el = document.createElement('div'); el.id = 'sacask';
    el.style.cssText = 'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:60;background:rgba(10,6,6,.92);border:1px solid #a04040;padding:14px 18px;border-radius:8px;color:#f0e0d0;text-align:center;max-width:86vw;font:15px Georgia,serif';
    el.innerHTML = '<div style="margin-bottom:10px">' + esc(a.name) + ' can step into the blow.<br><b>' + esc(a.name) + ' will die, and one Fate Mark will burn.</b></div>';
    const b1 = document.createElement('button'), b2 = document.createElement('button');
    b1.className = b2.className = 'btn'; b1.textContent = 'Let them (Y)'; b2.textContent = 'No (N)'; b2.style.marginLeft = '10px';
    b1.onclick = () => { if (G._sacAsk) resolveSacrifice(G._sacAsk.a, G._sacAsk.src); };
    b2.onclick = () => declineSacrifice();
    el.appendChild(b1); el.appendChild(b2); document.body.appendChild(el);
  } catch (e) {}
}
function declineSacrifice() {
  const s = G._sacAsk; G._sacAsk = null; closeSacPrompt(); if (!s) return;
  const P = G.P; P.inv = 0; P.hp = 0; G._sacDeclined = true; kill(P, s.src); G._sacDeclined = false;
}
{
  const kl = kill;
  kill = function (e, src) {
    if (e && e === G.P && heroEnc() && !G._sacDeclined && !G._sacAsk) {
      const a = sacCandidate();
      if (a) {
        if (oathOf(a.ch) === 'always') { resolveSacrifice(a, src); return; }
        // ask: time slows — the world holds its breath for 1.5 seconds while you choose
        G.P.hp = 1; G.P.inv = 2; G._sacAsk = { a, src, t: 1.5 }; openSacPrompt(a); return;
      }
    }
    return kl(e, src);
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    const s = G._sacAsk;
    if (s) {
      s.t -= dt;
      if (G.keys && G.keys.KeyY) return resolveSacrifice(s.a, s.src);
      if (G.keys && G.keys.KeyN || s.t <= 0 || s.a.down || s.a.dead) return declineSacrifice();
      return uc(dt * 0.15); // slowed time
    }
    return uc(dt);
  };
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); if (keep !== true) { G._sacUsed = false; G._sacAsk = null; closeSacPrompt(); } };
  // the cause of every true death is written into the fallen record
  const pd = permaDeath;
  permaDeath = function (a, src) {
    const cause = G._deathCause || (a && a.ch && compWounds(a.ch) >= 2 ? 'wounds' : 'falls');
    const n0 = fallenList().length; pd(a, src);
    const rec = fallenList()[n0]; if (!rec) return;
    rec.cause = cause; rec.campN = ext().campN || 0; rec.comp = a.ch && a.ch.comp ? a.ch.comp : null;
    if (cause === 'sacrifice') { rec.words = G._sacWords || rec.words; rec.sac = true; }
  };
  // the oath is chosen by the fire
  const cm = compMenu;
  compMenu = function (i, text) {
    const c = G.party[i];
    if (c && c.comp) G._xopts = (G._xopts || []).concat([['Their oath, if your life is forfeit: ' + OATHS[oathOf(c)], 'coath:' + i]]);
    return cm(i, text);
  };
  const cf = campfireClick;
  campfireClick = function (a) {
    if (typeof a === 'string' && a.indexOf('coath:') === 0) {
      const i = +a.slice(6), c = G.party[i]; if (!c) return fireMenu();
      const d = cdata(c), nx = { ask: 'always', always: 'never', never: 'ask' }[d.oath || 'ask']; d.oath = nx; saveGame();
      const say = { ask: '“If it comes to it, ask me. I will answer.”', always: '“If it comes to it, do not ask. I will already be moving.”', never: '“I will fight for you. I will not die for you. I hope you understand.”' }[nx];
      return compMenu(i, say);
    }
    return cf(a);
  };
}
// ---- capture: a lost boss fight can leave a fallen companion in the enemy's hands ----
const MINDLESS = /ooze|slime|swarm|beast|wolf|spider|wurm|worm|elemental|golem|hound|bat|rat|crawler|maw|blob/i;
function captives() { const X = ext(); return X.captives || (X.captives = []); }
function canCapture(p) {
  if (!p) return false;
  const boss = p.boss || p.dark || p.named || (p.dg && p.landmark);
  if (!boss) return false;
  const fam = (p.fam && (p.fam.name || p.fam.id)) || '';
  return !MINDLESS.test(fam);
}
function captureNow() {
  const p = G.encPack; if (!canCapture(p)) return [];
  const taken = [];
  for (const a of G.allies) {
    if (a.kind !== 'ally' || !a.down || a.perma || a.dead || !a.ch || !a.ch.comp || a.temp || a.ward) continue;
    const ch = a.ch, i = G.party.indexOf(ch); if (i < 0) continue;
    G.party.splice(i, 1);
    const d = cdata(ch), mortal = (d.wounds || 0) >= 2;
    captives().push({ comp: ch.comp, level: ch.level, pack: String(p.id), ch: G.chapter, win: mortal ? 1 : 2, where: p.named || (G.chapterInfo && G.chapterInfo.cal && G.chapterInfo.cal.name) || 'the lair', captor: (p.fam && p.fam.name) || 'the court', mortal });
    taken.push(ch.name); a.perma = true; a.dead = true; if (a.bar) a.bar.visible = false;
  }
  if (taken.length) { saveGame(); setTimeout(() => { try { banner(taken.join(' and ') + (taken.length > 1 ? ' were' : ' was') + ' taken', 'They live — for now. Their captors hold them in the lair.', 4200); } catch (e) {} }, 400); }
  return taken;
}
function rescueCaptive(c, how) {
  const L = captives(), i = L.indexOf(c); if (i < 0) return false;
  L.splice(i, 1);
  const lv = Math.max(1, Math.min(c.level, G.P.ch.level - 1));
  const ch = { name: c.comp.name, race: RACE_BY_ID[c.comp.raceId], cls: CLS_BY_ID[c.comp.clsId], level: lv, xp: 0, comp: c.comp, weapon: null };
  ch.kit = genKit(c.comp.seed, ch.race, ch.cls);
  if (G.party.length < 3) G.party.push(ch); else { G.recruited && G.recruited.delete && G.recruited.delete(c.comp.id); }
  const d = cdata(ch); d.recovering = (d.wounds || 0) >= 2;
  try { refreshPlayer(true); saveGame(); banner(ch.name + ' is free', how || 'Bruised, hungry, alive.', 3600); } catch (e) {}
  return true;
}
function abandonCaptive(c, why) {
  const L = captives(), i = L.indexOf(c); if (i < 0) return;
  L.splice(i, 1);
  const t = nearestTown(G.P.pos.x, G.P.pos.z) || { key: null, name: 'the wilds', x: G.P.pos.x, z: G.P.pos.z };
  fallenList().push({ id: c.comp.id, name: c.comp.name, raceId: c.comp.raceId, clsId: c.comp.clsId, level: c.level, chapter: G.chapter, foe: c.captor, town: t.key, tname: t.name, tx: t.x, tz: t.z, words: 'No last words. They died where we left them.', cause: 'abandoned', cold: true, campN: ext().campN || 0, comp: c.comp });
  try { const cd = ext().cmp && ext().cmp[c.comp.id]; if (cd) cd.dead = true; } catch (e) {}
  const X = ext(); (X.coldFun = X.coldFun || []).push(c.comp.name);
  try { banner(c.comp.name + ' is dead', why || 'The window closed. Their captors did what captors do.', 4600); saveGame(); } catch (e) {}
}
{
  const df = defeat;
  defeat = function () { if (G.state === 'combat') captureNow(); return df.apply(this, arguments); };
  const vc = victory;
  victory = function () {
    const st = G.state, p = G.encPack; vc.apply(this, arguments);
    if (st !== 'combat' || !p) return;
    for (const c of captives().slice()) if (c.pack === String(p.id)) rescueCaptive(c, 'The prison opens with the lair. ' + c.comp.name + ' walks out on their own feet.');
  };
  // the window: two further calamities (one if they were taken Mortal), or the Godrealm
  const sc = setupChapter;
  setupChapter = function () {
    sc.apply(this, arguments);
    if (!G.P) return;
    for (const c of captives().slice()) if (G.chapter - c.ch > c.win) abandonCaptive(c);
  };
  if (typeof enterRealm === 'function') {
    const er = enterRealm;
    enterRealm = function () { for (const c of captives().slice()) abandonCaptive(c, 'You crossed into the realm of the gods. No one is coming for them now.'); return er.apply(this, arguments); };
  }
  // the cold funeral at the next camp: no body, no invented last words, a grave dug anyway
  const fm = fireMenu;
  fireMenu = function (text) {
    const X = ext();
    if (!text && X.coldFun && X.coldFun.length) { const n = X.coldFun.splice(0).join(' and '); text = 'There is no body to bury. You dig the grave anyway, and put ' + n + '’s name on a stone that will stand in the nearest town. Nobody says much. There is nothing that would be true enough.'; }
    return fm(text);
  };
  // a captive's upkeep, wounds and level freeze; the Chronicle page names them throughout the window
  const rm = renderMenu;
  renderMenu = function (tab) {
    rm(tab); if (tab !== 'sys' || !captives().length) return;
    try { $('mbody').insertAdjacentHTML('beforeend', '<h3>Held captive</h3>' + captives().map((c) => '<p>' + esc(c.comp.name) + ' — held by ' + esc(c.captor) + ' at ' + esc(c.where) + '. ' + (c.win - (G.chapter - c.ch) <= 1 ? 'Time is short.' : 'There is still time.') + ' Defeat their captor to free them.</p>').join('')); } catch (e) {}
  };
}
// ---- the Revenant return: once per Chronicle, for one companion who died of wounds or was abandoned ----
function mutationTomes() { return ext().mtomes || 0; }
function revCost(rec) { return 2500 + 25 * (rec.level || 1); }
function revEligible(rec) {
  const X = ext();
  if (!rec || X.revUsed || rec.sac || rec.revenant || !rec.comp) return false;
  if (rec.cause !== 'wounds' && rec.cause !== 'abandoned') return false;
  return (X.campN || 0) > (rec.campN || 0); // at least one camp rest since the funeral
}
const PERSONA_SHIFT = { stoic: 'grim', cheerful: 'wry', proud: 'stoic', devout: 'grim', scholar: 'grim', wry: 'grim', feral: 'grim', grim: 'grim' };
function revenantRite(rec) {
  const X = ext(), cost = revCost(rec);
  if (!revEligible(rec)) return 'The grave is silent.';
  if (G.party.length >= 3) return 'Your company is full. There is no place for them to return to.';
  if (G.gold < cost) return 'The grave-keepers ask ' + cost + ' gold for the rite. You do not have it.';
  if (mutationTomes() < 1 && !(X.godMotes > 0)) return 'The rite needs a mutation tome, surrendered unlearned — or, once the gauntlet has opened, a god mote. You carry neither.';
  G.gold -= cost; if (mutationTomes() > 0) X.mtomes--; else X.godMotes--;
  X.revUsed = rec.id;
  const old = rec.comp, comp = Object.assign({}, old, { raceId: 'revenant', persona: PERSONA_SHIFT[old.persona || 'stoic'] || 'grim', revenant: true, origRace: old.raceId });
  (X.revSeeds = X.revSeeds || {})[comp.seed] = old.raceId;
  const ch = { name: comp.name, race: RACE_BY_ID.revenant, cls: CLS_BY_ID[comp.clsId], level: Math.max(1, G.P.ch.level - 2), xp: 0, comp, weapon: null };
  ch.kit = genKit(comp.seed, ch.race, ch.cls);
  G.party.push(ch);
  const d = cdata(ch); d.dead = false; d.wounds = 1; d.graveChill = true; d.cleanStreak = 0;
  rec.revenant = true; // the stone stays, cracked: "Here lay — and did not stay"
  try { G.graveMeshes.forEach((v, k) => { if (k.indexOf(rec.id + '|') === 0) { G.world.remove(v.g); G.graveMeshes.delete(k); } }); } catch (e) {}
  refreshPlayer(true); saveGame();
  return comp.name + ' comes back up the grave-road, cold to the touch, and knows your name.';
}
{
  // the returned keep their old kit, with one skill's element pulled toward the grave
  const gk = genKit;
  genKit = function (seed, race, cls) {
    const X = G.P ? ext() : null, orig = X && X.revSeeds && X.revSeeds[seed];
    if (!orig || !race || race.id !== 'revenant') return gk(seed, race, cls);
    const kit = gk(seed, RACE_BY_ID[orig] || race, cls);
    const s = kit.find((k) => k && k.el && k.el !== 'shadow' && k.el !== 'void'); if (s) s.el = hashStr(seed) % 2 ? 'void' : 'shadow';
    return kit;
  };
  // Grave Chill: −5% max health, permanent
  const ds = deriveStats;
  deriveStats = function (ch) { const d = ds(ch); try { if (ch && ch.comp && G.P && ch !== G.P.ch && cdata(ch).graveChill) d.maxHp *= 0.95; } catch (e) {} return d; };
  // the grave-call begins at the tombstone
  const ue = updateExplore;
  let acc = 0;
  updateExplore = function (dt) {
    ue(dt); acc += dt; if (acc < 0.7 || G.dialog || !G.P) return; acc = 0;
    const P = G.P;
    for (const [k, gm] of G.graveMeshes) {
      if (Math.hypot(P.pos.x - gm.x, P.pos.z - gm.z) > 3.5) continue;
      const rec = fallenList().find((f) => k === f.id + '|' + f.chapter + '|' + f.name);
      if (!rec || !revEligible(rec) || gm.askedRev > G.time - 60) continue;
      gm.askedRev = G.time; G.dialog = { revenant: rec };
      try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
      $('dialog').classList.remove('hidden'); $('dwho').textContent = 'Here lies ' + rec.name; $('dsub').textContent = 'A grave-call';
      dlgText('The earth over ' + rec.name + ' is not quite still. There is an old rite — once, for one person, in all your Chronicle. It costs ' + revCost(rec) + ' gold and a mutation tome surrendered unlearned. What comes back will not be quite who you buried.', [['Begin the grave-call', 'revgo'], ['Let them rest', 'revno']]);
      break;
    }
  };
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]');
    if (G.dialog && G.dialog.revenant && t) {
      const a = t.dataset.d, rec = G.dialog.revenant;
      if (a === 'revgo') { const msg = revenantRite(rec); return dlgText(msg, [['Leave', 'revno']]); }
      if (a === 'revno' || a === 'leave') { closeDialog(); return; }
    }
    return dc(ev);
  };
  // a mutated boss leaves its mutation behind, written down: the mutation tome
  const dl = dropLoot;
  dropLoot = function (e) { const r = dl.apply(this, arguments); try { if (e && e.boss && e._mut) { const X = ext(); X.mtomes = (X.mtomes || 0) + 1; toast('The ' + e._mut + ' mutation leaves a written trace — a mutation tome.'); } } catch (er) {} return r; };
}
// a hero's permadeath resolves every capture as lost
{
  const hf = heroFalls;
  heroFalls = function () { for (const c of captives().slice()) abandonCaptive(c, 'Lost in captivity.'); return hf.apply(this, arguments); };
}

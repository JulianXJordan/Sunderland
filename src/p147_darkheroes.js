// =============================== Addendum 12 step 1: the dark heroes become people — the record, offices, successors, the boss intrusion, the Severing Rite ===============================
// The four stay seeded (darkHeroes); the record stores only what happened to them. Level is never stored: hero +3, always.
const DH_SEVERER = { crown: 3, thorn: 3, iron: 2, veil: 2 };
function dhAll() { const X = ext(); return X.dh || (X.dh = {}); }
function dhRec(fid) { return dhAll()[fid] || null; }
function dhMeet(fid) {
  const D = dhAll(); if (D[fid]) return D[fid];
  const base = darkHeroes(fid, 1);
  return (D[fid] = { met: G.chapter, apps: 0, wins: 0, losses: 0, succ: 0, severer: DH_SEVERER[fid], carrying: null, lastApp: -99, flags: {}, members: base.map((c, i) => ({ alive: true, diedCh: null, gen: 0, name: c.name })) });
}
// who holds an office now: the original from today's generator, or a successor from the continuation indices (any class — Addendum 2)
function darkHeroAt(fid, i, level) {
  const R = dhRec(fid), m = R && R.members[i];
  if (!m || !m.gen) { const c = darkHeroes(fid, level)[i]; return c; }
  const idx = 3 + m.gen + (m.seq || 0), rng = new RNG(WORLD_SEED + '|dh|' + fid + '|' + idx), race = rng.pick(RACES), cls = rng.pick(CLASSES);
  const ch = { name: genName(rng, race.style).split(' ')[0] + ' ' + DH_TITLE[fid][i], race, cls, level, xp: 0, weapon: null, fid, dark: true };
  ch.kit = genKit(WORLD_SEED + '|dhk|' + fid + idx, race, cls);
  return ch;
}
function dhLiving(fid, level) { const R = dhRec(fid); return [0, 1, 2, 3].filter((i) => !R || R.members[i].alive).map((i) => Object.assign(darkHeroAt(fid, i, level), { office: i })); }
// successors are anointed the chapter after a death; at most two per faction per run, then the office stays empty
function dhAnoint() {
  for (const fid in dhAll()) {
    const R = dhAll()[fid];
    R.members.forEach((m, i) => {
      if (m.alive || m.diedCh === null || G.chapter <= m.diedCh || m.vacant) return;
      if (R.succ >= 2) { m.vacant = true; return; }
      R.succ++; m.seq = R.succ; m.gen = (m.gen || 0) + 1; m.alive = true; m.fresh = true; m.mourn = m.name; m.diedCh = null; m.name = darkHeroAt(fid, i, 1).name;
    });
    if (R.members.every((m) => !m.alive && m.vacant)) R.ended = true;
    if (R.carrying && R.members[R.severer].vacant) R.carrying = null; // no hand left to hold it: the deep takes it back (trail rule 4)
  }
}
function dhTier() { const k = Math.max(0, G.chapter - 1); return k >= 28 ? 4 : k >= 14 ? 3 : k >= 5 ? 2 : 1; }
function dhEligible(fid) { const R = dhRec(fid); return !!R && !R.ended && R.members.some((m) => m.alive) && G.chapter - R.lastApp >= 2; }
function dhPick(rng) {
  dhAnoint();
  const F = Object.keys(dhAll()).filter(dhEligible); if (!F.length) return null;
  const b = ext().bounty || {}; let top = null; for (const f of F) if (!top || (b[f] || 0) > (b[top] || 0)) top = f;
  const w = F.map((f) => (dhRec(f).carrying ? 3 : 1) * (f === top && (b[f] || 0) > 0 ? 2 : 1)); let r = rng.next() * w.reduce((a, x) => a + x, 0);
  for (let i = 0; i < F.length; i++) { r -= w[i]; if (r <= 0) return F[i]; } return F[0];
}
// ---- the voice: four tiers keyed to calamities defeated ----
const DH_LINES = {
  1: { amb: ['Forgive the interruption. The {F} has priced {S}, and we collect.', 'Hold the Herald off us for one minute, and we\'ll call it even. Or don\'t.'], theft: ['There. Nothing personal — everything is priced, including this.', 'The shrine will be pleased. You may tell the Depths we said so.'], out: ['Enough. The contract doesn\'t cover dying.', 'Yours, then. For now. Contracts renew.'], fall: ['Down. Take the {S} gently — gently. It isn\'t ours to break.'], run: ['Run, then. The {S} stays where it lives. So do we.'] },
  2: { amb: ['The Herald dies either way. The gods merely asked that we be present for the sorting.', 'Unchosen. We are here for what was lent to you by mistake.'], theft: ['You hear that? Silence. That is the sound of a relic coming home.', 'It sang in our hands on the first note. It never sang for you. Ask yourself why.'], out: ['The gods test the vessel by breaking the errand. We will be re-sent.', 'Keep it a while longer. Custody is also a form of service.'], fall: ['Kneel — no, you are already kneeling. The posture suits the Unchosen.', 'Take it from their hand. Carefully. It was always a loan.'], run: ['Go. The loan is not called today.'] },
  3: { amb: ['{K} calamities, {H}, and still the gods must send clerks to correct your paperwork.', '{C1} will hold the door. {C1} always holds the door. We have counted.'], theft: ['It is written in the only scripture that matters: the list of what you used to have.', 'Again the loan is recalled. Again you call it theft. The word is wearing out, Unchosen.'], out: ['Prophesied. We lose beautifully, and often, and it changes nothing that is coming.', 'Kill the vessel next time. The errand has stopped noticing our bodies.'], fall: ['As foreseen — no. No, we did not foresee it. We merely prepared. There is a difference, and the difference is faith.'], run: ['Walk on. We attend; we do not chase.'] },
  4: { amb: ['We are not here to stop you. We are here so that someone who understands is present when you knock.'], theft: ['Take — no. We take it, and we will guard it, and when you come for it we will be honoured. That is what is wrong with us now.'], out: ['The errand is complete. The errand was never the point. You were the point, and you are going somewhere.'], fall: ['Rest. We will keep it safe for you. We promise. We promise.'], run: ['Go on. Go on ahead of us.'] },
};
// tier 4, after a god has fallen: the mask cracks in each faction's own shape
const DH_BROKEN = {
  crown: { amb: 'By the statute of the — by the — there was a statute. There was a throne. Tell us what holds the roof now. Tell us, and we will write it down and obey it.', theft: 'Confiscated. Under — under the law. Some law. There must still be a law.', out: 'We withdraw. Pending — pending a ruling. Someone must still be ruling.', fall: 'Sentence is — is — we do not know the sentence any more.', run: 'Go. There is no writ for this.' },
  thorn: { amb: 'We said the wild was here first. Then you killed the thing that made the wild. We don\'t have a sentence for after that. We came anyway. That\'s all this is now.', theft: 'Taken. It doesn\'t feel like anything.', out: 'We\'re going. There\'s nothing to prune.', fall: 'Lie still. We won\'t hurt you more than this.', run: 'Go on, then.' },
  iron: { amb: 'Item: one star, recalled. Item: one god, deceased. The Covenant wishes to settle. Name the price of the world, {H}. We will find the funds. The books must balance.', theft: 'Entered in the ledger. The ledger does not balance. It will never balance.', out: 'Account suspended. Account — suspended.', fall: 'Collateral. Only collateral.', run: 'Credit extended. Go.' },
  veil: { amb: '(The four of the Veiled Hand say nothing at all.)', theft: '…', out: 'You were the secret. We were only ever the envelope.', fall: '(Silence.)', run: '(They watch you go.)' },
};
const DH_MOD = {
  successor: 'You killed {DEAD}. I am {T} now. The office remembers you, even if I am still learning how.',
  successorCarry: 'The rite came with the title. So did your {S}. I have been practising your star, Unchosen.',
  short: 'We are {N} now, by your arithmetic. The gods count differently, but the ache is ours.',
  carry: 'We brought your {S}. It has opinions now.',
  fled: 'The runner returns. The relic, regrettably, cannot run. It is carried.',
  sworn: 'The oath was to the {F}. We are the {F}\'s other hand. Hands disagree.',
  avenged: 'You took back your star and left our {T} in the dirt of it. The office has a new hand. The debt has the same name.',
  spared: 'Twice refused. The rite keeps its own ledger.',
};
function dhGodsSlain() { try { return ((ext().realm && ext().realm.slain) || []).length; } catch (e) { return 0; } }
function dhLine(beat, ctx) {
  const t = dhTier();
  if (t === 4 && dhGodsSlain() && DH_BROKEN[ctx.fid]) { const B = DH_BROKEN[ctx.fid]; return fillS(B[beat] || B.amb, { F: FAC[ctx.fid].n, H: G.P.ch.name.split(' ')[0], S: ctx.S || 'relic' }); }
  const L = (DH_LINES[t] || DH_LINES[1])[beat] || DH_LINES[1][beat], rng = new RNG(hashStr(beat + '|' + (ctx.fid || '') + '|' + G.chapter + '|' + (dhRec(ctx.fid) || {}).apps));
  const comp = G.party[0];
  const x = { F: FAC[ctx.fid] ? FAC[ctx.fid].n : 'the shrine', S: ctx.S || 'relic', H: G.P.ch.name.split(' ')[0], K: Math.max(0, G.chapter - 1), C1: comp ? comp.name.split(' ')[0] : 'your shadow', T: ctx.T || '', DEAD: ctx.DEAD || '', N: ctx.N || 'three' };
  return fillS(rng.pick(L), x);
}
// ---- the overworld pack: the first engagement wakes the record; the four who come are the living ----
{
  const se = startEncounter;
  startEncounter = function (pack) {
    try { if (!G.canonWorld && pack && pack.enc === 'dark' && pack.fid) { const R = dhMeet(pack.fid); dhAnoint(); R.apps++; R.lastApp = G.chapter; G._dhPack = pack.fid; } } catch (e) {}
    return se.apply(this, arguments);
  };
  const bw = buildSpecialWaves;
  buildSpecialWaves = function (pack) {
    const W = bw.apply(this, arguments), lv = pack && pack.level;
    try {
      if (!G.canonWorld && pack && pack.enc === 'dark' && dhRec(pack.fid)) {
        const L = dhLiving(pack.fid, lv), r2 = new RNG(hashStr(pack.id + '|dhaff'));
        if (W && W.length) W[W.length - 1] = L.map((ch, i) => ({ hero: ch, level: lv, elite: true, named: ch.name, k: i, aff: r2.pick(AFFIX), office: ch.office }));
      }
    } catch (e) {}
    return W;
  };
  const sb = specialBanner;
  specialBanner = function (pack) {
    const r = sb.apply(this, arguments);
    try { if (!G.canonWorld && pack && pack.enc === 'dark' && dhRec(pack.fid) && dhRec(pack.fid).carrying) return [r[0], r[1] + ' One of them is wearing your ' + dhRec(pack.fid).carrying.sk.name + '.']; } catch (e) {}
    return r;
  };
}
// ---- dark-hero entities: office tags, deaths written to the record, the stolen relic cast against its owner ----
function dhTag(e, fid, office) {
  e.dhFid = fid; e.dhOffice = office; const R = dhRec(fid);
  if (R && R.severer === office && R.carrying) { e.dvSk = Object.assign({}, R.carrying.sk); e.dvT = 6; }
}
{
  const mf = makeFoeHero;
  makeFoeHero = function (ch, level, o) {
    const e = mf.apply(this, arguments);
    try { if (!G.canonWorld && ch && ch.dark && ch.fid && dhRec(ch.fid)) { let off = ch.office; if (off === undefined) off = DH_TITLE[ch.fid].findIndex((t) => ch.name.endsWith(t)); dhTag(e, ch.fid, off); } } catch (er) {}
    return e;
  };
  const k0 = kill;
  kill = function (e, src) {
    const was = e && !e.dead;
    const r = k0.apply(this, arguments);
    try {
      if (was && e.dead && e.dhFid && !G.canonWorld) {
        const R = dhRec(e.dhFid), m = R && R.members[e.dhOffice];
        if (m && m.alive) { m.alive = false; m.diedCh = G.chapter; m.lastName = m.name; R.deaths = (R.deaths || 0) + 1; }
        if (R && R.carrying && e.dhOffice === R.severer) G._dhDrop = { fid: e.dhFid, sk: R.carrying.sk, x: e.pos.x, z: e.pos.z, by: src === G._dhBoss ? 'boss' : 'party' };
        if (G._dhAmb && G._dhAmb.live) dhCheckOut();
      }
      if (e === G.P && G._dhAmb && G._dhAmb.live && !G.canonWorld) dhTheft('fall');
    } catch (er) {}
    return r;
  };
  // the carrying Severer casts what they took
  const ai = enemyAI;
  enemyAI = function (e, dt) {
    const r = ai.apply(this, arguments);
    try {
      if (e && e.dvSk && !e.dead && !(e.arrive > 0) && !(e.rite) && G.state === 'combat') {
        e.dvT -= dt;
        if (e.dvT <= 0) { const t = nearestFoe(e, e.pos.x, e.pos.z, 26); if (t) { e.dvT = Math.max(10, e.dvSk.cd || 30); try { banner(e.name + ' calls down your ' + e.dvSk.name, null, 1600); } catch (er) {} castSkill(e, e.dvSk, null, { x: t.pos.x, z: t.pos.z }); } else e.dvT = 1; }
      }
    } catch (er) {}
    return r;
  };
}
// ---- the boss-fight intrusion: Heralds and Depths sovereigns, never gods ----
function dhBossOf() { return G.enemies.find((e) => !e.dead && e.boss && e.fam && (e.fam.id === 'boss' || (e.fam.id === 'dgboss' && G.encPack && G.encPack.mega))); }
{
  const ba = beginArena;
  beginArena = function (keep) {
    const r = ba.apply(this, arguments);
    try {
      G._dhAmb = null; G._dhDrop = null;
      if (G.canonWorld || (keep === true && !(G.encPack && G.encPack.mega)) || G.realm) return r;
      const pk = G.encPack; if (!pk || !(pk.boss || pk.mega) || pk.god || pk.enc === 'god' || pk.enc === 'colo') return r;
      if (heroW() >= 2) return r; // the wound suppression: Addendum 7 priced these fights as two-party encounters
      if (!dvs().list.length) return r; // no relic, no hunt
      const id = (pk.id || pk.key || 'boss') + (pk.mega ? '|' + (G.dgRoom || 0) : ''), rng = new RNG(WORLD_SEED + '|dhamb|' + id + '|ch' + G.chapter);
      if (!(rng.next() < 0.10 || G._dhForce)) return r;
      const fid = dhPick(rng); if (!fid) return r;
      const sk = dvs().list[dvs().list.length - 1];
      G._dhAmb = { fid, boss: null, t: 0, phase: 'wait', target: sk.k, sk, breaks: 0, live: false, venue: 'boss' };
    } catch (e) {}
    return r;
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    const A = G._dhAmb; if (!A || G.state !== 'combat' || G.cut || G.paused) return;
    try { dhTick(A, dt); } catch (e) { if (G.dbg) console.log('dh', e.message); }
  };
  const la = leaveArena;
  leaveArena = function () { try { dhAfter(); } catch (e) {} G._dhAmb = null; return la.apply(this, arguments); };
}
function dhTick(A, dt) {
  A.t += dt;
  if (A.phase === 'wait' && A.venue === 'raid') { if ((G.waveI || 0) >= 1 || A.t >= 20) { A.venue = 'raid'; A.boss = { dead: false, ph: 2, raidMark: true }; } else return; }
  if (A.phase === 'wait') {
    if (!A.boss) { A.boss = dhBossOf(); G._dhBoss = A.boss; A.t = 0; if (!A.boss) return; } // the clock starts when the boss itself is in the room
    const B = A.boss; if ((B && B.ph >= 2) || A.t >= 20 || (B && B.dead)) { if (B && B.dead) { G._dhAmb = null; return; } A.phase = 'tele'; A.tt = 0.75; const ang = new RNG(hashStr(A.fid + G.chapter)).next() * TAU, rr = ((G.arena && G.arena.r) || 22) - 3; A.px = Math.cos(ang) * rr; A.pz = Math.sin(ang) * rr; const c = hexInt(FAC[A.fid].col); fxRing({ x: A.px, y: groundY(A.px, A.pz) + 0.05, z: A.pz }, 3.2, c, 0.75); fxBurst({ x: A.px, y: groundY(A.px, A.pz) + 0.6, z: A.pz }, c, 22, 8); sfx('cast'); }
    return;
  }
  if (A.phase === 'tele') { A.tt -= dt; if (A.tt <= 0) dhArrive(A); return; }
  if (A.phase !== 'fight') return;
  const P = G.P, sev = A.four.find((e) => e.dhOffice === dhRec(A.fid).severer && !e.dead);
  // (c) the window closes: the boss is dead and no rite is running
  if (A.boss && A.boss.dead && !A.boss.raidMark && !(sev && sev.rite)) return dhWithdraw(A, 'c');
  if (!sev) return;
  const cond = P.hp < P.maxHp * 0.3 || P.down, d = Math.hypot(sev.pos.x - P.pos.x, sev.pos.z - P.pos.z);
  if (!sev.rite) {
    if (cond && d <= 7 && !(sev.arrive > 0) && !(sev.buffs && sev.buffs.stun > 0)) {
      sev.rite = { t: 0, sp0: sev.spd }; sev.spd = 0; A.rites = (A.rites || 0) + 1;
      try { runeCircle(sev.pos.x, sev.pos.z, 3, hexInt(EL[A.sk.el] ? EL[A.sk.el].c : '#ffffff'), 6); } catch (e) {}
      try { banner('The Severing Rite', sev.name + ' is cutting the ' + A.sk.name + ' from you — break their hands!', 2600); } catch (e) {}
      if (A.rites === 1) { const c = G.allies.find((a) => a.kind === 'ally' && !a.dead && !a.down); if (c) partySay(c, 'They\'re here for the ' + A.sk.name + ' — break the ' + DH_TITLE[A.fid][sev.dhOffice].replace(/^the /, '') + '\'s hands!'); }
    }
    return;
  }
  // the channel: 6 s, the loudest thing in the room
  sev.rite.t += dt; sev.rite.fx = (sev.rite.fx || 0) - dt;
  if (sev.rite.fx <= 0) { sev.rite.fx = 0.3; try { fxBeam(center(sev), center(P), hexInt(EL[A.sk.el] ? EL[A.sk.el].c : '#ffffff')); } catch (e) {} }
  if (d > 10 || (!cond && !P.down) || (sev.buffs && sev.buffs.stun > 0)) { A.why = [d.toFixed(1), (P.hp / P.maxHp).toFixed(2), sev.buffs && sev.buffs.stun].join(','); return dhBreak(A, sev); }
  if (sev.rite.t >= 6) dhTheft('rite');
}
function dhArrive(A) {
  const R = dhRec(A.fid), lv = G.P.ch.level + 3, L = dhLiving(A.fid, lv), r2 = new RNG(hashStr(A.fid + '|amb|' + G.chapter));
  A.four = [];
  L.forEach((ch, j) => {
    const e = makeFoeHero(ch, lv, { elite: true, named: ch.name, k: 950 + j, aff: r2.pick(AFFIX) }); dhTag(e, A.fid, ch.office);
    e.third = true; e.arrive = 0.5; const a = j * 1.4; e.pos.set(A.px + Math.cos(a) * 1.4, 0, A.pz + Math.sin(a) * 1.4);
    G.enemies.push(e); G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar); A.four.push(e);
  });
  R.apps++; R.lastApp = G.chapter; A.phase = 'fight'; A.live = true;
  const sev = A.four.find((e) => e.dhOffice === R.severer), fresh = R.members.find((m) => m.fresh);
  let line = dhLine('amb', { fid: A.fid, S: A.sk.name });
  if (fresh) { line = fillS(R.carrying && fresh === R.members[R.severer] ? DH_MOD.successorCarry : DH_MOD.successor, { DEAD: fresh.mourn, T: DH_TITLE[A.fid][R.members.indexOf(fresh)], S: R.carrying ? R.carrying.sk.name : A.sk.name }); fresh.fresh = false; }
  else if (R.carrying) line += ' ' + fillS(DH_MOD.carry, { S: R.carrying.sk.name });
  else if (R.flags.fled) line += ' ' + DH_MOD.fled;
  else if (L.length < 4) line += ' ' + fillS(DH_MOD.short, { N: ['none', 'one', 'two', 'three'][L.length] });
  try { banner('The Dark Heroes of ' + FAC[A.fid].n, 'They have come for your ' + A.sk.name + '.', 3600); bShout(sev || A.four[0], line); } catch (e) {}
  A.line = line;
}
function dhBreak(A, sev) {
  sev.spd = sev.rite.sp0; sev.rite = null; A.breaks++;
  try { fxText(sev, 'RITE BROKEN', '#ffffff', true); } catch (e) {}
  if (A.breaks >= 2) { dhRec(A.fid).flags.spared = true; return dhWithdraw(A, 'b'); }
}
function dhCheckOut() { const A = G._dhAmb; if (!A || !A.four) return; if (A.four.filter((e) => e.dead).length >= 2) dhWithdraw(A, 'a'); }
// any damaging hit on the channelling Severer breaks the rite
{
  const h = hurt;
  hurt = function (t, dmg, src, o) {
    const r = h.apply(this, arguments);
    try { const A = G._dhAmb; if (A && t && t.rite && dmg > 0 && !t.dead && src && src.team === 'p') { A.why = 'hit by ' + (src.name || '?') + ' ' + dmg; dhBreak(A, t); } } catch (e) {}
    return r;
  };
  // indiscriminate area fire: a Herald's telegraphed blows land on everyone standing in them
  const bt = bTele;
  bTele = function (x, z, r, delay, col, fn) {
    const A = G._dhAmb;
    if (A && A.live) G.timers.push({ t: delay, fn: () => { try { for (const e of A.four || []) if (!e.dead && Math.hypot(e.pos.x - x, e.pos.z - z) < r) hurt(e, (A.boss ? A.boss.atk : 10) * 1.2, A.boss, { el: 'void' }); } catch (er) {} } });
    return bt.apply(this, arguments);
  };
}
function dhTheft(how) {
  const A = G._dhAmb; if (!A || !A.live) return;
  const D = dvs(), i = D.list.findIndex((s) => s.k === A.target); if (i < 0) return dhWithdraw(A, 'd');
  const sk = D.list.splice(i, 1)[0]; D.eq = Math.max(0, Math.min(D.eq, D.list.length - 1));
  const R = dhRec(A.fid), sev = A.four.find((e) => e.dhOffice === R.severer);
  R.carrying = { k: sk.k, sk, ch: G.chapter, holder: sev ? sev.name : R.members[R.severer].name }; R.flags.robbed = true; R.losses++;
  (ext().severed = ext().severed || []).push({ k: sk.k, name: sk.name, el: sk.el, fid: A.fid, by: R.carrying.holder, ch: G.chapter });
  try { bShout(sev || A.four[0], dhLine(how === 'fall' ? 'fall' : 'theft', { fid: A.fid, S: sk.name })); banner(sk.name + ' is severed', 'Taken by ' + R.carrying.holder + '.', 4200); } catch (e) {}
  A.outcome = 'theft'; dhWithdraw(A, 'd');
}
function dhWithdraw(A, why) {
  if (!A.live) return; A.live = false; A.phase = 'gone';
  const R = dhRec(A.fid), live = (A.four || []).filter((e) => !e.dead);
  if (why === 'a' || why === 'b') { R.wins++; addRep(A.fid, -14); for (const r of FAC[A.fid].rivals) addRep(r, 6); }
  if (why === 'a' || why === 'b') A.outcome = 'prevented';
  try { if (live.length && why !== 'd') bShout(live[0], why === 'b' ? DH_MOD.spared : dhLine('out', { fid: A.fid })); } catch (e) {}
  for (const e of live) { try { fxBurst(center(e), hexInt(FAC[A.fid].col), 18, 7); } catch (er) {} e.dead = true; e.gone = true; e.hp = 0; if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh); if (e.bar && e.bar.parent) e.bar.parent.remove(e.bar); }
  G.enemies = G.enemies.filter((e) => !e.gone);
  (ext().dhLog = ext().dhLog || []).push({ fid: A.fid, ch: G.chapter, venue: A.venue, outcome: A.outcome || 'withdrew', why });
  saveGame();
}
// ---- the trail: a Severer killed with the relic drops it; claimed by surviving the fight ----
function dhAfter() {
  const Dp = G._dhDrop; G._dhDrop = null; if (!Dp) return;
  const R = dhRec(Dp.fid); if (!R || !R.carrying || R.carrying.k !== Dp.sk.k) return;
  if (G.state === 'dead' || (G.P && G.P.hp <= 0)) return; // fled or Fell: the faction recovers the body, and the successor carries it
  R.carrying = null; R.flags.avenged = true;
  const S = ext().severed || []; const s = S.find((x) => x.k === Dp.sk.k && !x.back); if (s) s.back = G.chapter;
  const sk = Object.assign({}, Dp.sk, { from: 'Taken back from the ' + DH_TITLE[Dp.fid][R.severer].replace(/^the /, '') });
  grantDivine(sk);
}
{
  const vi = victory;
  victory = function () { const r = vi.apply(this, arguments); try { if (!G.canonWorld) dhAfter(); } catch (e) {} return r; };
  // the panel shows the cut cord where the relic was
  const rm = renderMenu;
  renderMenu = function (tab) {
    rm.apply(this, arguments);
    try {
      if (tab !== 'skills' || G.canonWorld) return;
      const S = (ext().severed || []).filter((s) => !s.back); if (!S.length) return;
      let h = ''; for (const s of S) h += '<div class="skl" style="opacity:.6"><b style="color:#8a8a8a">✂ ' + esc(s.name) + ' <span class="tag">Severed</span></b><br><span class="hint">Taken by ' + esc(s.by) + ' of ' + esc(FAC[s.fid].n) + '.</span></div>';
      $('mbody').insertAdjacentHTML('beforeend', h);
    } catch (e) {}
  };
  // the deep returns what nobody carries: the next heart gives back a relic whose holder's line has ended
  const md = makeDivine;
  makeDivine = function (seed, el, where) {
    try { if (!G.canonWorld && /\|heart\|/.test(String(seed))) { const S = (ext().severed || []).find((s) => !s.back && dhRec(s.fid) && (!dhRec(s.fid).carrying || dhRec(s.fid).carrying.k !== s.k)); if (S) { S.back = G.chapter; const D = DIVINE[S.k]; return { k: S.k, shape: 'dv_' + S.k, name: D.n, base: D.n, el: D.el, mods: [], tier: 1, power: 1.6, cd: D.cd, res: 'none', cost: 0, divine: true, from: 'Returned by the deep', seed: 1 }; } } } catch (e) {}
    return md.apply(this, arguments);
  };
}

// ---------- p110: the Codex tab (reactions you have discovered, every ailment and element), five more behaviours
// (Offering of Flesh, Penance Chains, Possession, Doppelganger, Ossuary Wall), the Shrouded and Mote affixes,
// and Shambler and Choir packs ----------

// ===== Codex =====
TABS.splice(Math.max(0, TABS.findIndex((t) => t[0] === 'sys')), 0, ['codex', 'Codex']);
function codexHtml() {
  const seen = (G.ext && G.ext.reactSeen) || {};
  const elN = (e) => '<span style="font-weight:700;color:' + ((EL[e] && EL[e].c) || '#ccc') + '">' + ((EL[e] && EL[e].n) || cap(e)) + '</span>';
  const stN = (k) => '<span style="font-weight:700;color:' + ((STAT[k] && STAT[k].c) || '#ccc') + '">' + ((STAT[k] && cap(STAT[k].n.toLowerCase())) || cap(k)) + '</span>';
  const names = [...new Set(REACT.map((R) => R[2]))], found = names.filter((n) => seen[n]).length;
  let h = '<p class="hint">Ailments prime a foe; the right element then sets off a reaction. You have discovered <b style="color:var(--gold)">' + found + ' of ' + names.length + '</b> reactions. Undiscovered ones show only what primes them.</p>';
  h += '<h3 style="color:var(--gold)">Reactions</h3>';
  const done = new Set();
  for (const R of REACT) {
    const n = R[2], need = Array.isArray(R[0]) ? R[0] : [R[0]], key = n + need.join();
    if (done.has(key)) continue; done.add(key);
    const known = !!seen[n];
    h += '<div class="skl"><b style="color:' + (known ? R[3] : '#777') + '">' + (known ? esc(cap(n.toLowerCase())) : '???') + (need.length > 1 ? ' <span class="tag">Chain</span>' : '') + '</b><br><span class="hint">' + need.map(stN).join(' + ') + ' + ' + (known ? R[1].map(elN).join(' / ') : '<i>an element</i>') + '</span></div>';
  }
  h += '<h3 style="color:var(--gold);margin-top:14px">Ailments</h3>';
  for (const k in STAT) h += '<div class="skl" style="padding:6px 10px"><b style="color:' + STAT[k].c + '">' + esc(STAT[k].n) + '</b> <span class="hint">— ' + esc(STAT[k].d) + (STAT[k].max ? ' (up to ' + STAT[k].max + ' stacks)' : '') + '</span></div>';
  h += '<h3 style="color:var(--gold);margin-top:14px">Elements</h3><p class="hint">' + Object.keys(EL).map(elN).join(' · ') + '</p>';
  return h;
}
{
  const rm = renderMenu;
  renderMenu = function (tab) {
    rm(tab);
    if (tab !== 'codex') return;
    try { $('mbody').innerHTML = codexHtml(); } catch (e) {}
  };
}

// ===== statuses =====
Object.assign(STAT, {
  penance: { n: 'PENANCE CHAINS', c: '#c8b890', d: 'chained foes cannot stray and share your wounds' },
  possessed: { n: 'POSSESSED', c: '#b0ffe0', d: 'fights for the heroes; deals 50% more damage' },
});
// possessed foes fight their own side, harder
{
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (src && src.buffs && stHas(src, 'possessed') && t && t.team === 'e') dmg *= 1.5;
    const a = hu.call(this, t, dmg, src, o), amt = typeof a === 'number' ? a : dmg;
    // penance: chained foes take a tenth of the chained hero's wounds
    if (t && t.team === 'p' && amt > 0 && !(o && o.reaction) && t._penance) for (const f of t._penance) if (alive(f) && stHas(f, 'penance')) hu.call(this, f, amt * 0.1, t, { reaction: true });
    return a;
  };
  const ea = enemyAI;
  enemyAI = function (e, dt) {
    const r = ea(e, dt);
    const pn = stHas(e, 'penance');
    if (pn && pn.src && alive(pn.src)) { const dx = e.pos.x - pn.src.pos.x, dz = e.pos.z - pn.src.pos.z, d = Math.hypot(dx, dz); if (d > 6) { e.pos.x = pn.src.pos.x + dx / d * 6; e.pos.z = pn.src.pos.z + dz / d * 6; } }
    return r;
  };
}

// ===== behaviours =====
Object.assign(SHAPES, {
  offering: { n: list('Offering of Flesh,Feast,Thrall Pyre,Spent Servants,Burnt Offering'), cd: 14, pw: 0.8, d: 'every one of your summons bursts for 80% of your attack, and you heal 5% for each' },
  penance: { n: list('Penance Chains,Shackles of Atonement,Chain of Confession,Iron Vow,Guilt Fetters'), cd: 16, pw: 0.6, d: 'chains up to three foes to you for five seconds: they cannot stray more than six metres, and each takes a tenth of every wound you suffer' },
  possess: { n: list('Possession,Puppet Strings,Borrowed Body,Soul Theft,Ride the Flesh'), cd: 26, pw: 0.5, d: 'seizes a foe that is not a boss for six seconds: it turns on its own kind, striking 50% harder' },
  double: { n: list('Doppelganger,Mirror Self,Fetch,Twin Shade,Second Skin'), cd: 24, pw: 1, d: 'a shadow copy of you fights for ten seconds with half your health and attack' },
  ossuary: { n: list('Ossuary Wall,Bone Rampart,Rib Fence,Charnel Wall,Skull Hedge'), cd: 18, pw: 0.7, d: 'raises a wall of bone pillars across your aim for eight seconds; it stops enemy missiles and shoves foes out of the way' },
});
Object.assign(SHAPE_ANIM, { offering: 'cast', penance: 'cast', possess: 'cast', double: 'cast', ossuary: 'slam' });
['offering', 'penance', 'ossuary'].forEach((s) => DMG_SHAPES.add(s));
const XE_W = { nature: { offering: 1.5, ossuary: 1 }, shadow: { offering: 1.5, possess: 2, double: 1.5, ossuary: 1.5 }, support: { offering: 1, possess: 1 }, tank: { penance: 2, ossuary: 1.5 }, divine: { penance: 1.5 }, arcane: { double: 1.5, possess: 1 }, martial: { double: 1 } };
{
  const gs = genSkill;
  genSkill = function (rng, race, cls, used, slot) {
    const sk = gs(rng, race, cls, used, slot);
    if (!sk || !cls || !slot) return sk;
    const r = new RNG(sk.seed + 51151), w = XE_W[cls.arch];
    if (w && r.chance(slot === 4 ? 0.1 : 0.07)) { const shape = weighted(r, w); if (used && used.shapes && used.shapes.has(shape)) return sk; if (used && used.shapes) used.shapes.add(shape); reshapeSkill(sk, cls, shape, r); }
    return sk;
  };
}
const xeT = (sk) => 1 + ((sk.tier || 1) - 1) * 0.2;
const XE_CAST = {
  offering(c, sk) {
    const mins = G.allies.filter((a) => a.kind === 'minion' && alive(a) && (a.owner === c || (c === G.P && !a.owner) || a.owner === undefined));
    if (!mins.length) { if (c === G.P) try { toast('You have no summons to offer.'); } catch (e) {} return false; }
    for (const m of mins) {
      try { fxRing(m.pos, 4, elHex(sk.el), 0.5); fxBurst(center(m), elHex(sk.el), 18, 8); } catch (e) {}
      for (const t of xsNear(c, m.pos.x, m.pos.z, 4)) dealHit(c, t, sk.power * xeT(sk), sk, 0, 0);
      m.hp = 0; try { kill(m, null); } catch (e) { m.dead = true; }
      heal(c, c.maxHp * 0.05);
    }
    sfx('boom'); return true;
  },
  penance(c, sk) {
    const ts = foesOf(c).filter((t) => alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 10 * xsWide(sk)).slice(0, 3); if (!ts.length) return false;
    c._penance = ts;
    for (const t of ts) { stAdd(t, 'penance', 5, c); dealHit(c, t, sk.power * xeT(sk), sk, 0, 0); try { fxBeam(center(c), center(t), 0xc8b890); } catch (e) {} }
    sfx('cast'); return true;
  },
  possess(c, sk, dir, aim) {
    const t = xpTarget(c, aim, 18); if (!t || t.boss) return false;
    stAdd(t, 'possessed', 6, c); stAdd(t, 'confuse', 6, c);
    try { fxBeam(center(c), center(t), 0xb0ffe0); fxText(t, 'POSSESSED', '#b0ffe0', true); } catch (e) {}
    sfx('cast'); return true;
  },
  double(c, sk) {
    if (c._double && alive(c._double)) return false;
    const el = sk.el && EL[sk.el] ? sk.el : 'shadow';
    const mn = makeMinion(c, el, c.level || 1); mn.name = (c.ch ? c.ch.name : 'Your') + "'s Fetch"; mn.maxHp = mn.hp = c.maxHp * 0.5; mn.atk = (c.atk || 10) * 0.5 * xeT(sk); mn.life = 10;
    try { if (c.m && c.m.g && c.m.g.clone) { const g = c.m.g.clone(true); g.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; if (o.material.color) o.material.color.lerp(new THREE.Color(0x4a3a7a), 0.5); } }); mn.mesh.add(g); g.position.set(0, 0, 0); } } catch (e) {}
    const [fx, fz] = fwdOf(c.yaw); mn.pos.set(c.pos.x + fz * 1.5, 0, c.pos.z - fx * 1.5); try { clampEnt(mn); } catch (e) {}
    G.allies.push(mn); G.combatGroup.add(mn.mesh); c._double = mn;
    try { fxBurst(center(mn), 0x4a3a7a, 18, 6); fxText(mn, 'FETCH', '#b090ff'); } catch (e) {}
    sfx('cast'); return true;
  },
  ossuary(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 7), [fx, fz] = fwdOf(c.yaw), px = -fz, pz = fx, pillars = [];
    for (let i = -2; i <= 2; i++) {
      const x = p.x + px * i * 1.4, z = p.z + pz * i * 1.4; let m = null;
      try { m = xsMesh(GEO.box, 0xe0d6bc); m.scale.set(0.7, 2.6, 0.7); m.position.set(x, groundY(x, z) + 1.3, z); } catch (e) {}
      pillars.push({ x, z, m });
      for (const t of xsNear(c, x, z, 1.2)) { if (!t.boss) knock(t, t.pos.x - x, t.pos.z - z, 5); dealHit(c, t, sk.power * xeT(sk), sk, 0, 0); }
    }
    try { fxBurst({ x: p.x, y: groundY(p.x, p.z) + 1, z: p.z }, 0xe0d6bc, 24, 8); sfx('boom'); } catch (e) {}
    dvAdd({ life: 8, end() { for (const q of pillars) xsDrop(q.m); }, tick() {
      for (const pr of G.proj) { if (!pr.src || pr.src.team === c.team || pr.life <= 0) continue; for (const q of pillars) if (Math.hypot(pr.x - q.x, pr.z - q.z) < 0.9) { pr.life = 0; try { fxBurst({ x: pr.x, y: pr.y, z: pr.z }, 0xe0d6bc, 5, 3); } catch (e) {} break; } }
      for (const t of foesOf(c)) if (alive(t)) for (const q of pillars) { const dx = t.pos.x - q.x, dz = t.pos.z - q.z, d = Math.hypot(dx, dz) || 0.01, r = 0.6 + (t.r || 0.5); if (d < r) { t.pos.x = q.x + dx / d * r; t.pos.z = q.z + dz / d * r; } }
    } });
    return true;
  },
};
Object.assign(NEW_CAST, XE_CAST);
{
  const un = useNewSkill;
  useNewSkill = function (a, sk, i) {
    if (!XE_CAST[sk.shape]) return un(a, sk, i);
    const close = foesOf(a).filter((t) => alive(t) && Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z) < 10);
    let ok = close.length > 0;
    if (sk.shape === 'offering') ok = ok && G.allies.some((m) => m.kind === 'minion' && alive(m) && m.owner === a);
    if (sk.shape === 'possess') ok = close.filter((t) => !t.boss).length >= 2;
    if (sk.shape === 'double') ok = ok && !(a._double && alive(a._double));
    if (!ok) return false;
    const t = pickTarget(a) || close[0]; a.cds[i] = sk.cd;
    if (t) faceTo(a, t.pos.x - a.pos.x, t.pos.z - a.pos.z, 1);
    try { quickSwing(a.m, SHAPE_ANIM[sk.shape] || 'cast'); } catch (e) {}
    castSkill(a, sk, t ? dir3({ x: a.pos.x, y: a.pos.y + a.h * 0.7, z: a.pos.z }, t) : null, t ? { x: t.pos.x, z: t.pos.z } : null);
    return true;
  };
}

// ===== Shrouded and Mote elites =====
AFFIX.push('shrouded', 'mote');
Object.assign(AFF_TXT, { shrouded: 'it is unseen until you are close', mote: 'an elemental mote circles it and primes heroes nearby' });
{
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    ub(e, dt);
    if (e.team !== 'e' || e.dead || G.state !== 'combat') return;
    if (e.aff === 'shrouded') {
      const near = [G.P].concat(G.allies).some((f) => alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 6), hit = (e._shT || 0) > (G.time || 0);
      const vis = near || hit; if (e.mesh) e.mesh.visible = vis; if (e.bar) e.bar.visible = vis;
    }
    if (e.aff === 'mote') {
      const el = (e.fam && e.fam.el) || 'arcane', PR = { tide: 'wet', fire: 'scorch', frost: 'chill', storm: 'shock', shadow: 'dusk', radiant: 'gleam', venom: 'poison', acid: 'corrode', spirit: 'haunt', earth: 'calcify', gravity: 'weighted', ash: 'ashen' };
      e._mA = (e._mA || 0) + dt * 2.5;
      if (!e._mote) try { e._mote = xsMesh(GEO.ico, elHex(el)); e._mote.scale.set(0.3, 0.3, 0.3); } catch (er) { e._mote = null; }
      if (e._mote) e._mote.position.set(e.pos.x + Math.cos(e._mA) * 1.6, groundY(e.pos.x, e.pos.z) + 1.6, e.pos.z + Math.sin(e._mA) * 1.6);
      e._mT = (e._mT || 0) - dt;
      if (e._mT <= 0) { e._mT = 1; for (const f of [G.P].concat(G.allies)) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 3.5) stAdd(f, PR[el] || 'mark', 3, e); }
    }
  };
  const hu = hurt;
  hurt = function (t, dmg, src, o) { if (t && t.aff === 'shrouded') t._shT = (G.time || 0) + 2; return hu.call(this, t, dmg, src, o); };
  const kl = kill;
  kill = function (e, src) { kl(e, src); if (e && e.dead && e._mote) { xsDrop(e._mote); e._mote = null; } };
}

// ===== Shambler and Choir packs =====
{
  const sw = spawnWave;
  spawnWave = function () {
    const n0 = G.enemies.length; const r = sw.apply(this, arguments);
    const fresh = G.enemies.slice(n0).filter((e) => !e.dead);
    const pk = G.encPack; if (!pk || pk.boss || pk.enc || G.waveI > 0 || fresh.some((e) => e.boss || e.hero || e.colossal || e._husk || e._sentinel)) return r;
    if (fresh.length && fresh[0].maxHp < 1 * fresh[0].atk) return r; // a carrion swarm already took this pack
    let h = 0; const s = 'v2' + String(pk.id || '') + (G.seed || ''); for (let i = 0; i < s.length; i++) h = (h * 37 + s.charCodeAt(i)) | 0; h = Math.abs(h) % 100;
    if (h < 7) {
      for (const e of fresh) { e._shamble = 1; e.maxHp *= 2; e.hp = e.maxHp; e.spd *= 0.55; }
      try { banner('Shamblers', 'Slow, tough, and they get up again. Finish them with fire or radiant.', 2600); } catch (er) {}
    } else if (h < 12 && fresh.length >= 3) {
      for (const e of fresh) e._choir = true;
      try { banner('The Choir', 'While three still sing, they heal and ring your bones. Break the harmony.', 2600); } catch (er) {}
    }
    return r;
  };
  const kl = kill;
  kill = function (e, src) {
    const rise = e && e._shamble === 1 && !e.dead && src && !['fire', 'radiant'].includes(src._lastEl);
    kl(e, src);
    if (rise && e.dead && G.state === 'combat') {
      G.timers.push({ t: 2, fn: () => {
        if (G.state !== 'combat') return;
        try { const mn = makeEnemy(e.fam, e.level, { k: 90 }); mn._shamble = 2; mn.maxHp = mn.hp = e.maxHp * 0.5; mn.spd *= 0.55; mn.name = 'Risen ' + e.name; mn.pos.set(e.pos.x, 0, e.pos.z); clampEnt(mn); G.enemies.push(mn); G.combatGroup.add(mn.mesh); if (mn.bar) G.combatGroup.add(mn.bar); fxBurst(center(mn), 0x6a7a4a, 16, 6); fxText(mn, 'IT RISES', '#a0b070', true); } catch (er) {}
      } });
    }
  };
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    ub(e, dt);
    if (!e._choir || e.dead || G.state !== 'combat') return;
    e._chT = (e._chT === undefined ? 3 + Math.random() * 3 : e._chT) - dt;
    if (e._chT > 0) return; e._chT = 6;
    const singers = G.enemies.filter((f) => f._choir && alive(f));
    if (singers.length < 3 || singers[0] !== e) return;
    try { fxText(e, 'THE CHOIR SINGS', '#f2e6b8', true); } catch (er) {}
    for (const f of singers) { f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.05); try { fxRing(f.pos, 1.5, 0xf2e6b8, 0.5); } catch (er) {} }
    for (const f of [G.P].concat(G.allies)) if (alive(f)) stAdd(f, 'resonate', 5, e);
  };
}

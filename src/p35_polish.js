// ---------- polish: victory line-up, steadier heads, envoys out of the well, materials that load, deeper systems ----------
// ----- heads no longer roll round and round: the idle tilt was added every frame and never reset -----
{
  const ai = animIdle;
  animIdle = function (m, t, mv) {
    const P = m.parts;
    if (P && P.head) P.head.rotation.z = 0;
    if (m.body && !m._spinKeep) m.body.rotation.y = 0;
    return ai(m, t, mv);
  };
}
// ----- victory showcase: everyone in a line-up, facing the camera, dancing in place -----
const DANCES2 = ['hop', 'cheer', 'flex', 'bow', 'sway', 'wave', 'salute', 'twirl', 'stomp', 'clap', 'pirouette', 'brandish', 'kneel', 'drum'];
function formationSlots(n) { // a shallow arc: front row of up to 5, a second row behind
  const out = [];
  for (let i = 0; i < n; i++) {
    const row = i < 5 ? 0 : 1, inRow = row ? n - 5 : Math.min(n, 5), j = row ? i - 5 : i;
    const x = (j - (inRow - 1) / 2) * 1.75, z = row * 1.9 + Math.abs(j - (inRow - 1) / 2) * 0.35;
    out.push([x, z]);
  }
  // the hero in the middle of the front row
  return out;
}
startShowcase = function (dur) {
  const P = G.P, sc = { t: 0, dur, list: [], hero: null, form: true };
  const members = [{ e: null }].concat(G.allies.filter((a) => !a.dead && a.m && a.kind === 'ally').map((a) => ({ e: a })));
  // the hero in the centre of the front row
  const order = members.slice(1); order.splice(Math.floor(Math.min(order.length, 4) / 2), 0, members[0]);
  // stand the line-up where there is room: the arena centre side of the player
  const fy = Math.atan2(-P.pos.x, -P.pos.z), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const cx = P.pos.x * 0.6, cz = P.pos.z * 0.6;
  const yaw = P.yaw + Math.PI; // they face back toward where the hero was looking from
  const front = { x: -Math.sin(yaw), z: -Math.cos(yaw) }, right = { x: Math.cos(yaw), z: -Math.sin(yaw) };
  const slots = formationSlots(order.length);
  sc.cx = cx; sc.cz = cz; sc.yaw = yaw; sc.front = front;
  order.forEach((mb, i) => {
    const [sx, sz] = slots[i], x = cx + right.x * sx - front.x * sz, z = cz + right.z * sx - front.z * sz;
    const d = pickDance(mb.e ? mb.e.ch : P.ch, i);
    if (!mb.e) {
      try {
        const hm = buildHumanoid(heroOpts(P.ch)); hm.g.position.set(x, groundY(x, z), z); hm.g.rotation.y = yaw; G.combatGroup.add(hm.g); sc.hero = hm;
        sc.list.push({ m: hm, d, ph: Math.random() * 6, e: null, x, z });
      } catch (err) { sc.hero = null; }
    } else {
      const a = mb.e;
      if (a.down) { a.down = false; a.hp = Math.max(a.hp, 1); a.m.g.rotation.z = 0; }
      a.pos.set(x, groundY(x, z), z); a.kb.set(0, 0, 0); a.yaw = yaw; a.mv = 0;
      sc.list.push({ m: a.m, d, ph: Math.random() * 6, e: a, x, z });
    }
  });
  // summons and pets stand at the wings
  G.allies.filter((a) => a.kind === 'minion' && !a.dead).forEach((a, i) => { const s = i % 2 ? 1 : -1, k = 4.6 + Math.floor(i / 2) * 1.3, x = cx + right.x * s * k + front.x * 0.6, z = cz + right.z * s * k + front.z * 0.6; a.pos.set(x, groundY(x, z), z); a.yaw = yaw; a._showSpot = [x, z]; });
  if (G.vm) G.vm.visible = false;
  try { $('crosshair') && $('crosshair').classList.add('hidden'); } catch (e) {}
  G.showcase = sc; G.lootT = 999;
};
function pickDance(ch, i) {
  const per = ch && ch.comp && ch.comp.persona, arch = ch && ch.cls && ch.cls.arch;
  const fav = { stoic: ['salute', 'bow', 'brandish'], cheerful: ['hop', 'clap', 'pirouette', 'wave'], grim: ['salute', 'kneel', 'brandish'], scholar: ['bow', 'clap', 'sway'], proud: ['flex', 'brandish', 'cheer'], wry: ['twirl', 'sway', 'pirouette'], devout: ['kneel', 'bow', 'cheer'], feral: ['stomp', 'drum', 'hop'] }[per];
  const byArch = { martial: ['brandish', 'twirl', 'cheer'], tank: ['drum', 'stomp', 'flex'], ranged: ['salute', 'wave', 'twirl'], arcane: ['wave', 'pirouette', 'bow'], divine: ['kneel', 'cheer', 'bow'], shadow: ['twirl', 'bow', 'sway'], nature: ['stomp', 'sway', 'hop'], support: ['wave', 'clap', 'cheer'] }[arch];
  const pool = (fav || []).concat(byArch || [], DANCES2);
  return pool[Math.floor(Math.random() * Math.min(pool.length, (fav ? 3 : 0) + 3 + 4))];
}
danceModel = function (s, t) {
  const m = s.m; if (!m || !m.g) return;
  const P = m.parts || {}, tt = t * 6 + s.ph, w = Math.sin(tt), set = (o, x, y, z) => { if (o && o.rotation) o.rotation.set(x, y, z); };
  const elb = (v) => { if (P.elR) P.elR.rotation.x = v; };
  if (P.head) { P.head.rotation.y = 0; P.head.rotation.z = 0; }
  if (m.body) m.body.rotation.y = 0;
  if (!m.rig) { m.g.position.y += Math.abs(Math.sin(tt)) * 0.45; return; }
  switch (s.d) {
    case 'hop': m.g.position.y += Math.abs(Math.sin(tt)) * 0.6; set(P.armL, -2.6, 0, 0.3); set(P.armR, -2.6, 0, -0.3); break;
    case 'cheer': set(P.armR, -2.9 + w * 0.3, 0, -0.2); set(P.armL, -0.3 + Math.sin(tt + 1) * 0.3, 0, 0.2); m.g.position.y += Math.max(0, w) * 0.25; break;
    case 'flex': set(P.armL, -1.4, 0, 1.3 + w * 0.15); set(P.armR, -1.4, 0, -1.3 - w * 0.15); elb(-1.6); if (m.upper) m.upper.rotation.x = -0.15; break;
    case 'bow': if (m.upper) m.upper.rotation.x = 0.35 + Math.max(0, Math.sin(tt * 0.4)) * 0.5; set(P.armR, -0.4, 0, -0.9); break;
    case 'wave': set(P.armR, -2.7, 0, -0.35 + Math.sin(tt * 1.4) * 0.45); elb(-0.4 + Math.sin(tt * 1.4) * 0.3); if (P.head) P.head.rotation.z = Math.sin(tt * 0.7) * 0.06; break;
    case 'salute': set(P.armR, -2.95, 0, -0.1); set(P.armL, 0.05, 0, 0.12); if (m.upper) m.upper.rotation.x = -0.08; m.g.position.y += Math.max(0, Math.sin(tt * 0.5)) * 0.05; break;
    case 'twirl': set(P.armR, -1.6 + Math.sin(tt * 1.6) * 1.0, Math.cos(tt * 1.6) * 0.6, -0.6 + Math.cos(tt * 1.6) * 0.5); if (P.wr) P.wr.rotation.z = tt * 2.2; break;
    case 'brandish': { const k = Math.sin(tt * 0.9); set(P.armR, -2.4 + k * 0.6, 0, -0.3 - k * 0.5); set(P.armL, -0.6, 0, 0.5); if (m.upper) m.upper.rotation.y = k * 0.25; break; }
    case 'stomp': { const k = Math.max(0, Math.sin(tt * 0.8)); set(P.legL, -k * 0.9, 0, 0); set(P.armL, -1.1, 0, 0.9); set(P.armR, -1.1, 0, -0.9); m.g.position.y += k * 0.12; if (m.upper) m.upper.rotation.x = 0.1; break; }
    case 'clap': { const k = Math.abs(Math.sin(tt * 1.3)); set(P.armL, -1.3, 0, 0.25 + k * 0.4); set(P.armR, -1.3, 0, -0.25 - k * 0.4); break; }
    case 'pirouette': { const k = (t % 3.2) / 0.9; if (m.body && k < 1) { m.body.rotation.y = k * TAU; m._spinKeep = true; } else m._spinKeep = false; set(P.armL, -2.6, 0, 0.5); set(P.armR, -2.6, 0, -0.5); break; }
    case 'kneel': { const k = Math.min(1, t * 1.5); m.g.position.y -= 0.35 * k; set(P.legL, -1.5 * k, 0, 0); set(P.legR, 0.4 * k, 0, 0); if (m.upper) m.upper.rotation.x = 0.3 * k; set(P.armR, -2.8 * Math.min(1, Math.max(0, t - 1.2)), 0, -0.1); break; }
    case 'drum': { const k = Math.sin(tt * 1.8); set(P.armL, -0.9 + k * 0.25, 0, 0.5); set(P.armR, -0.9 - k * 0.25, 0, -0.5); elb(-1.2); m.g.position.y += Math.abs(k) * 0.04; break; }
    default: if (m.upper) m.upper.rotation.z = Math.sin(tt * 0.6) * 0.2; m.g.position.y += Math.abs(Math.sin(tt * 0.6)) * 0.12; set(P.armL, -0.5 + Math.sin(tt * 0.6), 0, 0.6); set(P.armR, -0.5 - Math.sin(tt * 0.6), 0, -0.6);
  }
};
tickShowcase = function (dt) {
  const sc = G.showcase; if (!sc) return;
  if (G.state !== 'victory') { endShowcase(); return; }
  sc.t += dt;
  if (sc.hero) { const s = sc.list.find((q) => !q.e); animateModel(sc.hero, G.time, 0, dt); sc.hero.g.position.set(s.x, groundY(s.x, s.z), s.z); sc.hero.g.rotation.y = sc.yaw; danceModel(s, sc.t); }
  G.lootT = sc.t >= sc.dur ? 0.0001 : 999;
  if (sc.t >= sc.dur) endShowcase();
};
{
  const sy = syncEnt;
  syncEnt = function (e, dt) {
    const sc = G.showcase;
    if (sc && sc.form && e.team === 'p' && !e.dead) {
      const s = sc.list.find((q) => q.e === e);
      if (s) { e.pos.x = s.x; e.pos.z = s.z; e.kb.set(0, 0, 0); e.mv = 0; e.yaw = sc.yaw; e.ai && (e.ai.tgt = null); }
      else if (e._showSpot) { e.pos.x = e._showSpot[0]; e.pos.z = e._showSpot[1]; e.kb.set(0, 0, 0); e.mv = 0; e.yaw = sc.yaw; }
      // run the base sync without the old camera-turning dance, then dance once
      const keep = G.showcase; G.showcase = null; try { sy(e, dt); } finally { G.showcase = keep; }
      e.mesh.rotation.y = sc.yaw;
      if (s) danceModel(s, sc.t);
      return;
    }
    if (!sc && e._showSpot) e._showSpot = null;
    return sy(e, dt);
  };
  const uc = updateCamera;
  updateCamera = function (dt) {
    uc(dt);
    const sc = G.showcase; if (!sc || !sc.form) return;
    // a slow sweep across the front of the line-up, never behind it
    const n = sc.list.length, k = Math.min(1, sc.t / 0.9), sweep = Math.sin(sc.t * 0.55) * 0.55, a = sc.yaw + sweep;
    const dist = 6.5 + n * 0.75, fx = -Math.sin(a), fz = -Math.cos(a), c = G.camera, gy = groundY(sc.cx, sc.cz);
    const tx = sc.cx + fx * dist, tz = sc.cz + fz * dist, ty = gy + 2.4 + Math.sin(sc.t * 0.4) * 0.4;
    c.position.set(lerp(c.position.x, tx, k), lerp(c.position.y, Math.max(ty, groundY(tx, tz) + 1.2), k), lerp(c.position.z, tz, k));
    if (c.lookAt) c.lookAt(sc.cx, gy + 1.35, sc.cz);
  };
}
// =============================== factions: contracts, the war front, the Marshal's banner ===============================
function fx2() { const e = ext(); e.fpow = e.fpow || {}; e.fcon = e.fcon || null; e.marshal = e.marshal || {}; e.fwins = e.fwins || {}; for (const f of FACTIONS) if (e.fpow[f.id] === undefined) e.fpow[f.id] = 50; return e; }
const FCON_KINDS = ['cull', 'rival', 'war', 'outlaw', 'tithe'];
function newContract(fid) {
  const r = new RNG((Math.random() * 1e9) | 0), F = FAC[fid], lv = G.P.ch.level, k = r.pick(FCON_KINDS), rival = r.pick(F.rivals);
  const pay = Math.round(60 + lv * 14);
  if (k === 'cull') { const f = r.pick(G.chapterInfo.fams), n = 12 + r.int(0, 8); return { fid, k, n, prog: 0, fam: f.name, t: 'Cull ' + n + ' ' + f.plural + ' threatening our roads', gold: pay, rep: 8 }; }
  if (k === 'rival') { const n = 6 + r.int(0, 4); return { fid, k, n, prog: 0, rival, t: 'Cut down ' + n + ' soldiers of ' + FAC[rival].n, gold: Math.round(pay * 1.3), rep: 10 }; }
  if (k === 'war') return { fid, k, n: 1, prog: 0, t: 'Win a war battle at our side (look for “War” on the road)', gold: Math.round(pay * 1.5), rep: 12 };
  if (k === 'outlaw') { const nm = genName(r, r.pick(RACES).style).split(' ')[0] + ' ' + r.pick(list('the Butcher,Red-Hand,the Smiling,Ninefingers,the Widowmaker,Black Dog,the Fox,Gallows-Jack')); return { fid, k, n: 1, prog: 0, rival, outlaw: nm, t: 'Hunt the outlaw ' + nm + ' — they will find you on the road', gold: Math.round(pay * 1.8), rep: 12, wait: 25 + r.int(0, 50) }; }
  const g = Math.round(100 + lv * 12); return { fid, k: 'tithe', n: g, prog: 0, t: 'Pay a war tithe of ' + g + ' gold', gold: 0, rep: 9 };
}
function contractDone(c) {
  const e = fx2(), F = FAC[c.fid];
  G.gold += c.gold; helpFaction(c.fid, c.rep); e.fcon = null; e.fdone = (e.fdone || 0) + 1;
  banner('Contract fulfilled', F.n + (c.gold ? ' pays ' + c.gold + ' gold.' : ' remembers your coin.'), 3600); sfx('level'); saveGame();
}
function contractBump(kind, fam, famId) {
  const c = fx2().fcon; if (!c || c.k !== kind || c.prog >= c.n) return;
  if (kind === 'cull' && !(fam === c.fam || (fam && fam.endsWith(' ' + c.fam)))) return;
  if (kind === 'rival' && famId !== 'fh:' + c.rival) return;
  c.prog++; if (c.prog >= c.n) toast('Contract complete — return to any envoy of ' + FAC[c.fid].short + '.');
}
// the war front: each faction's power swings with what you do
{
  const hf = helpFaction;
  helpFaction = function (fid, v) {
    hf(fid, v); const e = fx2();
    e.fpow[fid] = clamp(e.fpow[fid] + v * 0.6, 0, 100);
    for (const r of FAC[fid].rivals) e.fpow[r] = clamp(e.fpow[r] - v * 0.35, 0, 100);
    if (e.fpow[fid] >= 100) {
      e.fpow[fid] = 60; for (const r of FAC[fid].rivals) e.fpow[r] = Math.max(15, e.fpow[r] - 15); e.fwins[fid] = (e.fwins[fid] || 0) + 1;
      const mine = e.fac === fid, g = mine ? 300 + G.P.ch.level * 30 : 0; G.gold += g;
      banner(FAC[fid].n + ' wins the season', mine ? 'Your banner rules the land for now. Spoils: ' + g + ' gold.' : 'Their banners fly over every road.', 5200);
    }
  };
}
function powBar(v, col) { return '<span style="display:inline-block;width:90px;height:7px;background:#2a2622;border-radius:4px;vertical-align:middle;margin:0 6px"><span style="display:block;height:7px;border-radius:4px;width:' + Math.round(v) + '%;background:' + col + '"></span></span>'; }
{
  const fh = factionsHtml;
  factionsHtml = function () {
    const e = fx2(); let h = fh();
    h += '<h3 style="margin:14px 0 6px">The war front</h3>';
    FACTIONS.forEach((f) => { h += '<div class="hint"><b style="color:' + f.col + '">' + esc(f.short) + '</b>' + powBar(e.fpow[f.id], f.col) + Math.round(e.fpow[f.id]) + (e.fwins[f.id] ? ' • seasons won ' + e.fwins[f.id] : '') + (e.marshal[f.id] ? ' • you carry their Marshal’s banner' : '') + '</div>'; });
    if (e.fcon) h += '<p class="hint">Contract for ' + esc(FAC[e.fcon.fid].short) + ': ' + esc(e.fcon.t) + (e.fcon.k !== 'tithe' ? ' (' + Math.min(e.fcon.prog, e.fcon.n) + '/' + e.fcon.n + ')' : '') + '</p>';
    return h;
  };
  const mm = memberMenu;
  memberMenu = function (npc, opts) {
    mm(npc, opts); const d = npc.data; if (!d.fid) return;
    const e = fx2(), c = e.fcon;
    if (c && c.fid === d.fid) {
      if (c.k === 'tithe') opts.push(['Pay the war tithe (' + c.n + 'g)', 'fctithe']);
      else if (c.prog >= c.n) opts.push(['Report: ' + c.t, 'fcdone']);
      else opts.push(['Your contract: ' + c.t + ' (' + c.prog + '/' + c.n + ')', 'fcinfo']);
      opts.push(['Abandon the contract', 'fcdrop']);
    } else if (!c && facRep(d.fid) > -10) opts.push(['Ask for a contract', 'fcnew']);
    if (e.fac === d.fid && facRep(d.fid) >= 85 && !e.marshal[d.fid]) opts.push(['Petition for the Marshal’s banner', 'fmarshal']);
  };
  const mc = memberClick;
  memberClick = function (a, npc) {
    const d = npc.data; if (!d.fid) return false;
    const e = fx2(), F = FAC[d.fid], back = [['Back', 'back'], ['Leave', 'leave']];
    if (a === 'fcnew') { e.fcon = newContract(d.fid); saveGame(); dlgText('“' + e.fcon.t + '. ' + (e.fcon.gold ? 'There is ' + e.fcon.gold + ' gold in it.' : 'The ' + F.short + ' will remember.') + '”', back); return true; }
    if (a === 'fcinfo') { dlgText('“' + e.fcon.t + '. ' + e.fcon.prog + ' of ' + e.fcon.n + ' so far.”', back); return true; }
    if (a === 'fcdrop') { e.fcon = null; addRep(d.fid, -3, true); dlgText('“Pity. We will find someone with a stronger stomach.”', back); return true; }
    if (a === 'fcdone') { const c = e.fcon; contractDone(c); dlgText('“Good work. ' + (c.gold ? 'Your ' + c.gold + ' gold.' : '') + ' Come back when you want more.”', back); return true; }
    if (a === 'fctithe') { const c = e.fcon; if (G.gold < c.n) { dlgText('“That is not ' + c.n + ' gold.”', back); return true; } G.gold -= c.n; contractDone(c); dlgText('“Every coin is a spear on the wall. Thank you.”', back); return true; }
    if (a === 'fmarshal') { e.marshal[d.fid] = true; saveGame(); sfx('level'); banner('Marshal of ' + F.n, 'Call the Banners: soldiers of ' + F.short + ' join you when you are outnumbered.', 5200); dlgText('“Take the banner. When the odds turn, raise it — our soldiers will come running.”', back); return true; }
    return mc(a, npc);
  };
}
// Call the Banners: sworn champions and marshals get help when outnumbered
{
  const ba = beginArena;
  beginArena = function (keep) {
    ba(keep);
    const e = fx2(), fid = e.fac, pack = G.encPack;
    if (!fid || !pack || pack.enc === 'colo' || pack.enc === 'war' || keep === true) return;
    const n = e.marshal[fid] ? 2 : facTier(fid) >= 2 ? 1 : 0;
    if (!n) return;
    G.banners = { fid, n, used: false };
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    const b = G.banners; if (!b || b.used || G.state !== 'combat' || G.cut) return;
    const foes = G.enemies.filter((x) => !x.dead).length, mine = 1 + G.allies.filter((a) => !a.dead && !a.down).length;
    if (foes >= 5 && foes >= mine + 2) {
      b.used = true; const P = G.P;
      for (let i = 0; i < b.n; i++) {
        const ch = soldierChar(b.fid, 70 + i, P.ch.level, 'ban' + Math.floor(G.time)), a = makeAlly(ch);
        G.combatGroup.remove(a.mesh); a.m = buildHumanoid(facLook(ch, false)); a.mesh = a.m.g; a.temp = true;
        a.pos.set(P.pos.x + (i ? 2.5 : -2.5), 0, P.pos.z + 2.5); G.allies.push(a); G.combatGroup.add(a.mesh); if (a.bar) G.combatGroup.add(a.bar);
      }
      banner('The banners answer', FAC[b.fid].n + ' sends ' + b.n + ' soldier' + (b.n > 1 ? 's' : ''), 2600); sfx('level');
    }
  };
  const la = leaveArena;
  leaveArena = function () { G.banners = null; la(); };
}
// ================================ bounties: notorious hunters, outlaw hunts ================================
{
  const bw = buildSpecialWaves;
  buildSpecialWaves = function (pack) {
    if (pack.enc === 'outlaw') {
      const lv = pack.level, l = [], fid = pack.fid, r = new RNG(hashStr(pack.id));
      const boss = soldierChar(fid, 90, lv + 2, 'out' + pack.id); boss.name = pack.outlaw; boss.dark = true;
      l.push({ hero: boss, level: lv + 2, boss: true, named: pack.outlaw, k: 0 });
      for (let i = 0; i < 4; i++) l.push({ hero: soldierChar(fid, 91 + i, lv, 'oc' + pack.id), level: lv, elite: i === 0, k: i + 1, aff: i === 0 ? r.pick(AFFIX) : null });
      return [l];
    }
    const w = bw(pack);
    if (pack.enc === 'bounty' && w[0]) {
      const b = ext().bounty[pack.fid] || 0, lv = pack.level;
      if (b > 1500) { const h = soldierChar(pack.fid, 80, lv + 3, 'mh' + pack.id); h.dark = true; w[0].push({ hero: h, level: lv + 3, elite: true, named: 'Manhunter ' + h.name.split(' ').pop(), k: 20, aff: 'brutal' }); }
      if (b > 4000) { const h = soldierChar(pack.fid, 81, lv + 5, 'lh' + pack.id); h.dark = true; w[0].push({ hero: h, level: lv + 5, boss: true, named: 'the Legendary Hunter ' + h.name.split(' ').pop(), k: 21 }); }
    }
    return w;
  };
  const sb = specialBanner;
  specialBanner = function (pack) {
    if (pack.enc === 'outlaw') return ['Wanted: ' + pack.outlaw, 'The outlaw and their crew ride out of the trees.'];
    if (pack.enc === 'bounty') { const b = ext().bounty[pack.fid] || 0; if (b > 4000) return ['A legend comes for you', 'The finest hunter of ' + FAC[pack.fid].n + ' has taken your contract.']; if (b > 1500) return ['Manhunters', FAC[pack.fid].n + ' has sent professionals.']; }
    return sb(pack);
  };
  const sd = onSpecialDefeated;
  onSpecialDefeated = function (pack) {
    if (pack.enc === 'outlaw') { const c = fx2().fcon; if (c && c.k === 'outlaw') c.prog = 1; toast('The outlaw is dead. Return to the envoy for your reward.'); cqBump('special', 1); return; }
    const b = pack.enc === 'bounty' ? ext().bounty[pack.fid] || 0 : 0;
    sd(pack);
    if (pack.enc === 'war') { const s = warSides(pack); const c = fx2().fcon; if (c && c.k === 'war' && c.fid === s[0]) { c.prog = 1; toast('Contract complete — return to an envoy of ' + FAC[c.fid].short + '.'); } }
    if (pack.enc === 'bounty' && b > 1500) { const rng = new RNG(Date.now() & 0xfffffff), it = genItem(rng, pack.level + 2, randSlot(rng), b > 4000 ? 6 : 5, G.P.ch.cls); giveItem(it, true); toast('The hunter’s own gear: ' + it.name); }
    if (pack.enc === 'war' || pack.enc === 'dark' || pack.enc === 'colossus') cqBump('special', 1);
  };
  const tb = tickBounty;
  tickBounty = function (dt) {
    tb(dt);
    const c = fx2().fcon; if (!c || c.k !== 'outlaw' || c.prog >= c.n || G.state !== 'explore' || G.graceT > 0 || G.cut) return;
    c.wait = (c.wait || 30) - dt; if (c.wait > 0) return;
    const P = G.P; if (nearTown(P.pos.x, P.pos.z, 70)) { c.wait = 15; return; }
    c.wait = 999;
    startEncounter({ id: 'ol:' + c.outlaw + ':' + Math.floor(G.time), enc: 'outlaw', fid: c.rival, outlaw: c.outlaw, level: P.ch.level + 1, x: P.pos.x, z: P.pos.z, comp: [0], fam: G.chapterInfo.fams[0], nw: 1 });
  };
  const kl = kill;
  kill = function (e, src) {
    const was = e.dead; kl(e, src);
    if (!was && e.dead && e.team !== 'p' && e.fam) { contractBump('cull', e.fam.name); contractBump('rival', null, e.fam.id); }
  };
}
// ================================ coliseum: glory, fame, wagers, the endless gauntlet ================================
COLO.push({ n: 'Endless Gauntlet', waves: 60, fee: 250, lv: 3, gold: 0, mul: 2, sz: [2, 4], endless: true });
COLO_SKILLS.push({ shape: 'renew', el: 'radiant', name: 'Second Wind of the Sand', power: 1.6, mods: ['wide'] });
const FAME = [[0, 'Unknown'], [6, 'Bloodied'], [20, 'Crowd Favourite'], [45, 'Hero of the Sand'], [90, 'Living Legend']];
const MUTS = {
  blood: { n: 'Blood Sand', d: 'no healing between rounds', mul: 1.6 },
  titans: { n: 'Titans', d: 'every fighter is bigger and tougher', mul: 1.5 },
  glass: { n: 'Glass Blades', d: 'everyone hits twice as hard', mul: 1.4 },
  swarm: { n: 'The Swarm', d: 'two extra fighters every round', mul: 1.5 },
};
function crec() { const r = coloRec(); r.glory = r.glory || 0; r.rounds = r.rounds || 0; r.tonic = r.tonic || 0; r.endBest = r.endBest || 0; while (r.best.length < COLO.length) { r.best.push(0); r.won.push(false); } return r; }
function fameOf(r) { let t = FAME[0][1]; for (const [n, nm] of FAME) if (r.rounds >= n) t = nm; return t; }
function todaysMut() { const k = Object.keys(MUTS); return k[(Math.floor(Date.now() / 86400000) + (G.chapter || 1) * 3) % k.length]; }
{
  const cm = coloMenu;
  coloMenu = function (npc, opts) {
    if (npc.data.role !== 'arenamaster') return;
    const r = crec(), n0 = opts.length; cm(npc, opts);
    // the gauntlet only after the Ultimate bracket; wagers on any open bracket
    for (let i = opts.length - 1; i >= n0; i--) if (opts[i][1] === 'colo:3' && !r.won[2]) opts.splice(i, 1);
    const m = MUTS[todaysMut()];
    opts.push(['Wager on today’s rule — ' + m.n + ': ' + m.d + ' (prize ×' + m.mul + ')', 'colomut']);
    opts.push(['Spend glory (' + r.glory + ')', 'coloshop']);
    opts.push(['Your record — ' + fameOf(r) + ', ' + r.rounds + ' rounds won' + (r.endBest ? ', gauntlet best ' + r.endBest : ''), 'colorec']);
  };
  const cc = coloClick;
  coloClick = function (a, npc) {
    if (npc.data.role !== 'arenamaster') return false;
    const r = crec(), back = [['Back', 'back'], ['Leave', 'leave']];
    if (a === 'colomut') { const o = []; COLO.forEach((B, i) => { if ((i === 0 || r.won[i - 1]) && !(B.endless && !r.won[2])) o.push([B.n + ' under ' + MUTS[todaysMut()].n + ' — ' + B.fee + 'g', 'colom:' + i]); }); dlgText('“The crowd loves a wager. Today’s rule: ' + MUTS[todaysMut()].d + '. Survive it and the prize grows.”', o.concat(back)); return true; }
    if (a.indexOf('colom:') === 0) { const i = +a.slice(6); if (G.gold < COLO[i].fee) { dlgText('“No coin, no wager.”', back); return true; } G.coloMut = todaysMut(); coloStart(i); return true; }
    if (a === 'colorec') { dlgText('Fame: ' + fameOf(r) + '. Rounds won: ' + r.rounds + '. Glory: ' + r.glory + '. Brackets won: ' + COLO.filter((B, i) => r.won[i]).map((B) => B.n).join(', ') + (r.endBest ? '. Longest gauntlet: ' + r.endBest + ' rounds' : '') + '.\n\nFame raises every coliseum purse by ' + Math.round(fameMul(r) * 100 - 100) + '%.', back); return true; }
    if (a === 'coloshop') {
      dlgText('“Glory buys what gold cannot. Every round you win earns some.”', [['Three arena draughts — 3 glory', 'cg:pot'], ['A champion’s piece of armour — 10 glory', 'cg:arm'], ['Gladiator’s tonic: +2% damage for good (' + r.tonic + '/5) — 15 glory', 'cg:ton'], ['A crowd-favourite weapon — 18 glory', 'cg:wpn']].concat(back)); return true;
    }
    if (a.indexOf('cg:') === 0) {
      const k = a.slice(3), cost = { pot: 3, arm: 10, ton: 15, wpn: 18 }[k], ch = G.P.ch, rng = new RNG(Date.now() & 0xfffffff);
      if (r.glory < cost || (k === 'ton' && r.tonic >= 5)) { dlgText(r.tonic >= 5 && k === 'ton' ? '“Any more and your heart will burst.”' : '“Not enough glory. Win more rounds.”', back); return true; }
      r.glory -= cost;
      if (k === 'pot') G.potions += 3; else if (k === 'ton') { r.tonic++; refreshPlayer(true); }
      else { const it = genItem(rng, ch.level + 2, k === 'wpn' ? 'weapon' : randSlot(rng) === 'weapon' ? 'torso' : randSlot(rng), 5, ch.cls); it.name = (k === 'wpn' ? 'Crowd’s ' : 'Champion’s ') + it.name.split(' ').slice(-1)[0]; giveItem(it, true); toast('Bought ' + it.name); }
      sfx('pick'); saveGame(); return coloClick('coloshop', npc);
    }
    return cc(a, npc);
  };
}
function fameMul(r) { return 1 + Math.min(0.5, r.rounds * 0.005); }
{
  const cs = coloStart;
  coloStart = function (bi) { crec(); const mut = G.coloMut; G.coloMut = null; const ok = cs(bi); if (ok && G.encPack) G.encPack.mut = mut || null; return ok; };
  const cw = coloWaves;
  coloWaves = function (pack) {
    const w = cw(pack), B = COLO[pack.colo];
    if (B.endless) w.forEach((l, i) => l.forEach((x) => { x.level += Math.floor(i * 0.5); }));
    return w;
  };
  const sw = spawnWave;
  spawnWave = function () {
    const pack = G.encPack, colo = pack && pack.enc === 'colo';
    if (colo && G.waveI > 0) { const r = crec(); r.rounds++; r.glory += 1 + pack.colo + (pack.mut ? 1 : 0); }
    const keep = colo && pack.mut === 'blood' ? [G.P].concat(G.allies).map((f) => [f, f.hp, f.down]) : null;
    if (colo && pack.mut === 'swarm' && G.waves[G.waveI]) { const l = G.waves[G.waveI]; if (!l._sw) { l._sw = true; const src = l.filter((x) => !x.boss).slice(0, 2); for (const s of src) l.push(Object.assign({}, s, { k: (s.k || 0) + 50, elite: false })); } }
    const n0 = G.enemies.length;
    sw();
    if (keep) for (const [f, hp, dn] of keep) { if (!f.dead && !dn) f.hp = Math.min(f.hp, hp); }
    if (colo && pack.mut === 'titans') for (let i = n0; i < G.enemies.length; i++) { const e = G.enemies[i]; if (e._ti) continue; e._ti = true; e.maxHp *= 1.5; e.hp = e.maxHp; e.mesh.scale.multiplyScalar(1.3); e.h *= 1.3; e.r *= 1.2; }
  };
  const h = hurt;
  hurt = function (t, dmg, src, o) { const p = G.encPack; if (p && p.enc === 'colo' && p.mut === 'glass' && G.inArena) dmg *= 2; return h(t, dmg, src, o); };
  const cwn = coloWon;
  coloWon = function (pack) {
    const g0 = G.gold, r = crec(); cwn(pack);
    const mul = (pack.mut ? MUTS[pack.mut].mul : 1) * fameMul(r), extra = Math.round((G.gold - g0) * (mul - 1));
    if (extra > 0) { G.gold += extra; toast('Wager and fame: +' + extra + ' gold'); }
    r.glory += 3 + pack.colo * 2; cqBump('colo', 1);
  };
  const df = defeat;
  defeat = function () {
    const p = G.encPack;
    if (p && p.enc === 'colo' && COLO[p.colo].endless) {
      const r = crec(), n = Math.max(0, G.waveI - 1), lv = G.P.ch.level, g = Math.round(n * (40 + lv * 6) * (p.mut ? MUTS[p.mut].mul : 1) * fameMul(r));
      const best = n > r.endBest; r.endBest = Math.max(r.endBest, n);
      df(); G.gold += g; r.glory += Math.floor(n / 2);
      try { $('gotx').textContent = 'The gauntlet ends after ' + n + ' rounds' + (best ? ' — a new record!' : '.') + ' The crowd throws ' + g + ' gold and you keep it all.'; } catch (e) {}
      if (n >= 15) cqBump('colo', 1);
      return;
    }
    return df();
  };
  const ds = deriveStats;
  deriveStats = function (ch) { const d = ds(ch); if (G.P && ch === G.P.ch && G.ext && G.ext.colo && G.ext.colo.tonic) d.atk *= 1 + G.ext.colo.tonic * 0.02; return d; };
}
// ================================ companion oaths: five steps, legends ================================
CQ_TITLE.push('The Reckoning', 'Legend');
const CQ_MAX = 5;
{
  const cs = cqSpec;
  cqSpec = function (ch, step) {
    if (step < 3) return cs(ch, step);
    const r = new RNG((ch.comp ? ch.comp.seed : ch.name) + '|cq|' + step);
    if (step === 3) return r.chance(0.5) ? { k: 'special', n: 2, t: 'Win two great battles — a war, the dark heroes, a colossus, or an outlaw hunt' } : { k: 'colo', n: 1, t: 'Win a Coliseum bracket together' };
    return r.chance(0.5) ? { k: 'elite', n: 12, t: 'Bring down twelve elite or named foes' } : { k: 'dungeon', n: 2, t: 'Clear two dungeons to their last chamber' };
  };
}
const CQ_STORY = {
  stoic: ['I was a soldier once, in a war nobody remembers. I want to finish what my company started.', 'I never told you how my company died. I am ready to bury them properly now.'],
  cheerful: ['I promised my little brother I would come back a hero. Help me not be a liar?', 'Everyone back home thinks I am a joke. Let us give them a legend instead.'],
  grim: ['The one who burned my village still walks. I see their banner in my sleep.', 'After this, I do not know who I will be. Maybe someone better.'],
  scholar: ['My mentor died chasing an answer. I think I finally know the question.', 'If I write this down right, people will remember us for a thousand years.'],
  proud: ['My family cast me out. When they hear of this, they will beg me back. I will not go.', 'I want my name carved somewhere it cannot be scratched off.'],
  wry: ['I owe a lot of people a lot of money. Glory pays debts, right? Right?', 'Fine. I will say it once. You are the best friend I have ever had. Now let us go kill something.'],
  devout: ['My god has been silent for years. Maybe they are waiting for me to earn it.', 'I heard it, last night. The voice. It said your name, not mine.'],
  feral: ['The pack that raised me was hunted down. I will hunt the hunters.', 'You are pack now. Pack is forever.'],
};
{
  const ds = deriveStats;
  deriveStats = function (ch) {
    const d = ds(ch);
    if (ch && ch.comp && G.ext && G.ext.cmp && G.ext.cmp[ch.comp.id] && (G.ext.cmp[ch.comp.id].done || []).length >= 5) { d.atk *= 1.1; d.maxHp = Math.round(d.maxHp * 1.12); d.crit = (d.crit || 0) + 0.05; }
    else if (G.P && ch === G.P.ch && G.ext && G.ext.cmp) { let n = 0; for (const k in G.ext.cmp) if ((G.ext.cmp[k].done || []).length >= 5) n++; if (n) d.atk *= 1 + n * 0.04; }
    return d;
  };
  const cc = campfireClick;
  campfireClick = function (a) {
    const [k, v] = String(a).split(':'), c = G.party[+v];
    if (k === 'cq' && c) {
      const d = cdata(c), s = cqActive(c), per = (c.comp && c.comp.persona) || 'stoic';
      if (s && d.prog >= s.n && d.done.length === 4) { // the last oath: a legend
        d.done.push(4); d.prog = 0; d.bond = 10; refreshPlayer(true); saveGame(); sfx('level');
        banner(c.name + ' becomes a Legend', 'They fight harder, strike truer, and the whole party with them.', 4600);
        return compMenu(+v, '“' + (CQ_STORY[per] || CQ_STORY.stoic)[1] + '”');
      }
      if (!s && d.done.length >= 3 && d.done.length < CQ_MAX) {
        d.cq = d.done.length + 1; d.prog = 0; const ns = cqActive(c); saveGame();
        return compMenu(+v, '“' + (CQ_STORY[per] || CQ_STORY.stoic)[d.done.length - 3] + '”\n\nOath — ' + CQ_TITLE[d.done.length] + ': ' + ns.t + '.');
      }
    }
    return cc(a);
  };
}

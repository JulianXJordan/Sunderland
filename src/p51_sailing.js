// ---------- sailing: buy a ship from a shipwright, sail in third person, fight pirates and sea monsters ----------
const SHIP_BASE = 300;
function shipState() { const e = ext(); e.ship = e.ship === undefined ? null : e.ship; e.shipPrice = e.shipPrice || {}; e.crew = e.crew || 0; return e; }
function shipPrice(tkey) { return shipState().shipPrice[tkey] || SHIP_BASE; }
// ----- the shipwright -----
{
  const sm = shopMenu;
  shopMenu = function (npc, opts) {
    sm(npc, opts); if (npc.data.role !== 'shipwright') return;
    const S = shipState(), tk = npc.data.loc.tkey, own = S.ship;
    if (own && own.at === tk) opts.push(['Board your ship and set sail', 'swsail']);
    else if (own) opts.push(['Send for your ship from ' + own.atName + ' — 60g', 'swfetch']);
    else opts.push(['Buy a ship — ' + shipPrice(tk) + ' gold', 'swbuy']);
    if (S.crew < 2) opts.push(['Hire a deckhand to fight at sea — 150g (' + S.crew + '/2)', 'swcrew']);
    opts.push(['Ask about the sea', 'swtalk']);
  };
  const sc = shopClick;
  shopClick = function (a, npc) {
    if (npc.data.role !== 'shipwright' || a.indexOf('sw') !== 0) return sc(a, npc);
    const S = shipState(), tk = npc.data.loc.tkey, back = [['Back', 'back'], ['Leave', 'leave']];
    if (a === 'swbuy') { const p = shipPrice(tk); if (G.gold < p) { dlgText('“' + p + ' gold. Ships are not cheap' + (S.shipPrice[tk] ? ', and you sank the last one I sold you' : '') + '.”', back); return true; } G.gold -= p; S.ship = { at: tk, atName: npc.data.loc.name, from: tk }; refreshDocks(); saveGame(); sfx('level'); dlgText('“She is yours. Treat her better than the sea will.”', [['Set sail now', 'swsail']].concat(back)); return true; }
    if (a === 'swfetch') { if (G.gold < 60) { dlgText('“Sixty for the crew who sail her here.”', back); return true; } G.gold -= 60; S.ship.at = tk; S.ship.atName = npc.data.loc.name; refreshDocks(); saveGame(); dlgText('Your ship rounds the headland an hour later and ties up at the pier.', [['Set sail', 'swsail']].concat(back)); return true; }
    if (a === 'swcrew') { if (G.gold < 150) { dlgText('“Sailors want paying up front.”', back); return true; } G.gold -= 150; S.crew++; saveGame(); dlgText('A weathered deckhand signs on. They will fight beside you whenever you are boarded at sea.', back); return true; }
    if (a === 'swtalk') { dlgText('“Pirates fly black sails out there — they will run you down and board you. Islands have caves full of old treasure. And there are things in the deep bigger than any ship. If you meet one, man the cannons and harpoons — a sword will not reach it.”', back); return true; }
    if (a === 'swsail') { closeDialog(); startSail(tk); return true; }
    return sc(a, npc);
  };
}
// ----- sailing -----
function startSail(tkey) {
  const t = townByKey(tkey) || nearestTown(G.P.pos.x, G.P.pos.z), d = dockInfo(t); if (!d) return;
  const S = shipState(); if (!S.ship) return;
  fade(true);
  setTimeout(() => {
    const yaw = Math.atan2(-(d.sx - t.x), -(d.sz - t.z)) + Math.PI; // pointed out to sea
    const g = shipModel({ L: 16, W: 6, sail: '#e8dcc0', flag: '#2a5a8a', lantern: '#ffcf7a' }); G.world.add(g);
    const crew = [];
    const addCrew = (ch, x, z) => { try { const m = buildHumanoid(heroOpts(ch)); m.g.position.set(x, 1.3, z); g.add(m.g); crew.push(m); } catch (e) {} };
    addCrew(G.P.ch, 0, 4.5); G.party.forEach((c, i) => addCrew(c, (i % 2 ? 1.6 : -1.6), 1 - Math.floor(i / 2) * 2.4));
    G.sail = { x: d.sx, z: d.sz, yaw: Math.atan2(-(d.sx - d.x1), -(d.sz - d.z1)) + 0, v: 0, g, crew, home: tkey, foeT: 25 };
    G.sail.yaw = Math.atan2(d.sx - d.x1, d.sz - d.z1) + Math.PI;
    S.ship.at = null; refreshDocks();
    if (G.vm) G.vm.visible = false; if (G.P.riding) ride(false);
    for (const f of G.followers || []) if (f.m) f.m.g.visible = false;
    G.P.pos.set(d.sx, WL, d.sz); G.graceT = 3; fade(false);
    banner('Set sail', 'W/S to sail, A/D to steer. Dock at any harbour; land on islands and sea landmarks.', 4200); sfx('level');
  }, 520);
}
function endSail(t, d) {
  const s = G.sail; if (!s) return;
  G.world.remove(s.g); for (const f of G.seaFoes || []) G.world.remove(f.g); G.seaFoes = [];
  G.sail = null; if (G.vm) G.vm.visible = true; for (const f of G.followers || []) if (f.m) f.m.g.visible = true;
  if (t && d) { const S = shipState(); S.ship = { at: t.key, atName: t.name, from: S.ship ? S.ship.from : t.key }; G.P.pos.set(d.x0, 0, d.z0); G.P.pos.y = heightAt(d.x0, d.z0); G.P.yaw = Math.atan2(-(t.x - d.x0), -(t.z - d.z0)); refreshDocks(); syncFollowers(true); saveGame(); banner(t.name, 'You tie up at the pier.', 2400); }
}
function steerShip(dt) {
  const s = G.sail, K = G.keys, J = G.joy;
  let thr = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), turn = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0);
  if (J) { thr += J.y; turn += J.x; }
  thr = clamp(thr, -1, 1); turn = clamp(turn, -1, 1);
  const top = typeof seaTop === 'function' ? seaTop(s, K.ShiftLeft || s.full) : K.ShiftLeft ? 20 : 15;
  s.v += thr * 9 * dt; s.v = clamp(s.v, -3, top); if (!thr) s.v *= 1 - dt * 0.35;
  s.yaw -= turn * dt * (0.35 + Math.min(1, Math.abs(s.v) / 10) * 0.6);
  const [fx, fz] = fwdOf(s.yaw), nx = s.x + fx * s.v * dt, nz = s.z + fz * s.v * dt;
  if (heightAt(nx, nz) < WL - 1.3 && heightAt(nx + fx * 6, nz + fz * 6) < WL - 0.8) { s.x = nx; s.z = nz; }
  else { if (Math.abs(s.v) > 4) { G.shake = Math.max(G.shake || 0, 0.15); sfx('block'); } s.v = 0; }
  for (const c of LMCOL) { const dx = s.x - c.x, dz = s.z - c.z, rr = c.r + 4, d2 = dx * dx + dz * dz; if (d2 < rr * rr && d2 > 1e-6) { const dd = Math.sqrt(d2); s.x = c.x + (dx / dd) * rr; s.z = c.z + (dz / dd) * rr; s.v *= 0.5; } }
  // whirlpools drag at anything that sails too close
  try { const f = seaFeat(Math.floor(s.x / LM_CELL), Math.floor(s.z / LM_CELL)); if (f && f.kind === 'whirl') { const dx = f.x - s.x, dz = f.z - s.z, dd = Math.hypot(dx, dz), R = (f.r || 30) * 3; if (dd < R && dd > 1) { const pull = (1 - dd / R) * 6 * dt; s.x += (dx / dd) * pull + (-dz / dd) * pull * 0.8; s.z += (dz / dd) * pull + (dx / dd) * pull * 0.8; s.yaw += dt * 0.25 * (1 - dd / R); if (!s.whirlT || G.time - s.whirlT > 12) { s.whirlT = G.time; toast('The whirlpool drags at the hull!'); } } } } catch (e) {}
  const P = G.P; P.pos.set(s.x, WL, s.z); P.yaw = s.yaw; P.mv = 0;
  if (typeof seaPose === 'function') seaPose(s, turn, dt); else { s.g.position.set(s.x, WL - 0.2 + Math.sin(G.time * 1.3) * 0.18, s.z); s.g.rotation.set(Math.sin(G.time * 0.9) * 0.025, s.yaw, Math.sin(G.time * 1.1) * 0.045 - turn * 0.04 * Math.min(1, Math.abs(s.v) / 8)); }
  for (let i = 0; i < s.crew.length; i++) try { animateModel(s.crew[i], G.time + i, 0, dt); } catch (e) {}
  if (false && Math.abs(s.v) > 6 && (G.time * 3 | 0) !== ((G.time - dt) * 3 | 0)) fxSprite({ x: s.x - fx * 8, y: WL + 0.3, z: s.z - fz * 8 }, EL_TILE.tide, 0xd8f0f8, 2.2, 0.8);
}
{
  const up = updatePlayer;
  updatePlayer = function (dt) {
    if (G.sail && G.state === 'explore') { updateBuffs(G.P, dt); steerShip(dt); tickSeaFoes(dt); return; }
    return up(dt);
  };
  const uc = updateCamera;
  updateCamera = function (dt) {
    uc(dt); const s = G.sail; if (!s || G.state !== 'explore' || G.cut) return;
    const [fx, fz] = fwdOf(s.yaw), c = G.camera, tx = s.x - fx * 24, tz = s.z - fz * 24, ty = WL + 11;
    s.camx = s.camx === undefined ? tx : lerp(s.camx, tx, Math.min(1, dt * 3)); s.camz = s.camz === undefined ? tz : lerp(s.camz, tz, Math.min(1, dt * 3));
    c.position.set(s.camx, Math.max(ty, heightAt(s.camx, s.camz) + 3), s.camz); if (c.lookAt) c.lookAt(s.x + fx * 8, WL + 2.5, s.z + fz * 8);
    if (G.water) { G.water.position.x = c.position.x; G.water.position.z = c.position.z; }
  };
  const uf = updateFollowers;
  updateFollowers = function (dt) { if (G.sail) { for (const f of G.followers || []) if (f.m) f.m.g.visible = false; return; } return uf(dt); };
  // docking: harbours count as places you can steer into
  const ln = lmNear;
  lmNear = function (P) {
    if (G.sail && G.state === 'explore') {
      const cx = Math.floor(P.pos.x / CELL), cz = Math.floor(P.pos.z / CELL);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const t = townInfo(cx + i, cz + j), d = t && dockInfo(t); if (d && Math.hypot(P.pos.x - d.x1, P.pos.z - d.z1) < 38) return { dock: true, t, d, name: t.name, key: 'dock:' + t.key }; }
      const l = ln(P); return l && (l.sea || l.lair || l.kingdom || l.R) ? l : null;
    }
    return ln(P);
  };
  const lp = lmPrompt;
  lmPrompt = function (lm) { if (lm.dock) return 'Dock at ' + lm.name; return lp(lm); };
  const mp = megaPack;
  megaPack = function (lm) { if (lm.dock) return { dockAction: true, lm }; return mp(lm); };
  const se = startEncounter;
  startEncounter = function (pack) {
    if (pack && pack.dockAction) { fade(true); setTimeout(() => { endSail(pack.lm.t, pack.lm.d); fade(false); }, 500); return; }
    if (G.sail && pack && !pack.mega && pack.enc !== 'sea' && pack.dockAction === undefined) return; // nothing on land can reach you out here
    return se(pack);
  };
  const ue = updateExplore;
  updateExplore = function (dt) {
    if (G.sail) { G.noEventsSail = true; }
    ue(dt);
    if (G.sail) { try { $('loc').textContent = 'The Open Sea'; } catch (e) {} }
  };
  const rs = respawn;
  respawn = function () { if (G.sail) { const S = shipState(); const t = townByKey(G.sail.home); endSail(); if (t) S.ship = { at: t.key, atName: t.name, from: S.ship ? S.ship.from : t.key }; } return rs(); };
}
// events stay ashore
{
  const se2 = startEvent;
  startEvent = function (k) { if (G.sail) return; return se2(k); };
}
// ----- things on the water -----
G.seaFoes = [];
const SEA_COL = { whale: ['The Pale Leviathan', '#d8d8d0'], octopus: ['The Abyssal Kraken', '#5a1a3a'], ghost: ['The Ghost Ship', '#2aff9a'] };
function seaFoeModel(kind) {
  if (kind === 'pirates') return shipModel({ L: 16, W: 6, hull: '#2a1e16', trim: '#5a1818', sail: '#1a1a1a', skull: true, flag: '#1a1a1a' });
  if (kind === 'ghost') return shipModel({ L: 18, W: 6.5, hull: '#1a3a2a', trim: '#2a5a4a', sail: '#9adac0', skull: true, ghost: true, flag: '#2aff9a', lantern: '#2aff9a' });
  const g = new THREE.Group();
  if (kind === 'whale') { g.add(mkMesh(GEO.sph2, 0xd8d8d0, 8, 3.2, 22, 0, 0.4, 0)); const t = mkMesh(GEO.box, 0xc8c8c0, 9, 0.4, 3, 0, 1.2, 12); g.add(t); g.userData.tail = t; }
  else { g.add(mkMesh(GEO.sph2, 0x5a1a3a, 7, 6, 7, 0, 1, 0)); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, tn = mkMesh(GEO.cone, 0x6a2a4a, 1.2, 9, 1.2, Math.cos(a) * 6, 3, Math.sin(a) * 6); tn.rotation.z = Math.cos(a) * 0.4; tn.rotation.x = -Math.sin(a) * 0.4; g.add(tn); } g.add(mkMesh(GEO.sph, 0xffffff, 1, 1, 0.6, 0, 2, -3.3, null, '#ffcf3a')); }
  return g;
}
function tickSeaFoes(dt) {
  const s = G.sail; if (!s) return;
  s.foeT -= dt;
  if (s.foeT <= 0 && G.seaFoes.length < 2 && G.graceT <= 0) {
    s.foeT = 40 + Math.random() * 45;
    const r = Math.random(), kind = r < 0.78 ? 'pirates' : r < 0.86 ? 'whale' : r < 0.93 ? 'octopus' : 'ghost';
    for (let k = 0; k < 12; k++) { const a = Math.random() * TAU, d = 210 + Math.random() * 60, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (heightAt(x, z) < WL - 3) { const g = seaFoeModel(kind); g.position.set(x, WL - 0.2, z); G.world.add(g); G.seaFoes.push({ kind, x, z, yaw: Math.random() * TAU, g, t: 0 }); if (kind !== 'pirates') toast(kind === 'ghost' ? 'A green light drifts over the water…' : 'Something huge breaks the surface in the distance.'); else toast('Black sails on the horizon.'); break; } }
  }
  for (let i = G.seaFoes.length - 1; i >= 0; i--) {
    const f = G.seaFoes[i], dx = s.x - f.x, dz = s.z - f.z, d = Math.hypot(dx, dz); f.t += dt;
    if (d > 420) { G.world.remove(f.g); G.seaFoes.splice(i, 1); continue; }
    const hunting = d < 170, want = hunting ? Math.atan2(-dx, -dz) : f.yaw + Math.sin(f.t * 0.2) * 0.02;
    f.yaw += angDiff(f.yaw, want) * Math.min(1, dt * 0.8);
    const [fx, fz] = fwdOf(f.yaw), sp = hunting ? (f.kind === 'pirates' ? 13 : 10) : 4, nx = f.x + fx * sp * dt, nz = f.z + fz * sp * dt;
    if (heightAt(nx, nz) < WL - 2.5) { f.x = nx; f.z = nz; } else f.yaw += 1.2;
    f.g.position.set(f.x, WL - 0.2 + (f.kind === 'whale' ? Math.sin(f.t * 0.6) * 1.4 - 1 : Math.sin(f.t * 1.2) * 0.2), f.z); f.g.rotation.y = f.yaw;
    if (f.g.userData.tail) f.g.userData.tail.rotation.x = Math.sin(f.t * 1.5) * 0.4;
    if (d < 24 && G.graceT <= 0 && !G.cut) { G.world.remove(f.g); G.seaFoes.splice(i, 1); seaBattle(f.kind); return; }
  }
}
function seaBattle(kind) {
  const P = G.P, lv = P.ch.level;
  const pack = { id: 'sea:' + kind + ':' + Math.floor(G.time), enc: 'sea', sea: kind, level: kind === 'pirates' ? lv + 1 : lv + 6, x: P.pos.x, z: P.pos.z, comp: [0], fam: G.chapterInfo.fams[0], fams: G.chapterInfo.fams, nw: 1 };
  startEncounter(pack);
}
// ----- pirates: a pseudo faction so they can wear colours -----
FAC.pirate = { id: 'pirate', n: 'the Black Tide', short: 'Pirates', col: '#2a2420', col2: '#a01818', rank: 'Corsair', rivals: [], el: 'tide' };
const PIRATE_N = list('Corsair,Buccaneer,Cutthroat,Deckhand,Powder Monkey,Bosun,Gunner,Sea Dog');
const PIRATE_EPI = list('the Red,Saltbeard,One-Eye,the Drowner,Black Marrow,Iron Teeth,the Grinning,Bilgewater');
function pirateCh(lv, tag, captain) {
  const r = new RNG(hashStr(tag)), race = r.pick(RACES), cls = r.pick(CLASSES.filter((c) => c.arch === 'martial' || c.arch === 'ranged' || c.arch === 'shadow'));
  const nm = genName(r, race.style).split(' ')[0];
  const ch = { name: captain ? 'Captain ' + nm + ' ' + r.pick(PIRATE_EPI) : r.pick(PIRATE_N) + ' ' + nm, race, cls, level: lv, xp: 0, weapon: null, fid: 'pirate', dark: !!captain };
  ch.kit = genKit(tag, race, cls); ch.wt = r.pick(wtypes(cls)); return ch;
}
const SEA_FAM = {
  fish: { id: 'sea_fish', name: 'Drowned Fishfolk', plural: 'Fishfolk', shape: 'humanoid', abil: 'charger', el: 'tide', col: '#2a6a6a', acc: '#9affd0', hp: 0.8, dmg: 0.9, spd: 4.4, sc: 1, seed: 701 },
  shark: { id: 'sea_shark', name: 'Deck Shark', plural: 'Sharks', shape: 'serpent', abil: 'charger', el: 'tide', col: '#5a6a72', acc: '#ffffff', hp: 0.9, dmg: 1.1, spd: 5, sc: 0.9, seed: 702 },
  octo: { id: 'sea_octo', name: 'Boarding Octopus', plural: 'Octopi', shape: 'kraken', abil: 'ranged', el: 'tide', col: '#8a2a4a', acc: '#ffcf3a', hp: 0.8, dmg: 0.9, spd: 3.4, sc: 0.55, seed: 703 },
  parrot: { id: 'sea_parrot', name: 'War Parrot', plural: 'Parrots', shape: 'avian', abil: 'ranged', el: 'storm', col: '#2aa84a', acc: '#ff3a2a', hp: 0.4, dmg: 0.6, spd: 6, sc: 0.5, seed: 704 },
};
{
  const bw = buildSpecialWaves;
  buildSpecialWaves = function (pack) {
    if (pack.enc !== 'sea') return bw(pack);
    const lv = pack.level, rng = new RNG(hashStr(pack.id)), k = pack.sea;
    if (k === 'pirates') {
      const n = rng.int(2, 3), waves = [];
      for (let w = 0; w < n; w++) {
        const l = [], sz = 4 + w + rng.int(0, 2);
        for (let i = 0; i < sz; i++) {
          const roll = rng.next();
          if (roll < 0.55) l.push({ hero: pirateCh(lv, pack.id + 'p' + w + i), level: lv, elite: i === 0 && w > 0, k: w * 20 + i, aff: i === 0 && w === n - 1 ? rng.pick(AFFIX.filter((a) => !/brutal/i.test(a.id || a.n || a))) || null : null });
          else if (roll < 0.7) l.push({ fam: SEA_FAM.fish, level: lv, k: w * 20 + i });
          else if (roll < 0.82) l.push({ fam: SEA_FAM.shark, level: lv, k: w * 20 + i });
          else if (roll < 0.92) l.push({ fam: SEA_FAM.parrot, level: lv, k: w * 20 + i });
          else l.push({ fam: SEA_FAM.octo, level: lv, k: w * 20 + i });
        }
        if (w === n - 1) l.unshift({ hero: pirateCh(lv + 3, pack.id + 'cap', true), level: lv + 3, boss: true, named: null, k: 99 });
        waves.push(l);
      }
      return waves;
    }
    const [nm, col] = SEA_COL[k], shape = k === 'whale' ? 'serpent' : k === 'octopus' ? 'kraken' : 'wisp';
    return [[{ fam: { id: 'sea_col', name: nm, plural: nm, shape, abil: 'none', el: k === 'ghost' ? 'shadow' : 'tide', col, acc: k === 'ghost' ? '#2aff9a' : '#ffcf3a', hp: 1.6, dmg: 1.2, spd: 0, sc: 1, seed: 801 }, level: lv, boss: true, k: 0, seaCol: k }]];
  };
  const sb = specialBanner;
  specialBanner = function (pack) {
    if (pack.enc !== 'sea') return sb(pack);
    if (pack.sea === 'pirates') return ['Pirates!', 'They throw a boarding plank across — ' + (pack.nw || '3–5') + ' waves'];
    return [SEA_COL[pack.sea][0], 'It cannot be reached by blade — man the cannons and harpoons, or strike from range'];
  };
  const ao = arenaOpts;
  arenaOpts = function (pack) { if (pack && pack.enc === 'sea') return { R: 46, bare: true, ship: pack.sea }; return ao(pack); };
  const ba = buildArena;
  buildArena = function (bk, seed, opt) {
    const A = ba(bk, seed, opt && opt.ship ? { R: 46, bare: true } : opt);
    if (!opt || !opt.ship) return A;
    for (const c of A.group.children) c.visible = false; // no land out here
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 1, 1), new THREE.MeshStandardMaterial ? new THREE.MeshStandardMaterial({ color: 0x1d5a72, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.92 }) : new THREE.MeshBasicMaterial({ color: 0x1d5a72 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -0.9; A.group.add(sea);
    const two = opt.ship === 'pirates', rects = [], DY = 1.5;
    const mine = shipModel({ L: 30, W: 11, sail: '#e8dcc0', flag: '#2a5a8a', masts: 2 }); mine.position.set(two ? -9.5 : 0, DY - 1.25, 0); mine.rotation.y = Math.PI; A.group.add(mine);
    rects.push(two ? [-14.5, -4.5, -13, 13] : [-5, 5, -13, 13]);
    if (two) {
      const foe = shipModel({ L: 30, W: 11, hull: '#2a1e16', trim: '#5a1818', sail: '#1a1a1a', skull: true, flag: '#1a1a1a', masts: 2 }); foe.position.set(9.5, DY - 1.25, 0); A.group.add(foe); A.foeShip = foe;
      rects.push([4.5, 14.5, -13, 13]);
      for (let i = 0; i < 2; i++) { const z = i ? 5 : -5, p = mkMesh(GEO.box, 0x6a4a2a, 9.5, 0.25, 2.6, 0, DY - 0.1, z); A.group.add(p); rects.push([-5, 5, z - 1.4, z + 1.4]); }
    }
    if (opt.ship === 'ghost') { const gs = shipModel({ L: 30, W: 11, hull: '#1a3a2a', trim: '#2a5a4a', sail: '#9adac0', skull: true, ghost: true, flag: '#2aff9a', lantern: '#2aff9a' }); gs.position.set(30, DY - 1.25, -6); gs.rotation.y = 0.3; A.group.add(gs); A.foeShip = gs; }
    A.myShip = mine; A.shipRects = rects; A.r = 60; A.colliders = [];
    // cannons and harpoons along the rails (they face the enemy)
    A.guns = [];
    const side = two ? 1 : opt.ship === 'ghost' ? 1 : -1, gx = two ? -5.2 : side * 4.4;
    for (let i = 0; i < 4; i++) { const z = -9 + i * 6, harpoon = i % 2 === 1, g = new THREE.Group(); g.add(mkMesh(GEO.box, 0x4a3420, 1.2, 0.6, 1.6, 0, 0.3, 0)); const b = mkMesh(GEO.cyl8, harpoon ? 0x8a7a5a : 0x2a2a2e, harpoon ? 0.25 : 0.55, 2.2, harpoon ? 0.25 : 0.55, 0, 0.9, 0); b.rotation.z = -side * Math.PI / 2; g.add(b); g.position.set(two ? gx : gx, DY, z); A.group.add(g); A.guns.push({ x: g.position.x, z, harpoon, cd: 0, g }); }
    A.h = (x, z) => (rects.some(([x0, x1, z0, z1]) => x >= x0 - 0.6 && x <= x1 + 0.6 && z >= z0 - 0.6 && z <= z1 + 0.6) ? DY : -0.9);
    return A;
  };
  const ce = clampEnt;
  clampEnt = function (e) {
    const A = G.inArena && G.arena; if (!A || !A.shipRects || e.seaCol) return ce(e);
    const x = e.pos.x, z = e.pos.z; if (A.shipRects.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) return;
    let bx = x, bz = z, bd = 1e9;
    for (const [x0, x1, z0, z1] of A.shipRects) { const cx = clamp(x, x0, x1), cz = clamp(z, z0, z1), d = Math.hypot(cx - x, cz - z); if (d < bd) { bd = d; bx = cx; bz = cz; } }
    e.pos.x = bx; e.pos.z = bz;
  };
  const bga = beginArena;
  beginArena = function (keep) {
    bga(keep); const pack = G.encPack; if (!pack || pack.enc !== 'sea') return;
    const P = G.P, two = pack.sea === 'pirates', mx = two ? -9.5 : 0;
    P.pos.set(mx, 0, 6); P.yaw = two ? -Math.PI / 2 : pack.sea === 'ghost' ? -Math.PI / 2 : Math.PI / 2; P.pos.y = groundY(P.pos.x, P.pos.z);
    G.allies.forEach((a, i) => { a.pos.set(mx + (i % 2 ? 2 : -2), 0, 2 - Math.floor(i / 2) * 3); });
    for (let i = 0; i < shipState().crew; i++) { const ch = evChar('martial', 'Deckhand', P.ch.level - 1, 'crew' + i + G.seed); const a = makeAlly(ch); a.temp = true; a.pos.set(mx + (i ? 3 : -3), 0, -8); G.allies.push(a); G.combatGroup.add(a.mesh); if (a.bar) G.combatGroup.add(a.bar); }
    G.seaFight = { guns: G.arena.guns, colT: 3, spawnT: 10 };
  };
  const sw = spawnWave;
  spawnWave = function () {
    const p = G.encPack, n0 = G.enemies.length; sw(); if (!p || p.enc !== 'sea') return;
    for (const e of G.enemies.slice(n0)) {
      if (p.sea === 'pirates') { e.pos.set(9.5 + (Math.random() - 0.5) * 8, 0, (Math.random() - 0.5) * 22); e.yaw = Math.PI / 2; }
      else { e.seaCol = p.sea; e.spd = 0; const big = p.sea === 'whale' ? 5 : p.sea === 'octopus' ? 6 : 1; if (big > 1) { e.mesh.scale.multiplyScalar(big); e.h *= big; } e.r = 6;
        if (p.sea === 'ghost') { e.mesh.scale.multiplyScalar(3.5); e.h *= 3.5; e.pos.set(30, 0, -6); e.r = 8; }
        else if (p.sea === 'whale') e.pos.set(-26, 0, -4); else e.pos.set(-24, 0, 0);
      }
    }
  };
}
// ----- colossal sea monsters: they strike the deck; you strike back with cannons, harpoons, arrows and spells -----
function seaColossus() { return G.enemies.find((e) => e.seaCol && !e.dead); }
function nearGun(f) { const S = G.seaFight; if (!S || !S.guns) return null; let b = null, bd = 2.4; for (const g of S.guns) { const d = Math.hypot(f.pos.x - g.x, f.pos.z - g.z); if (d < bd) { bd = d; b = g; } } return b; }
function fireGun(f, g) {
  const c = seaColossus(); if (!c || g.cd > 0) return false;
  g.cd = g.harpoon ? 2.2 : 3.2;
  const o = { x: g.x, y: 2.4, z: g.z }, t = { x: c.pos.x, y: groundY(c.pos.x, c.pos.z) + 3, z: c.pos.z }, L = Math.hypot(t.x - o.x, t.y - o.y, t.z - o.z);
  // the shot carries the gunner's own weapon damage
  const mult = g.harpoon ? 3.2 : 4.2;
  shoot(f, o, { x: (t.x - o.x) / L, y: (t.y - o.y) / L, z: (t.z - o.z) / L }, { el: g.harpoon ? 'steel' : 'fire', speed: 46, mult, size: g.harpoon ? 0.3 : 0.6, long: g.harpoon ? 3 : 1, aoe: g.harpoon ? 0 : 2, life: 1.6 });
  if (g.harpoon) c.buffs.expose = Math.max(c.buffs.expose || 0, 4);
  fxBurst(o, g.harpoon ? 0xd8d0b8 : 0xffa040, 10, 6); sfx(g.harpoon ? 'swing' : 'boom'); G.shake = Math.max(G.shake || 0, 0.1);
  return true;
}
{
  const ea = enemyAI;
  enemyAI = function (e, dt) {
    if (!e.seaCol) return ea(e, dt);
    e.mv = 0; const S = G.seaFight; if (!S) return;
    bossBar(e);
    S.colT -= dt; if (S.colT > 0) return;
    const fr = [G.P].concat(G.allies).filter((f) => alive(f)), pick = () => fr[(Math.random() * fr.length) | 0] || G.P, dmg = e.atk;
    if (e.seaCol === 'whale') { S.colT = 5; if (Math.random() < 0.4) { banner('The leviathan breaches!', 'Brace!', 1400); for (const f of fr) { hurt(f, dmg * 0.5, e); knock(f, (Math.random() - 0.5), 1, 8); } G.shake = 0.5; sfx('boom'); } else for (let k = 0; k < 2; k++) { const t = pick(); bTele(t.pos.x, t.pos.z, 3.4, 1.4, 0xd8f0f8, (f) => hurt(f, dmg * 0.9, e)); } }
    else if (e.seaCol === 'octopus') { S.colT = 3.6; for (let k = 0; k < 3; k++) { const t = pick(); bTele(t.pos.x + (Math.random() - 0.5) * 2, t.pos.z + (Math.random() - 0.5) * 2, 2.8, 1.3, 0xb04a7a, (f) => { hurt(f, dmg * 0.75, e); f.buffs.stun = Math.max(f.buffs.stun || 0, 0.8); }); } }
    else { S.colT = 4.5; for (let k = 0; k < 4; k++) { const t = pick(); bTele(t.pos.x + (Math.random() - 0.5) * 5, t.pos.z + (Math.random() - 0.5) * 5, 2.6, 1.5, 0x2aff9a, (f) => hurt(f, dmg * 0.6, e)); }
      S.spawnT -= 4.5; if (S.spawnT <= 0) { S.spawnT = 12; const fam = { id: 'sea_ghost', name: 'Drowned Sailor', plural: 'Drowned', shape: 'skeleton', abil: 'charger', el: 'shadow', col: '#2a4a3a', acc: '#2aff9a', hp: 0.5, dmg: 0.7, spd: 4.6, sc: 1, seed: 811 }; for (let k = 0; k < 3; k++) bAdd(fam, e.level - 4, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 20); toast('The drowned climb over the rail!'); } }
  };
  const al = allyAI;
  allyAI = function (a, dt) {
    const c = seaColossus(), S = G.seaFight;
    if (c && S && a.kind === 'ally' && !a.ward && a.ch && WPN[wtype(a.ch)].kind === 'melee') {
      const g = S.guns.reduce((b, x) => (!b || Math.hypot(x.x - a.pos.x, x.z - a.pos.z) < Math.hypot(b.x - a.pos.x, b.z - a.pos.z) ? x : b), null);
      if (g) { const dx = g.x - a.pos.x, dz = g.z - a.pos.z, d = Math.hypot(dx, dz); if (d > 1.2) { const sp = Math.min(d, a.spd * 6 * dt); a.pos.x += (dx / d) * sp; a.pos.z += (dz / d) * sp; a.mv = 1; a.yaw = Math.atan2(-dx, -dz); clampEnt(a); } else { a.mv = 0; a.yaw = Math.atan2(-(c.pos.x - a.pos.x), -(c.pos.z - a.pos.z)); fireGun(a, g); } return; }
    }
    return al(a, dt);
  };
  const ucb = updateCombat;
  updateCombat = function (dt) {
    ucb(dt); const S = G.seaFight; if (!S || G.state !== 'combat') return;
    for (const g of S.guns || []) g.cd = Math.max(0, g.cd - dt);
    const c = seaColossus(), g = c && nearGun(G.P);
    S.prompt = g ? (g.harpoon ? 'Fire harpoon' : 'Fire cannon') + (g.cd > 0 ? ' (' + g.cd.toFixed(1) + 's)' : '') : null;
    if (c && c.m && c.m.g) c.m.g.position.y = (c.seaCol === 'whale' ? Math.sin(G.time * 0.8) * 1.5 - 1 : Math.sin(G.time) * 0.5);
    tickGunBtn();
  };
  const la = leaveArena;
  leaveArena = function () { G.seaFight = null; tickGunBtn(); return la(); };
}
function tickGunBtn() {
  let b = null; try { b = $('gunbtn'); } catch (e) {}
  if (!b && typeof document !== 'undefined' && document.body && document.createElement) { try { b = document.createElement('button'); b.id = 'gunbtn'; b.type = 'button'; b.onclick = (e) => { e && e.preventDefault && e.preventDefault(); const g = nearGun(G.P); if (g) fireGun(G.P, g); }; b.addEventListener && b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); document.body.appendChild(b); } catch (e) { b = null; } }
  if (!b || !b.style) return; const S = G.seaFight, t = S && S.prompt;
  b.style.display = t && !G.cut ? 'block' : 'none'; if (t) { const tx = '⚓ ' + t + (G.touch ? '' : ' [E]'); if (b.textContent !== tx) b.textContent = tx; }
}
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if (e.code === 'KeyE' && G.seaFight && G.state === 'combat' && !G.cut) { const g = nearGun(G.P); if (g) fireGun(G.P, g); } });
// ----- the endings: their ship sinks, or yours does -----
function sinkShots(ship, cx, cz, who) {
  return [
    { cam: (k) => { const e = k * k * (3 - 2 * k); if (ship) { ship.rotation.z = e * 0.5; ship.rotation.x = -e * 0.25; ship.position.y = -0.25 - e * 9; } return [cx - 30 - e * 20, 10 + e * 12, cz + 30 + e * 15, cx, 0, cz]; }, line: who, d: 6 },
  ];
}
{
  const ea = endArena;
  endArena = function () {
    const p = G.encPack;
    if (p && p.enc === 'sea' && G.state === 'victory' && !p.sunk && !G.cutsOff && G.arena) {
      p.sunk = true; const A = G.arena;
      const target = p.sea === 'pirates' || p.sea === 'ghost' ? A.foeShip : (G.enemies.find((e) => e.seaCol) || {}).mesh;
      const tx = target ? target.position.x : 10, tz = target ? target.position.z : 0;
      playCut(sinkShots(target, tx, tz, p.sea === 'pirates' ? 'The pirate ship lists, groans, and slips beneath the waves. Their black flag is the last thing to go under.' : p.sea === 'ghost' ? 'The ghost ship’s lanterns gutter out one by one, and it sinks without a sound.' : 'The great beast rolls over and sinks into the dark, trailing a slick of black blood.'), () => endArena());
      return;
    }
    return ea();
  };
  const df = defeat;
  defeat = function () {
    const p = G.encPack;
    if (!p || p.enc !== 'sea') return df();
    if (G._seaLost) return; G._seaLost = true; G.state = 'dead'; G.mouse.l = G.mouse.r = false;
    const A = G.arena, S = shipState(), from = S.ship ? S.ship.from : null;
    if (from) S.shipPrice[from] = shipPrice(from) * 2;
    S.ship = null; const lost = Math.floor(G.gold * 0.15); G.gold -= lost;
    const foes = G.enemies.filter((e) => !e.dead && e.m && e.m.rig);
    const finish = () => { G._seaLost = false; washAshore(lost); };
    if (G.cutsOff || !A) { finish(); return; }
    const dancers = foes.slice(0, 6).map((e, i) => ({ m: e.m, d: DANCES2[i % DANCES2.length], ph: i, e }));
    let t = 0;
    const shots = [
      { cam: (k) => { t += 1 / 60; for (const s of dancers) { s.e.yaw = Math.PI / 2; danceModel(s, t); } return [20, 5, 14, 9, 2, 0]; }, who: foes[0] ? foes[0].name : 'Pirates', line: p.sea === 'pirates' ? 'Ha! Strip it bare, lads — and let the sea have the rest!' : '…', col: '#ff9a8a', d: 4 },
      { cam: (k) => { const e = k * k; if (A.myShip) { A.myShip.rotation.z = -e * 0.6; A.myShip.position.y = 0.25 - e * 10; } return [-30 - e * 10, 8 + e * 6, 28, -9, 0, 0]; }, line: 'Your ship heels over, fills, and goes down. The cold water closes over your head.', d: 5 },
    ];
    playCut(shots, finish);
  };
}
function washAshore(lost) {
  const s = G.sail || { x: G.P.pos.x, z: G.P.pos.z }, P = G.P;
  let best = null;
  for (let r = 20; r < 800 && !best; r += 15) for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (heightAt(x, z) > WL + 0.4 && oceanRaw(x, z) > 0.0) { best = { x, z }; break; } }
  if (!best) { const t = nearestTown(s.x, s.z) || townInfo(0, 0); best = { x: t.x + 6, z: t.z + 4 }; }
  if (G.sail) { G.world.remove(G.sail.g); for (const f of G.seaFoes || []) G.world.remove(f.g); G.seaFoes = []; G.sail = null; }
  $('gameover') && $('gameover').classList.add('hidden');
  G.dgRoom = 0; leaveArena();
  P.down = false; P.dead = false; P.hp = P.maxHp * 0.6; P.mana = P.maxMana * 0.5; P.stam = P.maxStam;
  P.pos.set(best.x, 0, best.z); P.pos.y = heightAt(best.x, best.z); G.savedPos = P.pos.clone();
  G.state = 'explore'; G.graceT = 25; G.curBiome = ''; G.fKey = ''; if (G.vm) G.vm.visible = true; for (const f of G.followers || []) if (f.m) f.m.g.visible = true; syncFollowers(true); updateChunks(P.pos.x, P.pos.z, 40); refreshDocks(); saveGame(); fade(false);
  if (G.cutsOff) { banner('Washed ashore', 'Your ship is lost' + (lost ? ', and ' + lost + ' gold with it' : '') + '.', 4200); return; }
  const gy = heightAt(best.x, best.z);
  playCut([
    { cam: (k) => { const ct = G.cut; if (ct && ct.hero) { ct.hero.g.rotation.z = Math.PI / 2 * (1 - Math.max(0, k - 0.7) / 0.3); ct.hero.g.position.y = gy + 0.3; } return [best.x + 6, gy + 2.4 - k, best.z + 6, best.x, gy + 0.4, best.z]; }, line: 'Hours later, the tide drags you up onto a strip of grey sand.', d: 4.6 },
    { cam: camClose(heroActor(), 0.5, 2.6), who: P.ch.name, line: new RNG((Math.random() * 1e9) | 0).pick(['…Alive. Somehow.', 'The ship is gone. Everything on it, gone.', 'Next time I am buying a bigger ship.', 'Where… where am I?']), col: '#e8d8b0', voice: { name: P.ch.name, race: P.ch.race }, d: 3.4 },
    { cam: camOrbit(best.x, best.z, 12, 5, 0.5, 1.4, 1.2), line: 'Your ship is lost' + (lost ? ', and ' + lost + ' gold with it' : '') + '. The shipwright who sold it will want twice as much for the next one.', d: 4.6 },
  ], () => {});
}
// sea music
{
  const mu = musicUpdate;
  musicUpdate = function () { if (G.sail && G.state === 'explore' && MUS.ready) { SPECIAL.sail = SPECIAL.sail || { scale: 'major', root: 2, bpm: 96, lead: 'flute', drums: 'folk', dv: 0.5, bass: 'walk', arp: 0.4, mel: 0.7, pad: 0.9, swing: 0.2 }; musicMode('s_sail', 'plains'); return; } if (G.encPack && G.encPack.enc === 'sea' && G.state === 'combat' && MUS.ready) { SPECIAL.seabattle = SPECIAL.seabattle || { scale: 'dorian', root: 9, bpm: 160, lead: 'brass', drums: 'break', dv: 1, bass: 'roll', arp: 0.7, mel: 0.7, pad: 0.7, toms: 1 }; musicMode(G.encPack.sea === 'pirates' ? 's_seabattle' : 's_colossus', 'plains'); return; } return mu(); };
}

// spoils of the sea
{
  const sd = onSpecialDefeated;
  onSpecialDefeated = function (pack) {
    if (!pack || pack.enc !== 'sea') return sd(pack);
    const rng = new RNG(Date.now() & 0xfffffff), ch = G.P.ch, big = pack.sea !== 'pirates';
    const gold = Math.round((big ? 160 : 60) + pack.level * (big ? 14 : 7)); G.gold += gold;
    const n = big ? 3 : 1 + rng.int(0, 1);
    for (let i = 0; i < n; i++) { const it = genItem(rng, pack.level, randSlot(rng), big ? 2 : 1, ch.cls); toast('Spoils: ' + it.name); giveItem(it, true); }
    toast((pack.sea === 'pirates' ? 'Pirate plunder' : pack.sea === 'ghost' ? 'Drowned silver' : 'Ambergris and pearls') + ': +' + gold + ' gold');
    if (typeof addMat === 'function') try { addMat(pack.sea === 'pirates' ? 'Beast Hide' : pack.sea === 'whale' ? 'Colossal Heart' : 'Abyssal Ink', big ? 3 : 1); } catch (e) {}
  };
}

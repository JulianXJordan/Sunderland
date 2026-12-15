// ---------- mounts: buy one from a tamer, earn one from a kingdom or a hunt, ride with V ----------
const MOUNTS = {
  horse: { n: 'Riding Horse', spd: 1.9, col: '#6a4a2a', mane: '#2a1a10', cost: 250, kind: 'horse' },
  warhorse: { n: 'Barded Warhorse', spd: 2.1, col: '#5a5048', mane: '#1a1410', cost: 700, kind: 'horse', armor: '#8a8a94', tier: 2 },
  charger: { n: 'White Charger of Aurelgard', spd: 2.3, col: '#e8e4dc', mane: '#d8b04a', kind: 'horse', armor: '#d8b04a' },
  elk: { n: 'Great Elk of Briarhold', spd: 2.2, col: '#7a5a3a', mane: '#e8dcc0', kind: 'elk' },
  boar: { n: 'Armoured Boar of Forgeheim', spd: 2.0, col: '#4a3a30', mane: '#2a2020', kind: 'boar', armor: '#6a6a72' },
  cat: { n: 'Shadow Cat of the Spire', spd: 2.4, col: '#1a1420', mane: '#2a2030', kind: 'cat', eye: '#c08aff' },
  drake: { n: 'Young Drake', spd: 2.5, col: '#5a2a1a', mane: '#ff7a30', kind: 'drake', eye: '#ffb030' },
};
const FAC_MOUNT = { crown: 'charger', thorn: 'elk', iron: 'boar', veil: 'cat' };
function mnt() { const e = ext(); e.mounts = e.mounts || { own: [], eq: null }; return e.mounts; }
function giveMount(id, why) { const M = mnt(); if (M.own.includes(id)) return false; M.own.push(id); M.eq = id; saveGame(); banner('New mount: ' + MOUNTS[id].n, (why || '') + ' Press V to ride.', 4800); sfx('level'); return true; }
// the part of the beast you can see from the saddle: neck, head, ears, mane
function mountView(id) {
  const D = MOUNTS[id], g = new THREE.Group(), c = hexInt(D.col), m = hexInt(D.mane);
  const add = (geo, col, sx, sy, sz, x, y, z, rx, glow) => { const o = mkMesh(geo, col, sx, sy, sz, x, y, z, null, glow || null); if (rx) o.rotation.x = rx; g.add(o); return o; };
  if (D.kind === 'horse' || D.kind === 'elk') {
    add(GEO.cyl8, c, 0.34, 0.95, 0.42, 0, 0.1, -0.55, -0.85); add(GEO.box, c, 0.3, 0.32, 0.62, 0, 0.42, -1.12, -0.25); add(GEO.box, shade(D.col, 0.7), 0.24, 0.22, 0.22, 0, 0.36, -1.45, -0.2);
    for (const s of [-1, 1]) add(GEO.cone, c, 0.07, 0.2, 0.05, s * 0.1, 0.66, -0.94);
    for (let i = 0; i < 6; i++) add(GEO.box, m, 0.08, 0.2, 0.14, 0, 0.36 + i * 0.03, -0.25 - i * 0.13, -0.6);
    if (D.kind === 'elk') for (const s of [-1, 1]) { add(GEO.cyl8, '#d8c8a0', 0.05, 0.6, 0.05, s * 0.22, 0.85, -0.95, 0.3).rotation.z = -s * 0.6; add(GEO.cyl8, '#d8c8a0', 0.04, 0.35, 0.04, s * 0.38, 1.05, -0.85, -0.4).rotation.z = -s * 1.1; }
    if (D.armor) { add(GEO.box, hexInt(D.armor), 0.36, 0.08, 0.66, 0, 0.6, -1.08, -0.25); add(GEO.box, hexInt(D.armor), 0.44, 0.5, 0.06, 0, 0.0, -0.42, -0.85); }
  } else if (D.kind === 'boar') {
    add(GEO.sph2, c, 0.8, 0.6, 1.0, 0, -0.05, -0.75); add(GEO.box, shade(D.col, 0.8), 0.42, 0.3, 0.32, 0, 0.0, -1.25); for (const s of [-1, 1]) add(GEO.cone, '#efe8d0', 0.06, 0.32, 0.06, s * 0.18, 0.06, -1.32, -1.2);
    for (let i = 0; i < 5; i++) add(GEO.cone, m, 0.06, 0.22, 0.06, 0, 0.26, -0.4 - i * 0.12); if (D.armor) add(GEO.box, hexInt(D.armor), 0.7, 0.12, 0.6, 0, 0.22, -0.6);
  } else if (D.kind === 'cat') {
    add(GEO.cyl8, c, 0.36, 0.7, 0.4, 0, 0.05, -0.55, -1.0); add(GEO.sph2, c, 0.46, 0.38, 0.5, 0, 0.3, -1.05); add(GEO.box, shade(D.col, 1.3), 0.22, 0.14, 0.2, 0, 0.22, -1.3);
    for (const s of [-1, 1]) { add(GEO.cone, c, 0.12, 0.2, 0.06, s * 0.16, 0.55, -0.98); add(GEO.sph, 0xffffff, 0.08, 0.06, 0.04, s * 0.12, 0.36, -1.29, 0, D.eye); }
  } else { // drake
    add(GEO.cyl8, c, 0.36, 1.0, 0.4, 0, 0.12, -0.55, -0.8); add(GEO.box, c, 0.32, 0.26, 0.7, 0, 0.42, -1.15, -0.2); add(GEO.box, shade(D.col, 0.7), 0.24, 0.12, 0.5, 0, 0.3, -1.25, -0.2);
    for (const s of [-1, 1]) { add(GEO.cone, '#d8d0b8', 0.06, 0.4, 0.06, s * 0.13, 0.66, -0.9, 0.9); add(GEO.sph, 0xffffff, 0.07, 0.05, 0.05, s * 0.13, 0.5, -1.38, 0, D.eye); }
    for (let i = 0; i < 6; i++) add(GEO.cone4, m, 0.08, 0.18, 0.08, 0, 0.42 - i * 0.02, -0.3 - i * 0.12, -0.4);
  }
  g.position.set(0, -1.3, -0.2); return g;
}
function ride(on) {
  const P = G.P, M = mnt(); if (!P) return;
  if (on && !M.eq) { toast('You have no mount. Tamers sell them; kingdoms and hunters may give you one.'); return; }
  if (on && G.state !== 'explore') return;
  if (P.riding && G.mountView) { G.camera.remove(G.mountView); G.mountView = null; }
  P.riding = on ? M.eq : null;
  if (on) { G.mountView = mountView(M.eq); G.camera.add(G.mountView); if (G.vm) G.vm.visible = false; sfx('mount'); }
  else if (G.vm) G.vm.visible = true;
}
{
  const up = updatePlayer;
  updatePlayer = function (dt) {
    const P = G.P;
    if (P && P.riding && G.state !== 'explore') { P.rideWas = P.riding; ride(false); }
    if (P && !P.riding && P.rideWas && G.state === 'explore' && !G.cut && !G.paused) { P.rideWas = null; ride(true); }
    if (!P || !P.riding) return up(dt);
    const s = P.spd; P.spd = s * MOUNTS[P.riding].spd; const st = P.stam;
    try { return up(dt); } finally { P.spd = s; if (P.sprint) P.stam = Math.max(P.stam, st - 6 * dt); }
  };
  const uc = updateCamera;
  updateCamera = function (dt) {
    uc(dt); const P = G.P; if (!P || !P.riding || !G.mountView) return;
    const gal = P.mv > 0 ? Math.abs(Math.sin(G.time * (P.sprint ? 9 : 7))) * (P.sprint ? 0.16 : 0.1) : 0;
    G.camera.position.y += 1.05 + gal; G.mountView.position.y = -1.3 - gal * 0.4; G.mountView.rotation.x = Math.sin(G.time * 7) * 0.03 * (P.mv > 0 ? 1 : 0.2);
  };
  // the stables
  const sm = shopMenu;
  shopMenu = function (npc, opts) { sm(npc, opts); if (npc.data.role === 'tamer') opts.push(['Visit the stables', 'stable']); };
  const sc = shopClick;
  shopClick = function (a, npc) {
    if (npc.data.role === 'tamer' && (a === 'stable' || a.indexOf('mbuy:') === 0 || a.indexOf('meq:') === 0)) {
      const M = mnt(), tier = npc.data.loc ? tierOfKey(npc.data.loc.tkey) : 1, back = [['Back', 'back'], ['Leave', 'leave']];
      if (a.indexOf('mbuy:') === 0) { const id = a.slice(5), D = MOUNTS[id]; if (G.gold < D.cost) { dlgText('“' + D.cost + ' gold, friend. Horses eat.”', [['Back', 'stable']]); return true; } G.gold -= D.cost; giveMount(id, 'Bought from the stables.'); dlgText('“Treat it well and it will carry you through anything.”', [['Back', 'stable']].concat(back)); return true; }
      if (a.indexOf('meq:') === 0) { M.eq = a.slice(4); saveGame(); dlgText('Your ' + MOUNTS[M.eq].n + ' is saddled and waiting.', [['Back', 'stable']].concat(back)); return true; }
      const o = [];
      for (const id of ['horse', 'warhorse']) if (!M.own.includes(id) && (!MOUNTS[id].tier || tier >= MOUNTS[id].tier)) o.push(['Buy a ' + MOUNTS[id].n + ' — ' + MOUNTS[id].cost + 'g (' + Math.round(MOUNTS[id].spd * 100 - 100) + '% faster)', 'mbuy:' + id]);
      for (const id of M.own) if (id !== M.eq) o.push(['Ride your ' + MOUNTS[id].n, 'meq:' + id]);
      dlgText('The stable smells of hay and leather. ' + (M.own.length ? 'You own: ' + M.own.map((i) => MOUNTS[i].n).join(', ') + '.' : 'You have no mount yet.') + (tier < 2 ? ' (Warhorses are only sold in larger towns.)' : ''), o.concat(back)); return true;
    }
    return sc(a, npc);
  };
  // kingdoms and hunts give mounts
  const cm = courtMenu;
  courtMenu = function (fid, text) {
    cm(fid, text);
    if (standing(fid) === 'sworn' && !mnt().own.includes(FAC_MOUNT[fid])) try { $('dopts').insertAdjacentHTML('afterbegin', '<button class="btn" data-d="kmount">Claim a ' + esc(MOUNTS[FAC_MOUNT[fid]].n) + ' from the royal stables</button>'); } catch (e) {}
  };
  const cc = courtClick;
  courtClick = function (a) { if (a === 'kmount') { const fid = G.dialog.court; giveMount(FAC_MOUNT[fid], 'A gift to one of the sworn.'); return courtMenu(fid, 'The stablemaster hands you the reins himself.'); } return cc(a); };
  const sd = onSpecialDefeated;
  onSpecialDefeated = function (pack) { const failed = pack && pack.evFailed; sd(pack); if (pack && pack.ev === 'hunt' && !failed && !mnt().own.includes('drake') && Math.random() < 0.5) setTimeout(() => giveMount('drake', 'The hunters found its orphaned young in the nest.'), 2500); };
}
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !e.repeat && G.P && !G.paused && !G.cut && G.state === 'explore') ride(!G.P.riding); });
function tickRideBtn() {
  let b = null; try { b = $('ridebtn'); } catch (e) {}
  if (!b && typeof document !== 'undefined' && document.body && document.createElement) { try { b = document.createElement('button'); b.id = 'ridebtn'; b.type = 'button'; b.onclick = (e) => { e && e.preventDefault && e.preventDefault(); ride(!G.P.riding); }; b.addEventListener && b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); document.body.appendChild(b); } catch (e) { b = null; } }
  if (!b || !b.style) return;
  const show = G.P && G.state === 'explore' && !G.cut && mnt().eq && !(typeof MV !== 'undefined' && MV.open);
  b.style.display = show ? 'block' : 'none'; if (!show) return;
  const t = (G.P.riding ? '⇩ Dismount' : '♞ Ride') + (G.touch ? '' : ' (V)'); if (b.textContent !== t) b.textContent = t;
}
{
  const uf = updateFx;
  updateFx = function (dt) { uf(dt); try { tickRideBtn(); } catch (e) {} };
}

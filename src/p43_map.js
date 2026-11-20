// ---------- the world map: fills in as you explore; tap a town you have visited to travel there ----------
const MAP_CELL = 80;
const MAPC = new Map(); // explored cell -> colour, cached for drawing
function mapData() { const e = ext(); e.map = e.map || { seen: [], towns: {}, dgs: {}, lms: {} }; if (!e.map.lms) e.map.lms = {}; return e.map; }
let MAPSET = null;
function mapSeenSet() { if (!MAPSET || MAPSET.src !== mapData()) { MAPSET = new Set(mapData().seen); MAPSET.src = mapData(); } return MAPSET; }
function mapReveal(px, pz, rad) {
  const M = mapData(), S = mapSeenSet(), n = Math.ceil(rad / MAP_CELL), cx = Math.floor(px / MAP_CELL), cz = Math.floor(pz / MAP_CELL);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { if (i * i + j * j > n * n + 1) continue; const k = (cx + i) + ',' + (cz + j); if (!S.has(k)) { S.add(k); M.seen.push(k); } }
}
function mapTrack() {
  const P = G.P, M = mapData(); if (!P) return;
  mapReveal(P.pos.x, P.pos.z, 170);
  const t = nearestTown(P.pos.x, P.pos.z);
  if (t && Math.hypot(t.x - P.pos.x, t.z - P.pos.z) < 75 && !M.towns[t.key]) { M.towns[t.key] = { x: Math.round(t.x), z: Math.round(t.z), n: t.name, c: t.city ? 1 : 0 }; toast(t.name + ' added to your map — you can travel back here.'); }
  for (const o of nearestDungeons(P.pos.x, P.pos.z, 160)) if (!M.dgs[o.d.key]) M.dgs[o.d.key] = { x: Math.round(o.d.x), z: Math.round(o.d.z), n: o.d.name, th: o.d.theme };
  for (const [k, b] of LMB) if (b && b.d && LM_FOUND.has(b.d.key) && !M.lms[b.d.key]) M.lms[b.d.key] = { x: Math.round(b.d.x), z: Math.round(b.d.z), n: b.d.name, kd: b.d.kingdom ? b.d.fid : 0, lair: b.d.lair ? 1 : 0 };
}
{
  const ue = updateExplore;
  let acc = 0;
  updateExplore = function (dt) { ue(dt); acc += dt; if (acc > 0.5 && G.state === 'explore') { acc = 0; try { mapTrack(); } catch (e) {} } };
}
// ----- the map screen -----
const MV = { open: false, cx: 0, cz: 0, zoom: 0.28, sel: null, drag: null };
function mapUI() {
  let el = null; try { el = $('mapov'); } catch (e) {}
  if (el || typeof document === 'undefined' || !document.createElement) return el;
  el = document.createElement('div'); el.id = 'mapov';
  el.innerHTML = '<div id="maphead"><b>Map of the Sunderlands</b><span id="mapinfo"></span><button class="btn alt" id="mapzi">+</button><button class="btn alt" id="mapzo">−</button><button class="btn alt" id="mapme">◎</button><button class="btn" id="mapx">Close</button></div><canvas id="mapcv"></canvas><div id="mapsel"></div><div id="maplegend">● town &nbsp; ◆ city &nbsp; ♜ kingdom &nbsp; ☠ Herald’s lair &nbsp; ▲ landmark &nbsp; ◈ dungeon &nbsp; ! quest &nbsp; ➤ you</div>';
  document.body.appendChild(el);
  const cv = el.querySelector('#mapcv');
  el.querySelector('#mapx').onclick = closeMap;
  el.querySelector('#mapzi').onclick = () => { MV.zoom = Math.min(2, MV.zoom * 1.5); drawMap(); };
  el.querySelector('#mapzo').onclick = () => { MV.zoom = Math.max(0.04, MV.zoom / 1.5); drawMap(); };
  el.querySelector('#mapme').onclick = () => { MV.cx = G.P.pos.x; MV.cz = G.P.pos.z; drawMap(); };
  cv.addEventListener('pointerdown', (e) => { MV.drag = { x: e.clientX, y: e.clientY, cx: MV.cx, cz: MV.cz, moved: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
  cv.addEventListener('pointermove', (e) => { const d = MV.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy)); MV.cx = d.cx - dx / MV.zoom; MV.cz = d.cz - dy / MV.zoom; drawMap(); });
  cv.addEventListener('pointerup', (e) => { const d = MV.drag; MV.drag = null; if (d && d.moved < 8) mapTap(e.clientX, e.clientY); });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); MV.zoom = clamp(MV.zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2), 0.04, 2); drawMap(); }, { passive: false });
  return el;
}
function openMap() {
  if (!G.P || G.cut || (G.state !== 'explore' && G.state !== 'camp')) return;
  const el = mapUI(); if (!el) return;
  mapTrack(); MV.open = true; MV.cx = G.P.pos.x; MV.cz = G.P.pos.z; MV.sel = null; G.paused = true;
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  el.style.display = 'flex'; drawMap();
}
function closeMap() { const el = mapUI(); if (el) el.style.display = 'none'; MV.open = false; if (!G.dialog) G.paused = false; }
function w2s(x, z, W, H) { return [W / 2 + (x - MV.cx) * MV.zoom, H / 2 + (z - MV.cz) * MV.zoom]; }
function mapIcons() {
  const M = mapData(), out = [];
  for (const k in M.towns) { const t = M.towns[k]; out.push({ x: t.x, z: t.z, n: t.n, ic: t.c ? '◆' : '●', c: '#ffd45a', s: t.c ? 18 : 14, town: k }); }
  for (const k in M.lms) { const l = M.lms[k]; if (l.kd) out.push({ x: l.x, z: l.z, n: l.n, ic: '♜', c: FAC[l.kd] ? FAC[l.kd].col : '#fff', s: 20 }); else if (!l.lair) out.push({ x: l.x, z: l.z, n: l.n, ic: '▲', c: '#c8d0dc', s: 14 }); }
  for (const k in M.dgs) { const d = M.dgs[k]; if (G.dgDone.has(k)) continue; out.push({ x: d.x, z: d.z, n: d.name || d.n, ic: '◈', c: BIOMES[d.th] ? BIOMES[d.th].acc : '#c08aff', s: 13 }); }
  if (G.lair) out.push({ x: G.lair.x, z: G.lair.z, n: G.chapterInfo.herald.lair + ' — ' + G.chapterInfo.herald.name, ic: '☠', c: '#d9a8ff', s: 20 });
  const tq = G.quests.find((q) => q.id === G.track) || G.quests[0];
  for (const q of G.quests) { const t = questTarget(q); if (t) out.push({ x: t.x, z: t.z, n: q.title, ic: q.ready ? '?' : '!', c: q === tq ? '#ffd45a' : '#c8a850', s: 14 }); }
  return out;
}
function drawMap() {
  const el = mapUI(); if (!el || !MV.open) return;
  const cv = el.querySelector('#mapcv'), dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 600, H = cv.clientHeight || 400;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); if (!g) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0b0a0d'; g.fillRect(0, 0, W, H);
  // explored land
  const cs = MAP_CELL * MV.zoom + 0.6, x0 = MV.cx - W / 2 / MV.zoom, x1 = MV.cx + W / 2 / MV.zoom, z0 = MV.cz - H / 2 / MV.zoom, z1 = MV.cz + H / 2 / MV.zoom;
  for (const k of mapSeenSet()) {
    const p = k.split(','), wx = +p[0] * MAP_CELL, wz = +p[1] * MAP_CELL; if (wx + MAP_CELL < x0 || wx > x1 || wz + MAP_CELL < z0 || wz > z1) continue;
    let col = MAPC.get(k);
    if (!col) { const mx = wx + MAP_CELL / 2, mz = wz + MAP_CELL / 2, h = heightAt(mx, mz); if (h < WL) col = '#1c3346'; else { const B = BIOMES[biomeAt(mx, mz)] || BIOMES.forest; const base = (B.g && B.g[0]) || '#4a5a3a'; col = shade(base, clamp(0.55 + (h - WL) * 0.012, 0.55, 1.1)); } MAPC.set(k, col); }
    const [sx, sy] = w2s(wx, wz, W, H); g.fillStyle = col; g.fillRect(sx, sy, cs, cs);
  }
  // roads of light: a faint grid every 400 m to read distance by
  g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1;
  for (let x = Math.floor(x0 / 400) * 400; x < x1; x += 400) { const [sx] = w2s(x, 0, W, H); g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, H); g.stroke(); }
  for (let z = Math.floor(z0 / 400) * 400; z < z1; z += 400) { const [, sy] = w2s(0, z, W, H); g.beginPath(); g.moveTo(0, sy); g.lineTo(W, sy); g.stroke(); }
  // icons
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const ic of mapIcons()) {
    const [sx, sy] = w2s(ic.x, ic.z, W, H); if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
    g.font = 'bold ' + ic.s + 'px Georgia,serif'; g.fillStyle = '#000'; g.fillText(ic.ic, sx + 1, sy + 1); g.fillStyle = ic.c; g.fillText(ic.ic, sx, sy);
    if (MV.zoom > 0.18 || ic.town && MV.sel === ic.town) { g.font = '11px Georgia,serif'; g.fillStyle = 'rgba(0,0,0,.7)'; g.fillText(ic.n, sx + 1, sy + ic.s * 0.85 + 1); g.fillStyle = '#e8dcc0'; g.fillText(ic.n, sx, sy + ic.s * 0.85); }
    if (ic.town && MV.sel === ic.town) { g.strokeStyle = '#ffd45a'; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, 14, 0, TAU); g.stroke(); }
  }
  // you
  const P = G.P, [px, py] = w2s(P.pos.x, P.pos.z, W, H);
  g.save(); g.translate(px, py); g.rotate(-P.yaw); g.fillStyle = '#7af0ff'; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -10); g.lineTo(6.5, 7); g.lineTo(0, 3); g.lineTo(-6.5, 7); g.closePath(); g.fill(); g.stroke(); g.restore();
  const inf = el.querySelector('#mapinfo'); if (inf) inf.textContent = Object.keys(mapData().towns).length + ' towns visited • ' + Math.round(mapSeenSet().size * MAP_CELL * MAP_CELL / 1e6 * 10) / 10 + ' km² explored';
}
function travelCost(t) { return Math.round(5 + Math.hypot(t.x - G.P.pos.x, t.z - G.P.pos.z) / 60); }
function mapTap(cx, cy) {
  const el = mapUI(), cv = el.querySelector('#mapcv'), r = cv.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, W = cv.clientWidth, H = cv.clientHeight;
  let best = null, bd = 22;
  for (const ic of mapIcons()) { const [sx, sy] = w2s(ic.x, ic.z, W, H), d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = ic; } }
  const sel = el.querySelector('#mapsel');
  if (!best) { MV.sel = null; sel.style.display = 'none'; drawMap(); return; }
  MV.sel = best.town || null; drawMap();
  const dist = Math.round(Math.hypot(best.x - G.P.pos.x, best.z - G.P.pos.z));
  if (best.town) {
    const t = mapData().towns[best.town], cost = travelCost(t), here = dist < 80;
    sel.innerHTML = '<b>' + esc(t.n) + '</b><span>' + dist + ' m away</span>' + (here ? '<span>You are here.</span>' : '<button class="btn" id="mapgo">Travel here — ' + cost + ' gold</button>');
    const b = sel.querySelector('#mapgo'); if (b) b.onclick = () => fastTravel(best.town);
  } else sel.innerHTML = '<b>' + esc(best.n) + '</b><span>' + dist + ' m away</span><span class="hint">Only towns you have visited can be travelled to.</span>';
  sel.style.display = 'flex';
}
function fastTravel(key) {
  const t = mapData().towns[key]; if (!t || G.state !== 'explore') { closeMap(); return; }
  const cost = travelCost(t); if (G.gold < cost) { toast('Not enough gold for the journey.'); return; }
  G.gold -= cost; closeMap(); fade(true); sfx('pick');
  setTimeout(() => {
    const P = G.P; P.pos.set(t.x + 7, 0, t.z + 5); P.pos.y = heightAt(P.pos.x, P.pos.z); P.yaw = Math.atan2(-(t.x - P.pos.x), -(t.z - P.pos.z));
    G.graceT = 6; G.curBiome = ''; G.fKey = ''; syncFollowers(true); updateChunks(P.pos.x, P.pos.z, 40); saveGame(); fade(false);
    banner(t.n, 'You travel the roads and arrive safely.', 2600);
  }, 520);
}
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && G.P) { if (MV.open) closeMap(); else if (!G.paused) openMap(); } else if (e.code === 'Escape' && MV.open) closeMap(); });
function tickMapBtn() {
  let b = null; try { b = $('mapbtn'); } catch (e) {}
  if (!b && typeof document !== 'undefined' && document.body && document.createElement) { try { b = document.createElement('button'); b.id = 'mapbtn'; b.type = 'button'; b.textContent = '⌖ Map'; b.onclick = (e) => { e && e.preventDefault && e.preventDefault(); openMap(); }; b.addEventListener && b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); document.body.appendChild(b); } catch (e) { b = null; } }
  if (b && b.style) { const show = G.P && G.state === 'explore' && !G.cut && !MV.open; b.style.display = show ? 'block' : 'none'; if (b.textContent !== (G.touch ? '⌖ Map' : '⌖ Map (M)')) b.textContent = G.touch ? '⌖ Map' : '⌖ Map (M)'; }
}
{
  const uf = updateFx;
  updateFx = function (dt) { uf(dt); try { tickMapBtn(); } catch (e) {} };
}

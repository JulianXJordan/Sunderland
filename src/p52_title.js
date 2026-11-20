// ---------- title screen, continue recap, settings, autosave ----------
const TITLE_SEED = 'sunderlands-vista';
const TITLE_CSS = `
#title{position:fixed;inset:0;z-index:28;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;align-items:center;
  background:linear-gradient(180deg,rgba(6,8,10,.72) 0%,rgba(6,8,10,0) 30%,rgba(6,8,10,0) 58%,rgba(6,8,10,.82) 100%);
  padding:max(28px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(26px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}
#title.hidden{display:none}
#title .tt-top{text-align:center;opacity:0;animation:ttin 3.2s ease .8s forwards}
#title h1{margin:0;font:700 clamp(38px,9vw,92px)/1 Georgia,'Times New Roman',serif;letter-spacing:.14em;color:#efe2c2;text-shadow:0 2px 0 #000,0 0 28px rgba(255,190,110,.35)}
#title .tt-sub{margin-top:10px;font:italic 15px/1.3 Georgia,serif;color:#cdbf9f;letter-spacing:.06em;opacity:.85}
#title .tt-bot{display:flex;flex-direction:column;align-items:center;gap:10px;opacity:0;animation:ttin 1.6s ease 2.4s forwards}
#title .tt-btn{pointer-events:auto;min-width:220px;padding:12px 22px;font:600 17px/1 Georgia,serif;letter-spacing:.08em;color:#f3e6c8;background:rgba(20,16,12,.62);border:1px solid rgba(220,190,130,.5);border-radius:3px;cursor:pointer}
#title .tt-btn:hover,#title .tt-btn:focus-visible{background:rgba(70,48,24,.75);border-color:#e8c27a;outline:none}
#title .tt-btn:disabled{opacity:.38;cursor:default}
#title .tt-cap{font:13px/1.3 Georgia,serif;color:#e4d6b4;letter-spacing:.05em;text-shadow:0 1px 3px #000;min-height:18px;transition:opacity .8s;margin-bottom:6px;text-align:center}
#ttset{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);pointer-events:auto}
#ttset.hidden{display:none}
#ttset .box{width:min(380px,92vw);background:#16120e;border:1px solid #6a5534;border-radius:4px;padding:18px 18px 14px;color:#e9dcbc;font:14px/1.4 Georgia,serif}
#ttset h3{margin:0 0 12px;font-size:19px;letter-spacing:.08em}
#ttset .rw{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0}
#ttset input[type=range]{width:150px}
#ttset .seg button{padding:5px 9px;margin-left:3px;background:#2a2118;color:#e9dcbc;border:1px solid #5a4630;border-radius:3px;cursor:pointer;font:13px Georgia,serif}
#ttset .seg button.on{background:#7a5a2a;border-color:#e8c27a}
#savedot{position:fixed;right:max(12px,env(safe-area-inset-right,0px));top:max(10px,env(safe-area-inset-top,0px));z-index:26;font:12px Georgia,serif;color:#e8d6a8;background:rgba(0,0,0,.45);padding:4px 9px;border-radius:10px;opacity:0;transition:opacity .6s;pointer-events:none}
#crback{position:absolute;left:max(12px,env(safe-area-inset-left,0px));top:max(10px,env(safe-area-inset-top,0px))}
#gunbtn{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:22;padding:12px 20px;font:600 16px Georgia,serif;color:#fff2d0;background:rgba(90,50,20,.85);border:1px solid #e8c27a;border-radius:6px;display:none}
@keyframes ttin{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
`;
const SFX_KEY = 'sunderlands-sfxvol', CUTS_KEY = 'sunderlands-cuts';
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
G.sfxVol = (() => { const v = parseFloat(lsGet(SFX_KEY)); return isFinite(v) ? clamp(v, 0, 1) : 1; })();
function applySfxVol() { if (SFX.bus && SFX.bus.gain && SFX.bus._v !== G.sfxVol) { SFX.bus.gain.value = 0.9 * G.sfxVol; SFX.bus._v = G.sfxVol; } }
function mkEl(tag, id, html, parent) { const d = document.createElement(tag); if (id) d.id = id; if (html) d.innerHTML = html; (parent || document.body).appendChild(d); return d; }
function titleDom() {
  if (typeof document === 'undefined' || !document.createElement || ($('title') && $('title').classList)) return;
  try { const st = document.createElement('style'); st.textContent = TITLE_CSS; (document.head || document.body).appendChild(st); } catch (e) {}
  mkEl('div', 'title', '<div class="tt-top"><h1>SUNDERLANDS</h1><div class="tt-sub">A broken land. A long road. A story only you will walk.</div></div>' +
    '<div class="tt-bot"><div class="tt-cap" id="ttcap"></div><button class="tt-btn" id="ttnew" type="button">New Game</button><button class="tt-btn" id="ttcont" type="button">Continue</button><button class="tt-btn" id="ttsetb" type="button">Settings</button></div>');
  mkEl('div', 'ttset', '', document.body).classList.add('hidden');
  mkEl('div', 'savedot', 'Saved');
  $('ttnew').onclick = () => { audioCtx(); titleToCreate(); };
  $('ttcont').onclick = () => { audioCtx(); continueGame(); };
  $('ttsetb').onclick = () => { audioCtx(); openSettings(); };
  $('title').addEventListener('pointerdown', () => { audioCtx(); }, { once: true });
  try { const back = document.createElement('button'); back.id = 'crback'; back.className = 'btn alt'; back.type = 'button'; back.textContent = '‹ Title'; back.onclick = () => { $('create').classList.add('hidden'); showTitle(); }; $('create').appendChild(back); } catch (e) {}
}
// ----- settings -----
function openSettings() {
  const box = $('ttset'), gq = G.gfx === undefined ? 1 : G.gfx;
  const seg = (name, vals, cur) => '<span class="seg">' + vals.map(([v, l]) => '<button type="button" data-k="' + name + '" data-v="' + v + '" class="' + (String(cur) === String(v) ? 'on' : '') + '">' + l + '</button>').join('') + '</span>';
  box.innerHTML = '<div class="box"><h3>Settings</h3>' +
    '<div class="rw"><span>Graphics</span>' + seg('gfx', [[0, 'Low'], [1, 'Medium'], [2, 'High']], gq) + '</div>' +
    '<div class="rw"><span>Music</span><input type="range" min="0" max="100" id="stmus" value="' + Math.round((MUS.on ? MUS.vol : 0) * 100) + '"></div>' +
    '<div class="rw"><span>Sound effects</span><input type="range" min="0" max="100" id="stsfx" value="' + Math.round(G.sfxVol * 100) + '"></div>' +
    '<div class="rw"><span>Cutscenes</span>' + seg('cuts', [[1, 'On'], [0, 'Off']], G.cutsOff ? 0 : 1) + '</div>' +
    '<div class="rw"><span>Spoken lines</span>' + seg('voice', [[1, 'On'], [0, 'Off']], G.voice === false ? 0 : 1) + '</div>' +
    '<div class="rw" style="justify-content:flex-end"><button class="tt-btn" type="button" id="stdone" style="min-width:0;padding:9px 18px">Done</button></div></div>';
  box.classList.remove('hidden');
  box.onclick = (e) => {
    const b = e.target.closest && e.target.closest('[data-k]');
    if (e.target.id === 'stdone' || e.target === box) { box.classList.add('hidden'); return; }
    if (!b) return; const k = b.dataset.k, v = +b.dataset.v;
    if (k === 'gfx') setGfx(v); else if (k === 'cuts') setCuts(!v); else if (k === 'voice') setVoice(!!v);
    openSettings();
  };
  $('stmus').oninput = (e) => { const v = +e.target.value / 100; MUS.on = v > 0.01; MUS.vol = Math.max(0.05, v); musicApply(); if (MUS.on) try { musicStart(); } catch (er) {} lsSet('sunderlands-music', JSON.stringify({ on: MUS.on, vol: MUS.vol })); };
  $('stsfx').oninput = (e) => { G.sfxVol = +e.target.value / 100; lsSet(SFX_KEY, String(G.sfxVol)); applySfxVol(); try { sfx('pick'); } catch (er) {} };
}
function setCuts(off) { G.cutsOff = !!off; lsSet(CUTS_KEY, off ? '0' : '1'); }
// settings also reachable from the pause screen
{
  const bp = boot;
  boot = function () {
    bp();
    const cv = lsGet(CUTS_KEY); if (cv !== null) G.cutsOff = cv === '0';
    titleDom();
    try { const p = $('pause'), row = p && p.querySelector && p.querySelector('.dlg'); if (row && !$('pset')) { const b = document.createElement('button'); b.id = 'pset'; b.className = 'btn alt'; b.type = 'button'; b.textContent = 'Settings'; b.onclick = openSettings; row.appendChild(b); } } catch (e) {}
    try { $('cont').onclick = () => { audioCtx(); continueGame(); }; } catch (e) {}
    if (G.renderer && !G.noTitle) startTitle();
  };
}
// ----- the title vista: a quiet world flown over, landmark to landmark -----
function titleShots() {
  const pts = [], seen = new Set(), add = (p) => { if (p && isFinite(p.x) && isFinite(p.z)) pts.push(p); };
  const t0 = townInfo(0, 0); if (t0) add({ x: t0.x, z: t0.z, r: 34, name: t0.name, kind: 'town' });
  for (let ring = 1; ring <= 7 && pts.length < 40; ring++) for (let cx = -ring; cx <= ring; cx++) for (let cz = -ring; cz <= ring; cz++) {
    if (Math.max(Math.abs(cx), Math.abs(cz)) !== ring) continue;
    let l = null; try { l = lmInfo(cx, cz); } catch (e) {}
    if (l && isFinite(l.x)) add({ x: l.x, z: l.z, r: l.sea ? 40 : l.kingdom ? 70 : 44, name: l.name || 'A landmark', kind: l.sea ? 'sea' : l.kingdom ? 'kingdom' : 'lm' });
    const t = townInfo(cx * 1 + 0, cz); if (t && dockInfo(t) && pts.filter((p) => p.kind === 'dock').length < 2) { const d = dockInfo(t); add({ x: d.x1, z: d.z1, r: 40, name: t.name + ' harbour', kind: 'dock', t }); }
  }
  // one of each kind and biome first, near the start
  const out = [];
  for (const p of pts) { const b = BB(biomeAt(p.x, p.z)), k = p.kind === 'lm' ? 'lm:' + b : p.kind; if (seen.has(k)) continue; seen.add(k); p.biome = b; out.push(p); if (out.length >= 9) break; }
  const lr = typeof lairInfo === 'function' && lairInfo(); if (lr) out.splice(Math.min(3, out.length), 0, { x: lr.x, z: lr.z, r: 46, name: lr.name, kind: 'lair' });
  return out;
}
function startTitle() {
  G.titleDemo = true;
  try { startNewGame({ name: 'Wanderer', raceI: 0, clsI: 0, seed: TITLE_SEED, demo: true }); } catch (e) { G.titleDemo = false; $('create').classList.remove('hidden'); return; }
  G.pendingChapterCut = false; G.party = [];
  showTitle();
}
function showTitle() {
  if (!G.P || !G.titleDemo) { startTitle(); return; }
  G.state = 'title'; G.paused = false;
  ['hud', 'create', 'menu', 'dialog', 'pause', 'gameover'].forEach((k) => { try { $(k).classList.add('hidden'); } catch (e) {} });
  try { $('banner').style.opacity = '0'; } catch (e) {}
  $('title').classList.remove('hidden');
  $('ttcont').disabled = !hasSave();
  if (G.vm) G.vm.visible = false;
  G.tt = { shots: titleShots(), i: -1, t: 0, d: 10 }; titleNext();
}
function titleNext() {
  const T = G.tt; if (!T || !T.shots.length) return;
  T.i = (T.i + 1) % T.shots.length; T.t = 0;
  const s = T.shots[T.i], P = G.P;
  P.pos.set(s.x, 0, s.z); P.pos.y = heightAt(s.x, s.z);
  T.a0 = (hashStr(s.name + T.i) % 628) / 100; T.dir = T.i % 2 ? 1 : -1;
  try { updateChunks(s.x, s.z, 49); updateTowns(s.x, s.z); updateLandmarks(s.x, s.z); } catch (e) {}
  if (s.kind === 'dock' && s.t && typeof buildDock === 'function' && !DOCKM.has(s.t.key)) try { DOCKM.set(s.t.key, buildDock(dockInfo(s.t))); } catch (e) {}
  try { setBiomeLook(biomeAt(s.x, s.z), true); } catch (e) {}
  const cap = $('ttcap'); if (cap) { cap.style.opacity = '0'; setTimeout(() => { const nm = s.kind === 'town' ? s.name : s.name; cap.textContent = nm + ' · ' + (BIOMES[s.biome || BB(biomeAt(s.x, s.z))] || { n: '' }).n; cap.style.opacity = '1'; }, 700); }
  fade(false);
}
{
  const uc = updateCamera;
  updateCamera = function (dt) {
    if (G.state !== 'title' || !G.tt) return uc(dt);
    const T = G.tt, s = T.shots[T.i]; if (!s) return;
    T.t += dt; const k = T.t / T.d;
    if (T.t > T.d - 0.55 && !T.fading && !$('title').classList.contains('hidden')) { T.fading = true; fade(true); }
    if (T.t >= T.d) { T.fading = false; titleNext(); return; }
    const a = T.a0 + T.dir * k * 0.75, r = s.r * (1.5 + k * 0.5) + 24, gy = Math.max(WL, heightAt(s.x, s.z));
    const cx = s.x + Math.cos(a) * r, cz = s.z + Math.sin(a) * r, cy = Math.max(gy + 16 + k * 10, heightAt(cx, cz) + 8);
    G.camera.position.set(cx, cy, cz); if (G.camera.lookAt) G.camera.lookAt(s.x, gy + 6, s.z);
    if (G.water) { G.water.position.x = cx; G.water.position.z = cz; }
    if (G.vm) G.vm.visible = false;
    try { updateChunks(s.x, s.z, 2); } catch (e) {}
  };
  const mu = musicUpdate;
  musicUpdate = function () { if (G.state === 'title') { G.state = 'menu'; try { mu(); } finally { G.state = 'title'; } return; } return mu(); };
}
function titleToCreate() { $('title').classList.add('hidden'); $('create').classList.remove('hidden'); if (G.state === 'title') G.state = 'menu'; if (G.tt) G.tt.fading = false; fade(false); }
function continueGame() {
  if (!hasSave()) return;
  $('title').classList.add('hidden'); fade(true);
  setTimeout(() => { G.pendingRecap = true; loadGame(); fade(false); }, 450);
}
{
  const sg = startNewGame;
  startNewGame = function (o) {
    const demo = !!(o && o.demo);
    if (!demo) { G.titleDemo = false; G.tt = null; try { $('title').classList.add('hidden'); } catch (e) {} if (typeof refreshDocks === 'function') refreshDocks(); }
    sg(o);
    if (demo) { try { $('hud').classList.add('hidden'); $('banner').style.opacity = '0'; } catch (e) {} }
    else if (G.vm) G.vm.visible = true;
  };
  const sv = saveGame;
  saveGame = function () {
    if (G.titleDemo || G.state === 'title') return;
    const S = G.sail && ext().ship; // a ship at sea is remembered at its home harbour
    if (S && G.sail) { S.at = G.sail.home; S.atName = (townByKey(G.sail.home) || {}).name || S.atName; }
    sv();
    if (S && G.sail) S.at = null;
  };
}
// ----- continue: where you are in the story -----
function compass(dx, dz) { const a = Math.atan2(dx, -dz), i = Math.round(((a + TAU) % TAU) / (TAU / 8)) % 8; return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][i]; }
function recapShots() {
  const P = G.P, ci = G.chapterInfo, h = ci.herald, cal = ci.cal, bk = BB(biomeAt(P.pos.x, P.pos.z)), t = nearestTown(P.pos.x, P.pos.z);
  const lr = (typeof lairInfo === 'function' && lairInfo()) || G.lair, ld = lr ? Math.hypot(lr.x - P.pos.x, lr.z - P.pos.z) : 0;
  const q = (G.quests || []).find((x) => x.id === G.track) || (G.quests || [])[0];
  let qt = ''; if (q) { let pr = ''; try { pr = progressText(q) || ''; } catch (e) {} qt = 'Your task: ' + q.title + (pr ? ' — ' + pr : '') + '.'; }
  const where = 'You stand in the ' + (BIOMES[bk] ? BIOMES[bk].n : 'wilds') + (t ? ', ' + (Math.hypot(t.x - P.pos.x, t.z - P.pos.z) < 80 ? 'in ' : 'near ') + t.name : '') + '.';
  const party = G.party.length ? ' ' + G.party.map((c) => c.name.split(' ')[0]).join(', ') + (G.party.length > 1 ? ' travel' : ' travels') + ' with you.' : ' You travel alone.';
  const shots = [
    { cam: camOrbit(P.pos.x, P.pos.z, 11, 5, P.yaw + 1.2, P.yaw + 2.0, 1.5), line: 'Chapter ' + G.chapter + ': ' + cap(cal.name) + '. ' + where + party, d: 5.2 },
  ];
  if (lr) { const ly = heightAt(lr.x, lr.z); shots.push({ cam: (k) => { const e = k * k * (3 - 2 * k), x = lerp(P.pos.x, lr.x, 0.15 + e * 0.6), z = lerp(P.pos.z, lr.z, 0.15 + e * 0.6); return [x, Math.max(heightAt(x, z), WL) + 34 + e * 20, z, lr.x, ly + 8, lr.z]; }, line: h.full + ' still waits at ' + h.lair + ', about ' + Math.round(ld / 10) * 10 + ' paces to the ' + compass(lr.x - P.pos.x, lr.z - P.pos.z) + '.', d: 5.4 }); }
  if (qt) shots.push({ cam: camClose(heroActor(), 0.6, 3.2), who: P.ch.name, line: qt, col: '#e8d8b0', d: clamp(2 + qt.length * 0.05, 3.5, 7) });
  else shots.push({ cam: camClose(heroActor(), 0.6, 3.2), who: P.ch.name, line: 'No task in hand. The road, then — and whatever waits on it.', col: '#e8d8b0', d: 3.6 });
  return shots;
}
{
  const ue = updateExplore;
  updateExplore = function (dt) {
    ue(dt);
    if (G.pendingRecap && !G.cut && G.state === 'explore') { G.pendingRecap = false; if (!G.cutsOff) try { playCut(recapShots(), () => banner('Welcome back', G.P.ch.name + ' returns to the road.', 3000)); } catch (e) {} }
  };
}
// ----- autosave: in towns and at camp -----
G.asT = 0;
function autoSave(why) {
  if (G.titleDemo || !G.P || G.cut || G.inArena) return false;
  saveGame(); G.lastAuto = why;
  const d = typeof document !== 'undefined' && $('savedot'); if (d && d.style) { d.textContent = 'Saved' + (why ? ' · ' + why : ''); d.style.opacity = '1'; setTimeout(() => { d.style.opacity = '0'; }, 1600); }
  return true;
}
{
  const uf = updateFx;
  updateFx = function (dt) {
    uf(dt); applySfxVol();
    if (!G.P || G.titleDemo) return;
    G.asT -= dt;
    const st = G.state;
    if (st === 'camp') { if (!G.wasCamp) { G.wasCamp = true; G.asT = 30; autoSave('camp'); } return; }
    G.wasCamp = false;
    if (st !== 'explore' || G.sail) { G.inTownAS = false; return; }
    G.asChk = (G.asChk || 0) - dt; if (G.asChk > 0) return; G.asChk = 0.5;
    const P = G.P, t = nearestTown(P.pos.x, P.pos.z), inT = !!t && Math.hypot(t.x - P.pos.x, t.z - P.pos.z) < 75;
    if (inT && !G.inTownAS) { G.inTownAS = true; G.asT = 30; autoSave(t.name); }
    else if (inT && G.asT <= 0) { G.asT = 30; autoSave(t.name); }
    else if (!inT) G.inTownAS = false;
  };
}

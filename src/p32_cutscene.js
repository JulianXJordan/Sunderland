// ---------- procedural cutscenes: close-ups, dialogue, narration, skip ----------
// shot: { d, cam(t) -> [px,py,pz, lx,ly,lz], who, line, col, voice }
function cutUI() {
  let u = null; try { u = $('cutui'); } catch (e) { u = null; }
  if (u || typeof document === 'undefined' || !document.body || !document.createElement) return u;
  try {
    u = document.createElement('div'); u.id = 'cutui';
    u.innerHTML = '<div class="lb lbt"></div><div class="lb lbb"></div><button type="button" id="cutskip">Skip ›</button><div id="cutcap"><b id="cutwho"></b><span id="cuttxt"></span><i id="cutnext">▸</i></div>';
    document.body.appendChild(u);
    const sk = u.querySelector('#cutskip');
    sk.onclick = (e) => { e.stopPropagation(); endCut(true); };
    u.onclick = () => { if (G.cut) nextShot(); };
    u.addEventListener('touchend', (e) => { if (e.target && e.target.id === 'cutskip') return; e.preventDefault(); if (G.cut) nextShot(); }, { passive: false });
  } catch (e) { u = null; }
  return u;
}
function playCut(shots, onEnd, o) {
  shots = (shots || []).filter(Boolean);
  if (!shots.length) { if (onEnd) onEnd(); return; }
  for (const s of shots) if (!s.d) s.d = s.line ? clamp(1.6 + s.line.length * 0.052, 2.6, 9) : 2.6;
  if (G.cut && G.cut.hero && G.cut.hero.g.parent) G.cut.hero.g.parent.remove(G.cut.hero.g); // never leave a stand-in behind
  G.cut = { shots, i: -1, t: 0, onEnd, o: o || {}, actors: [] };
  try { document.exitPointerLock && document.exitPointerLock(); document.body.classList.add('incut'); } catch (e) {}
  const u = cutUI(); if (u && u.style) u.style.display = 'block';
  // the hero has no body in first person: stand one in for the scene
  try {
    const P = G.P, hm = buildHumanoid(heroOpts(P.ch));
    hm.g.position.set(P.pos.x, P.pos.y, P.pos.z); hm.g.rotation.y = P.yaw;
    (G.inArena ? G.combatGroup : G.scene).add(hm.g); G.cut.hero = hm;
  } catch (e) { G.cut.hero = null; }
  if (G.vm) G.vm.visible = false;
  nextShot();
}
function nextShot() {
  const c = G.cut; if (!c) return;
  c.i++; c.t = 0;
  if (c.i >= c.shots.length) { endCut(false); return; }
  const s = c.shots[c.i];
  if (s.fn) try { s.fn(); } catch (e) {}
  let who = null, txt = null; try { who = $('cutwho'); txt = $('cuttxt'); } catch (e) {}
  if (who) { who.textContent = s.who || ''; who.style.color = s.col || '#e8d8b0'; who.style.display = s.who ? 'block' : 'none'; }
  if (txt) { txt.textContent = ''; txt.className = s.who ? '' : 'narr'; }
  c.typed = 0;
  if (s.line) { hush(); if (s.voice !== false) speak(s.line, s.voice || (s.who ? { name: s.who } : { name: 'narrator', race: { sc: 1.05 } }), false); }
  if (s.boom) { G.shake = Math.max(G.shake || 0, s.boom); sfx('boom'); }
}
function endCut(skipped) {
  const c = G.cut; if (!c) return;
  G.cut = null; hush();
  try { document.body.classList.remove('incut'); } catch (e) {}
  let u = null; try { u = $('cutui'); } catch (e) {}
  if (u && u.style) u.style.display = 'none';
  if (c.hero && c.hero.g.parent) c.hero.g.parent.remove(c.hero.g);
  if (G.vm) G.vm.visible = true;
  if (c.onEnd) c.onEnd(skipped);
}
function tickCut(dt) {
  const c = G.cut; if (!c) return;
  const s = c.shots[c.i]; if (!s) return;
  c.t += dt;
  if (s.line) {
    const n = Math.min(s.line.length, Math.floor(c.t * 46));
    if (n !== c.typed) { c.typed = n; let txt = null; try { txt = $('cuttxt'); } catch (e) {} if (txt) txt.textContent = s.line.slice(0, n); }
  }
  if (c.hero) animateModel(c.hero, G.time, 0, dt);
  if (c.t >= s.d) nextShot();
}
{
  const uc = updateCamera;
  updateCamera = function (dt) {
    uc(dt);
    const c = G.cut; if (!c) return;
    const s = c.shots[c.i]; if (!s || !s.cam) return;
    const k = clamp(c.t / s.d, 0, 1), v = s.cam(k), cam = G.camera;
    cam.position.set(v[0], v[1], v[2]);
    if (cam.lookAt) cam.lookAt(v[3], v[4], v[5]);
  };
  const up = updatePlayer;
  updatePlayer = function (dt) { if (G.cut) return; up(dt); };
  const ucb = updateCombat;
  updateCombat = function (dt) {
    if (G.cut) { for (const e of G.enemies) if (!e.dead) syncEnt(e, dt); for (const a of G.allies) if (!a.dead) syncEnt(a, dt); return; }
    ucb(dt);
  };
  const ux = updateExplore;
  updateExplore = function (dt) { if (G.cut) { G.graceT = Math.max(G.graceT, 4); return; } ux(dt); };
  const uf = updateFx;
  updateFx = function (dt) { uf(dt); tickCut(dt); };
}
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => {
  if (!G.cut) return;
  if (e.code === 'Escape') { endCut(true); e.preventDefault(); }
  else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') { nextShot(); e.preventDefault(); }
}, true);
// ----- camera moves -----
const headOf = (e) => ({ x: e.pos ? e.pos.x : e.g.position.x, y: (e.pos ? e.pos.y : e.g.position.y) + (e.h || 2.2) * 0.86 + (e.flyH || 0), z: e.pos ? e.pos.z : e.g.position.z });
function heroActor() { const P = G.P; return { pos: P.pos, h: 2.3 * (P.ch.race.sc || 1), yaw: P.yaw, name: P.ch.name }; }
function camClose(e, side, dist) { // a face close-up, drifting in a little
  side = side || 0.5; dist = dist || 2.4;
  return (k) => {
    const h = headOf(e), yaw = e.yaw || 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), d = dist * (e.h > 4 ? e.h / 2.6 : 1) * (1 - 0.12 * k);
    return [h.x + fx * d + rx * side * d * 0.5, h.y + 0.1 - 0.05 * k, h.z + fz * d + rz * side * d * 0.5, h.x, h.y - 0.05, h.z];
  };
}
function camLow(e) { // looking up at something huge
  return (k) => { const h = headOf(e), yaw = e.yaw || 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw), d = Math.max(9, e.h * 2.2); return [e.pos.x + fx * d + Math.cos(k * 1.2) * 2, e.pos.y + 0.8, e.pos.z + fz * d + Math.sin(k * 1.2) * 2, h.x, h.y * 0.9 + e.pos.y * 0.1, h.z]; };
}
function camOrbit(cx, cz, r, hgt, a0, a1, ly) {
  return (k) => { const a = lerp(a0, a1, k), gy = groundY(cx, cz); return [cx + Math.cos(a) * r, gy + hgt, cz + Math.sin(a) * r, cx, gy + (ly || 1.4), cz]; };
}
function camOver(a, b) { // over a's shoulder toward b
  return (k) => { const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, h = headOf(a), t = headOf(b); return [a.pos.x - ux * 2.4 - uz * 1.1, h.y + 0.35, a.pos.z - uz * 2.4 + ux * 1.1 + k * 0.4 * ux, t.x, t.y - 0.3, t.z]; };
}
function camDolly(from, to, look) { return (k) => { const e = k * k * (3 - 2 * k); return [lerp(from[0], to[0], e), lerp(from[1], to[1], e), lerp(from[2], to[2], e), look[0], look[1], look[2]]; }; }
function faceEach(list, tx, tz) { for (const e of list) if (e && e.pos) { e.yaw = Math.atan2(-(tx - e.pos.x), -(tz - e.pos.z)); if (e.mesh) e.mesh.rotation.y = e.yaw; } }
// ----- words -----
const CUT_RNG = () => new RNG((Date.now() ^ (Math.random() * 1e9)) & 0xfffffff);
function partyVoices() { return G.allies.filter((a) => a.kind === 'ally' && !a.dead); }
function fill(t, o) { return t.replace(/\{(\w+)\}/g, (m, k) => (o[k] !== undefined ? o[k] : m)); }
const L_WAR_FOE = ['{F} does not bargain with sellswords. Lay down that blade, {H}, or be buried with it.', 'You wear the wrong colours on the wrong field, {H}. {F} remembers its enemies.', 'Every soldier here has a name and an oath. You have neither. Forward!', 'The {R} have bled us for the last time. Today the ground drinks their blood instead.'];
const L_WAR_FRIEND = ['Shields together! {F} holds this ground or no one walks home!', 'There they are. Pick a face, and remember it when it falls.', 'The {R} came for a fight. Let us be generous.', '{H}! Good — another blade. Stay on our flank and do not stop moving.'];
const L_DARK_INTRO = ['We are the chosen of {F}. Four blades, one purpose — and your name has been written on all of them.', 'They told us you were dangerous. They did not tell us you were this small.', 'The price on your head was too low, {H}. We came for the pleasure of it.', '{F} sends its regards. We are what it sends when it is finished asking.'];
const L_DARK_EACH = ['{N}. Remember the name — it is the last one you will learn.', 'I am {N}. Kneel, and I will make it quick.', '{N}. I have broken better heroes than you.', '{N}. Run, if it helps.'];
const L_FEAR = ['Those are not soldiers. Those are what soldiers have nightmares about.', 'Steady. Even legends bleed.', 'I know that crest. Nobody who met them has ever described it twice.', 'Whatever happens — do not let them split us up.'];
const L_COL_NARR = ['The ground lifts. Something older than the road beneath your feet stands up.', 'For a moment it looks like a hill. Then the hill opens its eyes.', 'Birds fall silent across the whole valley. The thing that rises has no use for birds.'];
const L_COL_VOICE = ['…SMALL… THINGS… YOU WALK… ON MY… SLEEP…', '…I HAVE EATEN… KINGDOMS… FOR LESS…', '…THE SKY… REMEMBERS ME… DOES IT… REMEMBER… YOU…'];
const L_AWE = ['By every god that ever died — look at the size of it.', 'We do not have enough arrows for that. We do not have enough of anything for that.', 'Aim for the joints. Aim for the eyes. Aim for anything.', 'If we live through this, the first round is mine.'];
const L_DEPTH_NARR = ['Beneath {L} the stairs go down further than they should. The air tastes of copper and old prayers.', 'The {L} was never a ruin. It was a lid — and someone has lifted it.', 'Torches gutter as you pass. Below, something has been counting the chambers — {N} of them — waiting for company.'];
const L_DEPTH_PARTY = ['{N} chambers. Pace yourselves — and mark every camp.', 'I can hear something breathing down there. Something big.', 'Whatever built this did not build it for people.', 'Stay close. Echoes lie down here.'];
const L_HERALD = ['So the little ember came all this way to be snuffed. I am {B}, and {C} is my gift to this world.', 'Do you know what {C} is, {H}? It is mercy. Everything you love will stop hurting.', 'I have watched you burn my children across the land. Come, then. Show me what all that killing taught you.', 'Kneel before {B}. The world has already begun to.'];
const L_HERO_RESOLVE = ['Not today.', 'Then let it end here, with you.', 'You talk too much for something about to die.', 'For everyone you took.'];
function partyLine(pool, o) { const a = partyVoices()[Math.floor(Math.random() * Math.max(1, partyVoices().length))]; if (!a) return null; return { a, line: fill(CUT_RNG().pick(pool), o) }; }
// ----- scenes -----
function battleCut(pack) {
  const P = G.P, hero = heroActor(), H = P.ch.name.split(' ')[0], foes = G.enemies.filter((e) => !e.dead), lead = foes.find((e) => e.boss || e.colossal) || foes[0], party = partyVoices(), shots = [], r = CUT_RNG();
  if (!lead) return shots;
  faceEach(foes, P.pos.x, P.pos.z); faceEach(party, lead.pos.x, lead.pos.z);
  let cx = 0, cz = 0; for (const e of foes) { cx += e.pos.x; cz += e.pos.z; } cx /= foes.length; cz /= foes.length;
  const say = (e, line, col) => ({ cam: camClose(e, r.chance(0.5) ? 0.5 : -0.5), who: e.name, line, col: col || '#ffb090', voice: e.hero || e });
  if (pack.enc === 'war') {
    const s = warSides(pack), F = FAC[s[1]], Fr = FAC[s[0]], ally = G.allies.find((a) => a.temp);
    shots.push({ cam: camOrbit((cx + P.pos.x) / 2, (cz + P.pos.z) / 2, 26, 9, -0.6, 0.3, 1), line: 'Two banners on one field: ' + Fr.n + ' and ' + F.n + '. Neither came to leave.' });
    shots.push(say(lead, fill(r.pick(L_WAR_FOE), { F: F.n, H, R: Fr.short }), F.col));
    if (ally) shots.push({ cam: camClose(ally, -0.5), who: ally.name, line: fill(r.pick(L_WAR_FRIEND), { F: Fr.n, H, R: F.short }), col: Fr.col, voice: ally.ch || ally });
    shots.push({ cam: camOver(hero, lead), who: null, line: 'Steel rings on steel as both lines lower their spears.' });
  } else if (pack.enc === 'dark') {
    const F = FAC[pack.fid];
    shots.push({ cam: camOrbit(cx, cz, 14, 2.4, 1.2, 0.4, 2), line: 'Four figures stand where the road should be. The air around them is wrong.', boom: 0.12 });
    shots.push(say(lead, fill(r.pick(L_DARK_INTRO), { F: F.n, H }), F.col));
    foes.slice(1, 4).forEach((e) => shots.push(Object.assign(say(e, fill(r.pick(L_DARK_EACH), { N: e.name }), F.col), { d: 2.8 })));
    const pl = partyLine(L_FEAR, {}); if (pl) shots.push({ cam: camClose(pl.a, 0.6), who: pl.a.name, line: pl.line, col: '#9ff0b0', voice: pl.a.ch });
    shots.push({ cam: camOver(hero, lead), who: H, line: r.pick(L_HERO_RESOLVE), col: '#ffe08a', voice: P.ch });
  } else if (pack.enc === 'colossus') {
    shots.push({ cam: camOrbit(lead.pos.x, lead.pos.z, 60, 22, -0.9, -0.3, lead.h * 0.5), line: r.pick(L_COL_NARR), boom: 0.35 });
    shots.push({ cam: camLow(lead), who: lead.name.split(',')[0], line: r.pick(L_COL_VOICE), col: '#ff6a9a', voice: { name: lead.name, race: { sc: 2.2 } }, boom: 0.25 });
    const pl = partyLine(L_AWE, {}); if (pl) shots.push({ cam: camClose(pl.a, -0.6), who: pl.a.name, line: pl.line, col: '#9ff0b0', voice: pl.a.ch });
    shots.push({ cam: camDolly([P.pos.x, P.pos.y + 1.2, P.pos.z + 6], [P.pos.x, P.pos.y + 2, P.pos.z + 1.5], [lead.pos.x, lead.pos.y + lead.h * 0.6, lead.pos.z]), who: H, line: r.pick(['Everything dies. Even mountains.', 'Big target. Hard to miss.', 'Then we climb.']), col: '#ffe08a', voice: P.ch });
  } else if (pack.mega) {
    const L = pack.dg.name.replace('Depths of ', '');
    shots.push({ cam: camOrbit(0, 0, 24, 12, 0, 1.1, 0), line: fill(r.pick(L_DEPTH_NARR), { L, N: pack.rooms }) });
    shots.push({ cam: camClose(lead, 0.4), who: null, line: 'Something stirs at the edge of the torchlight — the first of the Depths’ keepers.' });
    const pl = partyLine(L_DEPTH_PARTY, { N: pack.rooms }); if (pl) shots.push({ cam: camClose(pl.a, 0.5), who: pl.a.name, line: pl.line, col: '#9ff0b0', voice: pl.a.ch });
    shots.push({ cam: camOrbit(0, 0, 9, 4, 2.4, 1.6, 1.8), who: null, line: 'Far below, ' + pack.bossFam.name + ' waits in the last chamber.' });
  } else if (pack.boss) {
    const ci = G.chapterInfo, B = ci.herald.full;
    shots.push({ cam: camOrbit(lead.pos.x, lead.pos.z, 30, 14, 0.8, 1.6, 2), line: 'At ' + ci.herald.lair + ', the source of ' + ci.cal.name + ' waits for you at last.', boom: 0.2 });
    shots.push({ cam: camLow(lead), who: B, line: fill(r.pick(L_HERALD), { B, C: ci.cal.name, H }), col: '#d9a8ff', voice: lead });
    const comp = party.find((a) => a.comp && a.comp.grudge);
    if (comp) shots.push({ cam: camClose(comp, -0.5), who: comp.name, line: comp.comp.grudge.replace('I would like to see', 'Today I will see'), col: '#9ff0b0', voice: comp.ch });
    shots.push({ cam: camOver(hero, lead), who: H, line: r.pick(L_HERO_RESOLVE), col: '#ffe08a', voice: P.ch });
  }
  return shots;
}
function wantsCut(pack, keep) {
  if (!pack || keep === true) return false;
  return pack.enc === 'war' || pack.enc === 'dark' || pack.enc === 'colossus' || !!pack.mega || !!pack.boss;
}
{
  const ba = beginArena;
  beginArena = function (keep) {
    ba(keep);
    const pack = G.encPack;
    if (!wantsCut(pack, keep) || G.cutsOff) return;
    // bring the first wave on now so it can be filmed
    if (G.waveI === 0 && G.waves.length) { spawnWave(); G.waveI++; G.waveT = 1.6; for (const e of G.enemies) if (e.ai) { e.ai.st = 'chase'; e.ai.t = 0; } }
    G.timers.push({ t: 0, fn: () => {} });
    playCut(battleCut(pack), () => { banner('Fight!', '', 1200); });
  };
}
// the opening of every chapter: the story so far, told over the land
function chapterCut() {
  const P = G.P, ci = G.chapterInfo, text = ci.text || [], L = G.lair || { x: P.pos.x + 200, z: P.pos.z }, shots = [];
  const dx = L.x - P.pos.x, dz = L.z - P.pos.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, gy = heightAt(P.pos.x, P.pos.z);
  shots.push({ cam: camDolly([P.pos.x - ux * 30, gy + 30, P.pos.z - uz * 30], [P.pos.x - ux * 12, gy + 16, P.pos.z - uz * 12], [P.pos.x + ux * 80, gy + 6, P.pos.z + uz * 80]), who: null, line: 'Chapter ' + G.chapter + ': ' + cap(ci.cal.name) + '.' });
  text.forEach((p, i) => {
    const a0 = Math.atan2(uz, ux) + Math.PI + i * 0.9;
    shots.push({ cam: camOrbit(P.pos.x + ux * i * 14, P.pos.z + uz * i * 14, 22 + i * 6, 9 + i * 3, a0, a0 + 0.5, 3), who: null, line: p });
  });
  shots.push({ cam: camDolly([P.pos.x + ux * 4, gy + 3, P.pos.z + uz * 4], [P.pos.x + ux * 30, gy + 12, P.pos.z + uz * 30], [L.x, heightAt(L.x, L.z) + 30, L.z]), who: null, line: 'Far away, at ' + ci.herald.lair + ', ' + ci.herald.full + ' is waiting. Follow the beacon.' });
  return shots;
}
{
  const sc = setupChapter;
  setupChapter = function () { sc(); G.pendingChapterCut = !G.restoring; };
  const ux = updateExplore;
  updateExplore = function (dt) {
    ux(dt);
    if (G.pendingChapterCut && !G.cut && !G.paused && G.state === 'explore') {
      G.pendingChapterCut = false;
      if (G.cutsOff) return;
      playCut(chapterCut(), () => banner('Chapter ' + G.chapter, cap(G.chapterInfo.cal.name), 3600));
    }
  };
  const sg = startNewGame;
  startNewGame = function (o) { G.restoring = !!(o && o.restore); sg(o); G.restoring = false; };
  const la = leaveArena;
  leaveArena = function () { if (G.cut) endCut(true); la(); };
}

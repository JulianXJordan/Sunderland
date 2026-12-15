// ---------- touch controls: joystick, look-drag, attack/interact ring ----------
const TCH = { joyId: -1, lookId: -1, lx: 0, ly: 0, jx: 0, jy: 0, built: false };
function enableTouch() {
  if (G.touch) return;
  G.touch = true;
  document.body.classList.add('touch');
  const k = $('keyhint');
  if (k) k.textContent = 'Touch: left thumb moves (push to the edge to sprint outside battle), drag the right side to look, the big button attacks and talks to people, ring buttons cast skills. Aim assist helps you hit.';
  layoutTouch();
}
function layoutTouch() {
  // portrait phones: size by width (the old width/720 rule shrank every button to 70% = 31px); landscape keeps the old rule
  const u = innerHeight > innerWidth ? clamp(innerWidth / 390, 0.92, 1.1) : clamp(Math.min(innerHeight / 400, innerWidth / 720), 0.8, 1.1);
  const t = $('tact'); if (t) t.style.transform = 'scale(' + u.toFixed(2) + ')';
  idleJoy();
}
function idleJoy() {
  if (TCH.joyId >= 0) return;
  setJoyBase(Math.max(86, innerWidth * 0.13), innerHeight - Math.max(96, innerHeight * 0.26));
}
function setJoyBase(x, y) {
  const b = $('jbase'); if (!b) return;
  b.style.left = (x - 62) + 'px'; b.style.top = (y - 62) + 'px';
  TCH.bx = x; TCH.by = y;
}
function joyMove(x, y) {
  const dx = x - TCH.bx, dy = y - TCH.by, d = Math.hypot(dx, dy), R = 58;
  const kn = $('jknob'), c = Math.min(d, R);
  const ox = d > 0 ? (dx / d) * c : 0, oy = d > 0 ? (dy / d) * c : 0;
  if (kn) kn.style.transform = 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px)';
  const k = Math.min(1, d / R), m = k < 0.14 ? 0 : (k - 0.14) / 0.86;
  G.joy = { x: d > 0 ? (dx / d) * m : 0, y: d > 0 ? (-dy / d) * m : 0, m: k };
}
function joyEnd() {
  TCH.joyId = -1; G.joy = null;
  const kn = $('jknob'); if (kn) kn.style.transform = 'translate(0,0)';
  const b = $('jbase'); if (b) b.classList.remove('on');
  idleJoy();
}
function touchAttackDown() {
  const P = G.P; if (!P || G.paused) return;
  const n = G.state === 'explore' ? nearestNpc(P.pos.x, P.pos.z, 3.6) : null;
  if (n) { openDialog(n); return; }
  if (G.state === 'explore') { const l = lmNear(P); if (l) { startEncounter(megaPack(l)); return; } }
  G.mouse.l = true;
}
function assistAim(maxAng) {
  const P = G.P;
  if (!G.touch || !P || !G.enemies) return;
  let best = null, bd = 1e9, by = 0;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.4 || d > 45) continue;
    const ty = Math.atan2(-dx, -dz), a = Math.abs(angDiff(P.yaw, ty));
    if (a < maxAng && d * (1 + a) < bd) { bd = d * (1 + a); best = { ty, d, e }; }
  }
  if (!best) return;
  P.yaw += angDiff(P.yaw, best.ty) * 0.75;
  const pitch = Math.atan2((best.e.pos.y + best.e.h * 0.5) - (P.pos.y + 1.6), best.d);
  P.pitch = clamp(P.pitch + (pitch - P.pitch) * 0.75, -1.3, 1.3);
}
function updateTouchHud() {
  if (!G.touch || !TCH.built) return;
  const P = G.P, ch = P.ch;
  const talk = G.state === 'explore' && !G.paused ? nearestNpc(P.pos.x, P.pos.z, 3.6) || lmNear(P) : null;
  const ab = $('tatk');
  ab.classList.toggle('talk', !!talk);
  ab.firstChild.textContent = talk ? 'TALK' : G.state === 'combat' || G.state === 'victory' ? 'ATTACK' : 'INTERACT';
  const ws = $('tsk').children;
  for (let i = 0; i < 5; i++) {
    const sk = P.kit[i], el = ws[i];
    if (!sk) { el.className = 'tb tsk lock'; el.style.borderColor = ''; el.querySelector('.tl').textContent = 'Lv' + SLOT_LEVELS[i]; el.querySelector('.cd').style.height = '0'; continue; }
    const res = sk.res === 'mana' ? P.mana : P.stam;
    el.className = 'tb tsk' + (res < sk.cost ? ' no' : '');
    el.style.borderColor = EL[sk.el].c;
    el.firstChild.style.background = EL[sk.el].c;
    el.querySelector('.tl').textContent = P.cds[i] > 0 ? P.cds[i].toFixed(P.cds[i] > 9 ? 0 : 1) : sk.name.split(' ').map((w) => w[0]).join('').slice(0, 3);
    el.querySelector('.cd').style.height = (P.cds[i] > 0 ? clamp(P.cds[i] / sk.cd, 0, 1) * 100 : 0) + '%';
  }
  $('tpot').querySelector('.tl').textContent = 'x' + G.potions;
}
function initTouch() {
  const hud = $('hud');
  if (TCH.built) return;
  TCH.built = true;
  const root = document.createElement('div');
  root.id = 'touch';
  let sk = '';
  for (let i = 0; i < 5; i++) {
    const a = (193 - i * 27) * Math.PI / 180, R = 96;
    sk += '<button class="tb tsk" data-i="' + i + '" style="left:' + (43 + R * Math.cos(a) - 22).toFixed(1) + 'px;top:' + (43 - R * Math.sin(a) - 22).toFixed(1) + 'px"><i></i><span class="tl"></span><div class="cd"></div></button>';
  }
  root.innerHTML = '<div id="tlook"></div><div id="jbase"><div id="jknob"></div></div>' +
    '<button id="tmenu" class="tb" aria-label="Menu">&#9776;</button>' +
    '<div id="tact"><button id="tatk" class="tb"><b>ATTACK</b></button><div id="tsk">' + sk + '</div>' +
    '<button id="tguard" class="tb sm" style="left:-132px;top:38px"><span class="tl">GUARD</span></button>' +
    '<button id="tdodge" class="tb sm" style="left:-186px;top:38px"><span class="tl">DODGE</span></button>' +
    '<button id="tpot" class="tb sm" style="left:-240px;top:38px"><span class="tl">x0</span><small>POTION</small></button></div>';
  hud.appendChild(root);

  const zone = $('tlook');
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault(); enableTouch(); G.lastTouch = performance.now();
    if (e.clientX < innerWidth * 0.46 && TCH.joyId < 0) { TCH.joyId = e.pointerId; setJoyBase(clamp(e.clientX, 70, innerWidth - 70), clamp(e.clientY, 70, innerHeight - 70)); $('jbase').classList.add('on'); joyMove(e.clientX, e.clientY); }
    else if (TCH.lookId < 0) { TCH.lookId = e.pointerId; TCH.lx = e.clientX; TCH.ly = e.clientY; }
    try { zone.setPointerCapture(e.pointerId); } catch (err) { /* optional */ }
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId === TCH.joyId) joyMove(e.clientX, e.clientY);
    else if (e.pointerId === TCH.lookId && G.P && !G.paused) {
      const dx = e.clientX - TCH.lx, dy = e.clientY - TCH.ly;
      TCH.lx = e.clientX; TCH.ly = e.clientY;
      G.P.yaw -= dx * 0.0055; G.P.pitch = clamp(G.P.pitch - dy * 0.0055, -1.3, 1.3);
    }
  });
  const up = (e) => { if (e.pointerId === TCH.joyId) joyEnd(); if (e.pointerId === TCH.lookId) TCH.lookId = -1; };
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);

  const press = (id, down, upf) => {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); enableTouch(); G.lastTouch = performance.now(); el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (err) { /* optional */ } if (G.P && (G.state === 'explore' || G.state === 'combat' || G.state === 'victory') && !G.paused) down(); });
    const rel = () => { el.classList.remove('on'); if (upf) upf(); };
    el.addEventListener('pointerup', rel); el.addEventListener('pointercancel', rel);
  };
  press('tatk', touchAttackDown, () => { G.mouse.l = false; });
  press('tguard', () => { G.tGuard = true; }, () => { G.tGuard = false; });
  press('tdodge', () => dodge());
  press('tpot', () => usePotion());
  press('tmenu', () => { if (!G.menuOpen && !G.dialog) openMenu(); });
  const tsk = $('tsk');
  for (let i = 0; i < 5; i++) {
    const b = tsk.children[i];
    if (!b) continue;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); enableTouch(); G.lastTouch = performance.now(); b.classList.add('on'); if (G.P && (G.state === 'combat' || G.state === 'explore') && !G.paused) useSkill(i); });
    const rel = () => b.classList.remove('on');
    b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel);
  }
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') enableTouch(); });
  addEventListener('resize', () => { if (G.touch) layoutTouch(); });
  try { if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) enableTouch(); } catch (e) { /* optional */ }
}

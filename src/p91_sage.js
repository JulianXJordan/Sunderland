// ---------- the Sage of Calamity: after the third calamity he finds you after every one, reads you the prophecy,
// and after the twenty-eighth he opens the way to the Godrealm. Also: remembering everyone you did quests for. ----------
{ // remember who you helped, so they can stand with you at the end
  const cq = completeQuest;
  completeQuest = function (q) {
    try {
      const X = ext(); X.helped = X.helped || {};
      let raceId = null;
      for (const [, b] of TOWNS) for (const n of b.npcs || []) if (n.data && n.data.id === q.giverId) raceId = n.data.raceId;
      const prev = X.helped[q.giverId] || {};
      X.helped[q.giverId] = { name: q.giver, role: q.role, town: (q.at || prev.town || '').replace(/^the /, 'the '), raceId: raceId || prev.raceId || null };
    } catch (e) {}
    return cq(q);
  };
}
const SAGE_VERSE = [
  'When the sky forgets its colour, the fourth shall come, and the shepherds shall count their flocks and come up short.',
  'And the rivers shall run backward to the mountains, asking to be unmade, and the mountains shall say no.',
  'Then a crown shall be offered to the one who does not want it, and they shall set it down in the mud and keep walking.',
  'Hear the bells that no one rings. They are counting. They have always been counting.',
  'The stars shall come down to look at us more closely, and they shall not like what they see.',
  'And the forge shall want for iron, and it shall take the iron from the blood of the willing.',
  'The roots dream, and the dreamers root. Wake none of them before their hour.',
  'When the last clock stops, all the hours will be owed at once.',
  'There shall be a walker among the ruins who is not a ruin. The calamities shall learn the walker’s name.',
  'And every town the walker passes shall keep a candle lit for the walker’s return.',
  'Glass shall remember fire; fire shall forget glass. Only the walker shall remember both.',
  'Seven sit above the twenty-eight, as the hand sits above the knife.',
];
function sageLines(n, H) {
  if (n === 3) return ['You are the one walking through the calamities. I have waited a long time to see you with my own eyes.', 'I am called the Sage of Calamity. There is a prophecy, older than every kingdom: twenty-eight calamities shall plague the physical realm, one after another, until it is ash — or until one soul walks through them all.', 'You have walked through three, ' + H + '. I will find you after each one that follows. Keep walking.'];
  if (n >= 28) return ['Twenty-eight. The prophecy is answered, ' + H + ' — and yet it is not finished.', 'The calamities did not wander into the world on their own. They were fed to it. Seven gods sit above the twenty-eight, as the hand sits above the knife.', 'I have found a way to open a door into their realm. Everyone whose life you touched across the Sunderlands has asked to follow you through it. Step into the portal when you are ready.'];
  const v = SAGE_VERSE[(n - 4) % SAGE_VERSE.length], left = 28 - n;
  const mark = n === 7 ? 'A quarter of the way. The world has begun to notice you.' : n === 14 ? 'Half. Half of the prophecy is behind you, and the half before you is the heavier.' : n === 21 ? 'Three quarters. The calamities whisper your name to one another now.' : n === 27 ? 'One remains. One. Do you feel how quiet the world has become, waiting?' : 'That is ' + n + ' of twenty-eight. ' + left + ' remain.';
  return ['Another falls. I felt it break from the other side of the world.', 'The verse for this one reads: “' + v + '”', mark];
}
const SAGE_REPLY = ['Who are you? How do you keep finding me?', 'Another verse. You could just tell me what comes next.', 'I am still standing, old man.', 'How many of these have you seen come and go?', 'Then I will keep walking.'];
function sageActor(x, z, yaw) {
  const m = buildHumanoid({ skin: '#d8c8b0', cloth: '#2e2440', sc: 1.06, weapon: 'staff', rid: 'human', armor: false, hair: '#e8e8e8', cape: '#1a1428', hs: 2, hood: true }, { name: 'The Sage of Calamity', role: 'sage' });
  m.g.position.set(x, heightAt(x, z), z); m.g.rotation.y = yaw; return { m, pos: m.g.position, h: 2.4, yaw };
}
function sageVisit(n) {
  const P = G.P, X = ext(), H = P.ch.name.split(' ')[0];
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), x = P.pos.x + fx * 5, z = P.pos.z + fz * 5;
  let S = null; try { S = sageActor(x, z, Math.atan2(-(P.pos.x - x), -(P.pos.z - z))); G.scene.add(S.m.g); } catch (e) { S = null; }
  const L = sageLines(n, H), hero = heroActor();
  const shots = [
    { line: n === 3 ? 'A robed figure steps out of nowhere — out of the air itself — leaning on a staff carved with twenty-eight notches.' : 'The Sage of Calamity is waiting for you, as he always is now.', cam: S ? camOrbit(S.pos.x, S.pos.z, 7, 2.6, 0, 0.8, 1.8) : null, fn: () => { if (S) { fxRing({ x: S.pos.x, y: S.pos.y, z: S.pos.z }, 2.4, 0xd9a8ff, 0.8); fxBurst({ x: S.pos.x, y: S.pos.y + 1.2, z: S.pos.z }, 0xd9a8ff, 14, 5); } } },
    { who: 'The Sage of Calamity', col: '#d9a8ff', line: L[0], cam: S ? camClose(S, 0.5, 2.6) : null },
    { who: P.ch.name, col: '#e8d8b0', line: n >= 28 ? 'Gods. Of course there are gods.' : SAGE_REPLY[n % SAGE_REPLY.length], cam: S ? camOver(S, hero) : null },
    { who: 'The Sage of Calamity', col: '#d9a8ff', line: L[1], cam: S ? camClose(S, -0.4, 2.4) : null },
    { who: 'The Sage of Calamity', col: '#d9a8ff', line: L[2], cam: S ? camClose(S, 0.2, 3.2) : null },
  ];
  const done = () => {
    if (S) { fxBurst({ x: S.pos.x, y: S.pos.y + 1.2, z: S.pos.z }, 0xd9a8ff, 18, 6); G.scene.remove(S.m.g); }
    if (n >= 28) { X.realm = X.realm || {}; X.realm.open = true; X.realm.px = x; X.realm.pz = z; portalEnsure(true); banner('The Portal to the Godrealm', 'It stands where the Sage stood. Enter when you are ready.', 4600); saveGame(); }
    else toast('The Sage of Calamity: ' + n + ' of 28 calamities fallen.');
  };
  if (G.cutsOff) { toast('The Sage of Calamity: “' + L[n >= 28 ? 2 : 2] + '”'); done(); } else playCut(shots, done);
}
// ----- the portal stays where the Sage opened it -----
const PORTAL = { g: null, t: 0 };
function portalEnsure(force) {
  const X = ext(), R = X.realm; if (!R || !R.open) return;
  if (PORTAL.g && PORTAL.g.parent && !force) return;
  if (PORTAL.g && PORTAL.g.parent) PORTAL.g.parent.remove(PORTAL.g);
  const g = new THREE.Group(), L = GL0(), x = R.px, z = R.pz, y = heightAt(x, z);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, sx = Math.cos(a) * 6, sz = Math.sin(a) * 6; gP(L, GEO.boulderHi || GEO.box, sx, 2.4, sz, 1.4, 5 + (i % 3), 1.4, '#5a5450', 0, a, 0, 'r'); gG(L, GEO.ico, sx, 5.8 + (i % 3), sz, 0.4, 0.6, 0.4, R.won ? '#ffe0a0' : '#d9a8ff'); }
  gFinish(L, g);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.25, 6, 40), new THREE.MeshBasicMaterial({ color: R.won ? 0xffe0a0 : 0xd9a8ff })); ring.position.y = 3.2; g.add(ring);
  const disc = new THREE.Mesh(GEO.disc, new THREE.MeshBasicMaterial({ color: R.won ? 0xfff0c0 : 0x6a3ab0, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })); disc.scale.setScalar(2.4); disc.position.y = 3.2; g.add(disc);
  const lb = labelSprite(R.won ? 'The Quiet Gate' : 'Portal to the Godrealm', '#d9a8ff'); lb.position.y = 7.6; g.add(lb);
  g.position.set(x, y, z); G.world.add(g); PORTAL.g = g; PORTAL.ring = ring; PORTAL.disc = disc;
}
function portalTick(dt) {
  const X = ext(), R = X.realm, P = G.P;
  if (!R || !R.open) return false;
  PORTAL.t += dt; if (PORTAL.t > 1) { PORTAL.t = 0; portalEnsure(false); }
  if (PORTAL.ring) { PORTAL.ring.rotation.z += dt * 0.8; PORTAL.disc.rotation.z -= dt * 1.4; }
  const near = Math.hypot(P.pos.x - R.px, P.pos.z - R.pz) < 8 && G.state === 'explore' && !G.cut;
  if (near) rlmUI(R.won ? [['Enter the Godrealm again', enterRealm]] : [[(R.slain || []).length ? 'Return to the Godrealm (' + (R.slain || []).length + ' of 7 gods fallen)' : 'Enter the Godrealm', enterRealm]]);
  return near;
}
{
  const ue = updateExplore;
  let wait = 0;
  updateExplore = function (dt) {
    ue(dt);
    if (!G.P || G.realm) return;
    let near = false; try { near = portalTick(dt); } catch (e) {}
    if (!near && RUI_FNS.length) rlmUI([]);
    const X = ext(), beaten = Math.min(28, (G.chapter || 1) - 1);
    X.sage = X.sage || {};
    if (beaten >= 3 && !X.sage[beaten] && !G.cut && G.state === 'explore' && !(G.dialog) && !G.paused) {
      wait += dt;
      if (wait > 5) { wait = 0; for (let i = 3; i <= beaten; i++) X.sage[i] = 1; try { sageVisit(beaten); } catch (e) { console.warn('sage', e); } }
    } else wait = 0;
  };
  // pick the trial back up if the game was saved inside the realm
  const lg = loadGame;
  loadGame = function () { const r = lg.apply(this, arguments); try { const R = ext().realm; if (R && R.inside) setTimeout(() => { if (G.state === 'explore' && !G.realm) enterRealm(); }, 1400); } catch (e) {} return r; };
  const sg = startNewGame;
  startNewGame = function (o) { if (G.realm) { try { rlmRestoreScene(); } catch (e) {} G.realm = null; } PORTAL.g = null; return sg(o); };
  // sandbox: open the portal right here, or skip to the next god from the Haven
  const mc = menuClick;
  menuClick = function (e) {
    const t = e && e.target && e.target.closest && e.target.closest('[data-act]');
    if (t && t.dataset.act === 'godrealm') {
      if (!DEV_MODE) return;
      const X = ext(); X.realm = X.realm || {}; const P = G.P;
      if (G.realm) { const R = G.realm; if (R.phase === 'haven') { X.realm.cp = { g: (R.g + 1) % GODS.length, f: 0 }; R.g = X.realm.cp.g; R.f = 0; rlmBuildWorld(); rlmSetGod(0); rlmToHaven(); toast('Sandbox: ' + GODS[R.g].name + ' now waits beyond the gate.'); } else toast('Finish or flee this fight first.'); return renderMenu('sys'); }
      X.realm.open = true; X.realm.px = P.pos.x - Math.sin(P.yaw) * 10; X.realm.pz = P.pos.z - Math.cos(P.yaw) * 10; portalEnsure(true); toast('Sandbox: the portal to the Godrealm opens ahead of you.'); closeMenu && closeMenu();
      return;
    }
    return mc(e);
  };
}

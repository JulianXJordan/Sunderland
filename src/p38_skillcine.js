// ---------- skill cinematics: transformations, dungeon skills and divine skills get their own short film ----------
const CINE_SHOUT = {
  transform: ['Let it out!', 'Feel what I become!', 'No more holding back!', 'You wanted a monster? Here it is!', 'Blood and bone — change!', 'Run, while you still can.'],
  special: ['{S}! Taste the depths!', 'Something I found in the dark — {S}!', 'The deep remembers. {S}!', '{S}!', 'Let the old stones speak — {S}!'],
  divine: ['By the old light — {S}!', 'Hear me, you forgotten powers!', 'Heaven, open! {S}!', 'This is not my strength. It is older. {S}!', 'Kneel. {S}.'],
};
const CINE_ALLY = {
  transform: ['Gods… is that still you?', 'Remind me never to make you angry.', 'Point that thing at THEM, please.', 'Now THAT is a war cry.', 'I am not cleaning up after this.', 'Go on then — show them!'],
  special: ['Where did you learn that?', 'That was not in any book I have read.', 'Ha! They did not see that coming!', 'Do it again. Do it again!', 'The dungeon taught you well.'],
  divine: ['The light… I can feel it from here.', 'I take back every joke I made about prayer.', 'Something ancient just answered you.', 'Is this what the old songs meant?', 'I think the ground just knelt.', 'Stay close to that — whatever it is.'],
};
const CINE_FOE = {
  transform: ['What in the hells is THAT?', 'It is changing — kill it before it finishes!', 'Nobody said anything about monsters!', 'Hold the line! HOLD THE—', 'That is no ordinary sellsword!'],
  special: ['What sorcery is this?!', 'Cover! Take cover!', 'They have been in the Depths…', 'Do not let them finish that!'],
  divine: ['No… not that light!', 'The gods are on THEIR side?!', 'Run! Everybody run!', 'That power is not meant for mortals!', 'Close your eyes — don’t look at it!'],
};
function cineKind(sk) { return sk.divine ? 'divine' : sk.shape === 'transform' ? 'transform' : sk.special ? 'special' : null; }
function cineActor(c) { return c === G.P ? heroActor() : c; }
function wantsCine(c, sk) {
  if (G.cutsOff || G.cut || G.state !== 'combat' || !G.inArena || G._cineNow) return null;
  const k = cineKind(sk); if (!k) return null;
  if (c !== G.P) { if (c.kind !== 'ally' || k !== 'transform' || Math.random() > 0.5) return null; }
  if (k === 'special') { G.cineSeen = G.cineSeen || new Set(); const id = (c.id || 0) + '|' + sk.name; if (G.cineSeen.has(id)) return null; G.cineSeen.add(id); }
  return k;
}
function skillCine(c, sk, dir, aim, k, cast) {
  const r = CUT_RNG(), A = cineActor(c), isP = c === G.P, col = '#' + elHex(sk.el).toString(16).padStart(6, '0');
  const name = isP ? G.P.ch.name.split(' ')[0] : c.name, gy = groundY(c.pos.x, c.pos.z), ht = (A.h || 2.2);
  const shout = fill(r.pick(CINE_SHOUT[k]), { S: sk.name });
  const a0 = (c.yaw || 0) - Math.PI / 2; // start in front of the caster
  const tx = aim ? aim.x : c.pos.x, tz = aim ? aim.z : c.pos.z;
  const shots = [];
  // 1: the wind-up — a slow push in on the caster, power gathering
  shots.push({ cam: camClose(A, r.chance(0.5) ? 0.55 : -0.55, 2.6), who: name, line: shout, col, voice: isP ? { name: G.P.ch.name, race: G.P.ch.race } : c, d: 2.4, fn: () => { G.cut.pose = { c, k: 'gather', t: 0 }; try { runeCircle(c.pos.x, c.pos.z, 3.2, elHex(sk.el), 3); fxSprite(center(c), EL_TILE[sk.el] !== undefined ? EL_TILE[sk.el] : 12, elHex(sk.el), 3, 2.4); } catch (e) {} } });
  // 2: the release — the skill fires, camera swings wide round the caster and the effect
  const wide = k === 'divine' ? 11 : k === 'transform' ? 7.5 : 9;
  shots.push({ cam: (kk) => { const e = kk * kk * (3 - 2 * kk), a = a0 + 0.3 + e * 1.6, cx = lerp(c.pos.x, (c.pos.x + tx) / 2, 0.6), cz = lerp(c.pos.z, (c.pos.z + tz) / 2, 0.6), rr = wide + e * 3; return [cx + Math.cos(a) * rr, gy + 2.2 + e * 2.5, cz + Math.sin(a) * rr, cx, gy + ht * 0.55, cz]; },
    line: k === 'transform' ? (name + ' becomes ' + ((typeof formNameOf === 'function' ? formNameOf(sk.el) : FORM_NAME[FORM_SHAPE[sk.el] || 'beast']) || 'something terrible') + '.') : sk.name + '.', col, d: 2.6, voice: false,
    fn: () => { G.cut.pose = { c, k: 'release', t: 0 }; G._cineNow = true; try { cast(); } finally { G._cineNow = false; } if (isP && k === 'transform') cineFormStandIn(sk); G.shake = Math.max(G.shake || 0, 0.35); sfx('boom'); } });
  // 3: sometimes someone has something to say about it
  const allies = G.allies.filter((a) => a.kind === 'ally' && !a.dead && !a.down && a !== c), foes = G.enemies.filter((e) => !e.dead && !e.colossal);
  const roll = r.next();
  if (roll < 0.45 && allies.length) { const a = r.pick(allies); faceEach([a], c.pos.x, c.pos.z); shots.push({ cam: camClose(a, -0.5, 2.6), who: a.name, line: r.pick(CINE_ALLY[k]), col: '#9ff0b0', voice: a, d: 2.6 }); }
  else if (roll < 0.8 && foes.length) { const f = r.pick(foes); faceEach([f], c.pos.x, c.pos.z); shots.push({ cam: camClose(f, 0.5, 3), who: f.name, line: r.pick(CINE_FOE[k]), col: '#ff9a8a', voice: f, d: 2.4 }); }
  playCut(shots, (skipped) => { G.cut = null; if (G._cineStand) { const s = G._cineStand; if (s.g.parent) s.g.parent.remove(s.g); G._cineStand = null; } cast(); });
}
function cineFormStandIn(sk) {
  const ct = G.cut; if (!ct || !ct.hero) return;
  try { const m = formModel({ formEl: sk.el, name: G.P.ch.name }); m.g.position.copy(ct.hero.g.position); m.g.rotation.y = ct.hero.g.rotation.y; ct.hero.g.visible = false; (G.inArena ? G.combatGroup : G.scene).add(m.g); G._cineStand = m; fxBurst(center(G.P), elHex(sk.el), 30, 8); } catch (e) {}
}
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    const k = sk && !G._cineNow ? wantsCine(c, sk) : null;
    if (!k) return cs(c, sk, dir, aim);
    let done = false;
    const cast = () => { if (done) return; done = true; cs(c, sk, dir, aim); };
    skillCine(c, sk, dir, aim, k, cast);
    return true;
  };
  // poses: gathering power with arms rising, then thrown forward on release
  const tc = tickCut;
  tickCut = function (dt) {
    tc(dt);
    const ct = G.cut, p = ct && ct.pose; if (!p) return;
    p.t += dt;
    const m = p.c === G.P ? (G._cineStand ? null : ct.hero) : p.c.m; if (!m) { if (G._cineStand) animateModel(G._cineStand, G.time, 0, dt); return; }
    const P = m.parts || {}, set = (o, x, y, z) => { if (o && o.rotation) o.rotation.set(x, y, z); };
    if (!m.rig) { if (m.g) m.g.position.y += Math.sin(p.t * 12) * 0.03; return; }
    if (p.k === 'gather') {
      const e = Math.min(1, p.t / 1.6), sh = Math.sin(p.t * 30) * 0.03 * e;
      set(P.armL, -0.6 - e * 2.2, 0, 0.5 + e * 0.4 + sh); set(P.armR, -0.6 - e * 2.2, 0, -0.5 - e * 0.4 - sh);
      if (m.upper) m.upper.rotation.x = -0.2 * e; if (P.head) P.head.rotation.x = -0.25 * e;
      if (m.g) m.g.position.y += e * 0.25 + sh;
    } else {
      const e = Math.min(1, p.t / 0.25);
      set(P.armL, -1.5, 0, 0.2 * (1 - e)); set(P.armR, -1.5, 0, -0.2 * (1 - e));
      if (m.upper) m.upper.rotation.x = 0.25 * e; if (P.head) P.head.rotation.x = 0.1;
      if (m.g) m.g.position.y += Math.max(0, 0.25 - p.t * 0.4);
    }
  };
  const ba = beginArena;
  beginArena = function (keep) { if (keep !== true) G.cineSeen = new Set(); return ba(keep); };
}

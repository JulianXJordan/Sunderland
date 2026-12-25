// =============================== Addendum 16 §13.2 / §16.2: the sacrifice, filmed ===============================
// Addendum 4 owns the trigger, the Oath, the Mark and the funeral routing; this file is only the film. Major class (~20 s), skippable in fact.
// The film replaces the ordinary mid-fight death scene for a sacrifice only; it never plays twice in a fight (Addendum 4 already allows one sacrifice per fight).
const SAC_FILM = {
  stoic: ['It is all right.', 'This was always — one of the ways.'],
  cheerful: ['Hey — hey. Don\'t make that face.', 'I always wanted — to be the hero. Once.'],
  grim: ['I was always going first.', 'Finish it. Then — mourn me. Not before.'],
  scholar: ['I did the sums. Twice.', 'It was — the right answer. Check my work.'],
  proud: ['Remember —', 'my — name. And spend it well.'],
  wry: ['Well. Somebody had to.', 'Of course — it was me. Of course it was.'],
  devout: ['This is what I was for.', 'Don\'t grieve. I am — so close to the light.'],
  feral: ['Pack first. Always — pack first.', 'Run. Run for me. Run—'],
};
const SAC_HERO_NO = ['No — that was mine. That was MINE to take.', 'Why? Why would you — that was meant for me!', 'Get up. You don\'t get to do this. Get UP.', 'No. No. Not for me. Not like this.'];
const SAC_HERO_RISE = ['Then I finish it. For both of us.', 'You bought this. I will not waste it.', 'Stand back. All of you. This one is mine now.', 'Every step I take from here is yours.'];
const SAC_WITNESS = ['They knew. When they stepped — they knew exactly what it bought.', 'They chose it. Do not take that from them.', 'I saw their face. They were not afraid.', 'That was a choice. Remember it as one.'];
const SAC_MARK = ['A mark settles on the hero like a debt recorded. It will not be the last thing this costs.', 'Something in the hero\'s face changes, and does not change back.', 'The debt is written where only the hero can read it.'];
const SAC_EULOGY = ['{N} stood between me and the blow. I am standing here because {N} is not. Let the stone say that, and say it plainly.', 'I did not ask {N} to die for me. {N} did not ask me either. We bury the bravest of us today.', 'Every day I have left was {N}\'s first. I will spend them well.'];
{
  const rs = resolveSacrifice;
  resolveSacrifice = function (a, src) { try { G._sacFilm = { from: { x: a.pos.x, z: a.pos.z }, src, hero: { x: G.P.pos.x, z: G.P.pos.z } }; } catch (e) {} try { return rs.apply(this, arguments); } finally { G._sacFilm = null; } };
  const dc = deathCut;
  deathCut = function (a, rec) {
    const S = G._sacFilm;
    if (G.canonWorld || G._deathCause !== 'sacrifice' || !S || G.cutsOff) return dc.apply(this, arguments);
    try { return sacrificeCut(a, rec, S); } catch (e) { if (G.dbg) console.log(e); return dc.apply(this, arguments); }
  };
}
function sacrificeCut(a, rec, S) {
  const r = CUT_RNG(), P = G.P, H = P.ch.name, per = (a.ch && a.ch.comp && a.ch.comp.persona) || 'stoic', L = SAC_FILM[per] || SAC_FILM.stoic;
  const src = S.src && S.src.pos ? S.src : null, hx = S.hero.x, hz = S.hero.z, gy = groundY(hx, hz);
  const kx = src ? src.pos.x : hx + 3, kz = src ? src.pos.z : hz;
  const ix = lerp(hx, kx, 0.35), iz = lerp(hz, kz, 0.35); // between the hero and the blow
  const fx = S.from.x, fz = S.from.z, yawToKiller = Math.atan2(kx - ix, kz - iz);
  if (a.bar) a.bar.visible = false;
  const place = (x, z, yaw, run) => { a.pos.x = x; a.pos.z = z; try { a.m.g.visible = true; a.m.g.rotation.set(0, yaw, 0); a.m.g.position.set(x, groundY(x, z), z); if (run) animateModel(a.m, G.time + run * 4, 1, 1 / 60); } catch (e) {} };
  const shots = [];
  // 1. the blow: low on the killer, the strike rising, the hero small in the lower frame
  shots.push({ cam: src ? (k) => { const dx = hx - kx, dz = hz - kz, d = Math.hypot(dx, dz) || 1; return [kx + dx / d * 4.2, groundY(kx, kz) + 0.7, kz + dz / d * 4.2, kx, groundY(kx, kz) + (src.h || 2) * (0.75 + k * 0.2), kz]; } : camClose(heroActor(), 0.5, 3),
    line: 'The blow is already falling.', col: '#e8d8b0', voice: false, d: 2.6, fn: () => { place(fx, fz, Math.atan2(ix - fx, iz - fz)); try { quickSwing(src && src.m, 'slam'); } catch (e) {} } });
  // 2. the interception: they cross the frame at the run and arrive between
  shots.push({ cam: (k) => { const e = Math.min(1, k * 1.25), x = lerp(fx, ix, e), z = lerp(fz, iz, e); place(x, z, e < 1 ? Math.atan2(ix - fx, iz - fz) : yawToKiller + Math.PI, e < 1 ? k : 0); const nx = -(iz - fz), nz = ix - fx, nl = Math.hypot(nx, nz) || 1; return [x + nx / nl * 5, groundY(x, z) + 1.6, z + nz / nl * 5, x, groundY(x, z) + 1.1, z]; },
    who: a.name, line: L[0], col: '#9ff0b0', voice: a, d: 2.2, fn: () => {}, end: () => {} });
  // 3. the fall: their face, turned toward the hero, not the foe
  shots.push({ cam: (k) => { const B = bodyPose(a); return camClose({ pos: { x: B.head.x, y: B.gy, z: B.head.z }, h: 0.55, yaw: Math.atan2(hx - B.head.x, hz - B.head.z) + Math.PI, name: a.name }, 0.5, 2.2)(k); },
    who: a.name, line: L[1], col: '#9ff0b0', voice: a, d: 3.0, fn: () => { G.shake = Math.max(G.shake || 0, 0.45); try { sfx('boom'); fxBurst({ x: ix, y: gy + 1.2, z: iz }, 0xff4a4a, 24, 9); } catch (e) {} a.pos.x = ix; a.pos.z = iz; bodyPose(a); } });
  // 4. the hero arrives: the sprint and the kneel, crossing the ground they just crossed
  const B0 = (() => { try { return bodyPose(a); } catch (e) { return null; } })(), bx = B0 ? B0.torso.x : ix, bz = B0 ? B0.torso.z : iz, dx = bx - hx, dz = bz - hz, dl = Math.hypot(dx, dz) || 1, qx = bx - dx / dl * 1.1, qz = bz - dz / dl * 1.1, kyaw = Math.atan2(-dx, -dz);
  shots.push({ cam: (k) => { const ct = G.cut, e = Math.min(1, k * 1.3), x = lerp(hx, qx, e), z = lerp(hz, qz, e); if (ct && ct.hero) { ct.hero.g.position.set(x, groundY(x, z), z); ct.hero.g.rotation.y = kyaw; ct.dpose = e < 1 ? 'run' : 'kneel'; } bodyPose(a); const px = -dz / dl, pz = dx / dl; return [bx + px * 5.5 - dx / dl * 1.5, gy + 2.2, bz + pz * 5.5 - dz / dl * 1.5, lerp(hx, bx, 0.6), gy + 1.0, lerp(hz, bz, 0.6)]; },
    who: H, line: r.pick(SAC_HERO_NO), col: '#ff8a7a', voice: { name: H, race: P.ch.race }, d: 3.4 });
  const holdK = () => { const ct = G.cut; if (ct && ct.hero) { ct.hero.g.position.set(qx, groundY(qx, qz), qz); ct.hero.g.rotation.y = kyaw; ct.dpose = 'kneel'; } bodyPose(a); };
  // 5. the Mark: close on the hero; no number is ever named
  shots.push({ cam: (k) => { holdK(); return camClose({ pos: { x: qx, y: gy, z: qz }, h: 1.4, yaw: kyaw, name: H }, -0.5, 2.0 - k * 0.3)(k); }, line: r.pick(SAC_MARK), col: '#e8d8b0', voice: false, d: 3.2 });
  // 6. the witness, when a third stands
  const w = G.allies.find((x) => x.kind === 'ally' && x !== a && !x.dead && !x.down && x.comp);
  if (w) { faceEach([w], bx, bz); shots.push({ cam: (k) => { holdK(); return camClose(w, -0.5, 2.6)(k); }, who: w.name, line: r.pick(SAC_WITNESS), col: '#9ff0b0', voice: w, d: 2.6 }); }
  // 7. the return: wide and rising, the killer recovering, the kneeling figure rising last
  shots.push({ cam: (k) => { const ct = G.cut, e = k * k * (3 - 2 * k); if (ct && ct.hero) { ct.hero.g.position.set(qx, groundY(qx, qz), qz); ct.dpose = k > 0.55 ? 'stand' : 'kneel'; } bodyPose(a); const a0 = kyaw + Math.PI / 2; return [qx + Math.cos(a0) * (5 + e * 6), gy + 1.6 + e * 4, qz + Math.sin(a0) * (5 + e * 6), lerp(qx, kx, 0.4), gy + 1.2, lerp(qz, kz, 0.4)]; },
    who: H, line: r.pick(SAC_HERO_RISE), col: '#e8d8b0', voice: { name: H, race: P.ch.race }, d: 3.0 });
  G._sacFilmed = (G._sacFilmed || 0) + 1;
  playCut(shots, () => { try { const B = bodyPose(a); } catch (e) {} if (G.cut) G.cut = null; banner(a.name + ' stepped into the blow', 'They will be remembered', 3200); });
}
// the funeral's eulogy reads the cause: a sacrifice is buried as one
{
  const pc = playCut;
  playCut = function (shots) {
    try {
      if (!G.canonWorld && shots && shots.length > 3) {
        const sac = fallenList().filter((f) => f.sac && !f._eulogised);
        for (const f of sac) { const n = f.name.split(' ')[0]; const s = shots.find((x) => x && x.who === G.P.ch.name && x.col === '#e8d8b0' && typeof x.line === 'string' && x.line.indexOf(n) >= 0 && shots.some((y) => typeof y.line === 'string' && y.line.indexOf('Here lies ' + f.name) === 0));
          if (s) { s.line = fill(new RNG(hashStr(f.name + f.chapter)).pick(SAC_EULOGY), { N: n }); f._eulogised = true; } }
      }
    } catch (e) {}
    return pc.apply(this, arguments);
  };
}

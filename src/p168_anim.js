// =============================== Animation programme, batch A1 (Muse pass 3, Dec 30): clip-driven race bodies ===============================
// Townsfolk and companions outside fights play Muse's clips (idle, idle_v2, an occasional idle2, walk, run) on their race bodies
// instead of being bent into shape by the procedural rig. One shared library serves every body: each clip is baked once per body kind,
// with each bone's motion carried over as a turn in world space from the library's rest pose onto that body's rest pose, so a Minotaur
// or a Fey moves like itself rather than inheriting the human's bone rolls. Fights, attacks, the dead, Low graphics and a missing
// library keep the procedural pose. Switching in or out blends over a quarter second.
// walk_v2 and walk_v4 slide in game (a planted foot keeps ~95–115% of body speed on Orc and Fey bodies in A2, 120–145% after the A7
// patch, against 26–71% for the other walks): left out of assignment until revised
const AN_SKIP = new Set(['walk_v2', 'walk_v4']);
const AN = { st: 0, err: '', urls: ['assets/anim/library.glb.json', 'assets/anim/variants.glb.json'], src: null, clips: {}, baked: {}, spd: {}, n: 0, ms: 0 };
function anOn() { return !G.canonWorld && (G.gfx === undefined || G.gfx >= 1) && typeof THREE.AnimationMixer === 'function'; }
function anLoad() {
  if (AN.st || typeof RC === 'undefined' || RC.st !== 'ready' || typeof fetch !== 'function') return;
  AN.st = 1; let left = AN.urls.length;
  AN.urls.forEach((url, i) => {
    fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)))).then((j) => { const b = atob(j.glb), u = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) u[k] = b.charCodeAt(k); return u.buffer; })
      .then((buf) => RC.V.MeshoptDecoder.ready.then(() => new Promise((ok, no) => RC.loader.parse(buf, '', ok, no))))
      .then((gl) => {
        if (i === 0) AN.src = anRest(gl.scene || gl.scenes[0]); // every library shares the 19-bone contract rig; the pilot's rest is the reference
        for (const c of gl.animations) AN.clips[c.name] = c;
        if (--left === 0 && AN.st === 1) AN.st = AN.src ? 2 : 3;
      })
      .catch((e) => { AN.err = 'load ' + url + ': ' + (e && e.message); if (i === 0) AN.st = 3; else if (--left === 0 && AN.st === 1) AN.st = AN.src ? 2 : 3; });
  });
}
// rest pose of a rig: per contract bone, local and world rotation, local position, parent, and the parent's world rotation
function anRest(root) {
  root.updateMatrixWorld(true);
  const by = {}, R = {}, tp = new THREE.Vector3(), ts = new THREE.Vector3();
  root.traverse((o) => { if (o.isBone) by[o.name.replace(/[^A-Za-z]/g, '')] = o; });
  for (const n of RC_B) {
    const b = by[n]; if (!b) throw new Error('library bone ' + n);
    const wq = new THREE.Quaternion(); b.matrixWorld.decompose(tp, wq, ts);
    const pn = b.parent && b.parent.name.replace(/[^A-Za-z]/g, ''), par = RC_B.indexOf(pn) >= 0 ? pn : null;
    const wp = tp.clone(); R[n] = { q: b.quaternion.clone(), p: b.position.clone(), wq, wp, par, pw: wq.clone().multiply(b.quaternion.clone().invert()) };
    if (par) R[n].lk = R[par].wp.distanceTo(wp) / Math.max(1e-6, b.position.length());
  }
  return R;
}
// bake every library clip for one body kind: sample at 30 fps, carry each bone's world turn from the library rest onto the body rest
function anBake(kind, name) {
  const K = AN.baked[kind] || (AN.baked[kind] = {});
  if (K[name]) return K[name];
  const L = RC.lib[kind], C = AN.clips[name]; if (!L || !AN.src || !C) return null;
  const T = K._T || (K._T = anRest(L.root)), S = AN.src;
  const hipK = T.hips.p.length() / Math.max(1e-4, S.hips.p.length()); // a shorter body bobs less
  const qi = new THREE.Quaternion(), qw = {}, tw = {}, v = new THREE.Vector3(), ip = {}; let hipT = null;
  for (const tr of C.tracks) {
    const [bn, prop] = tr.name.split('.'), n = bn.replace(/[^A-Za-z]/g, '');
    if (prop === 'quaternion' && S[n]) ip[n] = tr.createInterpolant();
    if (prop === 'position' && n === 'hips') hipT = tr.createInterpolant();
  }
  const N = Math.max(2, Math.round(C.duration * 30) + 1), times = new Float32Array(N), Q = {}, HP = new Float32Array(N * 3);
  for (const n of RC_B) Q[n] = new Float32Array(N * 4);
  for (let f = 0; f < N; f++) {
    const t = (f / (N - 1)) * C.duration; times[f] = t;
    for (const n of RC_B) {
      const s0 = S[n], a = ip[n] ? ip[n].evaluate(t) : null, ls = a ? new THREE.Quaternion(a[0], a[1], a[2], a[3]) : s0.q.clone();
      qw[n] = (s0.par ? qw[s0.par].clone() : s0.pw.clone()).multiply(ls);                       // library world rotation now
      const d = qw[n].clone().multiply(qi.copy(s0.wq).invert());                                 // its turn away from rest, in world space
      tw[n] = d.multiply(T[n].wq);                                                               // the same turn on the body
      const lt = (T[n].par ? tw[T[n].par].clone() : T[n].pw.clone()).invert().multiply(tw[n]);  // back to the body's local space
      Q[n][f * 4] = lt.x; Q[n][f * 4 + 1] = lt.y; Q[n][f * 4 + 2] = lt.z; Q[n][f * 4 + 3] = lt.w;
    }
    if (hipT) { // hips height: the library's change from rest, turned into the body's frame and scaled to its height
      const a = hipT.evaluate(t); v.set(a[0] - S.hips.p.x, a[1] - S.hips.p.y, a[2] - S.hips.p.z).applyQuaternion(S.hips.pw).applyQuaternion(qi.copy(T.hips.pw).invert()).multiplyScalar(hipK).add(T.hips.p);
    } else v.copy(T.hips.p);
    HP[f * 3] = v.x; HP[f * 3 + 1] = v.y; HP[f * 3 + 2] = v.z;
  }
  const tracks = RC_B.map((n) => new THREE.QuaternionKeyframeTrack(n + '.quaternion', times, Q[n]));
  tracks.push(new THREE.VectorKeyframeTrack('hips.position', times, HP));
  return (K[name] = new THREE.AnimationClip(name, C.duration, tracks));
}
// a walk or run clip's own speed in the library (m/s on Human M): while a foot is planted it travels backward under the hips at the
// body's speed, so speed = the feet's backward travel ÷ the time they spend travelling backward. Measured once per clip.
function anSpeed(name) {
  if (AN.spd[name] !== undefined) return AN.spd[name];
  const C = AN.clips[name], S = AN.src; if (!C || !S) return (AN.spd[name] = 0);
  const ip = {}; for (const tr of C.tracks) { const [bn, prop] = tr.name.split('.'), n = bn.replace(/[^A-Za-z]/g, ''); if (prop === 'quaternion' && S[n]) ip[n] = tr.createInterpolant(); }
  const N = 60, wq = {}, wp = {}, v = new THREE.Vector3(), Z = { L: [], R: [] };
  for (let f = 0; f < N; f++) {
    const t = (f / N) * C.duration;
    for (const n of RC_B) {
      const s0 = S[n], a = ip[n] ? ip[n].evaluate(t) : null, ls = a ? new THREE.Quaternion(a[0], a[1], a[2], a[3]) : s0.q.clone();
      wq[n] = (s0.par ? wq[s0.par].clone() : s0.pw.clone()).multiply(ls);
      wp[n] = s0.par ? wp[s0.par].clone().add(v.copy(s0.p).multiplyScalar(s0.lk).applyQuaternion(wq[s0.par])) : s0.wp.clone();
    }
    Z.L.push(wp.footL.z - wp.hips.z); Z.R.push(wp.footR.z - wp.hips.z);
  }
  let back = 0, tb = 0;
  for (const s of ['L', 'R']) for (let f = 0; f < N; f++) { const d = Z[s][(f + 1) % N] - Z[s][f]; if (d < 0 && d > -0.3) { back -= d; tb += C.duration / N; } }
  const sp = back / Math.max(1e-3, tb);
  return (AN.spd[name] = sp > 0.3 && sp < 9 ? sp : (/^run/.test(name) ? 3.3 : 1.6));
}
function anRace(kind) { return String(kind).replace(/_[mf]$/, ''); }
function anPick(cat, S, salt, race) {
  const re = new RegExp('^' + cat + '(_v\\d+)?$'), L = Object.keys(AN.clips).filter((n) => re.test(n) && !AN_SKIP.has(n)).sort();
  if (!L.length) return null;
  if (AN.force && AN.force[cat]) return AN.force[cat]; // testing: pin a clip
  const h = typeof hashStr === 'function' ? hashStr(String(S.h) + '|' + salt + '|' + (G.seed || '')) >>> 0 : S.h;
  const pick = L[h % L.length];
  for (const sig of [pick + '_' + race, cat + '_' + race]) if (AN.clips[sig]) return sig; // a race's signature clip wins (idle_v2_duergar, idle_fey)
  return pick;
}
function anMixer(I, kind, S) {
  if (I.an && I.an.kind === kind) return I.an;
  const race = anRace(kind), pick = { idle: anPick('idle', S, 'i', race), walk: anPick('walk', S, 'w', race), run: anPick('run', S, 'r', race), idle2: AN.clips['idle2_' + race] ? 'idle2_' + race : AN.clips.idle2 ? 'idle2' : null };
  if (!pick.idle || !pick.walk || !pick.run) return null;
  for (const n of RC_B) I.by[n].name = n; // bind by the contract names
  const mixer = new THREE.AnimationMixer(I.model), act = {};
  for (const k in pick) { if (!pick[k]) continue; const c = anBake(kind, pick[k]); if (!c) return null; const a = mixer.clipAction(c); a.setEffectiveWeight(0); a.play(); act[k] = a; }
  if (act.idle2) { act.idle2.setLoop(THREE.LoopOnce, 1); act.idle2.clampWhenFinished = true; act.idle2.timeScale = 0; }
  I.an = { kind, mixer, act, pick, w: {}, i2: 5 + ((S.h >>> 4) % 9), i2T: -1, k: 0, from: null, ph: ((S.h >>> 12) % 100) / 100, spd: 0, lp: null,
    nW: anSpeed(pick.walk), nR: anSpeed(pick.run), hipY: (AN.baked[kind]._T || {}).hips ? AN.baked[kind]._T.hips.wp.y : 1, srcHipY: AN.src.hips.wp.y };
  for (const k in act) act[k].time = I.an.ph * act[k].getClip().duration; // townsfolk don't breathe in step
  return I.an;
}
function anUse(m) {
  if (AN.st !== 2 || !anOn() || !m || !m._rc) return false;
  if (G.inArena || m.dead || m.atk > 0 || m.fol > 0 || (m.hp !== undefined && m.hp <= 0)) return false;
  if (typeof CPV !== 'undefined' && CPV.m === m) return false; // the creation preview keeps its posed stance
  return true;
}
function anW(Z, k, v, dt, rate) { const c = Z.w[k] || 0, n = c + (v - c) * Math.min(1, dt * (rate || 8)); Z.w[k] = n; return n; }
function anDrive(m, dt) {
  const S = m._rc, I = S.inst, Z = anMixer(I, S.kind, S); if (!Z) return false;
  if (I._anFrom) { Z.from = I._anFrom; Z.k = 0; I._anFrom = null; }
  rcV(); const P = m.parts, L = I.L, root = I.root;
  // place and scale as the procedural drive does: the body's head where the game's head is
  const bs = m.body.scale, k = Math.max(0.2, (bs.y * (P.head ? P.head.position.y : 2.0)) / L.headY), wx = Math.pow(bs.x / bs.y, 0.6), wz = Math.pow(bs.z / bs.y, 0.6);
  root.position.copy(m.body.position); root.scale.set(k * wx, k, k * wz);
  // speed: measured from how far the body actually moved this frame (not the caller's speed hint), smoothed
  const gp = m.g.position; if (Z.lp) { const sp = Math.hypot(gp.x - Z.lp.x, gp.z - Z.lp.z) / Math.max(1e-3, dt); if (sp < 40) Z.spd += (sp - Z.spd) * Math.min(1, dt * 10); } else Z.lp = new THREE.Vector3();
  Z.lp.copy(gp); if (Z.spd < 0.02) Z.spd = 0;
  // the clips' own speeds, scaled to this body's leg length in the world, set the bands and the play rates so feet stay planted
  // leg length in the world: the posed hips' height above the character's feet (measured, smoothed), against the library's 0.94 m
  m.g.updateMatrixWorld(true); const hw = RCV.v.setFromMatrixPosition(I.by.hips.matrixWorld).y - RCV.v2.setFromMatrixPosition(m.g.matrixWorld).y;
  if (hw > 0.15 && hw < 6) Z.hW = Z.hW ? Z.hW + (hw - Z.hW) * Math.min(1, dt * 2) : hw;
  const legK = clamp((Z.hW || 0.94) / Math.max(0.1, Z.srcHipY), 0.3, 3), nW = Z.nW * legK, nR = Z.nR * legK, v = Z.spd;
  // stand below a fifth of the walk's own speed; walk up to 1.3× it (beyond that a walk looks hurried); run above, over a band of 0.6× walk speed
  const vs = nW * 1.3, still = 1 - clamp(v / (nW * 0.2), 0, 1), run = clamp((v - vs) / (nW * 0.6), 0, 1), walk = (1 - still) * (1 - run), act = Z.act;
  if (act.idle2) { if (Z.i2T < 0 && still > 0.9) { Z.i2 -= dt; if (Z.i2 < 0) { Z.i2T = 0; Z.i2 = 9 + Math.random() * 12; } } if (Z.i2T >= 0) { Z.i2T += dt; if (Z.i2T > act.idle2.getClip().duration || still < 0.5) Z.i2T = -1; } }
  const i2 = anW(Z, 'i2', Z.i2T >= 0 ? 1 : 0, dt, 4), wS = anW(Z, 'still', still, dt, 7), wWk = anW(Z, 'walk', walk, dt, 7), wRn = anW(Z, 'run', run, dt, 7);
  act.idle.setEffectiveWeight(wS * (1 - i2)); if (act.idle2) { act.idle2.setEffectiveWeight(wS * i2); act.idle2.time = Math.max(0, Z.i2T); }
  act.walk.setEffectiveWeight(wWk); act.run.setEffectiveWeight(wRn);
  act.walk.timeScale = clamp(v / nW, 0.45, 1.6); act.run.timeScale = clamp(v / nR, 0.6, 4.5); // play rate = actual speed ÷ the clip's own speed, so planted feet stay planted
  Z.legK = legK; Z.ts = [act.walk.timeScale, act.run.timeScale];
  Z.mixer.update(dt);
  // blend in from whatever pose the body held when it came over to the clips
  if (Z.k < 1) {
    Z.k = Math.min(1, Z.k + dt / 0.25); const e = Z.k * Z.k * (3 - 2 * Z.k);
    if (Z.from) for (const n of RC_B) I.by[n].quaternion.copy(Z.from[n]).slerp(I.by[n].quaternion.clone(), e);
    if (Z.k >= 1) Z.from = null;
  }
  if (typeof feyLift === 'function') feyLift(m); // Fey hover over the clip, as on the procedural path
  // a held weapon rides in the main hand
  if (P.wp && P.wp.visible !== false && P.wp.parent) {
    const H = m.hand || {}, el = H.left ? P.elL : P.elR, hb = I.by[H.left ? 'handL' : 'handR'];
    if (el && hb) {
      m.g.updateMatrixWorld(true);
      const Hw = el.localToWorld(new THREE.Vector3(0, -ARM_L2 * (H.k || 1), 0)), palm = hb.localToWorld(new THREE.Vector3(0, 0.075, 0));
      const wpw = RCV.v.setFromMatrixPosition(P.wp.matrixWorld).add(palm.sub(Hw)); P.wp.position.copy(P.wp.parent.worldToLocal(wpw));
    }
  }
  return true;
}
{
  const rd = rcDrive;
  rcDrive = function (m) {
    if (anUse(m) && m._rc && m._rc.inst) {
      const I = m._rc.inst;
      if (!I.an || !I.an.on) { const from = {}; for (const n of RC_B) from[n] = I.by[n].quaternion.clone(); I._anFrom = from; }
      try {
        const t0 = performance.now(), ok = anDrive(m, m._anDt || 0.016);
        if (ok) { I.an.on = true; AN.ms += performance.now() - t0; AN.n++; return; }
      } catch (e) { AN.err = 'drive: ' + (e && e.message); AN.st = 3; }
    }
    if (m._rc && m._rc.inst && m._rc.inst.an) { const Z = m._rc.inst.an; if (Z.on) { Z.on = false; Z.k = 0; Z.from = null; for (const kk in Z.act) Z.act[kk].setEffectiveWeight(0); } }
    return rd(m);
  };
  const ah = animHuman;
  animHuman = function (m, t, mv, dt) { if (m) { m._anMv = mv || 0; m._anDt = Math.min(dt || 0.016, 0.1); } if (!AN.st) anLoad(); return ah.apply(this, arguments); };
}

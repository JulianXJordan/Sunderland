// =============================== Animation programme, batch A1 (Muse pass 3, Dec 30): clip-driven race bodies ===============================
// Townsfolk and companions outside fights play Muse's clips (idle, idle_v2, an occasional idle2, walk, run) on their race bodies
// instead of being bent into shape by the procedural rig. One shared library serves every body: each clip is baked once per body kind,
// with each bone's motion carried over as a turn in world space from the library's rest pose onto that body's rest pose, so a Minotaur
// or a Fey moves like itself rather than inheriting the human's bone rolls. Fights, attacks, the dead, Low graphics and a missing
// library keep the procedural pose. Switching in or out blends over a quarter second.
const AN = { st: 0, err: '', url: 'assets/anim/library.glb.json', src: null, baked: {}, n: 0, ms: 0, need: ['idle', 'walk', 'run'] };
function anOn() { return !G.canonWorld && (G.gfx === undefined || G.gfx >= 1) && typeof THREE.AnimationMixer === 'function'; }
function anLoad() {
  if (AN.st || typeof RC === 'undefined' || RC.st !== 'ready' || typeof fetch !== 'function') return;
  AN.st = 1;
  fetch(AN.url).then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)))).then((j) => { const b = atob(j.glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; })
    .then((buf) => RC.V.MeshoptDecoder.ready.then(() => new Promise((ok, no) => RC.loader.parse(buf, '', ok, no))))
    .then((gl) => { AN.src = anRest(gl.scene || gl.scenes[0]); AN.clips = {}; for (const c of gl.animations) AN.clips[c.name] = c; AN.st = 2; })
    .catch((e) => { AN.err = 'load: ' + (e && e.message); AN.st = 3; });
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
    R[n] = { q: b.quaternion.clone(), p: b.position.clone(), wq, par, pw: wq.clone().multiply(b.quaternion.clone().invert()) };
  }
  return R;
}
// bake every library clip for one body kind: sample at 30 fps, carry each bone's world turn from the library rest onto the body rest
function anBake(kind) {
  if (AN.baked[kind]) return AN.baked[kind];
  const L = RC.lib[kind]; if (!L || !AN.src) return null;
  const T = anRest(L.root), S = AN.src, out = {};
  const hipK = T.hips.p.length() / Math.max(1e-4, S.hips.p.length()); // a shorter body bobs less
  const qi = new THREE.Quaternion(), qw = {}, tw = {}, v = new THREE.Vector3();
  for (const name in AN.clips) {
    const C = AN.clips[name], ip = {}; let hipT = null;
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
        const s = S[n], a = ip[n] ? ip[n].evaluate(t) : null, ls = a ? new THREE.Quaternion(a[0], a[1], a[2], a[3]) : s.q.clone();
        qw[n] = (s.par ? qw[s.par].clone() : s.pw.clone()).multiply(ls);                       // library world rotation now
        const d = qw[n].clone().multiply(qi.copy(s.wq).invert());                                 // its turn away from rest, in world space
        tw[n] = d.multiply(T[n].wq);                                                              // the same turn on the body
        const lt = (T[n].par ? tw[T[n].par].clone() : T[n].pw.clone()).invert().multiply(tw[n]); // back to the body's local space
        Q[n][f * 4] = lt.x; Q[n][f * 4 + 1] = lt.y; Q[n][f * 4 + 2] = lt.z; Q[n][f * 4 + 3] = lt.w;
      }
      if (hipT) { // hips height: the library's change from rest, turned into the body's frame and scaled to its height
        const a = hipT.evaluate(t); v.set(a[0] - S.hips.p.x, a[1] - S.hips.p.y, a[2] - S.hips.p.z).applyQuaternion(S.hips.pw).applyQuaternion(qi.copy(T.hips.pw).invert()).multiplyScalar(hipK).add(T.hips.p);
      } else v.copy(T.hips.p);
      HP[f * 3] = v.x; HP[f * 3 + 1] = v.y; HP[f * 3 + 2] = v.z;
    }
    const tracks = RC_B.map((n) => new THREE.QuaternionKeyframeTrack(n + '.quaternion', times, Q[n]));
    tracks.push(new THREE.VectorKeyframeTrack('hips.position', times, HP));
    out[name] = new THREE.AnimationClip(name, C.duration, tracks);
  }
  AN.baked[kind] = out; return out;
}
// one mixer per body instance, made on first use
function anMixer(I, kind, S) {
  if (I.an && I.an.kind === kind) return I.an;
  const clips = anBake(kind); if (!clips) return null;
  for (const n of RC_B) I.by[n].name = n; // bind by the contract names
  const mixer = new THREE.AnimationMixer(I.model), act = {};
  for (const k in clips) { const a = mixer.clipAction(clips[k]); a.setEffectiveWeight(0); a.play(); act[k] = a; }
  if (act.idle2) { act.idle2.setLoop(THREE.LoopOnce, 1); act.idle2.clampWhenFinished = true; act.idle2.timeScale = 0; }
  const vI = act.idle_v2 && ((S.h >>> 9) & 1) ? 'idle_v2' : 'idle'; // each character keeps one standing idle for the run
  I.an = { kind, mixer, act, vI, w: {}, i2: 5 + ((S.h >>> 4) % 9), i2T: -1, k: 0, from: null, ph: ((S.h >>> 12) % 100) / 100 };
  for (const k in act) act[k].time = I.an.ph * clips[k].duration; // townsfolk don't breathe in step
  return I.an;
}
function anUse(m) {
  if (AN.st !== 2 || !anOn() || !m || !m._rc) return false;
  if (G.inArena || m.dead || m.atk > 0 || m.fol > 0 || (m.hp !== undefined && m.hp <= 0)) return false;
  if (typeof CPV !== 'undefined' && CPV.m === m) return false; // the creation preview keeps its posed stance
  return true;
}
function anW(Z, k, v, dt, rate) { const c = Z.w[k] || 0, n = c + (v - c) * Math.min(1, dt * (rate || 8)); Z.w[k] = n; return n; }
function anDrive(m, dt, mv) {
  const S = m._rc, I = S.inst, Z = anMixer(I, S.kind, S); if (!Z) return false;
  if (I._anFrom) { Z.from = I._anFrom; Z.k = 0; I._anFrom = null; }
  rcV(); const P = m.parts, L = I.L, root = I.root;
  // place and scale as the procedural drive does: the body's head where the game's head is
  const bs = m.body.scale, k = Math.max(0.2, (bs.y * (P.head ? P.head.position.y : 2.0)) / L.headY), wx = Math.pow(bs.x / bs.y, 0.6), wz = Math.pow(bs.z / bs.y, 0.6);
  root.position.copy(m.body.position); root.scale.set(k * wx, k, k * wz);
  // speed bands as the creatures use them
  const run = clamp((mv - 0.8) / 0.4, 0, 1), walk = clamp(mv / 0.3, 0, 1) * (1 - run), still = 1 - clamp(mv / 0.3, 0, 1), act = Z.act;
  if (act.idle2) { if (Z.i2T < 0 && still > 0.9) { Z.i2 -= dt; if (Z.i2 < 0) { Z.i2T = 0; Z.i2 = 9 + Math.random() * 12; } } if (Z.i2T >= 0) { Z.i2T += dt; if (Z.i2T > act.idle2.getClip().duration || still < 0.5) Z.i2T = -1; } }
  const i2 = anW(Z, 'i2', Z.i2T >= 0 ? 1 : 0, dt, 4), wS = anW(Z, 'still', still, dt, 6), wWk = anW(Z, 'walk', walk, dt, 6), wRn = anW(Z, 'run', run, dt, 6);
  for (const kk in act) act[kk].setEffectiveWeight(0);
  act[Z.vI].setEffectiveWeight(wS * (1 - i2)); if (act.idle2) { act.idle2.setEffectiveWeight(wS * i2); act.idle2.time = Math.max(0, Z.i2T); }
  act.walk.setEffectiveWeight(wWk); act.run.setEffectiveWeight(wRn);
  act.walk.timeScale = clamp(0.55 + mv * 0.9, 0.55, 1.5); act.run.timeScale = clamp(0.75 + (mv - 0.8) * 0.7, 0.75, 1.35);
  Z.mixer.update(dt);
  // blend in from whatever pose the body held when it came over to the clips
  if (Z.k < 1) {
    Z.k = Math.min(1, Z.k + dt / 0.25); const e = Z.k * Z.k * (3 - 2 * Z.k);
    if (Z.from) for (const n of RC_B) I.by[n].quaternion.copy(Z.from[n]).slerp(I.by[n].quaternion.clone(), e);
    if (Z.k >= 1) Z.from = null;
  }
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
    let mv = 0; try { mv = m._anMv || 0; } catch (e) {}
    if (anUse(m) && m._rc && m._rc.inst) {
      const I = m._rc.inst;
      if (!I.an || !I.an.on) { const from = {}; for (const n of RC_B) from[n] = I.by[n].quaternion.clone(); I._anFrom = from; }
      try {
        const t0 = performance.now(), ok = anDrive(m, m._anDt || 0.016, mv);
        if (ok) { I.an.on = true; AN.ms += performance.now() - t0; AN.n++; return; }
      } catch (e) { AN.err = 'drive: ' + (e && e.message); AN.st = 3; }
    }
    if (m._rc && m._rc.inst && m._rc.inst.an) { const Z = m._rc.inst.an; if (Z.on) { Z.on = false; Z.k = 0; Z.from = null; for (const kk in Z.act) Z.act[kk].setEffectiveWeight(0); } }
    return rd(m);
  };
  const ah = animHuman;
  animHuman = function (m, t, mv, dt) { if (m) { m._anMv = mv || 0; m._anDt = Math.min(dt || 0.016, 0.1); } if (!AN.st) anLoad(); return ah.apply(this, arguments); };
}

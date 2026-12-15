// ---------- sound effects, rebuilt: layered, weapon-aware hits, a voice for every element, footsteps and hoofbeats ----------
const SFX = { bus: null, rev: null, ready: false, last: {} };
function sfxBus() {
  const a = audioCtx(); if (!a) return null;
  if (SFX.ready) return SFX.bus;
  try {
    const bus = a.createGain(); bus.gain.value = 0.9;
    const comp = a.createDynamicsCompressor ? a.createDynamicsCompressor() : null;
    const rev = a.createConvolver(), rg = a.createGain(); rg.gain.value = 0.18;
    const n = Math.floor(a.sampleRate * 0.7), ir = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    rev.buffer = ir; bus.connect(rg); rg.connect(rev);
    if (comp) { bus.connect(comp); rev.connect(comp); comp.connect(a.destination); } else { bus.connect(a.destination); rev.connect(a.destination); }
    SFX.bus = bus; SFX.ready = true;
  } catch (e) { SFX.ready = false; return null; }
  return SFX.bus;
}
function sNoise() { const a = AC; if (!SFX.noise) { const b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; SFX.noise = b; } return SFX.noise; }
// one oscillator voice with a pitch sweep and a filter
function so(type, f0, f1, dur, vol, o) {
  o = o || {}; const a = AC, t = a.currentTime + (o.at || 0), osc = a.createOscillator(), g = a.createGain(), fl = a.createBiquadFilter();
  osc.type = type; osc.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  fl.type = o.ft || 'lowpass'; fl.frequency.value = o.cut || 8000; if (o.q) fl.Q.value = o.q;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.atk || 0.004)); g.gain.exponentialRampToValueAtTime(0.0005, t + (o.atk || 0.004) + dur);
  osc.connect(fl); fl.connect(g); g.connect(SFX.bus); osc.start(t); osc.stop(t + dur + 0.05);
}
// filtered noise with a sweep
function sn(dur, vol, ft, f0, f1, o) {
  o = o || {}; const a = AC, t = a.currentTime + (o.at || 0), s = a.createBufferSource(), g = a.createGain(), fl = a.createBiquadFilter();
  s.buffer = sNoise(); fl.type = ft; fl.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); if (o.q) fl.Q.value = o.q;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.atk || 0.003)); g.gain.exponentialRampToValueAtTime(0.0005, t + (o.atk || 0.003) + dur);
  s.connect(fl); fl.connect(g); g.connect(SFX.bus); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.05);
}
const rnd = (a, b) => a + Math.random() * (b - a);
const SOUNDS = {
  slash() { sn(0.1, 0.32, 'bandpass', 3200, 900, { q: 1.2 }); so('sine', 140, 60, 0.12, 0.28); sn(0.05, 0.15, 'highpass', 5000, 5000); },
  chop() { sn(0.14, 0.34, 'bandpass', 1800, 500, { q: 1 }); so('sine', 110, 45, 0.16, 0.36); so('square', 220, 120, 0.04, 0.06, { cut: 1500 }); },
  smash() { so('sine', 90, 34, 0.26, 0.5); sn(0.2, 0.36, 'lowpass', 1400, 200); sn(0.06, 0.2, 'bandpass', 900, 400, { q: 2 }); },
  stab() { sn(0.07, 0.26, 'bandpass', 4200, 1500, { q: 2 }); so('sine', 180, 80, 0.07, 0.2); },
  punch() { so('sine', 120, 50, 0.1, 0.42); sn(0.06, 0.2, 'lowpass', 900, 300); },
  arrow() { sn(0.06, 0.5, 'bandpass', 2600, 1200, { q: 2 }); so('triangle', 300, 120, 0.07, 0.3); so('sine', 120, 60, 0.08, 0.2); },
  zap() { so('sawtooth', 900, 200, 0.12, 0.12, { cut: 3000 }); sn(0.1, 0.18, 'highpass', 3000, 1500); so('sine', 160, 70, 0.1, 0.2); },
  splash() { sn(0.22, 0.3, 'lowpass', 2600, 400); so('sine', 300, 120, 0.12, 0.12); sn(0.08, 0.14, 'bandpass', 1400, 700, { at: 0.04, q: 2 }); },
  crit() { so('triangle', 1600, 1500, 0.4, 0.12); so('triangle', 2410, 2300, 0.3, 0.06); sn(0.08, 0.2, 'highpass', 6000, 6000); },
  swing() { sn(0.17, 0.2, 'bandpass', rnd(500, 700), rnd(2000, 2800), { q: 1.5, atk: 0.04 }); },
  ehit() { sn(0.1, 0.24, 'bandpass', 1500, 500, { q: 1 }); so('sine', 120, 55, 0.12, 0.3); },
  hurt() { so('sawtooth', rnd(150, 180), 85, 0.2, 0.16, { cut: 900, q: 4, ft: 'bandpass' }); sn(0.12, 0.2, 'lowpass', 1200, 300); so('sine', 80, 40, 0.15, 0.3); },
  die() { so('sawtooth', 200, 60, 0.45, 0.12, { cut: 700, q: 3 }); so('sine', 70, 30, 0.3, 0.26, { at: 0.25 }); sn(0.2, 0.2, 'lowpass', 700, 150, { at: 0.25 }); },
  boom() { so('sine', 70, 26, 0.7, 0.6); sn(0.6, 0.45, 'lowpass', 2400, 120); for (let i = 0; i < 6; i++) sn(0.03, 0.12, 'highpass', 4000, 4000, { at: rnd(0.05, 0.45) }); },
  parry() { so('square', 1840, 1800, 0.5, 0.09, { cut: 6000 }); so('square', 2760, 2700, 0.35, 0.06, { cut: 7000 }); sn(0.05, 0.3, 'highpass', 4000, 4000); so('sine', 3800, 3700, 0.6, 0.05); },
  block() { so('square', 420, 380, 0.16, 0.12, { cut: 2000 }); so('square', 640, 600, 0.12, 0.07, { cut: 2400 }); so('sine', 110, 60, 0.12, 0.3); sn(0.05, 0.16, 'bandpass', 2000, 900, { q: 2 }); },
  level() { [523, 659, 784, 1046, 1318].forEach((f, i) => { so('sine', f, f, 0.7, 0.13, { at: i * 0.09 }); so('triangle', f * 2, f * 2, 0.4, 0.04, { at: i * 0.09 }); }); },
  pick() { [2100, 2600, 3200].forEach((f, i) => so('triangle', f, f * 0.98, 0.18, 0.08, { at: i * 0.05 })); },
  cast() { so('sine', 400, 900, 0.25, 0.1); sn(0.25, 0.12, 'bandpass', 800, 2400, { q: 3, atk: 0.06 }); },
  mount() { so('sawtooth', 520, 700, 0.15, 0.08, { cut: 1800, q: 4, ft: 'bandpass' }); so('sawtooth', 700, 380, 0.45, 0.08, { at: 0.14, cut: 1600, q: 4, ft: 'bandpass' }); SOUNDS.hoof(); },
  hoof() { so('triangle', 320, 180, 0.05, 0.16, { cut: 1600 }); sn(0.04, 0.1, 'bandpass', 900, 600, { q: 3 }); so('triangle', 300, 160, 0.05, 0.12, { at: 0.09, cut: 1600 }); },
  step_grass() { sn(0.09, 0.2, 'lowpass', 1600, 500); },
  step_snow() { sn(0.12, 0.14, 'bandpass', 2600, 1800, { q: 1.5 }); sn(0.06, 0.04, 'highpass', 5000, 5000, { at: 0.03 }); },
  step_sand() { sn(0.14, 0.06, 'highpass', 3000, 2000); },
  step_stone() { so('triangle', 180, 120, 0.04, 0.08, { cut: 1200 }); sn(0.05, 0.05, 'bandpass', 1500, 900, { q: 2 }); },
  step_water() { sn(0.16, 0.09, 'lowpass', 2000, 500); so('sine', 420, 200, 0.07, 0.04); },
};
const CAST_SND = {
  fire() { sn(0.5, 0.24, 'lowpass', 300, 2600, { atk: 0.1 }); for (let i = 0; i < 5; i++) sn(0.02, 0.1, 'highpass', 3500, 3500, { at: rnd(0.05, 0.4) }); },
  frost() { [2093, 2637, 3136, 2349].forEach((f, i) => so('sine', f, f, 0.5, 0.06, { at: i * 0.05 })); sn(0.3, 0.1, 'highpass', 6000, 3000); },
  storm() { so('sawtooth', 1800, 90, 0.3, 0.12, { cut: 4000 }); sn(0.25, 0.26, 'highpass', 2500, 800); for (let i = 0; i < 4; i++) sn(0.02, 0.18, 'highpass', 5000, 5000, { at: rnd(0, 0.2) }); },
  radiant() { [523, 659, 784, 1046].forEach((f) => so('sine', f, f * 1.01, 0.8, 0.06, { atk: 0.15 })); sn(0.6, 0.06, 'highpass', 7000, 7000, { atk: 0.2 }); },
  shadow() { so('sawtooth', 70, 140, 0.6, 0.12, { cut: 500, atk: 0.35 }); sn(0.6, 0.12, 'lowpass', 200, 900, { atk: 0.4 }); },
  venom() { for (let i = 0; i < 5; i++) so('sine', rnd(200, 400), rnd(500, 800), 0.07, 0.08, { at: i * 0.06 }); sn(0.3, 0.08, 'lowpass', 800, 400); },
  tide() { sn(0.6, 0.22, 'lowpass', 400, 2200, { atk: 0.2 }); sn(0.4, 0.1, 'bandpass', 1200, 600, { at: 0.3, q: 1 }); },
  earth() { so('sine', 60, 35, 0.7, 0.4); sn(0.6, 0.28, 'lowpass', 500, 100); },
  void() { so('sine', 300, 1200, 0.25, 0.1); so('sine', 1200, 200, 0.4, 0.08, { at: 0.2 }); sn(0.4, 0.08, 'bandpass', 600, 3000, { q: 6 }); },
  steel() { so('triangle', 1500, 1480, 0.6, 0.08); so('triangle', 2200, 2150, 0.4, 0.05); sn(0.15, 0.14, 'bandpass', 600, 3000, { q: 2 }); },
  blood() { so('sine', 70, 40, 0.18, 0.4); so('sine', 70, 40, 0.18, 0.32, { at: 0.24 }); sn(0.3, 0.1, 'lowpass', 600, 200); },
};
const HIT_BY_WEAPON = { sword: 'slash', dagger: 'stab', axe: 'chop', hammer: 'smash', spear: 'stab', fists: 'punch', bow: 'arrow', staff: 'zap', flask: 'splash', greatsword: 'chop', mace: 'smash', scythe: 'slash', whip: 'slash', claws: 'stab', knives: 'stab', crossbow: 'arrow', handcannon: 'boom', wand: 'zap', tome: 'zap', skull: 'zap', orb: 'zap', gauntlets: 'zap', totem: 'zap', lute: 'zap' };
{
  const old = sfx;
  sfx = function (k) {
    if (G.mute) return;
    const now = performance.now(); if (SFX.last[k] && now - SFX.last[k] < 45) return; SFX.last[k] = now;
    if (!sfxBus()) return old(k);
    try {
      if (k === 'hit') { const c = G._hitCtx || {}; G._hitCtx = null; (SOUNDS[c.snd] || SOUNDS.slash)(); if (c.crit) SOUNDS.crit(); return; }
      if (SOUNDS[k]) return SOUNDS[k]();
      return old(k);
    } catch (e) { /* audio is optional */ }
  };
  const h = hurt;
  hurt = function (t, dmg, src, o) {
    if (src === G.P && t && t.team !== 'p') { const w = wtype(G.P.ch); G._hitCtx = { snd: G._skillHit ? (w === 'hammer' || w === 'axe' ? 'smash' : 'zap') : HIT_BY_WEAPON[w] || 'slash', crit: o && o.crit }; }
    return h(t, dmg, src, o);
  };
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    const r = cs(c, sk, dir, aim);
    try { if (sk && (c === G.P || (c && c.kind === 'ally' && Math.random() < 0.5)) && !G.mute && sfxBus() && !G._cineNow) { const now = performance.now(); if (!(SFX.lastCast > now - 120)) { SFX.lastCast = now; (CAST_SND[sk.el] || SOUNDS.cast)(); } } } catch (e) {}
    return r;
  };
  // footsteps and hoofbeats, by what you are walking on
  const up = updatePlayer;
  let walked = 0;
  updatePlayer = function (dt) {
    const P = G.P, x0 = P ? P.pos.x : 0, z0 = P ? P.pos.z : 0;
    const r = up(dt);
    if (!P || G.mute || G.paused || G.cut || (G.state !== 'explore' && G.state !== 'combat')) return r;
    const d = Math.hypot(P.pos.x - x0, P.pos.z - z0); if (d > 3) return r;
    walked += d;
    const stride = P.riding ? 2.6 : P.sprint ? 2.4 : 1.9;
    if (walked > stride) {
      walked = 0;
      try {
        if (!sfxBus()) return r;
        if (P.riding) SOUNDS.hoof();
        else if (G.state === 'combat' && G.arena && G.arena.floor === 'stone' || underground()) SOUNDS.step_stone();
        else { const h = heightAt(P.pos.x, P.pos.z), bk = BB(G.state === 'combat' ? G.encBiome || G.curBiome : biomeAt(P.pos.x, P.pos.z)); if (h < WL) SOUNDS.step_water(); else if (bk === 'tundra' || bk === 'high') SOUNDS.step_snow(); else if (bk === 'desert' || bk === 'ash') SOUNDS.step_sand(); else if (nearTown(P.pos.x, P.pos.z, 30)) SOUNDS.step_stone(); else SOUNDS.step_grass(); }
      } catch (e) {}
    }
    return r;
  };
}

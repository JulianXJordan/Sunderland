// ---------- music, round two: chill ambient for the road, a different tune for every kind of town, and upbeat electronic battle music ----------
// Each style names a drum pattern, a bass line and a lead. Everything is still composed live from the world seed.
SCALES.harm = [0, 2, 3, 5, 7, 8, 11]; SCALES.mixo = [0, 2, 4, 5, 7, 9, 10];
const AMB = { // the road: slow, warm, spacious
  forest: { scale: 'dorian', root: 2, bpm: 76, lead: 'pluck', drums: 'lofi', dv: 0.35, bass: 'soft', tex: 'wind', arp: 0.25, mel: 0.5 },
  plains: { scale: 'lydian', root: 7, bpm: 82, lead: 'pluck', drums: 'lofi', dv: 0.3, bass: 'soft', tex: 'wind', arp: 0.3, mel: 0.55 },
  desert: { scale: 'dom', root: 4, bpm: 84, lead: 'reed', drums: 'hand', dv: 0.4, bass: 'soft', tex: 'wind', arp: 0.15, mel: 0.5 },
  tundra: { scale: 'pent', root: 9, bpm: 60, lead: 'bell', drums: 'none', dv: 0, bass: 'drone', tex: 'chime', arp: 0.2, mel: 0.45 },
  swamp: { scale: 'phrygian', root: 0, bpm: 62, lead: 'reed', drums: 'none', dv: 0, bass: 'drone', tex: 'drip', arp: 0, mel: 0.4 },
  ash: { scale: 'phrygian', root: 2, bpm: 66, lead: 'reed', drums: 'taiko', dv: 0.35, bass: 'drone', tex: 'wind', arp: 0, mel: 0.4 },
  high: { scale: 'lydian', root: 5, bpm: 64, lead: 'bell', drums: 'none', dv: 0, bass: 'drone', tex: 'wind', arp: 0.3, mel: 0.45 },
};
const BAT = { // battles on the road: upbeat, a different electronic genre per land
  forest: { scale: 'dorian', root: 2, bpm: 172, lead: 'pluck', drums: 'dnb', dv: 1, bass: 'roll', arp: 0.9, mel: 0.55, pad: 0.6 },
  plains: { scale: 'minor', root: 7, bpm: 126, lead: 'stab', drums: 'four', dv: 1, bass: 'pump', arp: 0.6, mel: 0.6, pad: 0.7, clap: 1 },
  desert: { scale: 'dom', root: 4, bpm: 130, lead: 'reed', drums: 'four', dv: 1, bass: 'acid', arp: 0.5, mel: 0.6, pad: 0.5 },
  tundra: { scale: 'minor', root: 9, bpm: 174, lead: 'bell', drums: 'dnb', dv: 0.9, bass: 'reese', arp: 0.6, mel: 0.6, pad: 1 },
  swamp: { scale: 'phrygian', root: 0, bpm: 124, lead: 'saw', drums: 'four', dv: 1, bass: 'pump', arp: 0.4, mel: 0.45, pad: 0.8 },
  ash: { scale: 'phrygian', root: 2, bpm: 140, lead: 'saw', drums: 'four', dv: 1.1, bass: 'reese', arp: 0.6, mel: 0.5, pad: 0.6, anvil: 1 },
  high: { scale: 'minor', root: 5, bpm: 138, lead: 'super', drums: 'four', dv: 1, bass: 'pump', arp: 1, mel: 0.6, pad: 0.9 },
};
const SPECIAL = { // particular fights
  dungeon: { scale: 'phrygian', root: 1, bpm: 132, lead: 'saw', drums: 'four', dv: 1, bass: 'acid', arp: 0.5, mel: 0.45, pad: 0.8 },
  depths: { scale: 'minor', root: 3, bpm: 140, lead: 'saw', drums: 'break', dv: 1, bass: 'reese', arp: 0.6, mel: 0.5, pad: 0.9 },
  war: { scale: 'minor', root: 2, bpm: 176, lead: 'brass', drums: 'dnb', dv: 1.1, bass: 'reese', arp: 0.6, mel: 0.7, pad: 1, toms: 1 },
  colossus: { scale: 'phrygian', root: 0, bpm: 140, lead: 'saw', drums: 'half', dv: 1.1, bass: 'wobble', arp: 0.3, mel: 0.5, pad: 1 },
  arena: { scale: 'mixo', root: 7, bpm: 128, lead: 'stab', drums: 'four', dv: 1, bass: 'pump', arp: 0.7, mel: 0.7, pad: 0.6, clap: 1, crowd: 1 },
  hunter: { scale: 'minor', root: 4, bpm: 170, lead: 'saw', drums: 'dnb', dv: 1, bass: 'roll', arp: 0.7, mel: 0.5, pad: 0.6 },
  undead: { scale: 'phrygian', root: 1, bpm: 168, lead: 'bell', drums: 'dnb', dv: 1, bass: 'reese', arp: 0.5, mel: 0.55, pad: 0.9 },
  rift: { scale: 'harm', root: 6, bpm: 136, lead: 'super', drums: 'four', dv: 1, bass: 'acid', arp: 0.8, mel: 0.5, pad: 0.7 },
  ritual: { scale: 'harm', root: 1, bpm: 120, lead: 'reed', drums: 'four', dv: 0.9, bass: 'pump', arp: 0.3, mel: 0.4, pad: 1.2, choir: 1 },
  raid: { scale: 'minor', root: 9, bpm: 150, lead: 'brass', drums: 'break', dv: 1, bass: 'roll', arp: 0.6, mel: 0.6, pad: 0.6 },
  boss: { scale: 'phrygian', root: 0, bpm: 174, lead: 'super', drums: 'dnb', dv: 1.2, bass: 'reese', arp: 0.9, mel: 0.7, pad: 1.1, choir: 1, toms: 1 },
};
const TOWNMUS = { // settlements by size, and the four capitals
  village: { scale: 'major', root: 7, bpm: 104, lead: 'pluck', drums: 'folk', dv: 0.6, bass: 'walk', arp: 0.3, mel: 0.75, pad: 0.5, swing: 0.18 },
  town: { scale: 'major', root: 2, bpm: 112, lead: 'flute', drums: 'folk', dv: 0.7, bass: 'walk', arp: 0.5, mel: 0.8, pad: 0.55, swing: 0.12 },
  city: { scale: 'major', root: 5, bpm: 96, lead: 'brass', drums: 'march', dv: 0.6, bass: 'walk', arp: 0.35, mel: 0.75, pad: 0.9 },
  crown: { scale: 'major', root: 0, bpm: 92, lead: 'brass', drums: 'march', dv: 0.7, bass: 'walk', arp: 0.4, mel: 0.85, pad: 1 },
  thorn: { scale: 'dorian', root: 2, bpm: 100, lead: 'flute', drums: 'folk', dv: 0.6, bass: 'walk', arp: 0.5, mel: 0.75, pad: 0.7, swing: 0.15 },
  iron: { scale: 'minor', root: 4, bpm: 108, lead: 'brass', drums: 'march', dv: 0.6, bass: 'pump', arp: 0.3, mel: 0.6, pad: 0.8, anvil: 1 },
  veil: { scale: 'harm', root: 9, bpm: 84, lead: 'bell', drums: 'hand', dv: 0.35, bass: 'drone', arp: 0.4, mel: 0.6, pad: 1.1 },
  camp: { scale: 'mixo', root: 7, bpm: 72, lead: 'pluck', drums: 'lofi', dv: 0.25, bass: 'soft', arp: 0.4, mel: 0.55, pad: 0.6 },
  lair: { scale: 'phrygian', root: 1, bpm: 58, lead: 'reed', drums: 'taiko', dv: 0.4, bass: 'drone', arp: 0, mel: 0.3, pad: 1.2, choir: 1 },
};
const TOWN_BIOME = { desert: { scale: 'dom' }, tundra: { lead: 'bell' }, swamp: { scale: 'dorian', lead: 'reed' }, ash: { scale: 'mixo' }, high: { lead: 'bell' } };
modeCfg = function (mode, biome) {
  const bk = BB(biome || 'forest'), base = { pad: 1, mel: 0.55, arp: 0, drum: 0, bass: 0.8, oct: 0, prog: null };
  const pick = (o, extra) => Object.assign({}, base, o, extra || {}, { drum: o.dv || 0 });
  if (mode === 'menu') return pick({ scale: 'minor', root: 9, bpm: 60, lead: 'bell', drums: 'none', bass: 'drone', mel: 0.55, prog: PROGS[0], tex: 'wind' });
  if (mode === 'victory') return pick({ scale: 'major', root: (AMB[bk] || AMB.forest).root, bpm: 118, lead: 'bell', drums: 'four', dv: 0.6, bass: 'pump', arp: 0.8, mel: 1, prog: [0, 3, 4, 0] });
  if (mode === 'defeat') return pick({ scale: 'minor', root: 0, bpm: 44, lead: 'bell', drums: 'none', bass: 'drone', mel: 0.25, prog: [0, 5, 0, 5] });
  if (mode === 'explore') return pick(AMB[bk] || AMB.forest, { pad: 1 });
  if (mode === 'combat') return pick(BAT[bk] || BAT.forest, { oct: -1, prog: [0, 0, 5, 6] });
  if (mode.indexOf('t_') === 0) { const k = mode.slice(2), t = TOWNMUS[k] || TOWNMUS.village; return pick(t, ['village', 'town', 'city'].includes(k) ? Object.assign({ root: (AMB[bk] || AMB.forest).root }, TOWN_BIOME[bk] || {}) : {}); }
  if (mode.indexOf('s_') === 0) { const s = SPECIAL[mode.slice(2)] || SPECIAL.dungeon; return pick(s, { oct: -1, prog: mode === 's_boss' ? [0, 1, 0, 5] : null }); }
  return pick(AMB[bk] || AMB.forest);
};
// ---- more voices ----
function musOut(dry) { return dry ? MUS.master : MUS.bus; }
function menv(g, t, vol, atk, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0005, t + atk + rel); }
function mosc(t, type, f, dur, vol, cut, q, dest, det, atk) {
  const a = AC, o = a.createOscillator(), g = a.createGain(), fl = a.createBiquadFilter();
  o.type = type; o.frequency.value = f; if (det) o.detune.value = det; fl.type = 'lowpass'; fl.frequency.value = cut; if (q) fl.Q.value = q;
  menv(g, t, vol, atk || 0.005, dur); o.connect(fl); fl.connect(g); g.connect(dest || MUS.bus); o.start(t); o.stop(t + (atk || 0.005) + dur + 0.05); return { o, fl, g };
}
function msnare(t, vol) { mnoise(t, 0.16, vol, 1900, true); mosc(t, 'triangle', 190, 0.1, vol * 0.6, 2000, 0, MUS.master); }
function mclap(t, vol) { for (let i = 0; i < 3; i++) mnoise(t + i * 0.011, 0.07 + (i === 2 ? 0.1 : 0), vol * (i === 2 ? 1 : 0.6), 1200, true); }
function mhat(t, vol, open) { const a = AC, s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(); s.buffer = MUS.noise; f.type = 'highpass'; f.frequency.value = 8000; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.22 : 0.035)); s.connect(f); f.connect(g); g.connect(MUS.master); s.start(t, Math.random() * 0.5); s.stop(t + 0.3); }
function mtom(t, vol, f0) { const a = AC, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t + 0.3); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.connect(g); g.connect(MUS.master); o.start(t); o.stop(t + 0.45); }
function manvil(t, vol) { mosc(t, 'square', 1840, 0.25, vol * 0.35, 6000, 8, MUS.bus); mosc(t, 'square', 2630, 0.18, vol * 0.25, 7000, 8, MUS.bus); mnoise(t, 0.05, vol * 0.5, 4000, true); }
function mbig(t, vol) { mkick(t, vol); mosc(t, 'sine', 55, 0.35, vol * 0.5, 300, 0, MUS.master); }
function msub(t, midi, dur, vol) { mosc(t, 'sine', mtof(midi), dur, vol, 400, 0, MUS.master, 0, 0.01); }
function mreese(t, midi, dur, vol) { const f = mtof(midi); for (const d of [-14, 14]) { const v = mosc(t, 'sawtooth', f, dur, vol * 0.5, 500, 3, MUS.master, d, 0.02); v.fl.frequency.setValueAtTime(260, t); v.fl.frequency.linearRampToValueAtTime(900, t + dur * 0.5); v.fl.frequency.linearRampToValueAtTime(300, t + dur); } msub(t, midi - 12, dur, vol * 0.7); }
function macid(t, midi, dur, vol, acc) { const v = mosc(t, 'sawtooth', mtof(midi), dur, vol, 300, 14, MUS.master, 0, 0.004); v.fl.frequency.setValueAtTime(acc ? 2600 : 1400, t); v.fl.frequency.exponentialRampToValueAtTime(220, t + dur * 0.9); }
function mwob(t, midi, dur, vol, rate) { const a = AC, v = mosc(t, 'sawtooth', mtof(midi), dur, vol, 600, 9, MUS.master, 0, 0.01), l = a.createOscillator(), lg = a.createGain(); l.frequency.value = rate; lg.gain.value = 700; l.connect(lg); lg.connect(v.fl.frequency); l.start(t); l.stop(t + dur + 0.1); msub(t, midi - 12, dur, vol * 0.8); }
function mlead(t, midi, dur, kind, vol) {
  const f = mtof(midi);
  if (kind === 'stab') { for (const iv of [0, 3, 7]) mosc(t, 'sawtooth', mtof(midi + iv), Math.min(dur, 0.18), vol * 0.45, 1800, 2); return; }
  if (kind === 'super') { for (const d of [-18, 0, 18]) mosc(t, 'sawtooth', f, dur, vol * 0.42, 3200, 1, MUS.bus, d, 0.01); return; }
  if (kind === 'brass') { const v = mosc(t, 'sawtooth', f, dur + 0.1, vol * 0.8, 600, 1, MUS.bus, 0, 0.06); v.fl.frequency.setValueAtTime(500, t); v.fl.frequency.linearRampToValueAtTime(2200, t + 0.08); v.fl.frequency.linearRampToValueAtTime(1200, t + dur); mosc(t, 'sawtooth', f * 1.003, dur + 0.1, vol * 0.4, 1400, 0, MUS.bus, 0, 0.06); return; }
  if (kind === 'flute') { const a = AC, v = mosc(t, 'sine', f, dur + 0.2, vol * 0.95, 4000, 0, MUS.bus, 0, 0.06), l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 5.5; lg.gain.value = 6; l.connect(lg); lg.connect(v.o.detune); l.start(t); l.stop(t + dur + 0.3); mnoise(t, 0.06, vol * 0.08, 3000, true); return; }
  mnote(t, midi, dur, kind, vol);
}
const DRUMS = {
  four(t, sib, bar, v, c) { if (sib % 4 === 0) mkick(t, 0.55 * v); if (sib === 4 || sib === 12) (c.clap ? mclap : msnare)(t, 0.24 * v); if (sib % 4 === 2) mhat(t, 0.09 * v, true); else if (sib % 2 === 1) mhat(t, 0.05 * v); if (c.anvil && sib === 14 && bar % 2) manvil(t, 0.3 * v); if (c.crowd && sib === 0 && bar % 4 === 0) mnoise(t, 1.6, 0.05 * v, 900, true); },
  dnb(t, sib, bar, v, c) { const b = bar % 2; if (sib === 0 || sib === 10 || (b && sib === 7)) mkick(t, 0.55 * v); if (sib === 4 || sib === 12) msnare(t, 0.3 * v); if (sib === 15 && b) msnare(t, 0.1 * v); if (sib % 2 === 0) mhat(t, (sib % 4 === 2 ? 0.08 : 0.05) * v); if (c.toms && bar % 4 === 3 && sib >= 12) mtom(t, 0.35 * v, 180 - (sib - 12) * 25); },
  break(t, sib, bar, v) { if (sib === 0 || sib === 8 + (bar % 2) * 2) mkick(t, 0.5 * v); if (sib === 4 || sib === 12) msnare(t, 0.28 * v); if (sib === 7 || sib === 15) msnare(t, 0.08 * v); if (sib % 2 === 0) mhat(t, 0.06 * v, sib === 6); },
  half(t, sib, bar, v) { if (sib === 0 || (bar % 2 && sib === 6)) mbig(t, 0.6 * v); if (sib === 8) { msnare(t, 0.34 * v); mclap(t, 0.2 * v); } if (sib % 2 === 0) mhat(t, 0.05 * v); if (sib % 3 === 0 && bar % 2) mhat(t, 0.04 * v); },
  lofi(t, sib, bar, v) { if (sib === 0 || sib === 7 || (bar % 2 && sib === 10)) mkick(t, 0.28 * v); if (sib === 4 || sib === 12) mnoise(t, 0.12, 0.09 * v, 1500, true); if (sib % 2 === 0) mhat(t, 0.03 * v); },
  hand(t, sib, bar, v) { if (sib === 0 || sib === 6 || sib === 10) mtom(t, 0.22 * v, 130); if (sib === 3 || sib === 11 || sib === 14) mtom(t, 0.12 * v, 320); if (sib % 4 === 2) mnoise(t, 0.04, 0.05 * v, 4500, true); },
  taiko(t, sib, bar, v) { if (sib === 0 || (bar % 2 && sib === 8)) mtom(t, 0.4 * v, 80); if (sib === 12 && bar % 4 === 3) mtom(t, 0.3 * v, 110); },
  folk(t, sib, bar, v) { if (sib === 0 || sib === 8) mkick(t, 0.25 * v); if (sib % 4 === 2) mnoise(t, 0.06, 0.07 * v, 6000, true); if (sib === 4 || sib === 12) mnoise(t, 0.08, 0.05 * v, 3500, true); },
  march(t, sib, bar, v, c) { if (sib === 0 || sib === 8) mtom(t, 0.3 * v, 90); if (sib === 4 || sib === 12) msnare(t, 0.16 * v); if (bar % 4 === 3 && sib >= 12) msnare(t, 0.08 * v); if (c.anvil && sib === 6) manvil(t, 0.22 * v); },
  none() {},
};
musicStep = function (t) {
  const c = MUS.cfg, s = MUS.step, sib = s % 16, bar = Math.floor(s / 16), r = MUS.rng;
  const chord = MUS.prog[bar % MUS.prog.length], st = 60 / MUS.bpm / 4, fast = MUS.bpm > 115;
  if (c.swing && sib % 2 === 1) t += st * c.swing;
  // pads: every bar, longer and wider for the slow styles
  if (sib === 0 && c.pad > 0) { const m = [scaleMidi(chord + 7), scaleMidi(chord + 9), scaleMidi(chord + 11)]; mpad(t, fast ? m.slice(0, 2) : m, st * 16, 0.045 * c.pad); if (c.choir) mpad(t, [scaleMidi(chord + 14)], st * 16, 0.03 * c.choir); }
  // bass lines
  const root = scaleMidi(chord) - 12;
  switch (c.bass) {
    case 'roll': if (sib % 2 === 0 && (sib % 8 !== 4)) msub(t, root - (sib >= 8 && bar % 2 ? -7 : 0), st * 1.8, 0.24); break;
    case 'reese': if (sib === 0 || (sib === 8 && bar % 2)) mreese(t, root, st * (sib === 0 ? 7.5 : 7.5), 0.14); break;
    case 'pump': if (sib % 4 === 2) mosc(t, 'sawtooth', mtof(root), st * 1.6, 0.12, 700, 2, MUS.master); if (sib % 4 === 2) msub(t, root - 12, st * 1.6, 0.1); break;
    case 'acid': if (r.chance(0.7)) { const n = root + r.pick([0, 0, 12, 7, 3, 10, 0]); macid(t, n, st * 0.9, 0.11, sib % 4 === 0 || r.chance(0.25)); } break;
    case 'wobble': if (sib === 0 || sib === 8) mwob(t, root, st * 7.5, 0.12, r.pick([2, 4, 6, 8, 3])); break;
    case 'walk': if (sib % 4 === 0) mnote(t, root + [0, 4, 7, 9][(sib / 4) | 0] % 12, st * 3, 'pluck', 0.13); break;
    case 'drone': if (sib === 0 && bar % 2 === 0) msub(t, root, st * 30, 0.12); break;
    default: if (sib === 0 || sib === 8) mnote(t, root, st * 7, 'bass', typeof c.bass === 'number' ? 0.1 * c.bass : 0.1);
  }
  // melody on eighths, sparser and higher in the fast styles
  if (c.mel > 0 && sib % 2 === 0 && r.chance(fast ? 0.32 + (sib % 8 === 0 ? 0.3 : 0) : 0.4 + (sib % 4 === 0 ? 0.2 : 0))) {
    const idx = (s / 2) % MUS.motif.length, deg = MUS.motif[idx] + chord + (bar % 8 >= 4 && idx % 2 ? 2 : 0);
    mlead(t, scaleMidi(deg) + (fast ? 24 : 12), st * (fast ? 2 : 4), c.lead, 0.1 * c.mel);
  }
  // arpeggios
  if (c.arp > 0 && (fast || sib % 2 === 1) && r.chance(c.arp * (fast ? 0.75 : 0.5))) mlead(t, scaleMidi(chord + [0, 2, 4, 7, 4, 2, 9, 4][s % 8]) + 24, st * 1.6, fast && c.lead === 'super' ? 'super' : 'pluck', 0.045 * c.arp);
  // drums
  if (c.drum > 0) (DRUMS[c.drums] || DRUMS.none)(t, sib, bar, c.drum, c);
  // textures for the quiet styles
  if (c.tex && sib === 0 && bar % 2 === 0) {
    if (c.tex === 'wind') { const a = AC, sN = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(); sN.buffer = MUS.noise; sN.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(900, t + st * 16); f.Q.value = 0.8; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + st * 10); g.gain.linearRampToValueAtTime(0.0001, t + st * 30); sN.connect(f); f.connect(g); g.connect(MUS.bus); sN.start(t); sN.stop(t + st * 31); }
    else if (c.tex === 'chime') for (let i = 0; i < 3; i++) mnote(t + st * r.int(0, 15), scaleMidi(r.int(7, 14)) + 24, 1.5, 'bell', 0.035);
    else if (c.tex === 'drip') for (let i = 0; i < 4; i++) mnote(t + st * r.int(0, 15), scaleMidi(r.int(9, 16)) + 24, 0.2, 'pluck', 0.04);
  }
};
// ---- what is playing, decided from what is happening ----
function musicPlace() {
  const P = G.P; if (!P) return null;
  for (const [k, b] of LMB) { if (!b || !b.d) continue; const d = b.d, dd = Math.hypot(P.pos.x - d.x, P.pos.z - d.z); if (d.kingdom && dd < (d.R || 50) + 30 && typeof standing === 'function' && standing(d.fid) !== 'enemy') return 't_' + d.fid; if (d.lair && dd < (d.R || 30) + 60) return 't_lair'; }
  if (nearTown(P.pos.x, P.pos.z, 40)) { const t = nearestTown(P.pos.x, P.pos.z); if (t) { const tier = townTier(t); return 't_' + (t.city || tier >= 4 ? 'city' : tier >= 2 ? 'town' : 'village'); } return 't_village'; }
  return null;
}
musicUpdate = function () {
  if (!MUS.ready) return;
  let mode = 'explore', biome = G.curBiome || 'forest';
  const ep = G.encPack;
  if (!G.P || G.state === 'menu') mode = 'menu';
  else if (G.state === 'dead') mode = 'defeat';
  else if (G.state === 'victory') mode = 'victory';
  else if (G.state === 'camp') mode = 't_camp';
  else if (G.state === 'combat' || G.state === 'transition') {
    biome = G.encBiome || biome;
    const lastRoom = ep && ep.kind === 'dungeon' && G.dgRoom === ep.rooms - 1;
    if (!ep) mode = 'combat';
    else if (ep === G.bossPack || ep.boss || (lastRoom && ep.story)) mode = 's_boss';
    else if (ep.enc === 'war' || ep.enc === 'army') mode = 's_war';
    else if (ep.enc === 'colossus' || ep.ev === 'hunt') mode = 's_colossus';
    else if (ep.enc === 'colo') mode = 's_arena';
    else if (ep.enc === 'dark' || ep.enc === 'bounty' || ep.enc === 'outlaw') mode = 's_hunter';
    else if (ep.ev === 'undead') mode = 's_undead';
    else if (ep.ev === 'rift') mode = 's_rift';
    else if (ep.ev === 'ritual') mode = 's_ritual';
    else if (ep.ev) mode = 's_raid';
    else if (ep.kingdom) mode = 's_war';
    else if (ep.mega) mode = lastRoom ? 's_boss' : 's_depths';
    else if (ep.kind === 'dungeon') mode = lastRoom ? 's_boss' : 's_dungeon';
    else mode = 'combat';
  } else { const pl = musicPlace(); if (pl) mode = pl; else biome = biomeAt(G.P.pos.x, G.P.pos.z); }
  musicMode(mode, BB(biome));
};

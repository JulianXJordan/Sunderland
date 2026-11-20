// ---------- generative music: composed live from the world seed, biome and fight state ----------
const MUS = { on: true, vol: 0.55, mode: '', sig: '', bpm: 80, step: 0, next: 0, timer: 0, ready: false, cfg: null, motif: [], prog: [], root: 0, scale: [], rng: null, gate: 1, bus: null, master: null, rev: null, noise: null, lastKey: '' };
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10], dom: [0, 1, 4, 5, 7, 8, 10], pent: [0, 2, 4, 7, 9, 11, 14], minpent: [0, 3, 5, 7, 10, 12, 15],
};
// per-biome exploration colour: scale, root (semitones above C), tempo, timbre
const BIO_MUS = {
  forest: { scale: 'dorian', root: 2, bpm: 72, lead: 'pluck' }, plains: { scale: 'lydian', root: 7, bpm: 80, lead: 'pluck' },
  desert: { scale: 'dom', root: 4, bpm: 84, lead: 'reed' }, tundra: { scale: 'pent', root: 9, bpm: 58, lead: 'bell' },
  swamp: { scale: 'phrygian', root: 0, bpm: 58, lead: 'reed' }, ash: { scale: 'phrygian', root: 2, bpm: 66, lead: 'reed' },
  high: { scale: 'lydian', root: 5, bpm: 62, lead: 'bell' },
};
const PROGS = [[0, 5, 3, 4], [0, 3, 4, 3], [0, 4, 5, 3], [0, 2, 5, 4], [0, 5, 2, 4], [0, 3, 0, 4]];
function modeCfg(mode, biome) {
  const b = BIO_MUS[biome] || BIO_MUS[BB(biome)] || BIO_MUS.forest;
  switch (mode) {
    case 'menu': return { scale: 'minor', root: 9, bpm: 60, lead: 'bell', pad: 1, mel: 0.55, arp: 0, drum: 0, bass: 0.7, oct: 0, prog: PROGS[0] };
    case 'town': return { scale: 'major', root: 7, bpm: 96, lead: 'pluck', pad: 0.55, mel: 0.75, arp: 0.35, drum: 0.3, bass: 0.7, oct: 0, prog: PROGS[3] };
    case 'combat': return { scale: b.scale === 'lydian' || b.scale === 'pent' ? 'minor' : b.scale, root: b.root, bpm: 128 + (b.bpm % 10), lead: 'saw', pad: 0.7, mel: 0.6, arp: 1, drum: 1, bass: 1, oct: -1, prog: [0, 0, 5, 6] };
    case 'boss': return { scale: 'phrygian', root: b.root - 2, bpm: 112, lead: 'saw', pad: 1, mel: 0.7, arp: 0.9, drum: 1.2, bass: 1.2, oct: -1, prog: [0, 1, 0, 5] };
    case 'victory': return { scale: 'major', root: b.root, bpm: 100, lead: 'bell', pad: 0.8, mel: 1, arp: 0.8, drum: 0, bass: 0.5, oct: 0, prog: [0, 3, 4, 0] };
    case 'defeat': return { scale: 'minor', root: b.root, bpm: 44, lead: 'bell', pad: 1, mel: 0.25, arp: 0, drum: 0, bass: 0.5, oct: -1, prog: [0, 5, 0, 5] };
    default: return { scale: b.scale, root: b.root, bpm: b.bpm, lead: b.lead, pad: 1, mel: 0.55, arp: biome === 'forest' || biome === 'plains' ? 0.25 : 0, drum: 0, bass: 0.8, oct: 0, prog: null };
  }
}
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function musicBuild() {
  const a = audioCtx();
  if (!a || MUS.ready) return !!a && MUS.ready;
  try {
    const master = a.createGain(); master.gain.value = 0;
    const comp = a.createDynamicsCompressor ? a.createDynamicsCompressor() : null;
    const bus = a.createGain();
    const rev = a.createConvolver(), rg = a.createGain(); rg.gain.value = 0.32;
    const n = Math.floor(a.sampleRate * 2.4), ir = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    rev.buffer = ir;
    const dl = a.createDelay(1.0), fb = a.createGain(), dg = a.createGain(); dl.delayTime.value = 0.375; fb.gain.value = 0.34; dg.gain.value = 0.22;
    const dlp = a.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1900;
    bus.connect(master); bus.connect(rg); rg.connect(rev); rev.connect(master);
    bus.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(dg); dg.connect(master);
    if (comp) { master.connect(comp); comp.connect(a.destination); } else master.connect(a.destination);
    const nb = a.createBuffer(1, a.sampleRate, a.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    MUS.bus = bus; MUS.master = master; MUS.rev = rev; MUS.noise = nb; MUS.ready = true;
    MUS.timer = setInterval(musicTick, 90);
  } catch (e) { MUS.ready = false; }
  return MUS.ready;
}
function musicGain() { return MUS.on && !G.mute ? MUS.vol * 0.3 : 0; }
function musicApply() {
  const a = audioCtx();
  if (!a || !MUS.master) return;
  try { MUS.master.gain.cancelScheduledValues(a.currentTime); MUS.master.gain.setTargetAtTime(musicGain() * MUS.gate, a.currentTime, 0.4); } catch (e) { /* optional */ }
}
function musicToggle() { MUS.on = !MUS.on; musicApply(); if (MUS.on) musicStart(); try { localStorage.setItem('sunderlands-music', JSON.stringify({ on: MUS.on, vol: MUS.vol })); } catch (e) { /* optional */ } }
function musicVolume() { MUS.vol = MUS.vol >= 0.99 ? 0.25 : MUS.vol + 0.25; musicApply(); try { localStorage.setItem('sunderlands-music', JSON.stringify({ on: MUS.on, vol: MUS.vol })); } catch (e) { /* optional */ } }
function musicStart() {
  const a = audioCtx();
  if (!a) return;
  try { if (a.state === 'suspended') a.resume(); } catch (e) { /* optional */ }
  if (!musicBuild()) return;
  musicApply();
}
// set the mood; a new mood re-composes the motif, chords and tempo, and the old layers ring out
function musicMode(mode, biome) {
  if (!MUS.ready) return;
  const key = mode + '|' + biome;
  if (key === MUS.lastKey) return;
  MUS.lastKey = key;
  const cfg = modeCfg(mode, biome);
  const seed = (G.seed || 'ember') + '|' + mode + '|' + biome;
  const rng = new RNG(hashStr(seed));
  const sh = hashStr(G.seed || 'ember') % 5 - 2; // each world sits a little differently in pitch
  const sc = SCALES[cfg.scale];
  const motif = [];
  let d = rng.int(2, 5);
  for (let i = 0; i < 8; i++) { d = clamp(d + rng.pick([-2, -1, -1, 0, 1, 1, 2, 3]), 0, 9); motif.push(d); }
  MUS.cfg = cfg; MUS.mode = mode; MUS.motif = motif; MUS.scale = sc; MUS.rng = rng;
  MUS.prog = cfg.prog || PROGS[hashStr(seed) % PROGS.length];
  MUS.root = 48 + cfg.root + sh + (cfg.oct || 0) * 12;
  MUS.bpm = cfg.bpm;
  const a = audioCtx();
  MUS.step = Math.ceil(MUS.step / 16) * 16;
  MUS.next = Math.max(MUS.next, a.currentTime + 0.1);
  if (mode === 'victory') { // short fanfare right away
    for (let i = 0; i < 5; i++) mnote(a.currentTime + 0.1 + i * 0.16, 72 + [0, 4, 7, 12, 16][i] + MUS.root - 48 - (cfg.oct || 0) * 12, 1.2, 'bell', 0.5);
  }
}
function scaleMidi(deg) {
  const sc = MUS.scale, n = sc.length, o = Math.floor(deg / n), i = ((deg % n) + n) % n;
  return MUS.root + o * 12 + sc[i];
}
// ---- voices ----
function mnote(t, midi, dur, kind, vol) {
  const a = AC;
  if (!a || !MUS.bus) return;
  const f = mtof(midi);
  const g = a.createGain(), o = a.createOscillator(), flt = a.createBiquadFilter();
  flt.type = 'lowpass';
  let atk = 0.01, rel = dur, type = 'triangle', cut = 2600;
  if (kind === 'pluck') { type = 'triangle'; cut = 2200; rel = Math.min(dur, 0.55); }
  else if (kind === 'bell') { type = 'sine'; cut = 5000; rel = Math.max(dur, 1.1); const o2 = a.createOscillator(), g2 = a.createGain(); o2.type = 'sine'; o2.frequency.value = f * 2.76; g2.gain.setValueAtTime(vol * 0.25, t); g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.5); o2.connect(g2); g2.connect(flt); o2.start(t); o2.stop(t + 0.6); }
  else if (kind === 'reed') { type = 'sawtooth'; cut = 1300; atk = 0.05; rel = Math.min(dur + 0.2, 1.0); }
  else if (kind === 'saw') { type = 'sawtooth'; cut = 2000; atk = 0.005; rel = Math.min(dur, 0.35); }
  else if (kind === 'bass') { type = 'sawtooth'; cut = 380; atk = 0.01; rel = dur; }
  o.type = type; o.frequency.value = f;
  flt.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0005, t + atk + rel);
  o.connect(flt); flt.connect(g); g.connect(MUS.bus);
  o.start(t); o.stop(t + atk + rel + 0.05);
}
function mpad(t, midis, dur, vol) {
  const a = AC;
  if (!a || !MUS.bus) return;
  for (const m of midis) for (const det of [-7, 6]) {
    const o = a.createOscillator(), g = a.createGain(), flt = a.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
    flt.type = 'lowpass'; flt.frequency.setValueAtTime(380, t); flt.frequency.linearRampToValueAtTime(1100, t + dur * 0.5); flt.frequency.linearRampToValueAtTime(450, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
    o.connect(flt); flt.connect(g); g.connect(MUS.bus);
    o.start(t); o.stop(t + dur + 0.7);
  }
}
function mkick(t, vol) {
  const a = AC, o = a.createOscillator(), g = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(g); g.connect(MUS.master); o.start(t); o.stop(t + 0.25);
}
function mnoise(t, dur, vol, hp, bp) {
  const a = AC, s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  s.buffer = MUS.noise; f.type = bp ? 'bandpass' : 'highpass'; f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(MUS.bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function musicStep(t) {
  const c = MUS.cfg, s = MUS.step, sib = s % 16, bar = Math.floor(s / 16), r = MUS.rng;
  const chord = MUS.prog[bar % MUS.prog.length], sixteenth = 60 / MUS.bpm / 4;
  const heavy = MUS.mode === 'combat' || MUS.mode === 'boss';
  if (sib === 0) {
    const m = [scaleMidi(chord + 7), scaleMidi(chord + 9), scaleMidi(chord + 11)];
    mpad(t, heavy ? m.slice(0, 2) : m, sixteenth * 16, 0.045 * c.pad);
  }
  // bass
  if (c.bass > 0) {
    if (heavy) { if (sib % 2 === 0 && (sib % 4 === 0 || r.chance(0.35))) mnote(t, scaleMidi(chord) - 12 + (sib === 14 ? 7 : 0), sixteenth * 2, 'bass', 0.13 * c.bass); }
    else if (sib === 0 || sib === 8) mnote(t, scaleMidi(chord) - 12, sixteenth * 7, 'bass', 0.12 * c.bass);
  }
  // melody on eighths
  if (sib % 2 === 0 && r.chance(heavy ? 0.5 : 0.42 + 0.2 * (sib % 4 === 0 ? 1 : 0)) && c.mel > 0) {
    const idx = (s / 2) % MUS.motif.length;
    const deg = MUS.motif[idx] + chord + (bar % 8 >= 4 && idx % 2 ? 2 : 0);
    mnote(t, scaleMidi(deg) + 12, sixteenth * (heavy ? 2 : 4), c.lead, 0.1 * c.mel);
  }
  // arpeggio on sixteenths
  if (c.arp > 0 && (heavy || sib % 2 === 1 || c.arp > 0.5) && r.chance(c.arp * (heavy ? 0.85 : 0.6))) {
    const deg = chord + [0, 2, 4, 7, 4, 2][s % 6];
    mnote(t, scaleMidi(deg) + 24, sixteenth * 2, c.lead === 'saw' ? 'pluck' : 'pluck', 0.05 * c.arp);
  }
  // drums
  if (c.drum > 0) {
    if (MUS.mode === 'town') { if (sib % 4 === 2) mnoise(t, 0.05, 0.05 * c.drum, 5500); if (sib === 0 || sib === 10) mkick(t, 0.22); }
    else {
      if (sib % 8 === 0 || sib === 6 || (MUS.mode === 'boss' && sib === 11)) mkick(t, 0.5 * c.drum);
      if (sib === 4 || sib === 12) mnoise(t, 0.14, 0.2 * c.drum, 1800, true);
      if (sib % 2 === 0) mnoise(t, 0.03, 0.06 * c.drum, 7000);
      if (MUS.mode === 'boss' && sib === 0 && bar % 4 === 0) mnote(t, scaleMidi(0) - 24, sixteenth * 14, 'bass', 0.2);
    }
  }
}
function musicTick() {
  const a = AC;
  if (!a || !MUS.ready || !MUS.cfg) return;
  if (a.state !== 'running') { MUS.next = a.currentTime + 0.1; return; }
  if (!MUS.on || G.mute) return;
  if (MUS.next < a.currentTime - 0.5) MUS.next = a.currentTime + 0.05;
  const stepDur = 60 / MUS.bpm / 4;
  let guard = 0;
  while (MUS.next < a.currentTime + 0.4 && guard++ < 16) { try { musicStep(MUS.next); } catch (e) { /* keep going */ } MUS.next += stepDur; MUS.step++; }
}
// called from the main loop a few times a second: choose the mood from what the game is doing
function musicUpdate() {
  if (!MUS.ready) return;
  let mode = 'explore', biome = G.curBiome || 'forest';
  if (!G.P || G.state === 'menu') mode = 'menu';
  else if (G.state === 'dead') mode = 'defeat';
  else if (G.state === 'victory') mode = 'victory';
  else if (G.state === 'combat' || G.state === 'transition') { biome = G.encBiome || biome; biome = DG_MUS[biome] || biome; const ep = G.encPack; mode = ep && (ep === G.bossPack || (ep.kind === 'dungeon' && G.dgRoom === ep.rooms - 1)) ? 'boss' : 'combat'; }
  else if (nearTown(G.P.pos.x, G.P.pos.z, 34)) mode = 'town';
  else biome = biomeAt(G.P.pos.x, G.P.pos.z);
  musicMode(mode, biome);
}
function musicInit() {
  try { const s = JSON.parse(localStorage.getItem('sunderlands-music')); if (s) { MUS.on = s.on !== false; MUS.vol = clamp(+s.vol || 0.55, 0.1, 1); } } catch (e) { /* optional */ }
  const kick = () => { if (!MUS.ready || (AC && AC.state !== 'running')) { musicStart(); if (!G.P) { musicMode('menu', 'forest'); } } };
  document.addEventListener('pointerdown', kick);
  document.addEventListener('keydown', kick);
}

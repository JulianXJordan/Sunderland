const { X, G, run, win } = require('./harness.js');
let nodes = 0, fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const mk = () => new Proxy(function () {}, { get: (t, k) => (k === 'value' ? 0 : mk()), set: () => true, apply: () => mk() });
class AC { constructor() { this.currentTime = 0; this.sampleRate = 8000; this.state = 'running'; this.destination = {}; }
  createGain() { nodes++; return { gain: mk(), connect() {} }; } createOscillator() { nodes++; return { frequency: mk(), detune: mk(), type: '', connect() {}, start() {}, stop() {} }; }
  createBiquadFilter() { return { frequency: mk(), Q: mk(), type: '', connect() {} }; } createConvolver() { return { connect() {} }; } createDelay() { return { delayTime: {}, connect() {} }; }
  createDynamicsCompressor() { return { connect() {} }; } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } createBufferSource() { return { connect() {}, start() {}, stop() {} }; } resume() {} }
win.AudioContext = AC;
X.boot(); X.musicStart(); ok(X.MUS.ready, 'ready');
X.startNewGame({ name: 'M', raceI: 0, clsI: 0, seed: 'music' }); run(1);
const ac = X.audioCtx(), modes = ['menu', 'victory', 'defeat', 'explore', 'combat', 't_village', 't_town', 't_city', 't_crown', 't_thorn', 't_iron', 't_veil', 't_camp', 't_lair', 's_dungeon', 's_depths', 's_war', 's_colossus', 's_arena', 's_hunter', 's_undead', 's_rift', 's_ritual', 's_raid', 's_boss'];
const bpms = {};
for (const m of modes) for (const b of ['forest', 'plains', 'desert', 'tundra', 'swamp', 'ash', 'high']) {
  X.MUS.lastKey = ''; X.musicMode(m, b); bpms[m + (m === 'combat' || m === 'explore' ? ':' + b : '')] = X.MUS.bpm + ' ' + X.MUS.cfg.drums + '/' + X.MUS.cfg.bass;
  for (let i = 0; i < 64; i++) { try { X.musicStep(ac.currentTime + i * 0.05); X.MUS.step++; } catch (e) { ok(false, m + ' ' + b + ': ' + e.message); break; } }
}
console.log(JSON.stringify(bpms).replace(/","/g, '"\n"'));
ok(nodes > 5000, 'made sound ' + nodes);
// the right mood in the right place
X.MUS.lastKey = ''; G.state = 'explore'; X.musicUpdate(); ok(X.MUS.mode === 'explore' || X.MUS.mode.startsWith('t_'), 'road ' + X.MUS.mode);
const t = X.townInfo(0, 0) || X.townInfo(1, 0); G.P.pos.set(t.x + 5, 0, t.z); X.musicUpdate(); ok(X.MUS.mode.startsWith('t_'), 'town ' + X.MUS.mode);
G.state = 'combat'; G.encPack = { enc: 'war' }; X.musicUpdate(); ok(X.MUS.mode === 's_war', 'war');
G.encPack = { ev: 'rift' }; X.musicUpdate(); ok(X.MUS.mode === 's_rift', 'rift');
G.encPack = { enc: 'colo' }; X.musicUpdate(); ok(X.MUS.mode === 's_arena', 'arena');
G.encPack = { kind: 'camp' }; X.musicUpdate(); ok(X.MUS.mode === 'combat', 'combat');
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);

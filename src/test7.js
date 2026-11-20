const { X, G, run, flush, assert, win, els } = require('./harness.js');
const stub = () => ({ addEventListener() {}, style: {}, className: '', textContent: '', classList: { toggle() {}, add() {}, remove() {} }, querySelector() { return stub(); }, get firstChild() { return stub(); } });
els.tatk = stub(); els.tpot = stub(); els.tsk = { addEventListener() {}, children: [0,1,2,3,4].map(stub) };
// mock WebAudio
let nodes = 0;
const mk = () => new Proxy(function () {}, { get: (t, k) => (k === 'value' ? 0 : k === 'getChannelData' ? () => new Float32Array(100) : mk()), set: () => true, apply: () => mk() });
class AC { constructor() { this.currentTime = 0; this.sampleRate = 8000; this.state = 'running'; this.destination = {}; }
  createGain() { nodes++; return { gain: mk(), connect() {} }; } createOscillator() { nodes++; return { frequency: mk(), detune: mk(), connect() {}, start() {}, stop() {} }; }
  createBiquadFilter() { return { frequency: mk(), connect() {} }; } createConvolver() { return { connect() {} }; } createDelay() { return { delayTime: {}, connect() {} }; }
  createDynamicsCompressor() { return { connect() {} }; } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } createBufferSource() { return { connect() {}, start() {}, stop() {} }; } resume() {} }
win.AudioContext = AC;
X.boot();
X.musicStart();
assert(X.MUS.ready, 'music built');
X.musicUpdate();
console.log('menu mode', X.MUS.mode);
X.startNewGame({ name: 'T', raceI: 4, clsI: 12, seed: 'tseed' });
X.musicUpdate();
console.log('explore mode', X.MUS.mode, X.MUS.cfg.scale);
const ac = X.audioCtx();
for (let i = 0; i < 400; i++) { ac.currentTime += 0.1; X.musicTick(); }
console.log('notes made', nodes);
// every mode x biome
for (const m of ['menu', 'town', 'combat', 'boss', 'victory', 'defeat', 'explore']) for (const b of ['forest', 'plains', 'desert', 'tundra', 'swamp', 'ash', 'high']) { X.musicMode(m, b); for (let i = 0; i < 60; i++) { ac.currentTime += 0.1; X.musicTick(); } }
console.log('all moods ok');
// touch
X.enableTouch();
G.joy = { x: 0, y: 1, m: 1 }; G.graceT = 9999;
const z0 = G.P.pos.z; run(2);
console.log('joystick forward moved', (z0 - G.P.pos.z).toFixed(1), 'sprint', G.P.sprint);
G.joy = null;
G.state = 'explore';
const pack = Array.from(G.packs.values())[0]; G.P.pos.set(pack.x + 6, 0, pack.z); G.graceT = 0; X.startEncounter(pack); flush(); run(4);
const e = G.enemies[0]; G.P.yaw += 0.5;
X.assistAim(0.9);
console.log('assist yaw delta to target', Math.abs(Math.atan2(-(e.pos.x - G.P.pos.x), -(e.pos.z - G.P.pos.z)) - G.P.yaw).toFixed(2));
X.useSkill(0); G.joy = { x: 1, y: 0, m: 0.5 }; X.dodge(); run(1);
console.log('touch combat ok state', G.state);
process.exit(0);

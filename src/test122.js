// fighters on clips (Jan 1): which clip a swing plays, and the strike frame landing on the game's hit moment; the blends are checked in the browser probe
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'C', raceI: 0, clsI: 0, seed: 'cb1' }); run(1);
const names = ['attack_sword', 'attack_sword_v2', 'attack_sword_heavy', 'attack_axe', 'attack_axe_heavy', 'attack_hammer', 'attack_hammer_heavy', 'attack_dagger', 'attack_dagger_v2', 'attack_fists', 'attack_fists_v2', 'attack_fists_heavy', 'attack_bow', 'attack_staff', 'cast_staff', 'attack_flask', 'cast_flask', 'skill', 'skill_buff'];
for (const n of names) X.AN.clips[n] = { name: n, duration: 1 };
const pick = (wtype, akind, combo) => X.anAtkClip({ wtype, akind, combo: combo || 0 });
chk(pick('sword', 'melee', 0) === 'attack_sword' && pick('sword', 'melee', 1) === 'attack_sword_v2', 'sword swings alternate with the combo');
chk(pick('axe', 'slam') === 'attack_axe_heavy' && pick('hammer', 'leap') === 'attack_hammer_heavy', 'slams and leaps take the heavy swing');
chk(pick('axe', 'melee', 1) === 'attack_axe', 'no v2 clip: the base swing');
chk(pick('greatsword', 'melee', 0) === 'attack_sword' && pick('scythe', 'melee', 0) === 'attack_hammer', 'weapon families follow WFAM');
chk(pick('bow', 'shoot') === 'attack_bow' && pick('staff', 'shoot') === 'cast_staff' && pick('flask', 'shoot') === 'attack_flask', 'ranged: draw, cast, throw');
chk(pick('wand', 'shoot') === 'cast_flask', 'a wand (flask family) casts');
chk(pick('spear', 'melee', 0) === 'attack_staff', 'a spear thrusts with the staff clip');
chk(pick('sword', 'heal') === 'skill_buff' && pick('sword', 'cast') === 'skill' && pick('staff', 'cast') === 'cast_staff', 'casts and heals');
chk(pick('sword', 'fuse') === null, 'fuse stays procedural');
delete X.AN.clips.attack_dagger; delete X.AN.clips.attack_dagger_v2;
chk(pick('dagger', 'melee') === null, 'a missing clip keeps the swing procedural');
for (const n of ['attack_sword', 'attack_dagger', 'attack_fists_v2', 'attack_bow']) { const s = X.AN_STRIKE[n]; chk(Math.abs(X.anAtkU(0.38, s) - s) < 1e-9, n + ': the hit moment is the strike frame (' + s + ')'); }
chk(X.anAtkU(0, 0.5) === 0 && Math.abs(X.anAtkU(1, 0.5) - 1) < 1e-9 && X.anAtkU(0.19, 0.476) < 0.476 && X.anAtkU(0.7, 0.476) > 0.476, 'wind before the strike, follow-through after, ending on the clip\'s idle');
// Walker v119: a fighter that falls mid-swing (grip not yet taken, so the swing was procedural) still plays the fall
X.AN.st = 2; G.gfx = 2; G.canonWorld = false; if (typeof X.THREE.AnimationMixer !== 'function') X.THREE.AnimationMixer = function () {};
const fm = { _rc: { kind: 'human_m', inst: { an: { on: false, gq: {} } } }, parts: { wp: { visible: true } }, wtype: 'sword', akind: 'melee', s0: 0.2, atk: 0.5, combo: 0 };
X.AN.clips.attack_sword = { duration: 1 };
chk(!X.anUse(fm), 'mid-swing with no grip: procedural');
fm._anEnt = { down: true }; chk(X.anUse(fm), 'the same fighter, fallen: on the clips');
fm._anEnt = { dead: true }; chk(X.anUse(fm), 'and dead');
fm._anEnt = null; fm._rc.inst.an.on = true; X.AN.gq['human_m|sword'] = {}; chk(X.anGrip(fm._rc.inst.an, 'human_m', 'sword') && X.anUse(fm), 'a grip taken by another body of the kind serves this one');
console.log('test122: ' + ok + ' checks');

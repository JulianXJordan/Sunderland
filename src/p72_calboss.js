// ---------- the twenty new Heralds: each fights in three acts, built from a shared library of calamity moves ----------
// a move is fn(e, k) where k = { dmg, lv, acc, tgt(), fr }; phases list moves to run on entry and on a timer
const BM = {
  // telegraphed circles under random heroes
  rain: (n, r, col, eff, delay) => (e, k) => { for (let i = 0; i < n; i++) { const t = k.tgt(); bTele(t.pos.x + (Math.random() - 0.5) * 3, t.pos.z + (Math.random() - 0.5) * 3, r, delay || 1.3, col, (f) => eff(f, e, k)); } },
  // a line of circles from the boss to a hero, landing one after another
  wave: (n, r, col, eff, step) => (e, k) => { const t = k.tgt(), dx = t.pos.x - e.pos.x, dz = t.pos.z - e.pos.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; for (let s = 1; s <= n; s++) bTele(e.pos.x + ux * s * (step || 3), e.pos.z + uz * s * (step || 3), r, 0.9 + s * 0.09, col, (f) => eff(f, e, k, ux, uz)); },
  // rings of circles rolling outward from the boss
  quake: (rings, col, eff) => (e, k) => { G.shake = Math.max(G.shake || 0, 0.35); for (let q = 1; q <= rings; q++) { const R = q * 5, n = 5 + q * 3; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + q * 0.4; bTele(e.pos.x + Math.cos(a) * R, e.pos.z + Math.sin(a) * R, 2.2, 0.9 + q * 0.45, col, (f) => eff(f, e, k)); } } },
  // one big circle around the boss
  nova: (r, col, eff, delay) => (e, k) => bTele(e.pos.x, e.pos.z, r, delay || 1.1, col, (f) => eff(f, e, k)),
  // a huge slow circle on one hero
  meteor: (r, col, eff) => (e, k) => { const t = k.tgt(); bTele(t.pos.x, t.pos.z, r, 2.2, col, (f) => eff(f, e, k)); },
  // a ring of bolts
  spiral: (n, el, speed) => (e, k) => { const o = { x: e.pos.x, y: groundY(e.pos.x, e.pos.z) + e.h * 0.55, z: e.pos.z }, a0 = Math.random() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; shoot(e, o, { x: Math.cos(a), y: 0, z: Math.sin(a) }, { el, speed: speed || 16, mult: 0.45, size: 0.35, life: 2.4 }); } try { sfx('cast'); } catch (er) {} },
  // vanish and reappear behind the hero
  blink: (col) => (e, k) => { const P = G.P, [fx, fz] = fwdOf(P.yaw); fxBurst(center(e), col, 20, 8); e.pos.x = P.pos.x - fx * 3.4; e.pos.z = P.pos.z - fz * 3.4; clampEnt(e); fxBurst(center(e), col, 20, 8); bTele(e.pos.x, e.pos.z, 4, 0.8, col, (f) => hurt(f, k.dmg * 0.55, e)); toast('Behind you!'); },
  // call the calamity's creatures
  adds: (n, name) => (e, k) => { const fams = (G.chapterInfo && G.chapterInfo.fams) || []; if (!fams.length) return; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random(); const f = fams[(i + (e._addI = (e._addI || 0) + 1)) % fams.length]; bAdd(f, k.lv, e.pos.x + Math.cos(a) * 7, e.pos.z + Math.sin(a) * 7, { elite: i === 0 }); } if (name) toast(name); },
  // reflections of the boss itself, weak but many
  clones: (n) => (e, k) => { const f = Object.assign({}, e.fam, { id: 'bclone', name: 'Reflection', plural: 'Reflections', hp: 0.18, dmg: 0.45, sc: (e.fam.sc || 1) * 0.6, abil: 'charger' }); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; bAdd(f, k.lv, e.pos.x + Math.cos(a) * 6, e.pos.z + Math.sin(a) * 6); } },
  // things on the field that feed or shield the boss
  objects: (n, name, col, glow, kind) => (e, k) => { e._objs = e._objs || []; e._objKind = kind; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.6; const R = Math.min(15, ((G.arena && G.arena.r) || 27) - 6); e._objs.push(bObject(name, col, glow, k.lv, Math.cos(a) * R, Math.sin(a) * R, 1.4)); } if (kind === 'shield') e.shielded = true; },
  // standing pools that hurt and slow
  pools: (n, r, col, el, life) => (e, k) => { for (let i = 0; i < n; i++) { const t = k.tgt(), x = t.pos.x + (Math.random() - 0.5) * 4, z = t.pos.z + (Math.random() - 0.5) * 4; runeCircle(x, z, r, col, 1); G.timers.push({ t: 1, fn: () => dvAdd({ life: life || 7, cd: 0, tick(dt2, o) { o.cd -= dt2; if (o.cd > 0) return; o.cd = 0.7; runeCircle(x, z, r, col, 0.65); for (const f of bFriends()) if (Math.hypot(f.pos.x - x, f.pos.z - z) < r) { hurt(f, k.dmg * 0.14, e); f.buffs.slow = Math.max(f.buffs.slow || 0, 1); } } }) }); } },
  // darkness closes in on the screen
  dark: (sec, col) => (e) => { G.bossDark = Math.max(G.bossDark || 0, sec); G.bossDarkCol = col || '#000'; },
  enrage: (spd) => (e) => { e.enraged = true; e.spd *= spd || 1.2; e.atk *= 1.1; },
  leech: (v) => (e) => { e.leech = v; },
  haste: (sec) => (e) => { e.buffs.haste = Math.max(e.buffs.haste || 0, sec); },
};
// per-frame effects while a phase lasts
const BT = {
  pull: (str, col) => (e, k, dt) => { for (const f of k.fr) { const dx = e.pos.x - f.pos.x, dz = e.pos.z - f.pos.z, d = Math.hypot(dx, dz); if (d > 3.5 && d < 32) { f.pos.x += (dx / d) * str * dt; f.pos.z += (dz / d) * str * dt; } } if (Math.random() < dt * 6) fxBurst({ x: e.pos.x + (Math.random() - 0.5) * 20, y: groundY(e.pos.x, e.pos.z) + 1, z: e.pos.z + (Math.random() - 0.5) * 20 }, col, 2, 2); },
  aura: (r, buff, v) => (e, k) => { for (const f of k.fr) if (Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < r) f.buffs[buff] = Math.max(f.buffs[buff] || 0, v); },
  drain: (r, el) => (e, k, dt) => { e._dr = (e._dr || 0) - dt; if (e._dr > 0) return; e._dr = 1; for (const f of k.fr) if (Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < r) { hurt(f, k.dmg * 0.12, e); if (f === G.P) { G.P.stam = Math.max(0, (G.P.stam || 0) - 8); G.P.mana = Math.max(0, (G.P.mana || 0) - 6); } fxBeam(center(f), center(e), elHex(el)); } },
  wind: (str) => (e, k, dt) => { const a = G.time * 0.7, ux = Math.cos(a), uz = Math.sin(a); for (const f of k.fr) { f.pos.x += ux * str * dt; f.pos.z += uz * str * dt; } },
};
// what each hit does
const HX = {
  dmg: (m) => (f, e, k) => hurt(f, k.dmg * m, e),
  dot: (m, el) => (f, e, k) => { hurt(f, k.dmg * m, e); addDot(f, e, k.dmg * 0.12, 3, el); },
  stun: (m, s) => (f, e, k) => { hurt(f, k.dmg * m, e); f.buffs.stun = Math.max(f.buffs.stun || 0, s); },
  weak: (m, s) => (f, e, k) => { hurt(f, k.dmg * m, e); f.buffs.weak = Math.max(f.buffs.weak || 0, s); },
  slow: (m, s) => (f, e, k) => { hurt(f, k.dmg * m, e); f.buffs.slow = Math.max(f.buffs.slow || 0, s); },
  knock: (m, kb) => (f, e, k, ux, uz) => { hurt(f, k.dmg * m, e); if (ux === undefined) { const dx = f.pos.x - e.pos.x, dz = f.pos.z - e.pos.z, L = Math.hypot(dx, dz) || 1; ux = dx / L; uz = dz / L; } knock(f, ux, uz, kb); },
  petrify: (m, s, col) => (f, e, k) => { hurt(f, k.dmg * m, e); f.buffs.stun = Math.max(f.buffs.stun || 0, s); try { fxSprite(center(f), EL_TILE.earth || EL_TILE.frost, col, 2.4, s); } catch (er) {} },
};
// phase plans: [title, hint, shout, { on: [moves], ev: [[seconds, move]...], tick: [per-frame] }] for phase 2 and 3
const CB = {
  rust: [
    ['Oxide Storm', 'Rust rain corrodes your strength — keep moving', 'Breathe deep. Let the red settle in your lungs.', { on: [BM.adds(4, 'Rust swarms from the plates')], ev: [[2.4, BM.rain(3, 3, 0xc86a2a, HX.weak(0.6, 4))]], tick: [] }],
    ['Boiler Breach', 'Steam blasts from its plates — get out of the rings', 'PRESSURE. RISING. VENT. VENT. VENT.', { on: [BM.enrage(1.15)], ev: [[3.2, BM.nova(7, 0xffffff, HX.knock(0.8, 18))], [2.6, BM.spiral(10, 'steel', 15)]], tick: [] }],
  ],
  veins: [
    ['Systole', 'The heart pulses outward — dodge the rings', 'Every beat of mine is a funeral of yours.', { on: [BM.leech(0.3)], ev: [[3.6, BM.quake(3, 0xff3a5a, HX.dmg(0.7))]], tick: [] }],
    ['Eclipse Heartbeat', 'Burst the blood clots or it heals', 'Come closer. Let me hear your heart stop.', { on: [BM.objects(3, 'Blood Clot', '#5a0a14', '#ff3a5a', 'heal')], ev: [[2.8, BM.rain(2, 3.2, 0xc0182a, HX.dot(0.5, 'blood'))]], tick: [BT.pull(1.8, 0xff3a5a)] }],
  ],
  glassfrost: [
    ['Refraction', 'Beams of light — step out of the lines', 'Look at me. Look into me. See yourself break.', { on: [], ev: [[3, BM.wave(8, 2, 0xbff4ff, HX.slow(0.7, 2))]], tick: [BT.aura(12, 'slow', 0.3)] }],
    ['Shatterfall', 'Glass falls and freezes you in place', 'Every pane of the sky, falling for you alone.', { on: [BM.adds(3)], ev: [[2.6, BM.rain(3, 3, 0xe8f8ff, HX.stun(0.6, 1.4))], [3.4, BM.wave(8, 2, 0xbff4ff, HX.dmg(0.7))]], tick: [] }],
  ],
  quake: [
    ['Black Tears', 'Pools of grief slow you — keep to dry ground', 'Weep with me. All the faces in me are weeping.', { on: [BM.adds(4, 'The faces in the stone stir')], ev: [[3.2, BM.pools(2, 3.4, 0x141418, 'shadow', 8)]], tick: [] }],
    ['The Mountain Weeps', 'Quakes ripple outward from it', 'I am the mountain. You are only a pebble on me.', { on: [], ev: [[4, BM.quake(4, 0x8ab8ff, HX.stun(0.6, 0.8))], [3, BM.meteor(4.5, 0x8ab8ff, HX.dmg(1.1))]], tick: [] }],
  ],
  voidweed: [
    ['Spore Pods', 'Destroy the pods — they are healing it', 'Grow, my darlings. Grow from their bones.', { on: [BM.objects(3, 'Spore Pod', '#2a1e3a', '#c08aff', 'heal')], ev: [[3, BM.rain(3, 2.8, 0x7a4ab8, HX.stun(0.4, 1.2))]], tick: [] }],
    ['The Root Takes', 'Thorns drag you in — fight the pull', 'Every root of the world ends in me.', { on: [BM.adds(3)], ev: [[3.8, BM.quake(2, 0xc08aff, HX.dot(0.5, 'venom'))]], tick: [BT.pull(2.2, 0xc08aff)] }],
  ],
  pyre: [
    ['Boiling Trench', 'Magma lines scald the ground — keep off them', 'The sea is boiling, little ember. So will you.', { on: [], ev: [[3.2, BM.wave(7, 2.4, 0xff7a2a, HX.dot(0.6, 'fire'))], [4.4, BM.pools(2, 3, 0xff6a1a, 'fire', 6)]], tick: [] }],
    ['Leviathan Dive', 'It dives and surfaces behind you', 'Down into the furnace with me!', { on: [BM.enrage(1.2)], ev: [[6, BM.blink(0xff7a2a)], [3, BM.spiral(12, 'fire', 14)]], tick: [] }],
  ],
  tick: [
    ['Stolen Seconds', 'Time slows near it — and it speeds up', 'Your seconds are mine now. I have so many.', { on: [BM.haste(30)], ev: [[3, BM.rain(3, 3, 0xd8b8ff, HX.slow(0.6, 2.5))]], tick: [BT.aura(13, 'slow', 0.35)] }],
    ['Event Horizon', 'The black heart pulls you in — resist it', 'Midnight. It is always midnight now.', { on: [BM.adds(3, 'Clockwork servants march')], ev: [[3.4, BM.nova(6, 0xd8b8ff, HX.stun(0.8, 1))], [2.4, BM.spiral(12, 'void', 15)]], tick: [BT.pull(2.6, 0xd8b8ff)] }],
  ],
  starfall: [
    ['Meteor Shower', 'Stars fall where you stand — keep moving', 'Look up. Make a wish. It will be your last.', { on: [], ev: [[1.8, BM.rain(2, 3, 0xffb060, HX.dot(0.7, 'fire'))]], tick: [] }],
    ['Core Devourer', 'It drags you toward its hungry heart', 'I ate the stars. You are a crumb.', { on: [BM.enrage(1.1)], ev: [[4.5, BM.meteor(6, 0x7ae8ff, HX.dmg(1.4))], [2.2, BM.rain(2, 3, 0xffb060, HX.dmg(0.6))]], tick: [BT.pull(2.4, 0x7ae8ff)] }],
  ],
  dust: [
    ['The Hourglass Turns', 'The sand ages you — your strength fades near it', 'Every grain is a year. I have so many to give you.', { on: [BM.adds(4, 'The sands give up their dead')], ev: [[3.2, BM.wave(7, 2.4, 0xe8d8a8, HX.weak(0.6, 4))]], tick: [BT.aura(10, 'weak', 0.4)] }],
    ['Sandstorm', 'The storm blinds you — watch the ground', 'Be buried. Be forgotten. Be dust.', { on: [BM.dark(30, '#5a4a30')], ev: [[2.4, BM.rain(3, 3, 0xe8d8a8, HX.dmg(0.7))]], tick: [BT.wind(1.6)] }],
  ],
  velvet: [
    ['Lights Out', 'Darkness swallows the field — it strikes from behind', 'Close your eyes. It will not make a difference.', { on: [BM.dark(40, '#000')], ev: [[5.5, BM.blink(0xe8e0a0)]], tick: [] }],
    ['A Thousand Eyes', 'Every eye that opens beneath you will freeze you', 'I see you. I have always seen you.', { on: [BM.adds(4, 'Things move in the dark')], ev: [[2.4, BM.rain(4, 2.4, 0xe8e0a0, HX.stun(0.5, 1.2))]], tick: [] }],
  ],
  gilded: [
    ['Midas Touch', 'Golden circles turn you to statues', 'Hold still. You will be beautiful forever.', { on: [], ev: [[3, BM.rain(3, 3, 0xffd860, HX.petrify(0.5, 2, 0xffd860))]], tick: [] }],
    ['Molten Treasury', 'Break the gold idols to crack its shield', 'Everything has a price. Yours is everything.', { on: [BM.objects(3, 'Golden Idol', '#8a6a20', '#fff0a0', 'shield')], ev: [[2.6, BM.spiral(12, 'radiant', 15)]], tick: [] }],
  ],
  sonic: [
    ['Resonance', 'Sound rings outward — the waves stun', 'Hear me. HEAR ME.', { on: [], ev: [[3.6, BM.quake(3, 0x9ae8ff, HX.stun(0.5, 0.7))]], tick: [] }],
    ['Shatter Chord', 'The final note bursts outward — run when it rings', 'The last note. The one that breaks the world.', { on: [BM.adds(3)], ev: [[4.4, BM.nova(9, 0x9ae8ff, HX.knock(1.1, 22), 1.6)], [2.4, BM.spiral(14, 'storm', 18)]], tick: [] }],
  ],
  bog: [
    ['Name-Stealer', 'Its curse weakens you — the drowned rise', 'What was your name? Say it. Quickly, before I take it.', { on: [BM.adds(4, 'The nameless rise from the mud')], ev: [[3, BM.rain(3, 3, 0x9affc8, HX.weak(0.5, 5))]], tick: [] }],
    ['The Mire', 'The mud drags you down — avoid the pools', 'Sink. Sink and be written into my ledger.', { on: [], ev: [[3.2, BM.pools(3, 3.2, 0x3a4a2a, 'venom', 8)]], tick: [BT.pull(1.6, 0x9affc8), BT.aura(9, 'slow', 0.4)] }],
  ],
  glassstorm: [
    ['Lens Focus', 'The burning beam sweeps toward you — sidestep it', 'I focus the whole sun on you.', { on: [], ev: [[2.8, BM.wave(9, 2.2, 0xffd890, HX.dot(0.7, 'fire'), 2.6)]], tick: [] }],
    ['Scouring Storm', 'Glass-sand blinds and cuts — watch the ground', 'Be polished. Be scoured. Be nothing.', { on: [BM.dark(30, '#6a4a20'), BM.adds(3)], ev: [[2.2, BM.rain(3, 3, 0xffe0a8, HX.dmg(0.65))]], tick: [BT.wind(1.4)] }],
  ],
  mycel: [
    ['Hive Bloom', 'Destroy the fruiting bodies — they heal it', 'Join us. It does not hurt for long.', { on: [BM.objects(3, 'Fruiting Body', '#4a2a5a', '#e09aff', 'heal'), BM.adds(3)], ev: [], tick: [] }],
    ['Spore Cloud', 'Spores poison everything near it', 'Breathe. Breathe us in.', { on: [], ev: [[2.6, BM.rain(3, 3, 0xd07aff, HX.dot(0.5, 'venom'))]], tick: [BT.drain(9, 'venom')] }],
  ],
  foundry: [
    ['Hammerfall', 'Four hammers — the ground cracks around it', 'On the anvil with you.', { on: [], ev: [[3.6, BM.quake(3, 0xff8a20, HX.stun(0.6, 0.6))], [2.8, BM.rain(2, 3, 0xff8a20, HX.dot(0.6, 'fire'))]], tick: [] }],
    ['Molten Pour', 'Rivers of molten metal — stay off them', 'POUR. Fill the world. Fill the mould.', { on: [BM.enrage(1.2)], ev: [[3, BM.wave(8, 2.6, 0xff6a1a, HX.dot(0.7, 'fire'))], [5, BM.pools(2, 3.4, 0xff6a1a, 'fire', 7)]], tick: [] }],
  ],
  echo: [
    ['Mirror Legion', 'Its reflections rise — the real one has the crown', 'Which of us is real? Does it matter?', { on: [BM.clones(5)], ev: [[3.4, BM.rain(2, 3, 0xc8b8ff, HX.dmg(0.6))]], tick: [] }],
    ['Faceless', 'It steps through mirrors — turn and strike', 'I have your face now. Do you want it back?', { on: [BM.clones(3)], ev: [[5, BM.blink(0xc8b8ff)], [3.6, BM.nova(7, 0xc8b8ff, HX.weak(0.7, 3))]], tick: [] }],
  ],
  drought: [
    ['Desiccation', 'It drinks your strength — stay out of its reach', 'Thirsty? So is the whole world.', { on: [], ev: [[3.2, BM.rain(3, 3, 0xffb050, HX.slow(0.6, 2))]], tick: [BT.drain(10, 'fire')] }],
    ['The Sun Staff', 'The staff burns lines across the salt', 'The sea is gone. You are next.', { on: [BM.adds(3, 'Salt-dead crawl up')], ev: [[2.8, BM.wave(9, 2.2, 0xfff0c0, HX.dot(0.7, 'fire'))], [4.2, BM.meteor(5, 0xffb050, HX.dmg(1.2))]], tick: [] }],
  ],
  deep: [
    ['Lure Light', 'Its lures draw you in — the dark hides the jaws', 'Come to the light. Come closer.', { on: [BM.dark(30, '#021014')], ev: [[3.2, BM.rain(2, 3, 0x5affe8, HX.stun(0.5, 1))]], tick: [BT.pull(2, 0x5affe8)] }],
    ['Crushing Depths', 'The pressure of the deep crushes everything near it', 'Down here there is no up.', { on: [BM.adds(3)], ev: [[3.6, BM.quake(3, 0x2a6a7a, HX.dmg(0.75))], [3, BM.rain(2, 3, 0x5affe8, HX.slow(0.5, 2))]], tick: [] }],
  ],
  feathers: [
    ['Iron Feathers', 'Feathers rain like blades — keep moving', 'My feathers are sharper than your hopes.', { on: [], ev: [[2.4, BM.spiral(14, 'steel', 17)], [3, BM.rain(3, 2.6, 0xffb040, HX.dmg(0.6))]], tick: [] }],
    ["Roc's Hurricane", 'The wind throws you around — the flock descends', 'The sky is mine. Every inch of it.', { on: [BM.adds(4, 'The flock descends')], ev: [[3.4, BM.wave(7, 2.6, 0xffb040, HX.knock(0.6, 20))]], tick: [BT.wind(2.4)] }],
  ],
};
for (const id in CB) { PHASE_TITLE[id] = CB[id].map((p) => p[0]); PHASE_HINT[id] = CB[id].map((p) => p[1]); PHASE_LINE[id] = CB[id].map((p) => p[2]); }
function bkCtx(e) { const fr = bFriends(); return { dmg: e.atk, lv: e.level - 3, acc: hexInt(G.chapterInfo.cal.acc || '#ffffff'), fr, tgt: () => fr[(Math.random() * fr.length) | 0] || G.P }; }
{
  const ep = enterPhase;
  enterPhase = function (e, ph) {
    const cal = e.fam.id === 'boss' && G.chapterInfo ? G.chapterInfo.cal.id : null, plan = cal && CB[cal] && CB[cal][ph - 2];
    if (!plan) return ep(e, ph);
    e.ph = ph; e.pt = 0; e.pt2 = 0; e._ev = plan[3].ev.map((x) => x[0] * 0.5);
    G.shake = Math.max(G.shake || 0, 0.5); try { sfx('boom'); } catch (er) {}
    fxRing({ x: e.pos.x, y: groundY(e.pos.x, e.pos.z), z: e.pos.z }, 10, hexInt(e.fam.acc), 0.7);
    banner(plan[0], plan[1], 3200); bShout(e, plan[2]);
    const k = bkCtx(e);
    for (const m of plan[3].on) try { m(e, k); } catch (er) { if (G.dbg) console.log('bo err', er.message); }
    if (ph === 3) { e.atk *= 1.15; e.enraged = true; }
  };
  const tp = tickPhase;
  tickPhase = function (e, dt) {
    const cal = e.fam.id === 'boss' && G.chapterInfo ? G.chapterInfo.cal.id : null;
    if (!cal || !CB[cal]) return tp(e, dt);
    const ph = e.ph || 1; if (ph < 2) return;
    const plan = CB[cal][ph - 2]; if (!plan) return;
    const k = bkCtx(e);
    plan[3].ev.forEach((x, i) => { e._ev[i] -= dt; if (e._ev[i] <= 0) { e._ev[i] = x[0] * (0.85 + Math.random() * 0.3); try { x[1](e, k); } catch (er) { if (G.dbg) console.log('bm err', er.message); } } });
    for (const t of plan[3].tick) try { t(e, k, dt); } catch (er) { if (G.dbg) console.log('bt err', er.message); }
    // things on the field: healers feed it, shields protect it
    if (e._objs) {
      const live = e._objs.filter((o) => !o.dead);
      if (e._objKind === 'shield') { e.shielded = live.length > 0; if (!live.length) { e._objs = null; banner('The shield breaks', 'It is exposed — strike now', 2400); e.vuln = 4; } }
      else if (live.length) { e._oh = (e._oh || 0) - dt; if (e._oh <= 0) { e._oh = 1; e.hp = Math.min(e.maxHp * 0.66, e.hp + e.maxHp * 0.011 * live.length); } }
      else { e._objs = null; banner('Its feeders are dead', 'It can no longer heal', 2000); }
      if (e._objs) { e._ob = (e._ob || 0) - dt; if (e._ob <= 0) { e._ob = 0.6; for (const o of live) fxBeam(center(o), center(e), hexInt(e.fam.acc || '#ffffff')); } }
    }
  };
}
// darkness: a vignette that closes in, lifting when the fight ends
function bossDarkTick(dt) {
  if (typeof document === 'undefined' || !document.createElement || !document.body) return;
  let d = null; try { d = document.getElementById('bossdark'); } catch (e) {}
  const on = G.state === 'combat' && (G.bossDark || 0) > 0;
  if (!d && !on) return;
  if (!d) { try { d = document.createElement('div'); d.id = 'bossdark'; d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;transition:opacity 1.2s;opacity:0'; document.body.appendChild(d); } catch (e) { return; } }
  if (on) { G.bossDark -= dt; d.style.background = 'radial-gradient(circle at 50% 55%, transparent 18%, ' + (G.bossDarkCol || '#000') + ' 62%)'; d.style.opacity = '0.92'; }
  else { G.bossDark = 0; d.style.opacity = '0'; }
}
{
  const uc = updateCombat;
  updateCombat = function (dt) { uc(dt); try { bossDarkTick(dt); } catch (e) {} };
  const la = leaveArena;
  leaveArena = function () { G.bossDark = 0; try { bossDarkTick(0); } catch (e) {} la(); };
}

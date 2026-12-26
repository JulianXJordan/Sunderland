// ---------- depth pass: class signatures and passives, bosses shaped by their titles, landmark films, much more to say ----------
// ----- class signature skills (always the first skill) -----
const SIG = {
  martial: { shape: 'strike', mods: ['execute', 'wide'], pw: 2.3, n: list('Executioner’s Arc,Warlord’s Verdict,Butcher’s Due,Iron Reckoning') },
  tank: { shape: 'slam', mods: ['stun', 'knock'], pw: 2.1, n: list('Unbroken Line,Bastion Breaker,Shieldwall Crash,The Wall Answers') },
  ranged: { shape: 'bolt', mods: ['pierce', 'execute'], pw: 2.6, n: list('Deadeye,Widowmaker,Last Light Shot,Heartseeker') },
  arcane: { shape: 'orb', mods: ['wide', 'echo'], pw: 2.5, n: list('Cataclysm,Unmaking,Star Collapse,The Final Equation') },
  divine: { shape: 'nova', mods: ['stun', 'leech'], pw: 1.9, n: list('Judgment,Sanctified Wrath,Choir of Ruin,The Verdict of Heaven') },
  shadow: { shape: 'blink', mods: ['echo', 'execute'], pw: 1.8, n: list('Thousand Cuts,Night’s Embrace,Unseen Hand,Knife in the Dark') },
  nature: { shape: 'zone', mods: ['slow', 'dot'], pw: 0.55, n: list('Wild Hunt,Grasp of the Old Wood,Bloom of Thorns,The Green Devours') },
  support: { shape: 'blessing', mods: ['wide', 'swift'], pw: 1.3, n: list('Rallying Banner,Anthem of the Company,Battle Hymn,Hold the Line') },
};
function sigSkill(seed, race, cls) {
  const S = SIG[cls.arch] || SIG.martial, r = new RNG(seed + '|sig|' + cls.id), base = SHAPES[S.shape];
  const el = r.chance(0.6) ? cls.el : race.el[0];
  const name = r.chance(0.5) ? cls.n + '’s ' + r.pick(S.n).replace(/^.*’s /, '') : r.pick(S.n);
  const cd = +(base.cd * 0.9).toFixed(1);
  return { id: 'sig' + cls.id, shape: S.shape, el, name, base: name, mods: S.mods.slice(), tier: 1, slot: 0, sig: true, power: S.pw, cd, res: ARCH[cls.arch].res, cost: Math.round(6 + cd * 1.4), seed: r.int(1, 1e9) };
}
{
  const gk = genKit;
  genKit = function (seed, race, cls) { const k = gk(seed, race, cls); if (cls && race) k[0] = sigSkill(seed, race, cls); return k; };
}
// ----- class passives -----
const PASSIVE = {
  martial: ['Momentum', 'Every third blow in quick succession hits 40% harder.'],
  tank: ['Bulwark', 'Takes 12% less damage, and a guarded blow hurts the attacker.'],
  ranged: ['Steady Aim', 'Deals 25% more damage to anything more than 10 paces away.'],
  arcane: ['Arcane Surge', 'Skills deal 15% more damage.'],
  divine: ['Sanctity', 'Healing you give is 25% stronger.'],
  shadow: ['Ambush', 'Hits on foes that are not looking at you land 30% harder.'],
  nature: ['Wildbond', 'Summoned creatures and pets deal 30% more damage.'],
  support: ['Inspiring', 'Allies within 12 paces deal 10% more damage.'],
};
function archOf(e) { const c = e && (e.ch || e.hero); return c && c.cls ? c.cls.arch : null; }
{
  const h0 = hurt;
  hurt = function (t, dmg, src, o) {
    const sa = archOf(src);
    if (sa === 'martial') { const now = G.time; src._mo = src._mo && now - src._mo.t < 2 ? { n: src._mo.n + 1, t: now } : { n: 1, t: now }; if (src._mo.n % 3 === 0) { dmg *= 1.4; if (src === G.P) fxText(t, 'MOMENTUM', '#ffd07a'); } }
    else if (sa === 'ranged' && Math.hypot(t.pos.x - src.pos.x, t.pos.z - src.pos.z) > 10) dmg *= 1.25;
    else if (sa === 'arcane' && o && o.skill) dmg *= 1.15;
    else if (sa === 'shadow' && t.ai && t.ai.tgt !== src) dmg *= 1.3;
    if (src && src.kind === 'minion' && src.team === 'p' && G.P && G.P.ch.cls.arch === 'nature') dmg *= 1.3;
    if (src && src.team === 'p' && src !== G.P) for (const f of [G.P].concat(G.allies)) if (archOf(f) === 'support' && f !== src && !f.down && Math.hypot(f.pos.x - src.pos.x, f.pos.z - src.pos.z) < 12) { dmg *= 1.1; break; }
    if (archOf(t) === 'tank') { dmg *= 0.88; if (t === G.P && G.P.guard && src && src.team !== 'p' && !src.dead && !src.down && !G._thorn) { G._thorn = true; try { h0(src, dmg * 0.2, null); } finally { G._thorn = false; } } }
    return h0(t, dmg, src, o);
  };
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) { const was = G._skillHit; G._skillHit = !!sk; try { return dh(src, tgt, mult, sk, dx, dz); } finally { G._skillHit = was; } };
  const hl = heal;
  heal = function (e, amt) { return hl(e, G._healer && archOf(G._healer) === 'divine' ? amt * 1.25 : amt); };
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) { G._healer = c; try { return cs(c, sk, dir, aim); } finally { G._healer = null; } };
}
{ // mark skill hits for Arcane Surge
  const h1 = hurt;
  hurt = function (t, dmg, src, o) { if (G._skillHit) { o = Object.assign({}, o || {}, { skill: true }); } return h1(t, dmg, src, o); };
}
// ----- bosses that look like their names -----
const BOSS_FORM = [
  [/regent|king|sovereign|queen|governor|lord|crown/i, 'humanoid', 'crown'],
  [/mother|seed|root|green|brood/i, 'crawler', 'growths'],
  [/engine|brass|gear/i, 'brute', 'pipes'],
  [/astronomer|star|shard|dreamer/i, 'wisp', 'shards'],
  [/tide|drown|salt/i, 'serpent', 'coral'],
  [/maw|devour/i, 'beast', 'jaws'],
  [/heart/i, 'ooze', 'veins'],
  [/warden|knight/i, 'brute', 'spikes'],
];
function bossStyle(fam) {
  if (!fam || fam._styled || (fam.id !== 'boss' && fam.id !== 'dgboss')) return fam && fam._deco;
  fam._styled = true;
  const t = (fam.id === 'boss' && G.chapterInfo ? G.chapterInfo.herald.title : '') + ' ' + fam.name;
  for (const [re, shape, deco] of BOSS_FORM) if (re.test(t)) {
    if (MSTAT[shape]) { fam.shape = shape; fam.spd = MSTAT[shape].spd; fam.sc = Math.max(fam.sc, MSTAT[shape].sc * (shape === 'humanoid' ? 1.6 : 1.35)); }
    fam._deco = deco; break;
  }
  if (/white|winter|frost/i.test(t)) fam._ice = true;
  if (/crimson|red|thirst|blood/i.test(t)) fam._blood = true;
  return fam._deco;
}
function decorateBoss(m, fam) {
  const deco = fam._deco; if (!deco || !m || !m.g) return;
  const head = (m.parts && m.parts.head) || m.body || m.g, acc = fam.acc, gold = fam._ice ? '#d8f0ff' : fam._blood ? '#a01828' : '#d8b04a';
  const add = (par, geo, c, sx, sy, sz, x, y, z, rx, ry, rz, glow) => { const o = mkMesh(geo, c, sx, sy, sz, x, y, z, glow ? null : m.mats, glow ? c : null); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); par.add(o); return o; };
  const isH = !!m.rig, hy = isH ? 0.36 : 0.42;
  if (deco === 'crown') {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, h = i % 2 ? 0.34 : 0.55; add(head, GEO.cone, gold, 0.07, h, 0.07, Math.cos(a) * 0.26, hy + h * 0.4, Math.sin(a) * 0.26, 0, 0, 0); }
    add(head, GEO.cyl8 || GEO.box, gold, 0.3, 0.08, 0.3, 0, hy, 0);
    add(head, GEO.sph, acc, 0.07, 0.07, 0.07, 0, hy + 0.12, -0.27, 0, 0, 0, true);
    if (fam._ice) for (let i = 0; i < 5; i++) add(head, GEO.cone, '#e8f8ff', 0.05, 0.7, 0.05, (i - 2) * 0.12, hy + 0.5, 0.05, 0, 0, (i - 2) * 0.18);
    if (m.body) for (const s of [-1, 1]) add(m.body, GEO.cone, shade(acc, 0.6), 0.12, 0.6, 0.12, s * 0.5, 1.7, 0.05, 0, 0, -s * 0.9);
  } else if (deco === 'growths' || deco === 'veins') {
    const B = m.body || m.g;
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.5 + (i % 3) * 0.2; add(B, GEO.sph, i % 3 ? shade(fam.col, 0.6) : acc, 0.18 + (i % 2) * 0.12, 0.22, 0.18, Math.cos(a) * r, 0.8 + (i % 4) * 0.25, Math.sin(a) * r, 0, 0, 0, i % 3 === 0); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; add(B, GEO.cone, shade(fam.col, 0.5), 0.06, 1.1, 0.06, Math.cos(a) * 0.6, 1.4, Math.sin(a) * 0.6, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); }
    m.eyesN = 5;
  } else if (deco === 'pipes') {
    const B = m.body || m.g;
    for (let i = 0; i < 4; i++) add(B, GEO.cyl8 || GEO.box, '#5a4a3a', 0.12, 0.9 + i * 0.15, 0.12, (i - 1.5) * 0.3, 2.3 + i * 0.05, 0.5, -0.3, 0, 0);
    for (let i = 0; i < 4; i++) add(B, GEO.sph, acc, 0.1, 0.1, 0.1, (i - 1.5) * 0.3, 2.85 + i * 0.12, 0.38, 0, 0, 0, true);
    add(B, GEO.cyl8 || GEO.box, gold, 0.5, 0.12, 0.5, 0, 1.4, -0.45, Math.PI / 2, 0, 0);
  } else if (deco === 'shards' || deco === 'coral') {
    const g = new THREE.Group(); (m.body || m.g).add(g); g.position.y = deco === 'coral' ? 0.6 : 1.4; m.spin = g;
    const n = deco === 'coral' ? 8 : 7;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (deco === 'coral') add(head, GEO.cone, i % 2 ? '#e87a6a' : acc, 0.06, 0.5, 0.06, Math.cos(a) * 0.22, 0.32, Math.sin(a) * 0.22, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4, i % 2 === 0); else add(g, GEO.ico, acc, 0.16, 0.42, 0.16, Math.cos(a) * 1.6, Math.sin(a * 2) * 0.3, Math.sin(a) * 1.6, 0, a, 0, true); }
    if (deco === 'shards') m.eyesN = 4;
  } else if (deco === 'jaws') {
    for (let i = 0; i < 8; i++) add(head, GEO.cone, '#efe8d0', 0.05, 0.3, 0.05, -0.28 + i * 0.08, -0.25, -0.48, Math.PI, 0, 0);
    for (let i = 0; i < 5; i++) add(head, GEO.cone, shade(fam.col, 0.5), 0.07, 0.5, 0.07, (i - 2) * 0.14, 0.35, 0.1, -0.5, 0, (i - 2) * 0.2);
  } else if (deco === 'spikes') {
    const B = m.body || m.g;
    for (let i = 0; i < 10; i++) add(B, GEO.cone, '#6a6e78', 0.08, 0.5, 0.08, (i % 2 ? 1 : -1) * (0.35 + (i % 3) * 0.12), 1.5 + Math.floor(i / 2) * 0.18, 0.35, -0.6, 0, (i % 2 ? -1 : 1) * 0.5);
    add(head, GEO.cone, '#8a8e98', 0.06, 0.4, 0.06, 0, hy + 0.1, 0.05, -0.3, 0, 0);
  }
  if (m.eyesN && typeof eyeMesh === 'function') for (let i = 0; i < m.eyesN; i++) head.add(eyeMesh(acc, 0.08, 0.07, 0.05, (i - (m.eyesN - 1) / 2) * 0.13, 0.18 + (i % 2) * 0.08, -0.35, (fam.seed + i) % 4));
}
{
  const me = makeEnemy;
  makeEnemy = function (fam, level, o) { bossStyle(fam); return me(fam, level, o); };
  const bm = buildMonster;
  buildMonster = function (fam, mul, rng) { bossStyle(fam); const m = bm(fam, mul, rng); try { decorateBoss(m, fam); } catch (e) {} return m; };
  const se = syncEnt;
  syncEnt = function (e, dt) { se(e, dt); if (e.m && e.m.spin) e.m.spin.rotation.y += dt * 0.8; };
}
// ----- a great deal more to say -----
const HERALD_BY_CAL = {
  hollow: ['The dead do not rest, little ember. They wait. I taught them how.', 'I swore an oath once. The Hollow Oath. It swore me back.', 'Every barrow in this land opened its door for me. Yours will too.', 'Do you hear them? Your ancestors. They are on my side now.', 'I was a king before your grandmother’s grandmother drew breath. I will be one after you rot.', 'Lay down your blade. I will give you a good grave. The best.', 'Your companions will make fine soldiers once they stop breathing.', 'The living are so loud. I came to bring the quiet.', 'Kneel to the Barrow Throne, or lie beneath it.', 'You have killed my soldiers a hundred times. They do not mind. Do you?'],
  ash: ['Everything burns, child. I only stopped pretending otherwise.', 'I wear a crown of ash because there was nothing left to make a better one.', 'Your towns made such lovely kindling.', 'Breathe deep. That is your homeland in the air.', 'The fire asked for a king. I answered.', 'Cinders remember the trees they were. You will remember nothing.', 'Come closer. I want to see your face before it blisters.', 'Ash is honest. It is what everything becomes.', 'I lit the first fire of the Ashen Crown with my own heart. Show me yours.', 'When I am done, the sky will be grey forever, and quiet.'],
  blight: ['Hush. The roots are listening.', 'You cut my children down and they grew back in your footsteps.', 'Rot is only the world remembering how to begin again.', 'I can hear the spores in your lungs. They like you.', 'Every seed is a promise. I have made so many promises.', 'The Green does not hate you. It simply has plans for you.', 'Lie down in the moss. It is softer than you think.', 'Burn my gardens and I will grow from the ash.', 'The Whispering Blight was a lullaby, once. Let me sing it.', 'You smell of iron and fear. Good soil.'],
  drown: ['The sea gives back what it takes. Twisted, but it gives.', 'Every bell in the drowned towns rings for you tonight.', 'Hold your breath, ember. It will not help.', 'I was a sailor, once. Then the tide made me its captain.', 'Salt preserves. I will keep you forever.', 'The Low Tide always comes back. So do I.', 'Your lungs are such small, frightened things.', 'Walk into the water with me. Everyone does, in the end.', 'The deep has no light, no kings, no mercy. Only me.', 'Listen. The waves are saying your name.'],
  brass: ['You are a machine that runs on hope. Inefficient.', 'I counted every soul in this kingdom. The numbers did not add up. I corrected them.', 'The Brass Famine is not cruelty. It is accounting.', 'Your heart beats seventy times a minute. I can fix that.', 'Every gear in me was once a person who argued.', 'Sentiment is friction. I removed it.', 'The engines are hungry, and you are fuel.', 'I built a better world. It simply has no room for you.', 'Wind me down, if you can. Many have tried. They are my springs now.', 'Tick. Tock. Your schedule is ending.'],
  sunder: ['I looked at the stars too long. They looked back. Now I see everything.', 'The sky is a cracked mirror, and I am the crack.', 'Your gods are lights that went out a long time ago.', 'I have mapped your death. It is a lovely constellation.', 'There are no fates. There is only the void, and the void is mine.', 'Do you know how far away the stars are? I brought them closer.', 'Every shard that falls is a world I ended.', 'The Star-Sundering was not a fall. It was a door.', 'Look up, little ember. That is the last thing everyone does.', 'Infinity is cold. Let me share it with you.'],
  frost: ['Winter is patient. I am winter.', 'Your breath is a white flag. Surrender already.', 'Everything I touch becomes still, and stillness is peace.', 'I froze the rivers so the drowning would stop. Is that not kindness?', 'The White Throne remembers every footprint in the snow. Yours ends here.', 'Spring is a lie the sun told you.', 'Come. Sleep. It does not hurt when it is cold enough.', 'The Endless Winter has no end. That is rather the point.', 'Your fire is so small. I can see it shivering.', 'I will keep you, perfect and frozen, at the foot of my throne.'],
  blood: ['Your heart is singing. I can hear every beat.', 'The Crimson Covenant asks only one thing. Everything.', 'Blood is a contract. You signed it when you were born.', 'I drink to your health. Literally.', 'Your companions are trembling. Their blood runs so fast.', 'Every vein in this land runs to my throne.', 'I was thirsty, once. I am still thirsty.', 'Come closer. Let me taste your courage.', 'The moon is red tonight. It always is, now.', 'Bleed for me, ember. Everyone does, in the end.'],
};
const HERO_REPLY = {
  martial: ['I have heard speeches like that. I buried the people who made them.', 'Talk is cheap. Steel is not.', 'Then let us find out which of us is harder to kill.'],
  tank: ['I have stood in front of worse. I am still standing.', 'Hit me, then. Everyone behind me is counting on it.', 'Go through me. If you can.'],
  ranged: ['You are a big target, and I do not miss.', 'Keep talking. I am lining up the shot.', 'Every word buys me another arrow.'],
  arcane: ['I have read about things like you. The ending is always the same.', 'Your power is borrowed. Mine is earned.', 'Let us see how your sorcery fares against mine.'],
  divine: ['There is still light in the world. I carry it.', 'I will pray for you. After.', 'The heavens sent me. You will not like their message.'],
  shadow: ['You will not even see the one that ends you.', 'I have been behind you this whole time.', 'Shadows are where I live. You are standing in mine.'],
  nature: ['The land remembers what you did to it. So do I.', 'Every root and every beast is with me today.', 'You are a sickness. I am the cure.'],
  support: ['I am not alone. That is the difference between us.', 'Look at them. Every one of my friends is worth ten of your monsters.', 'Together, then. All of us.'],
};
const CH_OPEN = [
  'It begins, as these things do, with a rumour that turns out to be true.',
  'The land has not healed from the last darkness, and already another is gathering.',
  'Three times now the world has nearly ended. People have stopped saying it cannot happen.',
  'Bards no longer finish their songs. They do not know how the story ends.',
  'Even the bravest towns bar their doors at dusk now.',
  'Somewhere, a bell tolls for a city that no longer exists.',
  'The old maps are useless. The world has a new shape, and it has teeth.',
  'They call you a hero in the taverns. Out here, nobody calls you anything.',
  'The calamities come faster now. Each one has learned from the last.',
  'Some say the world is dying. Others say it is being born. Both are afraid.',
];
const CAL_NARR = {
  hollow: ['Graves stand open across the land, and the soil is cold inside them.', 'Bells ring at midnight in villages with no one left to pull the ropes.'],
  ash: ['The sky has been grey for weeks. It snows ash in summer.', 'Rivers run warm, then hot, then dry.'],
  blight: ['Fields grow overnight, and nothing that grows in them is wheat.', 'Moss creeps up the walls of towns, and it whispers.'],
  drown: ['The tide comes in further every day, and it does not go back out.', 'Drowned sailors walk the coast roads, looking for home.'],
  brass: ['The forges never stop. Nobody remembers lighting them.', 'People vanish in the night, and the clockwork soldiers get one more.'],
  sunder: ['Stars fall in daylight now. Where they land, nothing grows right again.', 'At night the sky has holes in it, and something looks through.'],
  frost: ['Winter came in midsummer and has not left.', 'Lakes freeze with fish still swimming in them.'],
  blood: ['The moon has been red for forty nights.', 'Cattle are found drained in the fields, and the dogs will not stop howling.'],
};
const CLASS_GREET = {
  martial: ['That is a soldier’s stance. Where did you serve?', 'Mind that blade in here, warrior.', 'You look like you can handle yourself. Good. These days that matters.'],
  tank: ['Gods, you are built like a city gate.', 'Stand there a moment — I feel safer already.', 'Is that armour or a house you are wearing?'],
  ranged: ['A marksman. We could use eyes like yours on the walls.', 'Keep your bowstring dry, friend. Rain is coming.', 'I saw you take a crow off a steeple on the way in. Show-off.'],
  arcane: ['Please do not set anything on fire.', 'You have that look. The one people get after reading too much.', 'Magic? Here? Hm. Just keep it pointed away from the bar.'],
  divine: ['Bless you — no, really, could you? It has been a hard week.', 'A holy one! Say a word for my mother, would you?', 'The light walks with you. I can almost see it.'],
  shadow: ['I did not hear you come in. I do not like that.', 'Keep your hands where I can see them, friend.', 'You move like smoke. Are you here to buy, or to steal?'],
  nature: ['You smell like rain and pine. Welcome.', 'The birds went quiet when you came in. Strange.', 'A warden of the wilds — the forest must be in a bad way.'],
  support: ['You are the one they follow, are you not? I can tell.', 'Ah, a leader. Buy a round and they will love you forever.', 'Your friends talk about you when you are not listening. Kindly, mostly.'],
};
const CAMP_CLASS = {
  martial: ['You fight like someone who was trained, then forgot the rules on purpose.', 'Teach me that turn you did with the blade. No? Later.'],
  tank: ['I have watched you take hits that would flatten an ox. How?', 'Thank you for standing in front. Every time.'],
  ranged: ['You never miss, do you? It is unsettling.', 'I swear you shot that thing before it had decided to attack.'],
  arcane: ['What does it feel like, the magic? Does it hurt?', 'You mutter in your sleep. Equations, I think.'],
  divine: ['Do you ever doubt? Even a little?', 'I felt your healing in the last fight. Like warm water.'],
  shadow: ['I lose track of you in every battle. Then something falls over dead.', 'Where do you go, when you vanish like that?'],
  nature: ['The animals trust you. I am starting to as well.', 'You talk to trees. Do they ever answer?'],
  support: ['You hold us together. You know that, right?', 'Every fight, you are watching all of us at once. How?'],
};
// fold the new lines into the existing pools
L_WAR_FOE.push('Turn back, {H}. This war is older than you and will outlast you.', 'Our dead are watching. Make them proud, brothers!', 'Look at them, {R}! Farmers with borrowed swords!', 'No quarter. No prisoners. No mercy.', 'The {R} will pay in blood for every inch of this field.', 'Today {F} writes its name in the earth — with your bones.');
L_WAR_FRIEND.push('Hold, hold — now! Break them!', 'If I fall, carry the banner. If you fall, I will carry you.', 'They outnumber us. They always do. Smile anyway.', 'This is the field they will name after us.', 'Remember why we fight. Then forget it, and fight.', 'On my signal — loose everything!');
L_DARK_INTRO.push('You have been a nuisance, {H}. We are the cure for nuisances.', 'The others failed. We are not the others.', 'Your bounty bought our attention. Your death buys our dinner.', 'We have been hunting you for three days. You are slower than the rumours.', 'Every one of us has killed a hero. You will make a fine set.', 'Pray, if you know how. We will wait.');
L_FEAR.push('I have heard of these four. Nobody has ever described them twice.', 'My hands are shaking. That has not happened in years.', 'If I do not make it — no. Never mind. Fight.', 'They are just people. Very, very good people at killing.', 'Watch the quiet one. It is always the quiet one.', 'Back to back. Now.');
L_COL_NARR.push('The earth splits. A thing larger than a castle drags itself into the light.', 'Its shadow arrives a full breath before it does.', 'Old songs warned of this. Nobody sang them loudly enough.', 'Trees fall like grass beneath it. It does not notice.', 'The wind changes. The sky changes. The world makes room for it.', 'It has been asleep since before the first kingdom. Now it is hungry.', 'Its heartbeat shakes the stones loose from the hills.');
L_COL_VOICE.push('…I REMEMBER… WHEN THE MOUNTAINS… WERE YOUNG…', '…TINY… BRAVE… CRUNCHY…', '…YOUR KIND… ALWAYS COMES… WITH SHARP… LITTLE… STINGS…', '…SLEEP… WAS BETTER… THAN THIS…', '…I WILL… WEAR YOUR CITIES… LIKE RINGS…', '…THE STARS… SENT ME… TO END… THE NOISE…', '…YOU ARE… THE ITCH… I CAME… TO SCRATCH…');
L_AWE.push('That is not a monster. That is weather with eyes.', 'I want my mother. I am not ashamed to say it.', 'Climb it? We are going to climb that?', 'Someone write this down. Nobody will believe us.', 'It is beautiful. Horrible, but beautiful.', 'Spread out! Do not give it one target!');
L_DEPTH_NARR.push('The stone grows warm the deeper you go, as if the {L} has a heart.', 'Carvings on the walls show people descending. None of them show anyone coming back up.', 'Old bones line the stairway, arranged with terrible care.', 'Somewhere below, water drips in a rhythm too steady to be natural.', 'The torchlight bends toward the dark, as if pulled.', 'This place was sealed from the inside. Someone wanted to keep something in — or keep themselves in.', 'Whispers drift up the stairwell in a language older than the {L} itself.');
L_DEPTH_PARTY.push('If I start talking to the walls, hit me.', 'Count the chambers out loud. It helps.', 'Do you smell that? Copper. Lots of it.', 'Light another torch. Light two.', 'Keep your voice down. Things down here are listening.', 'Supplies check: potions, rope, courage. Two out of three.');
BANTER.push(
  ['Why do you keep that ugly old ring?', 'It belonged to the bravest person I knew. I wear it so I remember to be brave.'],
  ['Do you think the monsters dream?', 'I hope so. I hope they dream about us.'],
  ['When I was a child I wanted to be a baker.', 'What happened?', 'I burnt the bakery down. Long story.'],
  ['That colossus — do you think there are more of them?', 'I think we should stop asking questions like that.'],
  ['You fought well today.', 'I always fight well.', 'You fell over twice.', 'Strategically.'],
  ['Where will you go, after all this?', 'Somewhere boring. Somewhere with no prophecies.'],
  ['Pass the stew.', 'There is no stew.', 'Then what have I been eating?', 'Best not to ask.'],
  ['I wrote a letter home. I do not know if anyone is left to read it.', 'Send it anyway. Someone always is.'],
  ['Do you trust {H}?', 'With my life. I already have, a dozen times.'],
  ['The night sounds wrong.', 'It is {C}. Everything sounds wrong now. Get some sleep.'],
);
for (const k in TALK.self) if (TALK.self[k]) TALK.self[k].push('Every night by the fire, I feel a little more like myself.', 'Do you remember the first battle we fought together? I do. Every detail.');
TALK.journey.push('{T} felt almost safe. Almost. Then I saw the boarded windows.', 'There is a song about {C} now. I hate it. It is catchy.', 'I carved a notch in my belt for every {F}. I need a new belt.', 'Have you noticed the sky gets darker every chapter of this mess?');
// ----- wire the new words in -----
{
  const bc = battleCut;
  battleCut = function (pack) {
    const shots = bc(pack), P = G.P, r = CUT_RNG(), arch = P.ch.cls.arch, H = P.ch.name.split(' ')[0];
    if (pack.boss && shots.length) {
      const ci = G.chapterInfo, pool = HERALD_BY_CAL[ci.cal.id], lead = G.enemies.find((e) => e.boss);
      if (pool && lead) {
        const s = shots.find((x) => x.who === ci.herald.full); if (s) s.line = r.pick(pool);
        shots.splice(2, 0, { cam: camClose(lead, -0.4, 3.2), who: ci.herald.full, line: r.pick(pool.filter((l) => l !== (s && s.line))), col: '#d9a8ff', voice: lead });
      }
      const last = shots[shots.length - 1]; if (last && last.who === H) last.line = r.pick(HERO_REPLY[arch] || HERO_REPLY.martial);
    }
    if (pack.enc === 'dark') { const last = shots[shots.length - 1]; if (last && last.who === H) last.line = r.pick(HERO_REPLY[arch] || HERO_REPLY.martial); }
    return shots;
  };
  const cc = chapterCut;
  chapterCut = function () {
    const shots = cc(), ci = G.chapterInfo, r = CUT_RNG(), P = G.P;
    const extra = [CH_OPEN[(G.chapter - 1) % CH_OPEN.length]].concat(r.shuffle((CAL_NARR[ci.cal.id] || []).slice()).slice(0, 1));
    const gy = heightAt(P.pos.x, P.pos.z);
    extra.forEach((line, i) => shots.splice(1 + i, 0, { cam: camOrbit(P.pos.x, P.pos.z, 40 + i * 12, 18 + i * 4, i * 2.1, i * 2.1 + 0.6, 2), line }));
    const al = partyVoices(); if (al.length && G.chapter > 1) shots.push({ cam: camDolly([P.pos.x + 3, gy + 2, P.pos.z + 3], [P.pos.x + 2, gy + 1.9, P.pos.z + 1.5], [P.pos.x, gy + 1.7, P.pos.z]), who: al[0].name || 'Companion', line: 'Again, then. One more darkness to put out.', col: '#9ff0b0' });
    return shots;
  };
  const nm = npcMenu;
  npcMenu = function (npc, text) {
    const d = npc.data, arch = G.P && G.P.ch.cls.arch;
    if (d.role !== 'companion' && d.role !== 'arenamaster' && d.role !== 'board' && arch && text === '“' + d.greet + '”' && new RNG(hashStr(d.id + '|cg|' + (G.qn[d.id] || 0))).chance(0.55)) text = '“' + d.greet + ' ' + new RNG(hashStr(d.id + arch)).pick(CLASS_GREET[arch]) + '”';
    return nm(npc, text);
  };
  const tl = talkLine;
  talkLine = function (c) { const arch = G.P.ch.cls.arch; return Math.random() < 0.25 && CAMP_CLASS[arch] ? new RNG(Date.now() & 0xffff).pick(CAMP_CLASS[arch]) : tl(c); };
}
// ----- landmarks: films when found, and before going down -----
function lmHeight(d) { return 45 + (d.v || 0) * 10; }
const LM_FIND = {
  forest: ['Ancient trunks rise like the pillars of a drowned cathedral.', 'Roots older than any kingdom hold the earth together here.'],
  swamp: ['The mist parts, and something leans out of the mire that should have sunk long ago.', 'It rots, and rots, and somehow never falls.'],
  desert: ['The sand gives up a shape that was buried for a thousand years.', 'Heat shimmers around it, like the air itself is afraid.'],
  tundra: ['Ice and stone, carved by winds that never stop.', 'It glitters, cold and enormous, against the white.'],
  ash: ['Black stone, still warm. Something burned here and never stopped smouldering.', 'The ground around it is glass.'],
  high: ['The peaks part, and there it stands, older than the storms that batter it.', 'Thunder seems to circle it, waiting for permission.'],
  plains: ['Stones stand in the grass, too regular to be natural, too old to be remembered.', 'The wind is quieter here, as if it is listening.'],
};
const LM_GENERIC = ['No map in any town marks this place.', 'Whoever raised it is long gone. Whatever lives beneath it is not.', 'Your companions fall silent without being told.', 'You feel watched from below.', 'There is a way down, somewhere at its foot.', 'Travellers tell stories about places like this. The stories never end well.', 'It has outlived every empire that tried to claim it.', 'The air tastes of iron and old rain.', 'Something here remembers the world before the calamities.', 'A path of broken stones leads to an opening at its base — a way into the Depths.'];
function landmarkShots(d, entering) {
  const r = CUT_RNG(), H = lmHeight(d), gy = heightAt(d.x, d.z), shots = [], a0 = r.range(0, TAU);
  const orbit = (rad, hh, a, b, ly) => (k) => { const ang = lerp(a, b, k), x = d.x + Math.cos(ang) * rad, z = d.z + Math.sin(ang) * rad; return [x, Math.max(heightAt(x, z) + 3, gy + hh), z, d.x, gy + (ly === undefined ? H * 0.45 : ly), d.z]; };
  shots.push({ cam: orbit(H * 2.2, H * 0.9, a0, a0 + 0.7), who: null, line: entering ? r.pick(LM_GENERIC.slice(4)) : d.name + '. ' + r.pick(LM_FIND[d.biome] || LM_GENERIC), d: 5 });
  shots.push({ cam: orbit(H * 1.2, H * 0.25, a0 + 1.4, a0 + 2.3, H * 0.75), who: null, line: r.pick(LM_GENERIC), d: 4.6 });
  shots.push({ cam: orbit(H * 0.75, 3, a0 + 3.2, a0 + 3.6, H * 0.9), who: null, line: entering ? 'You find the way down. The steps are worn by feet that were not human.' : r.pick(LM_GENERIC), d: 4.2 });
  if (entering && G.party.length) { const c = G.party[0]; shots.push({ cam: orbit(H * 1.6, H * 0.5, a0 + 4.2, a0 + 4.6), who: c.name, line: r.pick(L_DEPTH_PARTY).replace('{N}', 'All those'), col: '#9ff0b0', voice: c }); }
  return shots;
}
{
  const ul = updateLandmarks;
  updateLandmarks = function (px, pz) {
    const n0 = LM_FOUND.size; ul(px, pz);
    if (LM_FOUND.size > n0 && !G.cut && !G.cutsOff && G.state === 'explore') {
      let key = null; for (const k of LM_FOUND) key = k;
      const b = LMB.get(key); if (b && b.d) playCut(landmarkShots(b.d, false), () => {});
    }
  };
  const se = startEncounter;
  startEncounter = function (pack) {
    if (pack && pack.mega && !pack.filmed && !G.cutsOff && !G.cut && G.state === 'explore') {
      pack.filmed = true;
      const d = LMB.get(pack.dg.key.slice(1)); const info = d && d.d ? d.d : { x: pack.x, z: pack.z, biome: pack.dg.biome, name: pack.dg.name, v: 1 };
      playCut(landmarkShots(info, true), () => se(pack));
      return;
    }
    return se(pack);
  };
}
// ----- show passives and signatures where players look -----
{
  const ps = skillDesc;
  skillDesc = function (sk) { return (sk.sig ? 'Class signature. ' : '') + ps(sk); };
}
function passiveHtml(cls) { const p = PASSIVE[cls.arch]; return p ? '<div class="skl"><b style="color:#ffd07a">' + esc(p[0]) + ' <span class="tag">Class passive</span></b>' + esc(p[1]) + '</div>' : ''; }

for (const k in PASSIVE) if (ARCH[k]) ARCH[k].d += ' Passive — ' + PASSIVE[k][0] + ': ' + PASSIVE[k][1].charAt(0).toLowerCase() + PASSIVE[k][1].slice(1);
Object.assign(CAL_NARR, {
  hollow: CAL_NARR.hollow.concat(['The dogs will not go near the churchyards.', 'Old soldiers have been seen marching on the roads, still in the armour they were buried in.', 'Mourners leave lanterns on graves now — not to remember, but to see what climbs out.']),
  ash: CAL_NARR.ash.concat(['Farmers wear wet cloth over their mouths to work the fields.', 'Whole forests stand black and leafless, still warm to the touch.', 'Every well in the south tastes of smoke.']),
  blight: CAL_NARR.blight.concat(['The bread has started to sprout before it is baked.', 'Flowers bloom in the shapes of faces.', 'Woodcutters have stopped going out. The ones who did came back with bark for skin.']),
  drown: CAL_NARR.drown.concat(['Fishermen pull up nets full of rings and teeth.', 'Rain falls salty now, and it never quite stops.', 'Children dream of bells under the sea and wake up wet.']),
  brass: CAL_NARR.brass.concat(['You can hear the ticking in the hills at night, like a heartbeat made of metal.', 'Smiths wake to find their tools gone and their forges cold.', 'The roads are watched by things with glass eyes and no patience.']),
  sunder: CAL_NARR.sunder.concat(['Compasses spin. Sailors navigate by prayer.', 'Fragments of falling stars hum in the dark, and people who touch them stop sleeping.', 'Astronomers burn their charts. The sky no longer matches them.']),
  frost: CAL_NARR.frost.concat(['Birds freeze on the wing and fall like stones.', 'Whole villages are found perfectly preserved, sitting at their tables.', 'The fires burn blue, and give no warmth.']),
  blood: CAL_NARR.blood.concat(['Wine turns thick in the barrel overnight.', 'Every mirror in the land shows a red sky behind you.', 'Villages lock their doors at sundown and do not answer knocking, even from family.']),
});
const MEGA_VOICE = {
  crown: ['Kneel in my halls, little guests. Everyone else did.', 'This was a kingdom before it was a grave. It is still my kingdom.', 'Come down. I have been holding court for no one for so long.'],
  growths: ['Down, down, into the roots. You will feed something lovely.', 'Every chamber is a mouth. Every mouth is mine.', 'Walk softly. You are walking on my children.'],
  pipes: ['Intruders logged. Disposal scheduled.', 'Every chamber is a gear. You are grit. Grit is ground away.', 'Welcome. Please proceed to the furnace.'],
  shards: ['I dream of you already. You die so beautifully in my dreams.', 'Sleep, when you reach me. The dreaming is better than the waking.', 'Every step down is a step into my thoughts.'],
  coral: ['The water rises with every step you take.', 'Down here, nobody hears you drown.', 'Come and rest beneath the tide.'],
  jaws: ['I can smell you from the bottom of the world.', 'All these chambers are my throat. Keep walking.', 'Hungry. Always. Hungry.'],
  veins: ['Do you feel it beating? That is me. The whole place is me.', 'You are inside me now, little ones.', 'Every chamber pumps a little closer to my heart.'],
  spikes: ['None pass the Warden. None.', 'I was set here to keep the deep in, and you out. I will do both.', 'Turn back. It is the last kindness I offer.'],
};
{
  const bc2 = battleCut;
  battleCut = function (pack) {
    const shots = bc2(pack);
    if (pack.mega && pack.bossFam && shots.length) {
      bossStyle(pack.bossFam); const pool = MEGA_VOICE[pack.bossFam._deco] || MEGA_VOICE.spikes, r = CUT_RNG();
      shots.push({ cam: camOrbit(0, 0, 6, 2.5, 1.6, 0.9, 1.6), who: pack.bossFam.name, line: r.pick(pool), col: '#ff9ad0', voice: { name: pack.bossFam.name, race: { sc: 1.6 } } });
    }
    return shots;
  };
}

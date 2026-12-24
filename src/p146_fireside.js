// =============================== Addendum 11 step 2: promises, stances, the mirror, sparks and siding ===============================
// ---- §6.2 promises: a line that commits the hero writes a machine-checkable hook; kept +0.5, broken −1 and named ----
function promisesOf(c) { const C = convoOf(c); return C.promises || (C.promises = {}); }
function openPromises(c) { return Object.values(promisesOf(c)).filter((p) => p.state === 'open'); }
function makePromise(c, hook, text) {
  const P = promisesOf(c); if (openPromises(c).length >= 2) return null; // the generator stops offering at two
  const id = hook + ':' + (ext().campN || 0); P[id] = { id, hook, text, state: 'open', madeCamp: ext().campN || 0 }; return P[id];
}
function keepPromise(c, hook, line) {
  for (const p of openPromises(c)) if (p.hook === hook) { p.state = 'kept'; bondAdd(c, 0.5, 'kept'); cdata(c).pendLine = line || 'You said you would. You did. I won\'t forget that.'; }
}
function breakPromise(c, hook) {
  for (const p of openPromises(c)) if (p.hook === hook) { p.state = 'broken'; bondAdd(c, -1, 'broken'); cdata(c).pendLine = 'You said — “' + p.text + '” You said it to my face.'; }
}
{ // the promise lines: the oath ("We will. I swear it.") and the nemesis ("I will be there when you face it.")
  const cp = convoPick;
  convoPick = function (i, k) {
    const S = G._cv, c = G.party[i];
    try {
      if (!G.canonWorld && S && c) {
        const opt = S.beat === 1 ? S.ch[k] : S.b2 && S.b2[k];
        if (opt && S.cls === 'unfinished' && opt[0] === 'solemn') makePromise(c, 'oath', S.beat === 1 ? 'An oath is an oath. We\'ll keep it.' : 'We will. I swear it.');
        if (opt && S.cls === 'scar' && opt[0] === 'prag' && c.comp.muster && c.comp.muster.thread.kind === 'named-foe') makePromise(c, 'nemesis', 'We\'ll end what did it.');
        if (S.cls === 'stance' && opt) return stancePick(i, k);
        if (S.cls === 'spark' || S.cls === 'mirror' || S.cls === 'release') return;
      }
    } catch (e) {}
    return cp.apply(this, arguments);
  };
  // kept: the oath fulfilled; broken: the camp closes with it ready (the hooked moment passing)
  const cc = campfireClick;
  campfireClick = function (a) {
    if (!G.canonWorld && typeof a === 'string') {
      const p = a.split(':'), c = G.party[+p[1]];
      if (p[0] === 'cq' && c) { const d = cdata(c), n0 = d.done.length; const r = cc(a); if (d.done.length > n0) keepPromise(c, 'oath', 'You swore we\'d get to it. We got to it.'); return r; }
      if (p[0] === 'cpr' && c) return releaseAsk(+p[1]);
      if (p[0] === 'cprx' && c) { for (const pr of openPromises(c)) if (pr.id === p.slice(2).join(':')) pr.state = 'released'; const per = c.comp.persona; return compMenu(+p[1], '“' + ({ proud: 'Fine. I release you. Don\'t make me regret it.', wry: 'Already forgotten. Mostly.', stoic: 'Released.', cheerful: 'Of course! Oh — of course.', grim: 'Then don\'t say things like that again.', scholar: 'Noted, and struck from the record.', devout: 'You are released. Go lighter.', feral: '(A nod, slow.)' })[per] + '”'); }
      if (a === 'cleave' || a === 'leave') { for (const x of G.party) { const d = cdata(x), s = cqActive(x); if (s && d.prog >= s.n) breakPromise(x, 'oath'); } }
      if (a === 'cfire') { const sp = sparkFind(); if (sp) return sparkStart(sp); }
    }
    return cc(a);
  };
  const nr = nemesisRetire;
  nemesisRetire = function (qid) { const r = nr.apply(this, arguments); try { for (const c of G.party) if (c.comp && qid === c.comp.id + '#gate') keepPromise(c, 'nemesis', 'You were there. When it fell, you were there.'); } catch (e) {} return r; };
  const cm = compMenu;
  compMenu = function (i, text) {
    try { const c = G.party[i]; if (!G.canonWorld && c && c.comp && openPromises(c).length) G._xopts = (G._xopts || []).concat([['About what I promised…', 'cpr:' + i]]); } catch (e) {}
    return cm(i, text);
  };
}
function releaseAsk(i) {
  const c = G.party[i], L = openPromises(c); if (!L.length) return compMenu(i);
  return campOpen(c.name, convoHeader(c), '“You want to take it back.”', L.map((p) => ['Release me from: “' + p.text + '”', 'cprx:' + i + ':' + p.id]).concat([['Never mind', 'cp:' + i]]));
}
// ---- §6.3 stances: the game's actual arguments, asked at fires across the run ----
const STANCE = {
  gods: { q: ['Do you think the gods are dead, {H}? Or sleeping? Or were there never any?', 'Tell me honestly — the gods. Dead, sleeping, or a story?'], kind: 'faith', a: [['dead', 'blunt', 'Dead. We\'ve seen the corpses.'], ['sleeping', 'solemn', 'Sleeping. And one day they\'ll wake to what we did.'], ['never', 'wry', 'There never were any. Just very confident weather.']] },
  cut: { q: ['A world that chooses who gets to exist. Is that cruel, or just honest?', 'The Cut. Cruel or honest? I need to know which one you think it is.'], kind: 'faith', a: [['cruel', 'warm', 'Cruel. Nobody should be chosen out of being.'], ['honest', 'blunt', 'Honest. The world was always choosing. Now we can see it.'], ['weather', 'prag', 'Neither. It\'s weather. We plan around it.']] },
  calamity: { q: ['The calamities. Punishment? Weather? Or are they hunting something?', 'Why do you think they come? Truly?'], kind: 'ambient', a: [['punish', 'solemn', 'Punishment. Something was owed, and it\'s being collected.'], ['weather', 'prag', 'Weather. Terrible weather with teeth.'], ['hunt', 'curious', 'Hunting. I think they\'re looking for something. Maybe us.']] },
  death: { q: ['When we die — does the Chronicle make it mean something?', 'If I fall, {H}, will it have meant anything?'], kind: 'grief', a: [['chronicle', 'solemn', 'Yes. The Chronicle keeps us. That\'s meaning.'], ['nothing', 'blunt', 'No. Dead is dead. The meaning is what we do first.'], ['we', 'warm', 'It means what we make it mean. I\'ll make yours mean something.']] },
  home: { q: ['Is there a home, after all this? For any of us?', 'Where will you go when it\'s over? If it\'s ever over?'], kind: 'ambient', a: [['build', 'warm', 'We\'ll build one. Together, if you\'ll have it.'], ['road', 'wry', 'The road is home. It has better views and worse beds.'], ['none', 'blunt', 'No. Not for people like us.']] },
};
SUBJECT.stance = { kind: 'ambient' };
function stanceLog() { const X = ext(); return X.stances || (X.stances = []); }
{
  const pt = pickTopic;
  pickTopic = function (c) {
    const T = pt.apply(this, arguments);
    try {
      if (G.canonWorld || !c.comp) return T;
      const d = cdata(c), C = convoOf(c), n = ext().campN || 0, rng = new RNG(hashStr(c.comp.id + '|st|' + n));
      // the mirror: a scholar who has heard you tell different people different things
      if (c.comp.persona === 'scholar' && mirrorDue(c)) return { cls: 'mirror', frame: 0, x: T.x };
      if (T.cls === 'reveal' || ((SUBJECT[T.cls] || {}).kind === 'scar' && T.cls !== 'scar')) return T; // pressure wins
      const open = Object.keys(STANCE).filter((q) => !(C.stances || {})[q]);
      if (d.bond >= 3 && open.length && (!C.classes.stance || n - C.classes.stance.last >= 2) && rng.next() < 0.4) return { cls: 'stance', frame: d.bond >= 8 ? 1 : 0, x: T.x, q: rng.pick(open) };
    } catch (e) {}
    return T;
  };
  const cs = convoStart;
  convoStart = function (i) {
    const c = G.party[i]; if (G.canonWorld || !c || !c.comp) return cs.apply(this, arguments);
    const d = cdata(c); if (d.talked === G.camp.n) return cs.apply(this, arguments);
    const T = pickTopic(c);
    if (T.cls === 'stance') {
      const Q = STANCE[T.q], per = c.comp.persona, x = talkCtx2(c);
      const ch = Q.a.map((o) => [o[1], cellValue(per, o[1], T.q === 'death' ? 'cost' : T.q === 'gods' || T.q === 'cut' ? 'calamity' : 'land', d.bond), o[2], o[0]]);
      G._cv = { i, cls: 'stance', q: T.q, frame: T.frame, ch, beat: 1, total: 0, x };
      return campOpen(c.name, convoHeader(c), '“' + (PFX[per] || PFX.stoic)[T.frame] + fillS(Q.q[T.frame], x) + '”', ch.map((v, k) => [v[2], 'cv:' + i + ':' + k]));
    }
    if (T.cls === 'mirror') return mirrorStart(i);
    return cs.apply(this, arguments);
  };
}
function stancePick(i, k) {
  const S = G._cv, c = G.party[i], d = cdata(c), C = convoOf(c), n = ext().campN || 0, per = c.comp.persona;
  const [ap, v, , pos] = S.ch[k]; const out = v > 0 ? 'warm' : v < 0 ? 'stung' : 'flat';
  bondAdd(c, v, 'stance');
  (C.stances = C.stances || {})[S.q] = pos;
  stanceLog().push({ q: S.q, pos, to: c.comp.id, name: c.name, camp: n });
  d.talked = G.camp.n; G._cv = null;
  const cl = C.classes.stance || (C.classes.stance = { n: 0, last: 0 }); cl.n++; cl.last = n;
  const react = (CV_REACT[out][per] || CV_REACT[out].stoic)[n % 2];
  saveGame();
  return compMenu(i, '“' + react + '”\n\n“' + (CLOSE[per] || CLOSE.stoic) + '”');
}
// consistency is tracked across companions: two different answers to one question, both on the record
function stanceSplit() { const L = stanceLog(), by = {}; for (const s of L) (by[s.q] = by[s.q] || new Set()).add(s.pos); for (const q in by) if (by[q].size > 1) return q; return null; }
function mirrorDue(c) { const C = convoOf(c); return !C.mirrored && !!stanceSplit() && stanceLog().some((s) => s.to !== c.comp.id); }
function mirrorStart(i) {
  const c = G.party[i], H = G.P.ch.name.split(' ')[0];
  G._cv = { i, cls: 'mirror', ch: [['curious', 0.5], ['blunt', 0.5], ['wry', -0.5]], beat: 1, total: 0 };
  return campOpen(c.name, convoHeader(c), '“You talk like a mirror, ' + H + '. To each of us, our own face. I have started writing down which one is yours.”', [['I say what each person can hear.', 'cmr:' + i + ':0'], ['I say what the moment needs.', 'cmr:' + i + ':1'], ['Write faster. I change my mind a lot.', 'cmr:' + i + ':2']]);
}
{
  const cc = campfireClick;
  campfireClick = function (a) {
    if (!G.canonWorld && typeof a === 'string' && a.indexOf('cmr:') === 0) {
      const [, iv, kv] = a.split(':'), c = G.party[+iv], S = G._cv; if (!c || !S) return fireMenu();
      const d = cdata(c), C = convoOf(c), v = S.ch[+kv][1]; bondAdd(c, v, 'mirror'); C.mirrored = true; d.talked = G.camp.n; G._cv = null; saveGame();
      return compMenu(+iv, '“' + (['Honest. Which is more than most of the mirrors I\'ve met.', 'Owned, at least. I\'ll take owned.', 'Hm. The joke is also an answer. I\'m writing that down too.'][+kv]) + '”');
    }
    if (!G.canonWorld && typeof a === 'string' && a.indexOf('csp:') === 0) return sparkPick(+a.split(':')[1]);
    return cc(a);
  };
}
// a companion's death: the one who heard your stance on death repeats it at the next fire
{
  const k0 = kill;
  kill = function (e, src) {
    const r = k0.apply(this, arguments);
    try {
      if (!G.canonWorld && e && e.ch && e.dead && e.ch.comp && !e._mourned) { e._mourned = true; const st = stanceLog().filter((s) => s.q === 'death'); for (const c of G.party) { if (c === e.ch) continue; const s = st.find((x) => x.to === c.comp.id); if (s) cdata(c).pendLine = ({ chronicle: 'You told me the Chronicle keeps us. Is ' + e.ch.name.split(' ')[0] + ' kept? Say yes.', nothing: 'Dead is dead, you said. You were right. I hate that you were right.', we: 'You said we make it mean something. Then make ' + e.ch.name.split(' ')[0] + '\'s mean something.' })[s.pos]; } }
    } catch (er) {}
    return r;
  };
}
// ---- §7 sparks: two companions on a live topic, personas pulling opposite ways; the player sides or defuses ----
const AXES = [
  ['faith', 'devout', ['wry', 'feral', 'scholar']], ['grief', 'grim', ['cheerful', 'wry']], ['pride', 'proud', ['wry', 'scholar']],
  ['method', 'scholar', ['feral', 'stoic']], ['mercy', 'grim', ['cheerful', 'devout']],
];
const SPARK = {
  faith: { open: 'The talk turns to {C}, and whether anything up there is listening.', A: ['Something holds us. I have felt it, every night of this road.', 'Mock it if you must. It has carried me further than my legs.'], B: ['Something holds us? Something dropped us, more like.', 'It carried you. Fine. It also carried {C} here. Ask it about that.'], sa: 'There\'s something in it. I\'ve seen faith keep people standing.', sb: 'Whatever\'s up there, we\'re the ones down here doing the work.' },
  grief: { open: 'Someone mentions {Q}, and the fire goes quiet.', A: ['We carry them in silence. That\'s what they\'re owed.', 'Laugh if you like. They can\'t.'], B: ['Silence? They\'d hate silence. Tell the stupid stories.', 'If I don\'t laugh, I stop walking. Choose.'], sa: 'Some things should be carried quietly.', sb: 'Tell the stories. They\'d want the noise.' },
  pride: { open: 'The talk turns to names — what they\'re worth, who keeps them.', A: ['A name is a thing you keep standing. You don\'t bargain it.', 'You\'d trade yours for a warm bed.'], B: ['A name is a hypothesis. You test it. Mostly it fails.', 'I\'d trade it for a warm bed and two good boots. Wouldn\'t you?'], sa: 'A name kept standing is worth something.', sb: 'A name is what you do, not what you keep.' },
  method: { open: 'The argument starts over a map, and ends somewhere else entirely.', A: ['If we knew why they came, we could stop guessing where.', 'Knowing is a kind of doing. The slowest kind, but it lasts.'], B: ['You read. I hunt. Guess which one eats tonight.', 'Knowing never stopped a blade.'], sa: 'Knowing first. We stop walking blind.', sb: 'Doing first. The thinking can catch up.' },
  mercy: { open: 'They argue over the last fight — over what the fallen were owed. Enemies included.', A: ['They were trying to kill us. They\'re owed nothing.', 'Mercy is for the living, and there weren\'t many.'], B: ['They were people once. They\'re owed a word, at least.', 'We\'re not them. That\'s the point. That\'s the whole point.'], sa: 'They chose their side. That\'s the end of it.', sb: 'We give them a word. It costs us nothing.' },
  road: { open: '{Q} is still in everyone\'s mouth. Somebody has to say what it meant.', A: ['We lost because we were slow. That\'s all it means.', 'Next time we move first.'], B: ['We lost because it couldn\'t be won. Some things can\'t.', 'Don\'t turn the dead into a lesson.'], sa: 'We were slow. We get faster.', sb: 'It couldn\'t be won. We carry it anyway.' },
};
function sparkFind() {
  if (G.canonWorld || !G.camp || G.camp.spark !== undefined || G.party.length < 2) return null;
  const n = ext().campN || 0, X = ext(), cd = X.sparkCd || (X.sparkCd = {}), x = talkCtx2(G.party[0]);
  const fresh = x.qLast && x.qLast.ok === false && (G.time - x.qLast.t) < 2 * 900;
  for (let i = 0; i < G.party.length; i++) for (let j = 0; j < G.party.length; j++) {
    if (i === j) continue; const A = G.party[i], B = G.party[j]; if (!A.comp || !B.comp) continue;
    const pa = A.comp.persona, pb = B.comp.persona;
    for (const [ax, a, bs] of AXES) if (pa === a && bs.includes(pb) && !(cd[ax + '|' + A.comp.id + '|' + B.comp.id] > n - 4)) { if (ax === 'grief' && !x.qLast && !x.N) continue; return { ax, A: i, B: j, x }; }
    if (fresh && i < j && !(cd['road|' + A.comp.id + '|' + B.comp.id] > n - 4)) return { ax: 'road', A: i, B: j, x };
  }
  return null;
}
function sparkStart(sp) {
  G.camp.spark = sp; const T = SPARK[sp.ax], A = G.party[sp.A], B = G.party[sp.B], x = sp.x;
  const nA = A.name.split(' ')[0], nB = B.name.split(' ')[0];
  const lines = [fillS(T.open, x), nA + ': “' + fillS(T.A[0], x) + '”', nB + ': “' + fillS(T.B[0], x) + '”', nA + ': “' + fillS(T.A[1], x) + '”', nB + ': “' + fillS(T.B[1], x) + '”', 'They both look at you.'];
  ext().sparkCd[sp.ax + '|' + A.comp.id + '|' + B.comp.id] = ext().campN || 0;
  for (const c of G.party) { if (c === A || c === B) continue; const d = cdata(c); if (d.talked !== G.camp.n) d.bond = Math.min(10, d.bond + 0.5); } // the others still have the fire
  return campOpen('Around the fire', nA + ' and ' + nB, lines.join('\n'), [[fillS(T.sa, x), 'csp:0'], [fillS(T.sb, x), 'csp:1'], ['Enough, both of you. Eat something. We walk at dawn.', 'csp:2']]);
}
function sparkPick(k) {
  const sp = G.camp && G.camp.spark; if (!sp) return fireMenu();
  const A = G.party[sp.A], B = G.party[sp.B], nA = A.name.split(' ')[0], nB = B.name.split(' ')[0], CA = convoOf(A), CB = convoOf(B);
  let text;
  if (k === 2) text = 'They grumble, and let it go. For tonight.';
  else {
    const W = k === 0 ? A : B, L = k === 0 ? B : A;
    bondAdd(W, 0.5, 'sided'); bondAdd(L, -0.5, 'sidedagainst');
    (convoOf(W).sides = convoOf(W).sides || []).push({ ax: sp.ax, n: ext().campN, sign: 1 }); (convoOf(L).sides = convoOf(L).sides || []).push({ ax: sp.ax, n: ext().campN, sign: -1 });
    text = W.name.split(' ')[0] + ' nods, satisfied. ' + L.name.split(' ')[0] + ' says nothing for the rest of the night.';
  }
  G.camp.spark = null; saveGame();
  return fireMenu(text);
}

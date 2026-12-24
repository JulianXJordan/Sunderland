// =============================== Addendum 11 step 1: fireside conversations — approaches, the resonance matrix, the topic engine, bond both ways, memory ===============================
// Every line here is a template with slots. Approaches are never labelled; deltas are never displayed.
const APPR = ['blunt', 'warm', 'wry', 'curious', 'solemn', 'prag'];
// base cells: +0.5 warms, 0 tolerates, −0.5 stung; DEEP marks the cell that reaches the persona's core (doubles on scar/arc topics)
const MATRIX = {
  stoic: { blunt: 0.5, warm: -0.5, wry: -0.5, curious: 0, solemn: 0, prag: 0.5 },
  cheerful: { blunt: -0.5, warm: 0.5, wry: 0.5, curious: 0, solemn: -0.5, prag: 0 },
  grim: { blunt: 0.5, warm: 0, wry: -0.5, curious: -0.5, solemn: 0.5, prag: 0 },
  scholar: { blunt: -0.5, warm: 0, wry: 0.5, curious: 0.5, solemn: 0, prag: 0 },
  proud: { blunt: -0.5, warm: 0.5, wry: -0.5, curious: 0, solemn: 0.5, prag: 0 },
  wry: { blunt: 0, warm: -0.5, wry: 0.5, curious: 0.5, solemn: -0.5, prag: 0 },
  devout: { blunt: -0.5, warm: 0.5, wry: -0.5, curious: 0, solemn: 0.5, prag: 0 },
  feral: { blunt: 0.5, warm: 0.5, wry: 0, curious: -0.5, solemn: -0.5, prag: 0 },
};
const DEEP = { stoic: 'prag', cheerful: 'warm', grim: 'solemn', scholar: 'curious', proud: 'solemn', wry: 'wry', devout: 'wry', feral: 'blunt' };
// subject classes: kind drives the modifiers (scar / grief / faith / ambient)
const SUBJECT = {
  scar: { kind: 'scar' }, reveal: { kind: 'scar', reveal: true }, unfinished: { kind: 'scar' }, wound: { kind: 'scar' },
  cost: { kind: 'grief' }, fallen: { kind: 'grief' }, ruin: { kind: 'grief' },
  did: { kind: 'ambient' }, down: { kind: 'ambient' }, land: { kind: 'ambient' }, calamity: { kind: 'faith' },
};
function cellValue(per, ap, cls, bond) {
  let v = (MATRIX[per] || MATRIX.stoic)[ap]; const k = (SUBJECT[cls] || {}).kind;
  if (per === 'feral' && ap === 'curious' && bond >= 5) v = 0; // the one cell that moves: the feral definition of trust
  if (k === 'scar' && DEEP[per] === ap) v *= 2;
  if (k === 'grief') { if (ap === 'wry' && per !== 'wry' && per !== 'cheerful') v -= 0.5; if (ap === 'solemn' && (per === 'grim' || per === 'devout')) v += 0.5; }
  if (k === 'faith') { if (ap === 'wry' && per === 'devout') v = -1; if (ap === 'curious' && per === 'devout') v += 0.5; }
  if (k === 'scar') { if (ap === 'blunt' && (per === 'proud' || per === 'scholar')) v = -1; if (ap === 'wry' && per === 'devout') v = -1; }
  return clamp(v, -1, 1);
}
// openers: class × 2 framings, persona prefix rules carry the voice
const PFX = { stoic: ['', ''], cheerful: ['So! ', 'Can I say something? '], grim: ['', 'Listen. '], scholar: ['A question I keep returning to: ', 'I have been thinking. '], proud: ['', 'Look at this. '], wry: ['Fun fact: ', 'Here\'s a cheerful one. '], devout: ['', 'Forgive me — '], feral: ['(They stare into the fire a long time.) ', ''] };
const OPEN = {
  scar: ['{SCAR}. It\'s worse tonight. It always is after a day like this.', 'You\'ve never asked about it. {SCAR}. I see you not looking.'],
  reveal: ['There\'s something I haven\'t told you.', 'Sit. I want to say this once, properly.'],
  unfinished: ['{OATH}. It\'s still there, {H}. Every night it\'s still there.', 'I keep thinking about {OATH}. About whether we\'ll ever get to it.'],
  wound: ['I\'m carrying {W} now. One more and I don\'t get up.', 'The wounds don\'t close the way they used to. {W}, and counting.'],
  cost: ['{Q}. We lost it. I keep seeing it.', 'I can still smell {Q}. We didn\'t win that one.'],
  ruin: ['{RUIN} is gone. All of it. I keep walking its streets in my head.', 'Somebody asked me today where {RUIN} was. I didn\'t know how to answer.'],
  fallen: ['I keep setting a place for {N}.', '{N} would have hated this camp. Too much smoke.'],
  did: ['{Q}. We did that. Us.', 'Do you think {Q} will be remembered? It should be.'],
  down: ['You went down today. I saw it. I want you to know I saw it.', 'For a moment I thought you weren\'t getting up.'],
  land: ['The {B} again. It doesn\'t want us here.', 'Listen to the {B}. Everything out there is awake.'],
  calamity: ['{C}. Do you think it knows we\'re coming?', 'Is {C} a punishment, do you think? Or just weather with teeth?'],
};
// the hero's responses: class × approach. Bare lines, never labelled.
const RESP = {
  scar: { blunt: 'It\'s part of you now. Pretending otherwise won\'t help.', warm: 'You don\'t have to carry that alone tonight. Tell me about {L}.', wry: 'At least it makes you easy to find in a crowd.', curious: 'What does it feel like? Exactly — not the brave version.', solemn: 'Then I\'ll witness it. Hold it to the light. I\'m looking.', prag: 'We\'ll end what did it. That\'s the only cure I know — and we\'re closer than yesterday.' },
  reveal: { blunt: 'Say it straight. I can take it.', warm: 'Take your time. I\'m not going anywhere.', wry: 'If it\'s a secret recipe, I\'m listening.', curious: 'Tell me everything. Leave nothing out.', solemn: 'Then I\'ll hear it the way it deserves.', prag: 'Tell me what I need to know, and what we do about it.' },
  unfinished: { blunt: 'Then we finish it. Stop circling.', warm: 'I haven\'t forgotten. I won\'t.', wry: 'It\'ll keep. Things that want to kill us usually do.', curious: 'What would finishing it actually look like?', solemn: 'An oath is an oath. We\'ll keep it.', prag: 'Point me at it. We go when the road allows.' },
  wound: { blunt: 'Then don\'t go down again. That\'s the whole of it.', warm: 'I\'ll keep you standing. Whatever it takes.', wry: 'Scars are just armour you grow yourself.', curious: 'Which one hurts the most?', solemn: 'Every one of those was taken for us. I know it.', prag: 'You fight from the back tomorrow. We plan around it.' },
  cost: { blunt: 'We lost. It happens. We go on.', warm: 'It wasn\'t your fault. It wasn\'t anyone\'s.', wry: 'Well. It was a terrible place anyway.', curious: 'What do you think went wrong? Really?', solemn: 'Then we remember it. Say the names with me.', prag: 'We learn from it, and the next one goes differently.' },
  ruin: { blunt: '{RUIN} is ash. Mourn it, then move.', warm: 'You can grieve it here. No one\'s watching but me.', wry: 'The view\'s improved, at least.', curious: 'What was it like, before?', solemn: 'Its names are on a stone now. We put them there.', prag: 'Its people need taking home. That\'s something we can do.' },
  fallen: { blunt: '{N} is dead. Setting a place won\'t change it.', warm: 'Set it anyway. I\'ll sit beside it.', wry: '{N} would\'ve eaten both portions.', curious: 'Tell me something about {N} I don\'t know.', solemn: 'Then we honour {N}. Tonight, we say the name.', prag: '{N} would want us moving. So we move.' },
  did: { blunt: 'We did. Now the next one.', warm: 'You were magnificent out there. I mean it.', wry: 'Someone will write a song. A bad one.', curious: 'What was the moment you knew we\'d win?', solemn: 'It mattered. Let it matter.', prag: 'And it got us closer. That\'s what counts.' },
  down: { blunt: 'I went down. I got up. That\'s the job.', warm: 'Thank you for watching for me.', wry: 'I was resting. Strategically.', curious: 'What did it look like, from where you were?', solemn: 'I owe you for it. I won\'t forget.', prag: 'Next time we cover the left flank better.' },
  land: { blunt: 'Nothing wants us anywhere. We keep walking.', warm: 'We\'re together. That\'s enough here.', wry: 'It\'s charming in its way. The way a wound is.', curious: 'What do you know about this place? Tell me.', solemn: 'Old land. It\'s seen worse than us.', prag: 'We keep the fire small and move before dawn.' },
  calamity: { blunt: 'It doesn\'t know or care. We\'ll kill it anyway.', warm: 'Whatever it is, we face it together.', wry: 'If it\'s punishment, I\'d like to see the itemised bill.', curious: 'What do you believe it is? Truly?', solemn: 'Something that big deserves to be faced properly.', prag: 'It bleeds. Things that bleed can be ended.' },
};
// reactions: persona × outcome; the scar/grief sting lines are written per persona because those are the lines players remember
const CV_REACT = {
  warm: { stoic: ['Yes. Good.', 'That\'s the right answer.'], cheerful: ['Oh, there you are. I knew you were in there somewhere.', 'Thank you. Really. Thank you.'], grim: ['Hm. You understand more than you let on.', 'Good. That\'s honest.'], scholar: ['Now that is an interesting answer.', 'Yes — precisely. You see it too.'], proud: ['…Thank you. Not many would say that to me.', 'You see me. Good.'], wry: ['Ha. You\'re learning.', 'Careful. I might start liking you.'], devout: ['The light speaks through you sometimes, I think.', 'Bless you for that.'], feral: ['(They lean against your shoulder, just for a moment.)', 'Good. Pack.'] },
  flat: { stoic: ['Maybe.', 'If you say so.'], cheerful: ['Mm. Maybe.', 'I suppose that\'s true.'], grim: ['Perhaps.', 'That\'s one way to see it.'], scholar: ['A defensible position.', 'Noted.'], proud: ['Hm.', 'Perhaps.'], wry: ['Sure.', 'Riveting.'], devout: ['Perhaps.', 'I will think on it.'], feral: ['(A shrug.)', 'Hm.'] },
  stung: { stoic: ['Don\'t fuss. Or joke. Just — don\'t.', 'I didn\'t ask for that.'], cheerful: ['Oh. Right. Sorry I said anything.', 'Wow. Okay. Never mind.'], grim: ['Don\'t joke about the dead. Not to me.', 'Keep your questions. They\'re mine.'], scholar: ['It doesn\'t matter? Everything matters. That\'s the whole point.', 'You\'re not listening.'], proud: ['I don\'t need your pity.', 'Don\'t talk down to me.'], wry: ['Oh, a sermon. Lovely. Tell me more.', 'Don\'t look at me like that.'], devout: ['That is not a thing to laugh at.', 'You have no idea what you just said.'], feral: ['(They bare their teeth and turn away.)', 'Stop asking. Stop.'] },
};
const STUNG_SCAR = { stoic: 'You think I don\'t know what it is? I live in it.', cheerful: 'I don\'t joke about that one. I thought you knew.', grim: 'Laugh at that and you laugh at the dead it came with.', scholar: 'Dismiss it and you dismiss me. I\'d prefer you didn\'t.', proud: 'Pity. From you. I\'d rather the hand rotted off.', wry: 'Oh, now you\'re sincere. Wonderful timing.', devout: 'That was sacred. You stepped on it.', feral: '(They leave the fire and don\'t come back until dawn.)' };
const DEEP_WARM = { stoic: 'Yes. That. That\'s what I needed to hear.', cheerful: 'You — oh. You\'re going to make me cry and I\'ll blame the smoke.', grim: 'Witness. Yes. That\'s all the dead ever ask.', scholar: 'Nobody has ever asked me that properly. Let me tell you all of it.', proud: 'There. You looked. You didn\'t flinch. Good.', wry: 'Ha. Gods. You get it. You actually get it.', devout: 'You can laugh at this? And still mean it kindly? Teach me how.', feral: '(They press their forehead to yours, once, hard.) Pack.' };
const CLOSE = { stoic: 'Get some sleep. I\'ll take the middle watch.', cheerful: 'Right! Sleep. Big day. Probably terrible. Night!', grim: 'Sleep while you can.', scholar: 'I\'ll write some of this down. Goodnight.', proud: 'Enough talk. Rest.', wry: 'That\'s enough feelings for one fire.', devout: 'Rest well. I\'ll pray for both of us.', feral: '(They curl up close to the fire and are asleep at once.)' };
const SECOND = {
  scar: { q: 'Do you want to know the worst part?', a: [['Tell me.', 'warm'], ['Not tonight.', 'blunt']] },
  reveal: { q: 'And now that you know — does it change anything?', a: [['No. It\'s yours, and I\'m glad you told me.', 'warm'], ['Some. I need to think about it.', 'curious']] },
  unfinished: { q: 'Will you promise me we\'ll get to it?', a: [['We will. I swear it.', 'solemn'], ['When the road allows.', 'prag']] },
  wound: { q: 'If I go down for good — what happens to me?', a: [['You don\'t. Not on my watch.', 'warm'], ['The Chronicle keeps you. That\'s something.', 'solemn']] },
  any: { q: 'Can I ask you something back?', a: [['Ask.', 'blunt'], ['Of course.', 'warm']] },
};
const BOND_WORD = (b) => b <= 1 ? 'cold' : b <= 3.5 ? 'wary' : b <= 6 ? 'warm' : b <= 8.5 ? 'sworn' : 'kin';
// ---- the per-companion record ----
function convoOf(c) { const d = cdata(c); return d.convo || (d.convo = { topics: {}, classes: {}, stung: {}, cold: 0, coldArmed: false }); }
// bond in both directions, with the per-camp window cap (+2 / −1.5 across sources this system owns)
function bondAdd(c, x, why) {
  if (!c || !c.comp || !x) return 0;
  const d = cdata(c), n = ext().campN || 0, w = d.bwin && d.bwin.n === n ? d.bwin : (d.bwin = { n, up: 0, dn: 0 });
  let v = x; if (v > 0) v = Math.min(v, 2 - w.up); else v = Math.max(v, -1.5 - w.dn);
  if (!v) return 0;
  if (v > 0) w.up += v; else w.dn += v;
  const b0 = d.bond; d.bond = clamp(d.bond + v, 0, 10);
  if (v < 0) { const C = convoOf(c); C.stungWin = n; }
  try { if (BOND_WORD(b0) !== BOND_WORD(d.bond) && d.bond > b0) d.pendLine = d.pendLine || ({ warm: 'Warm, then. Huh. When did that happen.', sworn: 'I\'d follow you into that dark. I wanted you to know.', kin: 'Kin. I don\'t say that word.' })[BOND_WORD(d.bond)]; refreshPlayer(true); } catch (e) {}
  return v;
}
// ---- feeds: talkCtx2 extends talkCtx ----
function talkCtx2(c) {
  const x = talkCtx(c), d = cdata(c), M = c.comp && c.comp.muster, e = ext();
  x.H = G.P.ch.name.split(' ')[0];
  if (M) { x.SCAR = cap(M.scar.text); x.L = 'your ' + M.origin.lost; } else { x.SCAR = 'The calamity'; x.L = 'what you lost'; }
  const s = cqActive(c); x.OATH = s ? s.t : 'what I swore';
  const w = compWounds(c); x.W = w === 1 ? 'one wound' : w + ' wounds';
  let last = null; for (const [, m] of Object.entries(e.townMemo || {})) if (m.last && (!last || m.last.t > last.t)) last = m.last;
  x.Q = last ? last.title : 'that last job'; x.qLast = last;
  const R = Object.keys(ruins ? ruins() : {}); x.RUIN = R.length ? (townByKey(R[R.length - 1]) || { name: 'that town' }).name : null;
  const F = fallenList(); x.N = F.length ? F[F.length - 1].name.split(' ')[0] : null;
  return x;
}
function pickTopic(c) {
  const d = cdata(c), C = convoOf(c), x = talkCtx2(c), n = ext().campN || 0, M = c.comp && c.comp.muster, cand = [];
  const add = (cls, w) => { const cl = C.classes[cls]; if (cl && n - cl.last < 2 && w < 5) return; cand.push([cls, w]); };
  const revN = d.rev || 0;
  if (M && revN < 3 && d.bond >= REV_AT[revN]) add('reveal', 2 * 5);
  if (M) add('scar', 2);
  const s = cqActive(c); if (s) add('unfinished', d.prog >= s.n ? 2 * 5 : 1);
  const w = compWounds(c); if (w) add('wound', w >= 2 ? 2 * 5 : 1.5);
  const ql = x.qLast; if (ql) { const fresh = (G.time - ql.t) < 2 * 900; if (ql.ok === false) add('cost', fresh ? 3 : 0.6); else add('did', fresh ? 3 : 0.6); }
  if (x.RUIN) add('ruin', 1.2);
  if (x.N) add('fallen', 1.2);
  const cm = d.cmem || {}; if (cm.heroDown || cm.down) add('down', 2.5);
  add('land', 1); add('calamity', 1);
  const rng = new RNG(hashStr(c.comp ? c.comp.id : c.name) + n * 7919);
  // pressure (×5) is not a lottery: the important conversation is the one that happens
  const pr = cand.filter((k) => k[1] >= 10).sort((a, b) => b[1] - a[1]);
  let tot = 0; for (const k of cand) tot += k[1]; let r = rng.next() * tot, pick = pr[0] || cand[0];
  if (!pr.length) for (const k of cand) { r -= k[1]; if (r <= 0) { pick = k; break; } }
  let fr = rng.int(0, 1); const inst = (cls, f) => cls + ':' + f;
  if (C.topics[inst(pick[0], fr)] && n - C.topics[inst(pick[0], fr)].camp < 4) fr = 1 - fr;
  return { cls: pick[0], frame: fr, x };
}
function fillS(t, x) { return String(t).replace(/\{(\w+)\}/g, (m, k) => x[k] != null ? x[k] : m); }
function buildChoices(per, cls, bond, rng) {
  const vals = APPR.map((a) => [a, cellValue(per, a, cls, bond)]);
  const warm = vals.filter((v) => v[1] > 0), tol = vals.filter((v) => v[1] === 0), st = vals.filter((v) => v[1] < 0);
  const pick = (L, alt) => (L.length ? rng.pick(L) : rng.pick(alt));
  const w = warm.length && DEEP[per] && warm.find((v) => v[0] === DEEP[per]) && (SUBJECT[cls] || {}).kind === 'scar' ? warm.find((v) => v[0] === DEEP[per]) : pick(warm, tol);
  const t = pick(tol.filter((v) => v !== w), vals.filter((v) => v !== w && v[1] <= 0));
  const s = pick(st.filter((v) => v !== w && v !== t), vals.filter((v) => v !== w && v !== t));
  return rng.shuffle ? rng.shuffle([w, t, s]) : [w, t, s].sort(() => rng.next() - 0.5);
}
function convoStart(i) {
  const c = G.party[i], d = cdata(c), per = (c.comp && c.comp.persona) || 'stoic';
  if (d.talked === G.camp.n) return compMenu(i, '“We\'ve talked enough for one night.”');
  const T = pickTopic(c), rng = new RNG(hashStr((c.comp ? c.comp.id : c.name) + '|cv|' + (ext().campN || 0)));
  const C = convoOf(c), cl = C.classes[T.cls];
  let open = fillS(OPEN[T.cls][T.frame], T.x);
  if (cl && cl.n >= 3) open = ({ scar: 'The hand again. All right. ', wound: 'The wounds again. ' })[T.cls] || 'This again. All right. ' + open; // the running version
  if (cl && cl.n >= 3 && ({ scar: 1, wound: 1 })[T.cls]) open += 'Tell it to me straight this time.';
  if (T.cls === 'reveal') open += ' ' + revealText(c, d.rev || 0);
  open = (PFX[per] || PFX.stoic)[T.frame] + open;
  const ch = buildChoices(per, T.cls, d.bond, rng);
  G._cv = { i, cls: T.cls, frame: T.frame, ch, beat: 1, total: 0, x: T.x };
  campOpen(c.name, convoHeader(c), '“' + open + '”', ch.map((v, k) => [fillS(RESP[T.cls][v[0]], T.x), 'cv:' + i + ':' + k]));
}
function convoHeader(c) { const d = cdata(c); return className(c.cls, c.level) + ' • ' + BOND_WORD(d.bond) + ' • oaths ' + d.done.length + '/' + CQ_MAX; }
function convoPick(i, k) {
  const S = G._cv, c = G.party[i]; if (!S || S.i !== i || !c) return compMenu(i);
  const d = cdata(c), per = (c.comp && c.comp.persona) || 'stoic', C = convoOf(c), n = ext().campN || 0;
  const [ap, v0] = S.beat === 1 ? S.ch[k] : S.b2[k];
  let v = S.beat === 1 ? v0 : clamp(v0 / 2, -0.5, 0.5);
  const rev = S.cls === 'reveal';
  if (rev && S.beat === 1 && v > -1) v /= 2; // the telling matters more than the grade — except the deep sting
  v = clamp(v, -1 - S.total, 1 - S.total); S.total += v;
  const out = v > 0.01 ? 'warm' : v < -0.01 ? 'stung' : 'flat';
  const kind = (SUBJECT[S.cls] || {}).kind, rng = new RNG(hashStr(per + S.cls + n + k));
  let react = out === 'stung' && (kind === 'scar' || kind === 'grief') ? STUNG_SCAR[per] : out === 'warm' && Math.abs(v0) >= 1 ? DEEP_WARM[per] : rng.pick(CV_REACT[out][per] || CV_REACT[out].stoic);
  if (S.beat === 1) {
    if (out === 'warm' && C.stung[S.cls]) { react += ' ' + 'Last time I bit your head off about this. You came back. Noted.'; delete C.stung[S.cls]; }
    if (out === 'stung') C.stung[S.cls] = n;
  }
  if (S.beat === 1 && rev) { d.rev = (d.rev || 0) + 1; bondAdd(c, 1, 'reveal'); } // Addendum 10's flat +1 for the gate revelation, unhalved
  bondAdd(c, v, 'talk');
  // the second beat: scar/arc topics at bond ≥5; any topic at ≥8
  const sk = SECOND[S.cls] || SECOND.any;
  if (S.beat === 1 && out !== 'stung' && (d.bond >= 8 || (d.bond >= 5 && kind === 'scar'))) {
    S.beat = 2; S.b2 = sk.a.map((o) => [o[1], cellValue(per, o[1], S.cls, d.bond), o[0]]);
    return campOpen(c.name, convoHeader(c), '“' + react + '” ' + '\n\n“' + sk.q + '”', S.b2.map((o, j) => [o[2], 'cv:' + i + ':' + j]));
  }
  // close and record
  d.talked = G.camp.n; G._cv = null;
  C.topics[S.cls + ':' + S.frame] = { camp: n, outcome: out };
  const cl = C.classes[S.cls] || (C.classes[S.cls] = { n: 0, last: 0 }); cl.n++; cl.last = n;
  if (S.cls === 'down') d.cmem = {};
  saveGame();
  return compMenu(i, '“' + react + '”\n\n“' + (CLOSE[per] || CLOSE.stoic) + '”');
}
{
  const cc = campfireClick;
  campfireClick = function (a) {
    if (!G.canonWorld && typeof a === 'string') {
      const p = a.split(':');
      if (p[0] === 'ct' && G.party[+p[1]]) return convoStart(+p[1]);
      if (p[0] === 'cv') return convoPick(+p[1], +p[2]);
      if (p[0] === 'crv') return convoStart(+p[1]); // revelations are topics now
    }
    return cc(a);
  };
  // the header speaks in words, never the number; a pending event line opens the menu
  const co = campOpen;
  campOpen = function (title, sub, text, opts) {
    if (!G.canonWorld && typeof sub === 'string' && / • bond [\d.]+\/10/.test(sub)) {
      const c = G.party.find((x) => x.name === title);
      if (c) { const d = cdata(c); sub = sub.replace(/bond [\d.]+\/10/, BOND_WORD(d.bond)); if (d.pendLine && typeof text === 'string' && text.indexOf('“') === 0 && !G._cv) { text = '“' + d.pendLine + '”'; d.pendLine = null; } }
      if (G._xopts) G._xopts = G._xopts.filter((o) => !(o[1] && String(o[1]).indexOf('crv:') === 0));
      opts = (opts || []).filter((o) => !(o[1] && String(o[1]).indexOf('crv:') === 0)).map((o) => (o[1] && String(o[1]).indexOf('ct:') === 0 ? ['Sit with ' + title.split(' ')[0], o[1]] : o));
    }
    return co(title, sub, text, opts);
  };
}
// ---- §5.2 world-action deltas ----
function allyComp(a) { return a && a.ch && G.party.includes(a.ch) && a.ch.comp ? a.ch : null; }
{
  const ua = useAllyPotion;
  useAllyPotion = function () {
    const downs = G.allies.filter((a) => a.down && allyComp(a)).map((a) => a);
    const r = ua.apply(this, arguments);
    try { if (!G.canonWorld) for (const a of downs) if (!a.down && !a._revFlag) { a._revFlag = true; const c = allyComp(a); bondAdd(c, 0.5, 'revived'); const m = cdata(c).cmem = cdata(c).cmem || {}; m.down = true; } } catch (e) {}
    return r;
  };
  const he = heal;
  heal = function (e, amt) {
    const r = he.apply(this, arguments), healer = G._healer;
    try { if (!G.canonWorld && e === G.P && healer && healer !== G.P && allyComp(healer) && amt > G.P.maxHp * 0.15) healer._savedHero = true; } catch (er) {}
    return r;
  };
  const vi = victory;
  victory = function () {
    let left = [], saved = [];
    try {
      if (!G.canonWorld && G.state === 'combat') {
        const canRevive = (G.potions || 0) >= (typeof REVIVE_COST === 'number' ? REVIVE_COST : 2);
        for (const a of G.allies) { const c = allyComp(a); if (!c || a.temp) continue; if (a.down && !a.dead && canRevive) left.push(c); if (a._savedHero) saved.push(c); }
      }
    } catch (e) {}
    const r = vi.apply(this, arguments);
    try { for (const c of left) { bondAdd(c, -0.5, 'leftdown'); cdata(c).pendLine = 'You walked past me. I was down, and you had the potions, and you walked past.'; } for (const c of saved) bondAdd(c, 0.5, 'savedhero'); if (G.P && G.P._fellThisFight) for (const c of G.party) { const m = cdata(c).cmem = cdata(c).cmem || {}; m.heroDown = true; } } catch (e) {}
    return r;
  };
  const tf = takeFrom;
  takeFrom = function (c, s) {
    const d = cdata(c), it = s === 'weapon' ? d.weapon : d.gear[s], had = !!it;
    const r = tf.apply(this, arguments);
    try { if (!G.canonWorld && had && !(s === 'weapon' ? d.weapon : d.gear[s]) && it.given) { bondAdd(c, s === 'weapon' ? -1 : -0.5, 'took'); d.pendLine = 'The ' + it.name + '. You gave it, and then you took it back.'; } } catch (e) {}
    return r;
  };
  const gt = giveTo;
  giveTo = function (c, i) {
    const d = cdata(c), it = G.bag && G.bag[i]; if (G.canonWorld || !it) return gt.apply(this, arguments);
    const old = it.slot === 'weapon' ? d.weapon : d.gear[it.slot], b0 = d.bond;
    const r = gt.apply(this, arguments);
    try { d.bond = b0; const up = !old || itemScore(it) > itemScore(old) * 1.05; if (up) bondAdd(c, 0.5, 'gift'); else { d.junk = (d.junk || 0) + 1; if (d.junk === 3) d.pendLine = 'Is this a gift, or are you clearing out your bag?'; } } catch (e) {}
    return r;
  };
}
{ // a fall in the fight: the hero's fall is the companions' memory
  const k0 = kill;
  kill = function (e, src) { try { if (!G.canonWorld && e === G.P) G.P._fellThisFight = true; } catch (er) {} return k0.apply(this, arguments); };
  const ba = beginArena;
  beginArena = function () { try { if (G.P) G.P._fellThisFight = false; } catch (e) {} return ba.apply(this, arguments); };
}
{ // nemesis deltas: a personal nemesis killed pays the companion whose scar it was
  const nr = nemesisRetire;
  nemesisRetire = function (qid) {
    const r = nr.apply(this, arguments);
    try { if (!G.canonWorld && qid) for (const c of G.party) if (c.comp && qid === c.comp.id + '#gate') bondAdd(c, 1, 'nemesis'); } catch (e) {}
    return r;
  };
  const sl = storyLost;
  storyLost = function (q) {
    const r = sl.apply(this, arguments);
    try { if (!G.canonWorld && q && q.gate && q.story && q.story.beat === 'nemesis') for (const c of G.party) if (c.comp && c.comp.id === q.gate) bondAdd(c, -0.5, 'escaped'); } catch (e) {}
    return r;
  };
  // the oath stands ready and the camp closes without it: neglect, priced in both currencies
  const nc = neglectCheck;
  neglectCheck = function () {
    try { for (const c of G.party) { const d = cdata(c), s = cqActive(c); if (s && d.prog >= s.n) bondAdd(c, -0.5, 'neglect'); } } catch (e) {}
    try { for (const c of G.party) { const d = cdata(c); if (d.coldArmed && cqActive(c) && d.prog >= cqActive(c).n && (d.ready || 0) >= 1) d.ready = 2; } } catch (e) {} // the cold camp: one step closer to the door
    return nc.apply(this, arguments);
  };
}
// §5.3 collapse: bond ≤1 at three consecutive camps with a sting inside the window → the cold camp
{
  const ec = enterCamp;
  enterCamp = function () {
    const r = ec.apply(this, arguments);
    try {
      if (!G.canonWorld) for (const c of G.party) {
        if (!c.comp) continue; const d = cdata(c), C = convoOf(c), n = ext().campN || 0;
        if (d.bond <= 1) C.cold = (C.cold || 0) + 1; else C.cold = 0;
        if (d.bond > 3) d.coldArmed = false;
        if (C.cold >= 3 && C.stungWin && n - C.stungWin <= 3 && !d.coldArmed) { d.coldArmed = true; d.pendLine = 'I have been counting the fires, ' + G.P.ch.name.split(' ')[0] + '. You talk to the others.'; }
      }
    } catch (e) {}
    return r;
  };
}

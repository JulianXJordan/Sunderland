// =============================== Addendum 10 step 2: participation levelling, revelations, codex, arcs re-anchored to the thread, arc outcomes, partings ===============================
// §5 development, not free power: companions earn XP in the fights they are in; a hero−4 floor at camp; quest XP for their own quests.
const FIGHT_XP = { on: false, n: 0 };
function compXp(c, n) {
  if (!c || !n || c.level >= LEVEL_CAP) return 0;
  c.xp = (c.xp || 0) + Math.round(n); let up = 0;
  while (c.level < LEVEL_CAP && c.xp >= xpNeed(c.level)) { c.xp -= xpNeed(c.level); c.level++; up++; }
  if (up) { try { toast((c.name || '').split(' ')[0] + ' reaches level ' + c.level + '.'); } catch (e) {} }
  return up;
}
{
  const ax = addXp;
  addXp = function (n) { if (FIGHT_XP.on) FIGHT_XP.n += n || 0; return ax.apply(this, arguments); };
  const vi = victory;
  victory = function () {
    const st = G.state, was = FIGHT_XP.on; if (!was) { FIGHT_XP.on = true; FIGHT_XP.n = 0; } let r;
    try { r = vi.apply(this, arguments); } finally {
      if (was) return r; FIGHT_XP.on = false; const gain = FIGHT_XP.n;
      try {
        if (!G.canonWorld && st === 'combat' && gain > 0) for (const c of G.party) {
          const a = G.allies.find((x) => x.ch === c && !x.temp); if (!a) continue; // no XP for absence
          compXp(c, (a.down || a.dead) ? gain * 0.5 : gain);
        }
      } catch (e) {}
    }
    return r;
  };
  const ec = enterCamp;
  enterCamp = function () {
    try { if (!G.canonWorld) for (const c of G.party) if (c.level < G.P.ch.level - 4) { c.level = G.P.ch.level - 4; c.xp = 0; } } catch (e) {} // the floor: a veteran keeps their edge
    return ec.apply(this, arguments);
  };
}
// §3 revelation in stages: bond 2 / 5 / 8 reveal upbringing, the origin, the thread's full shape
const REV_OPEN = { stoic: 'Briefly, then.', cheerful: 'Oh! Nobody ever asks. All right —', grim: 'You want the story. Fine.', scholar: 'For the record, then.', proud: 'I don\'t tell this twice.', wry: 'Pour me something first.', devout: 'Let me say it plainly, as if confessing.', feral: '(A long pause. Then, quietly:)' };
function revealText(c, k) {
  const d = c.comp, M = d && d.muster; if (!M) return '';
  const o = REV_OPEN[d.persona] || REV_OPEN.stoic, T = M.thread;
  if (k === 0) return o + ' I was a ' + M.upbringing.livelihood + ' in the ' + (BIOMES[M.upbringing.biome] ? BIOMES[M.upbringing.biome].n : M.upbringing.biome) + '. You can still tell — ' + M.upbringing.mark + '.';
  if (k === 1) return o + ' It happened on ' + M.origin.occasion + '. ' + cap(M.scar.calName) + ' came, and I lost my ' + M.origin.lost + '. That\'s when it left me ' + M.scar.text + '.';
  return o + ' What would finish it? ' + ({ 'named-foe': T.state === 'done' || (gates()[d.id] || {}).state === 'joined' ? 'You already know — ' + T.foe + '. But it wasn\'t alone, and the ones it ran with are still out there.' : T.foe + '. Dead, and seen dead.', situation: 'Putting the place right, and then standing in it without shaking.', debt: 'Owing nothing to anyone. Ever again.', rescue: 'Bringing my ' + M.origin.lost + ' home, and then learning how to be someone they\'d recognise.', 'refusal-risk': 'Learning to trust a voice again. Yours, maybe.' })[T.kind];
}
const REV_AT = [2, 5, 8];
function revealed(c) { const d = cdata(c); return d.rev || 0; }
{
  const cm = compMenu;
  compMenu = function (i, text) {
    const c = G.party[i];
    try { if (!G.canonWorld && c && c.comp && c.comp.muster) { const d = cdata(c), n = d.rev || 0; if (n < 3 && d.bond >= REV_AT[n]) G._xopts = [['Ask about ' + ['their life before', 'the day it happened', 'what would finish it'][n], 'crv:' + i]]; } } catch (e) {}
    return cm(i, text);
  };
  const cc = campfireClick;
  campfireClick = function (a) {
    if (!G.canonWorld && typeof a === 'string') {
      const [k, v] = a.split(':'), c = G.party[+v];
      if (k === 'crv' && c) { const d = cdata(c), n = d.rev || 0; if (n < 3 && d.bond >= REV_AT[n]) { d.rev = n + 1; d.bond = Math.min(10, d.bond + 1); refreshPlayer(true); saveGame(); return compMenu(+v, '“' + revealText(c, n) + '”'); } return compMenu(+v); }
      if (k === 'cq' && c && c.comp && c.comp.muster) {
        const d = cdata(c), s = cqActive(c);
        if (s && d.prog >= s.n && d.done.length === 1 && (d.rev || 0) < 2) return compMenu(+v, '“Not yet. You don\'t know what you\'d be helping me finish. Ask me about the day it happened — then we\'ll go.”');
        const before = d.done.length, r = cc(a);
        if (d.done.length > before) { // their own quest: a full quest award for them
          compXp(c, Math.round((24 + c.level * 16) * 1.5)); d.ready = 0;
          if (before < 3 && d.done.length >= 3) { arcComplete(c); return; }
        }
        return r;
      }
      if ((a === 'cleave' || a === 'leave')) neglectCheck();
    }
    return cc(a);
  };
}
// §6.1 arcs re-anchored to the thread: the thread's beat table first, the generic table as the floor
{
  const cs = cqSpec;
  cqSpec = function (ch, step) {
    const s0 = cs(ch, step), M = !G.canonWorld && ch && ch.comp && ch.comp.muster; if (!M) return s0;
    try {
      const T = M.thread, f = G.chapterInfo.fams[T.fam] || G.chapterInfo.fams[0], fn = ch.name.split(' ')[0];
      if (step === 0 && T.kind === 'named-foe') return { k: 'slay', n: 14, fam: f.name, t: 'Hunt down 14 ' + f.plural + ' — the ones ' + T.foe + ' ran with' };
      if (step === 0 && T.kind === 'debt') return { k: 'win', n: 5, t: 'Win 5 battles together, so ' + fn + ' can earn back what the debt cost' };
      if (step === 0 && (T.kind === 'rescue' || T.kind === 'situation')) return { k: 'slay', n: 12, fam: f.name, t: 'Drive back 12 ' + f.plural + ' from ' + fn + '\'s old ground' };
      if (step === 1) return { k: 'elite', n: 3, t: 'Bring down 3 elite or named foes on the road back to ' + M.origin.occasion };
      if (step === 2 && s0.k === 'dungeon') return Object.assign({}, s0, { t: 'Clear a dungeon to its last chamber — ' + fn + '\'s oath, kept' });
    } catch (e) {}
    return s0;
  };
}
// §6.3 arc outcomes: kept → they offer Always; embittered → locked at Ask; the codex records it
function arcComplete(c) {
  const g = gates()[c.comp.id] || (gates()[c.comp.id] = {}), arc = g.arc || 'kept', d = cdata(c);
  d.arcDone = arc;
  if (arc === 'embittered') { d.oath = 'ask'; d.oathLock = true; return; }
  if (arc === 'kept' || arc === 'owing') { try { campOpen(c.name, 'Oathbound', '“You saw it through. All of it. If it comes to it — and it will — I\'ll stand in front of you. Always. If you\'ll let me.”', [['Let them (sacrifice: Always)', 'carc:always:' + G.party.indexOf(c)], ['No — not that', 'carc:no:' + G.party.indexOf(c)]]); } catch (e) {} }
}
{
  const cc = campfireClick;
  campfireClick = function (a) {
    if (typeof a === 'string' && a.indexOf('carc:') === 0) { const [, ch, v] = a.split(':'), c = G.party[+v]; if (c && ch === 'always') { cdata(c).oath = 'always'; toast(c.name.split(' ')[0] + ' will stand in front of you.'); } saveGame(); return fireMenu(); }
    return cc(a);
  };
  // an embittered companion's oath setting will not move, and the setting says why
  const cf2 = campfireClick;
  campfireClick = function (a) {
    if (typeof a === 'string' && a.indexOf('coath:') === 0) { const i = +a.slice(6), c = G.party[i]; if (c && cdata(c).oathLock) return compMenu(i, '“Ask me when it comes. I\'ll decide then. That\'s all you get from me now.”'); }
    return cf2(a);
  };
}
// §6.4 leaving: triple-refused fulfilment, or dismissal after the origin revelation. They take their own kit; your gear comes back.
function partings() { const X = ext(); return X.partings || (X.partings = []); }
function neglectCheck() {
  for (const c of G.party.slice()) {
    if (!c.comp || !c.comp.muster) continue;
    const d = cdata(c), s = cqActive(c); if (!s || d.prog < s.n) continue;
    d.ready = (d.ready || 0) + 1;
    if (d.ready === 1) toast(c.name.split(' ')[0] + ': “It\'s ready. Whenever you are.”');
    else if (d.ready === 2) toast(c.name.split(' ')[0] + ': “I asked you twice now. I won\'t ask a fourth time.”');
    else if (d.ready >= 3) part(c, 'neglected');
  }
}
const PART_LINE = { neglected: { stoic: 'I waited. That was my part. This is yours.', cheerful: 'I really thought — never mind. Be well. I mean it.', grim: 'Three times. Nobody gets four.', scholar: 'The conclusion is unavoidable. Goodbye.', proud: 'Find someone who doesn\'t mind being kept waiting.', wry: 'It\'s not you. It\'s definitely you.', devout: 'I release you from what you never promised.', feral: '(They pick up their pack and walk into the trees without looking back.)' }, dismissed: { stoic: 'Understood.', cheerful: 'Oh. Oh — all right. I\'ll be fine. Really.', grim: 'You heard my story and sent me off anyway. Noted.', scholar: 'I told you things I have told no one. I hope they were useful.', proud: 'Your loss. Literally.', wry: 'And here I was getting attached.', devout: 'Go with whatever you believe in.', feral: '(A hard look. Then gone.)' } };
function part(c, why) {
  const i = G.party.indexOf(c); if (i < 0) return;
  G.party.splice(i, 1);
  for (const a of G.allies) if (a.ch === c) { if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh); if (a.bar && a.bar.parent) a.bar.parent.remove(a.bar); }
  G.allies = G.allies.filter((a) => a.ch !== c);
  const d = cdata(c), back = [];
  try { for (const s in d.gear || {}) { const it = d.gear[s]; if (it && it.given) { (G.bag = G.bag || []).push(it); back.push(it.name); delete d.gear[s]; } } if (d.weapon && d.weapon.given) { G.bag.push(d.weapon); c.weapon = null; back.push(d.weapon.name); d.weapon = null; } } catch (e) {}
  const line = (PART_LINE[why] || PART_LINE.neglected)[c.comp.persona] || PART_LINE.neglected.stoic;
  partings().push({ name: c.name, id: c.comp.id, home: c.comp.loc ? c.comp.loc.name : '', arc: (gates()[c.comp.id] || {}).arc || 'open', why, line, level: c.level, ch: G.chapter });
  G.recruited.add(c.comp.id);
  try { banner(c.name + ' has left', '“' + line + '”' + (back.length ? ' — they hand back ' + back.join(', ') + '.' : ''), 5200); } catch (e) {}
  syncFollowers && syncFollowers(true); saveGame();
}
{ // gear the player hands over is marked as the player's, so a parting returns it
  const gt = giveTo;
  giveTo = function (c, i) { const it = G.bag && G.bag[i]; const r = gt.apply(this, arguments); try { if (it) it.given = true; } catch (e) {} return r; };
  const mc = menuClick;
  menuClick = function (e) {
    const t = e && e.target && e.target.closest && e.target.closest('[data-dismiss]');
    if (t && !G.canonWorld) { const c = G.party[+t.dataset.dismiss]; if (c && c.comp && c.comp.muster && (cdata(c).rev || 0) >= 2) { part(c, 'dismissed'); return renderMenu('party'); } }
    return mc(e);
  };
}
// §4.5 a companion earned through a gate starts warm, and their quest pays them
{
  const jc = joinCompanion;
  joinCompanion = function (d, line, arc) {
    const ok = jc.apply(this, arguments);
    try { if (ok) { const c = G.party.find((x) => x.comp === d), r = cdata(c), g = gates()[d.id] || {}; if (g.state === 'joined' && d.muster && d.muster.avail !== 'free') { r.bond = Math.max(r.bond, 1.5); const gq = g.qid; if (gq) compXp(c, Math.round((24 + c.level * 16) * 1.7 * (g.failed ? 0.4 : 1))); } } } catch (e) {}
    return ok;
  };
}
// §3 stage 3: the codex entry measures the relationship, not the database
function companionCodexHtml() {
  const rows = [];
  for (const c of G.party) {
    if (!c.comp || !c.comp.muster) continue;
    const d = cdata(c), n = d.rev || 0, M = c.comp.muster;
    const facts = ['<b>' + esc(c.name) + '</b> — ' + esc(M.scar.text) + '.'];
    facts.push(n >= 1 ? esc(revealText(c, 0)) : 'Of their life before, they have said nothing.');
    facts.push(n >= 2 ? esc(revealText(c, 1)) : 'Of the day it happened, nothing yet.');
    if (n >= 3) facts.push(esc(revealText(c, 2)));
    if (d.arcDone) facts.push('<i>Their oaths are kept' + (d.arcDone === 'embittered' ? ', and they are not the same for it' : '') + '.</i>');
    rows.push('<div class="skl">' + facts.join('<br>') + '</div>');
  }
  for (const [id, g] of Object.entries(gates())) if (g.state === 'closed') rows.push('<div class="skl" style="opacity:.75">A door that closed: someone met at ' + esc(String(id).split(':')[0]) + ' would not come, and will not now.</div>');
  for (const p of partings()) rows.push('<div class="skl" style="opacity:.85">🚪 <b>' + esc(p.name) + '</b> of ' + esc(p.home || 'the road') + ' — left (' + p.why + '). “' + esc(p.line) + '”</div>');
  return rows.length ? '<h3 style="color:var(--gold)">Companions</h3>' + rows.join('') : '';
}
{
  const ch = codexHtml;
  codexHtml = function () { const h = ch.apply(this, arguments); try { if (!G.canonWorld) return h + companionCodexHtml(); } catch (e) {} return h; };
}

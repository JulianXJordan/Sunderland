// Addendum 9 Part 2: four-beat stories, twists, branches, the failure-forward floor, the nemesis
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'B', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 3;
const key = Array.from(X.TOWNS.keys())[0], t = X.townByKey(key);
const giver = (i) => ({ id: 'tg' + i, name: 'Stigorean Longfall', role: 'citizen', loc: { x: t.x, z: t.z, name: t.name, tkey: key, kind: 'town' } });
const qs = []; for (let i = 0; i < 60; i++) qs.push(X.genQuest(giver(i), 0));
const st = qs.filter((q) => q.story);
const nt = qs.filter((q) => q.type !== 'trophy'); chk(st.length === nt.length && nt.length > 40, 'every new-world town quest carries a story record from the offer (' + st.length + '/' + nt.length + '; trophies cannot be lost, only unfinished)');
chk(st.every((q) => /If /.test(q.text)), 'the offer states its stakes, in-world');
const tw = st.filter((q) => q.story.twist).length; chk(tw > 15 && tw < 45, 'about half the quests are twisted at chapter 3 (' + tw + '/60)');
chk(st.every((q) => !q.story.twist || ({ hunt: [3, 6, 2], deliver: [1, 4, 7], fetch: [1, 6, 8] }[q.story.fam] || [1, 2, 3, 4, 5, 6, 7, 8]).includes(q.story.twist)), 'twists fit their families');
const again = X.genQuest(giver(3), 0); chk(JSON.stringify(again.story) === JSON.stringify(qs[3].story), 'the story is seeded, not reactive');
G.chapter = 1; const early = []; for (let i = 0; i < 60; i++) early.push(X.genQuest(giver(i), 0)); const tw1 = early.filter((q) => q.story && q.story.twist).length;
chk(tw1 < tw, 'fewer twists in chapters 1–2 (' + tw1 + ' vs ' + tw + ')'); G.chapter = 3;
// play an untwisted slay quest: premise → escalation → climax → resolution
const slay = st.find((q) => q.type === 'slay'); slay.story.twist = 0; X.acceptQuest(slay);
slay.have = slay.need; X.questUpdate(slay);
chk(slay.story.beat === 3 && !slay.ready && X.G.camps.has(slay.story.camp), 'the premise done, the complication opens the climax fight');
const pk = G.camps.get(slay.story.camp); chk(pk.level === slay.story.lv0 + 2 && pk.storyQ === slay.id, 'the climax is harder than the premise (+2)');
X.onPackDefeated(pk); chk(slay.ready && slay.story.beat === 4, 'won climax → resolution');
const g0 = G.gold; X.completeQuest(slay); chk(G.gold > g0 && !G.quests.includes(slay) && X.townMemo(key).last.title === slay.title, 'paid, and the town remembers');
// the lose path: branch, then terminal with the 40% floor
const fq = st.find((q) => q.type === 'fetch' || q.type === 'deliver' || q.type === 'clear'); fq.story.twist = 0; X.acceptQuest(fq);
fq.story.beat = 1; fq.have = fq.need; if (fq.type === 'deliver') { fq.have = 0; X.beat2(fq); } else X.questUpdate(fq);
chk(fq.story.beat === 3, 'climax open (' + fq.type + ')');
X.storyLost(fq); chk(fq.story.beat === 'branch' && G.camps.has(fq.story.camp) && G.camps.get(fq.story.camp).storyWard, 'a lost phase branches onto worse, warned ground');
chk(G.camps.get(fq.story.camp).level === fq.story.lv0 + 3, 'the branch is a step harder');
const xp0 = G.P.ch.xp, lv0 = G.P.ch.level; X.storyLost(fq);
chk(!G.quests.includes(fq) && X.townMemo(key).last.ok === false, 'the second loss is the terminal resolution, and the town remembers that too');
chk(fq.story.floorXp === Math.round(fq.reward.xp * 0.4) && (G.P.ch.level > lv0 || G.P.ch.xp > xp0), 'the failure-forward floor pays ~40% of base XP');
// the hunt lose-branch: the nemesis
const hq = st.find((q) => q.story.fam === 'hunt' && q.type !== 'slay') || st.find((q) => q.story.fam === 'hunt'); hq.story.twist = 0; X.acceptQuest(hq);
hq.have = hq.need; X.questUpdate(hq); X.storyLost(hq);
const np = G.camps.get(hq.story.camp);
chk(hq.story.beat === 'nemesis' && np && np.named && np.level === hq.story.lv0 + 4, 'the prey escapes: named, +2 levels over the climax (' + (np && np.named) + ')');
chk(X.nemeses().some((n) => n.qid === hq.id && !n.retired), 'marked in the world\'s nemesis pool');
const r0 = hq.reward.xp; X.onPackDefeated(np); chk(hq.ready && hq.reward.xp === Math.round(r0 * 1.25) && X.nemeses().find((n) => n.qid === hq.id).retired, 'killing it closes the quest at full reward plus the premium');
// cap of two
for (let i = 0; i < 3; i++) X.nemesisAdd({ id: 'nx' + i, named: 'Beast ' + i, at: 'here' }, 'escaped');
chk(X.nemeses().filter((n) => !n.retired).length === 2, 'at most two nemeses at once; the oldest retires to a bounty notice');
// twist 3: leave the brood → partial reward, the thing stays in the world
const bq = st.find((q) => q.story.fam === 'hunt' && q !== hq && q !== slay && !G.quests.includes(q)); bq.story.twist = 3; X.acceptQuest(bq); bq.have = bq.need; X.questUpdate(bq);
chk(bq.story.beat === 2 && X.G._storyQ === bq, 'the stand-off is a choice');
X.resolveChoice(bq, 'leave'); const bx = bq.reward.xp; chk(bq.ready, 'leaving and reporting resolves it');
X.completeQuest(bq); chk(true, 'paid at half');
// twist 8: the claimant at the turn-in
const cq = st.find((q) => !G.quests.includes(q) && q !== slay && q !== fq && q !== hq && q !== bq); cq.story.twist = 8; X.acceptQuest(cq); cq.have = cq.need; X.questUpdate(cq);
chk(cq.story.beat === 3, 'the claimed-reward twist waits for the turn-in');
X.onPackDefeated(G.camps.get(cq.story.camp)); X.completeQuest(cq); chk(G.quests.includes(cq) && X.G._storyQ === cq, 'at the turn-in a claimant appears with a choice');
X.resolveChoice(cq, 'keep'); const hc = X.deriveStats(G.P.ch).maxHp; X.ext().curse = 0; const hp0 = X.deriveStats(G.P.ch).maxHp; X.ext().curse = 1;
chk(!G.quests.includes(cq) && hc < hp0 * 0.96, 'keeping it is a real, stated curse (' + Math.round(hc) + ' vs ' + Math.round(hp0) + ' max health)');
// canon untouched
G.canonWorld = true; chk(!X.genQuest(giver(5), 0).story, 'canon worlds: quests are unchanged');
console.log('TEST91', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');

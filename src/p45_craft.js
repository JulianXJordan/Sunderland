// ---------- crafting: monsters drop parts, smiths and armourers turn them into gear you cannot buy ----------
const MAT_BY_SHAPE = { dragon: 'Drake Scale', skeleton: 'Bone Dust', kraken: 'Abyssal Ink', eyeball: 'Watcher’s Lens', eyehand: 'Watcher’s Lens', beast: 'Beast Hide', crawler: 'Chitin Plate', ooze: 'Living Gel', avian: 'Storm Feather', serpent: 'Serpent Fang', brute: 'Brute Horn', wisp: 'Wisp Essence', humanoid: 'Cultist Cloth' };
const MAT_RARE = ['Champion’s Trophy', 'Colossal Heart', 'Herald Shard', 'Abyssal Core', 'Rift Shard'];
const RECIPES = [
  { n: 'Drakescale Hauberk', slot: 'torso', el: 'fire', need: { 'Drake Scale': 5, 'Beast Hide': 2 }, add: { hp: 40, atk: 2 }, d: 'Scales that shrug off flame. Heavy, hot, nearly unbreakable.' },
  { n: 'Wyrmfang Blade', slot: 'weapon', el: 'fire', need: { 'Drake Scale': 3, 'Serpent Fang': 3, 'Champion’s Trophy': 1 }, add: { crit: 0.04, atk: 3 }, d: 'A dragon’s tooth set in a serpent-bone hilt.' },
  { n: 'Bonelord’s Crown', slot: 'head', el: 'shadow', need: { 'Bone Dust': 8, 'Champion’s Trophy': 1 }, add: { hp: 25, mana: 20 }, d: 'Woven from the dust of a hundred risen dead.' },
  { n: 'Gazer’s Cowl', slot: 'head', el: 'void', need: { 'Watcher’s Lens': 3, 'Wisp Essence': 2 }, add: { crit: 0.05 }, d: 'You see a little further. Sometimes it sees back.' },
  { n: 'Chitin Greaves', slot: 'legs', el: 'earth', need: { 'Chitin Plate': 6 }, add: { def: 4 }, d: 'Light as leather, hard as iron.' },
  { n: 'Hidebound Boots', slot: 'boots', el: null, need: { 'Beast Hide': 5, 'Storm Feather': 2 }, add: { spd: 0.06 }, d: 'You run like the beast that wore them.' },
  { n: 'Deepink Gauntlets', slot: 'arms', el: 'tide', need: { 'Abyssal Ink': 4, 'Living Gel': 2 }, add: { atk: 3, mana: 15 }, d: 'Stained forever black. They grip like tentacles.' },
  { n: 'Hornplate Girdle', slot: 'waist', el: 'earth', need: { 'Brute Horn': 4, 'Beast Hide': 2 }, add: { hp: 30, stam: 15 }, d: 'Ridged horn plates riveted onto a hide belt.' },
  { n: 'Stormfeather Mantle', slot: 'arms', el: 'storm', need: { 'Storm Feather': 6, 'Cultist Cloth': 2 }, add: { spd: 0.04, crit: 0.02 }, d: 'It crackles faintly when the wind changes.' },
  { n: 'Riftglass Circlet', slot: 'head', el: 'void', need: { 'Rift Shard': 3, 'Wisp Essence': 2 }, add: { mana: 40, crit: 0.03 }, d: 'Glass from between the worlds. It hums.' },
  { n: 'Colossus-Heart Plate', slot: 'torso', el: 'earth', need: { 'Colossal Heart': 1, 'Brute Horn': 4, 'Champion’s Trophy': 2 }, add: { hp: 90, def: 6 }, d: 'Still beating, faintly, under the steel.' },
  { n: 'Heraldsbane', slot: 'weapon', el: 'radiant', need: { 'Herald Shard': 3, 'Abyssal Core': 2 }, add: { atk: 6, crit: 0.05 }, d: 'Forged from the shards of a fallen Herald. It wants the next one.' },
];
function mats() { const e = ext(); e.mats = e.mats || {}; return e.mats; }
function addMat(n, k) { const M = mats(); M[n] = (M[n] || 0) + (k || 1); }
function canCraft(r) { const M = mats(); for (const k in r.need) if ((M[k] || 0) < r.need[k]) return false; return true; }
function craftCost(r) { return Math.round(60 + G.P.ch.level * 12 * (r.slot === 'weapon' ? 1.5 : 1)); }
function craft(r) {
  const M = mats(), ch = G.P.ch, rng = new RNG(hashStr(r.n + ch.level + Date.now()));
  for (const k in r.need) M[k] -= r.need[k];
  const it = genItem(rng, ch.level + 3, r.slot, 6, ch.cls);
  it.name = r.n; it.crafted = true; if (r.el) { it.el = r.el; it.col = EL[r.el].c; }
  for (const k in r.add) it[k] = +(((it[k] || 0) + r.add[k] * (r.slot === 'weapon' && k === 'atk' ? 1 : 1) * (1 + ch.level / 30)).toFixed(3));
  if (it.dmg) it.dmg = +(it.dmg * 1.12).toFixed(1);
  return it;
}
{
  const kl = kill;
  kill = function (e, src) {
    const was = e && e.dead; kl(e, src);
    if (!e || was || !e.dead || e.team === 'p' || e.minion || !e.fam || (G.encPack && G.encPack.enc === 'colo' && !e.boss)) return;
    const got = [];
    if (e.fam.id === 'boss') { got.push(['Herald Shard', 3], ['Abyssal Core', 1]); }
    else if (e.fam.id === 'dgboss') got.push(['Abyssal Core', 1]);
    else if (e.colossal) got.push(['Colossal Heart', 1], [MAT_BY_SHAPE[e.fam.shape] || 'Brute Horn', 4]);
    else if (e.crystal) got.push(['Rift Shard', 1]);
    else if (e.fam.id && String(e.fam.id).indexOf('fh:') === 0) { if (e.elite && Math.random() < 0.3) got.push(['Champion’s Trophy', 1]); }
    else { const m = MAT_BY_SHAPE[e.fam.shape]; if (m && Math.random() < (e.boss ? 1 : e.elite ? 0.7 : 0.22)) got.push([m, e.boss ? 3 : 1]); if ((e.elite || e.boss) && Math.random() < 0.3) got.push(['Champion’s Trophy', 1]); }
    for (const [n, k] of got) { addMat(n, k); try { fxText(e, '+' + k + ' ' + n, MAT_RARE.includes(n) ? '#ffd45a' : '#9fe0a0'); } catch (er) {} }
    if (got.some(([n]) => MAT_RARE.includes(n))) toast('Rare material: ' + got.filter(([n]) => MAT_RARE.includes(n)).map(([n, k]) => k + ' × ' + n).join(', '));
  };
  const sm = shopMenu;
  shopMenu = function (npc, opts) { sm(npc, opts); const r = npc.data.role; if (r === 'smith' || r === 'armorer') opts.push(['Craft from monster parts', 'craft']); };
  const sc = shopClick;
  shopClick = function (a, npc) {
    const r = npc.data.role;
    if ((r === 'smith' || r === 'armorer') && (a === 'craft' || a.indexOf('cr:') === 0 || a.indexOf('crgo:') === 0)) {
      const back = [['Back', 'back'], ['Leave', 'leave']];
      if (a === 'craft') {
        const o = RECIPES.map((rc, i) => [(canCraft(rc) ? '✔ ' : '· ') + rc.n + ' (' + rc.slot + ')', 'cr:' + i]);
        dlgText('“Bring me what you cut off the things out there, and I will make you something nobody else can sell you.”\n\nYour materials: ' + matList(), o.concat(back)); return true;
      }
      if (a.indexOf('cr:') === 0) {
        const rc = RECIPES[+a.slice(3)], cost = craftCost(rc), M = mats();
        const need = Object.keys(rc.need).map((k) => k + ' ' + (M[k] || 0) + '/' + rc.need[k]).join(', ');
        dlgText(rc.n + ' — ' + rc.d + '\n\nNeeds: ' + need + ', and ' + cost + ' gold for the work.', (canCraft(rc) && G.gold >= cost ? [['Craft it', 'crgo:' + a.slice(3)]] : []).concat([['Other recipes', 'craft']], back)); return true;
      }
      const rc = RECIPES[+a.slice(5)], cost = craftCost(rc);
      if (!canCraft(rc) || G.gold < cost) { dlgText('“You are short.”', [['Back', 'craft']]); return true; }
      G.gold -= cost; const it = craft(rc), res = giveItem(it, true); sfx('level'); saveGame();
      dlgText('The ' + (r === 'smith' ? 'smith' : 'armourer') + ' works through the night. ' + it.name + ' is ' + (res === 'equipped' ? 'yours, and already on you.' : 'yours.') + '\n\n' + itemTip(it), [['Craft more', 'craft']].concat(back)); return true;
    }
    return sc(a, npc);
  };
  const rm = renderMenu;
  renderMenu = function (tab) { rm(tab); if (tab !== 'gear') return; try { $('mbody').insertAdjacentHTML('beforeend', '<h3 style="margin-top:12px">Monster parts</h3><p class="hint">' + esc(matList()) + '</p><p class="hint">Smiths and armourers can craft unique gear from these. Every kind of creature drops its own part; elites, colossi, dungeon masters and Heralds drop rare ones.</p>'); } catch (e) {} };
}
function matList() { const M = mats(), k = Object.keys(M).filter((x) => M[x] > 0); return k.length ? k.map((x) => x + ' × ' + M[x]).join(', ') : 'none yet'; }

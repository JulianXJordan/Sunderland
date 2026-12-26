// ---------- UI: audio, toast, hud, menus, dialogue, creation ----------
const $ = (id) => document.getElementById(id);
let AC = null;
const lastSfx = {};
function audioCtx() {
  if (AC === null) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = false; } }
  return AC;
}
function tone(f, d, type, vol, slide) {
  const a = audioCtx();
  if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = f;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), a.currentTime + d);
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0008, a.currentTime + d);
  o.connect(g); g.connect(a.destination);
  o.start(); o.stop(a.currentTime + d + 0.02);
}
function noiseBurst(d, vol) {
  const a = audioCtx();
  if (!a) return;
  const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(), g = a.createGain();
  s.buffer = b; g.gain.value = vol;
  s.connect(g); g.connect(a.destination); s.start();
}
function sfx(k) {
  if (G.mute) return;
  const now = performance.now();
  if (lastSfx[k] && now - lastSfx[k] < 45) return;
  lastSfx[k] = now;
  if (!audioCtx()) return;
  try {
    switch (k) {
      case 'hit': noiseBurst(0.09, 0.22); tone(180, 0.09, 'square', 0.07, 0.5); break;
      case 'swing': noiseBurst(0.12, 0.08); break;
      case 'cast': tone(520, 0.22, 'sine', 0.09, 1.9); break;
      case 'hurt': tone(120, 0.18, 'sawtooth', 0.12, 0.6); break;
      case 'ehit': noiseBurst(0.08, 0.14); break;
      case 'die': tone(220, 0.3, 'triangle', 0.1, 0.35); break;
      case 'boom': noiseBurst(0.35, 0.3); tone(70, 0.3, 'sine', 0.2, 0.5); break;
      case 'parry': tone(1200, 0.25, 'triangle', 0.14, 0.8); break;
      case 'block': tone(300, 0.1, 'square', 0.08, 0.7); break;
      case 'level': tone(440, 0.15, 'triangle', 0.12); setTimeout(() => tone(660, 0.15, 'triangle', 0.12), 120); setTimeout(() => tone(880, 0.3, 'triangle', 0.12), 240); break;
      case 'pick': tone(760, 0.12, 'sine', 0.1, 1.4); break;
      default: break;
    }
  } catch (e) { /* audio is optional */ }
}

function toast(msg) {
  const t = $('toast');
  const d = document.createElement('div');
  d.textContent = msg;
  t.appendChild(d);
  while (t.children.length > 5) t.removeChild(t.firstChild);
  setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 5200);
}
let bannerT = 0;
function banner(title, sub, ms) {
  const b = $('banner');
  b.innerHTML = esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '');
  b.style.opacity = '1';
  clearTimeout(bannerT);
  bannerT = setTimeout(() => { b.style.opacity = '0'; }, ms || 3200);
}
function fade(on) { $('fade').style.opacity = on ? '1' : '0'; }

// ----- HUD -----
function buildSkillBar() {
  const s = $('skills');
  s.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const d = document.createElement('div');
    d.className = 'slot';
    d.innerHTML = '<kbd>' + (i + 1) + '</kbd><i class="ic"></i><span class="nm"></span><div class="cd"></div>';
    s.appendChild(d);
  }
}
function updateHud() {
  const P = G.P, ch = P.ch;
  updateTouchHud(); updateWaypoints();
  const set = (id, v, mx) => { const e = $(id); e.firstChild.style.width = clamp(v / mx, 0, 1) * 100 + '%'; e.lastChild.textContent = Math.ceil(v) + ' / ' + Math.round(mx); };
  set('hpb', P.hp, P.maxHp); set('mpb', P.mana, P.maxMana); set('stb', P.stam, P.maxStam);
  $('lvn').textContent = 'Lv ' + ch.level + ' ' + className(ch.cls, ch.level);
  $('gold').textContent = G.touch ? G.gold + 'g' : G.gold + 'g  •  H: potions ' + G.potions; // touch: the potion count is on the potion button
  $('xpb').firstChild.style.width = (ch.level >= LEVEL_CAP ? 100 : (ch.xp / xpNeed(ch.level)) * 100) + '%';
  const slots = $('skills').children;
  for (let i = 0; i < 5; i++) {
    const sk = P.kit[i], el = slots[i];
    if (!sk) { el.className = 'slot lock'; el.querySelector('.nm').textContent = 'Lv ' + SLOT_LEVELS[i]; el.querySelector('.ic').style.background = '#555'; el.querySelector('.cd').style.height = '0'; continue; }
    const res = sk.res === 'mana' ? P.mana : P.stam;
    el.className = 'slot' + (res < sk.cost ? ' no' : '');
    el.querySelector('.nm').textContent = sk.name;
    el.querySelector('.ic').style.background = EL[sk.el].c;
    el.style.borderColor = P.cds[i] > 0 ? '' : EL[sk.el].c;
    el.querySelector('.cd').style.height = (P.cds[i] > 0 ? clamp(P.cds[i] / sk.cd, 0, 1) * 100 : 0) + '%';
  }
  const pt = $('party');
  const key = G.allies.filter((a) => a.kind === 'ally').map((a) => a.name + Math.ceil(a.hp / a.maxHp * 20) + a.down).join('|') + G.party.map((c) => c.name).join();
  if (pt.dataset.k !== key) {
    pt.dataset.k = key;
    const live = G.allies.filter((a) => a.kind === 'ally');
    pt.innerHTML = live.map((a) => '<div class="pm' + (a.down ? ' down' : '') + '">' + esc(a.name) + ' <span class="hint">' + esc(className(a.ch.cls, a.ch.level)) + '</span><div class="h"><b style="width:' + clamp(a.hp / a.maxHp, 0, 1) * 100 + '%"></b></div></div>').join('');
  }
  $('hurt').style.opacity = String(clamp(G.hurtFlash, 0, 1));
}

// ----- menu -----
const TABS = [['char', 'Character'], ['skills', 'Skills'], ['party', 'Party'], ['quests', 'Quests'], ['story', 'Story'], ['gear', 'Gear'], ['sys', 'System']];
let curTab = 'char';
function openMenu(tab) {
  if (G.state === 'menu') return;
  G.paused = true; G.menuOpen = true;
  document.exitPointerLock && document.exitPointerLock();
  $('menu').classList.remove('hidden');
  renderMenu(tab || curTab);
}
function closeMenu() {
  G.menuOpen = false; G.paused = false;
  $('menu').classList.add('hidden');
  $('pause').classList.add('hidden');
  $('gl').focus();
}
function statRow(a, b) { return '<div class="statrow"><span>' + a + '</span><b>' + b + '</b></div>'; }
function renderMenu(tab) {
  curTab = tab;
  $('mtabs').innerHTML = TABS.map((t) => '<button class="tab' + (t[0] === tab ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>').join('');
  const P = G.P, ch = P.ch, d = deriveStats(ch), b = $('mbody');
  $('mtitle').textContent = ch.name;
  let h = '';
  if (tab === 'char') {
    const t = tierOf(ch.level);
    h += '<div class="cols"><div><h3 style="color:var(--gold)">' + esc(ch.race.n) + ' ' + esc(className(ch.cls, ch.level)) + ' • Level ' + ch.level + '</h3>';
    h += '<div class="evo">' + ch.cls.names.map((n, i) => (i ? '<b>→</b>' : '') + '<span class="' + (t === i + 1 ? 'on' : '') + '">' + esc(n) + (i ? ' (Lv ' + [0, EVO1, EVO2, EVO3][i] + ')' : '') + '</span>').join('') + '</div>';
    h += '<p class="hint">' + esc(ARCH[ch.cls.arch].d) + ' Wields: ' + WPN[wtype(ch)].n.toLowerCase() + ' (can use ' + wtypes(ch.cls).map((k) => WPN[k].n.toLowerCase()).join(', ') + ').</p>';
    h += '<p class="hint">' + esc(ch.race.d) + '<br><b style="color:var(--teal)">' + esc(ch.race.pt) + '</b></p>';
    h += '<p class="hint">Experience ' + ch.xp + ' / ' + (ch.level >= LEVEL_CAP ? 'max' : xpNeed(ch.level)) + '</p></div><div>';
    h += statRow('Health', Math.round(P.maxHp)) + statRow('Mana', Math.round(P.maxMana)) + statRow('Stamina', Math.round(P.maxStam)) + statRow('Attack power', d.atk.toFixed(1)) + statRow('Defense', d.def.toFixed(1)) + statRow('Crit chance', (d.crit * 100).toFixed(1) + '%') + statRow('Move speed', (d.spd * 100).toFixed(0) + '%');
    ['str', 'dex', 'int', 'wis', 'vit'].forEach((k) => { h += statRow(k.toUpperCase(), d.st[k].toFixed(1)); });
    h += '</div></div>';
  } else if (tab === 'skills') {
    h += '<p class="hint">Every skill is generated from your race, class and world seed. A new skill is learned every 5 levels. At Lv 18 and Lv 28 your class evolves and each skill grows stronger and gains a new property.</p>';
    ch.kit.forEach((base, i) => {
      const sk = P.kit[i];
      if (!sk) { h += '<div class="skl" style="opacity:.55"><b>Slot ' + (i + 1) + ' • unlocks at Lv ' + SLOT_LEVELS[i] + '</b></div>'; return; }
      h += '<div class="skl"><b style="color:' + EL[sk.el].c + '">' + (i + 1) + '. ' + esc(sk.name) + ' <span class="tag">' + EL[sk.el].n + '</span><span class="tag">Tier ' + sk.tier + '</span>' + (sk.special ? '<span class="tag">Dungeon skill</span>' : '') + '</b>' + esc(skillDesc(sk)) + '</div>';
    });
  } else if (tab === 'party') {
    h += partyTabHtml();
  } else if (tab === 'quests') {
    h += questsTabHtml();
  } else if (tab === 'story') {
    const cI = G.chapterInfo;
    h += '<h3 style="color:var(--gold)">Chapter ' + cI.n + ': ' + esc(cap(cI.cal.name)) + '</h3>';
    G.story.forEach((p) => { h += '<p>' + esc(p) + '</p>'; });
    h += '<h3 style="margin-top:10px;color:var(--teal)">Bestiary</h3>';
    cI.fams.forEach((f) => { h += '<div class="skl"><b style="color:' + f.acc + '">' + esc(f.name) + '</b><span class="hint">A ' + f.shape + ' of ' + EL[f.el].n.toLowerCase() + ' that ' + ABIL_TXT[f.abil] + '.</span></div>'; });
    h += bestiaryHtml();
    h += '<div class="skl"><b style="color:#d9a8ff">' + esc(cI.herald.full) + '</b><span class="hint">Waits at ' + esc(cI.herald.lair) + ', recommended level ' + cI.hlv + '+. Follow the beacon of light.</span></div>';
  } else if (tab === 'gear') {
    G.bag = G.bag || [];
    const row = (it, slot, btns) => '<div class="skl"><span class="hint">' + SLOT_N[slot] + '</span> ' + (it ? '<b style="color:' + itemCol(it) + (it.el ? ';text-shadow:0 0 6px ' + EL[it.el].c : '') + '">' + esc(it.name) + '</b><br><span class="hint">' + esc((typeof itemTipBase === 'function' ? itemTipBase : itemTip)(it)) + '</span>' + (typeof afxHtml === 'function' ? afxHtml(it) : '') + (btns || '') : '<span class="hint">— empty —' + (slot === 'weapon' ? ' (worn ' + WPN[ch.cls.weapon].n.toLowerCase() + ', damage ' + (8 + ch.level * 2.2).toFixed(1) + ')' : '') + '</span>') + '</div>';
    h += '<div class="cols"><div><h3>Equipped</h3>' + SLOTS.map((k) => row(equippedOf(ch, k), k)).join('') + '<p class="hint">Your class wields: ' + wtypes(ch.cls).map((k) => WPN[k].n).join(', ') + '. Favoured ' + WPN[ch.cls.weapon].n.toLowerCase() + ' kinds: ' + classVariants(ch.cls).map((i) => WVAR[ch.cls.weapon][i][0]).join(', ') + '.</p></div>';
    h += '<div><h3>Supplies</h3>' + statRow('Gold', G.gold) + statRow('Health potions', G.potions) + statRow('Defence', d.def.toFixed(0)) + statRow('Attack', d.atk.toFixed(0)) + statRow('Crit', (d.crit * 100).toFixed(1) + '%') + '<p><button class="btn alt" data-act="potion">Drink potion (H)</button></p>';
    h += '<h3>Bag (' + G.bag.length + '/' + BAG_MAX + ')</h3>' + (G.bag.length ? '<p><button class="btn alt" data-act="sellall">Sell everything weaker than what you wear</button></p>' : '<p class="hint">Gear that falls from monsters lands here when it is not an upgrade.</p>');
    G.bag.forEach((it, i) => {
      const cur = equippedOf(ch, it.slot), dlt = itemScore(it) - itemScore(cur);
      h += row(it, it.slot, ' <span class="hint" style="color:' + (dlt > 0 ? '#7fe08f' : '#ff8a8a') + '">' + (dlt > 0 ? '▲ upgrade' : '▼ weaker') + '</span> <button class="btn alt" data-eq="' + i + '">Equip</button> <button class="btn alt" data-sell="' + i + '">Sell ' + itemValue(it) + 'g</button>');
    });
    h += '</div></div>';
  } else {
    h += '<div class="cols"><div><h3>Game</h3><p><button class="btn" data-act="save">Save game</button></p><p class="hint">The game also saves when you rest at an inn or finish a battle.</p>';
    if (DEV_MODE) h += '<p><button class="btn alt" data-act="lvl">Sandbox: gain a level</button></p><p class="hint">Use this to preview class evolutions (Lv 18, 28 and 45) and unlock more skills.</p><p><button class="btn alt" data-act="godrealm">' + (G.realm ? 'Sandbox: next god (from the Haven)' : 'Sandbox: open the Godrealm portal') + '</button></p><p class="hint">Normally the Sage of Calamity opens it after the 28th calamity falls.</p>';
    h += '<p><button class="btn alt" data-act="mute">' + (G.mute ? 'Unmute' : 'Mute') + ' sound</button></p><p><button class="btn alt" data-act="music">Music: ' + (MUS.on ? 'On' : 'Off') + '</button> <button class="btn alt" data-act="mvol">Volume ' + Math.round(MUS.vol * 100) + '%</button></p><p><button class="btn alt" data-act="voice">Voices: ' + (G.voice === false ? 'Off' : 'On') + '</button></p><p class="hint">People you talk to speak their lines aloud, and your party calls out in battle (uses your device’s built-in speech).</p><p><button class="btn alt" data-act="gfx">Graphics: ' + GFX_N[G.gfx] + '</button></p><p class="hint">Low: no shadows (best for phones). Medium: soft shadows near you. High: sharper shadows and full resolution.</p><p class="hint">The score is composed live from your world seed, the biome, and the state of the fight.</p></div>';
    h += '<div><h3>Controls</h3>' + [['Move', 'W A S D'], ['Sprint', 'Shift'], ['Dodge', 'Space'], ['Attack', 'Left click / J'], ['Guard (parry on tap)', 'Right click / K'], ['Skills', '1 2 3 4 5'], ['Talk / interact', 'E'], ['Pick up loot', 'Walk over it'], ['Leave after a battle', 'E'], ['Potion', 'H'], ['Menu', 'Tab'], ['Turn (no mouse lock)', 'Arrow keys'], ['Touch', 'Stick, drag to look, ring buttons']].map((r) => statRow(r[0], r[1])).join('') + '</div></div>';
  }
  b.innerHTML = h;
}
function menuClick(e) {
  const t = e.target.closest('[data-tab],[data-act],[data-dismiss],[data-qt],[data-qa],[data-rot],[data-eq],[data-sell]');
  if (!t) return;
  if (t.dataset.rot !== undefined) { G.porAng[+t.dataset.rot] = (G.porAng[+t.dataset.rot] || 0) + 1; return renderMenu('party'); }
  if (t.dataset.qt) { G.track = t.dataset.qt; return renderMenu('quests'); }
  if (t.dataset.qa) { const q = G.quests.find((x) => x.id === t.dataset.qa); if (q) { G.quests = G.quests.filter((x) => x !== q); removeQuestObjects(q); if (G.track === q.id) G.track = null; refreshNpcLabels(); toast('Quest abandoned.'); } return renderMenu('quests'); }
  if (t.dataset.tab) return renderMenu(t.dataset.tab);
  if (t.dataset.eq !== undefined) { const it = G.bag[+t.dataset.eq]; if (it) { G.bag.splice(+t.dataset.eq, 1); const old = equipItem(G.P.ch, it); if (old) G.bag.push(old); refreshPlayer(true); buildViewmodel(); G.fKey = ''; sfx('pick'); } return renderMenu('gear'); }
  if (t.dataset.sell !== undefined) { const it = G.bag.splice(+t.dataset.sell, 1)[0]; if (it) { G.gold += itemValue(it); sfx('pick'); } return renderMenu('gear'); }
  if (t.dataset.dismiss !== undefined) { const c = G.party.splice(+t.dataset.dismiss, 1)[0]; toast(c.name + ' leaves the party.'); for (const a of G.allies) if (a.ch === c) { if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh); if (a.bar && a.bar.parent) a.bar.parent.remove(a.bar); } G.allies = G.allies.filter((a) => a.ch !== c); return renderMenu('party'); }
  const a = t.dataset.act;
  if (a === 'save') { saveGame(); toast('Game saved.'); }
  if (a === 'potion') usePotion();
  if (a === 'sellall') { let g = 0; G.bag = G.bag.filter((it) => { if (itemScore(it) <= itemScore(equippedOf(G.P.ch, it.slot))) { g += itemValue(it); return false; } return true; }); G.gold += g; toast('Sold for ' + g + ' gold.'); }
  if (a === 'lvl' && DEV_MODE) { addXp(xpNeed(G.P.ch.level) - G.P.ch.xp); }
  if (a === 'mute') G.mute = !G.mute;
  if (a === 'music') musicToggle();
  if (a === 'mvol') musicVolume();
  if (a === 'voice') setVoice(G.voice === false);
  if (a === 'gfx') setGfx((G.gfx + 1) % 3);
  renderMenu(curTab);
}

// ----- dialogue -----
function dlgText(text, opts) {
  $('dtx').textContent = text;
  npcSpeak(text);
  $('dopts').innerHTML = opts.map((o) => '<button class="btn alt" data-d="' + o[1] + '">' + esc(o[0]) + '</button>').join('');
}
function closeDialog() { hush(); G.dialog = null; G.paused = false; $('dialog').classList.add('hidden'); $('gl').focus(); }
// ----- creation screen -----
const SEL = { race: 0, cls: 0, seed: 'ember', name: 'Aldric' };
function randomHero() {
  const r = new RNG(Date.now() & 0xffffff);
  SEL.race = r.int(0, RACES.length - 1); SEL.cls = r.int(0, CLASSES.length - 1);
  SEL.name = genName(r, RACES[SEL.race].style);
  SEL.seed = 'w' + r.int(100, 99999);
}
function renderCreate() {
  try { $('raceh').textContent = 'Race (' + RACES.length + ')'; } catch (e) {}
  $('races').innerHTML = RACES.map((r, i) => '<button class="chip' + (i === SEL.race ? ' on' : '') + '" data-race="' + i + '">' + r.n + '</button>').join('');
  $('classes').innerHTML = CLASSES.map((c, i) => '<button class="chip' + (i === SEL.cls ? ' on' : '') + '" data-cls="' + i + '">' + c.n + '</button>').join('');
  $('cname').value = SEL.name; $('cseed').value = SEL.seed;
  const race = RACES[SEL.race], cls = CLASSES[SEL.cls];
  const ch = genChapter(SEL.seed, 1, race, cls, true);
  const kit = genKit(SEL.seed, race, cls);
  let h = '<h2>' + esc(SEL.name || 'Nameless') + ', ' + race.n + ' ' + cls.n + '</h2>';
  h += '<div class="sub">' + esc(ARCH[cls.arch].d) + ' Evolves into <b>' + esc(cls.names[1]) + '</b> and then <b>' + esc(cls.names[2]) + '</b>.</div>';
  h += '<p><span class="tag">' + esc(race.pt) + '</span><span class="tag">Weapons: ' + wtypes(cls).map((k) => WPN[k].n).join(' · ') + '</span><span class="tag" style="color:' + EL[cls.el].c + '">' + EL[cls.el].n + ' leaning</span></p>';
  { const bl = bodyList(RACE_LOOK[race.id] || 'human'); SEL.body = (SEL.body || 0) % bl.length; h += '<p id="bodies">Build: ' + bl.map((b, i) => '<button class="chip' + (i === SEL.body ? ' on' : '') + '" data-body="' + i + '">' + BODY[b][0] + '</button>').join('') + '</p>'; }
  if (false) {  h += '<h3 style="margin-top:8px">Your backstory</h3>'; }
  if (false) {  h += ch.text.map((p) => '<p>' + esc(p) + '</p>').join(''); }
  if (false) {  h += '<h3 style="margin-top:8px">Monsters of this world</h3><ul>' + ch.fams.map((f) => '<li><b style="color:' + f.acc + '">' + esc(f.name) + '</b> — ' + ABIL_TXT[f.abil] + '</li>').join('') + '</ul>'; }
  h += '<h3 style="margin-top:8px">Your skills (unique to this combination)</h3>';
  kit.forEach((s, i) => { h += '<div class="skl"><b style="color:' + EL[s.el].c + '">' + esc(s.name) + ' <span class="tag">Unlocks Lv ' + SLOT_LEVELS[i] + '</span></b>' + esc(skillDesc(s)) + '</div>'; });
  $('preview').innerHTML = h;
}
function initCreate() {
  randomHero();
  renderCreate();
  $('preview').onclick = (e) => { const t = e.target.closest('[data-body]'); if (t) { SEL.body = +t.dataset.body; renderCreate(); } };
  $('races').onclick = (e) => { const t = e.target.closest('[data-race]'); if (t) { SEL.race = +t.dataset.race; renderCreate(); } };
  $('classes').onclick = (e) => { const t = e.target.closest('[data-cls]'); if (t) { SEL.cls = +t.dataset.cls; renderCreate(); } };
  $('cname').oninput = (e) => { SEL.name = e.target.value; };
  $('cname').onchange = renderCreate;
  $('cseed').onchange = (e) => { SEL.seed = e.target.value.trim() || 'ember'; renderCreate(); };
  $('rname').onclick = () => { SEL.name = genName(new RNG(Math.random() * 1e9), RACES[SEL.race].style); renderCreate(); };
  $('rseed').onclick = () => { SEL.seed = 'w' + Math.floor(Math.random() * 99999); renderCreate(); };
  $('rall').onclick = () => { randomHero(); renderCreate(); };
  $('begin').onclick = () => { audioCtx(); startNewGame({ name: (SEL.name || 'Nameless').trim(), raceI: SEL.race, clsI: SEL.cls, seed: SEL.seed, body: SEL.body || 0 }); };
  if (hasSave()) { $('cont').classList.remove('hidden'); $('cont').onclick = () => { audioCtx(); loadGame(); }; }
  $('mtabs').onclick = menuClick; $('mbody').onclick = menuClick;
  $('mclose').onclick = closeMenu;
  $('dopts').onclick = dialogClick;
}

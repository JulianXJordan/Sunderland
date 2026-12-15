const { X, G, els } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'T', raceI: 4, clsI: 9, seed: 'ui' });
let fails = 0;
const rng = new X.RNG('ui');
for (let i = 0; i < 14; i++) X.giveItem(X.genItem(rng, 12 + i, X.randSlot(rng), i % 3, G.P.ch.cls), true);
for (const tab of ['char', 'gear', 'party', 'quests', 'lore', 'sys', 'world']) { try { X.renderMenu(tab); } catch (e) { fails++; console.log('menu threw', tab, e.message); } }
X.renderMenu('gear');
const html = els && els.mbody ? els.mbody.innerHTML : '';
console.log('gear html length', html.length, /Equipped/.test(html), /Bag/.test(html));
console.log('fails', fails);
process.exit(fails ? 1 : 0);

// shared playtest driver: boots a fresh game and exposes helpers
const open = require('/tmp/pt/lib.js');
module.exports = async function drv() {
  const o = await open(); const { p, errs } = o;
  let ei = 0; o.newErrs = () => { const e = errs.slice(ei).filter((x) => !/ERR_FAILED/.test(x)); ei = errs.length; return [...new Set(e)]; };
  await p.getByText('New Game').click(); await p.waitForTimeout(800); await p.click('#begin'); await p.waitForTimeout(3000);
  await p.evaluate(() => { window.__ff = (sec) => { const raf = window.requestAnimationFrame, rm = window.renderMain, rr = G.renderer.render; window.requestAnimationFrame = () => 0; window.renderMain = () => {}; G.renderer.render = () => {}; try { for (let t = 0; t < sec; t += 1 / 30) { frame(lastT + 33.33); if (G.cut && window.__ffSkip) { try { endCut(true); } catch (e) {} } } } finally { window.requestAnimationFrame = raf; window.renderMain = rm; G.renderer.render = rr; } }; });
  o.ff = async (sec) => { await p.evaluate((s) => window.__ff(s), sec); };
  o.skipCuts = async () => { for (let i = 0; i < 40; i++) { const s = await p.evaluate(() => [G.state, !!G.cut]); if (!s[1] && s[0] !== 'transition') break; await p.keyboard.press('Escape'); await p.waitForTimeout(400); } };
  await o.skipCuts(); await p.waitForTimeout(800);
  o.ds = () => p.evaluate(() => { const d = document.getElementById('dialog'); return { open: d && !d.classList.contains('hidden'), state: G.state, who: (document.getElementById('dwho') || {}).textContent, text: (document.getElementById('dtx') || {}).textContent, opts: [...document.querySelectorAll('#dopts [data-d]')].map((e) => [e.textContent.trim().slice(0, 80), e.dataset.d]) }; });
  o.close = async () => { await p.evaluate(() => { try { closeDialog(); } catch (e) {} G.paused = false; }); await p.waitForTimeout(120); };
  o.click = async (d) => { await p.evaluate((d) => { const e = [...document.querySelectorAll('#dopts [data-d]')].find((x) => x.dataset.d === d); if (e) e.click(); }, d); await p.waitForTimeout(300); return o.ds(); };
  o.townNpcs = (key) => p.evaluate((key) => { const bb = [...TOWNS.values()].find((x) => x.t.key === key); return bb ? bb.npcs.filter((n) => !n.gone).map((n) => ({ i: n.data.id, name: n.data.name, role: n.data.role, race: n.data.raceId, x: n.x, z: n.z })) : []; }, key);
  o.talkTo = async (key, i) => { await o.close(); await p.evaluate(([key, i]) => { const bb = [...TOWNS.values()].find((x) => x.t.key === key); const n = bb.npcs.find((n) => n.data.id === i && !n.gone); if (!n) return; G.P.pos.set(n.x + 1.2, G.P.pos.y, n.z + 1.2); openDialog(n); }, [key, i]); await p.waitForTimeout(250); return o.ds(); };
  o.settle = async () => { for (let k = 0; k < 60; k++) { const s = await p.evaluate(() => [G.state, !!G.cut]); if (s[1]) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); continue; } if (s[0] === 'transition') { await p.waitForTimeout(400); continue; } if (s[0] === 'combat') { await p.evaluate(() => { for (const e of G.enemies) if (!e.dead && !(e.arrive > 0)) kill(e, G.P); G.P.hp = G.P.maxHp; }); await p.waitForTimeout(500); continue; } if (s[0] === 'victory') { await p.evaluate(() => { try { endArena(); } catch (e) {} }); await p.waitForTimeout(1500); continue; } break; } };
  o.hero = () => p.evaluate(() => ({ name: G.P.ch.name, race: G.P.ch.race.n, cls: G.P.ch.cls.n, lvl: G.P.ch.level, gold: G.gold, hp: G.P.hp | 0, max: G.P.maxHp | 0, canon: !!G.canonWorld, party: (G.party || []).map((c) => c.name), quests: (G.quests || []).map((q) => (q.title || q.kind) + (q.done ? ' ✓' : '')), state: G.state }));
  return o;
};

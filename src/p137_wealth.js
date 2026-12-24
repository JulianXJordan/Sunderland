// =============================== Addendum 8: the Living Economy — prices that can see the buyer ===============================
// one Wealth Index (peak effective wealth ÷ level-expected wealth) feeding one price function at every counter; sells and services never scale
const EXP_WEALTH = [[1, 50], [5, 140], [10, 200], [20, 425], [30, 650], [40, 1000], [50, 1450], [60, 2100]];
const WI_CURVE = [[0.25, 0.80], [0.5, 0.85], [1, 1.00], [2, 1.45], [3, 2.00], [5, 2.70], [10, 3.50]];
function logInterp(T, x) {
  if (x <= T[0][0]) return T[0][1]; if (x >= T[T.length - 1][0]) return T[T.length - 1][1];
  for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i], f = (Math.log(x) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0])); return Math.exp(Math.log(a[1]) + f * (Math.log(b[1]) - Math.log(a[1]))); }
  return T[T.length - 1][1];
}
function expectedWealth(lv) { return logInterp(EXP_WEALTH, clamp(lv, 1, 60)); }
function wiMult(wi, lv, chapter) {
  let M;
  if (wi <= 0.25) M = 0.80; else if (wi >= 10) M = 3.50;
  else for (let i = 1; i < WI_CURVE.length; i++) if (wi <= WI_CURVE[i][0]) { const a = WI_CURVE[i - 1], b = WI_CURVE[i], f = (Math.log(wi) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0])); M = a[1] + f * (b[1] - a[1]); break; }
  M = clamp(M, 0.80, 3.50);
  if (lv < 8 || chapter <= 3) M = clamp(M, 0.85, 1.10); // the opening is a resource cliff by design: prices hold still while the player learns what gold is
  return M;
}
// what a merchant can size up across a counter: the purse, the bag at resale, the worn gear at half
function effectiveWealth() {
  const P = G.P; if (!P) return 0;
  let w = G.gold || 0;
  for (const it of (G.bag || [])) if (it && it.slot) w += itemValue(it);
  let worn = 0; if (P.ch.weapon) worn += itemValue(P.ch.weapon); for (const k in (P.ch.gear || {})) if (P.ch.gear[k]) worn += itemValue(P.ch.gear[k]);
  return w + 0.5 * worn;
}
function pew() { const X = ext(); return X.pew || 0; }
function pewTouch() { if (!G.P || G.canonWorld) return; const X = ext(); X.pew = Math.max(X.pew || 0, effectiveWealth()); }
// the visit: decay a stale peak by 10% if the player is genuinely poorer, then hold M for the whole conversation
function wealthVisit() {
  const X = ext(), ew = effectiveWealth();
  X.pew = Math.max(ew, (X.pew || 0) * 0.90);
  const wi = X.pew / expectedWealth(G.P.ch.level), M = wiMult(wi, G.P.ch.level, G.chapter);
  G._wm = { M, wi, pew: X.pew, key: G.dialog }; return G._wm;
}
function wealthNow() {
  if (!G.dialog) { const p0 = Math.max(effectiveWealth(), pew()), wi = p0 / expectedWealth(G.P.ch.level); return { M: wiMult(wi, G.P.ch.level, G.chapter), wi, pew: p0 }; } // outside a visit: read, never decay
  if (!G._wm || G._wm.key !== G.dialog) wealthBark(wealthVisit());
  return G._wm;
}
function catMult(cat, tier, W) {
  const M = W.M;
  if (cat === 'potion') return Math.pow(M, 1.5);
  if (cat === 'gear') return 1 + (M - 1) * (0.35 + 0.13 * clamp(tier || 0, 0, 7));
  if (cat === 'tome') return Math.pow(M, 0.75);
  return M;
}
// the price layer: base × (town × faction already in base) × wealth; potions floored at 0.1% of PEW per unit from WI 5
function WP(base, cat, tier, units) {
  if (G.canonWorld || !G.P) return Math.round(base);
  const W = wealthNow(); let p = base * catMult(cat, tier, W);
  if (cat === 'potion' && W.wi >= 5) p = Math.max(p, 0.001 * W.pew * (units || 1));
  return Math.max(1, Math.round(p));
}
const WEALTH_BARKS = { thin: '“Times are hard all over, friend. For you — the friend price.”', heavy: '“That\'s a well-fed coinpurse, friend. These prices? These are the prices for people whose purses eat well.”', famous: '“When word gets out what you paid here, my grandchildren will eat. Let us find you something worthy of the story.”', qm: '“Coin first. …That\'s a lot of coin. Prices are the prices, down here. They just look different in good light.”' };
function wealthBark(W) {
  if (!W || W.M === 1) return;
  const qm = G.dialog && G.dialog.camp, band = W.wi < 0.6 ? 'thin' : W.wi > 4 ? 'famous' : W.wi > 1.6 ? 'heavy' : null;
  if (!band || (W.M > 0.97 && W.M < 1.03)) return;
  try { toast(qm && band !== 'thin' ? WEALTH_BARKS.qm : WEALTH_BARKS[band]); } catch (e) {}
}
{
  // the peak remembers: every gold or inventory change is seen
  let acc = 0;
  const ue = updateExplore;
  updateExplore = function (dt) { ue(dt); acc += dt; if (acc > 1) { acc = 0; pewTouch(); } };
  const uc = updateCombat;
  updateCombat = function (dt) { uc(dt); acc += dt; if (acc > 1) { acc = 0; pewTouch(); } };
  // a camp rest re-samples the quartermaster's eye, at the same moment ECL re-snapshots
  const cc = campClick;
  campClick = function (a) { const r = cc(a); if (a === 'crest' && !G.canonWorld && G.P) { G._wm = null; } return r; };
}

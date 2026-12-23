// =============================== Addendum 5 step 7: legality (§3.1–3.3), enemy kits by chapter band (§3.4), generator checks ===============================
const PRJ_FORBID = [
  ['beh', 'homing', 'beh', 'split'], ['beh', 'split', 'pay', 'chain'], ['beh', 'homing', 'beh', 'orbit'], ['pay', 'trail', 'pat', 'stream'],
  ['charge', true, 'beh', 'orbit'], ['beh', 'orbit', 'pay', 'chain'], ['beh', 'orbit', 'pay', 'burst'], ['beh', 'orbit', 'pay', 'sticky'],
  ['pat', 'stream', 'pay', 'chain'], ['pat', 'stream', 'pay', 'burst'], ['pat', 'stream', 'pay', 'sticky'], ['beh', 'hover', 'pay', 'chain'], ['beh', 'hover', 'pay', 'burst'], ['beh', 'hover', 'pay', 'sticky'], ['beh', 'hover', 'pay', 'trail'],
  ['beh', 'ricochet', 'beh', 'homing'],
];
const PRJ_BAND_AXES = {
  1: { beh: ['straight', 'pierce', 'ballistic', 'wave'], pay: ['direct', 'burst'], maxPellets: 5 },
  2: { beh: ['straight', 'pierce', 'ballistic', 'wave', 'homing', 'ricochet', 'return', 'hover'], pay: ['direct', 'burst', 'chain', 'trail'], maxPellets: 9 },
  3: { beh: ['straight', 'pierce', 'ballistic', 'wave', 'homing', 'ricochet', 'return', 'hover', 'split', 'helix', 'orbit', 'lance'], pay: ['direct', 'burst', 'chain', 'trail', 'sticky'], maxPellets: 9 },
};
// worst-case damage resolutions a cast can produce (§3.3)
function prjBudgetOf(R) {
  if (!R) return 1;
  const extra = R.charge ? 2 : 0;
  let n = R.pat === 'fan' ? (R.n || 5) + extra : R.pat === 'radial' ? (R.n || 12) * 2 : R.pat === 'stream' ? Math.min(14, (R.n || 14) + extra) : R.pat === 'helix' ? 3 : R.pat === 'twin' ? 2 : R.pat === 'orbit' ? (R.n || 6) : 1;
  let per = R.beh === 'pierce' || R.beh === 'wave' ? 6 : R.beh === 'lance' ? 4 : R.beh === 'return' ? 2 : R.beh === 'ricochet' ? 4 : R.beh === 'split' ? 1 + 3 : 1;
  let total = n * per;
  if (R.pay === 'chain') total += 3; // chain fires once per cast, from the first resolution
  if (R.beh === 'orbit') total = Math.min(total, 18);
  return total;
}
function prjLegal(R, band) {
  if (!R) return true;
  const get = (k) => k === 'charge' ? !!R.charge : R[k];
  for (const f of PRJ_FORBID) if (get(f[0]) === f[1] && get(f[2]) === f[3]) return false;
  if (band) { const A = PRJ_BAND_AXES[band]; if (A.beh.indexOf(R.beh) < 0 || A.pay.indexOf(R.pay) < 0) return false; if (R.pat === 'fan' && (R.n || 0) > A.maxPellets && R.id === 'scatter') return false; if (band < 2 && R.charge) return false; }
  return prjBudgetOf(R) <= PRJ_RES_CAST;
}
{
  // the generator rejects any recipe that breaks the fence; the skill keeps its canon row instead
  const po = prjOf;
  prjOf = function (sk) {
    const R = po(sk);
    if (!R || (sk && sk._prjForce)) return R;
    const band = sk && sk._bandOverride ? sk._bandOverride : skillBand(sk);
    return prjLegal(R, band) ? R : null;
  };
  // enemy kits draw from the band of the chapter they appear in (dark heroes, elite casters)
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    if (sk && c && c.team === 'e' && !G.canonWorld && !sk._prjForce) {
      const b = bandOf(), want = Math.min(3, b);
      sk._bandOverride = want;
    }
    return cs(c, sk, dir, aim);
  };
}

// ---------- men and women: a body choice at creation, an even split among townsfolk ----------
// o.sex is 'm' or 'f'. The procedural body leans narrower in the shoulders and a little shorter for 'f', townswomen
// don't grow beards, and the realistic-character runtime picks its body from o.sex when it has one.
function sexOf(o) { if (o.sex === 'm' || o.sex === 'f') return o.sex; return (hashStr('sex|' + (o.name || '') + '|' + (o.skin || '')) >>> 0) % 2 ? 'f' : 'm'; }
{
  const bh = buildHumanoid;
  buildHumanoid = function (o) {
    if (o && !o.sex) o = Object.assign({}, o, { sex: sexOf(o) });
    if (o && o.sex === 'f') { o = Object.assign({}, o, { broad: (o.broad || 1) * 0.9, sc: (o.sc || 1) * 0.965 }); if (o.beard === undefined) o.beard = 0; }
    return bh(o);
  };
  const la = lookApply;
  lookApply = function (o, L, race) { la(o, L, race); if (L && L.v === 2) o.sex = L.sx ? 'f' : 'm'; return o; };
  const ho = heroOpts;
  heroOpts = function (ch) { const o = ho(ch); if (!o.sex && G.P && ch === G.P.ch) o.sex = 'm'; return o; };
  const sl = selLook;
  selLook = function () { const L = sl(); L.sx = SEL.sx | 0; return L; };
  const cp = ccPanel;
  ccPanel = function () {
    let h = cp();
    if (CC.tab === 'body') { const row = '<p class="ccrow"><span class="cclab">Body</span>' + [[0, 'Masculine'], [1, 'Feminine']].map((it) => '<button class="chip' + ((SEL.sx | 0) === it[0] ? ' on' : '') + '" data-cc="sx:' + it[0] + '">' + it[1] + '</button>').join('') + '</p>'; h = h.replace('<p class="ccrow"><span class="cclab">Build</span>', row + '<p class="ccrow"><span class="cclab">Build</span>'); }
    return h;
  };
  const rh = randomHero;
  randomHero = function () { rh(); SEL.sx = Math.random() < 0.5 ? 0 : 1; if (SEL.sx) SEL.bd = 0; };
}

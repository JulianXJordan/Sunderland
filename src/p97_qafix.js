// ---------- fixes from the harbour / quests / endgame playtest ----------
// cutscenes: name labels and health bars vanish while a scene plays; the hero stand-in hides if the lens is inside it
const CUT_HID = [];
function cutHideLabels() {
  try {
    const hide = (o) => { if (o && o.visible) { o.visible = false; CUT_HID.push(o); } };
    G.scene.traverse((o) => { if (o.isSprite && o.renderOrder === 10) hide(o); });
    for (const e of (G.allies || []).concat(G.enemies || [])) hide(e.bar);
    for (const f of G.followers || []) { hide(f.bar); hide(f.label); }
  } catch (e) {}
}
function cutShowLabels() { for (const o of CUT_HID.splice(0)) o.visible = true; }
{
  const pc = playCut;
  playCut = function (shots, onEnd, o) {
    cutShowLabels(); cutHideLabels();
    for (const s of shots || []) if (s && s.cam && !s._hh) {
      const f = s.cam; s._hh = true;
      s.cam = (k) => {
        const v = f(k), h = G.cut && G.cut.hero;
        if (h && h.g && v) { const p = h.g.position, inside = Math.hypot(v[0] - p.x, v[2] - p.z) < 0.85 && v[1] > p.y - 0.2 && v[1] < p.y + 2.6; h.g.visible = !inside; }
        return v;
      };
    }
    return pc(shots, onEnd, o);
  };
  const ec = endCut;
  endCut = function (skipped) { const r = ec(skipped); if (!G.cut) cutShowLabels(); return r; };
  // companions on the overworld can block a close-up too
  const co = camOccluded;
  camOccluded = function (v, e) {
    if (co(v, e)) return true;
    const list = (G.followers || []).map((f) => f.m && f.m.g ? { pos: f.m.g.position } : null).filter(Boolean);
    const ex = v[3], ez = v[5], L = Math.hypot(ex - v[0], ez - v[2]) || 1;
    for (const o of list) { if (e && e.pos && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < 0.3) continue; const t = ((o.pos.x - v[0]) * (ex - v[0]) + (o.pos.z - v[2]) * (ez - v[2])) / (L * L); if (t < 0.02 || t > 0.92) continue; if (Math.hypot(o.pos.x - (v[0] + (ex - v[0]) * t), o.pos.z - (v[2] + (ez - v[2]) * t)) < 0.75) return true; }
    return false;
  };
}
// sailing: the first-person weapon and companions stay hidden after a sea battle
{
  const la = leaveArena;
  leaveArena = function () { const r = la.apply(this, arguments); if (G.sail) { if (G.vm) G.vm.visible = false; for (const f of G.followers || []) if (f.m) f.m.g.visible = false; } return r; };
  const uc = updateCamera;
  updateCamera = function (dt) { uc(dt); if (G.sail && G.state === 'explore' && G.vm && G.vm.visible) G.vm.visible = false; };
}
// no ordinary blow takes more than 40% of the hero's health at once (elite crits used to one-shot casters)
{
  const h0 = hurt;
  hurt = function (t, dmg, src, o) {
    const P = G.P;
    if (t === P && P && src && src.team === 'e' && !src.boss && !src.colossal && !src.herald && dmg > 0) dmg = Math.min(dmg, P.maxHp * 0.4 * (100 + (P.def || 0)) / 100);
    return h0(t, dmg, src, o);
  };
}
// the realm hides the overworld's objective, location and talk prompts; the realm renders at pixel ratio ≤ 1
{
  const rm = renderMain;
  renderMain = function () {
    try {
      const on = !!(G.realm && G.inArena); if (document.body && document.body.classList) document.body.classList.toggle('inrealm', on);
    } catch (e) {}
    return rm.apply(this, arguments);
  };
}
// a press-and-hold that never turned into a click must not swallow the next choice
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('pointerdown', (e) => { if (!(e.target && e.target.closest && e.target.closest('#dopts [data-d^="forget:"]'))) G._skHeld = false; }, true);

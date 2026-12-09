// ---------- p112: character-creator overhaul — the preview frames the face on the Hair/Face/Features tabs (with a
// Full/Portrait toggle), a lighting switch (Day, Torch, Moon), randomize-this-tab and undo, and a summary line ----------
CPV.view = 'auto'; CPV.light = 'day'; CPV.camT = null; CPV.h = 2.35;
CC.hist = [];
const CC_FIELDS = { body: ['bk', 'ht', 'fr', 'sk', 'sx'], hair: ['hk', 'hx'], face: ['bd', 'ey', 'mk'], feat: ['hn', 'hc2', 'bh'] };
function ccSnap() { const o = {}; for (const k of ['bk', 'ht', 'fr', 'sk', 'sx', 'hk', 'hx', 'bd', 'ey', 'mk', 'hn', 'hc2', 'bh']) o[k] = SEL[k]; return o; }
function ccPush() { CC.hist.push(ccSnap()); if (CC.hist.length > 30) CC.hist.shift(); }
function ccRandTab(tab) {
  const race = RACES[SEL.race], r = () => Math.random(), { pal, hp } = ccDefaults(race), look = RACE_LOOK[race.id] || 'human';
  if (tab === 'body') { const rec = bodyList(look); SEL.bk = r() < 0.75 ? rec[(r() * rec.length) | 0] : BODY_KEYS[(r() * BODY_KEYS.length) | 0]; SEL.ht = (r() * HEIGHTS.length) | 0; SEL.fr = (r() * FRAMES.length) | 0; SEL.sk = (r() * pal.length) | 0; }
  else if (tab === 'hair') { const rec = RACE_HAIR[race.id] || RACE_HAIR.human; SEL.hk = r() < 0.8 ? rec[(r() * rec.length) | 0] : (r() * HAIRSTYLES.length) | 0; SEL.hx = (r() * hp.length) | 0; }
  else if (tab === 'face') { SEL.bd = r() < 0.45 ? 0 : (r() * BEARDS.length) | 0; SEL.ey = (r() * EYES.length) | 0; SEL.mk = r() < 0.5 ? 0 : (r() * MARKS.length) | 0; }
  else { SEL.hn = r() < 0.5 ? 0 : (r() * HORNS.length) | 0; SEL.hc2 = (r() * HORNC.length) | 0; if (look === 'beast') SEL.bh = (r() * 3) | 0; }
}
// camera framing: full body, or a portrait of the head and shoulders
function cpvCamGoal() {
  const h = CPV.h || 2.35, tab = CC.tab, v = CPV.view === 'auto' ? (tab === 'body' ? 'full' : 'face') : CPV.view;
  return v === 'face' ? { p: [0, h * 0.84, 1.9 + h * 0.5], l: [0, h * 0.8, 0] } : { p: [0, h * 0.58, 2.6 + h * 1.75], l: [0, h * 0.47, 0] };
}
const CPV_LIGHTS = { day: [0xfff4e0, 0x3a3440, 0.95, 0xffe8c8, 1.0, 0x8aa8ff, 0.55], torch: [0xffb070, 0x201418, 0.55, 0xff9a40, 1.35, 0x402010, 0.25], moon: [0x9ab0ff, 0x101420, 0.5, 0xb0c4ff, 0.7, 0x5a70c0, 0.6] };
function cpvApplyLight() {
  if (!CPV.scene) return; const L = CPV_LIGHTS[CPV.light] || CPV_LIGHTS.day; let d = 0;
  CPV.scene.traverse((o) => {
    if (o.isHemisphereLight) { o.color.setHex(L[0]); o.groundColor.setHex(L[1]); o.intensity = L[2]; }
    else if (o.isDirectionalLight) { if (d === 0) { o.color.setHex(L[3]); o.intensity = L[4]; } else { o.color.setHex(L[5]); o.intensity = L[6]; } d++; }
  });
}
{
  const cb = cpvBuild;
  cpvBuild = function () {
    const r = cb.apply(this, arguments);
    try { const oo = cpvOpts(); CPV.h = 2.35 * (oo.sc || 1) * bodyType(oo, oo.look || RACE_LOOK[oo.rid] || 'human')[2]; } catch (e) {}
    if (!CPV.camT) { const g = cpvCamGoal(); CPV.camT = { p: g.p.slice(), l: g.l.slice() }; }
    return r;
  };
  const cf = cpvFrame;
  cpvFrame = function (now) {
    try {
      if (CPV.cam && CPV.camT) {
        const g = cpvCamGoal(), T = CPV.camT, k = 0.12;
        for (let i = 0; i < 3; i++) { T.p[i] += (g.p[i] - T.p[i]) * k; T.l[i] += (g.l[i] - T.l[i]) * k; }
        CPV.cam.position.set(T.p[0], T.p[1], T.p[2]); CPV.cam.lookAt(T.l[0], T.l[1], T.l[2]);
      }
    } catch (e) {}
    return cf(now);
  };
}
// a toolbar under the preview, and the panel's own controls
function ccSummary() {
  try {
    const race = RACES[SEL.race], bits = [];
    bits.push(((SEL.sx | 0) ? 'Feminine' : 'Masculine') + ' ' + race.n);
    if (BODY[SEL.bk]) bits.push(BODY[SEL.bk][0].toLowerCase());
    if (HEIGHTS[SEL.ht | 0]) bits.push(HEIGHTS[SEL.ht | 0][0].toLowerCase());
    if (HAIRSTYLES[SEL.hk]) bits.push(HAIRSTYLES[SEL.hk][0].toLowerCase() + ' hair');
    if ((SEL.bd | 0) && BEARDS[SEL.bd]) bits.push(String(BEARDS[SEL.bd]).toLowerCase());
    if ((SEL.ey | 0) && EYES[SEL.ey]) bits.push(EYES[SEL.ey][0].toLowerCase() + ' eyes');
    if ((SEL.mk | 0) && MARKS[SEL.mk]) bits.push(String(MARKS[SEL.mk]).toLowerCase());
    if ((SEL.hn | 0) && HORNS[SEL.hn]) bits.push(String(HORNS[SEL.hn]).toLowerCase());
    return bits.join(' · ');
  } catch (e) { return ''; }
}
{
  const rc = renderCreate;
  renderCreate = function () {
    rc();
    try {
      const pv = $('preview'), box = $('cpvbox'), panel = $('ccpanel'); if (!pv || !box || !panel) return;
      const seg = (k, items, cur) => '<span class="seg" style="display:inline-flex;gap:4px;margin:2px 6px">' + items.map((it) => '<button type="button" class="chip' + (cur === it[0] ? ' on' : '') + '" data-cpv="' + k + ':' + it[0] + '" style="padding:4px 10px;min-height:32px">' + it[1] + '</button>').join('') + '</span>';
      let bar = $('cpvbar');
      if (!bar) { bar = document.createElement('div'); bar.id = 'cpvbar'; bar.style.cssText = 'text-align:center;margin:4px 0 2px'; }
      bar.innerHTML = seg('view', [['auto', 'Auto'], ['full', 'Full'], ['face', 'Portrait']], CPV.view) + seg('light', [['day', '☀ Day'], ['torch', '🔥 Torch'], ['moon', '☾ Moon']], CPV.light) +
        '<div class="sub" style="font-size:12px;margin-top:4px;opacity:.85">' + esc(ccSummary()) + '</div>';
      box.appendChild(bar);
      const tools = document.createElement('p'); tools.className = 'ccrow'; tools.style.cssText = 'margin-top:8px';
      tools.innerHTML = '<span class="cclab">Quick</span><button type="button" class="chip" data-ccx="rand">🎲 Randomize ' + ({ body: 'body', hair: 'hair', face: 'face', feat: 'features' })[CC.tab] + '</button><button type="button" class="chip" data-ccx="all">🎲 Everything</button><button type="button" class="chip" data-ccx="undo"' + (CC.hist.length ? '' : ' disabled style="opacity:.45"') + '>↶ Undo</button>';
      panel.appendChild(tools);
      cpvApplyLight();
      const prev = pv.onclick;
      pv.onclick = (e) => {
        const b = e.target.closest && e.target.closest('[data-cpv]');
        if (b) { const [k, v] = b.dataset.cpv.split(':'); CPV[k] = v; if (k === 'light') cpvApplyLight(); renderCreate(); return; }
        const x = e.target.closest && e.target.closest('[data-ccx]');
        if (x) {
          const a = x.dataset.ccx;
          if (a === 'undo') { const s = CC.hist.pop(); if (s) Object.assign(SEL, s); }
          else { ccPush(); if (a === 'rand') ccRandTab(CC.tab); else for (const t of ['body', 'hair', 'face', 'feat']) ccRandTab(t); }
          renderCreate(); return;
        }
        // every appearance pick can be undone
        if (e.target.closest && e.target.closest('[data-cc]')) ccPush();
        if (prev) prev.call(pv, e);
      };
    } catch (e) {}
  };
}

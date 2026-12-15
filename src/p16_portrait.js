// ---------- character portraits for the party screen ----------
const POR = { r: null, scene: null, cam: null, cache: new Map(), ang: {} };
const POR_ANG = [0.5, -0.55, 0, 2.7];
function charModel(ch) {
  const el = EL[ch.cls.el];
  return buildHumanoid(heroOpts(ch));
}
function portraitInit() {
  if (POR.r !== null) return !!POR.r;
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.setSize(240, 340); r.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.0));
    const dl = new THREE.DirectionalLight(0xfff0d8, 0.9); dl.position.set(3, 5, 4); scene.add(dl);
    const rim = new THREE.DirectionalLight(0x88aaff, 0.4); rim.position.set(-4, 2, -3); scene.add(rim);
    POR.r = r; POR.scene = scene; POR.cam = new THREE.PerspectiveCamera(30, 240 / 340, 0.1, 60);
  } catch (e) { POR.r = false; }
  return !!POR.r;
}
function portraitURL(ch, idx) {
  const ai = ((idx % POR_ANG.length) + POR_ANG.length) % POR_ANG.length;
  const key = [ch.name, ch.level, ch.weapon ? ch.weapon.name : '', ai, ch.cls.id, ch.race.id].join('|');
  if (POR.cache.has(key)) return POR.cache.get(key);
  let url = '';
  try {
    if (portraitInit()) {
      const m = charModel(ch), h = 2.35 * ch.race.sc;
      m.g.rotation.y = POR_ANG[ai];
      POR.scene.add(m.g);
      POR.cam.position.set(0, h * 0.52, 3.4 + h * 1.9); POR.cam.lookAt(new THREE.Vector3(0, h * 0.48, 0));
      POR.r.render(POR.scene, POR.cam);
      url = POR.r.domElement.toDataURL('image/png');
      POR.scene.remove(m.g); disposeGroup(m.g);
    }
  } catch (e) { url = ''; }
  POR.cache.set(key, url);
  if (POR.cache.size > 60) POR.cache.delete(POR.cache.keys().next().value);
  return url;
}
function partyTabHtml() {
  const P = G.P, ch = P.ch, d = deriveStats(ch);
  let h = '<p class="hint">Tap a portrait to turn the character around. Find wanderers in towns, camps and the city and ask them to join. Up to three can travel with you.</p><div class="pcards">';
  const card = (c, i, you) => {
    const kit = (you ? P.kit : kitAtLevel(c.kit, c.level)).filter(Boolean), st = you ? d : deriveStats(c);
    const url = portraitURL(c, G.porAng[i] || 0);
    return '<div class="pcard"><div class="porwrap">' + (url ? '<img class="por" alt="' + esc(c.name) + '" data-rot="' + i + '" src="' + url + '">' : '<div class="por none">' + esc(c.name[0]) + '</div>') + '</div><div class="pinfo"><b style="color:var(--gold)">' + esc(c.name) + (you ? ' (you)' : '') + '</b><br><span class="hint">' + esc(c.race.n) + ' ' + esc(className(c.cls, c.level)) + ' • Lv ' + c.level + '</span><br>' +
      '<span class="hint">HP ' + Math.round(st.maxHp) + ' • Atk ' + st.atk.toFixed(0) + ' • Def ' + st.def.toFixed(0) + ' • Weapon: ' + esc(c.weapon ? c.weapon.name : WPN[wtype(c)].n) + '</span><br>' +
      (you ? '' : '<span class="hint">' + esc(c.comp.persona) + '. ' + esc(c.comp.grudge) + '</span><br>') +
      kit.map((s) => '<span class="tag" style="color:' + EL[s.el].c + '">' + esc(s.name) + '</span>').join('') +
      (you ? '' : '<br><button class="btn alt" style="padding:2px 8px;font-size:12px;margin-top:4px" data-dismiss="' + (i - 1) + '">Dismiss</button>') + '</div></div>';
  };
  h += card(ch, 0, true);
  G.party.forEach((c, i) => { h += card(c, i + 1, false); });
  if (!G.party.length) h += '<p>No companions yet.</p>';
  return h + '</div>';
}

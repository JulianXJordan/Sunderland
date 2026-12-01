// ---------- character creation: a live 3D preview of the hero, idling, at the bottom of the sheet ----------
const CPV = { r: null, scene: null, cam: null, m: null, key: '', t: 0, last: 0, yaw: 0.35, drag: null, raf: 0, box: null };
function cpvInit() {
  if (CPV.r !== null) return !!CPV.r;
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setSize(260, 340); r.setClearColor(0x000000, 0);
    if (r.outputEncoding !== undefined && THREE.sRGBEncoding) r.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a3440, 0.95));
    const key = new THREE.DirectionalLight(0xffe8c8, 1.0); key.position.set(3, 5, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(0x8aa8ff, 0.55); rim.position.set(-4, 3, -4); scene.add(rim);
    // a round stone plinth to stand on
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.14, 24), new THREE.MeshLambertMaterial({ color: 0x3a3632 })); pl.position.y = -0.07; scene.add(pl);
    const rg = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.02, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xc9a24a })); rg.position.y = 0.0; scene.add(rg);
    CPV.r = r; CPV.scene = scene; CPV.cam = new THREE.PerspectiveCamera(28, 260 / 340, 0.1, 60);
    const cv = r.domElement; cv.id = 'cpvcv'; cv.style.cssText = 'width:260px;height:340px;max-width:100%;display:block;margin:4px auto 0;touch-action:pan-y;cursor:grab;border-radius:10px;background:radial-gradient(ellipse at 50% 70%,rgba(201,162,74,.18),rgba(0,0,0,0) 65%)';
    const down = (x) => { CPV.drag = { x, yaw: CPV.yaw }; }, move = (x) => { if (CPV.drag) CPV.yaw = CPV.drag.yaw + (x - CPV.drag.x) * 0.012; }, up = () => { CPV.drag = null; };
    cv.addEventListener('mousedown', (e) => down(e.clientX)); window.addEventListener('mousemove', (e) => move(e.clientX)); window.addEventListener('mouseup', up);
    cv.addEventListener('touchstart', (e) => { if (e.touches[0]) down(e.touches[0].clientX); }, { passive: true });
    cv.addEventListener('touchmove', (e) => { if (e.touches[0]) move(e.touches[0].clientX); }, { passive: true });
    cv.addEventListener('touchend', up);
  } catch (e) { CPV.r = false; }
  return !!CPV.r;
}
// the hero as the creation sheet describes them right now
function cpvOpts() {
  const race = RACES[SEL.race], cls = CLASSES[SEL.cls], o = heroOptsRC(race, cls);
  const wt = (typeof wtypes === 'function' && wtypes(cls)[0]) || cls.weapon;
  o.weapon = wt; o.name = (SEL.name || 'Nameless').trim(); o.body = SEL.body || 0; o.tier = 1;
  o.hairS = SEL.hs || 0; o.hairC = SEL.hc || 0;
  try { o.gear = null; } catch (e) {}
  return o;
}
function cpvBuild() {
  const key = [SEL.race, SEL.cls, SEL.body || 0, SEL.hs || 0, SEL.hc || 0, (SEL.name || '').trim()].join('|');
  if (key === CPV.key && CPV.m) return;
  CPV.key = key;
  if (CPV.m) { CPV.scene.remove(CPV.m.g); try { disposeGroup(CPV.m.g); } catch (e) {} CPV.m = null; }
  try {
    const m = buildHumanoid(cpvOpts()); m.idle = ({ tank: 'proud', martial: 'proud', arcane: 'scholar', divine: 'devout', shadow: 'wry', nature: 'feral', ranged: 'grim', support: 'cheerful' })[CLASSES[SEL.cls].arch] || 'cheerful'; CPV.m = m; CPV.scene.add(m.g);
    let h = 2.35 * (RACES[SEL.race].sc || 1); try { const oo = cpvOpts(); h = 2.35 * (oo.sc || 1) * bodyType(oo, oo.look || RACE_LOOK[oo.rid] || 'human')[2]; } catch (e) {}
    CPV.cam.position.set(0, h * 0.58, 2.6 + h * 1.75); CPV.cam.lookAt(new THREE.Vector3(0, h * 0.47, 0));
  } catch (e) { CPV.m = null; }
}
function cpvFrame(now) {
  CPV.raf = 0;
  const cv = CPV.r && CPV.r.domElement, cr = $('create');
  if (!cv || !cv.isConnected || !cr || cr.classList.contains('hidden')) return; // stops when the sheet closes; renderCreate restarts it
  const dt = Math.min(0.05, CPV.last ? (now - CPV.last) / 1000 : 0.016); CPV.last = now; CPV.t += dt;
  if (CPV.m) {
    if (!CPV.drag) CPV.yaw += Math.sin(CPV.t * 0.35) * 0.0025; // a slow, gentle sway so the hero reads in 3D
    CPV.m.g.rotation.y = CPV.yaw + Math.PI;
    try { animHuman(CPV.m, CPV.t, 0, dt); } catch (e) {}
  }
  try { CPV.r.render(CPV.scene, CPV.cam); } catch (e) {}
  CPV.raf = requestAnimationFrame(cpvFrame);
}
{
  const rc = renderCreate;
  renderCreate = function () {
    rc();
    try {
      const pv = $('preview'); if (!pv || !pv.appendChild || !cpvInit()) return;
      let box = CPV.box;
      if (!box) { box = CPV.box = document.createElement('div'); box.id = 'cpvbox'; box.style.cssText = 'margin-top:10px;text-align:center'; box.innerHTML = '<h3 style="margin:0">Preview</h3><div class="sub" style="font-size:12px;opacity:.7">Drag to turn</div>'; box.appendChild(CPV.r.domElement); }
      pv.appendChild(box); // renderCreate rebuilds the sheet, so put the preview back at the bottom each time
      cpvBuild();
      if (!CPV.raf) { CPV.last = 0; CPV.raf = requestAnimationFrame(cpvFrame); }
    } catch (e) {}
  };
}
{ const tc = titleToCreate; titleToCreate = function () { tc(); try { renderCreate(); } catch (e) {} }; }

// ---------- name plates: a name with the title on a line beneath, and text that always fits ----------
// Canvas keeps the old 16:3 aspect (now at twice the resolution), so every caller's sprite scale still fits.
{
  labelSprite = function (text, color) {
    text = String(text); const key = text + color;
    let tex = labelCache.get(key);
    if (!tex) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
      const cx = cv.getContext('2d'), col = color || '#f4e8c8', W = 496;
      if (cx) {
        cx.textAlign = 'center'; cx.lineJoin = 'round';
        const mw = (s) => { try { const m = cx.measureText(s); return m && m.width !== undefined ? m.width : s.length * 0.55 * parseFloat(cx.font.split(' ').find((p) => p.endsWith('px')) || '40'); } catch (e) { return 0; } };
        const fit = (s, px, wt) => { let f = px; cx.font = wt + ' ' + f + 'px Georgia, serif'; while (f > 14 && mw(s) > W) { f -= 2; cx.font = wt + ' ' + f + 'px Georgia, serif'; } return f; };
        const draw = (s, y, f, wt, c, lw) => { cx.font = wt + ' ' + f + 'px Georgia, serif'; cx.lineWidth = lw; cx.strokeStyle = 'rgba(0,0,0,.85)'; cx.strokeText(s, 256, y); cx.fillStyle = c; cx.fillText(s, 256, y); };
        let lines = text.includes('\n') ? text.split('\n') : null;
        if (!lines) { const f = fit(text, 46, '600'); if (f < 34 && text.includes(' • ')) { const i = text.lastIndexOf(' • '); lines = [text.slice(0, i), text.slice(i + 3)]; } else draw(text, 48 + f * 0.36, f, '600', col, 7); }
        if (lines) {
          const f1 = fit(lines[0], 40, '700'), f2 = fit(lines[1], 27, 'italic 600');
          draw(lines[0], 40, f1, '700', col, 7);
          draw(lines[1], 82, f2, 'italic 600', mixHex(col, '#d8d0c0', 0.45), 5);
        }
      }
      tex = new THREE.CanvasTexture(cv); labelCache.set(key, tex);
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false }));
    sp.scale.set(4.4, 0.82, 1); sp.renderOrder = 10;
    return sp;
  };
  // townsfolk: always name above, who they are below
  const nl = npcLabelSpec;
  npcLabelSpec = function (d) { const s = nl(d), i = s.text.lastIndexOf(' • '); if (i > 0) s.text = s.text.slice(0, i) + '\n' + s.text.slice(i + 3); return s; };
  // a touch larger, since they now carry two lines
  const an = addNpc;
  addNpc = function (b) { an.apply(this, arguments); try { const n = b.npcs[b.npcs.length - 1]; if (n && n.label) { n.label.scale.set(4.8, 0.9, 1); n.label.position.y += 0.1; } } catch (e) {} };
}
// plates of people right in front of you would fill the screen: hide them inside 4.5 m
{
  const rm = renderMain;
  renderMain = function () {
    try { const c = G.camera.position; for (const [k, b] of TOWNS) { if (Math.abs(b.t.x - c.x) > 250 || Math.abs(b.t.z - c.z) > 250) continue; for (const n of b.npcs) if (n.label && !n.gone) { const p = n.mesh && n.mesh.g ? n.mesh.g.position : n; const near = (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < 20; if (near && n.label.visible) { n.label.visible = false; n._lh = 1; } else if (!near && n._lh) { n.label.visible = true; n._lh = 0; } } } } catch (e) {}
    return rm.apply(this, arguments);
  };
}
